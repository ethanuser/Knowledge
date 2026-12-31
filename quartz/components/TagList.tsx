import { FullSlug, resolveRelative } from "../util/path"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { classNames } from "../util/lang"
import { getTagStyleVars } from "../util/graphColors"

const TagList: QuartzComponent = ({ fileData, displayClass }: QuartzComponentProps) => {
  const tags = fileData.frontmatter?.tags
  const status = fileData.frontmatter?.status
  const isNotePage =
    fileData.slug?.startsWith("Notes/") || fileData.slug?.startsWith("notes/")
  const showStatus = isNotePage && typeof status === "string" && ["stub", "draft", "solid"].includes(status)

  if ((tags && tags.length > 0) || showStatus) {
    return (
      <ul class={classNames(displayClass, "tags")}>
        {tags?.map((tag) => {
          const linkDest = resolveRelative(fileData.slug!, `tags/${tag}` as FullSlug)
          const tagStyle = getTagStyleVars(tag)
          return (
            <li>
              <a
                href={linkDest}
                class={tagStyle ? "internal tag-link themed-tag" : "internal tag-link"}
                style={tagStyle}
              >
                {tag}
              </a>
            </li>
          )
        })}
        {showStatus && (
          <li class="status-chip-li">
            <span class={`status-chip status-${status}`} title={`Note status: ${status}`}>
              {status}
            </span>
          </li>
        )}
      </ul>
    )
  } else {
    return null
  }
}

TagList.css = `
.tags {
  list-style: none;
  display: flex;
  padding-left: 0;
  gap: 0.4rem;
  margin: 1rem 0;
  flex-wrap: wrap;
  align-items: center;
}

.section-li > .section > .tags {
  justify-content: flex-end;
}
  
.tags > li {
  display: inline-block;
  white-space: nowrap;
  margin: 0;
  overflow-wrap: normal;
}

a.internal.tag-link {
  border-radius: 8px;
  background-color: var(--highlight);
  padding: 0.2rem 0.4rem;
  margin: 0 0.1rem;
}
`

export default (() => TagList) satisfies QuartzComponentConstructor
