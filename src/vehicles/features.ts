import * as T from 'three'
import { Batch, type V } from './geometry'
import { complexion, eyeAtlas, finishCharacter } from './fabric'
import { faceAnimation, type Span } from './expression'
import { mm, patch, sweep } from './sculpt'

// Jaw through crown. Height, half width, depth radius, sagittal offset and
// cheek flattening in the local space of the head. Eyes pivot at 72 mm.
const skull = [
  [-34, 4, 8, -56, 0],
  [-31, 20, 24, -50, 0.09],
  [-25, 34, 41, -40, 0.18],
  [-17, 44, 54, -31, 0.23],
  [-10, 51, 62, -23, 0.26],
  [-4, 56, 70, -16, 0.28],
  [5, 59, 77, -13, 0.27],
  [12, 61, 80, -11, 0.27],
  [22, 64, 84, -6, 0.29],
  [33, 67, 87, -2, 0.36],
  [45, 71, 90, 1, 0.41],
  [57, 73, 92, 2, 0.39],
  [72, 73, 91, 3, 0.36],
  [88, 72, 94, 3, 0.34],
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
  const width = (long ? -1.7 : elder ? 2.1 : 1.3) + 3.1 * Math.sin(seed * 1.52)
  const nose = (long ? 0.9 : 1.04) + 0.098 * Math.cos(seed)
  const jaw = (long ? -2.24 : 1.21) + 2.16 * Math.cos(seed * 0.47)
  const fullness = Math.sin(seed * 1.15) + (long ? 0.86 : 0)
  const age = elder ? 1 : role === 'baker' ? 0.56 : (1 + Math.sin(seed * 0.73)) * 0.16
  const cap = ['steamer', 'baker', 'courier', 'cleaner'].includes(role)
  const gap = 31.4 + Math.sin(seed * 0.63) * 1.92
  const smile =
    role === 'baker' || role === 'steamer' || role === 'clerk'
      ? 3.35
      : (long ? 1.32 : elder ? 0.45 : 0.52) + 0.95 * Math.cos(seed)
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
      jaw * Math.exp(-sq((y + 7) / 26)) +
      (1.61 * fullness + 1.25 * age) * Math.exp(-sq((y - 18) / 24))
    return { w, r: blend(2), z: blend(3), flat: blend(4) }
  }
  function relief(x: number, y: number, tint?: T.Color) {
    const side = Math.sign(x)
    x = Math.abs(x)
    const bump = (px: number, py: number, w: number, h: number) =>
      Math.exp(-sq((x - px) / w) - sq((y - py) / h))
    const orbital = bump(gap, 73, 20, 11)
    const brow = bump(gap - 4, 88 + 0.76 * side, 25, 10)
    const cheek = bump(41, 48 + 2 * fullness, 24, 18)
    const hollow = bump(48, 18, 17, 21)
    const wing = bump(12.1 * nose, 34.8, 5.8, 5.5)
    const nostril = bump(8.4 * nose, 31, 3.4, 2)
    const tip = bump(0, 39, 9.85 * nose, 7.58)
    const fold = bump(19 + (30 - y) * 0.44, 21, 3.5, 13)
    const nasal = bump(0, 54, 9.66 * nose, 25)
    const bag = bump(gap, 62 + 0.14 * (x - gap), 13, 4.6)
    const philtrum = bump(4.2, 21, 3.8, 6.75)
    const pad = bump(19, 27, 11, 13)
    if (tint) {
      const shadow =
        0.268 * orbital +
        0.52 * nostril +
        (0.135 + age * 0.105) * bag +
        (long ? 0.04 : 0.093) * hollow +
        0.16 * bump(37, 61, 18, 6) +
        0.35 * bump(0, 27, 15, 4) +
        0.23 * bump(0, -1, 17, 4) +
        0.29 * bump(23, 11, 5.5, 5.2) +
        0.113 * bump(16, 42, 9, 22) +
        0.14 * bump(17, 84, 14, 5) +
        0.21 * bump(49, 103, 33, 25) +
        (0.102 + age * 0.148) * fold +
        age * 0.13 * bump(gap, 58, 21, 5) +
        (cap ? 0.4 * bump(18, 120, 89, 27) : 0.23 * bump(45, 123, 33, 18))
      const blood =
        (long ? 0.115 : 0.089) * cheek +
        0.156 * tip +
        0.15 * wing +
        0.03 * philtrum +
        0.09 * orbital +
        0.122 * bump(0, 10, 27, 10)
      const stubble = long
        ? 0
        : (0.17 + 0.076 * Math.sin(seed * 0.7)) * (bump(25, -6, 49, 21) + 0.52 * bump(9, 21, 17, 6))
      tint.setRGB(
        1 - shadow - stubble,
        1 - shadow - blood - stubble * 0.8,
        1 - shadow - blood * 0.9 - stubble * 0.39,
      )
      tint.multiplyScalar(
        1 +
          0.048 * brow +
          0.066 * cheek -
          0.16 * bump(58, 79, 12, 23) -
          0.43 * bump(22, -26, 48, 12) -
          0.1 * bump(30, 130, 42, 14),
      )
      tint.r = Math.max(0.09, tint.r)
      tint.g = Math.max(0.07, tint.g)
      tint.b = Math.max(0.075, tint.b)
    }
    // The nose shares the cheek surface. Keep the alar crease, philtrum,
    // orbital rim and nasolabial fold continuous in three-quarter view.
    return (
      (10.5 * tip +
        9.1 * wing +
        14.25 * nasal +
        3.9 * bump(0, 34, 5.3, 5.2) +
        3.32 * bump(0, 78, 10, 14) -
        2.8 * nostril -
        1.7 * bump(14.5 * nose, 29.8, 4.5, 2.5)) *
        nose +
      (long ? 2.5 : 4.15) * brow -
      5.15 * orbital +
      (3.38 + 0.7 * fullness) * cheek -
      (2.65 * age - 1.73 * fullness) * hollow +
      (elder ? 2.1 : 1.12) * bag +
      1.68 * philtrum +
      1.22 * pad +
      (1.85 + 1.42 * Math.cos(seed * 1.35)) * bump(0, -17, 19, 10) -
      1.3 * bump(0, -2, 14, 3.7) +
      1.46 * bump(0, 9, 21, 8) -
      (0.86 + 1.36 * age) * fold
    )
  }
  const front = (x: number, y: number) => {
    const { w, r, z, flat } = profile(y),
      t = Math.sqrt(Math.max(0, 1 - sq(x / w)))
    return z - r * t * (1 + flat * (1 - t)) - relief(x, y)
  }
  return { elder, long, width, gap, nose, smile, profile, front, relief, age }
}
const heights = [
  -34, -31, -25, -17, -10, -5, -2, 1, 5, 9, 12, 15, 19, 23, 26, 28, 30, 32, 34, 36, 38, 40, 43, 47, 51,
  55, 59, 63, 66, 69, 72, 75, 78, 81, 85, 88, 92, 97, 102, 109, 119, 133, 148, 163, 176, 187, 192,
]
export function features(b: Batch, seed: number, role: string, skin: number) {
  const start = b.vertexCount
  const face = portraitShape(seed, role)
  const { elder, long, gap, nose, front, smile } = face
  const skinColor = new T.Color(skin)
  const stained = (color: number, t: number) => skinColor.clone().lerp(new T.Color(color), t).getHex()
  const rose = stained(0x7f3631, 0.56),
    crease = stained(0x542c23, 0.54)
  const point = (x: number, y: number, rise = 0) => mm(x, y, front(x, y) - rise)
  patch(
    b,
    76,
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
    complexion,
  )
  for (const i of [-1, 1]) {
    const ear = (a: number, y: number, z: number) => mm(i * (face.width + a), y, z)
    b.oval(stained(0x8b3c2b, 0.14), ear(73, 60, -1), mm(11, 29, 16), [0.14, 0, -i * 0.18], 14)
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
    const brows = elder ? 0x685952 : long ? 0x49322c : 0x382722
    const arch = (elder ? -1.4 : long ? 1.5 : -1.24) + Math.cos(seed * 0.89) * 2.15
    const browAt = (t: number, v: number) => {
      const x = gap - 18.12 + (42.14 + Math.sin(seed) * 2.65) * t
      const shape =
        (2.58 + Math.cos(seed * 0.46)) * Math.sin(Math.PI * t) -
        0.03 * Math.cos(Math.PI * t) +
        0.86 * Math.sin(4.4 * t)
      const peak = 88.1 + shape + arch + 0.89 * i * Math.sin(seed) + 1.45 * Math.sin(seed + t * 3)
      const thick =
        (long ? 5.18 : 7.25) *
        Math.pow(Math.max(0.002, Math.sin(t * Math.PI)), 0.53) *
        (1.14 - 0.54 * t)
      return [x, peak + thick * v]
    }
    // A narrow lash shadow stays on the closed lid while the iris contracts.
    const corners: number[][] = []
    const weights: number[] = []
    for (let j = 0; j <= 14; j++) {
      const t = (j - 7) / 7
      corners.push([gap + 13.6 * t, 70.84 + t * 1.12 + t * t * 1.05])
      weights.push(0.11 + 0.67 * (1 - t * t))
    }
    line(0x5b3629, corners, weights, 0.81)
    const dark = new T.Color(brows)
    patch(b, 18, 5, false, (u, v, tint) => {
      const [x, y] = browAt(u, v - 0.5)
      const dense = (0.8 + 0.2 * Math.sin(Math.PI * u)) * Math.pow(Math.sin(Math.PI * v), 0.47)
      tint
        .copy(skinColor)
        .multiplyScalar(0.78)
        .lerp(dark, 0.29 + 0.71 * dense)
      return point(i * x, y, 0.76 + 0.68 * dense)
    })
    for (let k = 0; k < 12; k++) {
      const t = k / 13
      const offset = Math.cos(seed + k * 7.1) * 0.25
      line(
        k % 4 ? brows : elder ? 0xa99c90 : 0x6b5041,
        [
          browAt(t, -0.44 + offset),
          browAt(t + 0.045, 0.24 + offset),
          browAt(Math.min(0.996, t + 0.086), 0.57 + offset),
        ],
        [0.11, 0.31, 0.05],
        1.42,
      )
    }
    line(
      0x683731,
      [
        [4 * nose, 29.85],
        [6.9 * nose, 30.55],
        [9.6 * nose, 31.2],
        [12.7 * nose, 30.35],
      ],
      [0.26, 1.04, 1.25, 0.23],
      1.53,
    )
    if (!elder) {
      line(
        stained(0x763e31, 0.29),
        [
          [gap - 12, 65],
          [gap - 6, 61.8],
          [gap + 2, 61.14],
          [gap + 9, 62.1],
          [gap + 16, 66],
        ],
        [0.06, 0.31, 0.35, 0.28, 0.06],
        0.51,
      )
      line(
        stained(0x71382f, 0.54),
        [
          [3.8 * nose, 29.62],
          [6.83 * nose, 29.5],
          [9.61 * nose, 29.99],
          [12.42 * nose, 30.48],
        ],
        [0.07, 0.44, 0.55, 0.14],
        1.4,
      )
    }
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
  const mouth = (long ? 23.4 : 25.45) + Math.sin(seed * 0.49) * 2.1
  const lips = (t: number) => {
    const x = mouth * t,
      y = 9.85 + smile * t * t - 0.31 * Math.cos(6.5 * t) + 0.69 * t * Math.sin(seed)
    return { x, y, full: Math.pow(Math.max(0.012, 1 - t * t), 0.88) }
  }
  for (const sign of [-1, 1]) {
    patch(b, 24, 6, false, (u, v, tint) => {
      const t = 2 * u - 1,
        { x, y, full } = lips(t)
      const upper = sign > 0
      const h =
        (upper ? 5.68 - 1.04 * Math.cos(t * 9) : 6.61) * (1 - 0.24 * face.age + 0.16 * Math.sin(seed))
      tint
        .setHex(upper ? stained(0x8b4242, long ? 0.7 : 0.65) : stained(0xb95a54, long ? 0.8 : 0.56))
        .lerp(skinColor, 0.65 * v ** 3)
        .multiplyScalar((0.58 + 0.46 * Math.sin(v * Math.PI) + 0.23 * v) * (0.84 + 0.16 * full))
      return point(
        x,
        y + sign * v * h * full,
        ((upper ? 2.19 : 2.47) * Math.sin(v * 2.97) + 1.58 * (1 - v)) * full + 0.26,
      )
    })
  }
  const seam: V[] = [],
    widths: number[] = []
  for (let j = 0; j <= 16; j++) {
    const { x, y, full } = lips(j / 8 - 1)
    seam.push(point(x, y, 1.88 * full + 0.48))
    widths.push(0.13 + 0.37 * full)
  }
  sweep(b, 0x652f28, seam, widths, 5)
  const span = { start, end: b.vertexCount }
  if (elder || seed === 94 || role === 'commuter' || seed === 20) {
    const frame = elder ? 0x876f50 : 0x413632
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
          x = 33.5 + 25.5 * power(Math.cos(a))
        rim.push(mm(i * x, 71 + (elder ? 15.8 : 18) * power(Math.sin(a)), -105 + 0.0052 * x * x))
      }
      sweep(
        b,
        frame,
        rim,
        rim.map((_, k) => (k < 13 && !elder ? 1.29 : 0.85)),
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
  return { ...face, span }
}

export function eyes(b: Batch, seed: number, role: string) {
  const { front, gap, elder, long } = portraitShape(seed, role)
  const skin = new T.Color(
    role === 'steamer'
      ? 0xe4af88
      : role === 'baker'
        ? 0xc99067
        : [0xd19a71, 0xe9b388, 0xdea780][seed % 3],
  )
  const shade = new T.Color(0xaa6a59)
  const pupils: Span[] = []
  const lashes = new T.Color(0x351f1a)
  for (const i of [-1, 1]) {
    function lid(t: number, f: number) {
      const x = i * (gap + (14.13 + 0.52 * Math.cos(seed)) * t)
      const aperture = Math.max(0.01, 1 - t * t) * (1 - 0.085 * t + 0.042 * Math.sin(Math.PI * t))
      const y =
        ((elder ? -0.11 : 0.78) + 0.75 * Math.sin(seed * 0.31)) * t +
        (f - 0.426) * aperture * ((elder ? 7.72 : long ? 8.97 : 8.58) + 0.94 * Math.sin(seed * 0.27)) -
        0.67 * t * t +
        0.29 * Math.sin(0.72 * seed) * i
      const z = front(x, 72 + y) - 1.01 - aperture * (2.76 + 1.48 * Math.sin(Math.PI * f))
      return mm(x, y, z)
    }
    const start = b.vertexCount
    patch(
      b,
      24,
      8,
      false,
      (u, v, tint) => {
        const t = u * 2 - 1
        tint
          .setRGB(1, 1 - 0.32 * t * t, 1 - 0.42 * t * t)
          .multiplyScalar(1.04 - 0.63 * v * v - 0.21 * t * t)
        return lid(t, v)
      },
      0xffffff,
      (_u, _v, p) => eyeAtlas(p[0] * 1000 - i * (gap - 0.63), p[1] * 1000 - 0.57),
    )
    pupils.push({ start, end: b.vertexCount })
    for (const f of [0, 1]) {
      // Model the eyelid turning out from the wet margin and back into
      // the orbital fold, rather than outlining the eyeball with a tube.
      patch(b, 18, 5, false, (u, v, tint) => {
        const t = u * 2 - 1,
          p = lid(t, f),
          curve = Math.max(0.02, 1 - t * t)
        const x = p[0] * 1e3 + i * (1.8 * t + 0.5) * v
        const y = p[1] * 1e3 + (f ? 5.44 : -5.37) * curve * v
        const far = front(x, y + 72) - 0.23
        const z =
          p[2] * 1e3 * (1 - v) + far * v - (1.23 * Math.sin(Math.PI * v) + 0.5 * (1 - v)) * curve
        tint.copy(skin).lerp(shade, f ? 0.39 : 0.2)
        tint.multiplyScalar(
          f
            ? [0.37, 0.58, 0.9, 0.77, 0.47, 0.6][Math.round(5 * v)]
            : [0.66, 0.92, 0.79, 0.71, 0.68, 0.82][Math.round(5 * v)],
        )
        if (f && v === 0) tint.lerp(lashes, 0.91)
        return mm(x, y, z)
      })
      const edge: V[] = [],
        radii: number[] = []
      for (let j = 0; j <= 16; j++) {
        const t = j / 8 - 1,
          p = lid(t, f)
        p[2] -= 0.00064
        edge.push(p)
        radii.push(0.12 + (f ? (long ? 0.73 : 0.5) : 0.22) * Math.sqrt(1 - t * t))
      }
      sweep(b, f ? 0x40211c : 0xac6952, edge, radii, 4)
    }
  }
  if (!b.bones.length) b.afterMesh = (mesh) => faceAnimation(finishCharacter(mesh, true), pupils, seed)
  return pupils
}
