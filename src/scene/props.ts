import { BoxGeometry, Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Quaternion, RingGeometry, type Texture, Vector3 } from "three"
import { box, containerGeometry, cylinder, D, H, inkPlane, L, labelMaterial, labelPlane, merge, painted, pegGeometry, smooth, solid, stampGeometry } from "./kit"
import { cargo, latte, mocha } from "./palette"

/** Height of the belt's surface. */
export const BELT = 1

// Things with no colour of their own (belt, legs, walls) follow the flavour from Mocha to Latte.
const neutrals: { material: MeshLambertMaterial; from: Color; to: Color }[] = []
function neutral(from: string, to: string) {
  const material = new MeshLambertMaterial({ color: from, vertexColors: true })
  neutrals.push({ material, from: new Color(from), to: new Color(to) })
  return material
}
const steel = neutral(mocha.surface1, latte.surface1)
const dark = neutral(mocha.surface0, latte.surface2)
export const wall = neutral(mocha.surface2, latte.mantle)

export function setFlavour(t: number) {
  for (const n of neutrals) n.material.color.lerpColors(n.from, n.to, t)
}

const container = containerGeometry()
const stamp = stampGeometry()
const flatRing = new RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2)

export class Crate extends Group {
  shell: Mesh
  ink: Mesh
  constructor(name: string, color: string, inkMaterial: MeshBasicMaterial, material?: MeshLambertMaterial, lettering = labelMaterial(name)) {
    super()
    this.shell = new Mesh(container, material ?? tint(color))
    this.shell.castShadow = this.shell.receiveShadow = true
    const label = new Mesh(labelPlane, lettering)
    label.position.set(0, H / 2, D / 2 + 0.012)
    this.ink = new Mesh(inkPlane, inkMaterial)
    this.ink.position.y = H + 0.012
    this.ink.visible = false
    this.shell.add(label, this.ink)
    this.add(this.shell)
  }
}

const tints = new Map<string, MeshLambertMaterial>()
export function tint(color: string) {
  let m = tints.get(color)
  if (!m) tints.set(color, (m = new MeshLambertMaterial({ color, vertexColors: true })))
  return m
}

export const inkMaterial = (map: Texture) =>
  new MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })

/** A conveyor from x0 to x1. Call `run` with the distance its load has travelled. */
export function belt(x0: number, x1: number) {
  const group = new Group()
  const length = x1 - x0
  const mid = (x0 + x1) / 2
  const frame = [
    box(length, 0.16, 0.12, mid, BELT - 0.06, 0.98),
    box(length, 0.16, 0.12, mid, BELT - 0.06, -0.98),
  ]
  for (let x = x0 + 1; x < x1; x += 4) {
    for (const z of [-0.86, 0.86]) frame.push(box(0.16, BELT - 0.1, 0.16, x, (BELT - 0.1) / 2, z, 0.8))
    frame.push(box(0.1, 0.1, 1.7, x, 0.32, 0, 0.8))
  }
  group.add(solid(frame, steel), solid([box(length, 0.14, 1.84, mid, BELT - 0.1, 0)], dark))

  const gap = 0.6
  const count = Math.floor(length / gap) - 1
  const slats = new InstancedMesh(merge([box(0.07, 0.03, 1.8, 0, 0, 0)]), steel, count)
  slats.receiveShadow = true
  const m = new Matrix4()
  for (let i = 0; i < count; i++) slats.setMatrixAt(i, m.makeTranslation(x0 + gap / 2 + i * gap, BELT - 0.02, 0))
  slats.frustumCulled = false
  group.add(slats)
  return { group, run: (distance: number) => (slats.position.x = ((distance % gap) + gap) % gap) }
}

/** The clearance stamp on its frame, straddling the belt. `press` 0 is up, 1 is on the crate. */
export function stamper() {
  const group = new Group()
  const top = 5.1
  group.add(
    solid([
      ...[-1.42, 1.42].flatMap((z) => [
        box(0.3, top, 0.3, 0, top / 2, z, mocha.blue),
        box(0.9, 0.16, 0.6, 0, 0.08, z, latte.blue),
      ]),
      box(0.42, 0.42, 3.5, 0, top, 0, mocha.blue),
      box(0.9, 0.5, 0.9, 0, top + 0.1, 0, latte.blue),
      cylinder(0.2, 0.3, 0, top + 0.5, 0, mocha.text),
    ]),
  )
  const head = new Mesh(stamp, painted)
  head.castShadow = true
  const rod = new Mesh(cylinder(0.085, 1, 0, 0.5, 0, mocha.surface2), painted)
  const ring = new Mesh(flatRing, new MeshBasicMaterial({ color: mocha.blue, transparent: true, depthWrite: false }))
  group.add(head, rod, ring)
  const rest = 3.15
  const down = BELT + H
  return {
    group,
    press(amount: number, since: number) {
      const y = rest + (down - rest) * amount
      head.position.y = y
      // Squashes against the crate, then springs back.
      const squash = amount > 0.98 ? 0.9 : 1
      head.scale.set(2 - squash, squash, 2 - squash)
      rod.position.y = y + 1.3
      rod.scale.y = Math.max(0.01, top - y - 1.3)
      ring.visible = since > 0 && since < 1
      ring.position.y = down + 0.03
      ring.scale.setScalar(0.6 + since * 1.7)
      ring.material.opacity = (1 - since) * 0.8
    },
  }
}

export function barrier() {
  const group = new Group()
  group.add(solid([box(0.4, 1.7, 0.4, 0, 0.85, 0, mocha.blue), box(0.7, 0.12, 0.7, 0, 0.06, 0, latte.blue)]))
  const stripes = Array.from({ length: 8 }, (_, i) => box(0.12, 0.2, 0.4, 0, 0, 0.2 + i * 0.4, i % 2 ? mocha.red : mocha.text))
  const arm = solid(stripes)
  arm.position.set(0, 1.55, 0)
  group.add(arm)
  return { group, lift: (t: number) => (arm.rotation.x = -t * 1.35) }
}

export function peg(color: string, officer = false) {
  const mesh = new Mesh(pegGeometry(color, officer), painted)
  mesh.castShadow = true
  mesh.scale.setScalar(1.25)
  return mesh
}

/** The customs house: a lit window, a flat roof, and the stamp on a sign. */
export function house(ink: MeshBasicMaterial) {
  const group = new Group()
  group.add(
    solid([box(4.4, 2.7, 2.8, 0, 1.35, 0), box(4.8, 0.2, 3.2, 0, 0.1, 0, 0.8)], wall),
    solid([
      box(5, 0.28, 3.4, 0, 2.84, 0, mocha.blue),
      box(0.8, 1.7, 0.08, 1.45, 1.05, 1.42, latte.blue),
      box(1.9, 0.1, 0.24, -0.7, 0.98, 1.48, mocha.text),
      box(0.5, 0.7, 0.5, -1.4, 3.3, -0.7, mocha.surface2),
    ]),
  )
  const glass = new Mesh(merge([box(1.7, 0.95, 0.06, -0.7, 1.52, 1.41, mocha.yellow)]), new MeshBasicMaterial({ vertexColors: true }))
  const mullions = solid([box(0.06, 0.95, 0.08, -0.7, 1.52, 1.43, mocha.surface2), box(1.7, 0.06, 0.08, -0.7, 1.52, 1.43, mocha.surface2)])
  const sign = new Mesh(merge([box(1.9, 1.9, 0.14, 0.9, 4.1, 0.9, mocha.text), box(0.12, 0.6, 0.12, 0.4, 3.1, 0.9, mocha.surface2), box(0.12, 0.6, 0.12, 1.4, 3.1, 0.9, mocha.surface2)]), painted)
  sign.castShadow = true
  const mark = new Mesh(inkPlane, ink)
  mark.rotation.x = Math.PI / 2
  mark.scale.setScalar(1.45)
  mark.position.set(0.9, 4.1, 0.985)
  group.add(glass, mullions, sign, mark)
  return group
}

export function lamp() {
  const group = new Group()
  group.add(solid([cylinder(0.07, 4.4, 0, 2.2, 0), cylinder(0.22, 0.16, 0, 0.08, 0), box(0.1, 0.1, 1.1, 0, 4.4, 0.5)], steel))
  const bulb = new Mesh(new BoxGeometry(0.3, 0.1, 0.5).translate(0, 4.32, 0.95), new MeshBasicMaterial({ color: mocha.yellow }))
  group.add(bulb)
  return group
}

function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

/** The yard: stacked containers, pushed back towards the background colour so the belt stays in front. */
export function yard(slots: { x: number; z: number; high: number }[], fade: (x: number) => [string, number], seed = 7) {
  const random = seeded(seed)
  const mesh = new InstancedMesh(containerGeometry(false), new MeshLambertMaterial({ vertexColors: true }), slots.reduce((n, s) => n + s.high, 0))
  const m = new Matrix4()
  const q = new Quaternion()
  const up = new Vector3(0, 1, 0)
  const one = new Vector3(1, 1, 1)
  const color = new Color()
  let i = 0
  for (const s of slots) {
    for (let level = 0; level < s.high; level++) {
      q.setFromAxisAngle(up, (random() - 0.5) * 0.07)
      m.compose(new Vector3(s.x + (random() - 0.5) * 0.18, level * H, s.z), q, one)
      mesh.setMatrixAt(i, m)
      const [towards, amount] = fade(s.x)
      mesh.setColorAt(i++, color.set(cargo[Math.floor(random() * cargo.length)]!).lerp(new Color(towards), amount))
    }
  }
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  return mesh
}

/** Rows of slots behind the belt, with gaps to walk through. */
export function rows(x0: number, x1: number, zs: number[], skip: (x: number, z: number) => boolean, seed = 3) {
  const random = seeded(seed)
  const slots: { x: number; z: number; high: number }[] = []
  for (const z of zs) {
    for (let x = x0; x < x1; x += L + 0.25) {
      if (skip(x, z) || random() < 0.2) continue
      slots.push({ x, z, high: 1 + Math.floor(random() * (z < -9 ? 4 : 3)) })
    }
  }
  return slots
}

/** The build machine: a hopper on legs that drops image layers, then the container around them. */
export function hopper() {
  const parts = [box(3.7, 1.9, 2.3, 0, 5.35, 0, mocha.blue), box(4, 0.2, 2.6, 0, 6.3, 0, latte.blue), box(4, 0.2, 2.6, 0, 4.42, 0, latte.blue)]
  for (const x of [-1.85, 1.85]) for (const z of [-1.18, 1.18]) parts.push(box(0.18, 4.4, 0.18, x, 2.2, z, mocha.blue))
  parts.push(cylinder(0.3, 0.7, -0.8, 6.7, 0, mocha.surface2), cylinder(0.2, 0.5, 0.2, 6.6, 0.3, mocha.surface2))
  return solid(parts)
}

export function scanner() {
  const group = new Group()
  group.add(
    solid([
      ...[-1.45, 1.45].flatMap((z) => [box(0.6, 3.6, 0.36, 0, 1.8, z, mocha.blue), box(1.3, 0.16, 0.7, 0, 0.08, z, latte.blue)]),
      box(0.6, 0.6, 3.26, 0, 3.6, 0, mocha.blue),
      box(1.1, 0.4, 1.2, 0, 4.05, 0, latte.blue),
    ]),
  )
  const light = new Mesh(new BoxGeometry(0.05, 2.3, 2.54), new MeshBasicMaterial({ color: mocha.sapphire, transparent: true, opacity: 0.3, depthWrite: false }))
  light.position.y = 2.15
  const status = new Mesh(new CylinderGeometry(0.2, 0.2, 0.34, 20), new MeshBasicMaterial({ color: mocha.green }))
  status.position.y = 4.42
  group.add(light, status)
  return { group, light: light.material, status: status.material }
}

export const settle = (t: number, a: number, b: number) => {
  // Lands, then bounces once, lower.
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return x < 0.62 ? (x / 0.62) ** 2 : 1 - 0.1 * Math.sin(((x - 0.62) / 0.38) * Math.PI)
}
export { smooth }
