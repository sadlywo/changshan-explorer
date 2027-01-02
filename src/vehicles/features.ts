import * as T from 'three'
import { Batch, type V } from './geometry'
import { mm, patch, sweep } from './sculpt'

// Jaw through crown. Height, half width, depth radius, sagittal offset and
// cheek flattening in the local space of the head. Eyes pivot at 72 mm.
const skull = [
  [-32, 4, 7, -65, 0],
  [-29, 23, 25, -53, 0.15],
  [-23, 35, 42, -44, 0.21],
  [-16, 45, 56, -33, 0.29],
  [-9, 52, 68, -20, 0.36],
  [-3, 57, 74, -14, 0.37],
  [3, 60, 77, -15, 0.39],
  [9, 62, 79, -15, 0.4],
  [15, 64, 81, -13, 0.41],
  [24, 66, 84, -8, 0.39],
  [32, 68, 87, -5, 0.38],
  [46, 72, 90, -1, 0.41],
  [57, 74, 93, 1, 0.42],
  [72, 74, 92, 3, 0.36],
  [88, 73, 95, 3, 0.34],
  [102, 73, 97, 4, 0.28],
  [119, 74, 96, 6, 0.2],
  [133, 73, 93, 8, 0.17],
  [148, 70, 87, 9, 0.1],
  [163, 62, 78, 9, 0],
  [176, 50, 65, 10, 0],
  [187, 32, 41, 11, 0],
  [192, 9, 15, 11, 0],
]
const sq = (x: number) => x * x
function portraitShape(seed: number, role: string) {
  const elder = role === 'elder'
  const long =
    role === 'steamer' ||
    role === 'clerk' ||
    (!['courier', 'cleaner', 'baker'].includes(role) &&
      (seed % 3 === 1 || (role === 'customer' && seed % 2 === 1)))
  const width = (long ? -3 : elder ? 3 : 0) + 1.8 * Math.sin(seed * 1.52)
  const nose = (long ? 0.86 : 1.01) + 0.067 * Math.cos(seed)
  const gap = 31 + Math.sin(seed * 0.63) * 1.9
  const smile = role === 'baker' || role === 'steamer' || role === 'clerk' ? 4.6 : 1.5 + Math.cos(seed)
  function profile(y: number) {
    let j = 1
    while (j < skull.length - 1 && y > skull[j][0]) j++
    const a = skull[j - 1],
      b = skull[j],
      t = (y - a[0]) / (b[0] - a[0])
    const before = skull[Math.max(0, j - 2)],
      after = skull[Math.min(skull.length - 1, j + 1)]
    const blend = (k: number) => {
      // Cubic interpolation smooths the cheek and jaw when viewed in profile.
      const da = (b[k] - before[k]) / (b[0] - before[0])
      const db = (after[k] - a[k]) / (after[0] - a[0])
      return (
        a[k] +
        (b[k] - a[k]) * sq(t) * (3 - 2 * t) +
        (b[0] - a[0]) * t * (1 - t) * ((1 - t) * da - t * db)
      )
    }
    const radius = blend(1)
    const w =
      radius +
      width * Math.min(1, radius / 55) +
      (long ? -1.7 : 3.1 * Math.cos(seed * 0.47)) * Math.exp(-sq((y - 3) / 32))
    return { w, r: blend(2), z: blend(3), flat: blend(4) }
  }
  function relief(x: number, y: number, tint?: T.Color) {
    x = Math.abs(x)
    const bump = (px: number, py: number, w: number, h: number) =>
      Math.exp(-sq((x - px) / w) - sq((y - py) / h))
    const orbital = bump(gap, 72, 20, 12)
    const brow = bump(gap - 5, 89, 28, 8)
    const cheek = bump(39, 49, 19, 15)
    const hollow = bump(48, 20, 14, 19)
    const wing = bump(11 * nose, 34, 5.4, 5.4)
    const tip = bump(0, 38, 10 * nose, 7)
    const fold = bump(18 + (30 - y) * 0.42, 20, 2.9, 15)
    const nasal = bump(0, 57, 9 * nose, 26)
    if (tint) {
      const shadow =
        0.4 * orbital +
        0.16 * hollow +
        0.12 * bump(37, 61, 18, 6) +
        0.29 * bump(0, 27, 15, 4) +
        0.21 * bump(0, -1, 17, 4) +
        0.07 * bump(16, 42, 9, 22) +
        0.22 * bump(17, 84, 14, 5) +
        0.21 * bump(49, 103, 33, 25) +
        0.095 * fold +
        (elder ? 0.175 * fold + 0.13 * bump(gap, 58, 21, 5) : 0)
      const blood =
        (long ? 0.218 : 0.17) * cheek +
        0.156 * tip +
        0.11 * wing +
        0.09 * orbital +
        0.122 * bump(0, 10, 27, 10)
      const stubble = long ? 0 : 0.105 * bump(25, -3, 49, 23)
      tint.setRGB(
        1 - shadow - stubble,
        1 - shadow - blood - stubble * 0.8,
        1 - shadow - blood * 0.9 - stubble * 0.39,
      )
      tint.multiplyScalar(
        1 + 0.038 * brow + 0.037 * cheek - 0.12 * bump(58, 79, 12, 23) - 0.38 * bump(22, -24, 48, 12),
      )
    }
    // The nose shares the cheek surface. Keep the alar crease, philtrum,
    // orbital rim and nasolabial fold continuous in three-quarter view.
    return (
      (11.5 * tip + 7.7 * wing + 14.5 * nasal + 6.2 * bump(0, 34, 7, 7) + 2.3 * bump(0, 79, 11, 14)) *
        nose +
      (long ? 2.3 : 3.3) * brow -
      6.1 * orbital +
      4 * cheek -
      (elder ? 4 : 1.9) * hollow +
      1.5 * bump(4, 21, 2.8, 6) +
      1.3 * bump(0, -15, 15, 8) -
      (elder ? 2.4 : 1.05) * fold
    )
  }
  const front = (x: number, y: number) => {
    const { w, r, z, flat } = profile(y),
      t = Math.sqrt(Math.max(0, 1 - sq(x / w)))
    return z - r * t * (1 + flat * (1 - t)) - relief(x, y)
  }
  return { elder, long, width, gap, nose, smile, profile, front, relief }
}
const heights = [
  -32, -29, -23, -16, -9, -3, 3, 6, 9, 12, 15, 19, 24, 27, 29, 31, 33, 35, 37, 39, 41, 44, 47, 51, 55,
  59, 63, 66, 69, 72, 75, 78, 81, 85, 88, 92, 97, 102, 109, 119, 133, 148, 163, 176, 187, 192,
]
export function features(b: Batch, seed: number, role: string, skin: number) {
  const face = portraitShape(seed, role)
  const { elder, long, gap, nose, front, smile } = face
  const skinColor = new T.Color(skin)
  const stained = (color: number, t: number) => skinColor.clone().lerp(new T.Color(color), t).getHex()
  const rose = stained(0x7f3631, 0.56),
    crease = stained(0x542c23, 0.54)
  const point = (x: number, y: number, rise = 0) => mm(x, y, front(x, y) - rise)
  patch(
    b,
    80,
    heights.length - 1,
    true,
    (u, v, tint) => {
      const y = heights[Math.round(v * (heights.length - 1))]
      const { w, r, z, flat } = face.profile(y)
      const a = u * 2 * Math.PI
      // Concentrate samples around the nose and use fewer on the occiput.
      const angle = a - 0.52 * Math.sin(a),
        x = w * Math.sin(angle),
        t = Math.cos(angle)
      return mm(
        x,
        y,
        z - r * t * (1 + flat * (1 - Math.abs(t))) - (t > 0 ? face.relief(x, y, tint) : 0),
      )
    },
    skin,
  )
  for (const i of [-1, 1]) {
    const ear = (a: number, y: number, z: number) => mm(i * (face.width + a), y, z)
    b.oval(stained(0x8b3c2b, 0.14), ear(73, 60, -1), mm(11, 29, 16), [0.14, 0, -i * 0.18], 10)
    b.oval(rose, ear(81, 60, -6), mm(4, 17, 9), [0.11, i * -0.6, 0], 8)
    sweep(
      b,
      skin,
      [
        ear(74, 69, -14),
        ear(80, 78, -11),
        ear(84, 83, -3),
        ear(86, 79, 8),
        ear(86, 64, 11),
        ear(82, 45, 8),
        ear(75, 38, 1),
      ],
      [1.2, 2.3, 3, 3, 3, 2.8, 1.4],
    )
    sweep(
      b,
      skin,
      [ear(81, 72, -9), ear(84, 70, -1), ear(84, 63, 1), ear(82, 50, -3)],
      [1, 2.4, 2, 1.1],
    )
    if (long) b.oval(0xd8b27b, ear(77, 38, -8), mm(3, 3.3, 3), undefined, 7)
    const line = (color: number, coords: number[][], widths: number[], raise = 0.65) =>
      sweep(
        b,
        color,
        coords.map(([x, y]) => point(i * x, y, raise)),
        widths,
        5,
      )
    const brows = elder ? 0x605048 : long ? 0x412d28 : 0x382722
    const arch = elder ? -0.6 : long ? 1.6 : 0
    const path = [
      [gap - 18, 89],
      [gap - 12, 90],
      [gap - 4, 92],
      [gap + 6, 94 + arch],
      [gap + 13, 94 + arch],
      [gap + 22, 90],
      [gap + 26, 87],
    ]
    line(brows, path, [0.38, 2.29, 2.38, 2.25, 2.11, 1.4, 0.22], 0.83)
    line(
      elder ? 0x85766a : 0x604235,
      path.map(([x, y], j) => [x + 1, y + 1.65 * Math.sin(j * 0.65)]),
      [0.15, 0.8, 0.69, 0.75, 0.63, 0.25, 0.06],
      1.15,
    )
    for (let j = 0; j < 4; j++) {
      const x = gap - 18 + j * 2.2
      line(
        brows,
        [
          [x, 88 + j * 0.25],
          [x + 1.7, 91 + j * 0.57],
          [x + 4, 93 + j * 0.54],
        ],
        [0.11, 0.39, 0.09],
        1.45,
      )
    }
    line(
      crease,
      [
        [gap - 12, 75],
        [gap - 7, 79],
        [gap, 81],
        [gap + 9, 80],
        [gap + 16, 75],
      ],
      [0.07, 0.48, 0.46, 0.46, 0.11],
    )
    line(
      stained(0x8e5b47, 0.36),
      [
        [gap - 10, 67],
        [gap - 4, 65],
        [gap + 4, 64],
        [gap + 11, 66],
        [gap + 16, 70],
      ],
      [0.11, 0.24, 0.32, 0.25, 0.12],
    )
    line(
      0x602e25,
      [
        [4 * nose, 30],
        [7 * nose, 31],
        [10 * nose, 31],
        [13 * nose, 30],
      ],
      [0.4, 1.28, 1.45, 0.28],
      1,
    )
    if (elder) {
      line(
        crease,
        [
          [16, 32],
          [20, 26],
          [25, 17],
          [28, 8],
          [29, 3],
        ],
        [0.1, 0.64, 0.81, 0.62, 0.09],
        0.7,
      )
      line(
        crease,
        [
          [17, 63],
          [26, 59],
          [35, 58],
          [44, 61],
          [48, 65],
        ],
        [0.08, 0.58, 0.6, 0.37, 0.07],
      )
      for (const k of [-1, 0, 1])
        line(
          crease,
          [
            [45, 71 + k * 1.6],
            [51, 70 + k * 3.7],
            [54, 70 + k * 5],
          ],
          [0.13, 0.36, 0.09],
        )
      for (let j = 0; j < 2; j++) {
        const y = 111 + 8 * j
        line(
          stained(0x8e5b47, 0.36),
          [
            [0, y],
            [10, y + 0.6],
            [22, y - 0.8],
            [33, y - 1.2],
            [43, y + 0.3],
          ],
          [0.33, 0.51, 0.52, 0.32, 0.05],
        )
      }
    }
  }
  const mouth = (long ? 22 : 24) + Math.sin(seed * 0.49) * 1.7
  const lips = (t: number) => {
    const x = mouth * t,
      y = 9 + smile * t * t - 0.62 * Math.cos(7 * t)
    return { x, y, full: Math.max(0.05, 1 - t * t) }
  }
  for (const sign of [-1, 1]) {
    patch(
      b,
      20,
      4,
      false,
      (u, v, tint) => {
        const t = 2 * u - 1,
          { x, y, full } = lips(t)
        const h = sign > 0 ? 4.8 + 0.83 * Math.cos(t * 10 - 3) : 6.15
        tint.multiplyScalar(0.74 + 0.29 * Math.sin(v * Math.PI) + 0.15 * v)
        return point(
          x,
          y + sign * v * h * full,
          (1.9 + 2.35 * Math.sin(v * Math.PI) - v * 1.66) * full + 0.24,
        )
      },
      sign > 0 ? stained(0x752e31, 0.74) : stained(0x9e3f40, long ? 0.67 : 0.53),
    )
  }
  const seam: V[] = [],
    widths: number[] = []
  for (let j = 0; j <= 16; j++) {
    const { x, y, full } = lips(j / 8 - 1)
    seam.push(point(x, y, 2.4 * full + 0.52))
    widths.push(0.42 + full * 0.36)
  }
  sweep(b, 0x652f28, seam, widths, 5)
  if (elder || seed === 94 || role === 'commuter' || seed === 20) {
    const frame = elder ? 0x876f50 : 0x252329
    sweep(
      b,
      frame,
      [mm(-12, 79, -103), mm(-5, 82, -106), mm(5, 82, -106), mm(12, 79, -103)],
      [1.6, 1.4, 1.4, 1.6],
    )
    for (const i of [-1, 1]) {
      const rim: V[] = []
      const power = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), elder ? 0.76 : 0.86)
      for (let k = 0; k <= 24; k++) {
        const a = (k * Math.PI) / 12,
          x = 34 + 25 * power(Math.cos(a))
        rim.push(mm(i * x, 72 + (elder ? 16 : 20) * power(Math.sin(a)), -105 + 0.0052 * x * x))
      }
      sweep(
        b,
        frame,
        rim,
        rim.map((_, k) => (k < 13 && !elder ? 1.87 : 1.26)),
        5,
      )
      sweep(
        b,
        frame,
        [
          mm(i * 58, 79, -88),
          mm(i * 64, 80, -85),
          mm(i * (75 + face.width), 84, -39),
          mm(i * (78 + face.width), 83, 0),
          mm(i * 77, 75, 13),
        ],
        [1.5, 1.8, 1.68, 2.4, 1.3],
      )
      b.oval(0xb19b75, mm(i * 60, 80, -88), mm(1.8, 1.16, 1.7), undefined, 6)
    }
  }
  return face
}

export function eyes(b: Batch, seed: number, role: string) {
  const { front, gap, elder, long } = portraitShape(seed, role)
  for (const i of [-1, 1]) {
    const shade = new T.Color(0xb47c64),
      ivory = new T.Color(0xeee0cf)
    const lid = (t: number, f: number) => {
      const x = i * (gap + 15 * t),
        open = Math.max(0.02, 1 - t * t)
      const y =
        (elder ? 0.3 : 1.14) * t +
        (f - 0.44) * open * ((elder ? 8 : 10.2) + 0.9 * Math.sin(seed * 0.27))
      const z = front(x, 72 + y) - 1.6 - open * (2.3 + 2 * Math.sin(Math.PI * f))
      return mm(x, y, z)
    }
    patch(b, 24, 9, false, (u, v, tint) => {
      const t = u * 2 - 1,
        p = lid(t, v),
        r = Math.hypot(p[0] * 1000 - i * (gap - 0.7), p[1] * 1000 - 0.62)
      if (r < 3.3) tint.setHex(0x140f10)
      else if (r < 5.85) tint.setHex(r > 5 ? 0x251c1b : 0x513831)
      else tint.copy(ivory).lerp(shade, t * t * 0.6 + 0.2 * v)
      tint.multiplyScalar(1.16 - 0.74 * v * v - 0.23 * t * t)
      return p
    })
    for (const f of [0, 1]) {
      const edge: V[] = [],
        radii: number[] = []
      for (let j = 0; j <= 12; j++) {
        const t = j / 6 - 1,
          p = lid(t, f)
        p[2] -= 0.00028
        edge.push(p)
        radii.push(0.25 + (f ? (long ? 1.08 : 0.85) : 0.46) * Math.sqrt(1 - t * t))
      }
      sweep(b, f ? 0x422622 : 0x97604b, edge, radii, 5)
    }
    const p = lid(-0.15 * i, 0.64)
    p[2] -= 0.00081
    b.oval(0xfffcf0, p, mm(1.15, 1.12, 0.67), undefined, 6)
  }
}
