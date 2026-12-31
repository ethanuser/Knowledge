import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { classNames } from "../util/lang"

const RandomNote: QuartzComponent = ({ displayClass }: QuartzComponentProps) => {
  return (
    <div class={classNames(displayClass, "random-note-wrap")}>
      <button type="button" class="random-note-btn">
        Random Note
      </button>
    </div>
  )
}

RandomNote.css = `
.random-note-wrap {
  margin: 1rem 0 0.5rem;
}

.random-note-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.45rem 0.9rem;
  border-radius: 8px;
  border: 1px solid var(--lightgray);
  background: var(--highlight);
  color: var(--secondary);
  font-family: var(--headerFont);
  font-size: 0.92rem;
  font-weight: 600;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    color 0.2s ease;
}

.random-note-btn:hover {
  border-color: var(--secondary);
  color: var(--dark);
}
`

RandomNote.afterDOMLoaded = `
document.addEventListener("nav", () => {
  const buttons = document.querySelectorAll(".random-note-btn");
  buttons.forEach((btn) => {
    const onClick = async () => {
      try {
        const data = await fetchData;
        const candidates = Object.entries(data)
          .filter(([slug, details]) => {
            if (!slug.toLowerCase().startsWith("notes/")) return false;
            if (details.isEmpty) return false;
            if (details.status === "stub") return false;
            return true;
          })
          .map(([slug]) => slug);
        if (candidates.length === 0) return;
        const choice = candidates[Math.floor(Math.random() * candidates.length)];
        const url = new URL("/" + choice, window.location.origin);
        if (window.spaNavigate) {
          window.spaNavigate(url);
        } else {
          window.location.href = url.toString();
        }
      } catch (err) {
        console.warn("[RandomNote] failed:", err);
      }
    };
    btn.addEventListener("click", onClick);
    if (window.addCleanup) {
      window.addCleanup(() => btn.removeEventListener("click", onClick));
    }
  });
});
`

export default (() => RandomNote) satisfies QuartzComponentConstructor
