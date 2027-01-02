import * as T from 'three'
import { Batch } from './geometry'
import { features } from './features'
import { strand, roots } from './fabric'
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
  const { elder, long, width, profile, span, style } = features(b, seed, role, skin)
  const bun = role === 'steamer',
    baker = role === 'baker',
    cleaner = role === 'cleaner'
  const shell = helmet || role === 'courier'
  const cap = shell || cleaner || bun || baker
  const silver = role === 'resident' && seed === 22
  const hair = elder ? 0x8d8680 : silver ? 0x675754 : long ? 0x392b29 : seed % 2 ? 0x312d2b : 0x372b29
  const highlights = elder ? 0x9a938f : silver ? 0x887675 : 0x3d302c
  const { part, cropped, tied, parting, hairline } = style
  const soft = (x: number) => Math.exp(-x * x)
  const hairPoint = (angle: number, t: number, offset = 0) => {
    const f = Math.cos(angle)
    const forelock = soft((angle - 0.29 * part) / 0.56)
    const y0 = hairline(angle) - 5.7
    const y = y0 + (192 - y0) * t
    const { w, r, z, flat } = profile(y)
    const split = Math.tanh((angle + parting) * 4.8)
    const a =
      angle + (cropped ? 0.31 : split * (long ? 0.49 : 0.58)) * Math.sin(t * 2.28) * (1 + f) * 0.5
    const bulge =
      (cap ? 3 : cropped ? 5 : 10) * Math.sin(t * 2.86) +
      (cap ? 0 : 5.1) * forelock * Math.sin(t * Math.PI)
    const lift = (cap ? 4 : cropped ? 5 : long ? 6 : 12) * Math.sin(t * 1.94) * (0.73 + f * 0.27)
    const wave = Math.sin(18 * angle + 1.2 * Math.cos(7 * angle) + t * 3)
    const hollow =
      cap || !long ? 0 : 3.8 * Math.exp(-(((angle + parting) / 0.128) ** 2)) * Math.sin(Math.PI * t)
    const extra =
      1.64 + bulge - hollow + (0.24 + 1.39 * t) * wave + offset + Math.sin(t * 3.2) * f * 1.8
    const c = Math.cos(a)
    // Draw the final rows into one crown. This closes the scalp without
    // an extra sphere cutting into the texture at the top of the part.
    const crown = T.MathUtils.smoothstep(t, 0.886, 1)
    return mm(
      (w + extra) * Math.sin(a) * (1 - crown),
      T.MathUtils.lerp(
        y + lift + offset * t - hollow,
        194 + (cap ? 4 : cropped ? 5 : long ? 6 : 12),
        crown,
      ),
      T.MathUtils.lerp(z - (r + extra) * c * (1 + flat * (1 - Math.abs(c))), 11, crown),
    )
  }
  const edgeTint = new T.Color(skin)
  patch(
    b,
    80,
    16,
    false,
    (u, t, tint) => {
      const angle = (2 * u - 1) * Math.PI
      const highlight = 0.26 * Math.sin(16 * angle + 0.48 * Math.cos(3 * angle) + 1.5 * t)
      const splitShade = (cropped ? 0 : 0.63) * Math.exp(-(((angle + parting) / 0.077) ** 2))
      tint
        .setHex(hair)
        .multiplyScalar(
          1.04 +
            highlight -
            splitShade +
            0.27 * Math.sin(29 * angle + 4 * t) +
            0.14 * Math.cos(11 * angle + 2 * t),
        )
      tint.lerp(edgeTint, 0.12 * soft(t / 0.088) * (0.73 + 0.23 * Math.cos(47 * angle)))
      return hairPoint(angle, t)
    },
    0xffffff,
    roots,
  )
  // The part divides into broad, gently rolled sheets. Sink the edges under
  // the base without leaving a row of opaque triangular tips on the brow.
  const count = cap ? 6 : elder ? 14 : 17
  for (let k = 0; k < count; k++) {
    const angle = -1.38 + (2.77 * k) / (count - 1) + 0.034 * Math.sin(seed + 9 * k)
    const width = 0.054 + 0.042 * Math.sin(k * 6.81) ** 2
    const curl = Math.sin(seed * 0.31 + 3 * k)
    const offset = 0.163 + ((k * 0.047) % 0.66)
    patch(
      b,
      3,
      9,
      false,
      (u, v, tint) => {
        const t = 0.038 + 0.836 * v
        const arch = Math.sin(Math.PI * u)
        const lift =
          (0.42 + 2.73 * arch + 1.1 * curl) * Math.sin(Math.PI * v) -
          1.28 +
          0.47 * arch -
          3.1 * soft(v / 0.174)
        const a =
          angle +
          width * (2 * u - 1) * (0.13 + 0.91 * Math.sin(Math.PI * v) ** 0.81) +
          0.044 * curl * Math.sin(4 * v)
        tint.multiplyScalar(0.72 + 0.56 * arch + 0.28 * Math.sin(7 * v + seed + k))
        return hairPoint(a, t, lift)
      },
      k % 5 || elder ? hair : highlights,
      (u, v) => strand(offset + 0.083 * u, 0.08 + 0.88 * v),
    )
  }
  if (!cap) {
    // Fine hairs curling back from the part are a few tenths of a
    // millimetre thick. One thin strip each, tapered and double-sided.
    for (let k = 0; k < 18; k++) {
      const a = -1.08 + (2.16 * (k + 0.29 * Math.cos(11.4 * k + seed))) / 17
      const sign = Math.tanh((a + parting) * 5.12)
      const scale = 0.63 + 0.37 * Math.cos(k * 3.48 + seed)
      patch(
        b,
        1,
        5,
        false,
        (u, v, tint) => {
          const t = 0.263 * v - 0.026 * scale * (1 - v)
          const width = (u - 0.5) * (0.00079 + 0.00582 * Math.sin(Math.PI * v))
          const d = 0.046 * sign * scale * Math.sin(4.37 * v + seed + k)
          tint.multiplyScalar(0.77 + 0.44 * Math.sin(k + 2.5 * v))
          return hairPoint(a + d + width, t, 0.56 + 0.93 * scale * (1 - v))
        },
        hair,
        (u, v) => strand(0.022 * k + 0.005 * u, 0.018 + 0.49 * v),
      )
    }
  }
  if (long) {
    if (!cap)
      for (const side of [-1, 1]) {
        // The temple locks arc from the part, past the spectacle arms and
        // taper just ahead of the ears, with a few detached flyaways.
        for (let k = 0; k < (tied ? 3 : 4); k++) {
          const end = (tied ? 50 : 35) + k * 3 + 5 * side + 4 * Math.sin(seed + k)
          // Trace the silhouette by height. The cut varies at the temples,
          // so interpolating between different hairline angles causes kinks.
          const guide = Array.from({ length: 10 }, (_, j) => {
            const q = j / 9
            const y = 151 + (end - 151) * q
            const { w, r, z, flat } = profile(y)
            const a =
              1.01 +
              0.044 * k +
              0.04 * side * part +
              0.273 * Math.sin(2.09 * q) -
              0.107 * q ** 4 +
              0.033 * Math.sin(seed + 5 * q + 0.73 * k) * q
            const c = Math.cos(a)
            const lift = 3.52 + 3.5 * soft((q - 0.27) / 0.23) + 5.94 * q ** 3 + 0.89 * k
            return mm(side * (w + lift) * Math.sin(a), y, z - (r + lift) * c * (1 + flat * (1 - c)))
          })
          patch(
            b,
            4,
            guide.length - 1,
            false,
            (u, v, tint) => {
              const p = guide[Math.round(v * (guide.length - 1))]
              const phase = Math.sin(Math.PI * v)
              const d = (u - 0.5) * 0.0051 * phase * (1 - v * 0.83)
              tint.multiplyScalar(
                0.73 + 0.52 * Math.sin(u * Math.PI) + 0.37 * Math.sin(k * 1.3 + v * 5),
              )
              return [
                p[0] + side * d * 0.51,
                p[1] + d * 0.33,
                p[2] + d * 1.11 - 0.0011 * phase * Math.sin(u * Math.PI),
              ]
            },
            hair,
            (u, v) => strand(0.17 * k + 0.018 * u, 0.87 - 0.8 * v),
          )
        }
        for (let j = 0; j < 3; j++) {
          const a = side * (1.13 + 0.022 * j)
          const end = (tied ? 43 : 20) + 6.75 * j + 6 * Math.cos(seed + j * 2)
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
          sweep(b, j % 3 ? hair : highlights, strands, [0.12, 0.51, 0.52, 0.43, 0.34, 0.22, 0.045], 4)
        }
      }
    if (tied) {
      // A tucked spiral with its tie at the base, following the nape.
      const y0 = cap ? 115 : 64
      patch(
        b,
        24,
        11,
        false,
        (u, v, tint) => {
          const twist = u * 2 * Math.PI
          const a = twist + 2.87 * v + 0.26 * Math.sin(4 * v)
          const lock = Math.sin(8 * twist + 2.2 * v)
          const bulge = Math.sin(v * Math.PI) ** 0.78
          const r = bulge * (47 + 2.13 * lock + 1.72 * Math.cos(3 * twist))
          const dimple = 13 * soft((v - 1) / 0.14)
          tint.multiplyScalar(
            (0.92 + 0.26 * lock + 0.14 * Math.cos(6 * twist)) * (1 - 0.62 * soft((v - 1) / 0.13)),
          )
          return mm(
            r * Math.sin(a) + 2.67,
            y0 + r * 0.92 * Math.cos(a) + 3.1 * bulge,
            117 - 38 * Math.cos(Math.PI * v) - dimple + lock * 1.81 * bulge,
          )
        },
        hair,
        (u, v) => strand(u, 0.068 + 0.91 * v),
      )
      b.ring(0x694132, mm(2, y0, 103), 0.036, 0.0037, [0, 0, 0], 18, 4)
    } else {
      // Each panel rolls in under the jaw. Curve the hem continuously around
      // the back and layer finer sections at the temples in front of the ears.
      const bob = (u: number, v: number, d: number) => {
        const a = (u * 2 - 1) * 1.88 + 0.051 * Math.sin(seed + v * 4.8) * Math.sin(v * Math.PI)
        const curl = Math.max(0, v - 0.68) / 0.32
        const bend = 1.86 * Math.cos(17 * a + v * 3) + 1.41 * Math.sin(9 * a + v * 4.8)
        const end = 19 + 14.9 * Math.cos(a) + 4.86 * Math.cos(14 * a) + 2.6 * Math.sin(24 * a + seed)
        const rise = Math.min(1, v / 0.54)
        const width = 59 + 26 * Math.sin(rise * 1.47) + d + bend - (11 + 0.78 * bend) * curl ** 2
        const depth = 64 + 41 * Math.sin(rise * 1.55) + d + bend - 14 * curl ** 2
        return mm(Math.sin(a) * width, 150 * (1 - v) - end * v, 7 + depth * Math.cos(a) - 8 * curl)
      }
      patch(
        b,
        47,
        11,
        false,
        (u, v, tint) => {
          const ripple = 0.16 * Math.sin(75 * u + v * 3) + 0.21 * Math.cos(136 * u + v * 2.26)
          tint.multiplyScalar(0.79 + 0.24 * Math.sin(v * 3.7) + ripple)
          return bob(u, v, 0)
        },
        hair,
        (u, v) => strand(u, 0.94 - 0.93 * v),
      )
      for (let j = 0; j < 8; j++)
        for (const side of [-1, 1]) {
          const u = 0.5 + side * (0.498 - 0.036 * j)
          patch(
            b,
            3,
            7,
            false,
            (k, v, tint) => {
              const ridge = Math.sin(k * Math.PI)
              const a =
                u + 0.012 * (k - 0.5) * Math.sin(v * 3.12) + side * 0.016 * Math.sin(v * 3.55 + j) * v
              const p = bob(a, v, (ridge * 2.4 + 0.9) * Math.sin(v * 2.6))
              p[1] -= 0.009 * v ** 4 * Math.sin(j * 7.8)
              tint.multiplyScalar(0.76 + ridge * 0.46 + 0.19 * Math.cos(j + 3 * v))
              return p
            },
            j % 4 ? hair : highlights,
            (k, v) => strand(0.1 * j + 0.02 * k, 0.9 - 0.83 * v),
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
