import remarkMath from "remark-math"
import rehypeKatex from "rehype-katex"
import rehypeMathjax from "rehype-mathjax/svg"
// Register KaTeX mhchem extension so \ce and chemistry notation render at build time.
// @ts-ignore
import "katex/contrib/mhchem"
//@ts-ignore
import rehypeTypst from "@myriaddreamin/rehype-typst"
import { QuartzTransformerPlugin } from "../types"
import { KatexOptions } from "katex"
import { Options as MathjaxOptions } from "rehype-mathjax/svg"
//@ts-ignore
import { Options as TypstOptions } from "@myriaddreamin/rehype-typst"

interface Options {
  renderEngine: "katex" | "mathjax" | "typst"
  customMacros: MacroType
  katexOptions: Omit<KatexOptions, "macros" | "output">
  mathJaxOptions: Omit<MathjaxOptions, "macros">
  typstOptions: TypstOptions
}

// mathjax macros
export type Args = boolean | number | string | null
interface MacroType {
  [key: string]: string | Args[]
}

const DEFAULT_KATEX_MACROS: MacroType = {
  "\\cancelto": "\\overset{#1}{\\cancel{#2}}",
}

/**
 * Rewrite MathJax-only LaTeX idioms (such as `\overset{\lower.5em\circ}{\mathrm{A}}`
 * used in Obsidian for Angstrom) into KaTeX-compatible equivalents at build time
 * without altering the user's source Markdown.
 */
function normalizeKatexSource(src: string): string {
  let out = src.replace(/\\overset\{\\lower[^}]*\\circ\}\{\\mathrm\{A\}\}/g, "\\text{\\AA}")
  // Put display-math delimiters on their own lines so remark-math parses
  // Obsidian-style `## $$expr\n...\n$$` and `* $$` blocks cleanly without
  // altering the user's source Markdown.
  out = out.replace(
    /^([ \t]*)(?:[*-][ \t]+)?\$\$([^\n$]+?)\n([\s\S]*?)\n?([ \t]*)\$\$([ \t]*(?:\^[A-Za-z0-9-]+)?)$/gm,
    (_m, indent, first, mid, _endIndent, tail) => {
      const body = [first, mid].filter((s) => s.trim().length > 0).join("\n")
      const cleanedBody = body.replace(/\n[ \t]*\n/g, "\n")
      return `${indent}\n$$\n${cleanedBody}\n$$\n${tail ? `${tail}\n` : ""}`
    },
  )
  // Ensure list-item openers like `* $$` start display math on a new line
  // (NOTE: `$$$$` emits two literal `$` chars in JS String.replace)
  out = out.replace(/^([ \t]*)[*-][ \t]*\$\$[ \t]*$/gm, "$1\n$$$$")
  return out
}

export const Latex: QuartzTransformerPlugin<Partial<Options>> = (opts) => {
  const engine = opts?.renderEngine ?? "katex"
  const macros = { ...DEFAULT_KATEX_MACROS, ...(opts?.customMacros ?? {}) }
  return {
    name: "Latex",
    textTransform(_ctx, src) {
      if (engine === "katex") {
        return normalizeKatexSource(src)
      }
      return src
    },
    markdownPlugins() {
      return [remarkMath]
    },
    htmlPlugins() {
      switch (engine) {
        case "katex": {
          return [
            [
              rehypeKatex,
              {
                output: "htmlAndMathml",
                macros,
                strict: "ignore",
                ...(opts?.katexOptions ?? {}),
              },
            ],
          ]
        }
        case "typst": {
          return [[rehypeTypst, opts?.typstOptions ?? {}]]
        }
        default:
        case "mathjax": {
          return [
            [
              rehypeMathjax,
              {
                ...(opts?.mathJaxOptions ?? {}),
                tex: {
                  ...(opts?.mathJaxOptions?.tex ?? {}),
                  macros,
                },
              },
            ],
          ]
        }
      }
    },
    externalResources() {
      switch (engine) {
        case "katex":
          return {
            css: [{ content: "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" }],
            js: [
              {
                src: "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js",
                loadTime: "afterDOMReady",
                contentType: "external",
              },
              {
                // keep mhchem available for any runtime KaTeX re-rendering scenarios
                src: "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/mhchem.min.js",
                loadTime: "afterDOMReady",
                contentType: "external",
              },
              {
                // fix copy behaviour: https://github.com/KaTeX/KaTeX/blob/main/contrib/copy-tex/README.md
                src: "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/copy-tex.min.js",
                loadTime: "afterDOMReady",
                contentType: "external",
              },
            ],
          }
      }
    },
  }
}
