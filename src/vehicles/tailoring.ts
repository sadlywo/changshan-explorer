import * as T from 'three'
import { type V, Batch } from './geometry'
import { mm, patch, sweep } from './sculpt'

export { finishCharacter } from './fabric'
/** A draped surface through elliptical pattern pieces. Smaller gathers build
 * up where fabric bunches above cuffs, elbows and the waistband. */
export type Section = [number, number, number, number?, number?, number?]
export function drape(b: Batch, color: number, rows: Section[], n = 24, phase = 0, openNeck = false) {
  const colors = rows.map((r) => new T.Color(r[5] ?? color))
  const garment = n >= 30
  patch(b, n, rows.length - 1, true, (u, v, tint) => {
    const j = Math.round(v * (rows.length - 1))
    const [y, w, r, z = 0, fold = 0] = rows[j]
    const a = u * 2 * Math.PI
    const diagonal = a * 3 + y * 39 + phase
    const crease =
      Math.sin(diagonal) * 0.52 + Math.sin(a * 6 - y * 17) * 0.32 + Math.sin(a * 9 + y * 3) * 0.16
    const vertical = Math.cos(5 * a + y * 2.15 + phase)
    const cross = Math.abs(Math.sin(a))
    const offset = garment ? Math.sin(5 * y + phase) * 0.17 : Math.cos(a + phase) * 0.72
    const tension = Math.sin(69 * y + offset + cross * 5.7)
    const pinch = garment ? cross * (1.17 - cross * 0.36) : 0.69
    // Creases fan down from under the arm and bunch up at the cuff.
    const ridge = pinch * (tension - 0.48 * Math.cos(2 * 69 * y + 2 * offset + cross * 11.4))
    const d = fold * (crease + 0.61 * vertical + 1.42 * ridge)
    const shade =
      1 +
      fold * (crease * 24 + vertical * 12 + ridge * 40) -
      (garment ? 0.15 * Math.exp(-(((cross - 0.91) / 0.16) ** 2)) : 0.03) -
      (garment && y > 0.46 ? 0.26 * cross * (1 - Math.exp(-((y - 0.46) * 17))) : 0)
    tint.copy(colors[j]).multiplyScalar(Math.max(0.37, shade) * (j === 0 ? 0.82 : j === 1 ? 0.92 : 1))
    const front = Math.max(0, Math.cos(a))
    const inset = openNeck ? 0.029 * front ** 2 * T.MathUtils.smoothstep(y, 0.51, 0.565) : 0
    // Soft contact shade where the arm meets the side seam.
    const pit = garment ? Math.exp(-(((cross - 0.904) / 0.118) ** 2) - ((y - 0.39) / 0.089) ** 2) : 0
    const chest = garment ? Math.exp(-(((y - 0.388) / 0.092) ** 2)) * front * cross : 0
    tint.multiplyScalar(
      1 -
        0.37 * pit +
        chest * (0.21 * Math.cos(112 * y - 4.7 * cross + phase) + 0.17 * Math.sin(53 * y + 13 * cross)),
    )
    return [
      (w + d) * Math.sin(a),
      y + fold * 0.72 * Math.sin(diagonal) - inset,
      z - (r + d) * Math.cos(a),
    ]
  })
}

export function neck(b: Batch, skin: number) {
  const rings = [
    [0.526, 0.098, 0.076, 0.003],
    [0.546, 0.075, 0.068, 0.005],
    [0.561, 0.062, 0.059, 0.005],
    [0.576, 0.052, 0.052, 0.004],
    [0.594, 0.046, 0.046, 0.004],
    [0.609, 0.044, 0.045, 0.006],
    [0.624, 0.044, 0.046, 0.008],
    [0.637, 0.046, 0.046, 0.009],
    [0.658, 0.054, 0.051, 0.007],
    [0.678, 0.057, 0.054, 0.006],
  ]
  patch(
    b,
    26,
    rings.length - 1,
    true,
    (u, v, tint) => {
      const [y, w, d, z] = rings[Math.round(v * (rings.length - 1))]
      const a = u * Math.PI * 2
      const angle = Math.PI - Math.abs(a - Math.PI)
      const tendon = Math.exp(-(((angle - (0.47 + 0.88 * v)) / 0.27) ** 2))
      const throat = Math.exp(-((angle / 0.465) ** 2))
      const jaw = T.MathUtils.smoothstep(y, 0.572, 0.63)
      const shade =
        0.92 -
        0.36 * jaw -
        0.22 * Math.exp(-(((angle - 0.57) / 0.35) ** 2)) -
        0.25 * Math.max(0, Math.cos(a)) * jaw -
        0.26 * (1 - v) ** 4
      const hollow = 0.19 * Math.exp(-(((y - 0.561) / 0.018) ** 2) - (angle / 0.39) ** 2)
      tint.multiplyScalar(shade + 0.18 * tendon - hollow)
      return [
        (w + 0.0025 * tendon) * Math.sin(a),
        y,
        z - (d + 0.0037 * tendon + 0.0019 * throat) * Math.cos(a),
      ]
    },
    skin,
    (_, v, p) => [(228 + 2120 * (p[0] + 0.3 * p[2])) / 1024, (7 + v * 68) / 512],
  )
}

export function sleeve(
  b: Batch,
  color: number,
  length: number,
  r: number,
  r2: number,
  side: number,
  shoulder = false,
) {
  // Rounded sleeve head smoothly blends into the sleeve itself. The arm IK
  // starts inside it rather than at the tip of a visible ball joint.
  const small = r < 0.056
  drape(
    b,
    color,
    [
      [-r * (shoulder ? 1.1 : 0.88), 0.0002, 0.0002],
      [-r * (shoulder ? 1.02 : 0.86), r * 0.19, r * 0.19],
      [-r * (shoulder ? 0.83 : 0.74), r * (shoulder ? 0.44 : 0.57), r * 0.6],
      [-r * 0.48, r * (shoulder ? 0.69 : 0.85), r * 0.88, 0, 0.001],
      [0, r * (shoulder ? 0.87 : 0.983), r, 0, 0.001],
      [length * 0.18, r * (shoulder ? 1 : 1.05), r * 1.07, 0, shoulder ? 0.0025 : 0.0012],
      [length * 0.32, r * 0.97 + r2 * 0.05, r * 0.97 + r2 * 0.06, 0, 0.003],
      [length * 0.48, r * 0.71 + r2 * 0.28, r * 0.68 + r2 * 0.32, 0, 0.002],
      [length * 0.58, r * 0.45 + r2 * 0.55, r * 0.47 + r2 * 0.53, 0, 0.004],
      [length * 0.63, r * 0.42 + r2 * 0.5, r * 0.42 + r2 * 0.5, 0, 0.005],
      [length * 0.68, r * 0.37 + r2 * 0.65, r * 0.37 + r2 * 0.68, 0, 0.003],
      [length * 0.75, r2 * 1.06, r2 * 1.09, 0, 0.003],
      [length * 0.8, r2 * 1.13, r2 * 1.15, 0, 0.005],
      [length * 0.842, r2 * 0.99, r2, 0, 0.003],
      [length * 0.884, r2 * 1.13, r2 * 1.12, 0, 0.004],
      [length * 0.926, r2 * 1.06, r2 * 1.09, 0, 0.003],
      [length, r2, r2],
      [length + 0.003, r2 * 0.57, r2 * 0.57],
    ],
    small ? 14 : 16,
    side * 0.61,
  )
}

// Pivot at the axis of an object in the fist. Local +Y goes to the wrist,
// -Z is the index-finger side. Each finger bends at its own two knuckles.
export function handModel(b: Batch, skin: number, side: number, grip: boolean) {
  const i = side
  const skinColor = new T.Color(skin)
  const knuckle = skinColor.clone().lerp(new T.Color(0xab604d), 0.25).getHex()
  const nail = skinColor.clone().lerp(new T.Color(0xfdd6b7), 0.35).getHex()
  const palm = grip ? 19 : 5
  const p = (x: number, y: number, z: number): V => mm(i * x, y, z)
  const sections = [
    [-20, palm, 10, 32],
    [-12, palm + 3, 15, 38],
    [-2, palm + 4, 16, 40],
    [14, palm, 18, 41],
    [29, palm * 0.66, 20, 37],
    [44, palm * 0.32, 19, 32],
    [58, palm * 0.12, 21, 30],
    [74, 0, 22, 27],
  ]
  patch(
    b,
    16,
    sections.length - 1,
    true,
    (u, v, tint) => {
      const [y, x, w, d] = sections[Math.round(v * (sections.length - 1))]
      const a = u * Math.PI * 2
      tint.multiplyScalar(0.88 + 0.11 * v - 0.046 * Math.cos(a * 4))
      return p(x + w * Math.sin(a), y, -d * Math.cos(a))
    },
    skin,
  )
  for (let k = 0; k < 4; k++) {
    const z = (k - 1.46) * 18.1
    const scale = [0.96, 1, 0.958, 0.77][k]
    const radius = [9.65, 9.8, 9.6, 8.7][k]
    const at = (x: number, y: number, dz = 0) => p(x, -7 + y * scale, z + dz * (k - 1))
    const joints = grip
      ? [
          at(22, 14),
          at(26, -5),
          at(22, -17),
          at(12, -24),
          at(-2, -26),
          at(-13, -23),
          at(-22, -15),
          at(-25, -7),
          at(-25, -3),
        ]
      : [
          at(9, 13),
          at(13, -8),
          at(11, -23, 0.57),
          at(8, -36, 0.9),
          at(3, -49, 1.4),
          at(-3, -60, 2),
          at(-9, -66, 2.4),
          at(-12, -69, 2.4),
          at(-13, -70, 2.4),
        ]
    sweep(
      b,
      k % 2 ? skin : knuckle,
      joints,
      [1.03, 1.07, 0.94, 0.93, 0.88, 0.85, 0.76, 0.61, 0.08].map((r) => r * radius),
      7,
    )
    const pad = grip ? at(-28, -11) : at(-8, -70, 2.3)
    b.oval(
      nail,
      pad,
      mm(grip ? 1.65 : 6.6, grip ? 6.5 : 1.62, 4.5),
      [0, 0, i * (grip ? 0.31 : -0.6)],
      6,
    )
  }
  const thumb = grip
    ? [p(7, 36, -17), p(-8, 23, -27), p(-22, 15, -29), p(-31, 6, -23), p(-34, 0, -11), p(-32, -4, -5)]
    : [
        p(2, 36, -17),
        p(-10, 21, -32),
        p(-20, 6, -43),
        p(-23, -11, -47),
        p(-21, -23, -47),
        p(-19, -28, -43),
      ]
  sweep(b, skin, thumb, [13, 16, 14, 11.5, 10, 0.68], 8)
  b.oval(nail, grip ? p(-40, 1, -12) : p(-29, -19, -47), mm(2.1, 6.4, 5.6), undefined, 6)
}
