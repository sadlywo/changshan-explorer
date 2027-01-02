import * as T from 'three'
import { type V, Batch } from './geometry'
import { mm, patch, sweep } from './sculpt'
import { cloth } from './fabric'

export { finishCharacter } from './fabric'
/** A draped surface through elliptical pattern pieces. Smaller gathers build
 * up where fabric bunches above cuffs, elbows and the waistband. */
export type Section = [number, number, number, number?, number?, number?]
export function drape(b: Batch, color: number, rows: Section[], n = 24, phase = 0, openNeck = false) {
  const colors = rows.map((r) => new T.Color(r[5] ?? color))
  const garment = n >= 30
  patch(b, n, rows.length - 1, true, (u, v, tint) => {
    const j = Math.round(v * (rows.length - 1))
    const [y, w, r, z = 0, fold = 0] = rows[j]
    const a = u * 2 * Math.PI
    const diagonal = a * 3 + y * 39 + phase
    const crease =
      Math.sin(diagonal) * 0.52 + Math.sin(a * 6 - y * 17) * 0.32 + Math.sin(a * 9 + y * 3) * 0.16
    const vertical = Math.cos(5 * a + y * 2.15 + phase)
    const cross = Math.abs(Math.sin(a))
    const offset = garment ? Math.sin(5 * y + phase) * 0.17 : Math.cos(a + phase) * 0.72
    const tension = Math.sin(69 * y + offset + cross * 5.7)
    const pinch = garment ? cross * (1.17 - cross * 0.36) : 0.69
    // Creases fan down from under the arm and bunch up at the cuff.
    const ridge = pinch * (tension - 0.48 * Math.cos(2 * 69 * y + 2 * offset + cross * 11.4))
    const d = fold * (crease + 0.61 * vertical + 1.42 * ridge)
    const shade =
      1 +
      fold * (crease * 24 + vertical * 12 + ridge * 40) -
      (garment ? 0.15 * Math.exp(-(((cross - 0.91) / 0.16) ** 2)) : 0.03) -
      (garment && y > 0.46 ? 0.26 * cross * (1 - Math.exp(-((y - 0.46) * 17))) : 0)
    tint.copy(colors[j]).multiplyScalar(Math.max(0.37, shade) * (j === 0 ? 0.82 : j === 1 ? 0.92 : 1))
    const front = Math.max(0, Math.cos(a))
    const inset = openNeck ? 0.029 * front ** 2 * T.MathUtils.smoothstep(y, 0.51, 0.565) : 0
    // Soft contact shade where the arm meets the side seam.
    const pit = garment ? Math.exp(-(((cross - 0.904) / 0.118) ** 2) - ((y - 0.39) / 0.089) ** 2) : 0
    const chest = garment ? Math.exp(-(((y - 0.388) / 0.092) ** 2)) * front * cross : 0
    tint.multiplyScalar(
      1 -
        0.37 * pit +
        chest * (0.21 * Math.cos(112 * y - 4.7 * cross + phase) + 0.17 * Math.sin(53 * y + 13 * cross)),
    )
    return [
      (w + d) * Math.sin(a),
      y + fold * 0.72 * Math.sin(diagonal) - inset,
      z - (r + d) * Math.cos(a),
    ]
  })
}

export function neck(b: Batch, skin: number) {
  const rings = [
    [0.526, 0.098, 0.076, 0.003],
    [0.546, 0.075, 0.068, 0.005],
    [0.561, 0.062, 0.059, 0.005],
    [0.576, 0.052, 0.052, 0.004],
    [0.594, 0.046, 0.046, 0.004],
    [0.609, 0.044, 0.045, 0.006],
    [0.624, 0.044, 0.046, 0.008],
    [0.637, 0.046, 0.046, 0.009],
    [0.658, 0.054, 0.051, 0.007],
    [0.678, 0.057, 0.054, 0.006],
  ]
  patch(
    b,
    26,
    rings.length - 1,
    true,
    (u, v, tint) => {
      const [y, w, d, z] = rings[Math.round(v * (rings.length - 1))]
      const a = u * Math.PI * 2
      const angle = Math.PI - Math.abs(a - Math.PI)
      const tendon = Math.exp(-(((angle - (0.47 + 0.88 * v)) / 0.27) ** 2))
      const throat = Math.exp(-((angle / 0.465) ** 2))
      const jaw = T.MathUtils.smoothstep(y, 0.572, 0.63)
      const shade =
        0.92 -
        0.36 * jaw -
        0.22 * Math.exp(-(((angle - 0.57) / 0.35) ** 2)) -
        0.25 * Math.max(0, Math.cos(a)) * jaw -
        0.26 * (1 - v) ** 4
      const hollow = 0.19 * Math.exp(-(((y - 0.561) / 0.018) ** 2) - (angle / 0.39) ** 2)
      tint.multiplyScalar(shade + 0.18 * tendon - hollow)
      return [
        (w + 0.0025 * tendon) * Math.sin(a),
        y,
        z - (d + 0.0037 * tendon + 0.0019 * throat) * Math.cos(a),
      ]
    },
    skin,
    (_, v, p) => [(228 + 2120 * (p[0] + 0.3 * p[2])) / 1024, (7 + v * 68) / 512],
  )
}

export type Piece = 'upperArm' | 'forearm' | 'thigh' | 'shin'
// Axial position, lateral radius, depth, forward offset, fold amplitude,
// optional value and trim colour. In the IK frame +Z faces forward.
type Ring = [number, number, number, number?, number?, number?, number?]
const upperArm: Ring[] = [
  [-62, 4, 4],
  [-55, 22, 28],
  [-36, 37, 46],
  [-11, 48, 58],
  [21, 55, 63, 0, 1],
  [53, 59, 65, 0, 2],
  [86, 58, 62, 2, 2],
  [123, 54, 60, 3, 3],
  [161, 52, 58, 4, 4],
  [188, 51, 55, 4, 4],
  [203, 52, 55, 3, 5],
  [217, 50, 54, 2, 4],
  [235, 50, 54, 1, 5],
  [251, 51, 55, -1, 4],
  [266, 48, 52, -2, 3],
  [280, 49, 52, -2, 2],
  [294, 48, 49, -1, 1],
  [311, 45, 45, 0, 1, 0.94],
  [330, 32, 33, 0, 0, 0.91],
  [341, 5, 6],
]
const thigh: Ring[] = [
  [-26, 22, 33],
  [-8, 64, 76],
  [19, 80, 88, 1, 1],
  [52, 83, 91, 2, 1],
  [96, 82, 90, 4, 2],
  [157, 79, 86, 4, 2],
  [219, 73, 79, 3, 2],
  [278, 67, 74, 1, 3],
  [312, 65, 70, 0, 5],
  [333, 64, 68, -1, 5],
  [356, 63, 67, -1, 4],
  [379, 64, 68, -1, 2],
  [410, 64, 66, 0, 1],
  [432, 59, 61, 0, 1, 0.97],
  [459, 41, 44],
  [476, 6, 6],
]
const shin: Ring[] = [
  [-42, 9, 8],
  [-22, 52, 55],
  [3, 63, 65],
  [27, 64, 67, -1, 3],
  [48, 60, 65, -2, 4],
  [68, 61, 65, -3, 4],
  [99, 63, 68, -4, 2],
  [132, 63, 66, -5, 1],
  [173, 60, 63, -4, 1],
  [221, 55, 59, -2, 1],
  [269, 51, 55, 0, 2],
  [296, 49, 53, 0, 4],
  [317, 52, 57, 2, 4],
  [333, 49, 54, 4, 5],
  [351, 52, 56, 4, 4],
  [364, 52, 56, 2, 2, 0.9],
  [371, 52, 55, 2, 1, 0.76],
  [375, 51, 54, 2, 1, 0.96],
  [376, 34, 35, 0, 0, 0.28],
  [408, 34, 34, 0, 0, 0.36],
]
const strap = 0x302b29
function forearm(coat: number, side: number, worker: boolean): Ring[] {
  const tape = worker ? 0xf5f0dd : coat
  const cuff = worker ? 0x1b344d : coat
  const band = side < 0 && !worker ? strap : cuff
  return [
    [-42, 5, 5],
    [-25, 37, 39],
    [-2, 47, 47],
    [18, 49, 51, 0, 2],
    [39, 52, 55, 1, 3],
    [58, 54, 56, 2, 5],
    [77, 54, 55, 2, 4],
    [98, 51, 53, 1, 3],
    [129, 48, 50, 0, 3],
    [159, 45, 48, 0, 4],
    [175, 46, 48, 0, 4],
    [178, 47, 49, 0, 4, 1, tape],
    [198, 45, 47, 0, 3, 1, tape],
    [201, 44, 46, 0, 3],
    [216, 47, 49, 0, 3, 1.07],
    [225, 41, 43, 0, 1, 0.78],
    [230, 38, 40, 0, 0, 0.65, cuff],
    [231, 39, 41, 0, 0, 0.92, band],
    [247, 39, 41, 0, 0, 0.92, band],
    [249, 37, 39, 0, 0, 0.78, cuff],
    [272, 36, 38, 0, 0, 0.94, cuff],
    [277, 35, 37, 0, 0, 0.69, cuff],
    [278, 24, 28, 0, 0, 0.32, cuff],
  ]
}
const soft = (x: number) => Math.exp(-x * x)
export function fabricLimb(
  b: Batch,
  piece: Piece,
  color: number,
  side: number,
  seed: number,
  worker: boolean,
) {
  const rows =
    piece === 'forearm'
      ? forearm(color, side, worker)
      : piece === 'upperArm'
        ? upperArm
        : piece === 'thigh'
          ? thigh
          : shin
  const leg = piece === 'thigh' || piece === 'shin'
  const upper = piece === 'upperArm' || piece === 'thigh'
  const palette = rows.map((r) => new T.Color(r[6] ?? color))
  const phase = 0.61 * seed + side * 1.43
  const cut = leg ? 0.031 * Math.sin(seed * 1.85) : 0.046 * Math.sin(seed * 2.3)
  patch(
    b,
    leg ? 13 : 14,
    rows.length - 1,
    true,
    (u, v, tint) => {
      const j = Math.round(v * (rows.length - 1))
      const [y, w, d, z = 0, fold = 0, shade = 1] = rows[j]
      const theta = Math.PI * 2 * u
      const lateral = Math.sin(theta),
        front = Math.cos(theta),
        outer = side * lateral
      const inside = leg ? -front : front
      const bunch = upper
        ? soft((y - (leg ? 338 : 232)) / 74)
        : soft((y - 57) / 58) + soft((y - (leg ? 330 : 189)) / 41)
      // Opposed diagonal folds converge at the flexor side. Outside the
      // bend the fabric stays under tension along the lengthwise seam.
      const skew = Math.sin(2 * theta + phase) * 0.51 + 0.83 * outer + 0.57 * front
      const h = y + fold * (1.94 * skew + 0.78 * Math.sin(theta + y * 0.018 + phase))
      const turn = y * (leg ? 0.114 : 0.139) + phase + outer * 2.76 + Math.cos(theta * 2 - y * 0.022)
      const ridge = Math.sin(turn) + 0.46 * Math.sin(1.67 * turn - 1.6)
      const fluting = Math.cos(4 * theta - y * 0.009 + 0.4 * phase)
      const angle = upper ? 18 * outer - 10 * inside : 23 * inside + 12 * lateral
      const line = upper ? (leg ? 332 : 219) : leg ? 47 : 75
      const tension =
        soft((y - line - angle) / (leg ? 21 : 12)) -
        0.78 * soft((y - line + 17 - angle) / (leg ? 16 : 10))
      const tension2 = soft((y - line - 37 + angle) / 17) - 0.72 * soft((y - line - 50 + angle) / 13)
      const pleat = (tension + 0.74 * tension2) * (0.83 + 0.6 * inside) * Math.min(1, fold * 0.38)
      const tuck =
        fold * (0.39 * fluting + (0.18 + 0.42 * bunch) * (0.78 + 0.51 * inside) * ridge + 0.99 * pleat)
      const seam = soft((outer - 0.99) / 0.055)
      const welt = piece === 'forearm' && y > 228
      const pressure = (leg ? 0.084 : 0.11) * bunch * (1 + inside) * Math.min(1, fold * 0.4)
      const occlusion = leg ? 0.11 * Math.max(-outer, 0) : 0.23 * Math.max(-outer, 0)
      const contour = (welt ? 1 : 1 + cut) + 0.004 * seam
      const shadow = piece === 'thigh' ? 0.31 * soft(y / 59) : 0
      const armhole = piece === 'upperArm' ? 0.13 * soft((y - 36 + 36 * outer) / 18) : 0
      const elbow = piece === 'forearm' ? 0.13 * soft(y / 40) : 0
      tint
        .copy(palette[j])
        .multiplyScalar(
          shade *
            Math.max(
              0.37,
              1 -
                shadow -
                armhole -
                elbow -
                occlusion +
                pressure * ridge +
                fold * 0.024 * fluting -
                0.14 * seam -
                0.047 * bunch +
                0.28 * pleat,
            ),
        )
      return mm(lateral * (w * contour + tuck), h, z + front * (d * contour + tuck))
    },
    0xffffff,
    (u, v, p) =>
      piece === 'forearm' && p[1] > 0.23 && p[1] < 0.278
        ? [(478 + u * 102) / 1024, (117 + 1800 * (p[1] - 0.23)) / 512]
        : cloth(u, v, p),
  )
  if (piece === 'forearm' && side < 0 && !worker) watch(b)
}

function watch(b: Batch) {
  // Mount the bezel clear of the cuff on the wrist's outward face.
  const bands = [
    [0, 18, 0x544f49],
    [5, 18.7, 0xa18d70],
    [7, 16, 0xd5c3a5],
    [7, 14.6, 0x262b32],
    [6.6, 0.01, 0x41454a],
  ]
  patch(b, 14, bands.length - 1, true, (u, v, tint) => {
    const [x, r, c] = bands[Math.round(v * (bands.length - 1))]
    tint.setHex(c)
    return mm(-37.7 - x, 239 + r * Math.sin(u * 2 * Math.PI), r * Math.cos(u * 2 * Math.PI))
  })
  b.box(0xe6d8b4, mm(-45, 242, 2), mm(1.1, 8, 1.6), [0.42, 0, 0])
  b.box(0xe6d8b4, mm(-45, 236, -4), mm(1.1, 11, 1.3), [0.96, 0, 0])
}

// Short sleeves used on the breakfast stall rig end above the bare elbow.
export function sleeve(b: Batch, color: number, length: number, r: number, r2: number, side: number) {
  const rows: Section[] = upperArm
    .filter(([y]) => y < 286)
    .map(([y, w, d, z = 0, fold = 0]) => [
      (length * y) / 295,
      ((w * r) / 0.057) * 0.001,
      ((d * r) / 0.057) * 0.001,
      z * 0.001,
      fold * 0.001,
    ])
  rows.push([length, r2, r2])
  drape(b, color, rows, 16, side * 0.61)
}

// Pivot at the axis of an object in the fist. Local +Y goes to the wrist,
// -Z is the index-finger side. Each finger bends at its own two knuckles.
export function handModel(b: Batch, skin: number, side: number, grip: boolean, radius = 14) {
  const i = side
  const skinColor = new T.Color(skin)
  const knuckle = skinColor.clone().lerp(new T.Color(0xab604d), 0.25).getHex()
  const nail = skinColor.clone().lerp(new T.Color(0xf6d4bf), 0.23).getHex()
  const p = (x: number, y: number, z: number): V => mm(i * x, y, z)
  const sections = grip
    ? [
        [-15, radius + 6, 4, 31],
        [-9, radius + 9, 10, 37],
        [0, radius + 11.8, 12, 39],
        [14, radius + 9, 14, 39],
        [29, 17, 18, 37],
        [42, 8, 19, 31],
        [58, 2, 21, 29],
        [74, 0, 22, 27],
      ]
    : [
        [-20, 7, 8, 32],
        [-12, 10, 14, 38],
        [-2, 10, 15, 40],
        [14, 7, 17, 41],
        [29, 4, 19, 36],
        [44, 2, 19, 32],
        [58, 1, 21, 29],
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
      const back = Math.sin(a),
        cross = Math.cos(a)
      const tendons = Math.cos(12 * cross + 1.66 * v) * soft((v - 0.42) / 0.28) * Math.max(0, back)
      const pad = soft((cross - 0.68) / 0.24) * soft((v - 0.44) / 0.29)
      tint.multiplyScalar(0.89 + 0.11 * v - 0.042 * Math.cos(a * 4) + 0.093 * tendons - 0.14 * pad)
      return p(x + w * back + 1.08 * tendons - 3.77 * pad, y, -d * cross)
    },
    skin,
  )
  for (let k = 0; k < 4; k++) {
    const z = (k - 1.46) * 18.1
    const scale = [0.96, 1, 0.958, 0.77][k]
    const finger = [9.25, 9.58, 9.12, 8.24][k]
    const at = (x: number, y: number, dz = 0) => p(x, -7 + y * scale, z + dz * (k - 1))
    // Make the pads tangent to the actual grip cylinder. The last digit
    // wraps a shorter arc and the fingertips naturally stagger.
    const arc = (degrees: number, thickness: number) => {
      const angle = ((degrees + (1 - scale) * Math.min(96, Math.max(-degrees, 0))) * Math.PI) / 180
      const dist = radius + finger * thickness
      return p(dist * Math.cos(angle), dist * Math.sin(angle), z - 0.76 * Math.cos(angle + k * 0.47))
    }
    const joints = grip
      ? [
          arc(21, 1.03),
          arc(2, 1.09),
          arc(-25, 0.993),
          arc(-49, 0.98),
          arc(-78, 0.92),
          arc(-106, 0.88),
          arc(-129, 0.8),
          arc(-146, 0.73),
          arc(-158, 0.61),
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
      [1.03, 1.07, 0.916, 1, 0.874, 0.9, 0.727, 0.633, 0.043].map((r) => r * finger),
      7,
    )
    const pad = grip ? arc(-137, 1.305) : at(-6.5, -67.5, 2.3)
    b.oval(nail, pad, mm(0.966, 5.18, 4.2), [0, 0, i * (grip ? 0.75 + (1 - scale) * 1.67 : -0.94)], 5)
  }
  const thumb = grip
    ? [
        p(13, radius + 17, -16),
        p(-4, radius + 15, -26),
        p(-radius, radius + 6, -32),
        p(-radius - 12, 11, -24),
        p(-radius - 12, 2, -12),
        p(-radius - 10, -3, -7),
        p(-radius - 9, -6, -4),
      ]
    : [
        p(2, 36, -17),
        p(-10, 21, -32),
        p(-20, 6, -43),
        p(-23, -11, -47),
        p(-21, -23, -47),
        p(-20, -27, -45),
        p(-19, -29, -43),
      ]
  sweep(b, skin, thumb, [13, 16, 14, 11.5, 9.6, 6.8, 0.68], 8)
  b.oval(nail, grip ? p(-radius - 20, 1, -12) : p(-29, -19, -47), mm(2.1, 6.4, 5.6), undefined, 6)
}
