import { Batch } from './geometry'
import { loft } from './portrait'
import { neck, type Section } from './tailoring'
import { coatBody, zip, pockets } from './coat'
import { sweep, patch, mm } from './sculpt'
import { Color } from 'three'
import { cloth } from './fabric'
const cream = 0xe9e4d5,
  ink = 0x263244
// The collar rolls around the neck and falls away from the top of the zip.
// Each row contains inner and outer edge in millimetres plus the depth of
// the fold. Shared shoulder-space coordinates keep both sides on the chest.
function openCollar(b: Batch, coat: number) {
  const outer = new Color(coat)
  const lining = new Color(coat).lerp(new Color(0xbac3cb), 0.103)
  const rows = [
    [0, 441, -133, 6, 444, -133, 1],
    [5, 450, -134, 17, 455, -133, 3],
    [14, 470, -131, 34, 467, -130, 5],
    [24, 493, -123, 57, 477, -121, 9],
    [35, 513, -113, 73, 485, -111, 11],
    [44, 530, -99, 84, 497, -103, 14],
    [48, 543, -84, 89, 511, -96, 16],
    [47, 555, -70, 87, 529, -86, 18],
    [44, 566, -59, 85, 541, -76, 14],
    [49, 575, -49, 83, 553, -61, 9],
    [58, 583, -33, 82, 563, -42, 8],
    [63, 585, -13, 91, 548, -18, 7],
    [62, 585, 15, 89, 544, 14, 6],
    [53, 584, 40, 76, 542, 43, 5],
    [32, 584, 58, 50, 541, 69, 5],
    [0, 584, 64, 0, 539, 79, 4],
  ]
  // A rib knit underlayer follows the chest, then turns into a crew neck.
  const insert = [
    [438, 1, -134, 0],
    [458, 15, -132, 0],
    [480, 24, -128, 0],
    [500, 33, -119, 1],
    [521, 46, -108, 4],
    [536, 48, -98, 6],
    [542, 48, -93, 9],
    [544, 47, -92, 9],
    [548, 46, -89, 10],
    [552, 45, -85, 10],
    [557, 46, -69, 9],
    [561, 51, -48, 7],
  ]
  patch(
    b,
    14,
    insert.length - 1,
    false,
    (u, v, tint) => {
      const j = Math.round(v * (insert.length - 1))
      const [h, w, z, curve] = insert[j]
      const t = 2 * u - 1
      const crease = Math.cos(8 * t + j * 0.52)
      tint.multiplyScalar(
        (1 - 0.37 * t * t - 0.19 * (1 - v) + 0.067 * crease) *
          [1, 1, 1, 1, 0.89, 0.86, 0.62, 0.97, 1, 0.94, 0.77, 0.59][j],
      )
      return mm(w * t, h + curve * t * t, z + w * 0.45 * t * t + 0.61 * crease)
    },
    0xe3d8c3,
    (_u, v, p) => [(534 + p[0] * 1060) / 1024, (116 + v * 101) / 512],
  )
  for (const i of [-1, 1]) {
    function edge(u: number, j: number) {
      const [x, y, z, a, h, d, roll] = rows[j]
      const curve = Math.sin(u * Math.PI)
      const wave = Math.sin(5.6 * u + j * 0.42 + 0.59 * i)
      const spread = Math.max(0, (j - 6) / 9)
      if (j === rows.length - 1) return mm(0, y + (h - y) * u, z + (d - z) * u + roll * curve)
      return mm(
        i * (x + (a - x) * u + curve * spread * roll),
        y + (h - y) * u + (j > 6 ? 3 : 1.6) * curve + wave,
        z + (d - z) * u - curve * roll * Math.cos(Math.PI * spread) - Math.min(1, j * 0.33) * wave,
      )
    }
    patch(
      b,
      8,
      rows.length - 1,
      false,
      (u, t, tint) => {
        const j = Math.round(t * (rows.length - 1))
        const roll = Math.sin(Math.PI * u)
        tint
          .copy(lining)
          .lerp(outer, 0.84 - roll * 0.33)
          .multiplyScalar(0.62 + 0.53 * roll + 0.15 * Math.sin(6.6 * u + j * 0.7 + i))
        if (u === 1) tint.multiplyScalar(0.67)
        return edge(u, j)
      },
      0xffffff,
      cloth,
    )
    const rim = Array.from({ length: rows.length }, (_, j) => edge(0, j))
    sweep(
      b,
      0x514841,
      rim,
      rim.map((_, j) => (j < 8 ? 1.26 : 0.61)),
      4,
    )
  }
}

function webbing(b: Batch, i: number) {
  // A flattened strap turns from vertical to horizontal over the shoulder.
  // Last number is the across-chest slope, matching the curve of the coat.
  const rows = [
    [155, 202, -63, 11, 0.48],
    [145, 237, -77, 12, 0.56],
    [123, 331, -99, 18, 0.47],
    [121, 382, -106, 18, 0.54],
    [122, 427, -104, 18, 0.57],
    [123, 465, -97, 18, 0.57],
    [125, 496, -82, 18, 0.52],
    [125, 512, -68, 18, 0.46],
    [124, 526, -51, 18, 0.38],
    [121, 533, -34, 18, 0.33],
    [119, 537, -13, 18, 0.32],
    [118, 538, 6, 18, 0.32],
    [118, 535, 26, 18, 0.33],
    [117, 526, 51, 17, 0.29],
    [115, 493, 107, 17, 0.19],
    [114, 444, 146, 16, 0.1],
  ]
  const ribbon = (t: number, j: number) => {
    const [x, y, z, w, slope] = rows[j]
    const s = Math.sin(Math.PI * Math.max(0, Math.min(1, (j - 5) / 11)))
    const across = t * w
    const d = across * slope + 1.24 * t * t + Math.max(0, Math.abs(t) - 0.73) * 10
    return mm(
      i * (x + across),
      y - d * s,
      z + d * Math.cos(Math.PI * Math.max(0, Math.min(1, (j - 5) / 11))),
    )
  }
  const tape = new Color(0x584940)
  patch(
    b,
    6,
    rows.length - 1,
    false,
    (u, v, tint) => {
      const j = Math.round(v * (rows.length - 1))
      tint
        .copy(tape)
        .multiplyScalar(
          [0.36, 1.34, 0.79, 0.85, 0.76, 1.36, 0.37][Math.round(u * 6)] *
            (0.86 + 0.12 * Math.sin(j * 0.63)),
        )
      return ribbon(2 * u - 1, j)
    },
    0xffffff,
    cloth,
  )
  // Route the narrow end around the ribs to the base of the bag.
  const lower = [
    [155, 202, -63],
    [169, 186, -43],
    [179, 173, -10],
    [181, 168, 22],
    [175, 163, 56],
    [161, 157, 95],
    [137, 154, 141],
  ]
  patch(
    b,
    3,
    lower.length - 1,
    false,
    (u, v, tint) => {
      const t = 2 * u - 1
      if (v === 0) return ribbon(t, 0)
      const [x, y, z] = lower[Math.round(v * (lower.length - 1))]
      tint.multiplyScalar(0.63 + 0.54 * Math.sin(u * Math.PI))
      return mm(i * (x + t * 9 * (1 - v) ** 2), y - 12 * t * v, z + (1 - v) * 4 * t)
    },
    0x584940,
    cloth,
  )
  // Brass ladder lock with visible webbing threaded through it.
  for (const k of [-1, 1]) {
    b.box(0x8e826d, mm(i * (119 + 18 * k), 383, -111 + 8.9 * k), mm(4.2, 28, 6), [0, -i * 0.48, 0])
    b.box(0xa7987b, mm(i * 119, 383 + k * 12, -111), mm(42, 4.4, 6), [0, -i * 0.48, 0])
  }
  b.box(0x705849, mm(i * 119, 383, -112), mm(33, 9, 7), [0, -i * 0.48, 0])
}

function daypack(b: Batch, canvas: number, express: boolean) {
  const near = new Color(canvas),
    base = new Color(0x3d302a)
  const body = [
    [103, 5, 5, 196],
    [109, 113, 61, 198],
    [123, 140, 84, 199],
    [145, 153, 94, 200],
    [169, 156, 96, 203],
    [266, 158, 94, 206],
    [361, 154, 91, 204],
    [414, 147, 87, 199],
    [467, 133, 78, 194],
    [495, 109, 61, 187],
    [511, 73, 42, 181],
    [516, 5, 6, 182],
  ]
  const round = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), 0.68)
  patch(
    b,
    20,
    body.length - 1,
    true,
    (u, v, tint) => {
      const j = Math.round(v * (body.length - 1))
      const [h, w, d, z] = body[j]
      const x = round(Math.sin(2 * Math.PI * u)),
        f = round(Math.cos(2 * Math.PI * u))
      const panel = Math.abs(f) < 0.52
      const wrinkle = Math.cos(x * 17 - v * 4) * Math.sin(8 * v) * Math.sin(Math.PI * v)
      tint.copy(near).lerp(base, j < 4 ? 0.82 : panel ? 0.41 : 0)
      tint.multiplyScalar((j === 3 ? 0.62 : 1) + 0.13 * wrinkle - 0.13 * Math.abs(x))
      return mm(w * x + wrinkle * 1.38, h + 3.2 * x * f, z + (d + wrinkle * 2.73) * f)
    },
    0xffffff,
    cloth,
  )
  // Recessed top zip follows the shoulder of the main compartment.
  const zip = [
    [157, 279, 224],
    [153, 361, 223],
    [146, 414, 217],
    [132, 464, 209],
    [109, 495, 197],
    [73, 511, 187],
    [0, 517, 183],
  ]
  for (const i of [-1, 1]) {
    patch(
      b,
      4,
      zip.length - 1,
      false,
      (u, v, tint) => {
        const [x, y, z] = zip[Math.round(v * (zip.length - 1))]
        const lift = 1.9 + Math.sin(Math.PI * u) * 3.7
        tint.multiplyScalar([0.74, 0.23, 1, 0.22, 0.69][Math.round(u * 4)])
        return mm(
          i * (x + lift * Math.cos(v * 1.57)),
          y + lift * Math.sin(v * 1.57),
          z + 15 * (u - 0.5),
        )
      },
      0xb3996d,
    )
  }
  const pocket = [
    [149, 12, 7, 280],
    [153, 106, 26, 287],
    [167, 126, 35, 293],
    [231, 133, 38, 294],
    [265, 129, 37, 293],
    [269, 128, 37, 293],
    [275, 128, 35, 293],
    [282, 123, 35, 290],
    [304, 98, 18, 286],
    [306, 43, 9, 283],
  ]
  patch(
    b,
    14,
    pocket.length - 1,
    true,
    (u, v, tint) => {
      const j = Math.round(v * (pocket.length - 1))
      const [y, w, r, z] = pocket[j]
      const s = round(Math.sin(u * Math.PI * 2)),
        t = round(Math.cos(u * Math.PI * 2))
      tint.copy(near).lerp(base, 0.39 + 0.24 * Math.abs(s))
      if (j === 5 || j === 6) tint.setHex(j === 5 ? 0x271e19 : express ? cream : 0x946d46)
      tint.multiplyScalar(0.86 + 0.18 * Math.cos(s * 7 + 2 * v))
      return mm(s * w, y - 4 * s * s + 1.4 * s, z + r * t)
    },
    0xffffff,
    cloth,
  )
  b.box(0xb6a078, mm(-83, 266, 325), mm(11, 14, 7), [0, -0.21, 0.1])
  b.box(0x986440, mm(-87, 248, 331), mm(10, 33, 5), [0.12, -0.25, -0.24])
  // A sewn leather label and a folded carry handle.
  b.box(0xb58258, mm(0, 395, 295), mm(62, 39, 5), [0.1, 0, 0])
  b.box(0x865837, mm(0, 395, 298), mm(49, 27, 2), [0.1, 0, 0])
  b.box(0xdfc9a1, mm(0, 396, 299), mm(34, 7, 2), [0.1, 0, 0])
  sweep(
    b,
    0x42332a,
    [mm(-52, 486, 153), mm(-40, 526, 147), mm(0, 534, 147), mm(40, 526, 147), mm(52, 486, 153)],
    [9, 10, 11, 10, 9],
    4,
  )
}
export function jacket(
  b: Batch,
  seed: number,
  role: string,
  coat: number,
  trouser: number,
  skin: number,
  riding: boolean,
) {
  const uniform = role === 'cleaner' || role === 'courier'
  const collar = role === 'clerk' || role === 'commuter' || seed === 94 || seed % 5 === 0
  const sweater = role === 'elder' || (role === 'customer' && seed % 2 === 0)
  const pack = role === 'courier' || role === 'commuter' || (riding && role === 'driver')
  const open = collar && !uniform && !sweater
  // The waistband is tucked inside the hem. The crotch blends into both
  // upper legs even when the wearer is sitting astride the bicycle.
  const hip = [
    [-68, 46, 56],
    [-52, 112, 85],
    [-43, 137, 94],
    [-17, 156, 97],
    [21, 165, 100],
    [49, 159, 98],
  ]
  patch(
    b,
    16,
    hip.length - 1,
    true,
    (u, v, tint) => {
      const [h, w, r] = hip[Math.round(v * (hip.length - 1))]
      const a = 2 * Math.PI * u,
        x = Math.sin(a),
        z = Math.cos(a)
      tint.multiplyScalar(1.16 - 0.1 * Math.cos(2 * a) * (1 - v) - 0.22 * v)
      return mm(
        x * w,
        h + 14 * x * x * (1 - v),
        -z * (r + 14 * x * x - 2.37 * Math.cos(a * 6) * (1 - v)),
      )
    },
    trouser,
    cloth,
  )
  const stripe = uniform ? 0xf1efc0 : seed % 2 ? 0xaf9885 : 0xd9b989
  const inset = (y: number, w: number, d: number, z: number, fold: number): Section[] => {
    if (!uniform && !sweater) return []
    const row = (offset: number, c: number): Section => [y + offset, w, d, z, fold, c]
    // The reflective tape and knitted bands are sewn into the same surface,
    // so their edges follow every fold without intersecting the fabric.
    return uniform
      ? [row(0, coat), row(0.0006, stripe), row(0.034, stripe), row(0.0346, coat)]
      : [
          row(0, coat),
          row(0.0006, stripe),
          row(0.012, stripe),
          row(0.0126, coat),
          row(0.018, coat),
          row(0.0186, stripe),
          row(0.023, stripe),
          row(0.0236, coat),
        ]
  }
  const front = coatBody(
    b,
    coat,
    [
      [-0.009, 0.169, 0.117],
      [-0.002, 0.179, 0.122],
      [0.029, 0.18, 0.123, 0, 0.001],
      [0.039, 0.185, 0.123, 0, 0.002],
      [0.053, 0.188, 0.124, 0, 0.004],
      [0.069, 0.183, 0.12, 0, 0.005],
      [0.087, 0.177, 0.119, 0, 0.006],
      [0.107, 0.18, 0.122, 0, 0.004],
      [0.119, 0.183, 0.123, 0, 0.004],
      [0.151, 0.174, 0.117, 0, 0.005],
      ...inset(0.163, 0.17, 0.116, 0, 0.003),
      [0.208, 0.168, 0.114, 0, 0.003],
      [0.224, 0.166, 0.114, 0, 0.004],
      [0.24, 0.165, 0.111, 0, 0.005],
      [0.26, 0.168, 0.114, 0, 0.004],
      [0.278, 0.17, 0.117, 0, 0.003],
      [0.296, 0.172, 0.12, -0.001, 0.003],
      ...inset(0.323, 0.171, 0.126, -0.002, 0.0023),
      [0.364, 0.171, 0.126, -0.003, 0.0023],
      [0.38, 0.174, 0.127, 0, 0.0036],
      [0.397, 0.177, 0.128, 0, 0.0034],
      [0.416, 0.18, 0.128, 0, 0.0046],
      [0.435, 0.182, 0.127, 0, 0.0032],
      [0.45, 0.183, 0.125, 0, 0.0026],
      [0.462, 0.184, 0.122, 0, 0.003],
      [0.48, 0.181, 0.116, 0, 0.0025],
      [0.498, 0.173, 0.109, 0, 0.0026],
      [0.512, 0.155, 0.102, 0, 0.002],
      [0.526, 0.131, 0.097, 0, 0.0014],
      [0.541, 0.108, 0.087, 0, 0.0015],
      [0.552, 0.091, 0.079, 0, 0.0011],
      [0.565, 0.069, 0.067],
    ],
    seed,
    open,
    role,
    sweater,
    pack,
  )
  neck(b, skin)
  const trim = uniform ? ink : coat
  if (open) openCollar(b, coat)
  else
    loft(
      b,
      trim,
      [
        [0.523, 0.1, 0.095],
        [0.57, 0.083, 0.078],
        [0.582, 0.081, 0.078],
        [0.584, 0.056, 0.055],
      ],
      16,
    )
  if (!sweater) zip(b, front, coat, open, seed)
  if (!uniform && !sweater) {
    pockets(b, front, coat, seed)
    // Woven pomelo emblem. All embroidery follows the slope of the chest.
    const badge = (x: number, y: number, depth: number) => front(-67 + x, 419 + y, 2.6 + depth)
    patch(
      b,
      14,
      3,
      true,
      (u, v, tint) => {
        const a = u * 2 * Math.PI
        const radius = [0.03, 14.5, 16.2, 16.5][Math.round(v * 3)]
        tint.multiplyScalar([0.92, 0.96, 0.71, 0.54][Math.round(v * 3)])
        return badge(radius * Math.sin(a), radius * Math.cos(a), 2 - 2 * v * v)
      },
      0xf5e4bd,
    )
    b.oval(0xd28a36, badge(0, -2, 2.17), mm(8.8, 8.2, 1.54), [0, 0.27, 0], 8)
    b.oval(0x3f7153, badge(-3.2, 7.1, 2.49), mm(6.7, 2.86, 1.35), [0, 0.27, -0.44], 7)
    b.oval(0x557e56, badge(5, 8.2, 2.51), mm(4.57, 2.04, 1.33), [0, 0.27, 0.71], 6)
  }
  if (pack) {
    const express = role === 'courier',
      c = express ? coat : 0x5d4d45
    for (const i of [-1, 1]) webbing(b, i)
    daypack(b, c, express)
  }
  if (role === 'clerk') {
    const green = 0x23463f
    const hem = (u: number, t: number) => {
      const x = 2 * u - 1
      return mm(
        x * (165 - t * 39),
        -116 + t * 555,
        -158 + 33 * x * x + 5 * Math.sin(5 * x + 2 * t) - 4 * Math.sin(x * 9),
      )
    }
    patch(b, 22, 9, false, hem, green)
    sweep(
      b,
      0x163734,
      Array.from({ length: 15 }, (_, j) => hem(j / 14, 1)),
      Array(15).fill(3),
    )
    patch(
      b,
      12,
      4,
      false,
      (u, t) => mm(185 * (u - 0.5), 47 + t * 108, -168 + 23 * (u - 0.5) ** 2),
      0x315548,
    )
    for (const i of [-1, 1]) {
      sweep(
        b,
        green,
        [
          hem(i < 0 ? 0.113 : 0.887, 0.963),
          mm(i * 101, 489, -111),
          mm(i * 91, 548, -69),
          mm(i * 81, 568, -7),
        ],
        [13, 14, 13, 9],
        8,
        0.44,
      )
      b.oval(0xd0ae7a, mm(i * 96, 424, -148), mm(5, 5, 2), undefined, 7)
    }
  }
}
/** The outsole, welt, stitched toe box and instep share a single last.
 * A long medial edge and a tapered outer toe distinguish the two feet. */
export function footwear(b: Batch, color: number, side: number) {
  const sole = [
    [-11, -175],
    [13, -171],
    [36, -158],
    [49, -130],
    [53, -96],
    [51, -56],
    [47, -2],
    [45, 35],
    [34, 63],
    [11, 74],
    [-15, 73],
    [-36, 60],
    [-43, 38],
    [-42, -6],
    [-46, -53],
    [-54, -97],
    [-52, -143],
    [-39, -165],
  ]
  const upper = new Color(color),
    rubber = new Color(0x3a3936)
  const piping = upper.clone().lerp(new Color(0x53483c), 0.36)
  const midsole = new Color(0xe3decd)
  const heel = upper.clone().lerp(new Color(0x58483b), 0.68)
  const lining = upper.clone().multiplyScalar(0.32)
  // Height, width, toe length, heel length and base tint.
  const levels: [number, number, number, number, Color][] = [
    [-79.5, 0.05, 0.05, 0.05, rubber],
    [-79.5, 0.92, 0.97, 0.93, rubber],
    [-75.6, 1, 0.996, 1, rubber],
    [-73.7, 1.025, 1, 1, midsole],
    [-60, 1.025, 1, 1, midsole],
    [-56, 0.994, 0.991, 0.995, midsole],
    [-54, 0.968, 0.977, 0.978, lining],
    [-51, 0.963, 0.972, 0.97, upper],
    [-34, 0.946, 0.937, 0.969, piping],
    [-24, 0.912, 0.834, 0.963, upper],
    [-17, 0.891, 0.679, 0.96, upper],
    [9, 0.85, 0.506, 0.91, upper],
    [34, 0.799, 0.321, 0.834, lining],
    [29, 0.515, 0.219, 0.661, lining],
  ]
  patch(
    b,
    sole.length,
    levels.length - 1,
    true,
    (u, v, tint) => {
      const n = Math.round(u * sole.length),
        j = Math.round(v * (levels.length - 1))
      const [x, z] = sole[n],
        [y, w, front, back, base] = levels[j]
      const toe = Math.max(0, (-z - 119) / 56)
      const arch = Math.exp(-(((z + 13) / 36) ** 2)) * (x < 0 ? 1 : 0.34)
      const shank = Math.min(1, Math.max(0, (j - 7) * 0.25))
      const lift = j < 7 ? 10 * toe ** 2 + 3.5 * arch : 6 * toe ** 2 * (1 - shank)
      const heelRaise = 9 * shank * Math.max(0, (z + 40) / 114)
      tint.copy(base)
      if (j > 6 && j < 12) {
        if (z > 18) tint.lerp(heel, 0.84)
        if (n === 4 || n === 14) tint.multiplyScalar(0.68)
        if (j === 9 && z < -117) tint.multiplyScalar(1.08)
      }
      if (j < 4 || j === 6) tint.multiplyScalar(0.87)
      return mm(side * (x * w + 2 * shank), y + lift + heelRaise, z * (z < 0 ? front : back))
    },
    0xffffff,
    cloth,
  )
  // Two eye stays frame the tongue. A cross each side of the center line
  // sits on the slope of the instep, following the lace eyelets.
  const lace = (s: number, t: number, h: number) =>
    mm(s * (22 - 3 * t), -11 + 34 * t + h, -110 + 46 * t)
  for (const k of [-1, 1]) {
    const stay = (s: number, t: number, h: number) => lace(k * (0.9 + 0.65 * s), t, h + 2.8 - 6 * s)
    patch(
      b,
      3,
      4,
      false,
      (u, t, tint) => {
        tint.multiplyScalar(0.72 + 0.35 * Math.sin(Math.PI * u))
        return stay(u, t, 0)
      },
      piping.getHex(),
    )
    for (let j = 0; j < 3; j++) {
      const t = j * 0.296
      const a = lace(k, t, 2.7),
        c = lace(-k, t + 0.245, 2.4)
      const mid = lace(0, t + 0.12, k > 0 ? 7.4 : 5.1)
      sweep(b, cream, [a, mid, c], [2.02, 2.32, 2.01], 3)
    }
  }
  // The outer quarter wraps into a darker heel counter.
  const quarter = [
    [52, -44, -102],
    [50, -37, -75],
    [48, -28, -45],
    [45, -19, -16],
    [43, -13, 9],
    [42, -9, 28],
  ]
  patch(b, 4, quarter.length - 1, false, (u, v, tint) => {
    const [x, y, z] = quarter[Math.round(v * (quarter.length - 1))]
    tint.copy(u === 0 || u === 1 ? heel : piping).multiplyScalar(0.8 + 0.18 * u)
    return mm(side * (x - 3 * (u - 0.5)), y + 18 * (u - 0.5) * Math.sin(v * 2.4 + 0.24), z + 4 * u)
  })
}
