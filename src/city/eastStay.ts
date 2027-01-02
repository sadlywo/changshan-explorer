import * as T from 'three'
import type { Batch } from '../world/batch'
import { sign } from '../world/materials'
import { clearPane, lit } from './baimaGlass'
import { rail, skin, surface, type LocalBox } from './landmarkShapes'
import { stairEnd, stairStart, stairX, guestFront, deck, guestDeck, run, rest } from './eastFloor'
import { twinRoom } from './eastGuest'
import { circuit, hotelHeader, glassTint } from './eastSigns'

const dark = '#242431',
  gold = '#94785f',
  gray = '#555260'
const electric = new T.MeshStandardMaterial({
  color: '#6e72ff',
  emissive: '#6359ff',
  emissiveIntensity: 1.15,
})
export const stayBoxes: LocalBox[] = [
  [-3.05, 5.421, 4.158, 0.32, 4.873],
  [3.05, 5.421, 4.158, 0.32, 4.873],
  [stairX, (stairStart + stairEnd) * 0.5, 0.164, stairStart - stairEnd, 8.36],
  [1.073, guestFront, 8.238, 0.182, 8.35],
  [0.198, 2.387, 3.72, 0.756, 1.258],
  [4.467, 2.791, 1.047, 2.718, 1.048],
  [-2.406, -1.209, 1.082, 3.431, 7.038],
  [3.821, -1.211, 2.563, 3.228, 6.37],
  ...[-1.963, -0.33].map((z): LocalBox => [-1.088, z, 0.884, 0.804, 6.419]),
]
function entrance(b: Batch) {
  b.box(0, 4.156, 5.526, 10.603, 1.963, 0.684, gray)
  b.panel(0, 4.158, 5.885, 10.395, 1.893, hotelHeader)
  for (const y of [3.214, 5.112]) b.box(0, y, 5.862, 10.63, 0.088, 0.179, dark)
  b.box(0, 3.094, 5.531, 10.49, 0.231, 0.428, dark)
  b.box(0, 2.951, 5.688, 4.024, 0.314, 0.719, gold)
  b.box(0, 2.975, 6.055, 3.821, 0.034, 0.039, lit)
  b.box(0, 3.101, 5.876, 3.633, 0.046, 0.032, lit)
  for (const s of [-1, 1]) {
    b.panel(s * 3.537, 1.666, 5.452, 2.953, 2.461, glassTint)
    b.box(3.537 * s, 1.556, 5.422, 3.063, 2.824, 0.037, clearPane)
    b.box(3.545 * s, 0.298, 5.451, 3.071, 0.388, 0.297, gray)
    for (const x of [1.007, 5.015]) b.box(s * x, 1.527, 5.422, 0.076, 2.845, 0.179, dark)
    b.box(1.914 * s, 1.552, 5.698, 0.306, 2.911, 0.738, gold)
    b.box(1.846 * s, 1.552, 6.072, 0.032, 2.836, 0.036, lit)
    // Sliding door leaves parked against the fixed sidelights.
    b.box(1.421 * s, 1.477, 5.359, 0.823, 2.647, 0.046, clearPane)
    b.box(1.145 * s, 1.371, 5.414, 0.032, 0.541, 0.046, gray)
    b.box(s * 1.423, 0.189, 5.359, 0.818, 0.061, 0.111, dark)
    b.box(s * 3.677, 1.68, 5.447, 0.023, 2.508, 0.019, '#8d8f93')
    b.pole(s * 3.463, 2.974, 5.658, 0.141, 0.032, lit)
    b.box(3.626 + 1.107 * s, 1.538, 5.345, 0.033, 2.12, 0.023, lit, 0, 0, -s * 0.164)
  }
  for (let i = 0; i < 64; i++)
    b.pole(-5.217 + 0.166 * i, 5.149, 5.716, 0.081, 0.638, gray, Math.PI / 2 + 0.071)
  b.box(0, 0.174, 5.485, 1.941, 0.037, 0.271, gray)
  b.box(0, 0.167, 4.976, 1.917, 0.018, 0.704, dark)
}
function flight(b: Batch) {
  const rise = (guestDeck - deck) / 2,
    n = 13,
    step = run / n
  for (let j = 0; j < 2; j++) {
    const z = stairStart - (run + rest) * j,
      y = deck + rise * j
    for (let i = 0; i < n; i++) {
      const t = z - step * i,
        h = y + ((i + 1) * rise) / n
      b.box(
        -4.124,
        (h + deck) * 0.5,
        t - step / 2,
        2.054,
        h - deck,
        step + 0.002,
        i % 2 ? '#5a585e' : '#595c63',
      )
      b.box(-4.124, h - 0.018, t - 0.018, 2.067, 0.037, 0.087, dark)
      b.box(-4.124, h - 0.046, t + 0.009, 1.903, 0.026, 0.038, lit)
      b.box(-4.124, h + 0.001, t - 0.096, 1.907, 0.005, 0.011, '#afadb4')
    }
    for (const x of [-4.987, -3.182]) {
      rail(b, [x, y + 1.038, z], [x, y + rise + 1.038, z - run], 0.083, dark)
      rail(b, [x, y + 0.751, z], [x, y + rise + 0.751, z - run], 0.029, '#959397')
      if (!j) b.box(x, y + rise + 1.038, z - run - rest / 2, 0.083, 0.083, rest, dark)
      for (let i = 0; i <= 4; i++)
        b.pole(x, y + 0.527 + (rise * i) / 4, z - (i * run) / 4, 0.049, 1.027, dark)
    }
  }
  b.box(-4.132, deck + rise / 2, stairStart - run - rest / 2, 2.054, rise, rest + 0.002, gray)
  b.box(-4.117, guestDeck / 2, (stairEnd - 5.467) / 2, 2.143, guestDeck, stairEnd + 5.467, '#ae9880')
  // Solid stair flank on the upper flight. Leave the landing open into the room.
  b.box(stairX, 4.136, (stairEnd + guestFront) / 2, 0.164, 8.272, guestFront - stairEnd, '#c7c4c1')
  b.box(stairX, 1.439, (guestFront + stairStart) / 2, 0.144, 2.863, stairStart - guestFront, clearPane)
  for (const z of [guestFront, stairStart]) b.box(stairX, 1.439, z, 0.146, 2.876, 0.079, dark)
  for (const t of [-5.323, -3.546]) b.box(stairX, 6.144, t, 0.217, 2.348, 0.116, dark)
  b.box(stairX, 7.749, -4.427, 0.241, 1.01, 1.891, dark)
  b.box(-4.135, 6.416, -5.363, 1.473, 0.728, 0.113, dark)
  b.panel(-4.135, 6.416, -5.302, 1.435, 0.662, sign('２０１  ›', '#333241', '#f0dbb6', 2.24))
  for (const [z, y] of [
    [2.036, 3.197],
    [-1.469, 5.58],
    [-4.424, 7.263],
  ]) {
    b.box(-5.074, y, z, 0.089, 0.366, 0.153, dark)
    b.box(-5.013, y, z, 0.044, 0.318, 0.105, lit)
  }
}
function reception(b: Batch) {
  // Room floor cantilevers over the lobby. The stairwell remains full height.
  b.box(1.057, 2.49, -2.159, 8.207, 4.98, 6.582, '#b6a18e')
  b.box(1.078, 4.078, 3.323, 8.226, 1.811, 4.444, '#eae9e4')
  b.box(-4.081, 4.078, 4.918, 2.154, 1.811, 1.227, '#dbd9da')
  b.box(1.059, 1.704, guestFront, 8.152, 3.048, 0.149, dark)
  for (let i = 0; i < 18; i++) b.box(2.747 + i * 0.132, 1.721, 1.219, 0.061, 3.017, 0.063, gold)
  b.box(0.138, 2.142, 1.236, 3.996, 1.231, 0.056, '#ebebeb')
  for (const s of [-1, 1])
    b.box(0.138 + s * 2.009, 2.143, 1.235, 0.874, 0.874, 0.049, '#ebebeb', 0, 0, 0.7854)
  b.panel(0.138, 2.195, 1.279, 3.87, 0.912, sign('栖光 · 电竞旅店', '#e8e8ea', '#383b49', 4.19))
  b.box(0.198, 0.671, 2.387, 3.616, 1.027, 0.707, '#454655')
  b.box(0.198, 1.208, 2.387, 3.72, 0.095, 0.756, dark)
  b.box(0.198, 0.244, 2.746, 3.626, 0.056, 0.033, lit)
  const stripe = surface('east-desk-stripe', 1, 1, (u, v) => [u, 0.728 * u + 0.224 * v, 0])
  skin(b, stripe, [-1.558, 0.261, 2.749], [1.97, 0.937, 1], '#f5f4ee')
  skin(b, stripe, [0.096, 0.259, 2.749], [1.869, 0.94, 1], '#b3b6ba')
  b.box(-0.817, 1.313, 2.271, 0.309, 0.093, 0.156, dark)
  b.box(-0.817, 1.524, 2.236, 0.535, 0.322, 0.064, dark)
  b.box(-0.817, 1.449, 2.273, 0.063, 0.287, 0.051, gray)
  b.pole(0.846, 1.27, 2.562, 0.181, 0.039, dark)
  b.sphere(0.846, 1.318, 2.562, 0.15, 0.094, 0.15, '#b99657')
  b.pole(0.846, 1.372, 2.562, 0.041, 0.033, gold)
  b.box(1.527, 1.396, 2.383, 0.478, 0.281, 0.048, gray)
  b.panel(1.527, 1.396, 2.417, 0.447, 0.244, sign('前 台', '#4b4b55', '#fff9ca', 2))
  for (let i = 0; i < 3; i++) {
    const x = i * 2.521 - 1.672
    b.pole(x, 3.151, 3.222, 2.455, 0.051, gray)
    b.pole(x, 3.115, 3.222, 2.39, 0.061, electric)
    b.pole(x + 0.087, 3.063, 3.222, 1.941, 0.097, '#e6e4df')
    for (const z of [2.53, 3.931]) b.pole(x, 3.026, z, 0.154, 0.017, lit)
  }
  // Three narrow framed panels seen on the stair wall.
  for (let i = 0; i < 3; i++) {
    const z = 3.841 - i * 0.862
    b.box(-5.048, 2.178, z, 0.084, 0.863, 0.599, dark)
    b.panel(-4.997, 2.178, z, 0.531, 0.797, circuit, Math.PI / 2)
  }
  b.box(4.451, 0.35, 2.797, 0.958, 0.388, 2.627, dark)
  b.box(4.893, 0.776, 2.797, 0.234, 0.635, 2.668, dark)
  for (const dz of [-0.842, 0, 0.842]) b.box(4.397, 0.553, 2.797 + dz, 0.761, 0.144, 0.815, gray)
}
export function eastInn(b: Batch) {
  entrance(b)
  flight(b)
  reception(b)
  twinRoom(b)
}
