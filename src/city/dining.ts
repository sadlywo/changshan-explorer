import { Matrix4 } from 'three'
import type { Batch } from '../world/batch'
import { glass, sign, wall, tile, parkTile, light } from '../world/materials'
import { lantern, rail, type Landmark, type LocalBox } from './landmarkShapes'
import { blueGlass, clearPane, lit } from './baimaGlass'
import { streetTree } from './canopy'
import { inside, produce, roomBoxes } from './diningRooms'
import { fascia } from './diningPaint'
import { transform, units, type Shop } from './diningFloor'

const line = '#40423f',
  wood = '#693d2a',
  trim = '#cfc3a6',
  green = '#2f8065'
const angle = Math.PI / 2
function tree(b: Batch, x: number, z: number, id: number) {
  const origin = b.parent.clone()
  b.parent.multiply(new Matrix4().makeTranslation(x, 0, z))
  streetTree(b, id, true)
  b.parent.copy(origin)
  b.ao(x, z, 1.95, 1.96, 0.153)
}
function upper(b: Batch, key: Shop) {
  const white = key === 'dazhong',
    mesh = key === 'donglu',
    fine = key === 'chungeng',
    n = white ? 2 : key === 'tiantian' ? 3 : 2
  b.box(0, 4 + n * 1.59, 0, 10.6, 3.18 * n + 1, 10.52, wall)
  for (let i = 0; i < n; i++) {
    const y = 6.24 + i * 3.18
    b.box(0, y - 1.58, 5.28, 10.6, 0.156, 0.27, '#b9ac94')
    if (mesh || fine)
      for (let j = 0; j < 12; j++) b.box(0, y - 1.41 + j * 0.264, 5.263, 10.58, 0.014, 0.017, '#b9b4ac')
    for (const u of [-3.43, 0, 3.43]) {
      const w = white || fine ? 3.25 : 2.39,
        h = white ? 2.3 : 1.9
      b.box(u, y, 5.293, w + 0.16, h + 0.2, 0.12, fine ? wood : line)
      b.box(u, y - h * 0.5 - 0.087, 5.394, w + 0.28, 0.105, 0.34, trim)
      for (let s of [-1, 1]) {
        b.box(u + s * w * 0.256, y, 5.364, w * 0.477, h, 0.052, blueGlass((i + (u === 0 ? 1 : 0)) % 3))
        b.box(u + s * w * 0.254, y + h * 0.204, 5.42, w * 0.489, 0.044, 0.062, line)
      }
      if (mesh) {
        b.box(u, y + 1.16, 5.536, w + 0.22, 0.04, 0.58, '#676e6a', 0.126)
        for (let k = -7; k <= 7; k++) b.box(u + k * 0.17, y, 5.588, 0.019, 2.17, 0.031, '#92928c')
        for (let k = -2; k <= 2; k++) b.box(u, y + k * 0.44, 5.59, w, 0.023, 0.042, '#85857c')
      }
      if (!white && !fine && u > 0) {
        b.box(u - 1.68, y - 0.57, 5.551, 0.78, 0.56, 0.41, '#c9c3af')
        b.pole(u - 1.74, y - 0.57, 5.765, 0.434, 0.032, '#666662', angle)
        for (let k = -3; k <= 3; k++)
          b.box(u - 1.74, y - 0.57 + k * 0.052, 5.791, 0.442, 0.016, 0.015, '#b9b7ad')
        rail(b, [u - 2.07, y - 0.47, 5.563], [u - 2.12, y + 0.531, 5.307], 0.042, trim)
      }
    }
  }
  const y = 4.582 + 3.18 * n
  b.box(0, y, 0.018, 10.714, 0.193, 10.865, trim)
  for (const x of [-5.11, 5.11]) b.pole(x, y / 2, 5.312, 0.073, y, '#9f9a87')
  b.box(0, y + 0.32, 5.21, 10.605, 0.58, 0.153, wall)
  b.box(0, y + 0.63, 5.21, 10.697, 0.09, 0.243, line)
}
// Return facades face the mouth of the pedestrian street.
function corner(b: Batch, key: 'duoyuan' | 'yaoji') {
  const base = b.parent.clone(),
    shade = key === 'yaoji' ? '#6d2419' : '#704453'
  b.parent.multiply(new Matrix4().makeRotationY(key === 'yaoji' ? angle : -angle))
  b.box(0, 3.929, 5.421, 10.675, 1.363, 0.322, shade)
  b.panel(0, 3.925, 5.592, 10.58, 1.292, fascia(key))
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 3.405
    for (let j = 0; j < 2; j++) {
      const y = 6.266 + j * 3.175
      b.box(x, y, 5.338, 2.374, 1.985, 0.084, line)
      b.box(x, y, 5.388, 2.26, 1.848, 0.051, blueGlass(i))
      b.box(x, y - 0.992, 5.462, 2.485, 0.079, 0.351, trim)
      b.box(x, y + 0.399, 5.441, 2.271, 0.056, 0.068, line)
      for (const t of [-1, 1]) b.box(x + 0.48 * t, y, 5.449, 0.064, 1.846, 0.072, line)
    }
    b.box(x, 1.66, 5.318, 3.285, 2.973, 0.111, shade)
    for (const s of [-1, 1]) b.box(x + 0.791 * s, 1.739, 5.399, 1.51, 2.633, 0.053, glass[(i + 1) % 4])
    b.box(x, 1.818, 5.452, 3.144, 0.067, 0.071, trim)
    b.box(x, 0.373, 5.494, 3.352, 0.433, 0.376, line)
    b.box(x, 3.2, 5.508, 3.46, 0.081, 0.714, line)
    b.box(x, 3.139, 5.58, 2.712, 0.039, 0.171, lit)
  }
  for (const s of [-1, 1]) {
    const u = s * 3.49
    b.box(u, 0.557, 5.79, 1.609, 0.817, 0.545, '#8e7e6c')
    b.box(u, 0.918, 5.791, 1.683, 0.143, 0.616, '#d3c0a3')
    for (let i = -3; i <= 3; i++)
      b.sphere(
        u + i * 0.215,
        1.122,
        5.791,
        0.391,
        0.422 + 0.091 * Math.sin(i),
        0.478,
        i % 2 ? '#47602f' : '#5f7133',
      )
  }
  b.parent.copy(base)
}
function entry(b: Batch, key: Shop) {
  const fine = key === 'chungeng',
    dong = key === 'donglu',
    dz = key === 'dazhong',
    frame = fine ? wood : line
  const over = dong ? 1.35 : fine ? 0.956 : 0.357
  b.box(0, 3.909, 5.19 + over / 2, 10.604, 1.399, over + 0.42, frame)
  b.panel(0, 3.921, 5.413 + over, 10.48, 1.296, fascia(key))
  b.box(0, 4.653, 5.221 + over * 0.5, 10.672, 0.095, 0.53 + over, frame)
  for (const x of [-4.75, -2.06, 0, 2.06, 4.75]) {
    b.pole(x, 3.185, 5.294 + over * 0.63, 0.138, 0.069, lit)
    if (fine) lantern(b, x, 2.721, 5.44 + over * 0.5, 0.376, '#ffa92c')
  }
  for (const s of [-1, 1]) {
    const u = 3.197 * s
    b.box(u, 1.69, 5.136, 3.79, 2.996, 0.038, clearPane)
    b.box(u, 0.43, 5.154, 3.809, 0.538, 0.184, fine ? wood : dz ? '#453f40' : wall)
    for (const k of [1.19, 5.083]) b.box(k * s, 1.693, 5.17, dz ? 0.34 : 0.164, 3.154, 0.21, frame)
    b.box(u, 2.967, 5.151, 3.819, 0.072, 0.08, frame)
    b.box(u, 1.52, 5.174, 3.786, 0.047, 0.042, frame)
    b.box(u, 1.874, 5.174, 0.052, 2.301, 0.044, frame)
    b.box(1.146 * s, 1.685, 4.641, 0.038, 2.903, 0.921, clearPane)
    b.box(1.154 * s, 1.682, 4.18, 0.052, 2.906, 0.054, frame)
    b.pole(1.045 * s, 1.44, 4.33, 0.038, 0.576, '#a38651')
    if (dz) {
      b.box(s * 1.19, 1.72, 5.289, 0.268, 2.797, 0.021, '#b01b12')
      Array.from(s > 0 ? '生意兴隆通四海' : '财源茂盛达三江').forEach((c, j) =>
        b.panel(s * 1.19, 2.797 - 0.356 * j, 5.308, 0.247, 0.286, sign(c, '#af1b12', '#35160d', 1)),
      )
    }
    if (fine) {
      for (let j = 0; j < 10; j++)
        b.box(s * (1.45 + j * 0.375), 1.779, 5.271, 0.057, 2.762, 0.086, wood)
      for (let h of [0.81, 1.3, 2.26, 2.736, 3.01]) b.box(u, h, 5.271, 3.795, 0.061, 0.078, wood)
      for (let j = 0; j < 5; j++)
        for (let v of [-1, 1])
          b.box(
            s * (1.692 + j * 0.742) + v * 0.146,
            2.52,
            5.29,
            0.029,
            0.48,
            0.059,
            wood,
            0,
            0,
            v * 0.657,
          )
    }
  }
  b.box(0, 3.029, 5.13, 2.337, 0.365, 0.059, clearPane)
  if (dong) {
    b.panel(0, 2.899, 5.204, 2.243, 0.472, sign('东 篱 饭 店', '#fff9e3', '#b22514', 5))
    for (let j = 0; j < 18; j++) b.box(-4.91 + j * 0.202, 1.76, 5.274, 0.031, 2.87, 0.033, '#363838')
    for (let j = 0; j < 5; j++) b.box(-3.174, 0.753 + 0.485 * j, 5.293, 3.64, 0.031, 0.059, line)
    for (let j = 0; j < 31; j++) {
      const x = -1.49 + j * 0.191
      b.box(x, 3.041, 6.729, 0.194, 0.059, 1.492, j % 4 === 0 ? '#ccdbc2' : green, 0.226)
      b.box(x, 2.819, 7.443, 0.195, 0.192, 0.041, j % 4 === 0 ? '#ccdbc2' : green)
    }
    for (const x of [-1.46, 4.24]) rail(b, [x, 3.184, 5.774], [x, 2.851, 7.413], 0.046, frame)
    for (const x of [-2.22, 1.88, 3.11]) {
      b.box(x, 0.587, 5.991, 0.41, 0.077, 0.382, '#14469f')
      for (let k of [-1, 1])
        for (let t of [-1, 1])
          b.box(x + k * 0.166, 0.34, 5.991 + t * 0.16, 0.052, 0.471, 0.055, '#204799', 0.091 * t)
    }
  } else if (dz) {
    for (const x of [-4.59, 4.49]) tree(b, x, 7.19, x > 0 ? 733 : 1195)
    b.panel(0, 2.984, 5.211, 1.038, 0.338, sign('开门大吉', '#b21c16', '#efd380', 3.25))
  }
  if (dong || dz) {
    b.box(0, 0.098, 6.139, 10.58, 0.091, 1.712, tile)
    b.box(0, 0.151, 5.758, 2.188, 0.019, 0.626, dong ? '#342f2b' : '#8a2721')
  }
  b.box(0, 0.119, 5.44, 2.302, 0.105, 0.361, tile)
}
function market(b: Batch, s: number, z: number) {
  const x = 4.356 * s,
    red = '#b82820'
  b.box(x, 0.503, z, 1.369, 0.751, 3.68, '#774637')
  b.box(x, 0.898, z, 1.443, 0.09, 3.85, '#c49662')
  for (const v of [-1, 1]) {
    for (const u of [-1, 1]) b.pole(x + 0.804 * u, 1.279, z + 1.85 * v, 0.038, 2.33, '#ddd1b7')
    b.box(x + v * 0.491, 2.694, z, 1.116, 0.053, 4.091, red, 0, 0, -v * 0.436)
    b.box(x + v * 0.987, 2.394, z, 0.052, 0.216, 4.083, red)
    b.box(x, 2.397, z + 2.009 * v, 1.988, 0.22, 0.041, red)
    for (let j = 0; j < 5; j++)
      produce(b, x + v * 0.33, 0.943, z + (j - 2) * 0.732, j + (s === 1 ? 2 : 0) + (v === 1 ? 1 : 0))
  }
  b.panel(
    x - s * 1.023,
    2.396,
    z,
    2.78,
    0.196,
    sign(s === 1 ? '时令鲜果　·　常山胡柚' : '自家菜园　·　当季时蔬', red, '#fff0d7', 12),
    -angle * s,
  )
}
function street(b: Batch) {
  b.box(0, 0.068, 0.13, 41.2, 0.133, 40.041, parkTile)
  for (const s of [-1, 1]) {
    b.box(s * 3.018, 0.139, 4.437, 0.133, 0.015, 30.66, '#89776b')
    b.box(s * 12.903, 5.234, -14.14, 15.19, 10.46, 10.62, wall)
    b.box(s * 12.9, 2.061, -8.806, 15.126, 3.846, 0.102, line)
    for (let j = 0; j < 6; j++) {
      const u = s * (6.71 + j * 2.506)
      b.box(u, 1.893, -8.714, 2.42, 2.975, 0.079, glass[j % 3])
      for (let y of [5.97, 8.93]) {
        b.box(u, y, -8.725, 1.763, 1.716, 0.213, glass[(j + 3) % 5])
        b.box(u, y - 0.94, -8.654, 1.928, 0.137, 0.46, trim)
        b.box(u, y, -8.597, 0.069, 1.794, 0.069, trim)
      }
    }
    b.box(s * 12.89, 3.938, -8.515, 15.149, 1.374, 0.647, '#6b5143')
    for (let j = 0; j < 2; j++)
      b.panel(
        s * (9.131 + j * 7.517),
        3.937,
        -8.18,
        7.162,
        1.182,
        sign(
          (s === 1 ? ['烟火小炒', '时令鲜果'] : ['乡味面点', '童装衣坊'])[j],
          j ? '#935138' : '#51644d',
          '#f1e5c4',
        ),
      )
    const x = s * 3.641,
      z = s === 1 ? 17.541 : -2.68
    b.pole(x, 2.276, z, 0.131, 4.316, line)
    b.pole(x, 0.64, z, 0.231, 1.04, line)
    for (const v of [-1, 1]) {
      rail(b, [x, 3.636, z], [x, 4.228, z + 0.688 * v], 0.079, line)
      b.sphere(x, 4.259, z + 0.676 * v, 0.39, 0.467, 0.393, light)
      b.pole(x, 4.519, z + 0.676 * v, 0.421, 0.104, line)
    }
    const tz = s === 1 ? 6.851 : 15.857
    tree(b, s * 4.244, tz, s > 0 ? 600 : 601)
    b.box(s * 4.244, 0.226, tz, 1.39, 0.179, 1.39, '#6e6c61')
    market(b, s, s > 0 ? 9.03 : 3.942)
  }
}
const alley: LocalBox[] = [
  [-2.924, 4.48, 0.41, 0.56, 1.77],
  [2.924, 9.018, 0.41, 0.56, 1.77],
  [-2.989, 3.24, 0.41, 0.56, 1.77],
  [3.043, 8.216, 0.41, 0.56, 1.77],
  ...[-1, 1].flatMap((s) => [7.51, 14.49].map((u) => [s * u, 18.191, 1.701, 0.611, 0.96] as LocalBox)),
  [-12.901, -14.14, 15.201, 10.63, 10.47],
  [12.901, -14.14, 15.201, 10.63, 10.47],
  [-4.356, 3.942, 1.805, 3.832, 2.41],
  [4.356, 9.03, 1.805, 3.832, 2.41],
  [3.641, 17.541, 0.25, 0.25, 4.41],
  [-3.641, -2.68, 0.25, 0.25, 4.41],
  [4.244, 6.851, 1.427, 1.427, 0.71],
  [-4.244, 15.857, 1.427, 1.427, 0.71],
]
function site(id: string): Landmark {
  const group = units.filter((q) => q.site === id),
    block = id === 'youxiang'
  const boxes: LocalBox[] = block ? [...alley] : []
  if (id === 'dazhong') for (let x of [-4.59, 4.49]) boxes.push([x, 7.19, 0.411, 0.431, 4.49])
  if (id === 'donglu') for (let x of [-2.22, 1.88, 3.11]) boxes.push([x, 5.991, 0.403, 0.39, 0.6])
  for (const q of group)
    for (const [x, z, w, d, h] of roomBoxes(q.key)) {
      const p = transform({ x: q.u, z: q.v, a: q.a }, x, z)
      boxes.push([p.x, p.z, q.a ? d : w, q.a ? w : d, h])
    }
  return {
    w: block ? 41.4 : 10.6,
    d: block ? 40.4 : 10.6,
    h: block ? 15 : 11.68,
    boxes,
    build(b) {
      const old = b.parent.clone()
      if (block) street(b)
      for (const q of group) {
        b.parent.multiply(new Matrix4().makeRotationY(q.a).setPosition(q.u, 0, q.v))
        inside(b, q.key)
        entry(b, q.key)
        upper(b, q.key)
        if (q.key === 'yaoji' || q.key === 'duoyuan') corner(b, q.key)
        b.parent.copy(old)
      }
    },
  }
}
export const dazhong = site('dazhong'),
  donglu = site('donglu'),
  youxiang = site('youxiang')
