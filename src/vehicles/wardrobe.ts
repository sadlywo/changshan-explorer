import { Batch, type V } from './geometry'
import { loft } from './portrait'
import { drape, neck, type Section } from './tailoring'
import { sweep, patch, mm } from './sculpt'
import { Color } from 'three'
const cream = 0xe9e4d5,
  ink = 0x263244,
  zipper = 0x373438
// The collar rolls around the neck and falls away from the top of the zip.
// Each row contains inner and outer edge in millimetres plus the depth of
// the fold. Shared shoulder-space coordinates keep both sides on the chest.
function openCollar(b: Batch, coat: number) {
  const outer = new Color(coat)
  const lining = new Color(coat).lerp(new Color(0xbac3cb), 0.21)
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
      return mm(
        i * (x + (a - x) * u + curve * spread * roll),
        y + (h - y) * u + (j > 6 ? 3 : 1.6) * curve + wave,
        z + (d - z) * u - curve * roll * Math.cos(Math.PI * spread) - Math.min(1, j * 0.33) * wave,
      )
    }
    patch(b, 8, rows.length - 1, false, (u, t, tint) => {
      const j = Math.round(t * (rows.length - 1))
      const roll = Math.sin(Math.PI * u)
      tint
        .copy(lining)
        .lerp(outer, 0.84 - roll * 0.33)
        .multiplyScalar(0.62 + 0.53 * roll + 0.15 * Math.sin(6.6 * u + j * 0.7 + i))
      if (u === 1) tint.multiplyScalar(0.67)
      return edge(u, j)
    })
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
    [142, 128, -42, 10, 0.18],
    [144, 195, -62, 14, 0.35],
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
  patch(b, 8, rows.length - 1, false, (u, v, tint) => {
    const j = Math.round(v * (rows.length - 1))
    tint
      .copy(tape)
      .multiplyScalar(
        [0.47, 0.91, 1, 0.83, 0.82, 0.86, 1, 0.9, 0.47][Math.round(u * 8)] *
          (0.86 + 0.12 * Math.sin(j * 0.63)),
      )
    return ribbon(2 * u - 1, j)
  })
  for (const k of [-1, 1]) {
    const seam = rows.map((_, j) => ribbon(k * 0.89, j))
    sweep(
      b,
      0x8b7862,
      seam,
      seam.map(() => 0.48),
      4,
    )
  }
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
  const placket = uniform ? ink : zipper
  const open = collar && !uniform && !sweater
  loft(b, trouser, [
    [-0.084, 0.119, 0.081],
    [0, 0.177, 0.121],
    [0.085, 0.169, 0.115],
  ])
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
  drape(
    b,
    coat,
    [
      [0.016, 0.171, 0.118],
      [0.027, 0.185, 0.122],
      [0.049, 0.186, 0.123, 0, 0.002],
      [0.055, 0.185, 0.123, 0, 0.001],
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
    32,
    seed,
    open,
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
  if (!sweater) {
    const seam: V[] = [
      [0, 0.028, -0.126],
      [0, 0.07, -0.126],
      [0, 0.115, -0.128],
      [0, 0.167, -0.122],
      [0, 0.232, -0.116],
      [0, 0.294, -0.128],
      [0, 0.35, -0.133],
      [0, 0.409, -0.134],
      [0, 0.451, -0.132],
      [0, 0.486, -0.121],
      [0, 0.518, -0.108],
      [0, 0.538, -0.099],
      [0, 0.571, -0.084],
    ]
    if (open) seam.splice(8, 5, [0, 0.442, -0.134])
    sweep(
      b,
      placket,
      seam,
      seam.map(() => 5.6),
      6,
      0.64,
    )
    for (const i of [-1, 1]) {
      const cord = seam.map(([x, y, z]) => [x + i * 0.0028, y, z - 0.003] as V)
      sweep(
        b,
        0x7c7265,
        cord,
        cord.map(() => 0.8),
        4,
      )
    }
    b.box(0xc2ac85, [0, 0.431, -0.138], [0.011, 0.012, 0.005])
    b.box(0xab9577, [0, 0.418, -0.142], [0.007, 0.022, 0.003], [0.117, 0, -0.11])
    b.box(0x4a4641, [0.0008, 0.414, -0.144], [0.003, 0.007, 0.001])
  }
  if (!uniform && !sweater) {
    for (const i of [-1, 1])
      b.rod(placket, [i * 0.13, 0.236, -0.08], [i * 0.077, 0.144, -0.111], 0.0055)
    // Woven pomelo emblem. All embroidery follows the slope of the chest.
    const badge = (x: number, y: number, depth: number) => mm(-67 + x, 419 + y, -125 - 0.27 * x - depth)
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
  if (role === 'courier' || role === 'commuter' || (riding && role === 'driver')) {
    const express = role === 'courier',
      c = express ? coat : 0x5d4d45
    for (const i of [-1, 1]) {
      webbing(b, i)
      b.box(0x8e826d, [i * 0.121, 0.383, -0.107], [0.042, 0.027, 0.012], [0, -i * 0.48, 0], 0.12)
      b.box(0x48403a, [i * 0.118, 0.384, -0.113], [0.03, 0.011, 0.008], [0, -i * 0.48, 0])
    }
    b.box(0x353032, [0, 0.312, 0.193], [0.31, 0.385, 0.169], undefined, 0.19)
    b.box(c, [0, 0.318, 0.207], [0.299, 0.359, 0.17], undefined, 0.17)
    b.box(0x423632, [0, 0.242, 0.293], [0.26, 0.151, 0.056], undefined, 0.16)
    b.box(express ? cream : 0x886348, [0, 0.276, 0.325], [0.235, 0.018, 0.009])
    b.box(0xc7ad7e, [-0.086, 0.261, 0.332], [0.009, 0.036, 0.006])
    b.box(0xe2d4bd, [0, 0.396, 0.294], [0.071, 0.043, 0.009], undefined, 0.13)
    b.box(0x496666, [0, 0.395, 0.3], [0.046, 0.016, 0.007])
    b.chain(
      0x42332a,
      [
        [-0.047, 0.471, 0.169],
        [-0.038, 0.526, 0.167],
        [0.04, 0.526, 0.167],
        [0.049, 0.471, 0.169],
      ],
      0.01,
    )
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
export function footwear(b: Batch, c: number, i: number) {
  b.box(c, [0, -0.023, -0.043], [0.105, 0.078, 0.234], undefined, 0.28)
  b.oval(c, [0, -0.025, -0.108], [0.052, 0.042, 0.066], undefined, 10)
  b.box(cream, [0, -0.067, -0.048], [0.112, 0.021, 0.25], undefined, 0.2)
  b.box(0x383635, [0, -0.077, -0.048], [0.105, 0.005, 0.238], undefined, 0.14)
  b.oval(c, [0, 0.006, -0.032], [0.051, 0.04, 0.066])
  for (let j = 0; j < 4; j++)
    b.rod(
      cream,
      [-0.03, 0.031 - j * 0.005, -0.033 - j * 0.013],
      [0.03, 0.032 - j * 0.005, -0.028 - j * 0.013],
      0.0025,
      0.0025,
      5,
    )
  b.rod(cream, [i * 0.052, -0.005, -0.012], [i * 0.052, -0.041, -0.064], 0.006)
}
