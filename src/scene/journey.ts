import {
  BoxGeometry,
  CatmullRomCurve3,
  EdgesGeometry,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  SphereGeometry,
  TubeGeometry,
  Vector3,
} from "three"
import { box, clamp, D, drop, H, L, labelMaterial, padlockGeometry, painted, ramp, smooth, solid } from "./kit"
import { latte, mocha } from "./palette"
import { barrier, belt, BELT, Crate, hopper, lamp, peg, rows, scanner, settle, stamper, tint, wall, yard } from "./props"

/** Interpolates keyframes [time, value], easing in and out of each one. */
function track(t: number, keys: [number, number][]) {
  let i = 0
  while (i < keys.length - 2 && t > keys[i + 1]![0]) i++
  const [a, from] = keys[i]!
  const [b, to] = keys[i + 1]!
  return from + (to - from) * smooth(t, a, b)
}

const SCAN = 13
const APPROVE = 26
const SEAL = 39
const QUAY = 52
const SLOT = 63

const layerColors = [mocha.lavender, mocha.sapphire, mocha.teal, mocha.rosewater]

/** The image's layers, stacked. The scanner shows them through the container's walls. */
function layers(bad = -1) {
  return layerColors.map((color, i) => {
    const material = i === bad ? new MeshBasicMaterial({ color: mocha.red }) : new MeshLambertMaterial({ color })
    const mesh = new Mesh(new BoxGeometry(L - 0.34, 0.24, D - 0.3), material)
    mesh.position.y = 0.2 + i * 0.29
    mesh.castShadow = true
    return mesh
  })
}

/** A container the scanner can see through: nothing is drawn within the beam but its edges. */
function xray(name: string, color: string) {
  const beam = { value: 1e6 }
  const material = new MeshLambertMaterial({ color, vertexColors: true, side: 2 })
  const lettering = labelMaterial(name).clone()
  material.onBeforeCompile = lettering.onBeforeCompile = (shader) => {
    shader.uniforms.uBeam = beam
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying float vAlong;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAlong = (modelMatrix * vec4(position, 1.0)).x;")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vAlong;\nuniform float uBeam;")
      .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (abs(vAlong - uBeam) < 1.0) discard;")
  }
  const edges = new LineSegments(
    new EdgesGeometry(new BoxGeometry(L, H, D).translate(0, H / 2, 0)),
    new LineBasicMaterial({ color: mocha.sapphire, transparent: true }),
  )
  return { material, lettering, beam, edges }
}

export function createJourney(ink: MeshBasicMaterial) {
  const group = new Group()
  const line = belt(-30, 53.6)
  group.add(line.group)

  // The crate we follow, and the one that doesn't make it.
  const ours = xray("api", mocha.peach)
  const api = new Crate("api", mocha.peach, ink, ours.material, ours.lettering)
  const apiLayers = layers()
  api.add(...apiLayers, ours.edges)
  const theirs = xray("cron", mocha.mauve)
  const cron = new Crate("cron", mocha.mauve, ink, theirs.material, theirs.lettering)
  cron.add(...layers(2), theirs.edges)
  group.add(api, cron)

  // 1. Build. A branch runs into the machine; the newest commit rolls down it.
  const machine = hopper()
  group.add(machine)
  const trunk = new CatmullRomCurve3([new Vector3(-24, 0.1, -4.6), new Vector3(-9, 0.1, -4.6), new Vector3(-5, 0.1, -4.6), new Vector3(9, 0.1, -4.6)])
  const branch = new CatmullRomCurve3([new Vector3(-10, 0.1, -4.6), new Vector3(-7.6, 0.1, -4.2), new Vector3(-6.4, 0.1, -2.8), new Vector3(-4, 0.1, -2.5), new Vector3(-0.6, 0.1, -2.4), new Vector3(0, 0.6, -1.9), new Vector3(0, 5, -1.5)])
  const trunkMaterial = new MeshLambertMaterial({ color: mocha.overlay0 })
  const branchMaterial = new MeshLambertMaterial({ color: mocha.green })
  group.add(new Mesh(new TubeGeometry(trunk, 40, 0.07, 8), trunkMaterial), new Mesh(new TubeGeometry(branch, 60, 0.07, 8), branchMaterial))
  const ball = new SphereGeometry(0.24, 20, 14)
  for (const x of [-20, -16, -13, -10, -3, 2, 6]) {
    const c = new Mesh(ball, trunkMaterial)
    c.position.set(x, 0.18, -4.6)
    c.castShadow = true
    group.add(c)
  }
  const commit = new Mesh(ball, new MeshBasicMaterial({ color: mocha.green }))
  commit.scale.setScalar(1.25)
  group.add(commit)

  // 2. Scan. Whatever fails is pushed off the belt, and stays there.
  const portal = scanner()
  portal.group.position.x = SCAN
  const pusher = solid([box(1.5, 0.7, 0.2, 0, 0, 0, latte.blue), box(0.2, 0.2, 2.6, 0, 0, -1.4, mocha.text)])
  const dock = solid([box(3.2, 0.9, 2.2, SCAN, 0.45, 3.6), box(3.4, 0.12, 2.4, SCAN, 0.06, 3.6, 0.8)], wall)
  const heldLamp = new Mesh(new SphereGeometry(0.17, 16, 12), new MeshBasicMaterial({ color: mocha.surface2 }))
  heldLamp.position.set(SCAN + 1.4, 1.1, 4.5)
  group.add(portal.group, pusher, dock, heldLamp)

  // 3. Approve.
  const press = stamper()
  press.group.position.x = APPROVE
  const gate = barrier()
  gate.group.position.set(APPROVE + 3, 0, -1.5)
  const asks = peg(mocha.pink)
  asks.position.set(APPROVE - 2.3, 0, 2.5)
  asks.rotation.y = 1
  const signs = peg(mocha.blue, true)
  signs.position.set(APPROVE + 1.9, 0, 2.3)
  signs.rotation.y = -0.6
  group.add(press.group, gate.group, asks, signs)

  // 4. Seal: two straps come down over the crate, then a lock.
  const strapParts = [-0.86, 0.86].flatMap((x) => [
    box(0.2, 0.06, D + 0.12, x, H + 0.03, 0, latte.blue),
    box(0.2, H, 0.06, x, H / 2, D / 2 + 0.04, latte.blue),
    box(0.2, H, 0.06, x, H / 2, -D / 2 - 0.04, latte.blue),
  ])
  const straps = solid(strapParts)
  const lock = new Mesh(padlockGeometry(), painted)
  lock.castShadow = true
  api.add(straps, lock)
  const sealer = solid([
    ...[-1.45, 1.45].flatMap((z) => [-1.9, 1.9].map((x) => box(0.2, 4.4, 0.2, x, 2.2, z, mocha.blue))),
    ...[-1.45, 1.45].map((z) => box(4.1, 0.28, 0.3, 0, 4.5, z, mocha.blue)),
    box(3.4, 0.4, 3.4, 0, 4.85, 0, latte.blue),
  ])
  sealer.position.x = SEAL
  group.add(sealer)

  // 5. The cluster: a walled yard across the water, with no way in. Its own crane reaches out.
  const water = new Mesh(new BoxGeometry(4.6, 0.02, 90), new MeshLambertMaterial({ color: "#a9d9ef" }))
  water.position.set(56.4, 0.01, -10)
  water.receiveShadow = true
  const [w0, w1, z0, z1] = [59, 73, -8.6, 6.4]
  const h = 1.7
  const compound = solid(
    [
      box(w1 - w0, 0.3, z1 - z0, (w0 + w1) / 2, 0.15, (z0 + z1) / 2, 0.93),
      box(0.4, h, z1 - z0, w0, h / 2, (z0 + z1) / 2),
      box(0.4, h, z1 - z0, w1, h / 2, (z0 + z1) / 2),
      box(w1 - w0, h, 0.4, (w0 + w1) / 2, h / 2, z0),
      box(w1 - w0, h, 0.4, (w0 + w1) / 2, h / 2, z1),
    ],
    wall,
  )
  const legs = solid([
    ...[60.4, 66].flatMap((x) => [-2.1, 2.1].map((z) => box(0.3, 7, 0.3, x, 3.5, z, mocha.blue))),
    ...[60.4, 66].map((x) => box(0.3, 0.3, 4.5, x, 6.4, 0, mocha.blue)),
    ...[-2.1, 2.1].map((z) => box(6, 0.24, 0.24, 63.2, 5.4, z, mocha.blue)),
    box(1.3, 1.1, 1.3, 66, 7.4, 0, latte.blue),
  ])
  const boom = solid([-0.5, 0.5].map((z) => box(12, 0.26, 0.2, 0, 6.85, z, mocha.blue)))
  const trolley = solid([box(1.1, 0.3, 1.4, 0, 6.6, 0, latte.blue)])
  const cable = new Mesh(new BoxGeometry(0.05, 1, 0.05).translate(0, -0.5, 0), new MeshLambertMaterial({ color: mocha.overlay0 }))
  const claw = solid([box(1.9, 0.16, 1.1, 0, 0.08, 0, latte.blue), box(0.1, 0.3, 1.1, -0.95, -0.05, 0, mocha.blue), box(0.1, 0.3, 1.1, 0.95, -0.05, 0, mocha.blue)])
  group.add(water, compound, legs, boom, trolley, cable, claw)

  const running = new MeshBasicMaterial({ color: "#40a02b" })
  const apiLamp = new Mesh(new SphereGeometry(0.15, 16, 12), new MeshBasicMaterial({ color: latte.overlay0 }))
  const crewSpots: [string, string, number, number][] = [
    ["web", mocha.green, 61.6, -4.4],
    ["web", mocha.green, 64.4, -4.4],
    ["redis", mocha.yellow, 67.2, -4.4],
    ["auth", mocha.pink, 63, -6.6],
    ["mail", mocha.teal, 65.8, -6.6],
    ["search", mocha.mauve, 70, -1],
    ["web", mocha.green, 70, 1.6],
  ]
  for (const [name, color, x, z] of crewSpots) {
    const c = new Crate(name, color, ink, tint(color))
    c.position.set(x, 0.3, z)
    c.ink.visible = true
    const on = new Mesh(apiLamp.geometry, running)
    on.position.set(L / 2 - 0.2, H + 0.1, D / 2 - 0.2)
    c.add(on)
    group.add(c)
  }
  apiLamp.position.set(L / 2 - 0.2, H + 0.1, D / 2 - 0.2)
  api.add(apiLamp)

  const slots = rows(-26, 53, [-7.4, -9.8, -12.4, -15], (x, z) => z > -7.5 && x > SCAN - 3 && x < SCAN + 3, 11)
  group.add(yard(slots, (x) => (x > 34 ? [latte.base, 0.3] : [mocha.base, 0.52]), 5))
  for (const x of [6.5, 19.5, 32.5]) {
    const l = lamp()
    l.position.set(x, 0, -2.8)
    group.add(l)
  }

  return {
    group,
    /** Where the camera looks, and from how far, at a point of the journey. */
    camera(p: number) {
      return {
        x: track(p, [[0, 0], [0.86, 0], [1.14, 12.4], [1.84, 14], [2.14, 26.4], [2.86, 26.4], [3.14, 39], [3.84, 39], [4.18, 54], [4.55, 54.5], [4.9, 61]]),
        y: track(p, [[0, 2.8], [0.86, 2.8], [1.14, 1.9], [2.86, 2.1], [3.84, 2], [4.18, 2.8]]),
        yaw: track(p, [[0, 0.72], [0.86, 0.66], [1.14, 0.86], [1.84, 0.7], [2.14, 0.58], [2.86, 0.7], [3.14, 0.86], [3.84, 0.72], [4.18, 0.56], [4.9, 0.74]]),
        pitch: track(p, [[0, 0.44], [1.14, 0.5], [2.14, 0.46], [3.14, 0.42], [4.18, 0.5]]),
        distance: track(p, [[0, 33], [0.86, 31], [1.14, 31], [2.14, 29], [3.14, 25], [3.84, 25], [4.18, 41], [4.9, 38]]),
      }
    },
    dawn: (p: number) => smooth(p, 3.8, 4.12),
    update(p: number, now: number) {
      // Build
      const along = clamp(ramp(p, -0.3, 0.12), 0, 1)
      commit.position.copy(branch.getPoint(along))
      commit.position.y += along < 0.7 ? 0.1 : 0
      commit.visible = along < 0.99
      apiLayers.forEach((layer, i) => {
        const at = 0.12 + i * 0.08
        const rest = 0.2 + i * 0.29
        layer.position.y = rest + (1 - settle(p, at, at + 0.13)) * (4 - rest)
        layer.visible = p > at
      })
      const cased = settle(p, 0.5, 0.66)
      api.shell.position.y = (1 - cased) * 3.6
      api.shell.visible = p > 0.48
      machine.scale.y = 1 + (p > 0.1 && p < 0.52 ? Math.sin(now * 26) * 0.004 : 0)

      // Along the belt
      const x = track(p, [[0, 0], [0.86, 0], [1.12, 8.2], [1.5, 8.2], [1.58, 10.4], [1.84, 16.4], [2.14, APPROVE], [2.8, APPROVE], [3.12, SEAL], [3.84, SEAL], [4.14, QUAY], [5, QUAY]])
      line.run(x)

      // Scan
      const cronOut = smooth(p, 1.34, 1.48)
      cron.position.set(SCAN, BELT - 0.1 * cronOut, cronOut * 3.6)
      pusher.position.set(SCAN, BELT + 0.6, -2.1 + 3 * (p < 1.48 ? cronOut * 1.02 : 1.02 * (1 - smooth(p, 1.5, 1.58))) - 0)
      const flagged = p > 1.12 && p < 1.5
      theirs.beam.value = cronOut > 0.35 ? 1e6 : SCAN
      ours.beam.value = SCAN
      theirs.edges.visible = cronOut < 0.35
      ours.edges.visible = Math.abs(x - SCAN) < L / 2 + 1
      portal.status.color.set(flagged ? mocha.red : mocha.green)
      portal.light.color.set(flagged ? mocha.red : mocha.sapphire)
      portal.light.opacity = 0.26 + Math.sin(now * 5) * 0.06
      ;(heldLamp.material as MeshBasicMaterial).color.set(p > 1.42 && Math.sin(now * 5) > -0.3 ? mocha.red : mocha.surface2)

      // Approve
      const hit = 2.42
      press.press(p < hit ? drop(p, 2.32, hit) : 1 - smooth(p, 2.48, 2.62), ramp(p, hit, hit + 0.09))
      api.ink.visible = p >= hit
      api.scale.y = p >= hit && p < hit + 0.025 ? 0.95 : 1
      gate.lift(smooth(p, 2.62, 2.78))
      signs.position.y = Math.sin(ramp(p, 2.26, 2.34) * Math.PI) * 0.35
      asks.position.y = Math.sin(ramp(p, 2.5, 2.58) * Math.PI) * 0.35

      // Seal
      const strapped = settle(p, 3.24, 3.42)
      straps.visible = p > 3.22
      straps.position.y = (1 - strapped) * 2.6
      const locked = ramp(p, 3.46, 3.6)
      lock.visible = locked > 0
      lock.position.set(0.86, 0.62, D / 2 + 0.14 + (1 - locked) ** 2 * 3)
      lock.rotation.y = (1 - locked) ** 2 * 6
      lock.scale.setScalar(1.35)

      // Collect
      const reach = track(p, [[4.1, 0], [4.36, 1], [4.58, 1], [4.84, 0]])
      const tx = SLOT + (QUAY - SLOT) * reach
      boom.position.x = 66 + (QUAY - SLOT) * reach * 0.86
      trolley.position.x = tx
      const low = BELT + H
      const drops = track(p, [[4.36, 5.6], [4.44, low], [4.48, low], [4.57, 4.6], [4.84, 4.6], [4.94, 0.3 + H]])
      claw.position.set(tx, drops, 0)
      cable.position.set(tx, 6.5, 0)
      cable.scale.y = 6.5 - drops - 0.1
      const held = p > 4.46
      api.position.set(held ? tx : x, held ? drops - H : BELT, 0)
      apiLamp.visible = p > 4.5
      ;(apiLamp.material as MeshBasicMaterial).color.set(p > 4.94 ? "#40a02b" : latte.overlay0)
    },
  }
}
