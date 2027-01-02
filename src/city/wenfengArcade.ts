import * as T from 'three'
import type { Batch } from '../world/batch'
import { leaves, light, rng } from '../world/materials'
import { rail, skin, surface } from './landmarkShapes'
import type { LocalBox, P } from './landmarkShapes'

const bays = 7,
  radian = 0.158,
  centre = 4.824
const chalk = '#ebe9de'

// Cycads seen among the low hedges of Wenfeng Square. One double-sided
// mesh contains both the curved spines and paired, folded leaflets.
let crown: T.BufferGeometry
const frond = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.6 })
function cycad(b: Batch, x: number, z: number, scale: number, turn: number) {
  if (!crown) {
    const r = rng(5518),
      xyz: number[] = [],
      rgb: number[] = [],
      indices: number[] = []
    function vertex(p: T.Vector3, colour: T.Color) {
      xyz.push(p.x, p.y, p.z)
      rgb.push(colour.r, colour.g, colour.b)
    }
    for (let j = 0; j < 21; j++) {
      const a = 2.397 * j,
        lean = j / 20
      const axis = new T.Vector3(Math.cos(a), 0, Math.sin(a))
      const across = new T.Vector3(-Math.sin(a), 0, Math.cos(a))
      const colour = new T.Color(
        ['#65803b', '#658239', '#447043', '#356544', '#254d39'][Math.floor((j * 5) / 21)],
      )
      const reach = 0.32 + lean * 0.68 + r() * 0.16
      const top = 1.11 - lean * 0.42 + r() * 0.16
      const at = (t: number) =>
        axis
          .clone()
          .multiplyScalar(t * reach)
          .setY(top * t - (lean + 0.053) * 0.884 * t * t)
      const midrib = new T.Color('#9d9e56')
      for (let i = 0; i <= 19; i++) {
        const t = i / 19,
          p = at(t),
          idx = xyz.length / 3
        for (const s of [-1, 1])
          vertex(p.clone().addScaledVector(across, s * (0.016 - 0.013 * t)), midrib)
        if (i) indices.push(idx - 2, idx - 1, idx, idx, idx - 1, idx + 1)
      }
      for (let i = 0; i < 18; i++) {
        const t = 0.15 + i * 0.043
        for (const s of [-1, 1]) {
          const length = 0.062 + Math.sin(Math.PI * t) * 0.153
          const tip = at(t + 0.114).addScaledVector(across, s * length)
          tip.y += 0.03 + r() * 0.028
          const vein = at(t + 0.081).addScaledVector(across, s * length * 0.638)
          vein.y += 0.065
          const idx = xyz.length / 3
          vertex(at(t), colour)
          vertex(vein, colour.clone().multiplyScalar(1.73))
          vertex(at(t + 0.042), colour)
          vertex(tip, colour.clone().multiplyScalar(1.17))
          indices.push(idx, idx + 1, idx + 2, idx, idx + 3, idx + 1, idx + 1, idx + 3, idx + 2)
        }
      }
    }
    crown = new T.BufferGeometry()
    crown.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    crown.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    crown.setIndex(indices)
    crown.computeVertexNormals()
  }
  b.pole(x, 0.921, z, 0.271 * scale, 0.745, '#655036')
  for (let j = 0; j < 6; j++)
    b.pole(x, 1.038 + j * 0.048, z, (0.282 + 0.034 * Math.sin(j * 0.6)) * scale, 0.028, '#896b43')
  b.add(crown, x, 1.27, z, scale, scale, scale, frond, 0, turn)
}
function polar(a: number, r: number, y: number, side = 1): P {
  return [side * r * Math.cos(a), y, centre + r * Math.sin(a)]
}
const start = -0.297
const inside = 17.8,
  outside = 20.36
const arch = (a: number, u: number) =>
  polar(a, inside - 0.15 + u * (outside - inside + 0.3), 3.553 + Math.sin(Math.PI * u) * 0.413)

export const arcadeBoxes: LocalBox[] = []
for (let j = 0; j <= bays; j++) {
  for (const r of [inside, outside]) {
    const [x, , z] = polar(start + j * radian, r, 0)
    arcadeBoxes.push([x, z, 0.411, 0.411, 3.54])
  }
}

// The opposite edge is a series of short planted wedges separated by paths.
const planters = Array.from({ length: 4 }, (_, j) => start + j * 0.278)
const radius = (inside + outside) * 0.5
for (const a of planters) {
  for (const t of [0.048, 0.151]) {
    const [x, , z] = polar(a + t, radius, 0, -1)
    arcadeBoxes.push([x, z, 2.58, 1.972, 0.762])
  }
}

export function arcade(b: Batch) {
  // Slender white columns with a bowed, ribbed shade and concealed strip lights.
  const canopy = surface('wenfeng-canopy', bays * 3, 10, (u, t) => arch(start + radian * bays * u, t))
  skin(b, canopy, [0, 0, 0], [1, 1, 1], '#93aaba')
  for (let j = 0; j <= bays; j++) {
    const a = start + radian * j
    for (const r of [inside, outside]) {
      const [x, , z] = polar(a, r, 0)
      b.ao(x, z, 1.3, 1.3, 0.177)
      b.pole(x, 0.338, z, 0.392, 0.384, '#b5b4a8')
      b.pole(x, 1.978, z, 0.218, 3.119, chalk)
      b.pole(x, 3.264, z, 0.351, 0.191, chalk)
      if (j < bays) {
        const next = a + radian
        rail(b, polar(a, r, 3.443), polar(next, r, 3.443), 0.18, chalk, 0.254)
        rail(b, polar(a, r, 3.307), polar(next, r, 3.307), 0.08, '#a19d91', 0.046)
        rail(b, polar(a + 0.04, r, 3.28), polar(next - 0.04, r, 3.28), 0.067, '#ffd6a1', 0.037)
        rail(b, polar(a, r, 2.721), polar(a + 0.042, r, 3.412), 0.126, chalk, 0.102)
        rail(b, polar(next, r, 2.721), polar(next - 0.042, r, 3.412), 0.126, chalk, 0.102)
      }
    }
    const [x, , z] = polar(a, radius, 0)
    b.box(x, 3.483, z, 2.856, 0.148, 0.18, chalk, 0, -a)
    b.box(x, 3.399, z, 1.364, 0.042, 0.08, light, 0, -a)
    for (let k = 0; k < 8; k++) rail(b, arch(a, k / 8), arch(a, (k + 1) / 8), 0.089, chalk, 0.113)
  }
  const random = rng(8378)
  for (const s of [-1, 1]) {
    cycad(b, s * 6.12, -17.78, 1.28, s * 0.96)
    cycad(b, s * 12.3, 21.046, 1.05, s * 0.57)
  }
  for (const a of planters) {
    const [cx, , cz] = polar(a + 0.098, radius, 0, -1)
    cycad(b, cx, cz, 0.88 + Math.sin(a * 3) * 0.1, a * 4.1)
    for (let i = 0; i < 5; i++) {
      const t = a + 0.0199 + i * 0.0398
      const [x, , z] = polar(t, radius, 0, -1)
      b.box(x, 0.303, z, 2.67, 0.322, 0.844, '#877f70', 0, t)
      b.box(x, 0.448, z, 2.781, 0.117, 0.853, '#c8bfb3', 0, t)
      b.box(x, 0.534, z, 2.391, 0.12, i === 0 || i === 4 ? 0.526 : 0.81, '#5b6b38', 0, t)
      for (let j = 0; j < 3; j++) {
        const [u, , v] = polar(t, radius + (j - 1) * 0.725, 0, -1)
        const colour = ['#56763f', '#863740', '#97a747'][j]
        b.sphere(u, 0.629, v, 0.794, 0.492, 0.84, colour)
        for (let k = 0; k < 4; k++) {
          b.panel(
            u + 0.537 * (random() - 0.5),
            0.824,
            v + 0.44 * (random() - 0.5),
            0.618,
            0.372,
            leaves,
            random() * 5,
            random() * 2,
            k % 2 ? colour : j === 1 ? '#bd6743' : '#7e9545',
          )
        }
      }
    }
  }
}
