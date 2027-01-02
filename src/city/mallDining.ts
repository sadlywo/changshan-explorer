import * as T from 'three'
import type { Batch } from '../world/batch'
import { sign, light, tile, wall, canvas } from '../world/materials'
import { rail, type LocalBox } from './landmarkShapes'
import {
  foodX,
  foodZ,
  foodHalf,
  foodTread,
  foodRun,
  foodLanding,
  upperX,
  upperY,
  foodDoor,
  galleryY,
  stepsPerFlight,
} from './mallFloor'

const cinder = '#302c2b',
  pine = '#a86635',
  walnut = '#693521',
  ivory = '#efe4cf',
  lacquer = '#942f22',
  steel = '#737778',
  half = Math.PI / 2,
  booths = [-3.493, 0.139, 3.799],
  mid = (foodX + upperX) / 2
const glow = new T.MeshStandardMaterial({
  color: '#b47635',
  emissive: '#d36d38',
  emissiveIntensity: 0.91,
})
const jade = new T.MeshStandardMaterial({
  color: '#128458',
  emissive: '#009652',
  emissiveIntensity: 0.793,
})
export const foodBoxes: LocalBox[] = [
  ...[-1, 1].map((s): LocalBox => [mid, foodZ + s * foodHalf, upperX - foodX, 0.155, 10.239]),
  [upperX, (-14.38 + foodZ - foodHalf) / 2, 0.231, 14.38 + foodZ - foodHalf, 13.77],
  [upperX, (7.4 + foodZ + foodHalf) / 2, 0.231, 7.4 - foodZ - foodHalf, 13.77],
  [19.473, foodDoor, 1.83, 0.191, 13.041],
  [22.58, foodDoor, 0.741, 0.191, 13.041],
  [19.532, -7.415, 1.415, 0.611, 10.28],
  [19.51, -6.759, 0.483, 0.459, 10.929],
  [22.57, -9.417, 0.586, 1.514, 10.043],
  [22.511, -4.284, 0.68, 2.843, 11.51],
  [20.761, 6.552, 4.197, 1.124, 11.41],
  ...booths.map((v): LocalBox => [19.901, v, 2.298, 2.695, 10.29]),
]

function stairwell(b: Batch) {
  // Above the bag shop and gallery only the narrow restaurant and stairwell
  // break through the third-floor mass. Every walkable plan point has a single y.
  const floor = (a: number, d: number) =>
    b.box(
      (upperX - 23.23) / 2,
      11.46,
      (a + d) / 2,
      23.23 + upperX,
      4.76,
      d - a,
      wall,
      0,
      0,
      0,
      '#ddcdb6',
    )
  floor(-14.475, foodZ - foodHalf)
  floor(foodZ + foodHalf, 7.455)
  b.box((foodX - 23.23) / 2, 11.46, foodZ, 23.23 + foodX, 4.76, foodHalf * 2, wall)
  b.box((upperX + 23.23) / 2, 6.817, -3.514, 23.23 - upperX, 4.614, 21.817, ivory)
  for (const [start, end] of [
    [-14.41, foodZ - foodHalf],
    [foodZ + foodHalf, 7.396],
  ]) {
    b.box(upperX, 9.149, (start + end) / 2, 0.231, 9.114, end - start, '#cdbba3')
    b.box(upperX - 0.121, 4.73, (start + end) / 2, 0.061, 0.319, end - start, walnut)
  }
  b.box(upperX - 0.156, 6.636, -6.574, 0.071, 2.596, 4.55, walnut)
  b.panel(
    upperX - 0.198,
    6.651,
    -6.574,
    4.285,
    2.391,
    sign('炭香烤肉　 3F', lacquer, ivory, 1.83, 'bold', '沿后侧楼梯上楼'),
    -half,
  )
  b.box(upperX - 0.151, 6.551, -12.589, 0.078, 1.171, 2.349, walnut)
  b.panel(
    upperX - 0.198,
    6.551,
    -12.589,
    2.273,
    1.091,
    sign('三楼餐饮', lacquer, ivory, 2.15, 'bold', '楼梯在左侧'),
    -half,
  )
  const delta = (upperY - galleryY) / 2,
    step = delta / stepsPerFlight
  b.box(mid, galleryY + delta / 2, foodZ, foodLanding, delta, foodHalf * 2, walnut)
  b.box(mid, galleryY + delta - 0.029, foodZ, foodLanding, 0.058, foodHalf * 2, ivory)
  for (let j = 0; j < 2; j++) {
    const x0 = foodX + j * (foodRun + foodLanding),
      y0 = galleryY + j * delta
    for (let i = 0; i < stepsPerFlight; i++) {
      const x = x0 + foodTread * (i + 0.5),
        y = y0 + (i + 1) * step
      b.box(x, (galleryY + y) / 2, foodZ, foodTread, y - galleryY, foodHalf * 2, walnut)
      b.box(x, y - 0.031, foodZ, foodTread + 0.004, 0.061, foodHalf * 2, ivory)
      b.box(x - 0.126, y + 0.002, foodZ, 0.031, 0.007, 1.922, cinder)
      b.box(x - 0.159, y - 0.067, foodZ, 0.02, 0.024, 1.866, light)
    }
    for (const s of [-1, 1]) {
      const z = foodZ + foodHalf * s
      for (const dy of [0.178, 1.102]) {
        rail(b, [x0, y0 + dy, z], [x0 + foodRun, y0 + delta + dy, z], 0.102, dy > 1 ? walnut : pine)
        if (!j) b.box(mid, y0 + delta + dy, z, foodLanding, 0.102, 0.103, dy > 1 ? walnut : pine)
      }
      for (let i = 0; i <= stepsPerFlight; i++)
        b.box(x0 + i * foodTread, y0 + 0.591 + i * step, z, 0.042, 1.044, 0.061, i % 3 ? cinder : pine)
      b.box(
        x0 + foodRun / 2,
        y0 + delta / 2 - 0.142,
        z,
        Math.hypot(foodRun, delta),
        0.271,
        0.075,
        walnut,
        0,
        0,
        Math.atan2(delta, foodRun),
      )
    }
  }
  // The bottom of this opening stays visible beneath the suspended signs.
  b.box(foodX - 0.719, 7.841, foodZ, 0.139, 0.829, 2.791, lacquer)
  b.panel(foodX - 0.799, 7.841, foodZ, 2.693, 0.761, sign('3F　炭香烤肉', lacquer, ivory, 3.51), -half)
  for (const z of [foodZ - 0.876, foodZ + 0.876]) b.pole(foodX - 0.719, 8.596, z, 0.042, 0.738, cinder)
  b.box(16.1, 12.756, foodZ, 5.121, 0.079, 0.132, light)
  for (const z of [foodZ - 0.904, foodZ + 0.904]) b.box(13.897, 13.244, z, 9.312, 0.872, 0.282, cinder)
  b.box(18.286, 11.811, foodZ, 0.131, 0.537, 1.926, lacquer)
  b.panel(18.211, 11.811, foodZ, 1.878, 0.493, sign('餐饮　→', lacquer, ivory, 3.87), -half)
  b.panel(18.363, 11.811, foodZ, 1.878, 0.493, sign('2F　下楼', cinder, ivory, 3.87), half)
  for (const z of [foodZ - 0.721, foodZ + 0.721]) b.pole(18.286, 12.787, z, 0.039, 1.596, cinder)
}

function coin(word: string) {
  const map = canvas(240, 240, (g) => {
    g.fillStyle = '#03a862'
    g.fillRect(0, 0, 240, 240)
    g.strokeStyle = '#bfefbd'
    g.lineWidth = 4
    g.beginPath()
    g.arc(120, 120, 112, 0, Math.PI * 2)
    g.stroke()
    g.fillStyle = '#ffffe8'
    g.font = 'bold 172px KaiTi'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText(word, 120, 127, 181)
    g.globalCompositeOperation = 'destination-in'
    g.beginPath()
    g.arc(120, 120, 116, 0, Math.PI * 2)
    g.fill()
  })
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#ffffff',
    emissiveIntensity: 0.819,
    alphaTest: 0.37,
  })
}
// Viewed from the landing, the local +X sign is the left-hand character.
const letters = [coin('肉'), coin('烤')]

function waitChair(b: Batch, x: number, z: number, a: number) {
  const c = Math.cos(a),
    s = Math.sin(a)
  function part(dx: number, y: number, dz: number, w: number, h: number, d: number) {
    b.box(x + dx * c + dz * s, upperY + y, z - dx * s + dz * c, w, h, d, '#515558', 0, a)
  }
  part(0, 0.444, 0, 0.442, 0.063, 0.442)
  part(0, 0.766, 0.18, 0.431, 0.165, 0.064)
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      part(sx * 0.158, sz > 0 ? 0.382 : 0.214, sz * 0.174, 0.037, sz > 0 ? 0.764 : 0.431, 0.032)
}

function shopfront(b: Batch) {
  const z = foodDoor
  b.box(20.857, 9.135, -3.493, 4.578, 0.089, 21.822, ivory)
  b.ground(20.866, upperY + 0.005, -11.423, 4.537, 5.642, tile, 2.47)
  b.box(23.001, 11.443, -3.494, 0.356, 4.682, 21.918, ivory)
  b.box(20.864, 11.444, -14.302, 4.582, 4.614, 0.344, '#bdaf9a')
  b.box(20.825, 11.444, 7.309, 4.639, 4.614, 0.349, lacquer)
  b.box(20.775, 13.328, -11.369, 4.245, 0.351, 5.218, cinder)
  for (let i = 0; i < 18; i++) b.box(18.734 + 0.242 * i, 13.104, -11.369, 0.021, 0.091, 5.366, steel)
  for (let i = 0; i < 22; i++) b.box(20.775, 13.103, -13.893 + 0.239 * i, 4.301, 0.089, 0.024, steel)
  b.box(21.047, 13.039, -11.896, 3.239, 0.052, 0.053, light)
  b.box(20.798, 12.999, z - 0.129, 4.377, 0.35, 1.269, ivory)
  b.box(20.784, 12.261, z, 4.441, 1.11, 0.433, lacquer)
  b.panel(
    20.785,
    12.254,
    z - 0.233,
    4.273,
    0.984,
    sign('炭 香 烤 肉', lacquer, ivory, 4.41, 'bold', '果木炭火　 ·　 现烤现享'),
    Math.PI,
  )
  for (const x of [19.27, 20.659, 22.218]) b.pole(x, 12.821, z - 0.419, 0.127, 0.036, light)
  for (const [i, x] of [19.508, 22.531].entries()) {
    const w = i ? 0.668 : 1.711
    b.box(x, 9.342, z, w, 0.317, 0.245, cinder)
    for (let k = 0; k < (i ? 4 : 9); k++)
      b.box(x - w / 2 + 0.081 + k * 0.193, 10.609, z, 0.081, 2.427, 0.128, pine)
    b.box(x, 10.088, z, w, 0.096, 0.124, pine)
    b.pole(x, 10.978, z - 0.123, 0.611, 0.096, jade, half)
    b.panel(x, 10.978, z - 0.185, 0.607, 0.608, letters[i], Math.PI)
  }
  for (const x of [19.038, 19.508, 19.978]) waitChair(b, x, z - 0.376, 0)
  for (const v of [-9.159, -9.642, -10.125]) waitChair(b, 22.498, v, half)
  const x = 19.51
  b.box(x, 9.651, -7.412, 1.405, 0.937, 0.591, '#52382d')
  b.box(x, 10.137, -7.412, 1.431, 0.106, 0.673, pine)
  b.box(x, 9.427, -7.735, 1.389, 0.046, 0.044, glow)
  b.panel(x, 9.783, -7.718, 1.341, 0.379, sign('接 待 台', walnut, ivory, 3.51), Math.PI)
  b.box(19.121, 10.308, -7.416, 0.358, 0.248, 0.053, cinder)
  b.box(19.121, 10.211, -7.416, 0.188, 0.069, 0.201, cinder)
  b.box(19.901, 10.293, -7.483, 0.232, 0.209, 0.211, '#df9f2d')
  for (let j = 0; j < 9; j++) b.pole(19.82 + j * 0.021, 10.472, -7.501, 0.015, 0.361, pine)
}

function dinner(b: Batch, x: number, v: number, index: number) {
  const y = 10.022
  b.pole(x, y + 0.012, v, 0.671, 0.03, steel)
  b.pole(x, y + 0.028, v, 0.615, 0.029, cinder)
  b.pole(x, y + 0.036, v, 0.5, 0.019, '#4a4338')
  for (let j = 0; j < 24; j++) {
    const a = (Math.PI * j) / 12
    b.box(
      x + Math.sin(a) * 0.282,
      y + 0.043,
      v + Math.cos(a) * 0.282,
      0.019,
      0.011,
      0.053,
      j % 3 ? '#211311' : glow,
      0,
      a,
    )
  }
  const raw = index === 0
  for (const s of [-1, 1]) {
    const u = x + s * 0.425
    b.pole(u, y + 0.025, v, 0.208, 0.037, ivory)
    b.pole(u, y + 0.041, v, 0.184, 0.021, cinder)
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4
      b.sphere(
        u + 0.062 * Math.sin(a),
        y + 0.069,
        v + 0.049 * Math.cos(a),
        0.063,
        0.054,
        0.089,
        i % 2 ? '#609146' : '#8db94d',
      )
    }
    b.box(u, y + 0.064, v + 0.213, 0.201, 0.078, 0.129, walnut)
    b.box(u, y + 0.109, v + 0.213, 0.171, 0.024, 0.106, s === 1 ? '#ca5441' : '#c7a966')
    b.pole(u, y + 0.081, v - 0.237, 0.101, 0.133, ivory)
    b.pole(u, y + 0.151, v - 0.237, 0.083, 0.011, walnut)
    for (const t of [-1, 1]) b.box(u + s * 0.138 + t * 0.009, y + 0.014, v, 0.009, 0.019, 0.312, cinder)
  }
  for (let i = 0; i < 4; i++) {
    const a = 0.156 * (i - 1.41),
      u = x - 0.126 + i * 0.081
    b.box(u, y + 0.055, v, 0.067, 0.019, 0.253, raw ? '#b53c2e' : '#c08344', 0, a)
    for (let j = 0; j < 5; j++)
      b.box(
        u + 0.082 * (j - 2) * a,
        y + 0.066,
        v + 0.043 * (j - 2),
        0.061,
        0.004,
        0.012,
        raw ? '#f4c0ab' : '#844528',
        0,
        0.277 + a,
      )
  }
  for (let i = 0; i < 9; i++) {
    const a = 0.697 * i,
      u = x + 0.211 * Math.sin(a),
      t = v + 0.211 * Math.cos(a)
    if (Math.abs(t - v) < 0.145 && Math.abs(u - x) < 0.189) continue
    b.pole(u, y + 0.063, t, 0.044, 0.106, raw ? '#dc895c' : '#b86432', half, 0)
    if (!raw) b.sphere(u, y + 0.071, t, 0.032, 0.025, 0.029, '#c98955')
  }
}

function booth(b: Batch, v: number, index: number) {
  const x = 19.887
  b.ao(x, v, 2.836, 3.323, 9.204)
  for (const s of [-1, 1]) {
    b.box(x, 9.406, v + s * 0.984, 1.961, 0.408, 0.595, cinder)
    b.box(x, 9.615, v + s * 0.987, 1.939, 0.153, 0.637, '#4e4743')
    b.box(x, 9.766, v + s * 1.257, 2.078, 1.148, 0.148, cinder)
    b.box(x, 10.384, v + s * 1.257, 2.106, 0.108, 0.202, pine)
    for (let j = 0; j < 8; j++)
      b.box(x - 0.833 + j * 0.237, 9.906, v + s * 1.169, 0.23, 0.783, 0.071, '#48403b')
    for (const d of [-1, 1]) b.box(x + s * 0.504, 9.573, v + d * 0.271, 0.077, 0.741, 0.077, cinder)
  }
  b.box(x, 9.945, v, 1.737, 0.127, 0.872, walnut)
  for (let i = 0; i < 7; i++)
    b.box(x, 10.001, v + 0.122 * (i - 3), 1.731, 0.042, 0.118, i % 2 ? '#c38142' : '#b5793f')
  dinner(b, x, v, index)
  b.pole(x, 12.278, v, 0.106, 2.157, cinder)
  for (let i = 0; i < 5; i++) b.pole(x, 11.156 + i * 0.042, v, 0.352 - i * 0.049, 0.052, cinder)
  b.pole(x, 11.113, v, 0.311, 0.045, glow)
  b.box(18.747, 11.137, v, 0.104, 1.831, 2.246, walnut)
  b.panel(
    18.808,
    11.137,
    v,
    2.152,
    1.763,
    sign(['果木炭火', '慢火细烤', '趁热分享'][index], lacquer, ivory, 1.24, 'bold', '炭香烤肉'),
    half,
  )
}
function condiments(b: Batch) {
  // Self-service table has separate recessed trays, tongs and a napkin box.
  b.box(22.496, 9.644, -4.284, 0.639, 0.867, 2.759, walnut)
  b.box(22.466, 10.074, -4.284, 0.72, 0.066, 2.833, steel)
  for (let i = 0; i < 7; i++) {
    const v = -5.376 + i * 0.357
    b.box(22.418, 10.127, v, 0.451, 0.044, 0.295, ivory)
    b.box(
      22.418,
      10.149,
      v,
      0.418,
      0.023,
      0.263,
      ['#a44222', '#b48246', '#538339', '#eaad41', '#c58a56', '#ceb4a2', '#613723'][i],
    )
    b.pole(22.329, 10.185, v, 0.087, 0.033, steel)
    b.box(22.231, 10.219, v, 0.188, 0.022, 0.027, steel, 0, 0, -0.286)
  }
  b.panel(22.719, 10.907, -4.283, 2.577, 0.627, sign('自助调料', lacquer, ivory, 4.12), -half)
  for (const side of [-1, 1]) b.pole(22.192, 10.572, -4.284 + side * 1.349, 0.043, 0.918, cinder)
  b.box(22.392, 11.038, -4.284, 0.653, 0.073, 2.776, walnut)
  b.box(22.34, 10.997, -4.284, 0.048, 0.035, 2.601, light)
  b.box(20.792, 9.713, 6.562, 4.093, 1.051, 1.036, walnut)
  b.box(20.792, 10.263, 6.562, 4.135, 0.101, 1.137, ivory)
  b.panel(20.792, 11.871, 7.117, 3.852, 0.962, sign('茶水　 ·　 餐具', lacquer, ivory, 4.03), Math.PI)
  for (const x of [19.372, 19.781]) {
    b.pole(x, 10.651, 6.526, 0.344, 0.671, steel)
    b.pole(x, 11.002, 6.526, 0.365, 0.108, cinder)
    b.box(x, 10.617, 6.318, 0.077, 0.109, 0.132, cinder)
    b.panel(x, 10.814, 6.344, 0.191, 0.109, sign('温茶', lacquer, ivory, 1.8), Math.PI)
  }
  for (let i = 0; i < 8; i++) {
    const x = 20.227 + i * 0.302
    for (let j = 0; j < 4; j++) b.pole(x, 10.351 + j * 0.051, 6.336, 0.211, 0.046, ivory)
    b.box(x, 10.433, 6.687, 0.246, 0.219, 0.162, cinder)
    for (let j = 0; j < 8; j++) b.pole(x - 0.091 + j * 0.024, 10.658, 6.687, 0.017, 0.297, pine)
  }
}
export function mallDining(b: Batch) {
  stairwell(b)
  shopfront(b)
  b.box(20.722, 9.173, -0.809, 4.298, 0.049, 15.636, '#6c5240')
  for (const s of [-1, 1]) {
    const x = 20.762 + s * 2.073
    b.box(x, 11.489, -0.837, 0.147, 4.577, 15.637, lacquer)
    b.box(x - s * 0.061, 9.347, -0.827, 0.13, 0.298, 15.644, walnut)
    b.box(x - s * 0.067, 12.616, -0.827, 0.161, 0.128, 15.639, glow)
    b.box(x - s * 0.146, 12.741, -0.827, 0.304, 0.133, 15.643, cinder)
  }
  b.box(20.767, 13.372, -0.793, 4.173, 0.424, 15.693, cinder)
  for (let i = 0; i < 11; i++) b.box(20.777, 13.144, -8.051 + i * 1.391, 4.111, 0.139, 0.142, '#211c1a')
  b.pole(21.965, 12.867, -0.803, 0.252, 15.519, steel, half)
  for (let i = 0; i < 7; i++) b.pole(21.965, 12.867, -7.871 + i * 2.367, 0.278, 0.091, cinder, half)
  condiments(b)
  for (const [j, v] of booths.entries()) booth(b, v, j)
}
