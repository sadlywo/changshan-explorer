import { Color, MathUtils } from 'three'
import { type V, Batch } from './geometry'
import { mm, patch } from './sculpt'
import { cloth } from './fabric'
import type { Section } from './tailoring'

const soft = (x: number) => Math.exp(-x * x)
const sat = MathUtils.smoothstep
type Surface = (x: number, h: number, depth?: number) => V

/** Cut the jacket from rings, then attach the pockets, zip and badge to
 * the same pattern. The closure stays flat even where the waist gathers. */
export function coatBody(
  b: Batch,
  coat: number,
  rows: Section[],
  seed: number,
  open: boolean,
  role: string,
  sweater: boolean,
  pack: boolean,
): Surface {
  const panels = 32
  const grid: V[][] = rows.map(() => [])
  const base = rows.map((row) => new Color(row[5] ?? coat))
  const yoke = new Color(coat).lerp(
    new Color(0xb4c3ce),
    role === 'commuter' || seed === 94 ? 0.128 : 0.075,
  )
  const waist =
    role === 'elder'
      ? 19
      : role === 'commuter'
        ? -7
        : role === 'customer'
          ? -11
          : 14 * Math.sin(1.21 * seed)
  const build = role === 'elder' ? -5 : role === 'clerk' ? -6 : 7 * Math.sin(2 * seed)
  const bias = Math.sin(seed * 0.71)
  patch(
    b,
    panels,
    rows.length - 1,
    true,
    (u, v, tint) => {
      const j = Math.round(v * (rows.length - 1))
      const [height, width, radius, z = 0, amplitude = 0] = rows[j]
      const y = height * 1000
      const theta = u * Math.PI * 2
      const side = Math.sin(theta),
        forward = Math.cos(theta),
        x = Math.abs(side)
      const front = Math.max(0, forward)
      const web = x * 0.89 + 0.11
      const diagonal = y + 24 * side + 17 * Math.sin(side * 3.71 + seed * 0.79)
      const grain = Math.cos(11 * theta + 3.2 * side + height * 9.31 + seed * 0.61)
      const sweep = y + 37 * x + 11 * Math.sin(5 * side + seed * 0.13) + bias * 12
      // Darts under each arm take a different angle; fabric catches at the
      // bottom edge and gathers on the side away from the taut zip.
      const armpit = soft((x - 0.78) / 0.26) * soft((y - 377) / 91)
      const sleeve =
        (0.72 * Math.sin((y - 142 * x + 29 * side) * 0.127) + 0.41 * Math.cos((y + 51 * x) * 0.151)) *
        armpit
      const lower = soft((y - 108) / 74)
      const pull = soft((diagonal - 149) / 16) - 0.81 * soft((diagonal - 169) / 14)
      const crease = 0.72 * Math.cos(sweep * 0.106) + 0.61 * Math.cos(diagonal * 0.151) + 0.45 * grain
      const flank =
        soft((side - 0.54) / 0.36) * soft((y - 213) / 92) * Math.cos(0.117 * (y - 95 * side))
      const shape =
        web *
        (0.59 * crease +
          1.06 * pull +
          0.74 * flank +
          0.28 * grain +
          lower * 0.34 * crease +
          1.02 * sleeve)
      const fan = y - (side > 0 ? 218 : 278) - x * (side > 0 ? 63 : 101) - 39 * side ** 2 + 8 * bias
      const diagonalFold =
        (soft(fan / 17) - 0.71 * soft((fan - 22) / 14)) * soft((x - 0.57) / 0.37) * front
      const waistBunch = (soft((y - 97 - 34 * side) / 13) - 0.91 * soft((y - 80 - 35 * side) / 16)) * x
      const creaseValue = (diagonalFold + waistBunch) * 0.93
      const fold = amplitude * 1000 * shape + 6.2 * creaseValue
      const expansion = waist * soft((y - 228) / 115)
      const w = width * 1000 + expansion + build * soft((y - 428) / 63) - 9 * soft((y - 432) / 74)
      const r = radius * 1000 + expansion * 0.67 + fold - 5 * armpit
      const wave =
        (1 - sat(y, 412, 490)) *
        (0.91 * side + 0.5 * Math.sin(theta * 3.0 + seed * 0.85)) *
        (6 + amplitude * 1550)
      const rib = 1 - sat(y, 28, 39)
      const under = soft((x - 0.94) / 0.14) * (0.23 + 0.29 * soft((y - 378) / 109))
      const strap = pack ? soft((x - 0.67) / 0.133) * front * sat(y, 181, 391) : 0
      const seam = soft((x - 0.85) / 0.054)
      const vol = soft((y - 229) / 142) * sat(x, 0.65, 0.98)
      let shade = 1 - under - 0.31 * strap + 0.15 * sleeve + 0.107 * shape + 0.053 * grain * web
      if (!sweater) {
        const panel = sat(y, 364, 380) * (1 - sat(y, 496, 521))
        tint.copy(base[j])
        if (!rows[j][5] && role !== 'courier' && role !== 'cleaner')
          tint.lerp(yoke, panel * (0.83 - 0.19 * x))
        shade -=
          0.24 * vol + 0.113 * seam + 0.23 * front * soft(side / 0.061) + 0.27 * soft((y - 364) / 7)
      } else tint.copy(base[j])
      shade += 0.29 * creaseValue - 0.23 * soft((y - 35) / 5.4) - 0.19 * rib - 0.17 * soft((y + 8) / 5)
      tint.multiplyScalar(Math.max(0.32, shade))
      const neck = open ? 29 * front ** 2 * sat(y, 510, 565) : 0
      const xyz = mm((w + fold) * side, y + wave - neck, z * 1000 - forward * r)
      grid[j][Math.round(u * panels)] = xyz
      return xyz
    },
    0xffffff,
    (u, v, p) =>
      p[1] < 0.037
        ? [(478 + 99 * Math.abs(2 * ((8 * u) % 1) - 1)) / 1024, (145 + p[1] * 1760) / 512]
        : cloth(u, v, p),
  )
  function rowPoint(j: number, x: number): V {
    const row = grid[j]
    let n = 1
    while (n < panels / 4 && Math.abs(row[x >= 0 ? n : panels - n][0]) < Math.abs(x)) n++
    const a = x >= 0 ? row[n - 1] : row[(panels - n + 1) % panels],
      c = x >= 0 ? row[n] : row[panels - n]
    const t = MathUtils.clamp((x - a[0]) / (c[0] - a[0]), 0, 1)
    return [x, MathUtils.lerp(a[1], c[1], t), MathUtils.lerp(a[2], c[2], t)]
  }
  return (x, h, depth = 0) => {
    let j = 1
    const y = h * 0.001
    while (j < rows.length - 1 && rows[j][0] < y) j++
    const a = rowPoint(j - 1, x * 0.001),
      c = rowPoint(j, x * 0.001)
    const t = MathUtils.clamp((y - rows[j - 1][0]) / (rows[j][0] - rows[j - 1][0]), 0, 1)
    return [a[0], MathUtils.lerp(a[1], c[1], t), MathUtils.lerp(a[2], c[2], t) - depth * 0.001]
  }
}

export function zip(b: Batch, front: Surface, coat: number, open: boolean, seed: number) {
  const tape = new Color(coat).multiplyScalar(0.54)
  const teeth = new Color(0xbaab92),
    piping = new Color(0x343339)
  const heights = [
    -4, 0, 29, 39, 53, 69, 87, 107, 119, 151, 177, 208, 224, 240, 260, 278, 296, 323, 364, 380, 397,
    416, 435, 442,
  ]
  if (!open) heights.push(462, 480, 498, 512, 526, 541, 552, 565, 572)
  const center = (h: number) => Math.sin(h * 0.031 + seed) * 2.5 * Math.max(0, 1 - h / 435)
  const zipper = (x: number, h: number, d: number): V => {
    const p = front(x + center(h), h, d)
    if (h > 526) {
      p[1] = h * 0.001
      p[2] = Math.min(p[2], (-96 + 0.32 * (h - 526) - d) * 0.001)
    }
    return p
  }
  patch(b, 6, heights.length - 1, false, (u, t, tint) => {
    const j = Math.round(t * (heights.length - 1)),
      k = Math.round(6 * u)
    const h = heights[j]
    tint.copy(k === 3 ? piping : k === 2 || k === 4 ? teeth : tape)
    tint.multiplyScalar([0.62, 1.54, 0.63, 0.82, 0.65, 1.31, 0.59][k])
    return zipper([-9, -5, -1.75, 0, 1.75, 5, 9][k], h, [0.57, 1.65, 2.9, 2.52, 2.9, 1.85, 0.58][k])
  })
  const top = open ? 432 : 558
  b.box(0xc2ac85, zipper(0, top, 5), mm(11, 12, 5))
  b.box(0xab9577, zipper(-1, top - 13, 9), mm(7, 23, 3), [0.117, 0, -0.11])
  b.box(0x4a4641, zipper(-1.8, top - 17, 11), mm(3, 7, 1))
}

export function pockets(b: Batch, front: Surface, coat: number, seed: number) {
  const binding = new Color(coat).lerp(new Color(0xb2bdc2), 0.047)
  const lining = new Color(coat).multiplyScalar(0.16)
  const stitch = binding.clone().lerp(new Color(0xceb790), 0.18)
  for (const i of [-1, 1]) {
    const seam = (offset: number, t: number, d: number) =>
      front(
        i * (61 + 52 * t + offset + 3.1 * Math.sin(2.75 * t)),
        134 + 117 * t - 0.47 * offset + i * Math.sin(seed) * 5,
        d,
      )
    patch(b, 6, 9, false, (u, v, tint) => {
      const k = Math.round(u * 6)
      tint.copy(k === 2 || k === 3 ? lining : k === 5 ? stitch : binding)
      tint.multiplyScalar(0.81 + 0.19 * Math.sin(v * Math.PI))
      return seam([-10, -8, -6, -1, 1, 6, 9][k], v, [1.8, 4, 3, 3, 8, 5, 1.4][k])
    })
    b.box(0xb39771, seam(-3, 0.93, 8), mm(5.8, 7, 4), [0.02, -i * 0.51, -i * 0.4])
    b.box(0x524238, seam(-3, 0.86, 11), mm(4.2, 16, 2.8), [0.135, -i * 0.48, -i * 0.29])
  }
  // A gusseted chest pocket and snap-down flap sit opposite the badge.
  const pocket = (u: number, h: number, d: number, slant = 0) =>
    front(23 + 78 * u, h + 8 * u + slant * Math.abs(u - 0.5), d)
  patch(
    b,
    7,
    6,
    false,
    (u, v, tint) => {
      const k = Math.round(v * 6),
        t = Math.sin(u * Math.PI)
      tint.copy(binding).multiplyScalar((0.64 + 0.28 * t) * [0.64, 1, 0.89, 0.91, 0.84, 0.67, 0.71][k])
      const h = [283, 287, 305, 326, 340, 348, 353][k]
      return pocket(u, h, 1.56 + t * [1, 4, 6, 6, 5, 9, 4][k], k < 2 ? 11 : 0)
    },
    0xffffff,
    cloth,
  )
  patch(b, 7, 4, false, (u, v, tint) => {
    const k = Math.round(v * 4),
      t = Math.sin(u * Math.PI)
    tint.copy(binding).multiplyScalar([0.53, 1.26, 0.91, 0.86, 0.62][k])
    return pocket(u, [327, 331, 345, 354, 356][k], [7, 9, 8, 4, 1][k] + 3 * t, 9 * (1 - v))
  })
  b.oval(0xba9566, pocket(0.5, 338, 12), mm(4.5, 4.4, 1.9), [0, -0.24, 0], 6)
  for (const i of [-1, 1]) {
    patch(b, 7, 3, false, (u, v, tint) => {
      const k = Math.round(v * 3)
      tint.copy(k === 2 ? stitch : binding).multiplyScalar([0.48, 0.63, 0.93, 0.68][k])
      return front(i * (8 + 134 * u), 366 + [0, 1, 3, 5][k], k === 2 ? 2.68 : 1.1)
    })
  }
}
