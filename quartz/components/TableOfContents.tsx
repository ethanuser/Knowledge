import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import legacyStyle from "./styles/legacyToc.scss"
import modernStyle from "./styles/toc.scss"
import { classNames } from "../util/lang"
import katex from "katex"
import "katex/contrib/mhchem"

// @ts-ignore
import script from "./scripts/toc.inline"
import { i18n } from "../i18n"
import OverflowListFactory from "./OverflowList"
import { concatenateResources } from "../util/resources"

interface Options {
  layout: "modern" | "legacy"
}

const defaultOptions: Options = {
  layout: "modern",
}

const TOC_KATEX_MACROS: Record<string, string> = {
  "\\cancelto": "\\overset{#1}{\\cancel{#2}}",
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

function normalizeKatexSource(src: string): string {
  return src.replace(/\\overset\{\\lower[^}]*\\circ\}\{\\mathrm\{A\}\}/g, "\\text{\\AA}")
}

function renderMathSegment(expr: string): string {
  const cleaned = normalizeKatexSource(expr.trim())
  return katex.renderToString(cleaned, {
    output: "htmlAndMathml",
    throwOnError: false,
    strict: "ignore",
    displayMode: false,
    macros: TOC_KATEX_MACROS,
  })
}

function renderTocEntryHtml(text: string): { isHtml: boolean; value: string } {
  const trimmed = text.trim()

  // Mixed prose + inline/display math headings preserve $...$ delimiters from toc.ts.
  if (trimmed.includes("$")) {
    const parts: string[] = []
    const mathRe = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g
    let lastIndex = 0
    let match: RegExpExecArray | null
    let foundMath = false

    while ((match = mathRe.exec(trimmed)) !== null) {
      foundMath = true
      if (match.index > lastIndex) {
        parts.push(escapeHtml(trimmed.slice(lastIndex, match.index)))
      }
      const expr = match[1] ?? match[2] ?? ""
      parts.push(renderMathSegment(expr))
      lastIndex = mathRe.lastIndex
    }

    if (foundMath) {
      if (lastIndex < trimmed.length) {
        parts.push(escapeHtml(trimmed.slice(lastIndex)))
      }
      return { isHtml: true, value: parts.join("") }
    }
  }

  // Fallback for pure LaTeX headings without delimiters
  const looksLikeLatex = /\\|[_^{}]|\\left|\\right|\\frac|\\int|\\sum|\\delta|\\nabla/.test(trimmed)
  if (looksLikeLatex) {
    return { isHtml: true, value: renderMathSegment(trimmed) }
  }

  return { isHtml: false, value: text }
}

let numTocs = 0

export default ((opts?: Partial<Options>) => {
  const layout = opts?.layout ?? defaultOptions.layout
  const { OverflowList, overflowListAfterDOMLoaded } = OverflowListFactory()
  const TableOfContents: QuartzComponent = ({
    fileData,
    displayClass,
    cfg,
  }: QuartzComponentProps) => {
    if (!fileData.toc) {
      return null
    }

    const id = `toc-${numTocs++}`
    return (
      <div class={classNames(displayClass, "toc")}>
        <button
          type="button"
          class={fileData.collapseToc ? "collapsed toc-header" : "toc-header"}
          aria-controls={id}
          aria-expanded={!fileData.collapseToc}
        >
          <h3>{i18n(cfg.locale).components.tableOfContents.title}</h3>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="fold"
          >
            <polyline points="6 9 12 15 18 9"></polyline>
          </svg>
        </button>
        <OverflowList
          id={id}
          class={fileData.collapseToc ? "collapsed toc-content" : "toc-content"}
        >
          {fileData.toc.map((tocEntry) => {
            const rendered = renderTocEntryHtml(tocEntry.text)
            return (
              <li key={tocEntry.slug} class={`depth-${tocEntry.depth}`}>
                <a href={`#${tocEntry.slug}`} data-for={tocEntry.slug}>
                  {rendered.isHtml ? (
                    <span dangerouslySetInnerHTML={{ __html: rendered.value }} />
                  ) : (
                    rendered.value
                  )}
                </a>
              </li>
            )
          })}
        </OverflowList>
      </div>
    )
  }

  TableOfContents.css = modernStyle
  TableOfContents.afterDOMLoaded = concatenateResources(script, overflowListAfterDOMLoaded)

  const LegacyTableOfContents: QuartzComponent = ({ fileData, cfg }: QuartzComponentProps) => {
    if (!fileData.toc) {
      return null
    }
    return (
      <details class="toc" open={!fileData.collapseToc}>
        <summary>
          <h3>{i18n(cfg.locale).components.tableOfContents.title}</h3>
        </summary>
        <ul>
          {fileData.toc.map((tocEntry) => {
            const rendered = renderTocEntryHtml(tocEntry.text)
            return (
              <li key={tocEntry.slug} class={`depth-${tocEntry.depth}`}>
                <a href={`#${tocEntry.slug}`} data-for={tocEntry.slug}>
                  {rendered.isHtml ? (
                    <span dangerouslySetInnerHTML={{ __html: rendered.value }} />
                  ) : (
                    rendered.value
                  )}
                </a>
              </li>
            )
          })}
        </ul>
      </details>
    )
  }
  LegacyTableOfContents.css = legacyStyle

  return layout === "modern" ? TableOfContents : LegacyTableOfContents
}) satisfies QuartzComponentConstructor
