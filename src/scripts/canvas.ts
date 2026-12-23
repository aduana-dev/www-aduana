// The canvas demo. It behaves as aduana does: cutting a line is a pending change, and traffic
// only stops once the change is deployed.
const NS = "http://www.w3.org/2000/svg"

export function canvas(root: HTMLElement) {
  const board = root.querySelector<HTMLElement>(".board")!
  const svg = root.querySelector<SVGSVGElement>("[data-lines]")!
  const bar = root.querySelector<HTMLElement>("[data-bar]")!
  const say = root.querySelector<HTMLElement>("[data-say]")!
  const count = root.querySelector<HTMLElement>("[data-count]")!
  const deploy = root.querySelector<HTMLButtonElement>("[data-deploy]")!
  const node = (id: string) => board.querySelector<HTMLElement>(`[data-node="${id}"]`)!

  const lines = [
    { from: "world", to: "web", label: board.querySelector<HTMLElement>("[data-route]")! },
    ...[...board.querySelectorAll<HTMLButtonElement>(".line")].map((label) => ({ from: label.dataset.from!, to: label.dataset.to!, label })),
  ].map((l) => {
    const path = svg.appendChild(document.createElementNS(NS, "path"))
    const packets = [0, 1, 2].map((i) => {
      const packet = document.createElement("i")
      packet.className = "packet"
      packet.style.setProperty("--i", String(i))
      svg.after(packet)
      return packet
    })
    return { ...l, path, packets, live: true, next: true }
  })
  type Line = (typeof lines)[number]

  function layout() {
    const vertical = matchMedia("(max-width: 800px)").matches
    for (const l of lines) {
      const a = node(l.from)
      const b = node(l.to)
      // offset* ignores the 3D transform, which is what the board's own coordinates need.
      const [x1, y1] = vertical ? [a.offsetLeft + a.offsetWidth / 2, a.offsetTop + a.offsetHeight] : [a.offsetLeft + a.offsetWidth, a.offsetTop + a.offsetHeight / 2]
      const [x2, y2] = vertical ? [b.offsetLeft + b.offsetWidth / 2, b.offsetTop] : [b.offsetLeft, b.offsetTop + b.offsetHeight / 2]
      const bend = Math.max(30, (vertical ? y2 - y1 : x2 - x1) / 2)
      const d = vertical ? `M${x1} ${y1}C${x1} ${y1 + bend} ${x2} ${y2 - bend} ${x2} ${y2}` : `M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`
      l.path.setAttribute("d", d)
      for (const p of l.packets) p.style.offsetPath = `path("${d}")`
      l.label.style.setProperty("--mx", String((x1 + x2) / 2))
      l.label.style.setProperty("--my", String((y1 + y2) / 2))
    }
  }

  const pending = () => lines.filter((l) => l.live !== l.next)

  function render() {
    const changes = pending()
    for (const l of lines) {
      const changed = l.live !== l.next
      l.path.dataset.open = String(l.live)
      l.path.toggleAttribute("data-pending", changed)
      for (const p of l.packets) p.dataset.open = String(l.live)
      if (l.label instanceof HTMLButtonElement) {
        l.label.ariaPressed = String(l.next)
        l.label.toggleAttribute("data-pending", changed)
        l.label.querySelector("em")!.textContent = changed ? (l.next ? "will open" : "will close") : l.live ? "reachable" : "blocked"
      }
    }
    for (const el of board.querySelectorAll<HTMLElement>(".app")) {
      const id = el.dataset.node!
      const n = changes.filter((l) => l.from === id || l.to === id).length
      el.toggleAttribute("data-edited", n > 0)
      el.querySelector("[data-state-label]")!.textContent = n ? "Edited" : "Running"
    }
    bar.hidden = changes.length === 0
    count.textContent = `Apply ${changes.length} change${changes.length === 1 ? "" : "s"}`
  }

  let busy = false
  for (const l of lines) {
    if (!(l.label instanceof HTMLButtonElement)) continue
    l.label.addEventListener("click", () => {
      if (busy) return
      l.next = !l.next
      render()
      say.textContent = pending().length ? `${count.textContent}. Nothing is live until you deploy.` : "No changes to apply."
    })
  }
  root.querySelector("[data-discard]")!.addEventListener("click", () => {
    for (const l of lines) l.next = l.live
    render()
    say.textContent = "Changes discarded."
  })
  deploy.addEventListener("click", () => {
    const changes: Line[] = pending()
    const touched = [...new Set(changes.flatMap((l) => [l.from, l.to]))].map(node)
    busy = true
    bar.hidden = true
    for (const el of touched) {
      el.toggleAttribute("data-deploying", true)
      el.querySelector("[data-state-label]")!.textContent = "Deploying"
    }
    changes[0]?.label.focus({ preventScroll: true })
    setTimeout(() => {
      for (const l of changes) l.live = l.next
      for (const el of touched) el.removeAttribute("data-deploying")
      busy = false
      render()
      say.textContent = `Deployed. ${changes.map((l) => `${l.from} ${l.live ? "can call" : "can no longer call"} ${l.to}`).join(", ")}.`
    }, 1500)
  })

  render()
  new ResizeObserver(layout).observe(board)
}
