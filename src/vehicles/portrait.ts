import * as T from 'three'
import { Batch } from './geometry'
import { features } from './features'
import { mm, patch, sweep } from './sculpt'
export { eyes } from './features'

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
  const { elder, long, width, profile } = features(b, seed, role, skin)
  const bun = role === 'steamer',
    baker = role === 'baker',
    cleaner = role === 'cleaner'
  const shell = helmet || role === 'courier'
  const cap = shell || cleaner || bun || baker
  const hair = elder ? 0x736e69 : long ? 0x2d211f : seed % 2 ? 0x242120 : 0x261f1d
  const highlights = elder ? 0xb9b2ac : 0x382926
  const part = seed % 2 ? 1 : -1
  // Sweep hair up and back from a receding hairline, tapering the sideburns
  // just in front of the ears. The same surface guides the fine strands.
  const hairPoint = (angle: number, t: number, offset = 0) => {
    const f = Math.cos(angle)
    const sides = 1 - Math.abs(f)
    const base =
      f > 0
        ? (long ? 137 : elder ? 149 : 126) + 7 * Math.sin(angle * 5 + seed * 0.4) - 45 * sides ** 3
        : Math.max(17, 88 + 94 * f)
    const temple = 62 * Math.exp(-(((f - 0.39) / 0.16) ** 2))
    const y0 = base - temple * (0.68 + sides * 0.42)
    const y = y0 + (192 - y0) * t
    const { w, r, z, flat } = profile(y)
    const a = angle + part * (long ? 0.7 : 0.96) * t * (1 + f) * 0.5
    const bulge = (cap ? 3 : long ? 6 : 11) * Math.sin(t * 2.86)
    const lift = (cap ? 4 : long ? 9 : 15) * Math.sin(t * 1.94) * (0.73 + f * 0.27)
    const wave = Math.sin(18 * angle + 1.2 * Math.cos(7 * angle) + t * 3)
    const extra = 2.3 + bulge + 1.25 * wave + offset
    const c = Math.cos(a)
    return mm(
      (w + extra) * Math.sin(a),
      y + lift + offset * t,
      z - (r + extra) * c * (1 + flat * (1 - Math.abs(c))),
    )
  }
  patch(
    b,
    64,
    13,
    true,
    (u, t, tint) => {
      const angle = u * Math.PI * 2
      if (!(role === 'resident' && seed === 22))
        tint.multiplyScalar(
          0.94 +
            0.22 * Math.cos(21 * angle + 1.5 * Math.sin(4 * angle - t * 4)) +
            0.11 * Math.sin(5 * t + angle * 17),
        )
      return hairPoint(angle, t)
    },
    hair,
  )
  b.oval(hair, mm(0, 184 + (cap ? 0 : long ? 6 : 11), 12), mm(41, 13, 51), undefined, 14)
  for (let k = 0; k < (cap ? 16 : 46); k++) {
    const a = k * 2.399 + Math.sin(3 * k) * 0.041
    const points = [-0.03, 0.025, 0.16, 0.36, 0.66, 0.88].map((t, j) =>
      hairPoint(a, Math.max(-0.027, t), j === 0 ? 0.1 : 1.35),
    )
    sweep(b, k % 3 ? hair : highlights, points, [0.2, 1.12, 1.38, 1.14, 0.72, 0.12], 4)
  }
  if (long) {
    if (bun || seed % 2 === 0 || role === 'clerk') {
      b.oval(hair, mm(0, 122, 110), mm(53, 49, 54), undefined, 14)
      b.ring(0x814932, mm(0, 116, 109), 0.049, 0.004, [0, 0, 0], 16, 5)
      for (let j = -4; j <= 4; j++) {
        const x = j * 10,
          z = Math.sqrt(54 ** 2 - x * x)
        sweep(
          b,
          j % 3 ? hair : highlights,
          [
            mm(x, 159, 119),
            mm(x, 146, 108 + z * 0.85),
            mm(x, 125, 111 + z),
            mm(x, 101, 111 + z * 0.85),
            mm(x, 84, 111),
          ],
          [1, 2.6, 3, 2.4, 0.7],
        )
      }
    } else
      for (const i of [-1, 1]) {
        for (let j = 0; j <= 6; j++) {
          const a = j * 0.25,
            x = Math.cos(a) * i * 69,
            z = Math.sin(a) * 88
          sweep(
            b,
            j % 3 ? hair : highlights,
            [
              mm(x, 150, z),
              mm(x * 1.03, 119, z + 8),
              mm(x * 1.05, 66, z + 7),
              mm(x * 1.04, 16, z + 10),
              mm(x, 3 - j * 4, z + 12),
              mm(x * 0.94, -12 - j * 3, z + 10),
            ],
            [9, 16, 17, 15, 11, 0.5],
            7,
          )
        }
      }
  }
  if (!cap) return
  const color = bun
    ? 0xf5eed5
    : baker
      ? 0x303b47
      : cleaner
        ? 0xea641d
        : role === 'courier'
          ? 0xeeb430
          : 0xf6efdd
  const seam = new T.Color(color).multiplyScalar(0.67).getHex()
  const w = (shell ? 105 : 89) + width
  const r = shell ? 124 : 111
  const h = shell ? 102 : 88
  const crown = (a: number, t: number, add = 0) => {
    const rad = Math.cos(t * Math.PI * 0.49) + 0.043 * Math.sin(t * 4)
    return mm(
      Math.sin(a) * (w * rad + add),
      119 + h * Math.sin(t * Math.PI * 0.5) + 8 * Math.cos(a) * (1 - t),
      5 - Math.cos(a) * (r * rad + add),
    )
  }
  patch(b, 36, 10, true, (u, t) => crown(u * Math.PI * 2, t), color)
  b.oval(color, mm(0, 119 + h - 3, 5), mm(9, 5, 10), undefined, 8)
  for (let k = 0; k < 6; k++) {
    const a = ((k + 0.5) * Math.PI) / 3
    sweep(
      b,
      seam,
      Array.from({ length: 11 }, (_, j) => crown(a, j * 0.1, 1)),
      Array(11).fill(shell ? 1.74 : 0.85),
    )
  }
  const band = Array.from({ length: 37 }, (_, j) => crown((j * Math.PI) / 18, 0))
  sweep(b, shell ? 0x3c4247 : seam, band, Array(37).fill(shell ? 6.4 : 3.3))
  const edge = (u: number, t: number) => {
    const x = u * 2 - 1
    return mm(
      x * (w * 0.87 - 8 * t),
      129 - 15 * x * x - 9 * t,
      -41 - (1 - x * x) * 48 - t * (shell ? 47 : 75) * Math.sqrt(1 - x * x * 0.82),
    )
  }
  patch(b, 24, 4, false, edge, color)
  sweep(
    b,
    seam,
    Array.from({ length: 25 }, (_, j) => edge(j / 24, 1)),
    Array(25).fill(1.65),
  )
  if (shell) {
    for (const i of [-1, 1]) {
      b.oval(0x41444c, mm(i * 56, 205, 7), mm(9, 10, 39), [0, 0, -i * 0.61])
      b.chain(
        0x30323c,
        [mm(i * w, 119, -22), mm(i * 74, 43, -31), mm(i * 48, -21, -44), mm(0, -35, -57)],
        0.0045,
      )
      b.rod(0x353943, mm(i * w * 0.9, 119, 54), mm(i * 74, 43, -31), 0.0035)
    }
  } else {
    b.oval(0xbd3d28, mm(0, 151, -104), mm(10, 10, 3), undefined, 10)
    for (const i of [-1, 1]) b.rod(0xf0d297, mm(i * 6, 154, -107), mm(0, 147, -107), 0.0016)
  }
}
export function blink(t: number, seed: number) {
  const phase = (t + seed * 0.67) % (3.1 + (seed % 5) * 0.39)
  return 1 - 0.92 * Math.max(0, 1 - Math.abs(phase - 0.114) / 0.095)
}
