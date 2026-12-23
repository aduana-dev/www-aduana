export function passport(root: HTMLElement) {
  const leaves = [...root.querySelectorAll<HTMLElement>(".leaf")]
  const [back, next] = [-1, 1].map((d) => root.querySelector<HTMLButtonElement>(`[data-turn="${d}"]`)!)
  const rollback = root.querySelector<HTMLButtonElement>("[data-rollback]")!
  const say = root.querySelector<HTMLElement>("[data-say]")!
  let at = 0
  let timers: ReturnType<typeof setTimeout>[] = []
  const later = (fn: () => void, ms: number) => timers.push(setTimeout(fn, ms))
  const cancel = () => {
    timers.forEach(clearTimeout)
    timers = []
  }

  function open(to: number) {
    at = Math.min(leaves.length, Math.max(0, to))
    root.dataset.at = String(at)
    leaves.forEach((leaf, i) => leaf.toggleAttribute("data-turned", i < at))
    back!.disabled = at === 0
    next!.disabled = at === leaves.length
  }
  for (const button of [back!, next!])
    button.addEventListener("click", () => {
      cancel()
      open(at + Number(button.dataset.turn))
    })

  // Rolling back finds the old revision, then adds a new one at the end. History is never rewritten.
  rollback.addEventListener("click", () => {
    cancel()
    delete root.dataset.restored
    open(2)
    later(() => open(3), 1300)
    later(() => {
      root.dataset.restored = ""
      say.textContent = "Rolled back to r13, as a new revision, r16."
    }, 2350)
  })

  open(0)
  // Leafs through to the latest page the first time it is seen.
  new IntersectionObserver(
    ([entry], watcher) => {
      if (!entry!.isIntersecting) return
      watcher.disconnect()
      ;[1, 2, 3].forEach((n) => later(() => open(n), 250 + (n - 1) * 620))
    },
    { threshold: 0.55 },
  ).observe(root)
}
