import * as T from 'three'
import type { Batch } from '../world/batch'
import { sign, tile, light, rng, canvas } from '../world/materials'
import { rail, courses, type LocalBox } from './landmarkShapes'
import { landing } from './northFloor'

const dark = '#472c24',
  wood = '#815033',
  oak = '#ab784d',
  cream = '#e5d6b1',
  half = Math.PI / 2
const desks = [13.04, 16.1],
  row = -3.372,
  table = 15.354
const center = -1.412
export const readingBoxes: LocalBox[] = [
  [20.96, center, 0.22, 7.09, 4.42],
  [18.92, -1.4, 0.87, 2.76, 1.634],
  [20.589, center, 0.66, 6.84, 3.36],
  [table, 0.456, 3.25, 0.998, 1.44],
]
for (const end of [-4.86, 2.02]) readingBoxes.push([16.52, end, 8.98, 0.218, 4.4])
for (const x of desks) readingBoxes.push([x, row, 2.935, 0.918, 1.57])
for (const s of [-1, 1]) {
  readingBoxes.push([11.23, center + s * 2.91, 0.53, 0.94, 2.75])
  for (const i of [-1, 0, 1])
    readingBoxes.push([table + i * 1.074, 0.456 + s * 0.684, 0.41, 0.451, 1.12])
}

// Unmeasured side elevations are lit paper, not views onto invented streets.
function screenPaper() {
  const map = canvas(1536, 512, (g) => {
    const rand = rng(9733)
    const grad = g.createLinearGradient(0, 0, 0, 512)
    grad.addColorStop(0, '#8c6f47')
    grad.addColorStop(0.19, '#e2cb9f')
    grad.addColorStop(0.62, '#f6e8c1')
    grad.addColorStop(1, '#c7ab85')
    g.fillStyle = grad
    g.fillRect(0, 0, 1536, 512)
    for (let i = 0; i < 18; i++) {
      let x = rand() * 1636 - 50,
        y = 562
      const drift = rand() * 84 - 42
      const ink = i % 3 ? 'rgba(84,91,63,.13)' : 'rgba(97,83,58,.19)'
      g.fillStyle = g.strokeStyle = ink
      for (let j = 0; j < 8; j++) {
        const tx = x + drift,
          ty = y - 88 + rand() * 16
        g.lineWidth = 9 - j * 0.57
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(tx, ty)
        g.stroke()
        const s = rand() > 0.47 ? 1 : -1
        g.lineWidth = 2.1
        g.beginPath()
        g.moveTo(tx, ty)
        g.lineTo(tx + s * 85, ty - 36)
        g.stroke()
        for (let k = 0; k < 7; k++) {
          g.beginPath()
          g.ellipse(
            tx + s * (32 + rand() * 77),
            ty - 28 + rand() * 32,
            6.3,
            24 + rand() * 16,
            s * (rand() - 0.6),
            0,
            6.284,
          )
          g.fill()
        }
        x = tx
        y = ty - 3
      }
    }
    for (let i = 0; i < 24000; i++) {
      g.fillStyle = i % 2 ? '#987c4d29' : '#fff7eb40'
      g.fillRect(rand() * 1536, rand() * 512, 2, 2)
    }
  })
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.245,
  })
}

function hall(b: Batch, wall: T.Material) {
  const screen = screenPaper()
  b.box(15.72, 0.303, center, 10.64, 0.63, 6.922, courses())
  b.ground(15.72, landing, center, 10.645, 6.91, tile, 3.557)
  b.box(21.089, 0.512, center, 0.071, 0.932, 6.91, courses())
  for (let j = 0; j < 3; j++) {
    const u = center + (j - 1) * 1.779
    b.box(21.104, 2.531, u, 0.117, 1.696, 1.019, wood)
    b.box(21.168, 2.531, u, 0.064, 1.567, 0.906, '#514837')
    for (let i = -3; i <= 3; i++) b.box(21.207, 2.531, u + i * 0.127, 0.052, 1.561, 0.029, oak)
    for (const y of [1.789, 2.111, 2.951, 3.262]) b.box(21.212, y, u, 0.056, 0.041, 0.914, oak)
    b.box(21.147, 1.668, u, 0.291, 0.118, 1.161, courses())
  }
  b.box(20.96, 2.19, center, 0.214, 4.51, 7.07, wall)
  b.box(16.44, 4.27, center, 9.28, 0.15, 7.42, wood)
  // Tiled slopes and a stepped gable cap close the rear from above.
  for (const s of [-1, 1]) {
    const z = center + s * 3.444
    b.box(16.5, 2.16, z, 9.05, 4.45, 0.18, wall)
    b.box(16.5, 0.55, z, 9.05, 1.05, 0.228, courses())
    b.box(16.52, 2.546, z - s * 0.117, 8.945, 2.61, 0.079, '#473129')
    b.panel(16.438, 2.507, z - s * 0.204, 8.602, 2.299, screen, s < 0 ? 0 : Math.PI)
    for (let i = 0; i < 8; i++) {
      const x = 12.688 + i * 1.074
      b.box(x, 2.505, z - s * 0.172, 1.02, 2.277, 0.057, '#dbc49c')
      for (const k of [-1, 0, 1]) b.box(x + k * 0.265, 2.505, z - s * 0.22, 0.035, 2.288, 0.055, wood)
      for (const y of [1.462, 1.596, 2.057, 3.398, 3.55])
        b.box(x, y, z - s * 0.212, 1.057, 0.041, 0.062, dark)
    }
    for (let i = 0; i < 4; i++) {
      const x = 13.231 + i * 2.165
      b.box(x, 2.438, z + s * 0.112, 1.786, 1.816, 0.083, dark)
      b.box(x, 2.438, z + s * 0.171, 1.584, 1.614, 0.059, '#8f8167')
      for (let k = -4; k <= 4; k++)
        b.box(x + k * 0.171, 2.438, z + s * 0.216, 0.044, 1.683, 0.049, wood)
      for (const h of [1.611, 1.821, 2.913, 3.242])
        b.box(x, h, z + s * 0.221, 1.665, 0.047, 0.054, wood)
      b.box(x, 1.487, z + s * 0.186, 1.911, 0.128, 0.248, courses())
    }
    for (const y of [1.167, 3.805]) b.box(16.46, y, z - s * 0.184, 8.911, 0.132, 0.196, wood)
    b.box(16.52, 4.859, center + s * 1.919, 9.42, 0.168, 4.1, '#494945', s * 0.309)
    for (let i = 0; i < 49; i++)
      b.pole(
        12.12 + i * 0.186,
        4.963,
        center + s * 1.919,
        0.119,
        4.133,
        i % 3 ? '#575859' : '#5f6060',
        half + s * 0.309,
      )
  }
  b.box(16.58, 5.57, center, 9.544, 0.212, 0.309, '#676964')
  for (let i = 0; i < 4; i++) {
    const w = 7.312 - i * 1.855
    b.box(20.963, 4.536 + i * 0.415, center, 0.256, 0.506, w, wall)
    b.box(20.963, 4.795 + i * 0.415, center, 0.393, 0.137, w + 0.121, '#484846')
  }
  for (let j = 0; j < 13; j++) b.box(12.389 + j * 0.683, 4.104, center, 0.111, 0.194, 6.744, dark)
  for (const x of [12.261, 15.006, 17.746, 20.476]) {
    b.box(x, 3.813, center, 0.226, 0.361, 6.795, wood)
    for (const s of [-1, 1]) {
      const z = center + s * 3.167
      b.pole(x, 2.206, z, 0.216, 3.35, dark)
      b.pole(x, 0.842, z, 0.289, 0.434, '#776856')
      rail(b, [x, 3.076, z], [x, 3.735, z - s * 0.786], 0.132, wood)
    }
  }
  for (const z of [-3.362, 0.476]) {
    b.box(16.418, 3.764, z, 8.437, 0.085, 0.09, dark)
    for (const x of [13.34, 15.591, 17.74, 19.84]) {
      b.pole(x, 3.503, z, 0.025, 0.636, dark)
      b.pole(x, 3.104, z, 0.348, 0.213, cream)
      b.pole(x, 2.982, z, 0.385, 0.063, light)
    }
  }
  // Avoid daylight leaking through the return where the old shop meets the higher hall.
  for (const s of [-1, 1]) {
    const z = center + s * 1.654
    b.box(10.55, 1.955, z, 0.066, 1.387, 0.526, wood)
    b.box(10.588, 1.955, z, 0.025, 1.257, 0.446, cream)
    b.panel(10.607, 1.955, z, 0.398, 0.405, sign(s > 0 ? '阅' : '读', cream, wood, 1), half)
    for (const y of [1.453, 2.456]) b.box(10.606, y, z, 0.024, 0.036, 0.308, wood)
    b.box(10.567, 0.811, center + s * 2.117, 0.109, 0.36, 2.132, wood)
  }
  b.box(12.078, 3.85, center, 0.179, 1.186, 6.956, wall)
  b.box(10.485, 2.756, center, 0.122, 0.2, 2.166, courses())
  for (const s of [-1, 1]) {
    b.box(10.495, 1.749, center + s * 0.985, 0.132, 2.265, 0.187, courses())
    b.box(11.241, 1.669, center + s * 2.91, 0.451, 2.08, 0.92, dark)
    for (let j = 0; j < 5; j++) {
      const y = 0.796 + j * 0.397,
        z = center + s * 2.91
      b.box(11.276, y, z, 0.546, 0.052, 0.945, oak)
      for (let k = 0; k < 6; k++)
        b.box(
          11.359,
          y + 0.194,
          z - 0.357 + 0.134 * k,
          0.219,
          0.314 - 0.031 * (k % 3),
          0.116,
          ['#b89167', '#85724c', '#c2b089', '#9c5340'][(k + j) % 4],
        )
    }
  }
}

const wing = new T.BufferGeometry()
wing.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    [
      0, 0, 0, 0.16, 0.38, -0.47, 0.52, 0.59, -0.3, 0.32, 0.285, 0.055, 0.368, 0.443, 0.398, 0.094,
      0.16, 0.357,
    ],
    3,
  ),
)
wing.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5])
wing.computeVertexNormals()
const origami = new T.MeshStandardMaterial({ side: T.DoubleSide, flatShading: true })
function butterfly(b: Batch, x: number, y: number, z: number, r: number, angle: number, color: string) {
  for (const s of [-1, 1])
    b.add(wing, x, y, z, r, r, r, origami, 0, angle + (s < 0 ? Math.PI : 0), 0, new T.Color(color))
  b.box(x, y + 0.019, z, 0.014, 0.041, r * 0.425, '#69432a', 0, angle)
}
function board() {
  const map = canvas(640, 428, (g) => {
    g.fillStyle = '#fff0d1'
    g.fillRect(0, 0, 640, 428)
    g.textAlign = 'center'
    g.font = 'bold 66px KaiTi,serif'
    g.fillStyle = '#25615d'
    g.fillText('立夏拾光', 320, 106)
    g.font = 'bold 85px KaiTi,serif'
    g.fillStyle = '#984329'
    g.fillText('折只蝴蝶', 320, 227)
    g.strokeStyle = '#7b4e38'
    g.lineWidth = 5
    g.strokeRect(12, 12, 616, 404)
    for (const i of [-1, 0, 1]) {
      const x = 320 + i * 182
      g.fillStyle = ['#bc673a', '#3c7877', '#e19c35'][i + 1]
      g.beginPath()
      g.moveTo(x - 65, 363)
      g.lineTo(x, 276)
      g.lineTo(x + 65, 363)
      g.fill()
      if (i === 1) {
        g.beginPath()
        g.moveTo(x - 65, 276)
        g.lineTo(x, 363)
        g.lineTo(x + 65, 276)
        g.fill()
      }
      if (i === -1) {
        g.strokeRect(x - 61, 271, 122, 111)
      }
    }
  })
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.18,
  })
}
function tableTop(b: Batch, x: number, z: number, w: number) {
  b.ao(x, z, w + 0.831, 1.557, landing + 0.003)
  b.box(x, 1.373, z, w, 0.099, 0.907, oak)
  b.box(x, 1.294, z, w - 0.077, 0.096, 0.829, wood)
  for (const s of [-1, 1]) {
    for (const k of [-1, 1])
      b.box(x + s * (w * 0.5 - 0.137), 0.966, z + k * 0.325, 0.089, 0.708, 0.089, dark)
    b.box(x + s * (w * 0.5 - 0.138), 0.824, z, 0.083, 0.077, 0.743, wood)
  }
}
function paperTable(b: Batch) {
  const z = 0.456
  tableTop(b, table, z, 3.25)
  for (const i of [-1, 0, 1]) {
    const x = table + i * 1.074
    for (const s of [-1, 1]) {
      const v = z + s * 0.681
      b.pole(x, 1.038, v, 0.418, 0.096, oak)
      for (const k of [-1, 1])
        for (const l of [-1, 1]) b.pole(x + k * 0.122, 0.812, v + l * 0.119, 0.044, 0.382, wood)
      b.ao(x, v, 0.757, 0.757, landing + 0.004)
    }
    const paper = ['#b9463b', '#2e847d', '#efb03c']
    for (let k = 0; k < 4; k++)
      b.box(
        x - 0.277,
        1.431 + k * 0.011,
        z - 0.197,
        0.241,
        0.01,
        0.241,
        paper[(i + k + 1) % 3],
        0,
        (i + k) * 0.145,
      )
    butterfly(b, x - 0.012, 1.437, z - 0.156, 0.216, i * 0.956, paper[i + 1])
    butterfly(b, x - 0.254, 1.431, z + 0.169, 0.18, i + 0.4, paper[(i + 2) % 3])
    b.pole(x + 0.268, 1.492, z + 0.091, 0.097, 0.138, cream)
    for (let k = 0; k < 4; k++)
      b.pole(x + 0.244 + k * 0.014, 1.615, z + 0.091, 0.014, 0.207, k % 2 ? wood : dark, 0.072 * k)
  }
  b.box(15.302, 1.634, 0.787, 0.598, 0.423, 0.033, dark)
  b.panel(15.302, 1.634, 0.765, 0.56, 0.389, board(), Math.PI)
}

function readingDesks(b: Batch) {
  const covers = ['#647373', '#b7563d', '#b09255', '#766d5b', '#c17652', '#65785d']
  for (const [n, x] of desks.entries()) {
    tableTop(b, x, row, 1.825)
    for (const s of [-1, 1]) {
      const u = x + s * 1.169
      b.ao(u, row, 0.895, 0.855, landing + 0.006)
      b.box(u, 1.061, row, 0.529, 0.067, 0.547, wood)
      for (const j of [-1, 1]) {
        b.pole(u + s * 0.213, 1.071, row + j * 0.229, 0.053, 0.9, dark)
        b.pole(u - s * 0.189, 0.86, row + j * 0.229, 0.052, 0.453, dark)
        b.box(u, 1.26, row + j * 0.229, 0.527, 0.046, 0.052, wood)
        b.pole(u - s * 0.187, 1.186, row + j * 0.229, 0.041, 0.191, wood)
      }
      b.box(u + s * 0.247, 1.505, row, 0.059, 0.117, 0.647, wood)
      b.box(u + s * 0.22, 1.317, row, 0.039, 0.32, 0.126, dark)
      b.box(u + s * 0.219, 1.452, row, 0.068, 0.049, 0.502, oak)
      // Book edges, a crease and two printed pages.
      const q = x + s * 0.548
      b.box(q, 1.437, row, 0.312, 0.024, 0.398, covers[2 * n + 1 + s])
      for (const j of [-1, 1]) {
        b.box(q, 1.464, row + j * 0.099, 0.294, 0.032, 0.193, cream, -j * 0.092)
        for (let l = 0; l < 8; l++)
          b.box(
            q - 0.105 + 0.029 * l,
            1.484,
            row + j * 0.097,
            0.005,
            0.003,
            0.142 - 0.013 * (l % 4),
            '#816649',
            -j * 0.092,
          )
      }
      b.pole(q, 1.482, row - s * 0.297, 0.078, 0.117, '#f1dac3')
      b.pole(q, 1.542, row - s * 0.297, 0.061, 0.004, '#805734')
    }
    for (let k = 0; k < 4; k++) {
      b.box(x, 1.44 + k * 0.04, row - 0.157, 0.265, 0.039, 0.221, cream, 0, k * 0.147)
      b.box(x, 1.462 + k * 0.04, row - 0.157, 0.277, 0.008, 0.23, covers[n + k], 0, k * 0.147)
    }
    b.pole(x, 1.44, row + 0.094, 0.211, 0.04, oak)
    b.pole(x, 1.61, row + 0.094, 0.023, 0.341, wood)
    b.pole(x, 1.815, row + 0.094, 0.228, 0.164, '#dbc296')
    b.pole(x, 1.731, row + 0.094, 0.239, 0.012, light)
  }
}
function counter(b: Batch) {
  const rand = rng(3171)
  b.ao(18.931, -1.4, 1.649, 3.884, landing + 0.003)
  b.box(18.933, 1.084, -1.4, 0.794, 0.896, 2.659, wood)
  b.box(18.933, 1.55, -1.4, 0.906, 0.134, 2.774, oak)
  for (let i = 0; i < 23; i++) b.box(18.518, 1.113, -2.664 + i * 0.115, 0.066, 0.767, 0.062, dark)
  b.panel(18.472, 1.124, -1.4, 1.024, 0.227, sign('阅 读 服 务', wood, cream, 4.5), -half)
  for (let i = 0; i < 4; i++) {
    b.box(18.748, 1.641 + i * 0.048, -0.529, 0.306, 0.046, 0.221, cream, 0, i * 0.164)
    b.box(
      18.748,
      1.667 + i * 0.048,
      -0.529,
      0.313,
      0.009,
      0.23,
      i % 2 ? '#947241' : '#637556',
      0,
      i * 0.164,
    )
  }
  b.box(18.846, 1.634, -1.316, 0.389, 0.028, 0.723, dark)
  for (let i = 0; i < 3; i++) {
    const v = -1.545 + i * 0.239
    b.pole(18.846, 1.761, v, 0.147, 0.224, i === 1 ? '#974437' : '#b69760')
    b.pole(18.846, 1.885, v, 0.159, 0.033, oak)
    b.box(18.773, 1.769, v, 0.013, 0.069, 0.072, cream)
  }
  b.box(18.971, 1.834, -2.147, 0.052, 0.387, 0.568, dark, 0, 0.092, -0.157)
  b.box(19.044, 1.716, -2.147, 0.034, 0.221, 0.052, '#554a40')
  b.box(19.044, 1.633, -2.147, 0.201, 0.031, 0.26, '#353c39')
  b.box(20.713, 2.24, -1.4, 0.292, 3.29, 6.619, dark)
  for (let i = -7; i <= 7; i++) b.box(20.511, 2.193, -1.4 + 0.164 * i, 0.142, 3.096, 0.099, wood)
  b.box(20.404, 2.935, -1.4, 0.257, 0.684, 2.548, oak)
  b.panel(20.264, 2.935, -1.4, 2.436, 0.579, sign('南 孔 书 屋', '#f5dfa4', dark, 4.25), -half)
  for (const s of [-1, 1]) {
    const z = -1.4 + s * 2.309
    for (const j of [-1, 1]) b.box(20.484, 2.183, z + j * 0.866, 0.413, 3.183, 0.061, wood)
    for (let n = 0; n < 7; n++) {
      const y = 0.733 + n * 0.464
      b.box(20.48, y, z, 0.429, 0.056, 1.691, wood)
      if (n === 6) break
      for (let i = 0; i < 14; i++) {
        const v = z - 0.777 + i * 0.118,
          h = 0.192 + rand() * 0.183
        b.box(
          20.422,
          y + 0.029 + h * 0.5,
          v,
          0.227,
          h,
          0.108,
          ['#af7b42', '#957865', '#adc4a8', '#975536', '#ceb08d', '#b79f77'][Math.floor(rand() * 6)],
        )
        if (i % 2) b.box(20.306, y + 0.092, v, 0.011, 0.032, 0.099, cream)
      }
    }
  }
}
export function readingRoom(b: Batch, wall: T.Material) {
  hall(b, wall)
  readingDesks(b)
  paperTable(b)
  counter(b)
}
