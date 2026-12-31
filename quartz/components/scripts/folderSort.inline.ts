type SortKey = "created" | "title" | "tag"
type SortDirection = "asc" | "desc"

const PAGE_SIZE = 50

function compareStrings(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
}

function setSortIndicators(container: HTMLElement, activeKey: SortKey, direction: SortDirection) {
  const buttons = Array.from(container.querySelectorAll(".folder-sort-btn")) as HTMLButtonElement[]
  for (const btn of buttons) {
    const key = btn.dataset.sortKey as SortKey | undefined
    btn.classList.remove("sort-active", "sort-asc", "sort-desc")
    if (key === activeKey) {
      btn.classList.add("sort-active", direction === "asc" ? "sort-asc" : "sort-desc")
      btn.setAttribute("aria-pressed", "true")
    } else {
      btn.setAttribute("aria-pressed", "false")
    }
  }
}

document.addEventListener("nav", () => {
  const sortableContainers = Array.from(
    document.querySelectorAll('.page-listing[data-folder-sortable="true"]'),
  ) as HTMLElement[]

  for (const container of sortableContainers) {
    const list = container.querySelector("ul.section-ul") as HTMLElement | null
    if (!list) continue

    const allItems = Array.from(list.querySelectorAll(":scope > li.section-li")) as HTMLElement[]
    if (allItems.length === 0) continue

    const searchInput = container.querySelector(".folder-search-input") as HTMLInputElement | null
    const tagSelect = container.querySelector(".folder-tag-select") as HTMLSelectElement | null
    const statusSelect = container.querySelector(".folder-status-select") as HTMLSelectElement | null
    const hideEmptyCheckbox = container.querySelector(".folder-hide-empty") as HTMLInputElement | null
    const summaryEl = container.querySelector(".folder-count-summary") as HTMLElement | null
    const paginationEl = container.querySelector(".folder-pagination") as HTMLElement | null
    const prevBtn = container.querySelector(".folder-page-prev") as HTMLButtonElement | null
    const nextBtn = container.querySelector(".folder-page-next") as HTMLButtonElement | null
    const pageInfo = container.querySelector(".folder-page-info") as HTMLElement | null

    const hasPagination = Boolean(paginationEl && allItems.length > 20)

    // Populate subject tag dropdown dynamically from items
    if (tagSelect && tagSelect.options.length <= 1) {
      const tagCounts = new Map<string, number>()
      for (const item of allItems) {
        const raw = item.dataset.tags ?? ""
        if (!raw) continue
        for (const t of raw.split(",")) {
          if (!t) continue
          tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1)
        }
      }
      const sortedTags = [...tagCounts.entries()].sort((a, b) => b[1] - a[1])
      for (const [tag, count] of sortedTags) {
        const opt = document.createElement("option")
        opt.value = tag
        opt.textContent = `#${tag} (${count})`
        tagSelect.appendChild(opt)
      }
    }

    let activeKey: SortKey = "created"
    let direction: SortDirection = "desc"
    let currentPage = 1

    function applyState() {
      const query = (searchInput?.value ?? "").trim().toLowerCase()
      const selectedTag = (tagSelect?.value ?? "").toLowerCase()
      const selectedStatus = (statusSelect?.value ?? "").toLowerCase()
      const hideEmpty = hideEmptyCheckbox?.checked ?? false

      const sorted = [...allItems].sort((a, b) => {
        let result = 0
        if (activeKey === "title") {
          result = compareStrings(a.dataset.sortTitle ?? "", b.dataset.sortTitle ?? "")
        } else if (activeKey === "tag") {
          const tagA = a.dataset.sortTag ?? "~"
          const tagB = b.dataset.sortTag ?? "~"
          const byTag = compareStrings(tagA || "~", tagB || "~")
          result =
            byTag !== 0
              ? byTag
              : compareStrings(a.dataset.sortTitle ?? "", b.dataset.sortTitle ?? "")
        } else {
          const aCreated = Number(a.dataset.sortCreated ?? "0")
          const bCreated = Number(b.dataset.sortCreated ?? "0")
          result = aCreated - bCreated
        }
        return direction === "asc" ? result : -result
      })

      const matched: HTMLElement[] = []
      for (const item of sorted) {
        const title = item.dataset.sortTitle ?? ""
        const tags = (item.dataset.tags ?? "").split(",").filter(Boolean)
        const status = item.dataset.status ?? ""
        const isEmpty = item.dataset.empty === "true"

        let visible = true
        if (query && !title.includes(query)) visible = false
        if (visible && selectedTag && !tags.includes(selectedTag)) visible = false
        if (visible && selectedStatus && status !== selectedStatus) visible = false
        if (visible && hideEmpty && isEmpty) visible = false

        if (visible) matched.push(item)
      }

      const totalPages = hasPagination ? Math.max(1, Math.ceil(matched.length / PAGE_SIZE)) : 1
      if (currentPage > totalPages) currentPage = totalPages
      if (currentPage < 1) currentPage = 1

      const startIdx = hasPagination ? (currentPage - 1) * PAGE_SIZE : 0
      const endIdx = hasPagination ? startIdx + PAGE_SIZE : matched.length
      const pageItems = new Set(matched.slice(startIdx, endIdx))

      const frag = document.createDocumentFragment()
      for (const item of sorted) {
        item.style.display = pageItems.has(item) ? "" : "none"
        frag.appendChild(item)
      }
      list!.appendChild(frag)

      if (summaryEl) {
        if (matched.length === allItems.length) {
          summaryEl.textContent = `${allItems.length} items under this folder.`
        } else {
          summaryEl.textContent = `Showing ${matched.length} of ${allItems.length} items.`
        }
      }

      if (hasPagination && paginationEl && pageInfo && prevBtn && nextBtn) {
        paginationEl.style.display = matched.length > PAGE_SIZE ? "flex" : "none"
        pageInfo.textContent = `Page ${currentPage} of ${totalPages}`
        prevBtn.disabled = currentPage <= 1
        nextBtn.disabled = currentPage >= totalPages
      }

      setSortIndicators(container, activeKey, direction)
    }

    applyState()

    const buttons = Array.from(container.querySelectorAll(".folder-sort-btn")) as HTMLButtonElement[]
    for (const btn of buttons) {
      const handleClick = () => {
        const key = btn.dataset.sortKey as SortKey | undefined
        if (!key) return
        if (key === activeKey) {
          direction = direction === "asc" ? "desc" : "asc"
        } else {
          activeKey = key
          direction = key === "created" ? "desc" : "asc"
        }
        currentPage = 1
        applyState()
      }
      btn.addEventListener("click", handleClick)
      window.addCleanup(() => btn.removeEventListener("click", handleClick))
    }

    const onFilterChange = () => {
      currentPage = 1
      applyState()
    }

    if (searchInput) {
      searchInput.addEventListener("input", onFilterChange)
      window.addCleanup(() => searchInput.removeEventListener("input", onFilterChange))
    }
    if (tagSelect) {
      tagSelect.addEventListener("change", onFilterChange)
      window.addCleanup(() => tagSelect.removeEventListener("change", onFilterChange))
    }
    if (statusSelect) {
      statusSelect.addEventListener("change", onFilterChange)
      window.addCleanup(() => statusSelect.removeEventListener("change", onFilterChange))
    }
    if (hideEmptyCheckbox) {
      hideEmptyCheckbox.addEventListener("change", onFilterChange)
      window.addCleanup(() => hideEmptyCheckbox.removeEventListener("change", onFilterChange))
    }
    if (prevBtn) {
      const onPrev = () => {
        currentPage = Math.max(1, currentPage - 1)
        applyState()
        container.scrollIntoView({ behavior: "smooth", block: "start" })
      }
      prevBtn.addEventListener("click", onPrev)
      window.addCleanup(() => prevBtn.removeEventListener("click", onPrev))
    }
    if (nextBtn) {
      const onNext = () => {
        currentPage += 1
        applyState()
        container.scrollIntoView({ behavior: "smooth", block: "start" })
      }
      nextBtn.addEventListener("click", onNext)
      window.addCleanup(() => nextBtn.removeEventListener("click", onNext))
    }
  }
})
