import { QuartzTransformerPlugin } from "../types"
import { Root, PhrasingContent } from "mdast"
import { visit } from "unist-util-visit"
import { toString } from "mdast-util-to-string"
import Slugger from "github-slugger"

export interface Options {
  maxDepth: 1 | 2 | 3 | 4 | 5 | 6
  minEntries: number
  showByDefault: boolean
  collapseByDefault: boolean
}

const defaultOptions: Options = {
  maxDepth: 3,
  minEntries: 1,
  showByDefault: true,
  collapseByDefault: false,
}

interface TocEntry {
  depth: number
  text: string
  slug: string // this is just the anchor (#some-slug), not the canonical slug
}

/**
 * Serialize heading children while preserving inlineMath delimiters ($...$)
 * so TableOfContents.tsx can render ONLY math segments via KaTeX without
 * breaking mixed prose + math headings.
 */
function serializeHeadingWithMath(nodes: PhrasingContent[]): string {
  return nodes
    .map((child: any) => {
      if (child.type === "inlineMath" && typeof child.value === "string") {
        return `$${child.value}$`
      }
      if (child.type === "math" && typeof child.value === "string") {
        return `$$${child.value}$$`
      }
      if (Array.isArray(child.children)) {
        return serializeHeadingWithMath(child.children)
      }
      return toString(child)
    })
    .join("")
}

const slugAnchor = new Slugger()
export const TableOfContents: QuartzTransformerPlugin<Partial<Options>> = (userOpts) => {
  const opts = { ...defaultOptions, ...userOpts }
  return {
    name: "TableOfContents",
    markdownPlugins() {
      return [
        () => {
          return async (tree: Root, file) => {
            const display = file.data.frontmatter?.enableToc ?? opts.showByDefault
            if (display) {
              slugAnchor.reset()
              const toc: TocEntry[] = []
              let highestDepth: number = opts.maxDepth
              visit(tree, "heading", (node) => {
                if (node.depth <= opts.maxDepth) {
                  const plainText = toString(node)
                  const displayText = serializeHeadingWithMath(node.children as PhrasingContent[])
                  highestDepth = Math.min(highestDepth, node.depth)
                  toc.push({
                    depth: node.depth,
                    text: displayText,
                    slug: slugAnchor.slug(plainText),
                  })
                }
              })

              if (toc.length > 0 && toc.length > opts.minEntries) {
                file.data.toc = toc.map((entry) => ({
                  ...entry,
                  depth: entry.depth - highestDepth,
                }))
                file.data.collapseToc = opts.collapseByDefault
              }
            }
          }
        },
      ]
    },
  }
}

declare module "vfile" {
  interface DataMap {
    toc: TocEntry[]
    collapseToc: boolean
  }
}
