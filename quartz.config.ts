import { QuartzConfig } from "./quartz/cfg"
import * as Plugin from "./quartz/plugins"

/**
 * Quartz 4 Configuration
 *
 * See https://quartz.jzhao.xyz/configuration for more information.
 */
const config: QuartzConfig = {
  configuration: {
    pageTitle: "Knowledge",
    pageTitleSuffix: "",
    enableSPA: true,
    enablePopovers: true,
    analytics: null,
    locale: "en-US",
    baseUrl: "ethann.netlify.app",
    ignorePatterns: [
      "private",
      "templates",
      "Templates",
      "legacy",
      ".obsidian",
      ".quartz-bootstrap",
      "node_modules",
      "node_modules.nosync",
      "public",
      ".quartz-public",
      ".quartz-public.nosync",
      "*.nosync",
      "README.md",
    ],
    defaultDateType: "modified",
    theme: {
      fontOrigin: "googleFonts",
      cdnCaching: true,
      typography: {
        header: "Schibsted Grotesk",
        body: "Source Sans Pro",
        code: "IBM Plex Mono",
      },
      colors: {
        lightMode: {
          light: "#fffdfd",
          lightgray: "#e5e5e5",
          gray: "#8c8c8c",
          darkgray: "#444444",
          dark: "#222222",
          secondary: "#1e5fc6",
          tertiary: "#4f74c7",
          highlight: "rgba(30, 95, 198, 0.1)",
          textHighlight: "#fff23688",
        },
        darkMode: {
          light: "#111317",
          lightgray: "#2a2f3a",
          gray: "#7c8596",
          darkgray: "#d4d8e0",
          dark: "#f2f4f8",
          secondary: "#7cb3ff",
          tertiary: "#b5d4ff",
          highlight: "rgba(124, 179, 255, 0.14)",
          textHighlight: "rgba(255, 208, 64, 0.30)",
        },
      },
    },
  },
  plugins: {
    transformers: [
      Plugin.FrontMatter(),
      Plugin.CreatedModifiedDate({
        priority: ["frontmatter", "git", "filesystem"],
      }),
      Plugin.SyntaxHighlighting({
        theme: {
          light: "github-light",
          dark: "github-dark",
        },
        keepBackground: false,
      }),
      Plugin.ObsidianFlavoredMarkdown({ enableInHtmlEmbed: false }),
      Plugin.GitHubFlavoredMarkdown(),
      Plugin.HardLineBreaks(),
      Plugin.TableOfContents(),
      Plugin.CrawlLinks({ markdownLinkResolution: "shortest", openLinksInNewTab: true }),
      Plugin.Description(),
      Plugin.Latex({ renderEngine: "katex" }),
    ],
    filters: [Plugin.RemoveDrafts()],
    emitters: [
      Plugin.AliasRedirects(),
      Plugin.ComponentResources(),
      Plugin.ContentPage(),
      Plugin.FolderPage(),
      Plugin.TagPage(),
      Plugin.ContentIndex({
        enableSiteMap: true,
        enableRSS: true,
      }),
      Plugin.Assets(),
      Plugin.Static(),
      Plugin.Favicon(),
      Plugin.NotFoundPage(),
    ],
  },
}

export default config
