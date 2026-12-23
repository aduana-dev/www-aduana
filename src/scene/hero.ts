import { Group, Mesh, type MeshBasicMaterial, type Vector3 } from "three"
import { drop, inkPlane, ramp, smooth, stampGeometry, painted } from "./kit"
import { cargo, mocha } from "./palette"
import { barrier, belt, BELT, Crate, house, lamp, peg, rows, stamper, yard } from "./props"

const GAP = 4.4
const CYCLE = 2.9
const names = ["web", "api", "worker", "auth", "search", "cron", "redis", "mail", "billing"]

/** The opening scene: crates keep coming, and every one gets stamped. */
export function createHero(ink: MeshBasicMaterial, floorInk: MeshBasicMaterial) {
  const group = new Group()
  const line = belt(-34, 30)
  const press = stamper()
  const gate = barrier()
  gate.group.position.set(2.2, 0, -1.5)
  const office = house(ink)
  office.position.set(1.6, 0, -5.4)
  const officer = peg(mocha.blue, true)
  officer.position.set(3.4, 0, -2.4)
  const clerk = peg(mocha.peach)
  clerk.position.set(-3.2, 0, -2.6)
  const lamps = [-8, 9].map((x) => {
    const l = lamp()
    l.position.set(x, 0, -3)
    return l
  })
  const slots = rows(-32, 26, [-6, -8.2, -11, -13.2, -16], (x, z) => (x > -2.8 && x < 6 && z > -9) || (x > -9 && x < -5 && z > -8))
  slots.push({ x: 9, z: 5.6, high: 2 }, { x: 11.8, z: 5.6, high: 1 }, { x: 10.4, z: 7.6, high: 1 })
  group.add(line.group, press.group, gate.group, office, officer, clerk, ...lamps, yard(slots, () => [mocha.base, 0.52]))

  const crates = names.map((name, i) => new Crate(name, cargo[i % cargo.length]!, ink))
  group.add(...crates)
  const first = -5

  // Clicking the floor stamps it.
  const hand = new Mesh(stampGeometry(), painted)
  hand.castShadow = true
  hand.visible = false
  group.add(hand)
  const marks = Array.from({ length: 12 }, () => {
    const mark = new Mesh(inkPlane, floorInk)
    mark.visible = false
    group.add(mark)
    return mark
  })
  let next = 0
  let handAt = -10

  return {
    group,
    stampFloor(point: Vector3, now: number) {
      if (now - handAt < 0.45) return
      handAt = now
      const mark = marks[next++ % marks.length]!
      mark.visible = false
      mark.position.set(point.x, 0.012 + (next % 12) * 0.001, point.z)
      mark.rotation.y = ((next * 37) % 60) / 60 - 0.5
      hand.position.copy(point)
      hand.userData.mark = mark
    },
    update(now: number) {
      const cycle = Math.floor(now / CYCLE)
      const t = now / CYCLE - cycle
      const travelled = (cycle + smooth(t, 0, 0.46)) * GAP
      line.run(travelled)
      const impact = 0.6
      press.press(t < impact ? drop(t, 0.5, impact) : 1 - smooth(t, 0.68, 0.96), ramp(t, impact, impact + 0.17))
      gate.lift(t < 0.6 ? 1 - smooth(t, 0.46, 0.56) : smooth(t, 0.86, 0.99))
      officer.rotation.y = 0.5 + Math.sin(now * 0.8) * 0.18
      officer.position.y = t > impact && t < impact + 0.1 ? Math.sin(((t - impact) / 0.1) * Math.PI) * 0.12 : 0
      clerk.rotation.y = 0.6 + Math.sin(now * 0.6 + 2) * 0.25

      const n = crates.length
      crates.forEach((crate, i) => {
        // Slot 0 is under the stamp when the belt stops.
        const slot = ((((i + cycle) % n) + n) % n) + first
        const x = (slot + smooth(t, 0, 0.46)) * GAP
        crate.position.set(x, BELT, 0)
        crate.ink.visible = slot >= 0 || (slot === -1 && t >= impact)
        const hit = slot === -1 && t > impact && t < impact + 0.09
        crate.scale.y = hit ? 0.94 : 1
      })

      const h = now - handAt
      hand.visible = h < 0.5
      if (hand.visible) {
        hand.position.y = h < 0.16 ? 3 * (1 - (h / 0.16) ** 2) : h < 0.24 ? 0 : ((h - 0.24) / 0.26) ** 2 * 4
        if (h >= 0.16) (hand.userData.mark as Mesh).visible = true
      }
    },
  }
}
