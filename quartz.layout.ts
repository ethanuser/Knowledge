import { PageLayout, SharedLayout } from "./quartz/cfg"
import * as Component from "./quartz/components"

// components shared across all pages
export const sharedPageComponents: SharedLayout = {
  head: Component.Head(),
  header: [],
  afterBody: [
    Component.ConditionalRender({
      condition: (page) => page.fileData.slug === "index",
      component: Component.RandomNote(),
    }),
    Component.ConditionalRender({
      condition: (page) => page.fileData.slug === "index",
      component: Component.RecentNotes({
        title: "Recently Updated",
        limit: 8,
        showTags: true,
        filter: (f) =>
          !f.slug?.startsWith("tags/") &&
          f.slug !== "index" &&
          (f.text?.trim().length ?? 0) > 60,
      }),
    }),
    Component.ConditionalRender({
      condition: (page) => page.fileData.frontmatter?.tags?.includes("blog") ?? false,
      component: Component.Comments({
        provider: "giscus",
        options: {
          // You must configure these options using giscus.app
          // linking it to a public GitHub repository.
          repo: "ethanuser/Knowledge",
          repoId: "R_kgDOKGiROQ",
          category: "Announcements",
          categoryId: "DIC_kwDOKGiROc4C66Vo",
          mapping: "pathname",
          strict: false,
        },
      }),
    }),
  ],
  footer: Component.Footer({
    links: {
      "Personal Site": "https://ethanuser.github.io",
      GitHub: "https://github.com/ethanuser/",
    },
  }),
}

// components for pages that display a single page (e.g. a single note)
export const defaultContentPageLayout: PageLayout = {
  beforeBody: [
    Component.ConditionalRender({
      component: Component.Breadcrumbs(),
      condition: (page) => page.fileData.slug !== "index",
    }),
    Component.ArticleTitle(),
    Component.AliasList(),
    Component.ContentMeta(),
    Component.TagList(),
  ],
  left: [
    Component.PageTitle(),
    Component.MobileOnly(Component.Spacer()),
    Component.Flex({
      components: [
        {
          Component: Component.Search(),
          grow: true,
        },
        { Component: Component.Darkmode() },
        { Component: Component.ReaderMode() },
      ],
    }),
    Component.Explorer(),
  ],
  right: [
    Component.Graph({
      localGraph: {
        showTags: false,
      },
      globalGraph: {
        showTags: false,
        linkThickness: 1.2,
      },
    }),
    Component.DesktopOnly(Component.TableOfContents()),
    Component.Backlinks(),
  ],
}

// components for pages that display lists of pages (e.g. tags or folders)
export const defaultListPageLayout: PageLayout = {
  beforeBody: [Component.Breadcrumbs(), Component.ArticleTitle(), Component.ContentMeta()],
  left: [
    Component.PageTitle(),
    Component.MobileOnly(Component.Spacer()),
    Component.Flex({
      components: [
        {
          Component: Component.Search(),
          grow: true,
        },
        { Component: Component.Darkmode() },
      ],
    }),
    Component.Explorer(),
  ],
  right: [],
}
