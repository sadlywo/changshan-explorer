import type { Batch } from '../world/batch'
import { glass, leaves, light, sign, tile } from '../world/materials'
import { rail, surface, type Landmark } from './landmarkShapes'
import { stationMaterials } from './stationMaterials'
import { dropoff, forecourtBoxes } from './stationApron'

const limestone = '#d9d1bd',
  charcoal = '#27383d',
  steel = '#666e70',
  aluminium = '#b3bab8'
const face = 6.306

// The wide dark roof has a short ridge and long hips. Project each plane using
// its slant height so the courses stay level instead of pinching at the corners.
function roof(b: Batch) {
  const m = stationMaterials()
  const z = -6.09,
    lip = 12.836,
    rise = 3.376,
    w = 47.72,
    d = 14.996,
    ridge = 16.56
  b.box(0, 12.164, z, 92.8, 0.427, 27.06, limestone)
  b.box(0, 12.411, z, 95.02, 0.288, 29.52, '#bdb8a9')
  b.box(0, 12.619, z, 95.49, 0.327, 29.94, '#e6e1d0')
  b.box(0, 12.799, z, 95.531, 0.077, 30.022, charcoal)
  for (let j = -36; j <= 36; j++) {
    for (const s of [-1, 1]) b.box(j * 1.299, 12.482, z + 14.953 * s, 0.036, 0.492, 0.053, '#aca99f')
    b.box(j * 1.299, 12.254, 7.411, 0.045, 0.06, 2.617, '#a39c90')
  }
  for (let side = 0; side < 2; side++) {
    const g = surface('station-hips-' + side, 1, 1, (u, t) => {
      const span = 2 * u - 1
      return side
        ? [ridge + t * (w - ridge), rise * (1 - t), d * span * t]
        : [(ridge + t * (w - ridge)) * span, rise * (1 - t), d * t]
    })
    const pos = g.getAttribute('position'),
      uv = g.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(
        i,
        (side ? pos.getZ(i) : pos.getX(i)) / 11.23,
        (side ? pos.getX(i) : pos.getZ(i)) / 4.671,
      )
    }
    for (const s of [-1, 1]) b.add(g, 0, lip, z, 1, 1, 1, m.tiles, 0, s < 0 ? Math.PI : 0)
  }
  b.box(0, lip + rise + 0.056, z, ridge * 2 + 0.256, 0.163, 0.232, '#454758')
  for (const s of [-1, 1]) {
    for (const dSign of [-1, 1])
      rail(
        b,
        [s * ridge, lip + rise + 0.054, z],
        [s * w, lip + 0.024, z + dSign * d],
        0.185,
        '#454856',
        0.137,
      )
    for (let j = 0; j < 8; j++) {
      const x = s * (17.621 + j * 3.721),
        tz = (d * (x * s - ridge)) / (w - ridge)
      rail(b, [x, lip + rise * (1 - tz / d) + 0.035, z + tz], [x, lip + 0.044, z + d], 0.041, '#454c58')
    }
  }
  // Red stand-off letters sit on separate triangular steel frames.
  for (const x of [-4.924, 0, 4.924]) {
    for (const s of [-1, 1]) {
      const u = x + s * 1.055
      b.box(u, 14.701, 8.233, 0.088, 3.82, 0.083, steel)
      rail(b, [u, 16.495, 8.233], [u, 13.485, 5.642], 0.094, steel)
      rail(b, [u, 12.954, 8.233], [u, 14.486, 6.773], 0.065, steel)
    }
    for (const y of [14.856, 16.61]) b.box(x, y, 8.261, 2.148, 0.074, 0.074, steel)
  }
  for (const v of [8.298, 8.381, 8.467])
    b.panel(0, 15.892, v, 14.041, 3.356, m.name, 0, 0, v < 8.45 ? '#8d7472' : '#ffffff')
}

function windows(b: Batch, x: number, w: number, count: number, center: boolean) {
  const m = stationMaterials()
  const height = 5.196,
    bottom = 6.059,
    z = face + 0.051,
    unit = w / count
  b.panel(x, bottom + height / 2, z, w, height, m.upper)
  for (let j = 0; j <= 4; j++) b.box(x, bottom + (j * height) / 4, z + 0.033, w, 0.093, 0.141, charcoal)
  for (let i = 0; i <= count; i++) {
    const u = x - w / 2 + i * unit
    b.box(u, bottom + height / 2, z + 0.063, 0.083, height, 0.166, charcoal)
    if (i === count) continue
    // Hinged top lights left ajar on the outside panes.
    if (center ? i === 0 || i === count - 1 : i !== 0 && i !== count - 1) continue
    for (const row of [0, 3]) {
      const a = row === 0 ? -0.164 : -0.264,
        y = bottom + (height * (row + 0.5)) / 4
      const px = u + unit * 0.5,
        depth = z + 0.136 - 0.611 * Math.sin(a)
      b.panel(px, y, depth, unit - 0.093, 1.146, glass[3], 0, a)
      for (const s of [-1, 1]) {
        b.box(px + s * (unit * 0.5 - 0.084), y, depth, 0.059, 1.19, 0.066, charcoal, a)
        b.box(
          px,
          y + s * 0.553 * Math.cos(a),
          depth + s * 0.553 * Math.sin(a),
          unit - 0.091,
          0.079,
          0.091,
          charcoal,
          a,
        )
      }
    }
  }
}

function door(b: Batch, x: number, z: number, w: number, n: number) {
  const pane = w / n
  b.panel(x, 3.216, z, w, 3.24, stationMaterials().glass)
  b.box(x, 4.846, z, w, 0.119, 0.153, steel)
  b.box(x, 1.682, z, w, 0.121, 0.118, steel)
  for (let j = 0; j <= n; j++) {
    const u = x - w / 2 + j * pane
    b.box(u, 3.231, z + 0.025, 0.087, 3.206, 0.108, steel)
    if (j === n) continue
    b.box(u + pane / 2, 2.854, z + 0.075, pane - 0.081, 0.109, 0.031, '#e5e1d0')
    b.box(u + pane / 2, 2.772, z + 0.074, pane - 0.081, 0.042, 0.032, '#335886')
    const k = u + pane * (j % 2 ? 0.162 : 0.838)
    b.pole(k, 2.858, z + 0.129, 0.037, 0.899, aluminium)
    for (const s of [-1, 1]) b.box(k, 2.858 + s * 0.382, z + 0.091, 0.035, 0.046, 0.116, aluminium)
  }
}

function entrance(b: Batch) {
  const m = stationMaterials()
  const bays = [-26.12, -19.019, -11.915, -4.813, 4.813, 11.915, 19.019, 26.12]
  for (const u of bays) {
    b.box(u, 6.815, 6.022, 0.918, 10.464, 1.173, limestone)
    for (let j = 0; j < 3; j++) b.box(u, 3.333 + 3.466 * j, 6.668, 0.806, 3.443, 0.139, m.ashlar)
    b.box(u + 0.37, 6.805, 6.776, 0.083, 10.377, 0.132, '#c0b49f')
  }
  for (let j = 0; j < 7; j++) {
    const x = (bays[j] + bays[j + 1]) / 2,
      w = bays[j + 1] - bays[j] - 0.826
    windows(b, x, w, j === 3 ? 6 : 4, j === 3)
    b.box(x, 11.649, 6.196, w, 0.788, 0.4, m.ashlar)
    if (j !== 3) {
      b.panel(x, 3.835, face, w, 4.47, m.glass)
      for (let i = 1; i < 4; i++)
        b.box(x + w * (i / 4 - 0.5), 3.831, face + 0.06, 0.071, 4.44, 0.151, charcoal)
      b.box(x, 4.621, face + 0.074, w, 0.083, 0.142, charcoal)
      b.box(x, 1.719, face + 0.074, w, 0.211, 0.161, steel)
    }
  }
  // Slender glass canopy with a separate projecting entrance vestibule.
  b.ground(0, 5.955, 8.56, 52.62, 4.775, m.canopy)
  b.box(0, 5.953, 10.946, 52.716, 0.194, 0.184, charcoal)
  for (let j = -16; j <= 16; j++) {
    const x = j * 1.641
    b.box(x, 5.898, 8.621, 0.091, 0.187, 4.758, charcoal)
    if (j % 2 === 0) b.box(x + 0.762, 5.779, 8.56, 0.087, 0.068, 1.686, light)
  }
  for (const v of [7.707, 9.362]) b.box(0, 5.898, v, 52.506, 0.101, 0.091, charcoal)
  for (const s of [-1, 1]) {
    const x = s * 5.445
    b.box(x, 3.796, 10.226, 0.272, 4.415, 0.233, charcoal)
    b.panel(x, 3.303, 8.266, 3.886, 3.386, m.glass, (s * Math.PI) / 2)
    b.box(x, 5.388, 8.357, 0.229, 1.041, 4.085, '#203451')
  }
  door(b, 0, 10.177, 10.612, 8)
  b.box(0, 5.412, 10.271, 11.197, 1.081, 0.388, '#142648')
  b.panel(0, 5.413, 10.475, 11.086, 1.053, m.entry)
  b.box(0, 4.814, 10.471, 10.918, 0.042, 0.042, light)
  for (const x of [-5.343, 5.343]) {
    b.box(x, 4.928, 10.652, 0.178, 0.157, 0.386, '#cfcfc5', 0.36)
    b.box(x, 4.874, 10.845, 0.119, 0.114, 0.044, charcoal, 0.36)
  }
}

function wing(b: Batch, s: number) {
  const m = stationMaterials(),
    x = 35.473 * s
  // Recessed ticket hall and exit. The return wall separates the halls.
  b.box(s * 26.163, 6.717, -6.252, 0.458, 10.287, 24.557, m.ashlar)
  b.box(s * 44.611, 6.748, -6.354, 0.436, 10.334, 25.394, m.ashlar)
  b.box(x, 9.199, 6.102, 18.218, 5.528, 0.744, m.ashlar)
  b.box(x, 6.46, 6.573, 18.218, 0.228, 0.569, '#b7b19f')
  b.box(s * 32.055, 11.248, 6.652, 11.646, 0.259, 0.482, limestone)
  b.box(s * 38.005, 8.952, 6.656, 0.298, 4.824, 0.483, limestone)
  for (let j = 0; j < 6; j++) {
    const u = s * (27.758 + j * 1.687)
    b.box(u, 9.025, 6.52, 0.955, 2.373, 0.145, charcoal)
    b.panel(u, 9.039, 6.603, 0.827, 2.211, glass[j % 2 ? 3 : 4])
    b.box(u, 8.785, 6.691, 0.946, 0.091, 0.166, '#434c4f')
    b.box(u, 7.791, 6.631, 1.063, 0.113, 0.321, limestone)
    b.box(s * (38.885 + j * 0.979), 9.132, 6.513, 0.111, 3.615, 0.085, '#706755')
    b.box(s * (38.929 + j * 0.979), 9.132, 6.568, 0.067, 3.617, 0.166, limestone)
  }
  for (const u of [29.288, 34.946]) {
    const a = s * u
    door(b, a, 6.191, 4.624, 4)
    b.panel(a, 6.117, 6.213, 4.629, 0.483, m.upper)
    b.box(a, 5.397, 6.328, 4.791, 1.099, 0.354, '#142648')
    b.panel(a, 5.394, 6.518, 4.721, 1.026, s < 0 ? m.exit : m.tickets)
  }
  b.box(s * 32.118, 4.02, 6.226, 0.974, 4.829, 0.593, m.ashlar)
  b.box(s * 26.793, 4.02, 6.194, 0.535, 4.829, 0.546, m.ashlar)
  b.box(s * 41.019, 4.02, 6.194, 7.565, 4.829, 0.546, m.ashlar)
  b.box(s * 41.715, 3.938, 6.51, 1.788, 4.639, 0.115, charcoal)
  b.panel(s * 41.715, 3.931, 6.582, 1.648, 4.531, glass[1])
  b.box(s * 41.715, 5.379, 6.642, 1.773, 0.079, 0.096, steel)
  // The side and rear elevations are inferred.
  for (let i = 0; i < 5; i++) {
    const z = -16.077 + i * 4.864
    b.box(s * 44.849, 6.809, z, 0.126, 10.222, 4.829, m.ashlar)
    b.box(s * 44.966, 7.32, z, 0.117, 4.848, 2.574, charcoal)
    b.panel(s * 45.038, 7.326, z, 2.424, 4.673, glass[1], (s * Math.PI) / 2)
    b.box(s * 45.115, 7.354, z, 0.14, 4.757, 0.108, steel)
    b.box(s * 45.098, 4.82, z, 0.321, 0.186, 2.797, limestone)
    b.box(s * 45.098, 8.561, z, 0.168, 0.108, 2.585, steel)
  }
  for (const v of [-17.526, 4.995]) b.pole(s * 45.119, 6.146, v, 0.138, 11.724, aluminium)
}

function waitingHall(b: Batch) {
  const m = stationMaterials()
  b.box(0, 6.762, -18.539, 89.151, 10.454, 0.538, '#bab6a9')
  for (let j = -5; j <= 5; j++) {
    const x = j * 7.977
    b.box(x, 6.785, -18.906, 6.832, 7.629, 0.192, charcoal)
    b.panel(x, 6.785, -19.02, 6.696, 7.465, glass[(Math.abs(j) % 3) + 1], Math.PI)
    b.box(x, 6.785, -19.059, 0.109, 7.665, 0.127, steel)
    b.box(x, 6.785, -19.059, 6.817, 0.127, 0.127, steel)
    b.box(x, 6.508, -18.101, 6.418, 8.411, 0.103, glass[1])
    for (let i = -2; i <= 2; i++) b.box(x + 1.153 * i, 6.55, -18.016, 0.077, 8.413, 0.094, charcoal)
  }
  b.ground(0, 1.615, -6.184, 88.722, 24.066, tile, 8.4)
  for (let i = -35; i <= 35; i++) b.box(i * 0.732, 11.78, -6.19, 0.241, 0.374, 24.524, '#756f61')
  for (let i = -4; i <= 4; i++)
    for (const z of [-13.268, -6.409, 0.364]) b.box(i * 5.857, 11.429, z, 4.953, 0.107, 0.184, light)
  for (const x of [-22.471, -10.836, 10.836, 22.471]) {
    for (const z of [-11.36, -4.912]) b.box(x, 6.724, z, 0.698, 10.291, 0.694, limestone)
  }
  // Rows of linked seats and three check-in gates, visible through the glazing.
  for (const s of [-1, 1])
    for (const z of [-6.9, -3.204, 0.472, 3.253]) {
      for (const x of [10.23 * s, 19.439 * s]) {
        b.box(x, 1.997, z, 6.199, 0.107, 0.248, steel)
        for (const d of [-1, 1]) b.box(x + d * 2.281, 1.802, z, 0.152, 0.441, 0.42, steel)
        for (let i = -4; i <= 4; i++) {
          const u = x + i * 0.68
          b.box(u, 2.069, z, 0.632, 0.087, 0.547, '#446377')
          b.box(u, 2.381, z + 0.279, 0.631, 0.585, 0.108, '#577789', 0.143)
          b.box(u + 0.314, 2.236, z, 0.052, 0.051, 0.411, aluminium)
        }
      }
    }
  for (let j = 0; j < 4; j++) {
    const x = (j - 1.5) * 1.386
    b.box(x, 2.143, -10.46, 0.427, 1.091, 1.637, '#979e9f')
    b.box(x, 2.756, -10.46, 0.445, 0.131, 1.669, '#29373b')
    b.box(x, 2.519, -9.629, 0.29, 0.109, 0.041, '#7bac67')
    if (j < 3) b.box(x + 0.693, 2.141, -10.536, 0.958, 0.378, 0.095, '#374044')
  }
  b.box(0, 6.223, -11.743, 13.973, 3.052, 0.625, '#202928')
  b.panel(0, 6.206, -11.421, 13.584, 2.835, m.message)
  b.panel(
    0,
    4.104,
    -11.446,
    8.825,
    1.049,
    sign('检 票 口', '#1a3657', '#fffdf3', 8.44, 'bold', 'Check-in'),
  )
  for (const d of [-1, 1]) b.box(d * 6.468, 9.29, -11.762, 0.176, 4.891, 0.181, steel)
  b.panel(
    0,
    8.439,
    -19.148,
    9.923,
    1.625,
    sign('常 山', '#21436c', '#f2f4ed', 6.23, 'bold', 'CHANGSHAN'),
    Math.PI,
  )
  // Ticket machines and the counter sit behind the eastern entrance.
  b.box(35.373, 4.146, -0.611, 17.641, 5.064, 0.21, m.ashlar)
  b.box(35.453, 6.674, 2.802, 17.918, 0.238, 7.161, '#b4aa95')
  for (let i = 0; i < 3; i++) {
    const x = 28.087 + i * 1.328
    b.box(x, 2.626, 0.026, 1.107, 2.012, 0.91, aluminium)
    b.box(x, 2.92, 0.49, 0.96, 1.182, 0.11, charcoal)
    b.box(x, 3.117, 0.567, 0.708, 0.476, 0.063, '#557c95')
    b.box(x, 2.56, 0.613, 0.72, 0.093, 0.238, '#384643')
    b.box(x, 2.181, 0.526, 0.852, 0.189, 0.122, '#475152')
  }
  b.panel(29.571, 4.377, -0.462, 5.269, 0.63, sign('自助售票', '#223666', '#fffefa', 8.26))
  for (let j = 0; j < 4; j++) {
    const x = 33.813 + j * 2.256
    b.box(x, 3.495, -0.422, 2.183, 1.838, 0.119, glass[2])
    b.box(x, 2.748, -0.094, 2.192, 0.124, 0.667, charcoal)
    b.box(x, 4.797, -0.373, 2.164, 0.647, 0.276, '#35332e')
    b.panel(x, 4.799, -0.211, 2.077, 0.553, sign('0' + (j + 1), '#282725', '#ffaf5e', 3.72))
  }
  b.box(-35.511, 4.862, -0.986, 17.901, 6.603, 0.483, '#697474')
  b.panel(
    -32.115,
    4.381,
    -0.696,
    9.247,
    1.696,
    sign('欢迎来到常山', '#1c3255', '#fffbea', 5.374, 'bold', 'Welcome to Changshan'),
  )
  for (let i = -4; i <= 4; i++) {
    const x = -32.152 + i * 1.053
    b.box(x, 2.107, 1.465, 0.181, 1.023, 2.879, aluminium)
    b.box(x, 2.591, 1.465, 0.192, 0.096, 2.883, charcoal)
  }
}

function approach(b: Batch) {
  b.ground(0, 0.134, 0, 96, 44, tile, 8.1)
  b.box(0, 0.849, -4.654, 89.758, 1.502, 28.935, '#aaa597')
  b.ground(0, 1.609, 8.004, 89.723, 3.547, tile, 7.4)
  for (let j = 0; j < 9; j++) {
    const height = (9 - j) * 0.163
    const z = 10.035 + j * 0.449
    b.box(0, 0.131 + height * 0.5, z, 87.866, height, 0.457, j % 2 ? '#bcbaaf' : '#b9b7ac')
    b.box(0, 0.11 + height, z + 0.226, 87.913, 0.047, 0.063, '#9c9c93')
  }
  for (const x of [-17.359, 0, 17.359]) {
    for (const s of [-1, 1]) {
      const u = x + s * 2.144
      rail(b, [u, 1.696, 9.816], [u, 0.266, 13.858], 0.269, '#b7ac98', 0.362)
      for (const y of [1.919, 2.547]) {
        rail(b, [u, y, 9.833], [u, y - 1.443, 13.947], 0.067, aluminium)
      }
      for (let i = 0; i < 6; i++)
        b.pole(u, 2.123 - 0.289 * i, 9.893 + i * 0.798, 0.068, 0.984, aluminium)
    }
    b.box(x, 1.064, 11.807, 4.224, 0.419, 4.261, '#847e70', 0.343)
    for (let j = 0; j < 6; j++)
      for (let k = -3; k <= 3; k++) {
        const color = (j + 2 * k) % 4 === 0 ? '#944f39' : (j + k) % 3 ? '#536039' : '#78804b'
        const x1 = x + k * 0.528,
          y = 1.987 - 0.246 * j,
          z = 10.17 + j * 0.686
        b.sphere(x1, y, z, 0.728, 0.603, 0.837, color)
        b.panel(x1, y + 0.157, z + 0.221, 0.876, 0.861, leaves, k * 0.147, -0.684, color)
      }
  }
  for (const x of [-35, -8, 8, 35]) {
    for (let i = 0; i < 6; i++) {
      const z = 14.49 + 1.16 * i
      b.box(x, 0.596, z, 0.288, 0.908, 0.308, '#969d93')
      b.box(x, 1.092, z, 0.369, 0.112, 0.361, '#b5b9ad')
      b.box(x, 1.165, z, 0.239, 0.065, 0.242, '#a9aea3')
      b.box(x, 0.238, z, 0.462, 0.221, 0.451, '#838a80')
      if (i === 5) continue
      b.box(x, 0.659, z + 0.58, 0.143, 0.492, 1.167, '#91998d')
      b.box(x, 0.941, z + 0.58, 0.211, 0.091, 1.167, '#babeb2')
      for (const s of [-1, 1]) b.box(x + s * 0.078, 0.65, z + 0.579, 0.023, 0.331, 0.648, '#727f74')
    }
  }
  for (const x of [-3.681, 3.681, -30.694, 30.694]) {
    b.ground(x, 0.151, 17.939, 0.411, 7.987, '#bda073')
    for (const k of [-1, 0, 1]) b.ground(x + k * 0.12, 0.155, 17.939, 0.048, 7.987, '#d2b17a')
  }
  b.ao(0, 9.194, 92.911, 12.732, 0.148)
}

/** Local landmark only. The rail platforms and the town's collision index are independent. */
export const station: Landmark = {
  w: 96,
  d: 44,
  h: 22,
  boxes: [
    ...forecourtBoxes,
    [0, -6.245, 89.995, 25.628, 15.18],
    // Glass vestibule, flower beds and raised platform edges. The two
    // approach lanes either side of the middle bed are fully walkable.
    [0, 8.47, 11.42, 3.97, 5.8],
    [0, 11.83, 4.48, 4.28, 2.6],
    [17.359, 11.83, 4.48, 4.28, 2.6],
    [-17.359, 11.83, 4.48, 4.28, 2.6],
    [44, 10.18, 0.32, 7.85, 1.7],
    [-44, 10.18, 0.32, 7.85, 1.7],
    [-35, 17.452, 0.397, 6.326, 1.201],
    [35, 17.452, 0.397, 6.326, 1.201],
    [-8, 17.452, 0.397, 6.326, 1.201],
    [8, 17.452, 0.397, 6.326, 1.201],
  ],
  build(b) {
    approach(b)
    dropoff(b)
    waitingHall(b)
    for (const s of [-1, 1]) wing(b, s)
    entrance(b)
    roof(b)
  },
}
