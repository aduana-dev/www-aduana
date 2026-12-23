import {
  BoxGeometry,
  BufferAttribute,
  type BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  SphereGeometry,
  TorusGeometry,
  Vector2,
} from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"
import { latte, mocha } from "./palette"

/** A container's size. Its origin is the middle of its floor. */
export const L = 2.4
export const H = 1.3
export const D = 1.3

type Paint = string | number

/** Bakes a colour (or a grey shade, to multiply with the material's colour) into a geometry. */
export function paint(geometry: BufferGeometry, by: Paint): BufferGeometry {
  const g = geometry.index ? geometry.toNonIndexed() : geometry
  g.deleteAttribute("uv")
  const c = typeof by === "number" ? new Color().setRGB(by, by, by) : new Color(by)
  const n = g.getAttribute("position").count
  const colors = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) c.toArray(colors, i * 3)
  g.setAttribute("color", new BufferAttribute(colors, 3))
  return g
}

export const box = (w: number, h: number, d: number, x: number, y: number, z: number, by: Paint = 1) =>
  paint(new BoxGeometry(w, h, d).translate(x, y, z), by)

export const cylinder = (r: number, h: number, x: number, y: number, z: number, by: Paint = 1, top = r) =>
  paint(new CylinderGeometry(top, r, h, 24).translate(x, y, z), by)

export function merge(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts)
  for (const p of parts) p.dispose()
  return merged
}

/** One material for everything whose colours are baked in. */
export const painted = new MeshLambertMaterial({ vertexColors: true })

export function solid(parts: BufferGeometry[], material = painted) {
  const mesh = new Mesh(merge(parts), material)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

/** A shipping container: corrugated sides, a corner frame, and doors. Shades only, tinted per app. */
export function containerGeometry(detail = true): BufferGeometry {
  const parts = [box(L - 0.1, H - 0.08, D - 0.1, 0, H / 2, 0, 0.86)]
  const ribs = detail ? 13 : 7
  for (const side of [-1, 1]) {
    for (let i = 0; i < ribs; i++) {
      const x = -L / 2 + 0.2 + (i * (L - 0.4)) / (ribs - 1)
      parts.push(box(detail ? 0.08 : 0.14, H - 0.22, 0.05, x, H / 2, side * (D / 2 - 0.045), 1))
    }
    for (const top of [0.05, H - 0.05]) parts.push(box(L, 0.1, 0.1, 0, top, side * (D / 2 - 0.05), 0.72))
    for (const end of [-1, 1]) parts.push(box(0.1, H, 0.1, end * (L / 2 - 0.05), H / 2, side * (D / 2 - 0.05), 0.72))
    for (const top of [0.05, H - 0.05]) parts.push(box(0.1, 0.1, D, side * (L / 2 - 0.05), top, 0, 0.72))
    if (detail) for (const z of [-0.36, -0.12, 0.12, 0.36]) parts.push(box(0.05, H - 0.2, 0.035, side * (L / 2 - 0.04), H / 2, z, 0.62))
  }
  return merge(parts)
}

/** The hand stamp from the logo, as an object: rubber, base, neck and knob. */
export function stampGeometry(): BufferGeometry {
  const lathe = (points: [number, number][], by: Paint) =>
    paint(new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), 40), by)
  return merge([
    lathe([[0, 0], [0.56, 0], [0.56, 0.08], [0, 0.08]], latte.blue),
    lathe([[0, 0.08], [0.64, 0.08], [0.66, 0.12], [0.66, 0.26], [0.6, 0.33], [0.3, 0.38], [0.17, 0.5], [0.14, 0.72]], mocha.blue),
    paint(new SphereGeometry(0.36, 40, 28).scale(1, 0.95, 1).translate(0, 1.05, 0), mocha.text),
  ])
}

/** A person, as a peg: officers wear the blue cap. */
export function pegGeometry(body: string, officer = false): BufferGeometry {
  const points = [[0, 0], [0.27, 0], [0.28, 0.06], [0.2, 0.62], [0.1, 0.78], [0, 0.8]].map(([x, y]) => new Vector2(x, y))
  const parts = [paint(new LatheGeometry(points, 24), body), paint(new SphereGeometry(0.2, 24, 16).translate(0, 0.92, 0), mocha.rosewater)]
  if (officer) {
    parts.push(cylinder(0.215, 0.1, 0, 1.05, 0, mocha.blue, 0.24))
    parts.push(box(0.22, 0.03, 0.2, 0, 1.01, 0.2, latte.blue))
  }
  return merge(parts)
}

export const padlockGeometry = () =>
  merge([
    paint(new TorusGeometry(0.15, 0.045, 10, 24, Math.PI).translate(0, 0.17, 0), mocha.text),
    box(0.44, 0.36, 0.14, 0, 0, 0, latte.blue),
    paint(new CylinderGeometry(0.05, 0.05, 0.16, 16).rotateX(Math.PI / 2), mocha.text),
  ])

function draw(w: number, h: number, fn: (g: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  fn(canvas.getContext("2d")!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}

/** The logo's stamp as ink. Same drawing as logo-light.svg, or logo-dark.svg on the dark floor. */
export function inkTexture(ring: string, letter: string) {
  return draw(384, 384, (g) => {
    g.scale(8, 8)
    g.translate(24, 24)
    g.rotate((-10 * Math.PI) / 180)
    g.lineCap = "round"
    const circle = (r: number, color: string, width: number, dash: number[] = []) => {
      g.beginPath()
      g.setLineDash(dash)
      g.strokeStyle = color
      g.lineWidth = width
      g.arc(0, 0, r, 0, Math.PI * 2)
      g.stroke()
    }
    circle(20.5, ring, 3)
    circle(15.5, ring, 1.8, [0.01, 3.735])
    circle(6, letter, 3.2)
    g.beginPath()
    g.moveTo(6, -6)
    g.lineTo(6, 6)
    g.stroke()
    // Rubber never prints evenly.
    g.globalCompositeOperation = "destination-out"
    for (let i = 0; i < 260; i++) {
      const a = i * 2.399963
      const r = Math.sqrt(i / 260) * 23
      g.globalAlpha = 0.25 + ((i * 7) % 10) / 16
      g.beginPath()
      g.arc(Math.cos(a) * r, Math.sin(a) * r, 0.1 + ((i * 13) % 7) / 26, 0, 7)
      g.fill()
    }
  })
}

const labels = new Map<string, MeshBasicMaterial>()

/** Stencilled lettering for a container's side. */
export function labelMaterial(text: string, ink: string = mocha.crust) {
  const key = text + ink
  let material = labels.get(key)
  if (!material) {
    const map = draw(512, 256, (g) => {
      g.fillStyle = ink
      g.textAlign = "center"
      g.textBaseline = "middle"
      let size = 210
      do g.font = `800 ${(size -= 6)}px "Archivo Aduana", sans-serif`
      while (g.measureText(text).width > 480)
      g.fillText(text, 256, 124)
    })
    material = new MeshBasicMaterial({ map, transparent: true, opacity: 0.86, depthWrite: false })
    labels.set(key, material)
  }
  return material
}

export const labelPlane = new PlaneGeometry(1.7, 0.85)
export const inkPlane = new PlaneGeometry(1.14, 1.14).rotateX(-Math.PI / 2)

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** 0 to 1 as t crosses a..b. */
export const ramp = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
export const smooth = (t: number, a = 0, b = 1) => {
  const x = ramp(t, a, b)
  return x * x * (3 - 2 * x)
}
/** Falls like something heavy: slow, then all at once. */
export const drop = (t: number, a: number, b: number) => ramp(t, a, b) ** 3
