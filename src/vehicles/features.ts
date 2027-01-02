import * as T from 'three'
import { Batch, type V } from './geometry'
import { complexion, eyeAtlas, finishCharacter, skinTone, lipAtlas, roots } from './fabric'
import { faceAnimation, type Span } from './expression'
import { mm, patch, sweep } from './sculpt'

// Jaw through crown. Height, half width, depth radius, sagittal offset and
// cheek flattening in the local space of the head. Eyes pivot at 72 mm.
const skull = [
  [-34, 6, 10, -55, 0],
  [-31, 20, 24, -50, 0.09],
  [-25, 31.42, 41, -40, 0.18],
  [-17, 40.5, 54, -31, 0.23],
  [-10, 46.78, 62, -23, 0.26],
  [-4, 51, 70, -16, 0.28],
  [5, 56.35, 77, -12, 0.27],
  [12, 58.98, 80, -11, 0.27],
  [22, 62.46, 84, -6, 0.29],
  [33, 66.5, 87, -2, 0.36],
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
  const width = (long ? -1.61 : elder ? 2.1 : 1.3) + 3.1 * Math.sin(seed * 1.52)
  const nose = (long ? 0.85 : 1.02) + 0.089 * Math.cos(seed)
  const jaw = (long ? -2.64 : 1.48) + 2.09 * Math.cos(seed * 0.47)
  const fullness = Math.sin(seed * 1.15) + (long ? 0.91 : 0)
  const age = elder ? 1 : role === 'baker' ? 0.56 : (1 + Math.sin(seed * 0.73)) * 0.16
  const cap = ['steamer', 'baker', 'courier', 'cleaner'].includes(role)
  const gap = 31.4 + Math.sin(seed * 0.63) * 1.92
  const lipsWidth = (long ? 23.24 : 25.15) + Math.sin(seed * 0.49) * 1.74
  const chin = Math.sin(seed * 0.88) * 1.67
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
      (1.71 * fullness + 1.34 * age) * Math.exp(-sq((y - 24) / 28)) +
      chin * Math.exp(-sq((y + 19) / 11))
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
    const wing = bump(12.7 * nose, 34.67, 5.9 * nose, 6.11)
    const furrow = bump(17.5 * nose - 0.182 * (y - 34), 34.9, 2.4, 5.1)
    const nostril = bump(8.75 * nose, 30.8, 4.58, 2.59)
    const tip = bump(0, 37.9, 12.06 * nose, 9.13)
    const fold = bump(18.2 + (30 - y) * 0.43, 21, 3.8, 12.6)
    const nasal = bump(0, 54, 10.1 * nose, 26.3)
    const bag = bump(gap, 62 + 0.14 * (x - gap), 13, 4.6)
    const philtrum = bump(4.2, 21, 3.8, 6.75)
    const pad = bump(19, 27, 11, 13)
    const canthus = bump(gap - 13, 71, 5.4, 3.6)
    const corner = bump(lipsWidth + 1, 10.46 + smile, 4.6, 4.2)
    const crease = bump(gap + 1, 77 - 0.015 * sq(x - gap), 16, 2.14)
    const lobe = bump(6, 6.2, 8.9, 5.1)
    if (tint) {
      const shadow =
        0.298 * orbital +
        0.164 * canthus +
        0.196 * crease +
        0.56 * nostril +
        0.21 * furrow +
        (0.173 + age * 0.097) * bag +
        (long ? 0.04 : 0.093) * hollow +
        0.092 * bump(37, 61, 18, 6) +
        0.35 * bump(0, 27, 15, 4) +
        0.23 * bump(0, -1, 17, 4) +
        0.28 * corner +
        0.11 * bump(14.2, 44.5, 9, 22) +
        0.14 * bump(17, 84, 14, 5) +
        0.21 * bump(49, 103, 33, 25) +
        (0.102 + age * 0.148) * fold +
        age * 0.13 * bump(gap, 58, 21, 5) +
        (cap
          ? 0.4 * bump(18, 120, 89, 27)
          : 0.29 * bump(45, 123, 33, 18) + 0.17 * bump(19, long ? 119 : 128, 41, 14))
      const blood =
        (long ? 0.156 : 0.118) * cheek +
        0.176 * tip +
        0.15 * wing +
        0.03 * philtrum +
        0.09 * orbital +
        0.128 * bump(0, 10, 23, 9) +
        0.067 * canthus
      const stubble = long
        ? 0
        : (0.21 + 0.076 * Math.sin(seed * 0.7)) * (bump(25, -6, 49, 21) + 0.52 * bump(9, 21, 17, 6))
      tint.setRGB(
        1 - shadow - stubble,
        1 - shadow - blood - stubble * 0.8,
        1 - shadow - blood * 0.9 - stubble * 0.39,
      )
      tint.multiplyScalar(
        1 +
          0.048 * brow +
          0.055 * cheek +
          0.05 * lobe -
          0.16 * bump(58, 79, 12, 23) -
          0.52 * bump(20, -28, 48, 10) -
          0.1 * bump(30, 130, 42, 14),
      )
      tint.r = Math.max(0.09, tint.r)
      tint.g = Math.max(0.07, tint.g)
      tint.b = Math.max(0.075, tint.b)
    }
    // The nose shares the cheek surface. Keep the alar crease, philtrum,
    // orbital rim and nasolabial fold continuous in three-quarter view.
    return (
      (10.11 * tip +
        9.62 * wing +
        13.6 * nasal +
        3.31 * bump(0, 32.37, 6.48, 5.95) +
        3.32 * bump(0, 78, 10, 14) -
        1.91 * nostril -
        0.81 * furrow -
        1.7 * bump(14.5 * nose, 29.8, 4.5, 2.5)) *
        nose +
      (long ? 2.88 : 4.05) * brow -
      5.15 * orbital +
      (3.43 + 0.53 * fullness) * cheek -
      (1.53 + 2.41 * age - 0.46 * fullness) * hollow +
      1.3 * bump(57, 18, 12, 21) +
      (elder ? 1.88 : 1.06) * bag +
      1.41 * philtrum +
      1.11 * pad +
      0.66 * lobe -
      0.86 * corner +
      (2.11 + 1.26 * Math.cos(seed * 1.35)) * bump(0, -17, 19, 10) -
      1.3 * bump(0, -2, 14, 3.7) +
      1.09 * bump(0, 9, 21, 10.6) -
      (0.86 + 1.36 * age) * fold
    )
  }
  const front = (x: number, y: number) => {
    const { w, r, z, flat } = profile(y),
      t = Math.sqrt(Math.max(0, 1 - sq(x / w)))
    return z - r * t * (1 + flat * (1 - t)) - relief(x, y)
  }
  return { elder, long, width, gap, nose, smile, profile, front, relief, age, lipsWidth }
}
// One cut guides the roots, temple wisps and soft occlusion on the skin.
// Angle zero is the middle of the forehead, PI the nape.
function hairstyle(seed: number, role: string, elder: boolean, long: boolean) {
  const part = seed % 2 ? 1 : -1
  const tied = role === 'steamer' || seed % 2 === 0 || role === 'clerk'
  const cropped = !long && !elder && seed % 2 !== 0
  const parting = part * (long ? (tied ? 0.27 : 0.49) : cropped ? 0.45 : 0.62)
  const soft = (v: number) => Math.exp(-v * v)
  const hairline = (a: number) => {
    const f = Math.cos(a)
    const rise = soft((a + parting) / 0.235)
    const sweep = soft((a - 0.32 * part) / 0.55)
    const peak =
      (long ? (tied ? 136 : 127) : elder ? 150 : cropped ? 134 : 126) +
      (long ? 6.5 : 4) * rise -
      (long ? (tied ? 12 : 17) : elder ? 3 : 11) * sweep +
      (long ? -12 : elder ? 10 : 8) * soft((f - 0.68) / 0.23) +
      1.62 * Math.sin(5.4 * a + 0.46 * seed) +
      1.16 * Math.cos(12 * a + seed)
    const temple = soft((f - 0.295) / 0.205)
    const sideburn = soft((f - 0.241) / 0.092)
    const blend = T.MathUtils.smoothstep(f, 0.05, 0.69)
    const nape = 4 + 5.6 * Math.cos(4 * a + seed) * soft((f + 0.93) / 0.18)
    return (
      Math.max(nape, 82 + 107 * f) * (1 - blend) +
      peak * blend -
      (long ? 45 : 38) * temple -
      (elder ? 6 : long ? 9 : 12) * sideburn
    )
  }
  return { part, tied, cropped, parting, hairline }
}

const heights = [
  -34, -31, -28, -25, -21, -17, -14, -10, -5, -2, 1, 5, 9, 12, 15, 19, 23, 26, 28, 30, 32, 34, 36, 38,
  40, 43, 47, 51, 55, 59, 63, 66, 69, 72, 75, 78, 81, 85, 88, 92, 97, 102, 109, 119, 133, 148, 163, 176,
  187, 192,
]
export function features(b: Batch, seed: number, role: string, skin: number) {
  const start = b.vertexCount
  const face = portraitShape(seed, role)
  const { elder, long, gap, nose, front, smile } = face
  const style = hairstyle(seed, role, elder, long)
  const skinColor = new T.Color(skin)
  const stained = (color: number, t: number) => skinColor.clone().lerp(new T.Color(color), t).getHex()
  const rose = stained(0x7f3631, 0.56)
  const point = (x: number, y: number, rise = 0) => mm(x, y, front(x, y) - rise)
  patch(
    b,
    68,
    heights.length - 1,
    true,
    (u, v, tint) => {
      const y = heights[Math.round(v * (heights.length - 1))]
      const { w, r, z, flat } = face.profile(y)
      const a = u * 2 * Math.PI
      // Concentrate samples around the nose and use fewer on the occiput.
      const angle = a - 0.56 * Math.sin(a) + 0.049 * Math.sin(a) * (1 - Math.cos(a)),
        x = w * Math.sin(angle),
        t = Math.cos(angle)
      // Fade the shade beneath the chin into the nape at the jaw hinge.
      const flesh = t > 0 ? face.relief(x, y, tint) : 0
      const under = Math.exp(-sq((y + 12) / 28)) * (1 - T.MathUtils.smoothstep(t, -0.29, 0.51))
      const hairStart = style.hairline(angle > Math.PI ? angle - 2 * Math.PI : angle)
      tint.multiplyScalar(
        (1 - 0.39 * under) * (1 - 0.49 * T.MathUtils.smoothstep(y - hairStart, -16, 3)),
      )
      return mm(x, y, z - r * t * (1 + flat * (1 - Math.abs(t))) - flesh)
    },
    skin,
    complexion,
  )
  for (const i of [-1, 1]) {
    const ear = (a: number, y: number, z: number) => mm(i * (face.width + a), y, z)
    // A continuous bowl, antihelix, scapha and curled helix seen in profile.
    // The asymmetric cross section joins the jaw below the earlobe.
    const folds = [
      [0.018, 72, 0.62],
      [0.22, 74, 0.63],
      [0.42, 80, 0.96],
      [0.56, 78, 0.74],
      [0.65, 79, 0.83],
      [0.78, 84, 1.03],
      [0.936, 81, 0.87],
      [0.794, 74, 0.78],
      [0.58, 59, 0.52],
    ]
    const tissue = new T.Color(rose)
    patch(b, 20, folds.length - 1, true, (u, v, tint) => {
      const a = u * 2 * Math.PI,
        [radius, side, shade] = folds[Math.round(v * (folds.length - 1))]
      const top = Math.cos(a) * radius,
        back = Math.sin(a) * radius
      const lobe = Math.exp(-sq((top + 0.76) / 0.31))
      const hollow = Math.exp(-sq((back + 0.24) / 0.31) - sq((top + 0.11) / 0.24))
      tint
        .copy(skinColor)
        .lerp(tissue, 0.12 + 0.38 * (1 - v) + 0.42 * hollow)
        .multiplyScalar(shade - 0.3 * hollow)
      return ear(
        side + 5.1 * back - 4.83 * lobe + 1.89 * top,
        60 + (elder ? 31 : 29) * top + 1.37 * back - lobe * (3.56 - 0.28 * Math.max(0, side - 77)),
        -2 + 3.6 * top + back * (14.9 + 3.4 * top),
      )
    })
    b.oval(stained(0x903b28, 0.17), ear(75, 55, -11), mm(2.61, 5.02, 3.2), [0.28, i * 0.41, 0], 7)
    if (long) b.oval(0xd8b27b, ear(76.7, 39.6, -8.6), mm(3, 3.3, 3), undefined, 7)
    const line = (color: number, coords: number[][], widths: number[], raise = 0.65) =>
      sweep(
        b,
        color,
        coords.map(([x, y]) => point(i * x, y, raise)),
        widths,
        5,
      )
    const brows = elder ? 0x685952 : long ? 0x49322c : 0x382722
    const arch = (elder ? -1.37 : long ? 1.23 : -0.85) + Math.cos(seed * 0.89) * 1.83
    const browAt = (t: number, v: number) => {
      const x = gap - 18.12 + (42.14 + Math.sin(seed) * 2.65) * t
      const shape =
        (2.22 + Math.cos(seed * 0.46)) * Math.sin(Math.PI * t) -
        0.03 * Math.cos(Math.PI * t) +
        0.86 * Math.sin(4.4 * t)
      const peak =
        88.4 + shape + arch + 0.78 * i * Math.sin(seed) + 1.28 * Math.sin(seed + t * 3) - 2.8 * t ** 4
      const thick =
        (long ? 6.56 : 8.24) *
        Math.pow(Math.max(0.002, Math.sin(t * Math.PI)), 0.32 + 0.29 * t) *
        (1.14 - 0.54 * t)
      return [x, peak + thick * v]
    }
    // A narrow lash shadow stays on the skin as the lid covers the iris.
    const corners: number[][] = []
    const weights: number[] = []
    for (let j = 0; j <= 14; j++) {
      const t = (j - 7) / 7
      const y = b.bones.length ? 70.06 : 72
      corners.push([gap + 13.6 * t, y + t * 0.89 + t * t * 0.91])
      weights.push(0.12 + 0.73 * (1 - t * t))
    }
    line(0x5b3629, corners, weights, 0.81)
    const dark = new T.Color(brows)
    patch(
      b,
      18,
      5,
      false,
      (u, v, tint) => {
        const [x, y] = browAt(u, v - 0.5)
        const dense =
          (0.37 + 0.58 * Math.sin(Math.PI * u) ** 0.53) * Math.pow(Math.sin(Math.PI * v), 0.73)
        tint
          .copy(skinColor)
          .multiplyScalar(1.29)
          .lerp(dark, 0.091 + 0.9 * dense)
        return point(i * x, y, 0.41 + 0.66 * dense)
      },
      0xffffff,
      (u, v) => {
        // Comb toward the temple. Reuse the sparse tips from the hair tile
        // so neither edge of the brow has an opaque painted outline.
        const density = Math.sin(Math.PI * v) ** 0.77 * Math.sin(Math.PI * u) ** 0.17
        return roots(0.071 + 0.12 * u - 0.019 * v, 0.019 + 0.084 * density)
      },
    )
    for (let k = 0; k < 21; k++) {
      const t = (k + 0.26 * Math.cos(seed + 7 * k) + 0.28) / 23
      const offset = Math.cos(seed + k * 7.1) * 0.137
      line(
        k % 4 ? brows : elder ? 0xa99c90 : 0x6b5041,
        [
          browAt(t, -0.34 + offset),
          browAt(t + 0.041, 0.17 + offset),
          browAt(Math.min(0.996, t + 0.081), 0.443 + offset),
        ],
        [0.054, 0.158, 0.025],
        1.05,
      )
    }
    // The inner sill turns out into the alar rim. Follow the curvature of
    // the cheek, allowing the tip to occlude the septum in profile.
    const cavity = new T.Color(0x351b1b)
    const rim = new T.Color(stained(0x793b30, 0.46))
    patch(b, 16, 4, true, (u, v, tint) => {
      const n = Math.round(4 * v)
      const a = u * 2 * Math.PI
      const radius = [0.016, 0.64, 0.82, 1.01, 1.4][n]
      const across = radius * Math.cos(a),
        up = radius * Math.sin(a)
      const x = (8.71 + 4.15 * across) * nose
      const y = 30.76 + 0.39 * across - 0.41 * across ** 2 + (1.24 + 0.33 * across) * up
      tint
        .copy(cavity)
        .lerp(rim, [0, 0.07, 0.28, 0.81, 1][n])
        .multiplyScalar(1 - 0.14 * up - 0.43 * Math.abs(v - 0.46))
      return point(i * x, y, [0.83, 1.02, 1.23, 1.31, -0.09][n])
    })
    if (elder) {
      // A shallow crease with a lit lower bank, fading into the same cheek
      // texture on both sides. The nasolabial fold runs vertically.
      const wrinkle = (
        width: number,
        depth: number,
        curve: (u: number) => [number, number],
        vertical = false,
      ) => {
        patch(
          b,
          14,
          4,
          false,
          (u, v, tint) => {
            const [x, y] = curve(u)
            const fade = Math.sin(Math.PI * u) ** 0.65
            const d = (2 * v - 1) * width * (0.11 + 0.89 * fade)
            const px = i * (x + (vertical ? d : 0)),
              py = y + (vertical ? 0 : d)
            face.relief(px, py, tint)
            const n = Math.round(4 * v)
            tint.multiplyScalar(1 + fade * depth * [0, 0.13, -0.52, -0.21, 0][n])
            return point(
              px,
              py,
              (vertical ? 0.57 : 0.39) + fade * depth * [0, 0.123, -0.035, 0.018, 0][n],
            )
          },
          skin,
          complexion,
        )
      }
      wrinkle(2.4, 0.79, (t) => [17.2 + 12.6 * t + 2.14 * Math.sin(3.12 * t), 31.1 - 28.5 * t], true)
      wrinkle(2.27, 0.76, (t) => [16.6 + 32 * t, 63.5 - 5.46 * Math.sin(3.16 * t) + 1.64 * t])
      for (const k of [-1, 0, 1])
        wrinkle(1.04, 0.71, (t) => [
          45 + 11.7 * t,
          70 + 1.36 * k + (4.8 * k - 1.53) * t + 0.28 * Math.sin(k + 5 * t),
        ])
      for (let j = 0; j < 2; j++)
        wrinkle(1.88, 0.5, (t) => [
          44 * t,
          109 + 7.7 * j + 0.69 * Math.cos(seed + t * 6 + j) + 0.247 * Math.sin(t * 13.2),
        ])
    }
  }
  const halfWidth = face.lipsWidth
  const lipColor = [
    new T.Color(stained(0xb75452, long ? 0.72 : 0.52)),
    new T.Color(stained(0x8c4241, long ? 0.69 : 0.56)),
  ]
  const closure = new T.Color(stained(0x5d2426, 0.948))
  const columns = 24,
    rings = 6
  const lower = b.vertexCount
  const seam = (t: number) =>
    9.76 +
    0.61 * smile * t * t -
    0.21 * Math.cos(6.2 * t) * Math.exp(-sq(t / 0.57)) +
    0.24 * t * Math.sin(seed)
  const shape = (t: number) => Math.max(0.001, 1 - t * t) ** 0.75
  for (const sign of [-1, 1]) {
    const upper = sign > 0
    patch(
      b,
      columns,
      rings,
      false,
      (u, v, tint) => {
        const t = 2 * u - 1,
          x = halfWidth * t
        const full = shape(t),
          y = seam(t)
        const bow = Math.exp(-sq((Math.abs(t) - 0.28) / 0.204))
        const h = (upper ? 4.34 + 0.85 * bow : 6.84) * (1 - 0.23 * face.age + 0.082 * Math.sin(seed))
        const crest = Math.sin(Math.PI * v)
        tint
          .copy(lipColor[upper ? 1 : 0])
          .lerp(skinColor, 0.91 * v ** 1.29 + 0.38 * t ** 4 * (1 - v))
          .multiplyScalar((0.83 + 0.16 * full) * (0.78 + 0.25 * crest))
          .lerp(closure, Math.exp(-sq(v / 0.113)) * 0.91)
        const rise =
          ((upper ? 1.09 : 1.32) * crest + 1.31 * (1 - v)) * full - 0.44 * v ** 3 - 0.13 * t ** 6
        return point(x, y + sign * (v * h + 0.069) * full, rise + 0.21)
      },
      0xffffff,
      lipAtlas,
    )
  }
  const upper = lower + (rings + 1) * (columns + 1)
  const inside = b.vertexCount
  // The corners of the mouth are shared by both margins. An inner fold
  // bridges them and stays just behind the lip line as the jaw opens.
  const inner = new T.Color(0x33181a),
    wet = new T.Color(0x783b37),
    bounce = new T.Color(0xb28d76)
  patch(b, columns, 4, false, (u, v, tint) => {
    const t = 2 * u - 1,
      full = shape(t)
    tint
      .copy(inner)
      .lerp(wet, 0.06 + 0.57 * (1 - v) ** 3 + 0.14 * Math.abs(t))
      .lerp(bounce, 0.32 * Math.exp(-sq(t / 0.446) - sq((v - 0.75) / 0.16)))
    return point(halfWidth * t, seam(t) + (v - 0.5) * 0.158 * full, 0.21 + 1.13 * full)
  })
  const span = { start, end: b.vertexCount, lower, upper, inside, columns, rings, halfWidth }
  if (elder || seed === 94 || role === 'commuter' || seed === 20) {
    const frame = elder ? 0x82694b : 0x483537
    sweep(
      b,
      frame,
      [mm(-12, 79, -103), mm(-5, 82, -106), mm(5, 82, -106), mm(12, 79, -103)],
      [1.2, 1, 1, 1.2],
    )
    for (const i of [-1, 1]) {
      const power = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), elder ? 0.72 : 0.91)
      // The thin lower wire continues into wider, dark acetate brow
      // pieces. Fit the temples above the helix and curve around the cheek.
      for (const sign of [1, -1]) {
        const rim: V[] = []
        const diameters: number[] = []
        for (let k = 0; k <= 16; k++) {
          const a = (Math.PI * k) / 16,
            c = power(Math.cos(a)),
            s = sign * power(Math.sin(a))
          const x = 33.5 + 25.65 * c + s * (1.48 + 0.87 * c)
          const h = elder ? 14.8 : 17.93
          rim.push(mm(i * x, 71.7 + h * s + c * 1.69, -105.1 + 0.00506 * x * x - 0.41 * s))
          diameters.push(0.64 + (elder ? 0.16 : sign > 0 ? 0.68 : 0.09) + 0.13 * c)
        }
        sweep(b, sign > 0 ? frame : elder ? 0xa58860 : 0x9e7661, rim, diameters, 5)
      }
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
        [1.34, 1.56, 1.36, 1.9, 1.1],
      )
      b.oval(0xb19b75, mm(i * 60, 80, -88), mm(1.8, 1.16, 1.7), undefined, 6)
    }
  }
  return { ...face, span, style }
}

export function eyes(b: Batch, seed: number, role: string) {
  const { front, gap, elder, long } = portraitShape(seed, role)
  const skin = new T.Color(skinTone(seed, role))
  const shade = new T.Color(0x925043)
  const pupils: Span[] = []
  const lashes = new T.Color(0x351f1a)
  for (const i of [-1, 1]) {
    function lid(t: number, f: number) {
      const x = i * (gap + (14.27 + 0.46 * Math.cos(seed)) * t)
      const aperture =
        Math.max(0.01, 1 - t * t) ** 0.742 * (1 - 0.069 * t + 0.032 * Math.sin(Math.PI * t))
      const y =
        ((elder ? -0.11 : 0.78) + 0.75 * Math.sin(seed * 0.31)) * t +
        (f - 0.452) * aperture * ((elder ? 7.4 : long ? 8.06 : 7.84) + 0.94 * Math.sin(seed * 0.27)) -
        0.43 * t * t +
        0.29 * Math.sin(0.72 * seed) * i
      const z = front(x, 72 + y) - 1.01 - aperture * (2.69 + 1.46 * Math.sin(Math.PI * f))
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
          .setRGB(1, 1 - 0.44 * t * t - 0.19 * (1 - u) ** 8, 1 - 0.49 * t * t - 0.2 * (1 - u) ** 8)
          .multiplyScalar(0.952 - 0.54 * v ** 2.7 - 0.29 * t * t)
          .lerp(shade, 0.67 * (1 - u) ** 12)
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
        const y = p[1] * 1e3 + (f ? 6.12 : -4.15) * curve * v
        const far = front(x, y + 72) + 0.64
        const z =
          p[2] * 1e3 * (1 - v) + far * v - (0.96 * Math.sin(Math.PI * v) + 0.41 * (1 - v)) * curve
        tint.copy(skin).lerp(shade, f ? 0.34 : 0.19)
        tint.multiplyScalar(
          f
            ? [0.17, 0.38, 0.71, 0.69, 0.55, 0.78][Math.round(5 * v)]
            : [0.76, 0.851, 0.787, 0.744, 0.78, 0.84][Math.round(5 * v)],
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
        radii.push(0.12 + (f ? (long ? 0.65 : 0.49) : 0.22) * Math.sqrt(1 - t * t))
      }
      sweep(b, f ? 0x40211c : 0xac6952, edge, radii, 4)
      if (f)
        for (let k = 0; k < 15; k++) {
          const t = -0.67 + (1.59 * (k + 0.19 * Math.cos(k * 7 + seed))) / 14
          const a = lid(t, 1)
          const reach =
            (long ? 1.62 : 1.11) * (0.93 + 0.29 * Math.cos(seed + k * 11.7)) * (1 - 0.5 * t * t)
          a[2] -= 0.00068
          const path = [0, 0.55, 1].map((v) =>
            mm(
              a[0] * 1000 + i * (t + 0.3) * v * reach,
              a[1] * 1000 + 0.1 + v * v * reach,
              a[2] * 1000 - 2.35 * v * reach,
            ),
          )
          sweep(b, 0x3f2924, path, [0.18, 0.12, 0.024], 3)
        }
    }
  }
  if (!b.bones.length) b.afterMesh = (mesh) => faceAnimation(finishCharacter(mesh, true), pupils, seed)
  return pupils
}
