import { FileTrieNode } from "../../util/fileTrie"
import { FullSlug, resolveRelative, simplifySlug } from "../../util/path"
import { ContentDetails } from "../../plugins/emitters/contentIndex"
import { OBSIDIAN_TAG_COLORS_LIGHT, OBSIDIAN_TAG_COLORS_DARK } from "../../util/graphColors"

type MaybeHTMLElement = HTMLElement | undefined

interface ParsedOptions {
  folderClickBehavior: "collapse" | "link"
  folderDefaultState: "collapsed" | "open"
  useSavedState: boolean
  sortFn: (a: FileTrieNode, b: FileTrieNode) => number
  filterFn: (node: FileTrieNode) => boolean
  mapFn: (node: FileTrieNode) => void
  order: ("sort" | "filter" | "map")[]
}

type FolderState = {
  path: string
  collapsed: boolean
}

const SUBJECT_ORDER = [
  "Physics",
  "Math",
  "Biology",
  "Biochemistry",
  "Chemistry",
  "Computers",
  "Psychology",
  "Engineering",
  "Medicine",
  "Sociology",
  "Health",
  "Economics",
  "Philosophy",
  "Linguistics",
  "Skills",
]

let currentExplorerState: Array<FolderState> = []
function toggleExplorer(this: HTMLElement) {
  const nearestExplorer = this.closest(".explorer") as HTMLElement
  if (!nearestExplorer) return
  const explorerCollapsed = nearestExplorer.classList.toggle("collapsed")
  nearestExplorer.setAttribute(
    "aria-expanded",
    nearestExplorer.getAttribute("aria-expanded") === "true" ? "false" : "true",
  )

  if (!explorerCollapsed) {
    document.documentElement.classList.add("mobile-no-scroll")
  } else {
    document.documentElement.classList.remove("mobile-no-scroll")
  }
}

function toggleFolder(evt: MouseEvent) {
  evt.stopPropagation()
  const target = evt.currentTarget as MaybeHTMLElement
  if (!target) return

  const folderContainer = target.closest(".folder-container") as MaybeHTMLElement
  if (!folderContainer) return
  const childFolderContainer = folderContainer.nextElementSibling as MaybeHTMLElement
  if (!childFolderContainer) return

  childFolderContainer.classList.toggle("open")

  const isCollapsed = !childFolderContainer.classList.contains("open")
  setFolderState(childFolderContainer, isCollapsed)

  const iconBtn = folderContainer.querySelector(".folder-icon-btn")
  if (iconBtn) {
    iconBtn.setAttribute("aria-expanded", String(!isCollapsed))
  }

  const folderPath = folderContainer.dataset.folderpath
  if (folderPath) {
    const existing = currentExplorerState.find((item) => item.path === folderPath)
    if (existing) {
      existing.collapsed = isCollapsed
    } else {
      currentExplorerState.push({ path: folderPath, collapsed: isCollapsed })
    }
    localStorage.setItem("fileTree", JSON.stringify(currentExplorerState))
  }
}

function createFileNode(currentSlug: FullSlug, node: FileTrieNode): HTMLLIElement {
  const template = document.getElementById("template-file") as HTMLTemplateElement
  const clone = template.content.cloneNode(true) as DocumentFragment
  const li = clone.querySelector("li") as HTMLLIElement
  const a = li.querySelector("a") as HTMLAnchorElement
  a.href = resolveRelative(currentSlug, node.slug)
  a.dataset.for = node.slug
  a.textContent = node.displayName

  if (currentSlug === node.slug) {
    a.classList.add("active")
  }

  return li
}

function groupNotesBySubject(notesNode: FileTrieNode, currentSlug: FullSlug): Map<string, FileTrieNode[]> {
  const groups = new Map<string, FileTrieNode[]>()
  const remaining: FileTrieNode[] = []

  for (const child of notesNode.children) {
    if (child.isFolder) {
      remaining.push(child)
      continue
    }
    // Skip empty stub notes from sidebar Explorer
    if (child.data?.isEmpty) continue

    const tags = child.data?.tags ?? []
    let primary = "Other"
    for (const tag of tags) {
      const matched = SUBJECT_ORDER.find((s) => s.toLowerCase() === tag.toLowerCase())
      if (matched) {
        primary = matched
        break
      }
    }
    const list = groups.get(primary) ?? []
    list.push(child)
    groups.set(primary, list)
  }

  // Keep alphabetical order inside each subject group
  for (const [, list] of groups) {
    list.sort((a, b) =>
      a.displayName.localeCompare(b.displayName, undefined, { numeric: true, sensitivity: "base" }),
    )
  }
  void currentSlug
  return groups
}

function createVirtualSubjectFolderNode(
  currentSlug: FullSlug,
  subject: string,
  children: FileTrieNode[],
  opts: ParsedOptions,
): HTMLLIElement {
  const template = document.getElementById("template-folder") as HTMLTemplateElement
  const clone = template.content.cloneNode(true) as DocumentFragment
  const li = clone.querySelector("li") as HTMLLIElement
  const folderContainer = li.querySelector(".folder-container") as HTMLElement
  const titleContainer = folderContainer.querySelector("div") as HTMLElement
  const folderOuter = li.querySelector(".folder-outer") as HTMLElement
  const ul = folderOuter.querySelector("ul") as HTMLUListElement
  const iconBtn = folderContainer.querySelector(".folder-icon-btn") as HTMLButtonElement | null

  const virtualPath = `virtual:notes/${subject.toLowerCase()}`
  folderContainer.dataset.folderpath = virtualPath
  folderContainer.classList.add("virtual-subject-folder")

  const key = subject.toLowerCase()
  const lightColor = OBSIDIAN_TAG_COLORS_LIGHT[key]
  const darkColor = OBSIDIAN_TAG_COLORS_DARK[key]

  const dot = document.createElement("span")
  dot.className = "subject-dot"
  if (lightColor) dot.style.setProperty("--tag-color-light", lightColor)
  if (darkColor) dot.style.setProperty("--tag-color-dark", darkColor)

  const labelText = `${subject}`
  const countSpan = document.createElement("span")
  countSpan.className = "folder-count"
  countSpan.textContent = String(children.length)

  if (subject !== "Other" && opts.folderClickBehavior === "link") {
    const button = titleContainer.querySelector(".folder-button") as HTMLElement
    const a = document.createElement("a")
    a.href = resolveRelative(currentSlug, `tags/${subject}` as FullSlug)
    a.dataset.for = `tags/${subject}`
    a.className = "folder-title"
    a.appendChild(dot)
    a.appendChild(document.createTextNode(labelText))
    a.appendChild(countSpan)
    button.replaceWith(a)
  } else {
    const button = titleContainer.querySelector(".folder-button") as HTMLElement
    const span = button.querySelector(".folder-title") as HTMLElement
    span.appendChild(dot)
    span.appendChild(document.createTextNode(labelText))
    span.appendChild(countSpan)
  }

  const containsActive = children.some((c) => c.slug === currentSlug)
  const savedCollapsed = currentExplorerState.find((item) => item.path === virtualPath)?.collapsed
  const isCollapsed = containsActive ? false : (savedCollapsed ?? true)

  if (!isCollapsed) {
    folderOuter.classList.add("open")
  }
  if (iconBtn) {
    iconBtn.setAttribute("aria-expanded", String(!isCollapsed))
  }

  for (const child of children) {
    ul.appendChild(createFileNode(currentSlug, child))
  }

  return li
}

function createFolderNode(
  currentSlug: FullSlug,
  node: FileTrieNode,
  opts: ParsedOptions,
): HTMLLIElement {
  const template = document.getElementById("template-folder") as HTMLTemplateElement
  const clone = template.content.cloneNode(true) as DocumentFragment
  const li = clone.querySelector("li") as HTMLLIElement
  const folderContainer = li.querySelector(".folder-container") as HTMLElement
  const titleContainer = folderContainer.querySelector("div") as HTMLElement
  const folderOuter = li.querySelector(".folder-outer") as HTMLElement
  const ul = folderOuter.querySelector("ul") as HTMLUListElement
  const iconBtn = folderContainer.querySelector(".folder-icon-btn") as HTMLButtonElement | null

  const folderPath = node.slug
  folderContainer.dataset.folderpath = folderPath

  if (currentSlug === folderPath) {
    folderContainer.classList.add("active")
  }

  const isNotesFolder = node.slugSegment.toLowerCase() === "notes"

  if (opts.folderClickBehavior === "link") {
    const button = titleContainer.querySelector(".folder-button") as HTMLElement
    const a = document.createElement("a")
    a.href = resolveRelative(currentSlug, folderPath)
    a.dataset.for = folderPath
    a.className = "folder-title"
    a.textContent = node.displayName
    button.replaceWith(a)
  } else {
    const span = titleContainer.querySelector(".folder-title") as HTMLElement
    span.textContent = node.displayName
  }

  const isCollapsed =
    currentExplorerState.find((item) => item.path === folderPath)?.collapsed ??
    opts.folderDefaultState === "collapsed"

  const simpleFolderPath = simplifySlug(folderPath)
  const folderIsPrefixOfCurrentSlug =
    simpleFolderPath === currentSlug.slice(0, simpleFolderPath.length)

  if (!isCollapsed || folderIsPrefixOfCurrentSlug) {
    folderOuter.classList.add("open")
  }
  if (iconBtn) {
    iconBtn.setAttribute("aria-expanded", String(!isCollapsed || folderIsPrefixOfCurrentSlug))
  }

  if (isNotesFolder) {
    const groups = groupNotesBySubject(node, currentSlug)
    const orderedKeys = [...groups.keys()].sort((a, b) => {
      if (a === "Other") return 1
      if (b === "Other") return -1
      return (groups.get(b)?.length ?? 0) - (groups.get(a)?.length ?? 0)
    })
    for (const key of orderedKeys) {
      const items = groups.get(key)
      if (!items || items.length === 0) continue
      ul.appendChild(createVirtualSubjectFolderNode(currentSlug, key, items, opts))
    }
  } else {
    for (const child of node.children) {
      if (!child.isFolder && child.data?.isEmpty) continue
      const childNode = child.isFolder
        ? createFolderNode(currentSlug, child, opts)
        : createFileNode(currentSlug, child)
      ul.appendChild(childNode)
    }
  }

  return li
}

async function setupExplorer(currentSlug: FullSlug) {
  const allExplorers = document.querySelectorAll("div.explorer") as NodeListOf<HTMLElement>

  for (const explorer of allExplorers) {
    const dataFns = JSON.parse(explorer.dataset.dataFns || "{}")
    const opts: ParsedOptions = {
      folderClickBehavior: (explorer.dataset.behavior || "collapse") as "collapse" | "link",
      folderDefaultState: (explorer.dataset.collapsed || "collapsed") as "collapsed" | "open",
      useSavedState: explorer.dataset.savestate === "true",
      order: dataFns.order || ["filter", "map", "sort"],
      sortFn: new Function("return " + (dataFns.sortFn || "undefined"))(),
      filterFn: new Function("return " + (dataFns.filterFn || "undefined"))(),
      mapFn: new Function("return " + (dataFns.mapFn || "undefined"))(),
    }

    const storageTree = localStorage.getItem("fileTree")
    const serializedExplorerState = storageTree && opts.useSavedState ? JSON.parse(storageTree) : []
    const oldIndex = new Map<string, boolean>(
      serializedExplorerState.map((entry: FolderState) => [entry.path, entry.collapsed]),
    )

    const data = await fetchData
    const entries = [...Object.entries(data)] as [FullSlug, ContentDetails][]
    const trie = FileTrieNode.fromEntries(entries)

    for (const fn of opts.order) {
      switch (fn) {
        case "filter":
          if (opts.filterFn) trie.filter(opts.filterFn)
          break
        case "map":
          if (opts.mapFn) trie.map(opts.mapFn)
          break
        case "sort":
          if (opts.sortFn) trie.sort(opts.sortFn)
          break
      }
    }

    const folderPaths = trie.getFolderPaths()
    currentExplorerState = folderPaths.map((path) => {
      const previousState = oldIndex.get(path)
      return {
        path,
        collapsed:
          previousState === undefined ? opts.folderDefaultState === "collapsed" : previousState,
      }
    })
    // Preserve virtual subject folder states too
    for (const [k, v] of oldIndex.entries()) {
      if (k.startsWith("virtual:")) {
        currentExplorerState.push({ path: k, collapsed: v })
      }
    }

    const explorerUl = explorer.querySelector(".explorer-ul")
    if (!explorerUl) continue

    const fragment = document.createDocumentFragment()
    for (const child of trie.children) {
      if (!child.isFolder && child.data?.isEmpty) continue
      const node = child.isFolder
        ? createFolderNode(currentSlug, child, opts)
        : createFileNode(currentSlug, child)
      fragment.appendChild(node)
    }
    explorerUl.insertBefore(fragment, explorerUl.firstChild)

    const scrollTop = sessionStorage.getItem("explorerScrollTop")
    if (scrollTop) {
      explorerUl.scrollTop = parseInt(scrollTop)
    } else {
      const activeElement = explorerUl.querySelector(".active")
      if (activeElement) {
        activeElement.scrollIntoView({ behavior: "smooth", block: "nearest" })
      }
    }

    const explorerButtons = explorer.getElementsByClassName(
      "explorer-toggle",
    ) as HTMLCollectionOf<HTMLElement>
    for (const button of explorerButtons) {
      button.addEventListener("click", toggleExplorer)
      window.addCleanup(() => button.removeEventListener("click", toggleExplorer))
    }

    if (opts.folderClickBehavior === "collapse") {
      const folderButtons = explorer.getElementsByClassName(
        "folder-button",
      ) as HTMLCollectionOf<HTMLElement>
      for (const button of folderButtons) {
        button.addEventListener("click", toggleFolder)
        window.addCleanup(() => button.removeEventListener("click", toggleFolder))
      }
    }

    const folderIconButtons = explorer.getElementsByClassName(
      "folder-icon-btn",
    ) as HTMLCollectionOf<HTMLElement>
    for (const btn of folderIconButtons) {
      btn.addEventListener("click", toggleFolder)
      window.addCleanup(() => btn.removeEventListener("click", toggleFolder))
    }
  }
}

document.addEventListener("prenav", async () => {
  const explorer = document.querySelector(".explorer-ul")
  if (!explorer) return
  sessionStorage.setItem("explorerScrollTop", explorer.scrollTop.toString())
})

document.addEventListener("nav", async (e: CustomEventMap["nav"]) => {
  const currentSlug = e.detail.url
  await setupExplorer(currentSlug)

  for (const explorer of document.getElementsByClassName("explorer")) {
    const mobileExplorer = explorer.querySelector(".mobile-explorer")
    if (!mobileExplorer) return

    if (mobileExplorer.checkVisibility()) {
      explorer.classList.add("collapsed")
      explorer.setAttribute("aria-expanded", "false")
      document.documentElement.classList.remove("mobile-no-scroll")
    }

    mobileExplorer.classList.remove("hide-until-loaded")
  }
})

window.addEventListener("resize", function () {
  const explorer = document.querySelector(".explorer")
  if (explorer && !explorer.classList.contains("collapsed")) {
    document.documentElement.classList.add("mobile-no-scroll")
    return
  }
})

function setFolderState(folderElement: HTMLElement, collapsed: boolean) {
  return collapsed ? folderElement.classList.remove("open") : folderElement.classList.add("open")
}
