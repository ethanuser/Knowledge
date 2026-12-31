import fs from "node:fs"
import path from "node:path"
import katex from "katex"
import "katex/contrib/mhchem"

const STRICT = process.argv.includes("--strict")
const ROOT = process.cwd()
const CONTENT_DIRS = ["Notes", "Blog"]
const EXTRA_FILES = ["index.md"]

const KATEX_MACROS = {
  "\\cancelto": "\\overset{#1}{\\cancel{#2}}",
}

function normalizeKatexSource(src) {
  return src.replace(/\\overset\{\\lower[^}]*\\circ\}\{\\mathrm\{A\}\}/g, "\\text{\\AA}")
}

function walkFiles(dir) {
  const out = []
  if (!fs.existsSync(dir)) return out
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkFiles(full))
    else out.push(full)
  }
  return out
}

function parseFrontmatter(text) {
  const m = text.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/)
  if (!m) return { fm: "", body: text, hasFm: false }
  return { fm: m[1], body: text.slice(m[0].length), hasFm: true }
}

function extractAliases(fm) {
  const aliases = []
  const lines = fm.split(/\r?\n/)
  let inAlias = false
  for (const ln of lines) {
    const mStart = ln.match(/^(?:aliases|alias|alia)\s*:(.*)$/)
    if (mStart) {
      const rest = mStart[1].trim()
      if (rest) {
        inAlias = false
        const cleaned = rest.replace(/^\[|\]$/g, "")
        for (const p of cleaned.split(",")) {
          const v = p.trim().replace(/^['"]|['"]$/g, "")
          if (v) aliases.push(v)
        }
      } else {
        inAlias = true
      }
      continue
    }
    if (inAlias) {
      const item = ln.match(/^\s*-\s*(.+)$/)
      if (item) {
        aliases.push(item[1].trim().replace(/^['"]|['"]$/g, ""))
        continue
      }
      if (/^[A-Za-z0-9_-]+\s*:/.test(ln)) inAlias = false
    }
  }
  return aliases
}

const mdFiles = []
for (const d of CONTENT_DIRS) {
  for (const f of walkFiles(path.join(ROOT, d))) {
    if (f.endsWith(".md")) mdFiles.push(f)
  }
}
for (const f of EXTRA_FILES) {
  const full = path.join(ROOT, f)
  if (fs.existsSync(full)) mdFiles.push(full)
}

const assetFiles = walkFiles(path.join(ROOT, "Assets")).concat(walkFiles(path.join(ROOT, "Images")))
const assetNames = new Set(assetFiles.map((f) => path.basename(f).toLowerCase()))
const usedAssets = new Set()

const stems = new Map()
for (const f of mdFiles) {
  const stem = path.basename(f, ".md").toLowerCase()
  stems.set(stem, path.relative(ROOT, f))
}

const katexErrors = []
const brokenEmbeds = []
const brokenLinks = new Map()
const legacyAliasKeys = []
const aliasCollisions = []
const missingStatus = []
const unfinishedEqs = []
const emptyBullets = []
const statusCounts = { solid: 0, draft: 0, stub: 0, other: 0 }
let draftCount = 0
let emptyCount = 0

for (const f of mdFiles) {
  const rel = path.relative(ROOT, f)
  const raw = fs.readFileSync(f, "utf8")
  const { fm, body, hasFm } = parseFrontmatter(raw)
  const isDraft = /^draft:\s*true\b/m.test(fm)
  if (isDraft) draftCount++

  if (rel.startsWith("Notes/")) {
    if (/^(alia|alias)\s*:/m.test(fm)) legacyAliasKeys.push(rel)
    const sm = fm.match(/^status:\s*(\S+)/m)
    if (!hasFm || !sm) {
      missingStatus.push(rel)
    } else {
      const st = sm[1].toLowerCase()
      if (st in statusCounts) statusCounts[st]++
      else statusCounts.other++
    }
  }

  for (const alias of extractAliases(fm)) {
    const low = alias.toLowerCase()
    if (stems.has(low) && stems.get(low) !== rel) {
      aliasCollisions.push(`${rel} alias "${alias}" collides with ${stems.get(low)}`)
    }
  }

  // Strip fenced code blocks
  const noCode = body.replace(/```[\s\S]*?```/g, "")

  // Count content words (excluding pure tag lines)
  const nonTagLines = noCode
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !/^(#[A-Za-z][A-Za-z0-9_/-]*\s*)+$/.test(l))
  const words = nonTagLines.join(" ").match(/\S+/g)?.length ?? 0
  if (words === 0 && !isDraft) emptyCount++

  // Wikilinks & embeds
  const wlRe = /(!?)\[\[([^\]]+)\]\]/g
  let wm
  while ((wm = wlRe.exec(noCode)) !== null) {
    const isEmbed = wm[1] === "!"
    const target = wm[2].split("|")[0].split("#")[0].trim()
    if (!target) continue
    const low = target.toLowerCase()
    const base = path.basename(target).toLowerCase()
    if (isEmbed) {
      usedAssets.add(base)
      if (!stems.has(low) && !assetNames.has(base) && !assetNames.has(low)) {
        brokenEmbeds.push(`${rel}: ![[${wm[2]}]]`)
      }
    } else if (!isDraft) {
      if (!stems.has(low) && !assetNames.has(base)) {
        brokenLinks.set(target, (brokenLinks.get(target) ?? 0) + 1)
      }
    }
  }

  if (isDraft) continue

  // KaTeX check
  const displayRe = /\$\$([\s\S]*?)\$\$/g
  let mm
  while ((mm = displayRe.exec(noCode)) !== null) {
    const expr = normalizeKatexSource(mm[1].trim())
    if (!expr) continue
    try {
      katex.renderToString(expr, {
        displayMode: true,
        throwOnError: true,
        strict: "ignore",
        macros: KATEX_MACROS,
      })
    } catch (e) {
      katexErrors.push(`${rel} [display]: ${e.message}`)
    }
  }
  const noDisplay = noCode.replace(displayRe, "")
  const inlineRe = /(?<!\\)\$(?!\$)([^\n$]+?)(?<!\\)\$/g
  while ((mm = inlineRe.exec(noDisplay)) !== null) {
    const expr = normalizeKatexSource(mm[1])
    try {
      katex.renderToString(expr, {
        displayMode: false,
        throwOnError: true,
        strict: "ignore",
        macros: KATEX_MACROS,
      })
    } catch (e) {
      katexErrors.push(`${rel} [inline]: ${e.message}`)
    }
  }

  // Unfinished equations (`=$` at end of line) & dangling empty bullets
  for (const ln of noCode.split(/\r?\n/)) {
    if (/=\s*\$/.test(ln) && !/=\s*\$\$/.test(ln) && !/\$\s*[^$\s]/.test(ln.split("=").slice(1).join("="))) {
      unfinishedEqs.push(`${rel}: ${ln.trim().slice(0, 80)}`)
    }
    if (/^[ \t]*[*-][ \t]*$/.test(ln)) {
      emptyBullets.push(rel)
    }
  }
}

const unusedAssets = assetFiles.filter((f) => !usedAssets.has(path.basename(f).toLowerCase()))

console.log("=== Knowledge Vault Audit ===")
console.log(`Total notes scanned: ${mdFiles.length} (${draftCount} marked draft)`)
console.log(
  `Notes status: solid=${statusCounts.solid}, draft=${statusCounts.draft}, stub=${statusCounts.stub}, other=${statusCounts.other}, missing=${missingStatus.length}`,
)
console.log(`Empty non-draft notes (0 content words): ${emptyCount}`)
console.log(`KaTeX errors (non-draft): ${katexErrors.length}`)
for (const e of katexErrors.slice(0, 15)) console.log(`  - ${e}`)
console.log(`Broken embeds: ${brokenEmbeds.length}`)
for (const e of brokenEmbeds.slice(0, 15)) console.log(`  - ${e}`)
console.log(`Legacy alias:/alia: keys: ${legacyAliasKeys.length}`)
for (const f of legacyAliasKeys.slice(0, 10)) console.log(`  - ${f}`)
console.log(`Alias-vs-filename collisions: ${aliasCollisions.length}`)
for (const c of aliasCollisions) console.log(`  - ${c}`)
console.log(`Unique broken wikilinks (non-draft): ${brokenLinks.size}`)
const topBroken = [...brokenLinks.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)
for (const [k, v] of topBroken) console.log(`  - [[${k}]] (${v}x)`)
console.log(`Dangling empty bullet files: ${new Set(emptyBullets).size}`)
console.log(`Unfinished '=$' lines: ${unfinishedEqs.length}`)
for (const u of unfinishedEqs.slice(0, 10)) console.log(`  - ${u}`)
console.log(`Assets: ${assetFiles.length} total, ${unusedAssets.length} unreferenced in Knowledge/`)

if (STRICT && (katexErrors.length > 0 || brokenEmbeds.length > 0)) {
  process.exit(1)
}
