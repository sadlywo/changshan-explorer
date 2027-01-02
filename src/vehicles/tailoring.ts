import * as T from 'three'
import { type V, Batch } from './geometry'
import { mm, patch, sweep } from './sculpt'

// One shared linear texture for all live characters. Texture coordinates are
// baked in joint space so the yarn doesn't slide over a sleeve as it bends.
function weave() {
  const n = 128
  const pixels = new Uint8Array(n * n * 4)
  let random = 32777
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      random = (Math.imul(1664525, random) + 1013904223) >>> 0
      const yarn = (x + 2 * y) % 4
      const value = 184 + ((random >>> 24) % 49) + yarn * 7
      pixels.set([value, value, value, 255], (y * n + x) * 4)
    }
  const map = new T.DataTexture(pixels, n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  const material = new T.MeshStandardMaterial({
    map,
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.81,
  })
  return material
}
const textile = weave()
export function finishCharacter(mesh: T.Mesh, skinOnly = false) {
  const { position, skinIndex } = mesh.geometry.attributes
  const uv = new Float32Array(position.count * 2)
  for (let j = 0; j < position.count; j++) {
    const bone = skinIndex?.getX(j)
    const face = skinOnly || bone === 1 || bone === 2
    const x = position.getX(j),
      y = position.getY(j),
      z = position.getZ(j)
    uv[j * 2] = (x + 0.71 * z) * (face ? 22 : 8)
    uv[j * 2 + 1] = (y + 0.29 * z) * (face ? 22 : 8)
  }
  mesh.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
  mesh.material = textile
  return mesh
}

/** A draped surface through elliptical pattern pieces. Smaller gathers build
 * up where fabric bunches above cuffs, elbows and the waistband. */
export type Section = [number, number, number, number?, number?, number?]
export function drape(b: Batch, color: number, rows: Section[], n = 24, phase = 0) {
  const colors = rows.map((r) => new T.Color(r[5] ?? color))
  patch(b, n, rows.length - 1, true, (u, v, tint) => {
    const j = Math.round(v * (rows.length - 1))
    const [y, w, r, z = 0, fold = 0] = rows[j]
    const a = u * 2 * Math.PI
    const diagonal = a * 3 + y * 39 + phase
    const crease =
      Math.sin(diagonal) * 0.52 + Math.sin(a * 6 - y * 17) * 0.32 + Math.sin(a * 9 + y * 3) * 0.16
    const vertical = Math.cos(5 * a + y * 2.15 + phase)
    const d = fold * (crease + 0.56 * vertical)
    const shade = 1 + fold * (crease * 28 + vertical * 8)
    tint.copy(colors[j]).multiplyScalar(shade * (j === 0 ? 0.82 : j === 1 ? 0.92 : 1))
    return [(w + d) * Math.sin(a), y + fold * 0.72 * Math.sin(diagonal), z - (r + d) * Math.cos(a)]
  })
}

export function neck(b: Batch, skin: number) {
  const rings = [
    [0.537, 0.076, 0.061, 0.008],
    [0.572, 0.06, 0.053, 0.007],
    [0.593, 0.053, 0.048, 0.009],
    [0.622, 0.05, 0.049, 0.009],
    [0.65, 0.052, 0.05, 0.007],
    [0.678, 0.056, 0.052, 0.006],
  ]
  patch(
    b,
    26,
    rings.length - 1,
    true,
    (u, v, tint) => {
      const [y, w, d, z] = rings[Math.round(v * (rings.length - 1))]
      const a = u * Math.PI * 2
      const tendon = Math.max(0, Math.cos(6 * (Math.abs(a - Math.PI) - 2.63 + v * 0.47)))
      tint.multiplyScalar(0.96 + 0.08 * tendon - 0.39 * v * v - 0.22 * (1 - v) ** 5)
      return [(w + 0.002 * tendon) * Math.sin(a), y, z - (d + 0.003 * tendon) * Math.cos(a)]
    },
    skin,
  )
}

export function sleeve(b: Batch, color: number, length: number, r: number, r2: number, side: number) {
  // Rounded sleeve head smoothly blends into the sleeve itself. The arm IK
  // starts inside it rather than at the tip of a visible ball joint.
  const small = r < 0.056
  drape(
    b,
    color,
    [
      [-r * 0.88, 0.0002, 0.0002],
      [-r * 0.86, r * 0.19, r * 0.19],
      [-r * 0.74, r * 0.57, r * 0.6],
      [-r * 0.48, r * 0.85, r * 0.88, 0, 0.001],
      [0, r * 0.983, r, 0, 0.001],
      [length * 0.18, r * 1.05, r * 1.07, 0, 0.0012],
      [length * 0.32, r * 0.97 + r2 * 0.05, r * 0.97 + r2 * 0.06, 0, 0.003],
      [length * 0.48, r * 0.71 + r2 * 0.28, r * 0.68 + r2 * 0.32, 0, 0.002],
      [length * 0.58, r * 0.45 + r2 * 0.55, r * 0.47 + r2 * 0.53, 0, 0.004],
      [length * 0.63, r * 0.42 + r2 * 0.5, r * 0.42 + r2 * 0.5, 0, 0.005],
      [length * 0.68, r * 0.37 + r2 * 0.65, r * 0.37 + r2 * 0.68, 0, 0.003],
      [length * 0.75, r2 * 1.06, r2 * 1.09, 0, 0.003],
      [length * 0.8, r2 * 1.13, r2 * 1.15, 0, 0.005],
      [length * 0.842, r2 * 0.99, r2, 0, 0.003],
      [length * 0.884, r2 * 1.13, r2 * 1.12, 0, 0.004],
      [length * 0.926, r2 * 1.06, r2 * 1.09, 0, 0.003],
      [length, r2, r2],
      [length + 0.003, r2 * 0.57, r2 * 0.57],
    ],
    small ? 14 : 18,
    side * 0.61,
  )
  if (!small) {
    const welt = new T.Color(color).multiplyScalar(0.86).getHex()
    sweep(
      b,
      welt,
      [
        [r * 0.96, 0, 0],
        [r * 1.046, length * 0.18, 0],
        [r, length * 0.32, 0],
        [r * 0.94, length * 0.48, 0],
        [r * 0.88, length * 0.63, 0],
      ],
      [1, 1.3, 1.2, 0.94, 0.4],
      4,
    )
  }
}

// Pivot at the axis of an object in the fist. Local +Y goes to the wrist,
// -Z is the index-finger side. Each finger bends at its own two knuckles.
export function handModel(b: Batch, skin: number, side: number, grip: boolean) {
  const i = side
  const skinColor = new T.Color(skin)
  const knuckle = skinColor.clone().lerp(new T.Color(0xab604d), 0.25).getHex()
  const nail = skinColor.clone().lerp(new T.Color(0xfdd6b7), 0.35).getHex()
  const palm = grip ? 19 : 5
  const p = (x: number, y: number, z: number): V => mm(i * x, y, z)
  const sections = [
    [-20, palm, 10, 32],
    [-12, palm + 3, 15, 38],
    [-2, palm + 4, 16, 40],
    [14, palm, 18, 41],
    [29, palm * 0.66, 20, 37],
    [44, palm * 0.32, 19, 32],
    [58, palm * 0.12, 21, 30],
    [74, 0, 22, 27],
  ]
  patch(
    b,
    16,
    sections.length - 1,
    true,
    (u, v, tint) => {
      const [y, x, w, d] = sections[Math.round(v * (sections.length - 1))]
      const a = u * Math.PI * 2
      tint.multiplyScalar(0.88 + 0.11 * v - 0.046 * Math.cos(a * 4))
      return p(x + w * Math.sin(a), y, -d * Math.cos(a))
    },
    skin,
  )
  for (let k = 0; k < 4; k++) {
    const z = (k - 1.46) * 18.1
    const scale = [0.96, 1, 0.958, 0.77][k]
    const radius = [9.65, 9.8, 9.6, 8.7][k]
    const at = (x: number, y: number, dz = 0) => p(x, -7 + y * scale, z + dz * (k - 1))
    const joints = grip
      ? [
          at(22, 14),
          at(26, -5),
          at(22, -17),
          at(12, -24),
          at(-2, -26),
          at(-13, -23),
          at(-22, -15),
          at(-25, -7),
          at(-25, -3),
        ]
      : [
          at(9, 13),
          at(13, -8),
          at(11, -23, 0.57),
          at(8, -36, 0.9),
          at(3, -49, 1.4),
          at(-3, -60, 2),
          at(-9, -66, 2.4),
          at(-12, -69, 2.4),
          at(-13, -70, 2.4),
        ]
    sweep(
      b,
      k % 2 ? skin : knuckle,
      joints,
      [1.03, 1.07, 0.94, 0.93, 0.88, 0.85, 0.76, 0.61, 0.08].map((r) => r * radius),
      7,
    )
    const pad = grip ? at(-28, -11) : at(-8, -70, 2.3)
    b.oval(
      nail,
      pad,
      mm(grip ? 1.65 : 6.6, grip ? 6.5 : 1.62, 4.5),
      [0, 0, i * (grip ? 0.31 : -0.6)],
      6,
    )
  }
  const thumb = grip
    ? [p(7, 36, -17), p(-8, 23, -27), p(-22, 15, -29), p(-31, 6, -23), p(-34, 0, -11), p(-32, -4, -5)]
    : [
        p(2, 36, -17),
        p(-10, 21, -32),
        p(-20, 6, -43),
        p(-23, -11, -47),
        p(-21, -23, -47),
        p(-19, -28, -43),
      ]
  sweep(b, skin, thumb, [13, 16, 14, 11.5, 10, 0.68], 8)
  b.oval(nail, grip ? p(-40, 1, -12) : p(-29, -19, -47), mm(2.1, 6.4, 5.6), undefined, 6)
}
