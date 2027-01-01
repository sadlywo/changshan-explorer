import * as T from 'three'
import { Batch, type V } from './geometry'

type Ring = [number, number, number, number?, number?]
/** Horizontal sections, with the front at -Z. Values are height, half-width,
 * depth radius, centre offset and optional front flattening. */
export function loft(b: Batch, c: number, rows: Ring[], n = 16) {
  const xyz: number[] = [],
    faces: number[] = []
  for (const [j, [y, w, r, z = 0, flat = 0]] of rows.entries())
    for (let k = 0; k < n; k++) {
      const a = (k * Math.PI * 2) / n,
        t = Math.cos(a)
      xyz.push(w * Math.sin(a), y, z - r * t * (1 + flat * (1 - Math.abs(t))))
      if (j) {
        const i = (j - 1) * n + k,
          l = (j - 1) * n + ((k + 1) % n)
        faces.push(i, i + n, l, l, i + n, l + n)
      }
    }
  for (let k = 1; k < n - 1; k++)
    faces.push(
      0,
      k + 1,
      k,
      (rows.length - 1) * n,
      (rows.length - 1) * n + k,
      (rows.length - 1) * n + k + 1,
    )
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  shape.setIndex(faces)
  shape.computeVertexNormals()
  b.surface(shape, c)
}
export function portrait(b: Batch, seed: number, role: string, skin: number, helmet = false) {
  const elderly = role === 'elder',
    cleaner = role === 'cleaner',
    bun = role === 'steamer',
    baker = role === 'baker'
  const long =
    bun ||
    (!baker &&
      !helmet &&
      !cleaner &&
      (seed % 3 === 1 || role === 'clerk' || (role === 'customer' && seed % 2 === 1)))
  const hair = elderly ? 0x8d8882 : long ? 0x2d211f : seed % 2 ? 0x242120 : 0x261f1d
  const brows = elderly ? 0x514843 : 0x382521
  const rose = long ? 0xba665b : 0x985b4a,
    shade = 0x9b6049
  const wide = elderly ? 0.005 : long ? -0.004 : 0
  // Jaw, cheekbones, temples and forehead form a single curved face.
  loft(
    b,
    skin,
    [
      [-0.035, 0.023, 0.03, -0.049],
      [-0.029, 0.047, 0.059, -0.032],
      [-0.009, 0.065 + wide, 0.079, -0.018, 0.23],
      [0.026, 0.079 + wide, 0.09, -0.009, 0.32],
      [0.052, 0.086 + wide, 0.098, -0.004, 0.37],
      [0.079, 0.088 + wide, 0.098, 0, 0.38],
      [0.101, 0.089 + wide, 0.101, 0.001, 0.3],
      [0.142, 0.089, 0.101, 0.005, 0.2],
      [0.175, 0.08, 0.086, 0.008],
      [0.2, 0.061, 0.071, 0.01],
      [0.214, 0.023, 0.026, 0.012],
    ],
    24,
  )
  for (const i of [-1, 1]) {
    b.oval(skin, [i * (0.087 + wide), 0.058, 0.002], [0.014, 0.027, 0.018], [0.1, 0, i * -0.19], 8)
    b.oval(shade, [i * (0.093 + wide), 0.058, -0.011], [0.007, 0.014, 0.004], undefined, 6)
    if (long) b.oval(0xd2a464, [i * 0.088, 0.034, -0.005], [0.004, 0.006, 0.004], undefined, 6)
    b.chain(
      brows,
      [
        [i * 0.015, 0.094, -0.1],
        [i * 0.037, 0.099, -0.096],
        [i * 0.059, 0.095, -0.085],
      ],
      0.0033,
      6,
    )
    if (elderly) {
      for (const y of [0.045, 0.05])
        b.rod(0xab7961, [i * 0.033, y, -0.099], [i * 0.055, y + 0.005, -0.09], 0.00084, 0.00037, 4)
      b.rod(0xba846a, [i * 0.017, 0.028, -0.101], [i * 0.029, 0.001, -0.097], 0.001, 0.0003, 4)
    }
  }
  b.oval(skin, [0, 0.057, -0.1], [0.011, 0.03, 0.012], [-0.25, 0, 0], 10)
  b.oval(skin, [0, 0.038, -0.111], [0.013, 0.011, 0.014], undefined, 10)
  for (const i of [-1, 1]) {
    b.oval(skin, [i * 0.01, 0.034, -0.107], [0.008, 0.007, 0.009], undefined, 8)
    b.oval(shade, [i * 0.009, 0.031, -0.115], [0.0034, 0.0016, 0.002], undefined, 6)
    b.rod(rose, [0, 0.009, -0.102], [i * 0.02, 0.012, -0.097], 0.0035, 0.0014, 6)
    b.rod(0x653932, [0, 0.007, -0.105], [i * 0.021, 0.011, -0.097], 0.0012, 0.00088, 6)
  }
  b.oval(rose, [0, 0.004, -0.101], [0.016, 0.0032, 0.0034], undefined, 8)
  const glasses = elderly || seed === 94 || role === 'commuter' || seed === 20
  if (glasses) {
    const frame = elderly ? 0x766248 : 0x302e31
    b.rod(frame, [-0.012, 0.077, -0.114], [0.012, 0.077, -0.114], 0.0024)
    for (const i of [-1, 1]) {
      b.ring(frame, [i * 0.035, 0.072, -0.11], 0.025, 0.0027, [0, i * 0.2, 0], 20, 5)
      b.rod(frame, [i * 0.06, 0.078, -0.105], [i * 0.092, 0.081, 0], 0.0024)
    }
  }
  // Hair follows the skull. Tapered locks terminate at different heights.
  b.oval(hair, [0, 0.121, 0.049], [0.098 + wide, 0.102, 0.075], undefined, 16)
  b.oval(hair, [0, 0.169, 0.003], [0.102, 0.066, 0.118], [0.06, 0, -0.055], 18)
  for (const i of [-1, 1]) {
    b.oval(hair, [i * 0.084, 0.113, 0.003], [0.017, 0.065, 0.061], [-0.22, 0, -i * 0.14], 10)
    b.oval(hair, [i * 0.078, 0.102, -0.05], [0.013, 0.046, 0.022], [-0.32, 0, -i * 0.16], 8)
  }
  const cap = helmet || role === 'courier' || cleaner || bun || baker
  for (let k = -5; k <= 5; k++) {
    const x = k * 0.014
    const tint = k % 3 ? hair : elderly ? 0xb5afa8 : 0x382926
    const y = cap ? 0.143 : 0.157 + 0.022 * Math.abs(k * 0.18) + 0.007 * Math.sin(seed + k * 0.7)
    b.oval(
      tint,
      [x, y, (cap ? -0.084 : -0.096) + x * x * 5],
      [0.023, cap ? 0.024 : 0.039, 0.014],
      [-0.23, 0, cap ? -0.06 : long ? -0.54 : 0.48],
      12,
    )
  }
  if (long) {
    const knot = bun || seed % 2 === 0
    if (knot || role === 'clerk') {
      b.oval(hair, [0, 0.133, 0.125], [0.059, 0.059, 0.055], undefined, 12)
      b.ring(0x814932, [0, 0.126, 0.112], 0.056, 0.005, [0, 0, 0], 16, 5)
      if (!knot) b.oval(hair, [0, 0.029, 0.136], [0.043, 0.1, 0.037], [-0.22, 0, 0])
    } else
      for (const i of [-1, 1]) {
        b.oval(hair, [i * 0.079, 0.059, 0.043], [0.031, 0.119, 0.067], [0.03, 0, i * 0.03])
        b.oval(hair, [i * 0.053, 0.03, 0.088], [0.042, 0.082, 0.03], [-0.22, 0, 0])
      }
  }
  if (cap) {
    const color = bun
      ? 0xf5eed5
      : baker
        ? 0x303b47
        : cleaner
          ? 0xea641d
          : role === 'courier'
            ? 0xeeb430
            : 0xf6efdd
    b.oval(color, [0, 0.181, 0.002], [0.116, 0.083, 0.128], undefined, 18)
    b.oval(color, [0, 0.15, -0.092], [0.102, 0.009, 0.085], [-0.085, 0, 0], 16)
    if (helmet || role === 'courier') {
      for (const i of [-1, 1]) {
        b.oval(0x41444c, [i * 0.054, 0.243, 0.009], [0.013, 0.011, 0.044], [0, 0, -i * 0.34])
        b.chain(
          0x30323c,
          [
            [i * 0.108, 0.16, -0.022],
            [i * 0.086, 0.04, -0.031],
            [i * 0.049, -0.027, -0.044],
            [0, -0.036, -0.057],
          ],
          0.005,
        )
        b.rod(0x353943, [i * 0.11, 0.164, 0.054], [i * 0.086, 0.04, -0.031], 0.004)
      }
    } else {
      b.rod(color, [0, 0.146, 0], [0, 0.174, 0], 0.115, 0.115, 24)
      b.oval(0xbd3d28, [0, 0.179, -0.123], [0.012, 0.012, 0.003])
    }
  }
}
export function eyes(b: Batch, seed: number) {
  for (const i of [-1, 1]) {
    const x = 0.034 * i
    b.oval(0xe8dac4, [x, 0, -0.0975], [0.017, 0.0059, 0.004], [0, i * 0.26, 0], 10)
    b.oval(0x291f1e, [x, 0.0005, -0.101], [0.006, 0.0063, 0.003], undefined, 10)
    b.oval(0xf9eee0, [x - 0.0018, 0.0026, -0.103], [0.0015, 0.0016, 0.0014], undefined, 6)
    const line: V[] = [
      [i * 0.017, 0.0002, -0.1],
      [x, 0.0057, -0.1],
      [i * 0.05, 0.002, -0.093],
      [i * 0.053, 0.003, -0.091],
    ]
    b.chain(seed % 2 ? 0x402923 : 0x302422, line, 0.00154, 5)
  }
}
export function blink(t: number, seed: number) {
  const phase = (t + seed * 0.67) % (3.1 + (seed % 5) * 0.39)
  return 1 - 0.92 * Math.max(0, 1 - Math.abs(phase - 0.114) / 0.095)
}
