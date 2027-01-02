import * as T from 'three'
import type { Batch } from '../world/batch'
import { sign } from '../world/materials'
import { lit, clearPane } from './baimaGlass'
import { rail, surface, skin } from './landmarkShapes'
import { circuit, glassTint } from './eastSigns'
import { guestDeck, guestFront } from './eastFloor'

const dark = '#262732',
  steel = '#5a5a69',
  sheet = '#fdfcf4'
const fanLed = ['#d24744', '#42c6d8'].map(
  (emissive) => new T.MeshStandardMaterial({ color: '#4b3643', emissive, emissiveIntensity: 1.18 }),
)

function windowBay(b: Batch) {
  b.box(0, 5.394, 5.491, 10.572, 0.808, 0.216, '#bec0bf')
  for (const x of [-4.038, -2.109, -0.061, 2.494, 4.398])
    b.panel(x, 6.993, 5.537, Math.abs(x) > 4 ? 1.31 : 2.024, 2.208, glassTint)
  b.box(0, 6.959, 5.51, 10.37, 2.339, 0.042, clearPane)
  for (const x of [-4.981, -3.092, -1.349, 1.193, 3.778, 4.986])
    b.box(x, 6.983, 5.497, 0.096, 2.321, 0.103, dark)
  for (const y of [5.832, 7.617, 8.122]) b.box(0, y, 5.506, 10.148, 0.074, 0.12, dark)
  b.box(0, 5.811, 5.453, 10.315, 0.065, 0.401, dark)
  // Deep sill over the canopy and a low wall enclosing the stair void.
  b.box(-4.118, 6.588, 2.693, 2.095, 3.134, 3.226, '#c2bfbd')
  b.box(-4.086, 6.592, 4.944, 2.052, 3.128, 1.321, '#626775')
  b.box(1.07, 5.327, guestFront, 8.181, 0.724, 0.194, '#cfcdcc')
  b.box(1.078, 5.72, guestFront, 8.243, 0.074, 0.291, dark)
  // The projecting street window and the inner casements are on either
  // side of the canopy. Keep a clear line of sight from the room to the street.
  b.box(1.063, 5.076, 3.357, 8.174, 0.21, 4.366, '#9a9488')
  for (const x of [-4.098, -2.284]) {
    b.box(x, 6.931, 5.457, 1.719, 2.521, 0.052, '#adada7')
    for (let i = 0; i < 11; i++)
      b.box(x - 0.759 + 0.151 * i, 6.998, 5.495, 0.067, 2.241, 0.023, '#d9d6c6')
  }
  for (const x of [-3.115, -1.31]) {
    b.box(x, 6.736, 5.538, 0.297, 3.09, 0.286, '#d2cfc4')
    b.box(x, 6.736, 5.728, 0.103, 3.09, 0.111, '#a57462')
  }
  b.box(1.116, 6.923, guestFront, 7.914, 2.373, 0.024, clearPane)
  for (const x of [-1.076, 0.051, 1.711, 3.273]) {
    b.box(x, 6.948, guestFront, 0.065, 2.419, 0.087, dark)
  }
  for (const x of [2.452, 2.537]) b.box(x, 6.567, 1.107, 0.038, 1.659, 0.061, dark)
  b.box(2.492, 6.648, 1.051, 0.179, 0.039, 0.066, steel)
  b.box(1.102, 7.451, guestFront, 7.898, 0.073, 0.091, dark)
  const fold = surface('east-drape', 72, 10, (u, t) => [
    u - 0.5,
    t,
    0.096 * Math.sin(53 * u + t * 0.51) * (1 - 0.26 * t),
  ])
  for (const x of [-2.277, 4.512]) {
    skin(b, fold, [x, 4.997, 0.841], [1.32, 3.136, 1], '#474755')
    skin(b, fold, [x > 0 ? 3.793 : -1.543, 5.002, 0.958], [0.215, 3.02, 0.518], '#ece8e5')
  }
  b.box(1.056, 8.031, 0.856, 8.214, 0.168, 0.437, '#d6d5cf')
  b.box(1.058, 8.062, -2.169, 8.198, 0.17, 6.148, '#dcdcd8')
  b.box(1.037, 7.93, -2.137, 7.917, 0.132, 5.721, steel)
  for (const x of [-2.861, 4.936]) {
    b.box(x, 7.806, -2.137, 0.247, 0.189, 5.674, sheet)
    b.box(x, 7.75, -2.137, 0.25, 0.029, 5.674, steel)
  }
  for (const z of [0.668, -4.961]) {
    b.box(1.038, 7.806, z, 7.951, 0.237, 0.241, sheet)
    b.box(1.038, 7.751, z, 7.962, 0.031, 0.245, steel)
  }
  b.box(1.037, 7.923, -2.137, 7.887, 0.151, 5.677, lit)
  b.box(1.037, 7.909, -2.137, 7.729, 0.181, 5.521, '#e0dfdc')
  for (const x of [-1.014, 3.629]) {
    b.box(x, 7.794, -1.519, 0.253, 0.067, 2.425, steel)
    for (const z of [-2.472, -1.533, -0.552]) b.pole(x, 7.754, z, 0.133, 0.032, lit)
  }
  for (let i = 0; i < 32; i++)
    b.box(
      -2.887 + i * 0.254,
      guestDeck - 0.01,
      -2.181,
      0.251,
      0.023,
      6.442,
      ['#b79b7e', '#c4a589', '#c1a883', '#c4a587', '#bea588'][i % 5],
    )
  b.box(1.074, 5.085, -5.35, 8.068, 0.201, 0.131, dark)
  b.box(4.986, 5.591, -1.234, 0.205, 1.16, 3.577, '#dededa')
  b.box(4.886, 5.632, -1.234, 0.033, 0.091, 3.535, dark)
  b.panel(-2.037, 6.544, -5.401, 1.34, 0.326, sign('‹ 下楼', '#363446', '#fff8eb', 4.1))
}
function beds(b: Batch) {
  const quilt = surface('east-quilt', 38, 36, (u, t) => {
    const edgeZ = Math.pow(Math.abs(2 * t - 1), 8)
    const fold = Math.max(Math.pow(1 - u, 14), edgeZ)
    const wrinkle =
      0.014 * Math.sin(36 * u + 13 * t) + 0.017 * Math.sin(t * 14 + u * 3) * Math.sin(u * 21 + t * 4)
    return [
      u + 0.033 * fold,
      0.015 + wrinkle * (0.53 + fold) - 0.268 * fold,
      (t - 0.5) * (1 - 0.058 * Math.pow(edgeZ, 2)),
    ]
  })
  for (const z of [-2.031, -0.323]) {
    b.box(4.828, 5.541, z, 0.156, 1.072, 1.452, dark)
    b.box(3.756, 5.177, z, 1.987, 0.293, 1.164, '#453e3e')
    b.ao(3.695, z, 3.067, 1.946, 4.993)
    b.box(3.734, 5.394, z, 2.032, 0.177, 1.259, '#e5e2da')
    b.box(3.647, 5.473, z, 1.683, 0.082, 1.183, sheet)
    skin(b, quilt, [2.542, 5.562, z], [1.947, 1, 1.497], sheet)
    b.sphere(4.452, 5.611, z, 0.522, 0.21, 0.929, sheet)
    b.box(4.432, 5.604, z, 0.468, 0.068, 0.842, sheet, 0, 0.038)
    b.sphere(4.561, 5.633, z, 0.334, 0.19, 0.812, sheet)
  }
  b.box(4.617, 5.268, -1.173, 0.489, 0.532, 0.429, dark)
  b.box(4.355, 5.389, -1.173, 0.051, 0.14, 0.389, steel)
  b.box(4.593, 5.592, -1.283, 0.186, 0.113, 0.175, '#626187')
  b.box(4.572, 5.557, -1.045, 0.243, 0.049, 0.137, dark)
  b.box(4.561, 5.608, -1.011, 0.217, 0.051, 0.049, steel)
  for (const x of [4.461, 4.655]) b.box(x, 5.592, -1.011, 0.041, 0.077, 0.071, dark)
  b.box(4.602, 5.658, -1.283, 0.086, 0.061, 0.093, sheet)
  b.box(4.857, 5.752, -1.174, 0.062, 0.129, 0.331, sheet)
  for (const z of [-1.298, -1.217, -1.136, -1.055]) b.box(4.817, 5.752, z, 0.019, 0.076, 0.041, steel)
}
function gamingStation(b: Batch, z: number, index: number) {
  // Raised glass-front computer, fans, ventilation slots, sockets and a headset.
  b.box(-2.767, 6.984, z, 0.362, 0.558, 1.228, index ? dark : '#dedcd7')
  b.box(-2.579, 6.991, z, 0.033, 0.463, 1.131, dark)
  for (let i = 0; i < 3; i++) {
    const t = z + (i - 1) * 0.294
    b.pole(-2.548, 6.991, t, 0.248, 0.041, fanLed[index], 0, Math.PI / 2)
    b.pole(-2.513, 6.991, t, 0.211, 0.033, dark, 0, Math.PI / 2)
    b.pole(-2.478, 6.991, t, 0.068, 0.037, steel, 0, Math.PI / 2)
    for (let j = 0; j < 3; j++) b.box(-2.493, 6.991, t, 0.013, 0.184, 0.022, steel, j * 1.05)
  }
  b.box(-2.444, 6.991, z, 0.026, 0.441, 1.116, clearPane)
  for (let i = 0; i < 7; i++)
    b.box(-2.537, 6.731, z - 0.398 + 0.032 * i, 0.04, 0.031, 0.012, dark, 0, 0, 0.212)
  b.box(-2.922, 6.573, z, 0.066, 0.146, 0.389, sheet)
  for (let i = 0; i < 3; i++) b.box(-2.857, 6.573, z + 0.122 * (i - 1), 0.118, 0.082, 0.079, dark)
  b.box(-2.372, 5.792, z, 0.274, 0.029, 0.346, dark)
  b.box(-2.415, 5.992, z, 0.064, 0.389, 0.097, steel)
  b.box(-2.362, 6.162, z, 0.089, 0.564, 0.953, dark)
  b.panel(-2.31, 6.162, z, 0.918, 0.526, circuit, Math.PI / 2)
  b.box(-2.159, 5.761, z, 0.53, 0.013, 1.233, dark)
  b.box(-2.126, 5.791, z, 0.173, 0.039, 0.601, steel)
  for (let i = 0; i < 15; i++)
    for (let j = 0; j < 4; j++)
      b.box(
        -2.189 + 0.041 * j,
        5.817,
        z + 0.038 * (i - 7),
        0.032,
        0.026,
        0.031,
        i < 4 && j === 2 ? '#86c5c8' : dark,
      )
  b.sphere(-2.097, 5.79, z + 0.451, 0.124, 0.057, 0.081, steel)
  for (const s of [-1, 1]) {
    b.pole(-2.279, 6.149, z - 0.602 + s * 0.089, 0.133, 0.067, dark, Math.PI / 2)
    b.pole(-2.279, 6.149, z - 0.602 + s * 0.123, 0.089, 0.007, fanLed[index], Math.PI / 2)
    rail(b, [-2.279, 6.146, z - 0.602 + s * 0.089], [-2.279, 6.322, z - 0.602 + s * 0.067], 0.021, dark)
  }
  b.box(-2.279, 6.322, z - 0.602, 0.041, 0.028, 0.152, dark)
  b.box(-2.59, 6.298, z - 0.602, 0.68, 0.034, 0.042, steel)
  const x = -1.161
  b.ao(x, z, 1.24, 1.21, 4.993)
  for (let i = 0; i < 5; i++) {
    const a = 1.257 * i,
      X = x + Math.sin(a) * 0.319,
      Z = z + Math.cos(a) * 0.319
    rail(b, [x, 5.117, z], [X, 5.081, Z], 0.042, steel)
    b.sphere(X, 5.035, Z, 0.071, 0.088, 0.074, dark)
  }
  b.pole(x, 5.217, z, 0.098, 0.253, steel)
  b.box(x, 5.369, z, 0.618, 0.151, 0.663, dark)
  b.sphere(x, 5.436, z, 0.604, 0.136, 0.615, dark)
  const leather = surface('east-chair', 24, 18, (u, t) => {
    const a = u * 2 * Math.PI
    const w = 0.261 + 0.064 * Math.cos(6 * t) - 0.092 * Math.pow(t, 7)
    const angle = t * 0.158 + 0.067 * Math.sin(Math.PI * t)
    return [
      angle + 0.104 * Math.sin(a) - 0.119 * Math.pow(Math.cos(a), 4),
      t + 0.116 * Math.pow(Math.cos(a) * t, 6),
      w * Math.cos(a),
    ]
  })
  skin(b, leather, [x + 0.174, 5.352, z], [1, 0.933, 1], dark)
  b.sphere(x + 0.251, 5.912, z, 0.262, 0.258, 0.546, '#353641')
  b.sphere(x + 0.178, 5.667, z, 0.223, 0.198, 0.481, '#343441')
  b.sphere(x + 0.205, 6.149, z, 0.167, 0.194, 0.468, dark)
  b.sphere(x + 0.302, 6.282, z, 0.233, 0.148, 0.483, dark)
  b.sphere(x + 0.299, 5.817, z, 0.293, 0.268, 0.467, dark)
  for (const s of [-1, 1]) {
    rail(b, [x + 0.007, 5.356, z + s * 0.308], [x + 0.221, 5.942, z + s * 0.208], 0.071, steel, 0.087)
    rail(b, [x + 0.221, 5.942, z + s * 0.208], [x + 0.239, 6.392, z + s * 0.251], 0.087, steel, 0.113)
    b.sphere(x + 0.227, 6.303, z + s * 0.245, 0.133, 0.229, 0.103, steel)
    b.pole(x, 5.519, z + 0.331 * s, 0.038, 0.278, steel)
    b.sphere(x - 0.061, 5.678, z + 0.331 * s, 0.414, 0.091, 0.097, dark)
  }
}
export function twinRoom(b: Batch) {
  windowBay(b)
  beds(b)
  b.box(-2.457, 5.331, -1.188, 0.975, 0.673, 3.373, '#1c1c25')
  b.box(-2.414, 5.712, -1.188, 1.082, 0.086, 3.452, steel)
  gamingStation(b, -1.963, 0)
  gamingStation(b, -0.33, 1)
}
