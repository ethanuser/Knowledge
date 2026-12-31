// Lightweight client-side renderer for ```desmos-graph code fences.
// Uses a safe recursive-descent math expression parser (no eval / new Function).

type ExprNode =
  | { type: "num"; value: number }
  | { type: "var"; name: string }
  | { type: "unary"; op: "-" | "+"; arg: ExprNode }
  | { type: "bin"; op: "+" | "-" | "*" | "/" | "^"; left: ExprNode; right: ExprNode }
  | { type: "call"; name: string; args: ExprNode[] }

type Env = Record<string, number>
type FnDef = { params: string[]; body: ExprNode }

type PlotItem =
  | { kind: "explicit"; fn: (x: number) => number; label: string; color: string }
  | { kind: "vline"; x: number; label: string; color: string }
  | {
      kind: "parametric"
      fx: (t: number) => number
      fy: (t: number) => number
      tMin: number
      tMax: number
      label: string
      color: string
    }

interface GraphSettings {
  left: number
  right: number
  bottom: number
  top: number
  width: number
  height: number
  grid: boolean
}

const LIGHT_CURVE_COLORS = ["#1e5fc6", "#c0392b", "#2d7a46", "#8e44ad", "#d35400", "#16a085"]
const DARK_CURVE_COLORS = ["#7cb3ff", "#ff7b72", "#6bd968", "#d98be6", "#f0a04b", "#5fd3c3"]

const BUILTIN_CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
}

const BUILTIN_FUNCS = new Set([
  "sin",
  "cos",
  "tan",
  "csc",
  "sec",
  "cot",
  "asin",
  "arcsin",
  "acos",
  "arccos",
  "atan",
  "arctan",
  "sinh",
  "cosh",
  "tanh",
  "sqrt",
  "abs",
  "ln",
  "log",
  "exp",
  "floor",
  "ceil",
  "round",
  "max",
  "min",
  "sign",
])

function extractCodeText(code: HTMLElement): string {
  const lineNodes = code.querySelectorAll("span[data-line]")
  const raw =
    lineNodes.length > 0
      ? Array.from(lineNodes)
          .map((l) => l.textContent ?? "")
          .join("\n")
      : (code.textContent ?? "")
  return raw.replace(/\u200b/g, "").replace(/\r\n/g, "\n")
}

function normalizeLatex(input: string): string {
  let s = input.trim()
  s = s.replace(/\\left\s*/g, "")
  s = s.replace(/\\right\s*/g, "")
  s = s.replace(/\\cdot|\\times/g, "*")
  s = s.replace(/\\div/g, "/")
  s = s.replace(/\\pi\b/g, " pi ")
  s = s.replace(/\\tau\b/g, " tau ")
  s = s.replace(/\\mu\b/g, " mu ")
  s = s.replace(/\\sigma\b/g, " sigma ")
  s = s.replace(/\\theta\b/g, " theta ")
  s = s.replace(/\\omega\b/g, " omega ")
  s = s.replace(/\\phi\b/g, " phi ")
  s = s.replace(/\\alpha\b/g, " alpha ")
  s = s.replace(/\\beta\b/g, " beta ")
  s = s.replace(/\\gamma\b/g, " gamma ")
  s = s.replace(/\\lambda\b/g, " lambda ")
  s = s.replace(/\\operatorname\{([^}]+)\}/g, "$1")
  s = s.replace(/\\mathrm\{([^}]+)\}/g, "$1")
  s = s.replace(/\\text\{[^}]*\}/g, "")
  s = s.replace(/\\,/g, " ")

  // Convert \frac{a}{b} iteratively for nested fractions
  const convertFrac = (str: string): string => {
    const idx = str.indexOf("\\frac")
    if (idx === -1) return str
    const readGroup = (pos: number): [string, number] | null => {
      while (pos < str.length && /\s/.test(str[pos])) pos++
      if (str[pos] === "{") {
        let depth = 0
        const start = pos + 1
        for (let i = pos; i < str.length; i++) {
          if (str[i] === "{") depth++
          else if (str[i] === "}") {
            depth--
            if (depth === 0) return [str.slice(start, i), i + 1]
          }
        }
        return null
      }
      if (pos < str.length) return [str[pos], pos + 1]
      return null
    }
    const g1 = readGroup(idx + 5)
    if (!g1) return str.replace("\\frac", "")
    const g2 = readGroup(g1[1])
    if (!g2) return str.replace("\\frac", "")
    const num = convertFrac(g1[0])
    const den = convertFrac(g2[0])
    return str.slice(0, idx) + `((${num})/(${den}))` + convertFrac(str.slice(g2[1]))
  }
  s = convertFrac(s)

  // Convert \sqrt{...}
  const convertSqrt = (str: string): string => {
    const idx = str.indexOf("\\sqrt")
    if (idx === -1) return str
    let pos = idx + 5
    while (pos < str.length && /\s/.test(str[pos])) pos++
    if (str[pos] === "{") {
      let depth = 0
      const start = pos + 1
      for (let i = pos; i < str.length; i++) {
        if (str[i] === "{") depth++
        else if (str[i] === "}") {
          depth--
          if (depth === 0) {
            return (
              str.slice(0, idx) +
              `sqrt(${convertSqrt(str.slice(start, i))})` +
              convertSqrt(str.slice(i + 1))
            )
          }
        }
      }
    }
    return str.replace("\\sqrt", "sqrt")
  }
  s = convertSqrt(s)

  // Strip leading backslash on known functions
  s = s.replace(/\\([a-zA-Z]+)/g, "$1")
  // Replace LaTeX subscript braces like f_{1} -> f_1
  s = s.replace(/([a-zA-Z]+)_\{([a-zA-Z0-9]+)\}/g, "$1_$2")
  // Convert remaining {...} groups to (...)
  s = s.replace(/\{/g, "(").replace(/\}/g, ")")
  return s
}

type Token =
  | { type: "num"; value: number }
  | { type: "id"; value: string }
  | { type: "op"; value: string }

function tokenize(raw: string, knownIds: Set<string>): Token[] {
  const s = normalizeLatex(raw)
  const rawTokens: Token[] = []
  let i = 0
  while (i < s.length) {
    const ch = s[i]
    if (/\s/.test(ch)) {
      i++
      continue
    }
    if (/[0-9.]/.test(ch)) {
      let j = i
      while (j < s.length && /[0-9.]/.test(s[j])) j++
      rawTokens.push({ type: "num", value: Number(s.slice(i, j)) })
      i = j
      continue
    }
    if (/[a-zA-Z]/.test(ch)) {
      let j = i
      while (j < s.length && /[a-zA-Z0-9_]/.test(s[j])) j++
      const word = s.slice(i, j)
      if (BUILTIN_FUNCS.has(word) || word in BUILTIN_CONSTANTS || knownIds.has(word)) {
        rawTokens.push({ type: "id", value: word })
      } else if (/^[a-zA-Z]_[0-9]+$/.test(word)) {
        rawTokens.push({ type: "id", value: word })
      } else {
        // Split implicit-multiplication runs like "2x" or "xy" or "f_1x"
        let k = 0
        while (k < word.length) {
          // greedily match known multi-char IDs first
          let matched: string | null = null
          for (const candidate of [...BUILTIN_FUNCS, ...Object.keys(BUILTIN_CONSTANTS), ...knownIds]) {
            if (candidate.length > 1 && word.startsWith(candidate, k)) {
              if (!matched || candidate.length > matched.length) matched = candidate
            }
          }
          if (matched) {
            rawTokens.push({ type: "id", value: matched })
            k += matched.length
          } else if (k + 2 < word.length && word[k + 1] === "_") {
            const m = word.slice(k).match(/^[a-zA-Z]_[0-9]+/)
            if (m) {
              rawTokens.push({ type: "id", value: m[0] })
              k += m[0].length
            } else {
              rawTokens.push({ type: "id", value: word[k] })
              k++
            }
          } else {
            rawTokens.push({ type: "id", value: word[k] })
            k++
          }
        }
      }
      i = j
      continue
    }
    if ("+-*/^(),|".includes(ch)) {
      rawTokens.push({ type: "op", value: ch })
      i++
      continue
    }
    // Skip unknown punctuation
    i++
  }

  // Insert implicit multiplication tokens
  const tokens: Token[] = []
  const isValueEnd = (t: Token) =>
    t.type === "num" ||
    (t.type === "id" && !BUILTIN_FUNCS.has(t.value)) ||
    (t.type === "op" && t.value === ")")
  const isValueStart = (t: Token) =>
    t.type === "num" || t.type === "id" || (t.type === "op" && t.value === "(")

  for (let idx = 0; idx < rawTokens.length; idx++) {
    const tok = rawTokens[idx]
    if (tokens.length > 0) {
      const prev = tokens[tokens.length - 1]
      const prevIsFnCall = prev.type === "id" && knownIds.has(prev.value) && tok.type === "op" && tok.value === "("
      if (!prevIsFnCall && isValueEnd(prev) && isValueStart(tok)) {
        // Avoid inserting * between a known user function name and "("
        tokens.push({ type: "op", value: "*" })
      }
    }
    tokens.push(tok)
  }
  return tokens
}

function parseExpression(raw: string, knownIds: Set<string>): ExprNode {
  const tokens = tokenize(raw, knownIds)
  let pos = 0

  const peek = () => tokens[pos]
  const consume = () => tokens[pos++]

  function parseAddSub(): ExprNode {
    let left = parseMulDiv()
    while (peek()?.type === "op" && (peek().value === "+" || peek().value === "-")) {
      const op = consume().value as "+" | "-"
      left = { type: "bin", op, left, right: parseMulDiv() }
    }
    return left
  }

  function parseMulDiv(): ExprNode {
    let left = parseUnary()
    while (peek()?.type === "op" && (peek().value === "*" || peek().value === "/")) {
      const op = consume().value as "*" | "/"
      left = { type: "bin", op, left, right: parseUnary() }
    }
    return left
  }

  function parseUnary(): ExprNode {
    if (peek()?.type === "op" && (peek().value === "-" || peek().value === "+")) {
      const op = consume().value as "-" | "+"
      return { type: "unary", op, arg: parseUnary() }
    }
    return parsePow()
  }

  function parsePow(): ExprNode {
    const base = parsePrimary()
    if (peek()?.type === "op" && peek().value === "^") {
      consume()
      return { type: "bin", op: "^", left: base, right: parseUnary() }
    }
    return base
  }

  function parsePrimary(): ExprNode {
    const tok = peek()
    if (!tok) return { type: "num", value: NaN }
    if (tok.type === "num") {
      consume()
      return { type: "num", value: tok.value }
    }
    if (tok.type === "op" && tok.value === "(") {
      consume()
      const inner = parseAddSub()
      if (peek()?.type === "op" && peek().value === ")") consume()
      return inner
    }
    if (tok.type === "op" && tok.value === "|") {
      consume()
      const inner = parseAddSub()
      if (peek()?.type === "op" && peek().value === "|") consume()
      return { type: "call", name: "abs", args: [inner] }
    }
    if (tok.type === "id") {
      consume()
      if (peek()?.type === "op" && peek().value === "(") {
        consume()
        const args: ExprNode[] = []
        if (!(peek()?.type === "op" && peek().value === ")")) {
          args.push(parseAddSub())
          while (peek()?.type === "op" && peek().value === ",") {
            consume()
            args.push(parseAddSub())
          }
        }
        if (peek()?.type === "op" && peek().value === ")") consume()
        return { type: "call", name: tok.value, args }
      }
      if (tok.value in BUILTIN_CONSTANTS) {
        return { type: "num", value: BUILTIN_CONSTANTS[tok.value] }
      }
      return { type: "var", name: tok.value }
    }
    consume()
    return { type: "num", value: NaN }
  }

  return parseAddSub()
}

function evalNode(node: ExprNode, env: Env, funcs: Map<string, FnDef>, depth = 0): number {
  if (depth > 20) return NaN
  switch (node.type) {
    case "num":
      return node.value
    case "var":
      return node.name in env ? env[node.name] : NaN
    case "unary": {
      const v = evalNode(node.arg, env, funcs, depth + 1)
      return node.op === "-" ? -v : v
    }
    case "bin": {
      const l = evalNode(node.left, env, funcs, depth + 1)
      const r = evalNode(node.right, env, funcs, depth + 1)
      switch (node.op) {
        case "+":
          return l + r
        case "-":
          return l - r
        case "*":
          return l * r
        case "/":
          return l / r
        case "^":
          return Math.pow(l, r)
      }
    }
    case "call": {
      const args = node.args.map((a) => evalNode(a, env, funcs, depth + 1))
      const a = args[0] ?? NaN
      switch (node.name) {
        case "sin":
          return Math.sin(a)
        case "cos":
          return Math.cos(a)
        case "tan":
          return Math.tan(a)
        case "csc":
          return 1 / Math.sin(a)
        case "sec":
          return 1 / Math.cos(a)
        case "cot":
          return 1 / Math.tan(a)
        case "asin":
        case "arcsin":
          return Math.asin(a)
        case "acos":
        case "arccos":
          return Math.acos(a)
        case "atan":
        case "arctan":
          return Math.atan(a)
        case "sinh":
          return Math.sinh(a)
        case "cosh":
          return Math.cosh(a)
        case "tanh":
          return Math.tanh(a)
        case "sqrt":
          return Math.sqrt(a)
        case "abs":
          return Math.abs(a)
        case "ln":
          return Math.log(a)
        case "log":
          return Math.log10(a)
        case "exp":
          return Math.exp(a)
        case "floor":
          return Math.floor(a)
        case "ceil":
          return Math.ceil(a)
        case "round":
          return Math.round(a)
        case "sign":
          return Math.sign(a)
        case "max":
          return Math.max(...args)
        case "min":
          return Math.min(...args)
      }
      const userFn = funcs.get(node.name)
      if (userFn) {
        const localEnv: Env = { ...env }
        userFn.params.forEach((p, idx) => {
          localEnv[p] = args[idx] ?? NaN
        })
        return evalNode(userFn.body, localEnv, funcs, depth + 1)
      }
      return NaN
    }
  }
}

function splitTopLevelComma(str: string): string[] {
  const parts: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < str.length; i++) {
    const c = str[i]
    if (c === "(" || c === "{") depth++
    else if (c === ")" || c === "}") depth--
    else if (c === "," && depth === 0) {
      parts.push(str.slice(start, i).trim())
      start = i + 1
    }
  }
  parts.push(str.slice(start).trim())
  return parts
}

function parseDesmosBlock(raw: string, palette: string[]): {
  settings: GraphSettings
  plots: PlotItem[]
} {
  const settings: GraphSettings = {
    left: -6,
    right: 6,
    bottom: -4,
    top: 4,
    width: 640,
    height: 360,
    grid: true,
  }

  let bodyText = raw
  if (raw.includes("\n---\n") || raw.startsWith("---\n")) {
    const sepIdx = raw.indexOf("---")
    const header = raw.slice(0, sepIdx)
    bodyText = raw.slice(sepIdx + 3)
    for (const pair of header.split(/[;\n]/)) {
      const m = pair.match(/^\s*([a-zA-Z]+)\s*=\s*(.+?)\s*$/)
      if (!m) continue
      const key = m[1].toLowerCase()
      const val = m[2]
      if (key === "grid") settings.grid = val.toLowerCase() !== "false"
      else {
        const num = Number(val)
        if (Number.isFinite(num) && key in settings) {
          ;(settings as unknown as Record<string, number>)[key] = num
        }
      }
    }
  }

  const lines = bodyText
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0)

  const env: Env = {}
  const funcs = new Map<string, FnDef>()
  const knownIds = new Set<string>()
  const rawFnDefs: { name: string; params: string[]; rhs: string }[] = []
  const rawParams: { name: string; rhs: string }[] = []
  const pendingPlots: { raw: string }[] = []

  // Pre-pass: classify definitions and populate knownIds so forward-referenced parameters work
  for (const line of lines) {
    const norm = normalizeLatex(line)
    const fnMatch = norm.match(/^([a-zA-Z][a-zA-Z0-9_]*)\s*\(\s*([a-zA-Z0-9_,\s]+)\s*\)\s*=\s*(.+)$/)
    if (fnMatch) {
      const name = fnMatch[1]
      const params = fnMatch[2].split(",").map((p) => p.trim())
      knownIds.add(name)
      rawFnDefs.push({ name, params, rhs: fnMatch[3] })
      continue
    }
    const paramMatch = norm.match(/^([a-zA-Z][a-zA-Z0-9_]*)\s*=\s*(.+)$/)
    if (paramMatch && paramMatch[1] !== "y" && paramMatch[1] !== "x") {
      knownIds.add(paramMatch[1])
      rawParams.push({ name: paramMatch[1], rhs: paramMatch[2] })
      continue
    }
    pendingPlots.push({ raw: line })
  }

  // Evaluate parameters before compiling function bodies
  for (const p of rawParams) {
    const expr = parseExpression(p.rhs, knownIds)
    const val = evalNode(expr, env, funcs)
    if (Number.isFinite(val)) {
      env[p.name] = val
    } else {
      pendingPlots.push({ raw: `${p.name}=${p.rhs}` })
    }
  }

  // Compile function definitions with all parameter/function names known
  for (const f of rawFnDefs) {
    const localKnown = new Set([...knownIds, ...f.params])
    funcs.set(f.name, { params: f.params, body: parseExpression(f.rhs, localKnown) })
  }

  const plots: PlotItem[] = []
  let colorIdx = 0
  const nextColor = () => palette[colorIdx++ % palette.length]

  for (const item of pendingPlots) {
    const norm = normalizeLatex(item.raw)

    // Parametric curve: (exprX, exprY)
    if (norm.startsWith("(") && norm.endsWith(")")) {
      const inner = norm.slice(1, -1)
      const parts = splitTopLevelComma(inner)
      if (parts.length === 2) {
        const nodeX = parseExpression(parts[0], knownIds)
        const nodeY = parseExpression(parts[1], knownIds)
        plots.push({
          kind: "parametric",
          fx: (t) => evalNode(nodeX, { ...env, t }, funcs),
          fy: (t) => evalNode(nodeY, { ...env, t }, funcs),
          tMin: 0,
          tMax: Math.PI * 2,
          label: item.raw,
          color: nextColor(),
        })
        continue
      }
    }

    // Vertical line: x = const
    const xLineMatch = norm.match(/^x\s*=\s*(.+)$/)
    if (xLineMatch) {
      const node = parseExpression(xLineMatch[1], knownIds)
      const xVal = evalNode(node, env, funcs)
      if (Number.isFinite(xVal)) {
        plots.push({ kind: "vline", x: xVal, label: item.raw, color: nextColor() })
        continue
      }
    }

    // Explicit curve: y = expr OR bare expr
    const yMatch = norm.match(/^y\s*=\s*(.+)$/)
    const rhs = yMatch ? yMatch[1] : norm
    const node = parseExpression(rhs, knownIds)
    plots.push({
      kind: "explicit",
      fn: (x) => evalNode(node, { ...env, x }, funcs),
      label: item.raw,
      color: nextColor(),
    })
  }

  return { settings, plots }
}

function niceStep(range: number, targetTicks: number): number {
  const rough = Math.abs(range) / Math.max(targetTicks, 1)
  const pow10 = Math.pow(10, Math.floor(Math.log10(rough)))
  const mult = rough / pow10
  if (mult < 1.5) return pow10
  if (mult < 3.5) return 2 * pow10
  if (mult < 7.5) return 5 * pow10
  return 10 * pow10
}

function formatTick(v: number): string {
  if (Math.abs(v) < 1e-10) return "0"
  if (Math.abs(v) >= 1000 || Math.abs(v) < 0.01) return v.toExponential(1)
  return Number(v.toPrecision(4)).toString()
}

function drawPlot(
  canvas: HTMLCanvasElement,
  settings: GraphSettings,
  plots: PlotItem[],
  isDark: boolean,
  hover?: { px: number; py: number } | null,
) {
  const dpr = window.devicePixelRatio || 1
  const w = settings.width
  const h = settings.height
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
  }
  const ctx = canvas.getContext("2d")
  if (!ctx) return

  ctx.save()
  ctx.scale(dpr, dpr)

  const bg = isDark ? "#181c23" : "#ffffff"
  const gridColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)"
  const axisColor = isDark ? "rgba(235,240,248,0.6)" : "rgba(30,35,45,0.55)"
  const textColor = isDark ? "rgba(215,222,235,0.75)" : "rgba(60,66,76,0.8)"

  ctx.fillStyle = bg
  ctx.fillRect(0, 0, w, h)

  const { left, right, bottom, top } = settings
  const toPxX = (x: number) => ((x - left) / (right - left)) * w
  const toPxY = (y: number) => ((top - y) / (top - bottom)) * h
  const toMathX = (px: number) => left + (px / w) * (right - left)
  const toMathY = (py: number) => top - (py / h) * (top - bottom)

  const xStep = niceStep(right - left, 8)
  const yStep = niceStep(top - bottom, 6)

  if (settings.grid) {
    ctx.strokeStyle = gridColor
    ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = Math.ceil(left / xStep) * xStep; x <= right; x += xStep) {
      const px = Math.round(toPxX(x)) + 0.5
      ctx.moveTo(px, 0)
      ctx.lineTo(px, h)
    }
    for (let y = Math.ceil(bottom / yStep) * yStep; y <= top; y += yStep) {
      const py = Math.round(toPxY(y)) + 0.5
      ctx.moveTo(0, py)
      ctx.lineTo(w, py)
    }
    ctx.stroke()
  }

  // Axes
  const axisY = Math.min(Math.max(toPxY(0), 0), h)
  const axisX = Math.min(Math.max(toPxX(0), 0), w)
  ctx.strokeStyle = axisColor
  ctx.lineWidth = 1.5
  ctx.beginPath()
  if (bottom <= 0 && top >= 0) {
    ctx.moveTo(0, axisY)
    ctx.lineTo(w, axisY)
  }
  if (left <= 0 && right >= 0) {
    ctx.moveTo(axisX, 0)
    ctx.lineTo(axisX, h)
  }
  ctx.stroke()

  // Tick labels
  ctx.fillStyle = textColor
  ctx.font = "11px ui-monospace, SFMono-Regular, Menlo, monospace"
  ctx.textAlign = "center"
  ctx.textBaseline = axisY > h - 18 ? "bottom" : "top"
  for (let x = Math.ceil(left / xStep) * xStep; x <= right; x += xStep) {
    if (Math.abs(x) < 1e-10) continue
    const px = toPxX(x)
    if (px < 18 || px > w - 18) continue
    ctx.fillText(formatTick(x), px, axisY > h - 18 ? axisY - 4 : axisY + 4)
  }
  ctx.textAlign = axisX < 36 ? "left" : "right"
  ctx.textBaseline = "middle"
  for (let y = Math.ceil(bottom / yStep) * yStep; y <= top; y += yStep) {
    if (Math.abs(y) < 1e-10) continue
    const py = toPxY(y)
    if (py < 12 || py > h - 12) continue
    ctx.fillText(formatTick(y), axisX < 36 ? axisX + 5 : axisX - 5, py)
  }

  // Plot curves
  ctx.lineWidth = 2.25
  ctx.lineJoin = "round"
  for (const plot of plots) {
    ctx.strokeStyle = plot.color
    ctx.beginPath()
    if (plot.kind === "vline") {
      const px = toPxX(plot.x)
      ctx.moveTo(px, 0)
      ctx.lineTo(px, h)
    } else if (plot.kind === "explicit") {
      const samples = Math.max(w * 2, 600)
      let penDown = false
      let prevPy = 0
      for (let i = 0; i <= samples; i++) {
        const x = left + (i / samples) * (right - left)
        const y = plot.fn(x)
        if (!Number.isFinite(y)) {
          penDown = false
          continue
        }
        const px = toPxX(x)
        const py = toPxY(y)
        if (penDown && Math.abs(py - prevPy) < h * 1.5) {
          ctx.lineTo(px, py)
        } else {
          ctx.moveTo(px, py)
          penDown = true
        }
        prevPy = py
      }
    } else if (plot.kind === "parametric") {
      const samples = 800
      let penDown = false
      for (let i = 0; i <= samples; i++) {
        const t = plot.tMin + (i / samples) * (plot.tMax - plot.tMin)
        const x = plot.fx(t)
        const y = plot.fy(t)
        if (!Number.isFinite(x) || !Number.isFinite(y)) {
          penDown = false
          continue
        }
        const px = toPxX(x)
        const py = toPxY(y)
        if (penDown) ctx.lineTo(px, py)
        else {
          ctx.moveTo(px, py)
          penDown = true
        }
      }
    }
    ctx.stroke()
  }

  // Hover crosshair
  if (hover) {
    const mx = toMathX(hover.px)
    const my = toMathY(hover.py)
    ctx.strokeStyle = isDark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.18)"
    ctx.lineWidth = 1
    ctx.setLineDash([4, 4])
    ctx.beginPath()
    ctx.moveTo(hover.px, 0)
    ctx.lineTo(hover.px, h)
    ctx.moveTo(0, hover.py)
    ctx.lineTo(w, hover.py)
    ctx.stroke()
    ctx.setLineDash([])

    const label = `(${mx.toFixed(2)}, ${my.toFixed(2)})`
    const padX = 6
    const tw = ctx.measureText(label).width
    const bx = Math.min(hover.px + 10, w - tw - padX * 2 - 4)
    const by = Math.max(hover.py - 26, 6)
    ctx.fillStyle = isDark ? "rgba(17,19,23,0.9)" : "rgba(255,255,255,0.92)"
    ctx.strokeStyle = axisColor
    ctx.lineWidth = 1
    ctx.fillRect(bx, by, tw + padX * 2, 20)
    ctx.strokeRect(bx, by, tw + padX * 2, 20)
    ctx.fillStyle = isDark ? "#f2f4f8" : "#2b2b2b"
    ctx.textAlign = "left"
    ctx.textBaseline = "middle"
    ctx.fillText(label, bx + padX, by + 10)
  }

  ctx.restore()
}

function collapseDesmosSource(figure: HTMLElement, pre: HTMLElement) {
  const existing = figure.querySelector("details.desmos-source")
  if (existing) {
    figure.appendChild(existing)
    return
  }
  const details = document.createElement("details")
  details.className = "desmos-source"
  const summary = document.createElement("summary")
  summary.textContent = "Show graph source"
  details.appendChild(summary)
  details.appendChild(pre)
  figure.appendChild(details)
}

function renderDesmosBlocks() {
  const center = document.querySelector(".center")
  if (!center) return

  const blocks = center.querySelectorAll('pre[data-language="desmos-graph"]')
  if (blocks.length === 0) return

  const isDark = document.documentElement.getAttribute("saved-theme") === "dark"
  const palette = isDark ? DARK_CURVE_COLORS : LIGHT_CURVE_COLORS

  blocks.forEach((pre) => {
    const preEl = pre as HTMLElement
    const code = preEl.querySelector("code")
    if (!code) return
    const raw = extractCodeText(code)
    if (!raw.trim()) return

    const figure = preEl.closest("figure") as HTMLElement | null
    if (!figure) return

    const oldRender = figure.querySelector(".desmos-render")
    if (oldRender) oldRender.remove()

    try {
      const { settings, plots } = parseDesmosBlock(raw, palette)
      if (plots.length === 0) return

      const wrapper = document.createElement("div")
      wrapper.className = "desmos-render"

      const canvas = document.createElement("canvas")
      canvas.style.width = "100%"
      canvas.style.maxWidth = `${settings.width}px`
      canvas.style.aspectRatio = `${settings.width} / ${settings.height}`
      wrapper.appendChild(canvas)

      // Subtle legend
      if (plots.length > 0) {
        const legend = document.createElement("div")
        legend.className = "desmos-legend"
        for (const p of plots) {
          const item = document.createElement("span")
          item.className = "desmos-legend-item"
          const swatch = document.createElement("span")
          swatch.className = "desmos-legend-swatch"
          swatch.style.backgroundColor = p.color
          const lbl = document.createElement("code")
          lbl.textContent = p.label
          item.appendChild(swatch)
          item.appendChild(lbl)
          legend.appendChild(item)
        }
        wrapper.appendChild(legend)
      }

      drawPlot(canvas, settings, plots, isDark, null)

      canvas.addEventListener("mousemove", (ev) => {
        const rect = canvas.getBoundingClientRect()
        const px = ((ev.clientX - rect.left) / rect.width) * settings.width
        const py = ((ev.clientY - rect.top) / rect.height) * settings.height
        drawPlot(canvas, settings, plots, isDark, { px, py })
      })
      canvas.addEventListener("mouseleave", () => {
        drawPlot(canvas, settings, plots, isDark, null)
      })

      figure.insertBefore(wrapper, figure.firstChild)
      collapseDesmosSource(figure, preEl)
    } catch (err) {
      console.warn("[desmos-graph] failed to render block:", err)
    }
  })
}

document.addEventListener("nav", renderDesmosBlocks)
document.addEventListener("themechange", renderDesmosBlocks)
