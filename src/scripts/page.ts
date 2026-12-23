import { canvas } from "./canvas"
import { passport } from "./passport"

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!

const demo = $("[data-canvas]")
canvas(demo)
passport($("[data-passport]"))

// Looping animations only run while they can be seen.
new IntersectionObserver((entries) => {
  for (const e of entries) e.target.toggleAttribute("data-live", e.isIntersecting)
}).observe(demo)

const form = $("[data-form]")
$("[data-agree]").addEventListener("click", (e) => {
  const button = e.currentTarget as HTMLButtonElement
  button.disabled = true
  form.dataset.stamped = ""
  form.querySelector("[data-say]")!.textContent = "Deployed, and recorded under your name."
})

for (const button of document.querySelectorAll<HTMLButtonElement>("[data-copy]")) {
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy!)
      button.textContent = "Copied"
    } catch {
      button.textContent = "Press ⌘C"
      getSelection()?.selectAllChildren(button.previousElementSibling!)
    }
    setTimeout(() => (button.textContent = "Copy"), 1800)
  })
}

// The scene is the heaviest part of the page, so it waits for everything else.
const load = async () => {
  try {
    const { start } = await import("../scene/stage")
    await start($<HTMLCanvasElement>("#scene"))
  } catch (error) {
    // No WebGL: the page reads fine over its own background.
    console.error("The 3D scene can't be shown.", error)
    document.documentElement.dataset.flat = ""
  }
}
if (document.readyState === "complete") requestAnimationFrame(() => void load())
else addEventListener("load", () => requestAnimationFrame(() => void load()))
