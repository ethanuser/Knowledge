export const OBSIDIAN_TAG_COLORS_LIGHT: Record<string, string> = {
  math: "#a3261d",
  physics: "#996515",
  chemistry: "#1a6fb0",
  biology: "#266b20",
  biochemistry: "#822e6d",
  computers: "#464cb3",
  engineering: "#557000",
  economics: "#4c7a1a",
  psychology: "#2c6b64",
  medicine: "#b03050",
  anatomy: "#a04060",
  health: "#1f7a6e",
  personal: "#8a6d00",
  sociology: "#6b4c9a",
  philosophy: "#5c4d7d",
  history: "#7a5230",
  music: "#9e3b6c",
  art: "#b0482b",
  geography: "#256d85",
  vietnamese: "#8c3b3b",
  research: "#35607a",
  blog: "#1e5fc6",
  people: "#8e3a8e",
  linguistics: "#286b82",
  skills: "#7d5a1c",
  science: "#2b6cb0",
  meta: "#5a6270",
}

export const OBSIDIAN_TAG_COLORS_DARK: Record<string, string> = {
  math: "#ff7b72",
  physics: "#e6be7a",
  chemistry: "#79c0ff",
  biology: "#6bd968",
  biochemistry: "#d98be6",
  computers: "#a5a8ff",
  engineering: "#c7e65a",
  economics: "#a6db6c",
  psychology: "#6fd1c4",
  medicine: "#ff85a2",
  anatomy: "#f29cb8",
  health: "#64d8cb",
  personal: "#f5d76e",
  sociology: "#bfa3f0",
  philosophy: "#b8a8e8",
  history: "#d9a97c",
  music: "#f28db8",
  art: "#ff9b7b",
  geography: "#73cde6",
  vietnamese: "#f09090",
  research: "#8cc2e6",
  blog: "#7cb3ff",
  people: "#eb9eeb",
  linguistics: "#6ec7e0",
  skills: "#e6b86a",
  science: "#7cb3ff",
  meta: "#b0b8c8",
}

// Backwards-compatible default alias (light mode)
export const OBSIDIAN_TAG_COLORS: Record<string, string> = OBSIDIAN_TAG_COLORS_LIGHT

export const OBSIDIAN_PATH_COLORS: { prefix: string; color: string }[] = []

export function getObsidianTagColor(tag: string, isDark = false): string | undefined {
  const key = tag.toLowerCase()
  return isDark ? OBSIDIAN_TAG_COLORS_DARK[key] : OBSIDIAN_TAG_COLORS_LIGHT[key]
}

export function getTagStyleVars(tag: string): Record<string, string> | undefined {
  const key = tag.toLowerCase()
  const light = OBSIDIAN_TAG_COLORS_LIGHT[key]
  const dark = OBSIDIAN_TAG_COLORS_DARK[key]
  if (!light && !dark) return undefined
  return {
    "--tag-color-light": light ?? dark,
    "--tag-color-dark": dark ?? light,
  }
}

export const MAJOR_SUBJECTS: string[] = [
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
