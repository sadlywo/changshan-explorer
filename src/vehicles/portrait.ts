import * as T from 'three'
import { Batch } from './geometry'
import { features } from './features'
import { strand } from './fabric'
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
  const { elder, long, width, profile, span } = features(b, seed, role, skin)
  const bun = role === 'steamer',
    baker = role === 'baker',
    cleaner = role === 'cleaner'
  const shell = helmet || role === 'courier'
  const cap = shell || cleaner || bun || baker
  const silver = role === 'resident' && seed === 22
  const hair = elder ? 0x8d8680 : silver ? 0x675754 : long ? 0x392b29 : seed % 2 ? 0x312d2b : 0x372b29
  const highlights = elder ? 0x9a938f : silver ? 0x887675 : 0x46332d
  const part = seed % 2 ? 1 : -1
  const parting = part * (long ? (seed % 2 ? 0.18 : 0.34) : 0.62)
  const cropped = !long && !elder && seed % 2 !== 0
  // Sweep hair up and back from a receding hairline, tapering the sideburns
  // just in front of the ears. The same surface guides the fine strands.
  const hairPoint = (angle: number, t: number, offset = 0) => {
    const f = Math.cos(angle)
    const sides = 1 - Math.abs(f)
    const base =
      f > 0
        ? (long ? 144 : elder ? 152 : cropped ? 139 : 132) +
          4.7 * Math.sin(angle * 5 + seed * 0.4) -
          38 * sides ** 3 +
          3 * Math.cos(angle * 2.4)
        : Math.max(17, 88 + 94 * f)
    const temple =
      53 * Math.exp(-(((f - 0.39) / 0.22) ** 2)) +
      (long && !cap ? 16 * Math.exp(-(((f - 0.214) / 0.132) ** 2)) : 0)
    const fringe = cap ? 0 : Math.max(f, 0) ** 2 * (elder ? 2 : long ? 9 : cropped ? 2 : 14)
    const fringeShape =
      long && !cap
        ? (seed % 2 ? 21 : 14) * Math.exp(-(((angle - 0.43 * part) / 0.61) ** 2)) +
          14 * Math.exp(-(((angle + 0.97 * part) / 0.36) ** 2)) +
          14 * Math.exp(-(((angle - 0.79 * part) / 0.27) ** 2))
        : 0
    const y0 =
      base -
      fringeShape -
      temple * (0.64 + sides * 0.48) -
      1.75 * Math.cos(angle * 16.8) -
      fringe * (0.88 + 0.31 * Math.cos(angle * 5.3))
    const y = y0 + (192 - y0) * t
    const { w, r, z, flat } = profile(y)
    const split = Math.tanh((angle + parting) * 4.8)
    const a =
      angle + (cropped ? 0.14 : split * (long ? 0.61 : 0.88)) * Math.sin(t * 1.98) * (1 + f) * 0.5
    const bulge = (cap ? 3 : cropped ? 4 : 10) * Math.sin(t * 2.86)
    const lift = (cap ? 4 : cropped ? 5 : long ? 6 : 12) * Math.sin(t * 1.94) * (0.73 + f * 0.27)
    const wave = Math.sin(18 * angle + 1.2 * Math.cos(7 * angle) + t * 3)
    const hollow =
      cap || !long ? 0 : 3.8 * Math.exp(-(((angle + parting) / 0.128) ** 2)) * Math.sin(Math.PI * t)
    const extra =
      0.66 + bulge - hollow + (0.47 + 1.52 * t) * wave + offset + Math.sin(t * 3.2) * f * 1.8
    const c = Math.cos(a)
    return mm(
      (w + extra) * Math.sin(a),
      y + lift + offset * t - hollow,
      z - (r + extra) * c * (1 + flat * (1 - Math.abs(c))),
    )
  }
  patch(
    b,
    78,
    14,
    false,
    (u, t, tint) => {
      const angle = (2 * u - 1) * Math.PI
      const highlight = 0.26 * Math.sin(16 * angle + 0.48 * Math.cos(3 * angle) + 1.5 * t)
      const splitShade = (cropped ? 0 : 0.63) * Math.exp(-(((angle + parting) / 0.077) ** 2))
      tint.multiplyScalar(
        1.04 +
          highlight -
          splitShade +
          0.27 * Math.sin(29 * angle + 4 * t) +
          0.14 * Math.cos(11 * angle + 2 * t),
      )
      return hairPoint(angle, t)
    },
    hair,
    strand,
  )
  b.oval(hair, mm(0, 183 + (cap || cropped ? 0 : long ? 3 : 9), 12), mm(32, 11.3, 47), undefined, 12)
  // Fine baby hairs cast a dappled edge. The longitudinal atlas carries
  // the density of the hair without drawing hundreds of individual rods.
  for (let k = 0; k < (cap ? 14 : 29); k++) {
    const a = ((k * 2.399 + Math.sin(3 * k) * 0.036) % (Math.PI * 2)) - Math.PI
    const points = [-0.007, 0.032, 0.17, 0.35, 0.51].map((t, j) =>
      hairPoint(a + 0.012 * Math.sin(t * 13 + k), t, j === 0 ? 0.49 : 0.72),
    )
    sweep(b, k % 4 ? hair : highlights, points, [0.03, 0.53, 0.63, 0.41, 0.04], 4)
  }
  if (!cap)
    for (let k = 0; k < 27; k++) {
      const a = -1.44 + k * 0.109 + 0.03 * Math.cos(k * 7)
      const dir = Math.tanh((a + parting) * 5.2)
      const points = [0.26, 0.146, 0.037, 0.006, -0.02 - 0.046 * Math.sin(k * 4) ** 2].map((t, j) => {
        const p = hairPoint(a + 0.03 * dir * (1 - t / 0.26), t, 0.74 + Math.cos(k + t * 2) * 0.38)
        const d = (1 - t / 0.26) ** 3
        p[2] -= 0.0026 * d * Math.cos(a)
        p[0] += 0.0034 * d * Math.sin(a)
        if (j === 4) p[0] += 0.002 * dir
        return p
      })
      sweep(b, k % 5 ? hair : highlights, points, [0.064, 0.76, 0.68, 0.43, 0.045], 4)
    }
  // Curved, tapered locks frame the temples. Each strip starts in the hair
  // surface and follows the forehead in profile until it becomes a wisp.
  if (!cap && !elder) {
    const count = long ? 24 : 17
    for (let k = 0; k < count; k++) {
      const angle = -1.12 + (2.24 * k) / (count - 1) + 0.032 * Math.cos(3 * k)
      const sweepSide = Math.tanh((angle + parting) * 7)
      const drop = (long ? 6 : cropped ? 3 : 6) * (0.14 + 0.83 * Math.sin(seed + k * 1.43) ** 4)
      const size = long ? 0.009 + 0.009 * Math.sin(k) ** 2 : 0.021
      patch(
        b,
        3,
        7,
        false,
        (u, v, tint) => {
          const spread = size * (2 * u - 1) * (1 - v ** 2.4)
          const lock = angle + spread
          const ridge = Math.sin(u * Math.PI)
          const h = 0.31 + ridge * 1.13 + 0.51 * Math.cos(seed + k) - 0.99 * Math.exp(-v * v * 36)
          tint.multiplyScalar(0.69 + ridge * 0.73 + 0.34 * Math.cos(seed + 7 * k))
          if (v < 0.58) return hairPoint(lock, (0.58 - v) * 0.57, h)
          const t = (v - 0.58) / 0.42
          const y = hairPoint(lock, 0)[1] * 1000 - t * drop
          const { w, r, z, flat } = profile(y)
          const a = lock - (cropped ? -0.021 : 0.076 * sweepSide) * Math.sin(t * 1.68)
          const sin = Math.sin(a),
            cos = Math.cos(a)
          const depth = h + 0.67 + 0.53 * Math.sin(t * 2.61)
          return mm((w + depth) * sin, y, z - (r + depth) * cos * (1 + flat * (1 - cos)))
        },
        k % 5 ? hair : highlights,
        (u, v) => strand(0.36 + 0.016 * u + 0.009 * k, 0.72 - 0.61 * v),
      )
    }
  }
  if (long) {
    if (!cap)
      for (const side of [-1, 1]) {
        // The temple locks arc from the part, past the spectacle arms and
        // taper just ahead of the ears, with a few detached flyaways.
        const origin = side > 0 ? 0.51 : -0.42
        for (let k = 0; k < 4; k++) {
          const guide = [
            hairPoint(origin, 0.6),
            hairPoint(origin + side * 0.14, 0.38, 1.3),
            hairPoint(origin + side * 0.23, 0.23, 2.6),
            hairPoint(origin + side * 0.31, 0.064, 3.1),
            mm(side * (59 + k * 2.34), 105 + k * 2, -62 + k * 3),
            mm(side * (66 + k * 1.76), 93 + k * 2, -51 + k * 2),
            mm(side * (69 + k * 2.1), 77 + k * 1.2, -44 + k * 3),
            mm(side * (69 + k * 2.23), 58 + k, -39 + k * 2),
            mm(side * (68 + k * 2.08), 37 + k * 3 + 5 * side, -37 + k * 3),
            mm(side * (65 + k * 1.56), 25 + k * 5 + 8 * side, -35 + k * 3),
          ]
          patch(
            b,
            4,
            guide.length - 1,
            false,
            (u, v, tint) => {
              const p = guide[Math.round(v * (guide.length - 1))]
              const phase = Math.sin(Math.PI * v)
              const d = (u - 0.5) * 0.0082 * phase * (1 - v * 0.83)
              tint.multiplyScalar(
                0.73 + 0.52 * Math.sin(u * Math.PI) + 0.37 * Math.sin(k * 1.3 + v * 5),
              )
              return [
                p[0] + side * d,
                p[1] + d * 0.33,
                p[2] + d * 0.81 - 0.002 * phase * Math.sin(u * Math.PI),
              ]
            },
            hair,
            (u, v) => strand(0.17 * k + 0.018 * u, 0.87 - 0.8 * v),
          )
        }
        for (let j = 0; j < 4; j++) {
          const a = side * (1.11 + 0.018 * j)
          const end = 28 + 6.75 * j + 6 * Math.cos(seed + j * 2)
          const strands = [hairPoint(a, 0.31, 0.48), hairPoint(a, 0.12, 0.93)]
          for (let i = 0; i <= 4; i++) {
            const t = i / 4
            const y = 101 * (1 - t) + end * t
            const { w, r, z } = profile(y)
            const angle = a + (0.16 * t + 0.04 * Math.sin(5 * t + seed)) * side
            strands.push(
              mm(
                side * (w + 2.76 + 4.6 * t) * Math.sin(Math.abs(angle)),
                y,
                z - r * (0.11 + Math.cos(angle)),
              ),
            )
          }
          sweep(b, j % 3 ? hair : highlights, strands, [0.12, 0.63, 0.99, 0.79, 0.53, 0.34, 0.06], 4)
        }
      }
    if (bun || seed % 2 === 0 || role === 'clerk') {
      const fall = cap ? 0 : 57
      b.oval(hair, mm(0, 122 - fall, 110), mm(53, 49, 54), undefined, 14)
      b.ring(0x814932, mm(0, 116 - fall, 109), 0.049, 0.004, [0, 0, 0], 16, 5)
      for (let j = -4; j <= 4; j++) {
        const x = j * 10,
          z = Math.sqrt(54 ** 2 - x * x)
        sweep(
          b,
          j % 3 ? hair : highlights,
          [
            mm(x, 159 - fall, 119),
            mm(x, 146 - fall, 108 + z * 0.85),
            mm(x, 125 - fall, 111 + z),
            mm(x, 101 - fall, 111 + z * 0.85),
            mm(x, 84 - fall, 111),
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
  if (!cap) return span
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
  return span
}
export function blink(t: number, seed: number) {
  const phase = (t + seed * 0.67) % (3.1 + (seed % 5) * 0.39)
  return (
    1 -
    0.946 * (T.MathUtils.smoothstep(phase, 0.018, 0.103) - T.MathUtils.smoothstep(phase, 0.118, 0.253))
  )
}
