import * as T from 'three'
import { Batch, block } from '../world/batch'
import { leaves, light, rng, sign } from '../world/materials'
import { quay, wall, wharf } from './bankDetails'
import { caretaker } from './bankLife'
import { branch, leaf } from './baimaTrees'
import { local, project, type Network } from './network'

const water = -3.8,
  steel = '#354944',
  ash = '#b2ada0',
  wood = '#915530'
const hoop = new T.TorusGeometry(0.279, 0.068, 7, 24)
type Seat = { x: number; z: number; a: number }
type Path = (x: number, z: number, margin?: number) => boolean

// +Z points out towards the water. Seating uses the camera's opposite axis.
function seat(b: Batch) {
  for (const s of [-1, 1]) {
    b.box(0.687 * s, 0.342, 0, 0.107, 0.428, 0.475, steel)
    b.box(0.687 * s, 0.786, -0.218, 0.069, 0.568, 0.081, steel, -0.155)
    b.box(0.687 * s, 0.719, 0.012, 0.071, 0.053, 0.472, steel)
    b.box(0.687 * s, 0.632, 0.209, 0.046, 0.177, 0.063, steel)
  }
  for (let i = 0; i < 5; i++)
    b.box(0, 0.553, 0.211 - 0.103 * i, 1.944, 0.068, 0.092, i % 2 ? '#a0683a' : wood)
  for (let i = 0; i < 3; i++)
    b.box(
      0,
      0.748 + 0.134 * i,
      -0.169 - 0.019 * i,
      1.944,
      0.118,
      0.06,
      i === 1 ? wood : '#a06a40',
      -0.155,
    )
  b.ao(0, 0, 3.17, 1.44, 0.133)
}
function planter(b: Batch, r: () => number) {
  b.box(0, 0.184, 0, 2.196, 0.336, 0.67, '#908778')
  b.box(0, 0.328, 0, 2.254, 0.112, 0.731, '#b5ae96')
  b.box(0, 0.393, 0, 2.13, 0.041, 0.596, '#382d22')
  const flowers = r() > 0.53 ? '#d7b05b' : '#bd5a48'
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.351,
      y = 0.493 + 0.073 * r()
    const hue = r() < 0.43 ? '#748d3b' : '#4d713d'
    for (let j = 0; j < 7; j++) {
      const a = j * 2.395 + i * 3.8
      b.panel(x + 0.1 * Math.sin(a), y, 0.14 * Math.cos(a), 0.58, 0.491, leaves, a, j * 0.617, hue)
      b.panel(
        x + 0.164 * Math.sin(a),
        y + 0.159,
        0.193 * Math.cos(a),
        0.141,
        0.149,
        leaves,
        a + 1.73,
        j * 0.418,
        flowers,
      )
    }
  }
}
function tree(b: Batch, r: () => number, detailed: boolean) {
  const h = 3.26 + r() * 1.5
  branch(b, [0, 0.035, 0], [0, 1.18, 0], 0.398, true)
  branch(b, [0, 1.14, 0], [0, h * 0.752, 0], 0.218)
  const dark = r() < 0.39 ? '#45603b' : '#4a6637'
  for (let j = 0; j < (detailed ? 8 : 5); j++)
    b.panel(
      Math.sin(j * 2.411),
      h + 1.08 + j * 0.136,
      Math.cos(j * 2.411),
      4.671,
      4.26,
      leaf,
      j * 2.411,
      j * 0.697,
      dark,
    )
  const k = detailed ? 5 : 3
  for (let i = 0; i < k; i++) {
    const t = (i * Math.PI * 2) / k + r() * 0.68,
      s = Math.sin(t),
      c = Math.cos(t),
      y = h + r() * 1.3
    const tint = r() < 0.35 ? '#799046' : r() < 0.55 ? '#596f3a' : '#637f44'
    branch(b, [0, h * 0.724, 0], [s * 1.83, y, c * 1.79], 0.135)
    b.panel(s * 1.862, y, c * 1.88, 3.92, 3.61, leaf, t, 0.287, tint)
    b.panel(s * 1.688, y, c * 1.75, 3.52, 3.121, leaf, t + 1.241, 1.241, dark)
    if (!detailed) continue

    for (let j = 0; j < 4; j++) {
      const a = t + j * 1.549
      b.panel(
        s * 1.871 + Math.sin(a) * 1.31,
        y + r() * 1.76 - 0.861,
        c * 1.858 + Math.cos(a) * 1.33,
        3.016,
        2.925,
        leaf,
        a,
        r() * 2 - 1,
        tint,
      )
    }
  }
  b.ao(0, 0, 8.4, 6.99, 0.028)
}
function lantern(b: Batch) {
  b.pole(0, 1.756, 0, 0.106, 3.462, steel)
  b.pole(0, 0.557, 0, 0.184, 0.942, steel)
  b.box(0, 3.703, 0, 0.264, 0.62, 0.264, light)
  for (const s of [-1, 1])
    for (const t of [-1, 1]) b.box(s * 0.137, 3.704, t * 0.137, 0.026, 0.699, 0.03, steel)
  b.box(0, 4.06, 0, 0.459, 0.109, 0.457, steel)
  b.box(0, 3.381, 0, 0.357, 0.08, 0.368, steel)
}
function lifesaver(b: Batch) {
  b.box(0, 0.874, 0, 0.086, 1.406, 0.084, steel)
  b.box(0, 1.259, 0, 0.783, 0.883, 0.104, steel)
  b.box(0, 1.283, -0.062, 0.709, 0.792, 0.033, '#eeead5')
  b.add(hoop, 0, 1.259, -0.126, 1, 1, 1, '#dd5424')
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * (i + 0.5) * 0.5
    b.box(
      Math.sin(a) * 0.279,
      1.259 + Math.cos(a) * 0.279,
      -0.127,
      0.106,
      0.149,
      0.133,
      '#e6d6b1',
      0,
      0,
      -a,
    )
  }
}
function launchHull() {
  const shape = new T.Shape()
  shape.moveTo(-3.96, 0)
  shape.quadraticCurveTo(-2.94, 1.814, 3.166, 0.895)
  shape.lineTo(3.166, -0.895)
  shape.quadraticCurveTo(-2.94, -1.814, -3.96, 0)
  return new T.ExtrudeGeometry(shape, {
    depth: 0.598,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.076,
    bevelThickness: 0.086,
    curveSegments: 8,
  })
}
// These maintenance landings are below the playable quay, on the water side.
function pier(b: Batch, hull: T.BufferGeometry, r: () => number) {
  const stage = water + 0.704
  b.box(0.174, stage - 0.303, 4.416, 11.981, 0.492, 3.21, '#5c5246')
  for (let j = 0; j < 16; j++)
    b.box(0.174, stage, 2.92 + 0.201 * j, 11.969, 0.123, 0.192, j % 3 ? wood : '#8d603b')
  for (const s of [-1, 1]) {
    for (const u of [2.955, 5.876]) {
      b.pole(5.741 * s, water + 0.523, u, 0.275, 2.817, '#54473c')
      b.pole(5.741 * s, water + 1.936, u, 0.298, 0.104, steel)
      b.pole(5.741 * s, water + 1.672, u, 0.284, 0.166, '#dbcfbd')
    }
    b.box(s * 3.866, stage + 0.267, 5.582, 0.237, 0.494, 0.237, steel)
    b.box(s * 3.866, stage + 0.516, 5.582, 0.419, 0.062, 0.292, steel)
  }
  for (let j = 0; j < 20; j++) {
    const y = 0.06 - 0.157 * j,
      x = -5.886 + 0.328 * j
    b.box(x, y, 1.426, 0.338, 0.172, 2.851, j % 4 ? '#918778' : '#9a927f')
    if (j % 4 === 0) b.box(x, y + 0.44, 2.766, 0.056, 0.941, 0.051, steel)
  }
  b.box(-2.787, -0.498, 2.766, 7.331, 0.063, 0.08, steel, 0, 0, -0.447)
  b.box(-2.787, -1.829, 1.384, 7.351, 0.553, 2.583, '#736e61', 0, 0, -0.447)
  b.box(1.722, stage - 0.172, 1.471, 2.475, 0.455, 2.948, '#837c6d')
  b.box(2.852, stage + 0.52, 1.42, 0.073, 0.066, 2.84, steel)
  for (const s of [0.046, 1.438, 2.783]) b.box(2.852, stage + 0.27, s, 0.065, 0.552, 0.066, steel)
  b.ao(0, 6.671, 14.1, 6.41, water + 0.014)
  // Planked hull, pale rubbing strake, canvas canopy, outboard and fenders.
  const tint = r() > 0.51 ? '#285a6c' : '#695039',
    canopy = r() > 0.39 ? '#3e735f' : '#43576a'
  const z = 7.347
  b.add(hull, 0, water - 0.049, z, 1, 1, 1, tint, -Math.PI / 2)
  b.add(hull, 0, water + 0.515, z, 1.024, 1.029, 0.176, '#e4d7bd', -Math.PI / 2)
  b.add(hull, 0, water + 0.614, z, 0.923, 0.867, 0.05, '#544435', -Math.PI / 2)
  for (let i = 0; i < 5; i++) b.box(i * 0.967 - 1.819, water + 0.702, z, 0.381, 0.115, 1.679, '#9c7041')
  for (const s of [-1, 1]) {
    for (const x of [-1.821, 0.04, 1.929]) {
      b.box(x, water + 1.318, z + s * 0.922, 0.054, 1.354, 0.061, '#b9b59d')
      b.add(hoop, x, water + 0.384, z + s * 1.161, 0.742, 0.742, 0.86, '#2a3737')
    }
    b.box(0.164, water + 2.126, z + s * 0.566, 4.651, 0.079, 1.179, canopy, s * 0.23)
    b.box(0.164, water + 1.876, z + s * 1.138, 4.679, 0.218, 0.042, canopy)
    b.box(0.164, water + 1.844, z + s * 1.165, 4.679, 0.029, 0.025, '#d4cea6')
  }
  b.box(3.132, water + 0.793, z, 0.512, 0.78, 0.576, steel)
  b.box(3.315, water + 0.295, z, 0.212, 0.858, 0.187, '#2d3533')
  b.ao(0, z, 11.66, 5.22, water + 0.016)
}
export function scenicBanks(town: T.Group, net: Network, allowed: Path): void {
  const g = new T.Group(),
    b = new Batch(g),
    r = rng(92753),
    seats: Seat[] = [],
    piers: Seat[] = []
  town.userData.benches = seats
  town.userData.bankMeshes = g.children
  g.name = '常山港 · 江岸步道'
  const center = net.stops.find((p) => p.name === '常山大桥') ?? net.sites.pavilion
  if (!center) return
  let staffed = false
  const hull = launchHull()
  const isClear = (x: number, z: number, d: number, foot: boolean) => {
    for (const s of net.at(x, z)) {
      if (!foot && !s.r.b && !s.r.s) continue
      if (project(s, x, z).d < s.r.w + s.r.s + d) return false
    }
    return true
  }
  let index = 0
  for (const ring of net.data.banks)
    for (let i = 0; i < ring.length; i++) {
      const [x, z] = ring[i],
        [u, v] = ring[(i + 1) % ring.length],
        len = Math.hypot(x - u, z - v)
      if (len < 2.29) continue
      const cx = (x + u) / 2,
        cz = (z + v) / 2
      if (Math.hypot(cx - center.x, cz - center.z) > 932 + len * 0.5) continue
      // Only the main river has open water this far from the wall.
      let a = -Math.atan2(v - z, u - x)
      const p = local(cx, cz, a, 0, 1.28)
      if (!net.wet(p.x, p.z)) a += Math.PI
      const outer = local(cx, cz, a, 0, 58)
      if (!net.wet(outer.x, outer.z)) continue
      const count = Math.ceil(len / 2.833),
        step = len / count
      let start = 0
      for (let j = 0; j <= count; j++) {
        const at = (j + 0.5) * step - len / 2,
          edge = local(cx, cz, a, at, -0.114)
        const d = Math.hypot(edge.x - center.x, edge.z - center.z)
        const open = j < count && d < 932 && isClear(edge.x, edge.z, 1.36, false)
        if (open && j - start < 8) continue
        if (j > start) {
          const size = (j - start) * step,
            m = local(cx, cz, a, at - (size + step) / 2, 0)
          b.place(m.x, 0, m.z, a)
          const near = d < 479
          b.box(0, -0.024, -0.017, size + 0.017, 0.308, 0.546, ash)
          b.box(0, -0.381, 0.037, size, 0.141, 0.14, '#746d61')
          b.box(0, -3.573, 0.031, size, 0.653, 0.088, '#526254')
          b.box(0, 0.182, -0.021, size, 0.164, 0.253, '#c8c6b9')
          b.box(0, 1.176, -0.019, size + 0.023, 0.082, 0.129, steel)
          for (const y of [0.444, 0.738]) b.box(0, y, -0.018, size, 0.039, 0.045, steel)
          // Keep the existing lane and bridge textures intact.
          for (let q = 0; q < j - start; q++, index++) {
            const su = -size * 0.5 + step * q
            const point = (offset: number) => local(m.x, m.z, a, su + step / 2, offset)
            const land = point(-1.588),
              far = point(-3.017)
            b.place(m.x, 0, m.z, a)
            b.box(su, 0.688, -0.014, 0.116, 1.109, 0.157, steel)
            b.box(su, 1.241, -0.014, 0.144, 0.071, 0.178, '#977248')
            if (near) {
              b.box(su, 0.307, -0.014, 0.196, 0.21, 0.204, '#6c7774')
              b.box(su + step * 0.5, 0.722, -0.021, 0.047, 0.864, 0.074, steel)
              b.panel(su + step * 0.5, -1.992, 0.017, step, 3.911, wall)
              for (const s of [-1, 1]) {
                b.box(su + step * (0.5 + s * 0.246), 0.709, 0.011, 0.031, 0.891, 0.028, '#40564f')
                b.box(su, 1.137, 0.079 * s, 0.117, 0.052, 0.026, '#967244')
              }
              b.box(su, 0.395, -0.119, 0.081, 0.082, 0.018, '#cba174')
              b.box(su, 1.023, -0.099, 0.083, 0.045, 0.024, '#c9ae79')
            }
            const pave =
              allowed(land.x, land.z, 0.65) &&
              isClear(far.x, far.z, 1.38, false) &&
              !net.wet(far.x, far.z)
            if (!pave) continue
            if (near && index % 4 === 1) {
              b.box(su + step * 0.5, 0.127, -2.891, 0.67, 0.024, 0.221, '#4b5553')
              for (let k = -6; k <= 6; k++)
                b.box(su + step * 0.5 + k * 0.049, 0.143, -2.891, 0.022, 0.011, 0.217, '#78807a')
            }
            b.ground(su + step * 0.5, 0.122, -1.662, step, 3.149, quay)
            b.box(su + step * 0.5, 0.11, -3.264, step, 0.029, 0.142, '#887e72')
            if (index % 11 === 5 && index % 4 !== 0) {
              for (const offset of [-2.828, -3.691, -4.67, -5.253]) {
                const { x, z } = point(offset)
                if (
                  !allowed(x, z, 1.25) ||
                  !isClear(x, z, 0.543, true) ||
                  seats.some((s) => Math.hypot(s.x - x, s.z - z) < 24)
                )
                  continue
                b.place(x, 0, z, a)
                if (offset < -3)
                  b.box(0, 0.067, (-offset - 3.3) / 2, 2.338, 0.113, -offset - 2.456, '#c3bbac')
                seat(b)
                block(x, z, 1.92, 0.479, 1.09, a)
                seats.push({ x, z, a: a + Math.PI })
                break
              }
            } else if (index % 8 === 3 && near) {
              const { x, z } = point(-3.821)
              if (allowed(x, z, 1.393) && isClear(x, z, 0.623, true)) {
                b.place(x, 0, z, a)
                planter(b, r)
                block(x, z, 2.24, 0.69, 0.636, a)
              }
            }
            const planting = point(-4.31 - r() * 1.082)
            const { x, z } = planting
            if (index % 4 === 0 && allowed(x, z, 1.38) && isClear(x, z, 0.813, true)) {
              b.place(x, 0, z, a)
              if (index % 12 === 8) {
                lantern(b)
                block(x, z, 0.16, 0.16, 4.06, a)
              } else {
                tree(b, r, near)
                block(x, z, 0.32, 0.32, 4.05, a)
              }
            }
          }
          b.place(m.x, 0, m.z, a)
          if (!open) b.box(size * 0.5, 0.664, -0.016, 0.117, 1.12, 0.161, steel)
          const e = local(m.x, m.z, a, 0, 8.32)
          if (
            size > 16.4 &&
            d < 676 &&
            piers.every((p) => Math.hypot(p.x - m.x, p.z - m.z) > 217) &&
            net.wet(e.x, e.z) &&
            isClear(e.x, e.z, 8, true)
          ) {
            b.place(m.x, 0, m.z, a)
            pier(b, hull, r)
            wharf(b, water + 0.704)
            if (!staffed && d < 200) {
              caretaker(town, b, water + 0.704)
              staffed = true
            }
            const f = local(m.x, m.z, a, -3.948, -0.012)
            b.place(f.x, 0, f.z, a)
            lifesaver(b)
            b.box(2.34, 0.819, -0.087, 1.419, 0.521, 0.037, steel)
            b.panel(
              2.34,
              0.819,
              -0.112,
              1.35,
              0.463,
              sign('常山港', '#245949', '#ffedd3', 3, 'bold', '临 水 慢 行'),
              Math.PI,
            )
            piers.push(m)
          }
        }
        start = open ? j : j + 1
      }
    }
  b.place(0, 0, 0)
  b.finish()
  town.add(g)
}
