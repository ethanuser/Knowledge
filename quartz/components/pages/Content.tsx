import { ComponentChildren } from "preact"
import { htmlToJsx } from "../../util/jsx"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"

function isEmptyNoteBody(text: string | undefined): boolean {
  if (!text) return true
  const nonTag = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^(#[A-Za-z][A-Za-z0-9_/-]*\s*)+$/.test(l))
    .join(" ")
    .trim()
  return nonTag.length === 0
}

const Content: QuartzComponent = ({ fileData, tree }: QuartzComponentProps) => {
  const content = htmlToJsx(fileData.filePath!, tree) as ComponentChildren
  const classes: string[] = fileData.frontmatter?.cssclasses ?? []
  const classString = ["popover-hint", ...classes].join(" ")
  const isNotePage =
    fileData.slug?.startsWith("Notes/") || fileData.slug?.startsWith("notes/")
  const showStubBanner =
    isNotePage &&
    (isEmptyNoteBody(fileData.text) ||
      (fileData.frontmatter?.status === "stub" && (fileData.text?.trim().length ?? 0) < 40))

  return (
    <article class={classString}>
      {content}
      {showStubBanner && (
        <aside class="stub-banner" role="note">
          <strong>Stub note</strong> — This entry is still brief or awaiting expansion. Explore
          connected concepts using <em>Backlinks</em> or the <em>Graph View</em>.
        </aside>
      )}
    </article>
  )
}

export default (() => Content) satisfies QuartzComponentConstructor
