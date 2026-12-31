import { block, type Batch } from './batch'
import { units } from './facades'
import { rng, light, sign } from './materials'

// Hand-placed gameplay props, deliberately independent from imported assets.
// Local +Z faces the carriageway for shopfronts. Scooter noses point towards -Z.
const chrome = '#aeb7b2',
  charcoal = '#34383a',
  tyre = '#262628',
  rim = '#778283'
const bodyColors = ['#889f9c', '#f4ede1', '#ad4332', '#464f57', '#e4b976', '#7b99ab']
function scooter(b: Batch, x: number, z: number, a: number, n: number) {
  const paint = bodyColors[n % bodyColors.length],
    cargo = n % 3 === 1
  b.place(x, 0.131, z, a)
  b.ao(0, 0, 1.47, 2.52, 0.005)
  block(x, z, 0.525, 1.74, 1.15, a)
  for (const sign of [-1, 1]) {
    const axle = sign * 0.575
    b.pole(0, 0.225, axle, 0.45, 0.112, tyre, 0, Math.PI / 2)
    b.pole(0, 0.225, axle, 0.325, 0.117, chrome, 0, Math.PI / 2)
    b.pole(0, 0.225, axle, 0.246, 0.121, charcoal, 0, Math.PI / 2)
    b.pole(0, 0.225, axle, 0.104, 0.158, rim, 0, Math.PI / 2)
    for (const v of [-1, 1]) {
      b.box(v * 0.064, 0.225, axle, 0.013, 0.034, 0.285, chrome)
      b.box(v * 0.064, 0.225, axle, 0.013, 0.285, 0.033, chrome)
    }
    b.box(0.083 * sign, 0.391, -0.543, 0.033, 0.353, 0.032, chrome, 0.194)
    b.box(0.103 * sign, 0.246, 0.412, 0.043, 0.064, 0.414, charcoal)
    b.pole(0.122 * sign, 0.347, 0.611, 0.031, 0.256, chrome, 0.309)
    b.box(0.195 * sign, 0.549, 0.361, 0.028, 0.038, 0.299, chrome, -0.128)
    b.pole(0.222 * sign, 1.121, -0.303, 0.016, 0.194, rim, -0.16, -sign * 0.505)
    b.sphere(0.272 * sign, 1.21, -0.321, 0.142, 0.075, 0.048, charcoal)
    b.sphere(0.272 * sign, 1.21, -0.309, 0.121, 0.064, 0.032, chrome)
    b.box(sign * 0.268, 0.987, -0.292, 0.139, 0.041, 0.041, tyre, 0, -sign * 0.17)
  }
  b.box(0, 0.267, -0.091, 0.361, 0.086, 0.725, paint)
  b.box(0, 0.312, -0.116, 0.343, 0.015, 0.409, charcoal)
  b.box(0, 0.469, 0.346, 0.373, 0.334, 0.526, paint)
  b.sphere(0, 0.514, 0.46, 0.448, 0.331, 0.678, paint)
  b.box(0, 0.664, 0.341, 0.359, 0.092, 0.536, tyre)
  b.sphere(0, 0.707, 0.349, 0.402, 0.134, 0.699, tyre)
  b.box(0, 0.536, 0.792, 0.224, 0.069, 0.051, '#b73632')
  b.box(0, 0.489, -0.567, 0.177, 0.058, 0.39, paint)
  b.box(0, 0.651, -0.409, 0.303, 0.708, 0.117, paint, 0.219)
  b.box(0, 0.644, -0.336, 0.235, 0.458, 0.042, charcoal, 0.219)
  b.pole(0, 0.993, -0.316, 0.039, 0.49, chrome, 0, Math.PI / 2)
  b.sphere(0, 1.007, -0.32, 0.352, 0.173, 0.201, paint)
  b.pole(0, 1.012, -0.412, 0.141, 0.064, charcoal, Math.PI / 2)
  b.pole(0, 1.012, -0.451, 0.112, 0.03, '#f8ebca', Math.PI / 2)
  b.pole(-0.198, 0.128, 0.102, 0.023, 0.304, charcoal, 0.221, -0.42)
  if (cargo) {
    b.box(0, 0.683, 0.745, 0.399, 0.047, 0.327, charcoal)
    b.box(0, 0.833, 0.745, 0.388, 0.263, 0.299, paint)
    b.box(0, 0.929, 0.745, 0.396, 0.022, 0.306, charcoal)
    b.box(0, 0.834, 0.896, 0.257, 0.027, 0.017, '#ae3021')
  } else {
    b.box(0, 0.626, -0.613, 0.366, 0.033, 0.245, charcoal)
    for (const s of [-1, 1]) {
      b.box(s * 0.177, 0.727, -0.612, 0.014, 0.192, 0.247, charcoal)
      b.box(0, 0.727, -0.611 + s * 0.114, 0.358, 0.192, 0.014, charcoal)
      b.box(0, 0.82, -0.611 + s * 0.117, 0.381, 0.016, 0.014, rim)
    }
  }
}

function pot(b: Batch, x: number, z: number, tall: boolean, random: () => number) {
  const h = tall ? 0.462 : 0.326,
    diameter = tall ? 0.451 : 0.397
  const clay = random() < 0.43 ? '#ad674b' : '#c2ada0'
  b.place(x, 0.121, z, 0)
  b.ao(0, 0, 0.974, 0.839, 0.007)
  block(x, z, diameter, diameter, h + 0.379)
  b.pole(0, h / 2, 0, diameter, h, clay)
  b.pole(0, h - 0.031, 0, diameter + 0.04, 0.059, clay)
  b.pole(0, h + 0.004, 0, diameter - 0.044, 0.029, '#574536')
  const base = h + (tall ? 0.278 : 0.019)
  if (tall) b.pole(0, h + 0.169, 0, 0.034, 0.351, '#6f5137')
  for (let i = 0; i < 13; i++) {
    const angle = i * 2.4,
      r = 0.104 + random() * 0.062
    const u = Math.sin(angle) * r,
      v = Math.cos(angle) * r,
      y = base + random() * 0.23
    const leaf = ['#576d32', '#82974b', '#426835', '#6d9446'][i % 4]
    b.box(u, y + 0.112, v, 0.079, 0.046, 0.317, leaf, -0.61, angle, 0.17)
    if (i % 3 === 0)
      b.sphere(u * 1.18, y + 0.233, v * 1.18, 0.071, 0.057, 0.084, tall ? '#e8b436' : '#ce534c')
  }
}

function bin(b: Batch, x: number, z: number) {
  const a = z > 0 ? Math.PI : 0
  b.place(x, 0.13, z, a)
  b.ao(0, 0, 1.86, 0.878, 0.006)
  block(x, z, 1.11, 0.45, 1.07, a)
  for (const side of [-1, 1]) {
    const c = side === 1 ? '#4b6f6f' : '#536a80',
      u = side * 0.265
    b.box(u, 0.434, 0, 0.458, 0.795, 0.401, c)
    b.box(u, 0.699, 0.211, 0.326, 0.135, 0.034, '#232e2b')
    b.box(u, 0.599, 0.232, 0.376, 0.023, 0.062, chrome)
    b.box(u, 0.44, 0.209, 0.131, 0.133, 0.019, '#d6dccc', 0, 0, Math.PI / 4)
    b.box(u, 0.44, 0.22, 0.069, 0.064, 0.014, c)
    b.box(side * 0.53, 0.508, 0, 0.063, 1.001, 0.336, charcoal)
  }
  b.box(0, 0.986, 0, 1.16, 0.057, 0.507, rim, -0.083)
  b.box(0, 0.056, 0, 1.134, 0.104, 0.429, charcoal)
}

function electricBox(b: Batch, x: number, z: number, a: number) {
  const shell = '#9eada1'
  b.place(x, 0.126, z, a)
  block(x, z, 1.21, 0.558, 1.57, a)
  b.ao(0, 0, 1.988, 1.053, 0.006)
  b.box(0, 0.098, 0, 1.32, 0.199, 0.611, '#89887b')
  b.box(0, 0.858, 0, 1.194, 1.339, 0.526, shell)
  b.box(0, 1.56, 0, 1.275, 0.077, 0.627, '#6b8278', -0.048)
  for (const s of [-1, 1]) {
    b.box(s * 0.294, 0.858, 0.273, 0.566, 1.248, 0.029, '#829588')
    b.box(s * 0.294, 0.858, 0.289, 0.547, 1.221, 0.038, shell)
    b.box(s * 0.052, 0.892, 0.316, 0.026, 0.141, 0.052, charcoal)
    for (let i = 0; i < 5; i++)
      b.box(s * 0.294, 0.402 + i * 0.047, 0.321, 0.367, 0.021, 0.023, '#6d8375')
  }
  b.box(-0.311, 1.212, 0.311, 0.161, 0.112, 0.016, '#d0b554')
  b.box(0.271, 1.308, 0.312, 0.222, 0.104, 0.01, '#e5dfcf')
}

function laundry(b: Batch, random: () => number) {
  const cloth = ['#b2bfcb', '#9c6964', '#daceac', '#56606c', '#ebe8dc', '#708d91']
  for (const [i, u] of units.entries()) {
    if (i % 3 === 1 || i % 5 === 0) continue
    const bays = Math.max(2, Math.round(u.w / 3.15))
    const centre = u.w * (1.5 / bays - 0.5)
    const y = 5.95 + 3 * Math.floor(random() * (u.floors - 1))
    b.place(u.x, 0, u.z, u.angle)
    for (const s of [-1, 1]) b.box(centre + s * 0.946, y, 0.836, 0.033, 0.039, 1.036, rim)
    b.box(centre, y, 1.222, 2.118, 0.033, 0.031, chrome)
    const n = random() > 0.52 ? 3 : 2
    for (let j = 0; j < n; j++) {
      const x = centre + (j - 0.5 * (n - 1)) * 0.61
      const col = cloth[Math.floor(random() * cloth.length)]
      const len = 0.534 + random() * 0.354
      b.box(x, y - 0.08, 1.222, 0.009, 0.16, 0.012, charcoal)
      for (const s of [-1, 1])
        b.box(x + s * 0.092, y - 0.186, 1.222, 0.213, 0.022, 0.019, charcoal, 0, 0, -0.388 * s)
      b.box(x, y - 0.211 - len / 2, 1.222, 0.388, len, 0.047, col, 0.059)
      if (j % 2 === 0) {
        for (const s of [-1, 1])
          b.box(x + s * 0.221, y - 0.344, 1.222, 0.12, 0.263, 0.05, col, 0.028, 0, 0.341 * s)
      } else {
        b.box(x, y - 0.198 - len, 1.207, 0.39, 0.046, 0.041, '#f1e3cd', 0.059)
      }
      for (const s of [-1, 1]) b.box(x + s * 0.157, y - 0.208, 1.22, 0.024, 0.064, 0.073, '#a17c5d')
    }
  }
}

// The last 1.35 m behind the façade is a visible service bay. The shopkeeper
// works entirely outside this plane, including all of the leaning poses.
function kitchen(b: Batch, x: number, bun: boolean) {
  b.place(x, 0, -11.8, 0)
  const timber = bun ? '#664636' : '#593529',
    accent = bun ? '#486764' : '#903a2b'
  const tile = bun ? '#b7ab91' : '#c0a486',
    steel = '#888f8d',
    dark = '#403d35'
  const dish = '#d9d2be',
    lid = '#67362d'
  b.box(0, 0.187, -0.752, 11.42, 0.078, 1.41, '#766652')
  b.box(0, 1.46, -1.364, 11.27, 2.51, 0.056, tile)
  b.box(0, 2.58, -0.703, 11.42, 0.079, 1.393, timber)
  for (let q = -17; q <= 17; q++) b.box(q * 0.31, 1.608, -1.332, 0.009, 1.787, 0.013, '#968b76')
  for (let q = 0; q < 6; q++) b.box(0, 1.038 + 0.266 * q, -1.326, 11.24, 0.008, 0.009, '#958975')
  for (const side of [-1, 1]) {
    const tx = side * 3.662
    b.box(side * 5.539, 1.471, -0.664, 0.081, 2.493, 1.31, timber)
    b.box(side * 1.738, 1.437, -0.113, 0.107, 2.483, 0.17, timber)
    b.box(side * 1.738, 0.542, -0.087, 0.121, 0.644, 0.211, accent)
    if ((bun && side > 0) || (!bun && side < 0)) {
      // An open dining recess in the bay opposite the supply counter.
      b.box(tx, 2.484, -0.623, 3.751, 0.114, 1.293, accent)
      b.box(tx, 0.481, -1.28, 3.717, 0.49, 0.079, timber)
      b.box(tx, 1.615, -1.261, 2.689, 1.188, 0.084, timber)
      b.box(tx, 1.615, -1.186, 2.567, 1.056, 0.048, '#4c6062')
      for (let k = -1; k < 2; k++) b.box(tx + 0.66 * k, 1.615, -1.15, 0.043, 1.056, 0.051, timber)
      b.box(tx, 1.856, -1.145, 2.566, 0.043, 0.05, timber)
      for (const i of [-1, 1]) {
        const u = tx + 0.903 * i
        b.pole(u, 2.318, -0.704, 0.012, 0.248, dark)
        b.pole(u, 2.148, -0.704, 0.331, 0.111, accent)
        b.pole(u, 2.087, -0.704, 0.312, 0.016, light)
        b.box(u, 0.935, -0.717, 0.827, 0.069, 0.891, '#936742')
        b.box(u, 0.596, -0.717, 0.122, 0.639, 0.113, timber)
        b.box(u, 0.271, -0.717, 0.51, 0.051, 0.529, dark)
        b.pole(u + 0.211, 1.057, -0.93, 0.127, 0.178, dish)
        for (let j = 0; j < 5; j++)
          b.pole(u + 0.201 + (j - 2) * 0.018, 1.172, -0.937, 0.01, 0.127, timber, 0, j * 0.058)
        b.box(u - 0.091, 1.037, -0.983, 0.188, 0.113, 0.109, '#e2c9a1')
        b.pole(u - 0.23, 1.036, -0.929, 0.074, 0.149, lid)
        for (const j of [-1, 1]) {
          const stool = u + j * 0.583
          b.pole(stool, 0.656, -0.594, 0.368, 0.058, bun ? '#996249' : '#7d4434')
          for (const k of [-1, 1])
            for (const l of [-1, 1]) {
              b.box(
                stool + k * 0.103,
                0.426,
                -0.594 + l * 0.1,
                0.043,
                0.412,
                0.041,
                timber,
                0.122 * l,
                0,
                0.137 * k,
              )
            }
        }
      }
      continue
    }
    b.box(tx, 0.599, -0.344, 3.732, 0.749, 0.484, accent)
    for (let j = 0; j < 14; j++) b.box(tx - 1.69 + j * 0.261, 0.59, -0.081, 0.232, 0.636, 0.057, timber)
    b.box(tx, 0.983, -0.341, 3.752, 0.047, 0.604, steel)
    b.box(tx, 2.279, -0.108, 3.74, 0.083, 0.158, timber)
    b.box(tx, 1.633, -0.104, 0.062, 1.295, 0.079, timber)
    b.box(tx, 2.413, -0.088, 3.745, 0.171, 0.029, accent)
    b.box(tx, 2.499, -0.605, 1.333, 0.04, 0.118, light)
    for (let j = 0; j < 3; j++) {
      const u = tx + 0.53 + 0.291 * j
      for (let i = 0; i < 3 + j; i++) {
        b.pole(u, 1.028 + i * 0.048, -0.35, 0.244, 0.046, dish)
        b.pole(u, 1.049 + i * 0.048, -0.35, 0.248, 0.012, '#51747a')
      }
    }
    // Recessed shelves, enamel basins and stockpots.
    for (let row = 0; row < 3; row++) {
      const sy = 1.008 + row * 0.394
      b.box(tx, sy, -1.087, 3.231, 0.049, 0.482, timber)
      for (let j = 0; j < 8; j++) {
        const u = tx - 1.317 + j * 0.372
        const c = ['#ab8157', '#805035', '#ece1c0', '#926450', '#7a8062'][(j + row) % 5]
        const h = 0.221 + 0.03 * (j % 3)
        b.pole(u, sy + h * 0.5 + 0.025, -1.065, 0.197, h, c)
        b.pole(u, sy + h + 0.039, -1.065, 0.183, 0.036, lid)
        b.box(u, sy + 0.155, -0.964, 0.094, 0.098, 0.011, dish)
      }
    }
    for (let k = 0; k < 2; k++) {
      const u = tx - 1.417 + 0.692 * k
      if (bun && side === -1) {
        for (let j = 0; j < 3 + k; j++) {
          b.pole(u, 1.074 + 0.128 * j, -0.397, 0.522, 0.123, '#bb8448')
          b.pole(u, 1.124 + 0.128 * j, -0.397, 0.533, 0.019, '#88582f')
        }
      } else {
        const h = 0.198 + 0.127 * k
        b.pole(u, 1.006 + h / 2, -0.376, 0.441, h, steel)
        b.pole(u, 1.016 + h, -0.376, 0.46, 0.026, chrome)
        b.box(u, 1.065 + h, -0.376, 0.099, 0.053, 0.031, dark)
        b.box(u, 0.978 + h, -0.376, 0.587, 0.038, 0.059, charcoal)
      }
    }
  }
  // A central pass-through with overhead extract hood and hanging utensils.
  b.box(0, 0.595, -0.927, 3.332, 0.737, 0.784, '#6b7168')
  b.box(0, 0.976, -0.926, 3.418, 0.046, 0.836, chrome)
  b.box(0, 2.365, -0.922, 3.263, 0.29, 0.737, steel)
  b.box(0, 2.196, -0.856, 3.29, 0.067, 0.937, chrome)
  b.box(0, 2.156, -0.575, 2.918, 0.025, 0.085, light)
  b.box(0, 1.813, -1.21, 0.954, 0.032, 0.064, rim)
  for (const side of [-1, 1]) {
    b.pole(0.309 * side, 1.691, -1.21, 0.016, 0.219, dark)
    b.pole(0.309 * side, 1.546, -1.207, 0.142, 0.039, steel, Math.PI / 2)
    const u = side * 0.992
    b.box(u, 1.725, -1.27, 0.91, 0.752, 0.081, timber)
    for (let j = 0; j < 2; j++) {
      const label = (
        side > 0
          ? bun
            ? ['辣包子', '鲜肉包']
            : ['常山夹饼', '辣度自选']
          : bun
            ? ['手工现包', '热笼出锅']
            : ['油炸粿', '臭豆腐']
      )[j]
      const cost = side < 0 ? '' : (bun ? ['二元', '二元'] : ['六元', ''])[j]
      const bg = bun ? '#315550' : '#803727'
      b.panel(
        u,
        1.883 - j * 0.314,
        -1.219,
        0.819,
        0.298,
        sign(cost ? label + '  ' + cost : label, bg, '#ffebc9', 2.73, 'bold'),
      )
    }
    for (let j = 0; j < 4; j++) {
      const px = side * (0.694 + 0.226 * j)
      b.pole(px, 1.109, -0.747, 0.179, 0.212, j === 0 ? dish : ['#a45b36', '#946845', '#706540'][j - 1])
      b.pole(px, 1.228, -0.747, 0.157, 0.039, lid)
    }
  }
}

export function everyday(b: Batch) {
  const random = rng(71423)
  const north = [
    -90, -88.15, -71, -68.97, -60.13, -58.28, -39.14, -29.26, -27.3, -18.6, -16.73, 18.87, 23.88, 33.22,
    35.1, 53.2, 55.3, 77.81, 91.21,
  ]
  const south = [-84, -82.16, -68.87, -67.03, -39.41, -37.49, 17, 28.44, 30.42, 42.05, 65, 67.02]
  for (const s of [-1, 1]) {
    for (const x of s === -1 ? north : south) {
      const a = Math.PI / 2 + (random() - 0.5) * 0.509 + (random() < 0.43 ? 0 : Math.PI)
      scooter(b, x, s * (6.013 + random() * 0.102), a, Math.floor(random() * 18))
    }
  }
  for (const x of [
    -97.8, -89.33, -87.78, -78.42, -67.45, -55.63, -53.9, -42.66, -34.51, -24.66, -12.7, 12.71, 20.08,
    21.41, 33.53, 44.07, 56.16, 76.76, 88.58, 98.25,
  ]) {
    pot(b, x, -10.89, random() > 0.48, random)
  }
  for (const x of [25.47, 36.43, 45.67, 59.49, 71.77, 82.8, 93.3])
    pot(b, x, 11.14, random() > 0.6, random)
  for (const x of [-82, -53.11, -11.67, 16.17, 45.55, 72.1]) bin(b, x, -6.066)
  for (const x of [-94, -63.05, -33, 12.39, 52.1, 79.22]) bin(b, x, 6.07)
  electricBox(b, -10.61, -10.89, 0)
  electricBox(b, 10.75, 11.35, -Math.PI / 2)
  electricBox(b, -98.98, 8.24, Math.PI)
  laundry(b, random)
  kitchen(b, -49, true)
  kitchen(b, 27, false)
  b.place(0, 0, 0)
}
