import {
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  Mesh,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShadowMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three"
import { createHero } from "./hero"
import { createJourney } from "./journey"
import { clamp, inkTexture, lerp } from "./kit"
import { latte, mocha } from "./palette"
import { inkMaterial, setFlavour } from "./props"

/** Lets the browser handle input and paint between pieces of set-up. */
const breathe = () => new Promise((done) => setTimeout(done))

/** Drives the one canvas behind the page: the opening scene, then the crate's journey. */
export async function start(canvas: HTMLCanvasElement) {
  const heroEl = document.querySelector<HTMLElement>("[data-scene=hero]")!
  const journeyEl = document.querySelector<HTMLElement>("[data-scene=journey]")!
  const steps = [...journeyEl.querySelectorAll<HTMLElement>("[data-step]")]
  const slip = journeyEl.querySelector<HTMLElement>("[data-slip]")
  const still = matchMedia("(prefers-reduced-motion: reduce)")

  // The crates' lettering is drawn to textures, so its font has to be here first.
  await document.fonts.load('800 100px "Archivo Aduana"')

  const small = matchMedia("(max-width: 800px)").matches
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  let ratio = Math.min(devicePixelRatio, small ? 1.5 : 1.75)

  const scene = new Scene()
  const night = new Color(mocha.base)
  const day = new Color(latte.base)
  const sky = night.clone()
  scene.background = sky
  scene.fog = new Fog(sky, 34, 62)
  const camera = new PerspectiveCamera(20, 1, 1, 120)

  const ambient = new HemisphereLight("#dfe6ff", "#6f6f9c", 1.75)
  const sun = new DirectionalLight("#fff4e6", 2.1)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048)
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 })
  sun.shadow.radius = 3
  sun.shadow.normalBias = 0.03
  const shade = new ShadowMaterial({ color: mocha.crust, opacity: 0.55 })
  const floor = new Mesh(new PlaneGeometry(260, 160).rotateX(-Math.PI / 2), shade)
  floor.receiveShadow = true
  scene.add(ambient, sun, sun.target, floor)

  await breathe()
  const ink = inkMaterial(inkTexture(latte.blue, latte.text))
  const hero = createHero(ink, inkMaterial(inkTexture(mocha.blue, mocha.text)))
  scene.add(hero.group)
  await breathe()

  // Built once the opening scene is up, or on the spot if the reader gets there first.
  let journey: ReturnType<typeof createJourney> | undefined
  function buildJourney() {
    if (!journey) scene.add((journey = createJourney(ink)).group)
    return journey
  }

  const pointer = new Vector2()
  const lean = new Vector2()
  addEventListener("pointermove", (e) => pointer.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1), { passive: true })

  let width = 0
  let height = 0
  function resize() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    renderer.setPixelRatio(ratio)
    renderer.setSize(width, height, false)
    camera.aspect = width / height
  }

  /** 0 to 5: how far the steps have been scrolled through, each one counting as 1. */
  function progress() {
    const line = innerHeight * 0.45
    const rects = steps.map((s) => s.getBoundingClientRect())
    if (rects[0]!.top > line) return (line - rects[0]!.top) / rects[0]!.height
    for (let i = 0; i < rects.length; i++) {
      const { top, bottom } = rects[i]!
      // The last step ends when the section does, not when it has left the screen.
      if (i === rects.length - 1) return i + clamp((line - top) / (bottom - top - innerHeight + line))
      if (line < bottom) return i + clamp((line - top) / (bottom - top))
    }
    return 0
  }

  let p = progress()
  let clock = 0
  let last = 0
  let slow = 0
  let current = -2

  function frame(ms: number) {
    const dt = Math.min(0.05, (ms - last) / 1000)
    // Steps down the resolution rather than dropping frames.
    if (last && ms - last > 24) slow++
    else slow = Math.max(0, slow - 0.5)
    if (slow > 40 && ratio > 1) {
      ratio = Math.max(1, ratio - 0.25)
      slow = 0
      resize()
    }
    last = ms
    clock += dt
    const calm = still.matches
    const onJourney = journeyEl.getBoundingClientRect().top < innerHeight
    hero.group.visible = !onJourney
    if (journey) journey.group.visible = onJourney

    const target = progress()
    // Reduced motion: no travelling, one finished picture per step.
    p = calm ? Math.floor(clamp(target, 0, 4.99)) + [0.8, 0.7, 0.7, 0.75, 0.97][Math.floor(clamp(target, 0, 4.99))]! : Math.abs(target - p) > 1.5 ? target : lerp(p, target, 1 - Math.exp(-dt * 7))
    lean.lerp(pointer, calm ? 0 : 1 - Math.exp(-dt * 3))

    let view = { x: 0.4, y: 2.1, yaw: 0.7, pitch: 0.5, distance: 35 }
    let dawn = 0
    if (onJourney) {
      const journey = buildJourney()
      journey.update(p, calm ? 0 : clock)
      view = journey.camera(p)
      dawn = journey.dawn(p)
      const step = Math.floor(clamp(target, 0, 4.99))
      const part = target - step
      const shown = step === 4 || part < 0.82 ? step : -1
      if (shown !== current) {
        current = shown
        steps.forEach((s, i) => s.toggleAttribute("data-active", i === shown))
      }
      slip?.style.setProperty("--filled", String(p < 0.6 ? 0 : p < 1.84 ? 1 : p < 2.42 ? 2 : p < 3.6 ? 3 : p < 4.94 ? 4 : 5))
    } else hero.update(calm ? 2 : clock)

    sky.lerpColors(night, day, dawn)
    setFlavour(dawn)
    shade.color.set(dawn > 0.5 ? latte.text : mocha.crust)
    shade.opacity = dawn > 0.5 ? lerp(0, 0.24, dawn * 2 - 1) : lerp(0.55, 0, dawn * 2)

    const portrait = width < 800
    const distance = view.distance * (portrait ? 1.3 : clamp(1.62 / camera.aspect, 1, 1.3))
    const yaw = view.yaw - lean.x * 0.05
    const pitch = view.pitch + lean.y * 0.025
    const fog = scene.fog as Fog
    fog.color.copy(sky)
    fog.near = distance + 6
    fog.far = distance + 36
    camera.position.set(view.x + Math.sin(yaw) * Math.cos(pitch) * distance, view.y + Math.sin(pitch) * distance, Math.cos(yaw) * Math.cos(pitch) * distance)
    camera.lookAt(view.x, view.y, 0)
    // The text has the bottom left, so the subject sits up and to the right of centre.
    const [fx, fy] = portrait ? [0.54, 0.3] : [0.66, 0.42]
    camera.setViewOffset(width, height, (0.5 - fx) * width, (0.5 - fy) * height, width, height)
    sun.target.position.set(view.x, 0, 0)
    sun.position.set(view.x - 9 + dawn * 3, 20 - dawn * 3, 11)
    renderer.render(scene, camera)
  }

  resize()
  new ResizeObserver(resize).observe(canvas)

  // Draws only while one of the two sections is on screen.
  const onScreen = new Set<Element>()
  const run = () => {
    const active = onScreen.size > 0 && !document.hidden
    last = 0
    renderer.setAnimationLoop(active ? frame : null)
    canvas.style.visibility = onScreen.size > 0 ? "visible" : "hidden"
  }
  const watcher = new IntersectionObserver((entries) => {
    for (const e of entries) e.isIntersecting ? onScreen.add(e.target) : onScreen.delete(e.target)
    run()
  })
  watcher.observe(heroEl)
  watcher.observe(journeyEl)
  document.addEventListener("visibilitychange", run)

  const ray = new Raycaster()
  const ground = new Plane(new Vector3(0, 1, 0), 0)
  heroEl.addEventListener("click", (e) => {
    if (still.matches || (e.target as Element).closest("a, button") || getSelection()?.toString()) return
    ray.setFromCamera(new Vector2((e.clientX / width) * 2 - 1, 1 - (e.clientY / height) * 2), camera)
    const point = ray.ray.intersectPlane(ground, new Vector3())
    if (point) hero.stampFloor(point, clock)
  })

  await renderer.compileAsync(scene, camera)
  document.documentElement.dataset.ready = ""

  await new Promise<void>((done) => ("requestIdleCallback" in window ? requestIdleCallback(() => done(), { timeout: 2500 }) : setTimeout(done, 1200)))
  const { group, update } = buildJourney()
  if (journeyEl.getBoundingClientRect().top < innerHeight) return
  group.visible = true
  await renderer.compileAsync(group, camera, scene)
  // Draws the journey once, out of sight, so its shapes are on the GPU before the reader arrives.
  // The opening scene is drawn over it in the same task, so this never reaches the screen.
  const culled: Object3D[] = []
  group.traverse((o) => {
    if (o.frustumCulled) culled.push(o)
    o.frustumCulled = false
  })
  update(3.5, 0)
  group.visible = true
  renderer.render(scene, camera)
  for (const o of culled) o.frustumCulled = true
  group.visible = false
  renderer.render(scene, camera)
}
