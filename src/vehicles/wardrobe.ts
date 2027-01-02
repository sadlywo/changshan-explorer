import { Batch, type V } from './geometry'
import { loft } from './portrait'
import { drape, neck, type Section } from './tailoring'
import { sweep, patch, mm } from './sculpt'
import { Color } from 'three'
const cream = 0xe9e4d5,
  ink = 0x263244,
  zipper = 0x373438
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
      ...inset(0.323, 0.181, 0.126, -0.002, 0.0023),
      [0.364, 0.186, 0.126, -0.003, 0.0022],
      [0.38, 0.19, 0.127, 0, 0.003],
      [0.397, 0.194, 0.128, 0, 0.003],
      [0.416, 0.196, 0.128, 0, 0.0035],
      [0.442, 0.201, 0.127, 0, 0.002],
      [0.457, 0.203, 0.124, 0, 0.0025],
      [0.469, 0.204, 0.121, 0, 0.0025],
      [0.49, 0.201, 0.112, 0, 0.002],
      [0.519, 0.177, 0.099],
      [0.534, 0.145, 0.094],
      [0.553, 0.092, 0.083],
      [0.564, 0.071, 0.072],
    ],
    32,
    seed,
  )
  neck(b, skin)
  const trim = uniform ? ink : coat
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
  if (collar && !uniform) {
    for (const i of [-1, 1]) {
      const lapel = new Color(coat).multiplyScalar(1.31).getHex()
      const edge = (u: number, t: number) => {
        const inner = 8 + 33 * t,
          outer = 74 + 19 * t
        const x = inner + (outer - inner) * u
        const y = 567 - 68 * t + u * (17 * t + 9)
        const z = -86 - 32 * t + u * (29 - 8 * t) - 3 * Math.sin(Math.PI * u)
        return mm(i * x, y, z)
      }
      patch(
        b,
        7,
        5,
        false,
        (u, t, tint) => {
          tint.multiplyScalar(0.93 + 0.17 * Math.sin(Math.PI * (u + t * 0.46)))
          return edge(u, t)
        },
        lapel,
      )
      sweep(
        b,
        placket,
        [edge(0, 0), edge(0, 0.5), edge(0, 1), edge(0.5, 1), edge(1, 1), edge(1, 0.5), edge(1, 0)],
        [0.7, 1.35, 1.6, 1.55, 1.5, 1.2, 0.46],
      )
      // Light topstitch at the collar stand.
      for (let k = 0; k < 6; k++) {
        const p = edge((k + 0.15) / 6, 0.916),
          q = edge((k + 0.68) / 6, 0.916)
        p[2] -= 0.00095
        q[2] -= 0.00095
        b.rod(0x9c9685, p, q, 0.0005, 0.0005, 4)
      }
    }
  }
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
    b.box(cream, [-0.083, 0.422, -0.119], [0.05, 0.024, 0.014], [0, -0.24, 0], 0.18)
    b.box(0x48737a, [-0.083, 0.424, -0.128], [0.033, 0.006, 0.003], [0, -0.24, 0])
  }
  if (role === 'courier' || role === 'commuter' || (riding && role === 'driver')) {
    const express = role === 'courier',
      c = express ? coat : 0x5d4d45
    for (const i of [-1, 1]) {
      const a: V[] = [
        [i * 0.149, 0.125, -0.034],
        [i * 0.151, 0.193, -0.059],
        [i * 0.129, 0.367, -0.106],
        [i * 0.131, 0.49, -0.1],
        [i * 0.12, 0.548, -0.052],
        [i * 0.121, 0.547, 0.035],
        [i * 0.114, 0.441, 0.148],
      ]
      sweep(b, 0x312b29, a, [8, 17, 20, 21, 24, 24, 18], 8, 0.68)
      for (const seam of [-1, 1])
        sweep(
          b,
          0x756154,
          a.map(([x, y, z]) => [x + seam * 0.017, y + 0.003, z - 0.01]),
          [0.2, 0.4, 0.95, 0.96, 0.82, 0.82, 0.4],
          4,
        )
      b.box(0x8e826d, [i * 0.128, 0.383, -0.126], [0.042, 0.028, 0.017], undefined, 0.12)
      b.box(0x48403a, [i * 0.128, 0.384, -0.133], [0.03, 0.011, 0.009])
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
