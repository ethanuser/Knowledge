import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"

import style from "../styles/listPage.scss"
import { PageList, SortFn } from "../PageList"
import { Root } from "hast"
import { htmlToJsx } from "../../util/jsx"
import { i18n } from "../../i18n"
import { QuartzPluginData } from "../../plugins/vfile"
import { ComponentChildren } from "preact"
import { concatenateResources } from "../../util/resources"
import { trieFromAllFiles } from "../../util/ctx"
// @ts-ignore
import folderSortScript from "../scripts/folderSort.inline"

interface FolderContentOptions {
  showFolderCount: boolean
  showSubfolders: boolean
  sort?: SortFn
}

const defaultOptions: FolderContentOptions = {
  showFolderCount: true,
  showSubfolders: true,
}

export default ((opts?: Partial<FolderContentOptions>) => {
  const options: FolderContentOptions = { ...defaultOptions, ...opts }

  const FolderContent: QuartzComponent = (props: QuartzComponentProps) => {
    const { tree, fileData, allFiles, cfg } = props

    const trie = (props.ctx.trie ??= trieFromAllFiles(allFiles))
    const folder = trie.findNode(fileData.slug!.split("/"))
    if (!folder) {
      return null
    }

    const allPagesInFolder: QuartzPluginData[] =
      folder.children
        .map((node) => {
          if (node.data) {
            return node.data
          }

          if (node.isFolder && options.showSubfolders) {
            const getMostRecentDates = (): QuartzPluginData["dates"] => {
              let maybeDates: QuartzPluginData["dates"] | undefined = undefined
              for (const child of node.children) {
                if (child.data?.dates) {
                  if (!maybeDates) {
                    maybeDates = { ...child.data.dates }
                  } else {
                    if (child.data.dates.created > maybeDates.created) {
                      maybeDates.created = child.data.dates.created
                    }
                    if (child.data.dates.modified > maybeDates.modified) {
                      maybeDates.modified = child.data.dates.modified
                    }
                    if (child.data.dates.published > maybeDates.published) {
                      maybeDates.published = child.data.dates.published
                    }
                  }
                }
              }
              return (
                maybeDates ?? {
                  created: new Date(),
                  modified: new Date(),
                  published: new Date(),
                }
              )
            }

            return {
              slug: node.slug,
              dates: getMostRecentDates(),
              frontmatter: {
                title: node.displayName,
                tags: [],
              },
            }
          }
        })
        .filter((page) => page !== undefined) ?? []
    const cssClasses: string[] = fileData.frontmatter?.cssclasses ?? []
    const classes = cssClasses.join(" ")
    const listProps = {
      ...props,
      sort: options.sort,
      allFiles: allPagesInFolder,
    }

    const content = (
      (tree as Root).children.length === 0
        ? fileData.description
        : htmlToJsx(fileData.filePath!, tree)
    ) as ComponentChildren

    const showControls = allPagesInFolder.length > 20

    return (
      <div class="popover-hint">
        <article class={classes}>{content}</article>
        <div class="page-listing" data-folder-sortable="true">
          {options.showFolderCount && (
            <p class="folder-count-summary">
              {i18n(cfg.locale).pages.folderContent.itemsUnderFolder({
                count: allPagesInFolder.length,
              })}
            </p>
          )}
          {showControls && (
            <div class="folder-filter-bar" role="region" aria-label="Filter folder notes">
              <input
                type="search"
                class="folder-search-input"
                placeholder="Filter notes..."
                aria-label="Filter notes by title"
              />
              <select class="folder-tag-select" aria-label="Filter by subject tag">
                <option value="">All subjects</option>
              </select>
              <select class="folder-status-select" aria-label="Filter by status">
                <option value="">All statuses</option>
                <option value="solid">Solid</option>
                <option value="draft">Draft</option>
                <option value="stub">Stub</option>
              </select>
              <label class="folder-hide-empty-label">
                <input type="checkbox" class="folder-hide-empty" checked />
                Hide empty stubs
              </label>
            </div>
          )}
          <div class="folder-table-header" role="group" aria-label="Folder sort controls">
            <button type="button" class="folder-sort-btn" data-sort-key="created">
              Date Added
              <span class="sort-icons" aria-hidden="true">
                <span class="sort-up">▲</span>
                <span class="sort-down">▼</span>
              </span>
            </button>
            <button type="button" class="folder-sort-btn" data-sort-key="title">
              Title
              <span class="sort-icons" aria-hidden="true">
                <span class="sort-up">▲</span>
                <span class="sort-down">▼</span>
              </span>
            </button>
            <button type="button" class="folder-sort-btn" data-sort-key="tag">
              Tag
              <span class="sort-icons" aria-hidden="true">
                <span class="sort-up">▲</span>
                <span class="sort-down">▼</span>
              </span>
            </button>
          </div>
          <div>
            <PageList {...listProps} />
          </div>
          {showControls && (
            <div class="folder-pagination" aria-label="Pagination">
              <button type="button" class="folder-page-btn folder-page-prev">
                Prev
              </button>
              <span class="folder-page-info"></span>
              <button type="button" class="folder-page-btn folder-page-next">
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    )
  }

  FolderContent.css = concatenateResources(style, PageList.css)
  FolderContent.afterDOMLoaded = folderSortScript
  return FolderContent
}) satisfies QuartzComponentConstructor
