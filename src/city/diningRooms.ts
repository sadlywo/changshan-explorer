import { Matrix4 } from 'three'
import { type Batch } from '../world/batch'
import { kitchen } from '../save/game'
import { rng, sign, wall, tile } from '../world/materials'
import { rail, lantern, type LocalBox } from './landmarkShapes'
import { lit, clearPane } from './baimaGlass'
import type { Shop } from './diningFloor'
import { handwritten, panorama } from './diningPaint'
import { serve } from './diningFood'

const wood = '#804832',
  dark = '#442d26',
  steel = '#8c9695',
  edge = '#bec2b8'
const trays = ['#93221b', '#c0812f', '#7a9b33', '#32653d', '#bb5a31', '#c2c267', '#cfac78']
export function produce(b: Batch, x: number, y: number, z: number, seed: number) {
  const r = rng(seed * 579 + 35)
  b.box(x, y + 0.038, z, 0.59, 0.076, 0.43, seed % 2 ? '#a53425' : '#ceb17a')
  b.box(x, y + 0.075, z, 0.54, 0.035, 0.39, '#5a4324')
  for (let j = 0; j < 22; j++) {
    const u = r() - 0.5,
      v = r() - 0.5
    if (seed % 7 === 0 || seed % 7 === 3) {
      const a = x + u * 0.494,
        vv = z + v * 0.321,
        py = y + 0.131 + r() * 0.067
      b.box(
        a,
        py,
        vv,
        0.032,
        0.032,
        0.161,
        seed % 7 === 0 ? '#cf2210' : '#428035',
        r() * 0.46,
        r() * 3.14,
        0.21,
      )
      continue
    }
    b.sphere(
      x + u * 0.45,
      y + 0.148 - 0.09 * (u * u + v * v),
      z + 0.29 * v,
      0.075 + r() * 0.052,
      0.07 + r() * 0.054,
      0.12,
      trays[seed % 7],
    )
  }
}
function setTable(b: Batch, key: Shop, x: number, z: number, sample: boolean) {
  const warm = key === 'chungeng',
    compact = key === 'yaoji',
    frame = warm ? dark : wood
  b.ao(x, z, 3.27, 2.89, 0.18)
  b.box(x, 0.926, z, 1.58, 0.071, 0.89, warm ? '#684033' : compact ? '#dfb27a' : '#bbb3a3')
  b.box(x, 0.846, z, 1.47, 0.11, 0.825, frame)
  for (const s of [-1, 1]) {
    for (const u of [-1, 1]) {
      b.box(x + s * 0.69, 0.508, z + u * 0.34, 0.066, 0.68, 0.071, frame)
      const a = x + 0.444 * u,
        v = z + 0.7 * s
      for (const i of [-1, 1])
        for (const t of [-1, 1]) b.box(a + 0.187 * i, 0.387, v + t * 0.172, 0.039, 0.426, 0.04, frame)
      b.box(a, 0.612, v, 0.47, 0.066, 0.455, frame)
      if (!compact) {
        for (const i of [-1, 1])
          b.box(a + i * 0.196, 0.875, v + 0.19 * s, 0.041, 0.586, 0.039, frame, -s * -0.087)
        for (let j = 0; j < 3; j++)
          b.box(a, 1.127 - 0.135 * j, v + 0.205 * s, 0.42, 0.062, 0.039, frame)
      }
      const q = z + s * 0.264
      b.pole(a, 0.989, q, 0.136, 0.063, '#f6ece2')
      b.pole(a, 1.023, q, 0.123, 0.008, warm ? '#9b6746' : '#d4c7b0')
      for (const i of [-1, 1])
        b.box(a + 0.132 + i * 0.008, 0.97, q, 0.008, 0.009, 0.235, '#3f2923', 0, 0.11)
    }
  }
  b.box(x + 0.63, 1.023, z, 0.16, 0.113, 0.123, '#a63220')
  b.box(x + 0.63, 1.089, z, 0.105, 0.053, 0.026, '#f4eff0', 0, 0, 0.2)
  for (let j = 0; j < 2; j++) {
    b.pole(x - 0.662 + j * 0.09, 1.034, z, 0.075, 0.143, j ? '#7f2714' : '#473323')
    b.pole(x - 0.662 + j * 0.09, 1.122, z, 0.052, 0.039, '#cdaf62')
  }
  if (sample && key !== 'duoyuan') {
    const origin = b.parent.clone()
    b.parent.multiply(new Matrix4().makeTranslation(x, 0.962, z))
    serve(b, kitchen[key][0][0])
    b.parent.copy(origin)
  } else b.pole(x, 0.969, z, 0.184, 0.014, '#f8f4de')
}
function accessory(b: Batch, x: number, z: number, side: number) {
  const r = rng(140 + Math.round(z * 30))
  b.box(x, 1.38, z, 0.12, 2.41, 2.86, '#c6a588')
  for (let i = 0; i < 5; i++) {
    const y = 0.35 + 0.433 * i
    b.box(x + 0.251 * side, y, z, 0.55, 0.047, 2.86, '#ecdabe')
    for (let j = -5; j <= 5; j++) {
      const a = x + 0.282 * side,
        v = z + j * 0.251
      b.box(a, y + 0.171, v, 0.09, 0.29, 0.216, '#f6e9d7')
      const tint = ['#d79075', '#5b6288', '#7d9b7a', '#d7b56e', '#823735'][Math.floor(r() * 5)]
      b.sphere(a + 0.069 * side, y + 0.172, v, 0.086, 0.167, 0.154, tint)
      b.box(a + 0.116 * side, y + 0.161, v, 0.018, 0.034, 0.039, '#fff0bd')
    }
  }
}
export function roomBoxes(key: Shop): LocalBox[] {
  const shop = key === 'duoyuan'
  const boxes: LocalBox[] = [
    [-5.2, 0, 0.2, 10.6, 12],
    [5.2, 0, 0.2, 10.6, 12],
    [0, -5.2, 10.6, 0.2, 12],
    [-3.18, 5.165, 4.04, 0.22, 3.3],
    [3.18, 5.165, 4.04, 0.22, 3.3],
    [-0.16, -2.15, 8.26, 0.92, 1.37],
    [0, -4.63, 10.2, 0.88, 1.16],
    [-0.1, -3.21, 0.54, 0.45, 1.88],
  ]
  for (const s of [-1, 1]) {
    for (const z of [0.14, 3.07])
      boxes.push(shop ? [s * 2.828, z, 0.595, 2.86, 2.61] : [s * 3.06, z, 1.63, 1.88, 1.14])
    boxes.push([s * 1.149, 4.658, 0.092, 0.987, 2.94])
    if (shop) boxes.push([s * 4.78, 1.56, 0.66, 5.95, 2.58])
    if (key === 'chungeng') boxes.push([s * 3.84, 1.61, 2.42, 0.15, 3])
  }
  if (key === 'dazhong') boxes.push([-3.718, -3.143, 0.714, 0.791, 2.091])
  return boxes
}
function counter(b: Batch, key: Shop) {
  const shop = key === 'duoyuan',
    fine = key === 'chungeng',
    dong = key === 'donglu'
  b.box(-0.16, 0.598, -2.15, 8.21, 0.861, 0.891, fine ? wood : shop ? '#bb7652' : steel)
  b.box(-0.16, 1.06, -2.15, 8.33, 0.089, 0.953, fine ? '#af8357' : '#d9d2bd')
  for (let i = 0; i < 10; i++) {
    const x = i * 0.801 - 3.754
    b.box(x, 0.597, -1.69, 0.752, 0.735, 0.034, fine ? dark : shop ? '#dbb9a7' : '#727e7d')
    b.box(x, 0.814, -1.655, 0.26, 0.032, 0.032, edge)
    if (!fine && !shop && Math.abs(x) > 1.03) {
      if (key === 'yaoji' && i < 4) {
        for (let j = 0; j < 4; j++)
          b.pole(x, 1.147 + j * 0.057, -2.157, 0.284, 0.092, j % 2 ? '#e4cf97' : '#b98443')
      } else produce(b, x, 1.104, -2.14, i)
    }
  }
  b.ao(-0.16, -2.15, 10.4, 1.68, 0.18)
  if (fine) {
    const r = rng(397)
    for (let i = 0; i < 17; i++)
      for (let j = 0; j < 2; j++) {
        const x = -3.85 + 0.455 * i,
          z = -1.933 - j * 0.462
        const y = 1.12 + j * 0.167
        if (j) b.box(x, 1.18, z, 0.45, 0.158, 0.42, dark)
        b.pole(x, y, z, 0.393, 0.041, i % 2 ? '#d6a053' : '#e9ece3')
        b.pole(x, y + 0.024, z, 0.338, 0.025, trays[(i * 3 + j) % 7])
        for (let k = 0; k < 18; k++) {
          const a = r() * 6.283,
            d = Math.sqrt(r()) * 0.126
          b.box(
            x + d * Math.cos(a),
            y + 0.069 + r() * 0.02,
            z + d * Math.sin(a),
            0.026,
            0.022,
            0.102,
            ['#c8270c', '#f4c555', '#72a944', '#357126', '#f7ecb2', '#b3673c'][
              (i * 5 + j * 3 + (k % 3)) % 6
            ],
            r() * 0.287,
            r() * 3.14,
          )
        }
        for (let k = 0; k < 10; k++)
          b.sphere(
            x + (r() - 0.5) * 0.24,
            y + 0.056,
            z + (r() - 0.5) * 0.24,
            0.087,
            0.058,
            0.061,
            trays[(i + j * 2 + (k % 2)) % 7],
          )
      }
    b.box(-0.14, 1.31, -1.697, 8.04, 0.422, 0.031, clearPane)
    b.box(-0.14, 1.533, -1.697, 8.07, 0.032, 0.048, '#b38a52')
    b.box(-0.12, 2.827, -2.439, 5.54, 1.381, 0.097, wood)
    b.panel(-0.12, 2.827, -2.38, 5.4, 1.293, handwritten(true))
  } else {
    b.box(1.18, 1.259, -2.2, 0.4, 0.272, 0.081, '#353531', 0.07)
    b.box(1.18, 1.12, -2.2, 0.24, 0.06, 0.14, dark)
    if (shop) {
      b.box(0, 0.602, -4.637, 10.12, 0.858, 0.865, '#c69678')
      for (let i = -6; i < 7; i++) {
        b.box(i * 0.767, 0.613, -4.179, 0.731, 0.751, 0.045, '#dcbb94')
        b.box(i * 0.767, 0.958, -4.142, 0.188, 0.023, 0.045, wood)
        b.box(i * 0.767, 1.154, -4.531, 0.476, 0.245, 0.361, i % 2 ? '#b15b56' : '#a79f82')
        b.box(i * 0.767, 1.28, -4.531, 0.511, 0.054, 0.393, '#e0c5a9')
      }
      b.panel(0, 2.21, -5.067, 4, 1, sign('小枝饰品铺', '#934461', '#ffebd6'))
      return
    }
  }
  b.box(0, 0.585, -4.65, 10.2, 0.822, 0.84, steel)
  b.box(0, 1.021, -4.65, 10.14, 0.084, 0.88, edge)
  for (let k = 0; k < 8; k++) {
    const x = -4.039 + k * 0.728
    b.box(x, 2.007, -5.033, 0.713, 1.959, 0.118, '#cbd0ca')
    b.box(x, 0.642, -4.217, 0.689, 0.543, 0.072, '#66706d')
    b.box(x, 0.714, -4.173, 0.234, 0.037, 0.054, edge)
    for (let j = 0; j < 5; j++) b.box(x, 2.327, -3.802 + j * 0.102, 0.674, 0.057, 0.043, '#343736')
  }
  b.box(-1.509, 3.058, -2.863, 6.533, 0.715, 0.325, '#cfc9b8')
  b.box(-1.509, 2.656, -2.844, 6.556, 0.101, 0.357, steel)
  for (let i = 0; i < 4; i++) {
    const x = -3.552 + i * 1.397
    b.box(x, 3.04, -2.652, 1.349, 0.533, 0.088, '#e4dfd1')
    b.box(x, 2.866, -2.581, 0.243, 0.03, 0.053, steel)
    b.pole(x, 2.553, -2.794, 0.143, 0.136, lit)
  }
  if (key === 'dazhong') {
    b.box(-3.718, 1.11, -3.143, 0.714, 1.821, 0.681, steel)
    b.box(-3.718, 1.348, -2.794, 0.651, 1.206, 0.055, '#35403d')
    for (let j = 0; j < 4; j++) {
      b.box(-3.718, 0.815 + 0.277 * j, -2.748, 0.624, 0.034, 0.14, edge)
      for (let k = -2; k <= 2; k++)
        b.pole(
          -3.718 + 0.11 * k,
          0.951 + 0.277 * j,
          -2.721,
          0.099,
          0.198,
          (j + k) % 2 ? '#a83217' : '#e9a74b',
        )
    }
    b.box(-3.718, 1.39, -2.629, 0.627, 1.174, 0.022, clearPane)
  }
  for (let i = 0; i < 4; i++) {
    const x = -3.61 + i * 1.427
    b.pole(x, 1.096, -4.57, 0.633, 0.075, '#303232')
    b.sphere(x, 1.195, -4.57, 0.682, 0.226, 0.677, '#373b39')
    b.pole(x, 1.24, -4.57, 0.69, 0.038, '#191c1f')
    rail(b, [x, 1.224, -4.57], [x + 0.471, 1.31, -4.274], 0.055, dark)
    for (const h of [-1, 1]) b.sphere(x + 0.12 * h, 0.83, -4.198, 0.105, 0.111, 0.076, '#a8321f')
  }
  if (key === 'yaoji') {
    for (const u of [-3.62, -2.35]) {
      b.pole(u, 1.368, -4.573, 0.78, 0.511, edge)
      b.pole(u, 1.632, -4.573, 0.701, 0.033, '#e7ce93')
      for (let j = -1; j <= 1; j++)
        rail(b, [u + 0.11 * j, 1.54, -4.57], [u + 0.21 * j, 1.97, -4.3], 0.039, wood)
    }
    b.panel(-2.57, 2.689, -2.292, 3.439, 0.82, sign('黑鱼面　鲜切现煮', '#8e3019', '#fff5cc'))
    for (const x of [-4.142, -1.08]) b.pole(x, 3.281, -2.315, 0.031, 0.456, wood)
  }
  b.box(-1.49, 2.721, -4.52, 6.46, 0.583, 1.168, steel)
  b.box(-1.49, 2.37, -4.47, 6.57, 0.163, 1.31, '#525958')
  b.box(-1.49, 2.275, -3.948, 5.72, 0.039, 0.052, lit)
  b.box(-1.49, 3.2, -4.64, 1.117, 0.862, 0.772, edge)
  for (let j = 0; j < 2; j++) {
    b.box(3.36, 1.406 + j * 0.67, -4.79, 2.83, 0.06, 0.57, steel)
    for (let i = 0; i < 10; i++) {
      const x = 2.16 + i * 0.259,
        y = 1.59 + j * 0.67
      b.pole(x, y, -4.685, 0.163, 0.31, i % 2 ? '#512115' : '#b1622d')
      b.pole(x, y + 0.136, -4.685, 0.111, 0.123, '#a52818')
      b.pole(x, y - 0.028, -4.685, 0.165, 0.128, i % 3 ? '#dbc57e' : '#d85526')
    }
  }
  if (dong) {
    b.panel(-2.75, 2.746, -2.287, 4.301, 1.416, handwritten(false))
    b.box(-2.75, 2.746, -2.374, 4.414, 1.537, 0.137, '#939990')
  }
}
export function inside(b: Batch, key: Shop) {
  const fine = key === 'chungeng',
    shop = key === 'duoyuan'
  b.box(0, 0.113, 0, 10.6, 0.12, 10.6, tile)
  b.box(0, 3.614, 0, 10.6, 0.186, 10.6, wall)
  b.box(0, 1.78, -5.2, 10.6, 3.56, 0.194, wall)
  for (const s of [-1, 1]) {
    b.box(5.2 * s, 1.78, 0, 0.2, 3.56, 10.58, wall)
    b.box(5.069 * s, 0.409, 0, 0.064, 0.475, 10.41, fine ? wood : '#8e8476')
    if (fine) {
      b.panel(s * 5.083, 2, 1.69, 4.69, 2.56, panorama(), (-s * Math.PI) / 2)
      for (let i = 0; i < 12; i++) b.box(s * (2.8 + i * 0.2), 1.81, 1.61, 0.061, 3.28, 0.102, wood)
      for (let i = 0; i < 4; i++) b.box(s * 3.88, 0.5 + i * 0.844, 1.61, 2.41, 0.062, 0.13, dark)
    } else if (!shop) {
      for (let i = 1; i < 8; i++)
        b.box(s * 5.098, 0.19 + i * 0.408, 0.11, 0.016, 0.008, 10.16, '#bcb8ac')
      for (let i = -6; i <= 6; i++) b.box(s * 5.098, 1.86, i * 0.797, 0.016, 3.22, 0.009, '#c7beb5')
      b.panel(
        s * 5.074,
        2.1,
        1.62,
        3.84,
        1.296,
        sign(
          key === 'yaoji' ? '鲜 切 黑 鱼　手 工 宽 面' : '小 炒　·　家 常 菜',
          '#fcf6e9',
          '#8d3026',
          4,
        ),
        (-s * Math.PI) / 2,
      )
    }
    for (const z of [0.14, 3.07]) {
      if (shop) {
        accessory(b, 5.02 * s, z, -s)
        accessory(b, s * 3.06, z, -s)
      } else setTable(b, key, s * 3.06, z, z > 2 && s === 1)
    }
    for (const z of [3.09, 0.13, -2.88]) {
      const x = s * 2.52
      if (fine) {
        b.pole(x, 3.261, z, 0.028, 0.549, dark)
        lantern(b, x, 2.712, z, 0.348, '#ff982b')
      } else {
        b.box(x, 3.455, z, 1.356, 0.105, 0.36, '#aeaca5')
        b.box(x, 3.384, z, 1.279, 0.044, 0.28, lit)
      }
    }
  }
  counter(b, key)
}
