import * as T from 'three'
import { type Batch } from '../world/batch'
import { canvas, rng, sign, wall, tile } from '../world/materials'
import { type Landmark, type LocalBox, lantern, rail, skin, surface, tau } from './landmarkShapes'
import { lit, clearPane, blueGlass } from './baimaGlass'
import { iron, steel, wood, red, zinc, ring, pipe, bench, closed, upper, aged } from './westStreet'
import { shengliRow } from './shengliFloor'
import { sliceCake, hotpot } from './shengliFood'

const charcoal = '#3c3732',
  bamboo = '#c38e4b',
  porcelain = '#eee9d8'
const palette = ['#336550', '#244967', '#a13522']
const signs = ['早 禾 醅 糕', '江 鲜 鱼 馆', '东 口 夹 饼']
const subs = [
  '米 浆 发 酵   ·   每 日 现 蒸',
  '家 常 水 煮 鱼   ·   鲜 辣 汤 锅',
  '油 炸 粿   ·   臭 豆 腐   ·   自 制 辣 酱',
]
const dishes = [
  ['咸味醅糕', '香煎醅糕', '山茶油煎'],
  ['水煮鱼', '豆腐粉皮', '金针菇'],
  ['加料夹饼', '酥脆炸粿', '辣酱多放'],
]
const boards = dishes.map(
  (items, i) =>
    new T.MeshStandardMaterial({
      map: canvas(384, 512, (g) => {
        g.fillStyle = i === 1 ? '#223a30' : '#f9ebcd'
        g.fillRect(0, 0, 384, 512)
        g.strokeStyle = i === 1 ? '#ccb694' : '#9f4d31'
        g.lineWidth = 4
        g.strokeRect(8, 9, 368, 494)
        g.font = 'bold 59px KaiTi,serif'
        g.fillStyle = i === 1 ? '#f8d38c' : '#9b2b19'
        g.textAlign = 'center'
        g.fillText(['今日出笼', '本店招牌', '现点现夹'][i], 192, 95)
        for (let j = 0; j < 3; j++) {
          g.fillStyle = i === 1 ? '#fffbea' : '#3b3126'
          g.font = '55px KaiTi,serif'
          g.fillText(items[j], 192, 199 + j * 106)
          g.fillRect(42, 222 + j * 106, 300, 1)
        }
      }),
    }),
)
const lip = (b: Batch, x: number, y: number, z: number, w: number, color: string | T.Material) =>
  b.add(ring, x, y, z, w, w, w, color, Math.PI / 2)
function hood(b: Batch, x: number, z: number, w: number) {
  b.box(x, 2.549, z, w, 0.22, 0.947, steel)
  b.box(x, 3.332, z, 0.518, 1.42, 0.478, '#97968b')
  for (let j = -6; j <= 6; j++) b.box(x + (j * w) / 14, 2.421, z, 0.047, 0.045, 0.727, iron)
  b.pole(x, 2.383, z + 0.374, 0.045, w * 0.838, lit, 0, Math.PI / 2)
}
function shopfront(b: Batch, id: number) {
  const { shop: w } = shengliRow[id],
    m = palette[id],
    h = 4.212
  upper(b, 0, w, id === 1 ? 3 : 2, h, id === 2 ? 9 : 4 + id)
  b.box(0, 0.082, 0, w, 0.164, 10.7, '#716253')
  b.ground(0, 0.174, 0, w, 10.7, tile, 4.8)
  b.box(0, 4.139, 0, w, 0.152, 10.7, '#ede5d6')
  // Painted skirting and wall rails with jars, bowls, plates and folded cloths.
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.42)
    for (const z of [-2.5, 3.48]) {
      b.box(x, 2.243, z, 0.476, 0.058, 1.953, wood)
      for (const k of [-1, 1])
        rail(
          b,
          [x + s * 0.22, 1.936, z + 0.747 * k],
          [x - s * 0.207, 2.242, z + 0.747 * k],
          0.028,
          iron,
        )
      for (let j = 0; j < 6; j++) {
        const v = z + (j - 2.5) * 0.293
        if (j < 3) {
          b.pole(x, 2.411, v, 0.206, 0.281, ['#995c33', '#eac282', '#7a4431'][j])
          b.pole(x, 2.567, v, 0.219, 0.048, iron)
          b.pole(x, 2.426, v, 0.213, 0.077, porcelain)
        } else
          for (let i = 0; i < j + 1; i++) {
            b.pole(x, 2.319 + 0.043 * i, v, 0.227, 0.081, porcelain)
            lip(b, x, 2.353 + 0.043 * i, v, 0.231, m)
          }
      }
    }
  }
  b.box(0, 2.162, -5.261, w, 4.23, 0.179, wall)
  b.panel(0, 2.074, -5.168, w - 0.19, 3.95, aged(1))
  for (const k of [-1, 1]) {
    const x = k * (w / 2 - 0.082)
    b.box(x, 2.132, 0, 0.164, 4.264, 10.7, wall)
    b.panel(k * (w / 2 - 0.168), 1.111, 0, 10.51, 1.912, aged(1), (-k * Math.PI) / 2)
    b.box(k * (w / 2 - 0.18), 2.084, 0, 0.075, 0.104, 10.54, m)
    b.box(k * (w / 2 - 0.172), 2.045, 5.291, 0.397, 4.09, 0.438, id === 1 ? '#554339' : zinc)
    for (let j = 0; j < 14; j++)
      b.box(k * (w / 2 - 0.175), 0.366 + j * 0.168, 5.524, 0.337, 0.021, 0.035, iron)
    b.panel(k * (w / 2 - 0.215), 2.537, 1.013, 1.097, 1.455, boards[id], (-k * Math.PI) / 2)
    const dl = w * 0.5 - 1.423,
      u = k * (1.087 + dl * 0.5)
    b.box(u, 0.504, 5.252, dl, 0.652, 0.132, m)
    b.panel(u, 1.706, 5.221, dl, 1.766, clearPane)
    const n = id === 1 ? 4 : 3
    for (let j = 0; j <= n; j++)
      b.box(u + dl * (j / n - 0.5), 1.711, 5.283, 0.054, 1.841, 0.097, id === 1 ? wood : zinc)
    for (const y of [0.812, 2.612]) b.box(u, y, 5.292, dl, 0.066, 0.126, id === 1 ? wood : zinc)
    if (id === 1) {
      for (let j = 0; j < 18; j++)
        b.box(u + dl * (j / 18 - 0.47), 0.534, 5.332, 0.044, 0.516, 0.066, wood)
      for (let j = 1; j < 7; j++) b.box(u, 2.559 - j * 0.048, 5.327, dl, 0.021, 0.053, '#af8a68', 0.35)
    } else {
      b.box(u, 1.146, 5.282, dl, 0.156, 0.022, m)
      b.panel(
        u,
        1.147,
        5.31,
        dl,
        0.146,
        sign(id ? '手 工 夹 饼' : '现 蒸 现 卖', m, '#fff3dc', dl / 0.149),
      )
    }
    b.box(k * 1.046, 1.596, 5.303, 0.135, 3.018, 0.151, id === 1 ? wood : '#625c56')
    b.box(k * 0.973, 1.302, 5.427, 0.031, 0.625, 0.067, '#c8a459')
  }
  for (let i = 0; i < 8; i++) {
    const x = ((i - 3.5) * (w - 0.57)) / 8
    b.box(x, 2.812, 5.265, (w - 0.57) / 8, 0.411, 0.133, iron)
    b.panel(x, 2.808, 5.34, (w - 0.57) / 8 - 0.064, 0.323, blueGlass(i))
  }
  b.box(0, 3.536, 5.397, w - 0.08, 1.142, 0.415, m)
  b.panel(
    0,
    3.528,
    5.612,
    Math.min(7.61, w - 0.337),
    1.042,
    sign(signs[id], m, id === 1 ? '#eec57a' : '#ffedcc', Math.min(7.6, w - 0.312), 'bold', subs[id]),
  )
  b.box(0, 4.149, 5.613, w, 0.16, 0.896, '#5e5550')
  for (let k = 0; k < 3; k++) {
    const z = 3.092 - 3.354 * k
    for (const s of [-1, 1]) {
      const x = (id === 1 ? 2.813 : 1.499) * s
      b.box(x, 3.876, z, 1.259, 0.096, 0.295, iron)
      b.box(x, 3.811, z, 1.158, 0.046, 0.23, lit)
      if (id === 1) lantern(b, x, 3.038, z, 0.259)
    }
  }
  if (id === 1) {
    for (let i = 0; i < 52; i++)
      b.pole((i - 25.5) * 0.2, 4.354, 5.741, 0.133, 1.078, '#655f55', Math.PI / 2 + 0.253)
    for (const k of [-1, 1]) {
      b.box(k * 3.669, 4.124, 5.997, 0.137, 0.169, 1.445, wood)
      lantern(b, k * 3.669, 3.452, 6.544, 0.474)
      for (let j = 0; j < 18; j++)
        b.box(k * (3.934 + j * 0.059), 3.56, 5.611, 0.024, 1.069, 0.085, '#ae7c53')
    }
  } else {
    const hood = surface('rolled-cloth', 72, 8, (u, v) => [
      u - 0.5,
      -v * 0.415 + 0.033 * Math.cos(tau * 18 * u),
      v,
    ])
    skin(b, hood, [0, 3.038, 5.415], [w - 0.382, 1, 1.755], m)
    for (const s of [-1, 1]) {
      rail(b, [s * (w * 0.5 - 0.25), 2.63, 7.146], [s * (w * 0.5 - 0.25), 2.125, 5.421], 0.046, zinc)
      rail(b, [s * (w * 0.5 - 0.25), 3.019, 5.427], [s * (w * 0.5 - 0.25), 2.598, 7.174], 0.042, zinc)
    }
    for (let j = 0; j < 18; j++) {
      const width = (w - 0.382) / 18,
        x = (j - 8.5) * width
      b.box(x, 2.56, 7.173, width, 0.143, 0.042, m)
      b.sphere(x, 2.496, 7.173, width * 1.119, 0.147, 0.049, m)
      rail(b, [x - width * 0.418, 3.048, 5.421], [x - width * 0.418, 2.634, 7.178], 0.024, '#f1cf9d')
    }
  }
}
function bambooTray(b: Batch, x: number, y: number, z: number, w: number, n: number) {
  b.ao(x, z, w * 1.22, w * 1.2, 0.179)
  for (let j = 0; j < n; j++) {
    const top = y + j * 0.181
    b.pole(x, top + 0.094, z, w, 0.18, j % 2 ? '#bd8248' : '#d19651')
    for (const k of [0.02, 0.16]) lip(b, x, top + k, z, w, '#885632')
    for (let k = 0; k < 15; k++) {
      const a = (tau * k) / 15
      b.box(
        x + Math.sin(a) * w * 0.5,
        top + 0.079,
        z + Math.cos(a) * w * 0.5,
        0.027,
        0.102,
        0.011,
        '#e3b982',
        0,
        a,
      )
    }
  }
  b.pole(x, y + n * 0.181, z, w * 0.956, 0.022, porcelain)
  if (w > 0.97)
    for (let j = -8; j <= 8; j++) {
      const dx = w * 0.053 * j,
        d = Math.sqrt((0.453 * w) ** 2 - dx ** 2)
      b.box(x + dx, y + n * 0.181 + 0.0113, z, 0.013, 0.0012, d * 2, '#85715b')
      b.box(x, y + n * 0.181 + 0.0119, z + dx, d * 2, 0.0013, 0.011, '#a0927b')
    }
  lip(b, x, y + n * 0.181 + 0.017, z, w * 0.982, w > 1 ? steel : bamboo)
}
function rice(b: Batch) {
  const seed = rng(301)
  const tray = (x: number, y: number, z: number, w: number, n: number, cut: number) => {
    bambooTray(b, x, y, z, w, n)
    for (let k = 0; k < cut; k++) {
      const a = (tau * k) / 8
      sliceCake(
        b,
        x + 0.008 * Math.sin(a),
        y + n * 0.181 + 0.012,
        z + 0.008 * Math.cos(a),
        w * 0.447,
        a,
        871 + k,
      )
      if (w > 1 && k > 3)
        sliceCake(
          b,
          x + 0.014 * Math.sin(a),
          y + n * 0.181 + 0.012 + 0.049 * w,
          z + 0.014 * Math.cos(a),
          w * 0.447,
          a + 0.054,
          321 + k,
        )
    }
  }
  hood(b, -2.259, 2.747, 1.641)
  b.pole(-2.262, 0.56, 2.731, 0.962, 0.766, steel)
  tray(-2.262, 0.942, 2.731, 0.981, 3, 8)
  bench(b, 2.25, 2.93, 1.537, 2.981)
  for (let j = 0; j < 3; j++) bambooTray(b, 2.429, 0.959, 3.93 - j * 0.877, 0.758, 1 + j)
  tray(1.828, 0.959, 3.469, 0.459, 1, 5)
  bench(b, 0, -0.717, 5.659, 1.357, 1.02)
  tray(-1.546, 1.023, -0.638, 1.156, 1, 7)
  tray(-0.19, 1.024, -0.731, 1.193, 1, 4)
  b.box(1.524, 1.091, -0.704, 1.34, 0.141, 1.05, '#ad703d')
  for (let i = 0; i < 4; i++)
    sliceCake(b, 1.25 + i * 0.205, 1.17, -0.861, 0.358, (i - 1.5) * 0.34, 441 + i, true)
  for (let j = 0; j < 3; j++) {
    const y = 1.282 + 0.108 * j
    b.box(2.416, y, -0.399, 0.384, 0.101, 0.451, '#efdebd')
    b.box(2.416, y, -0.399, 0.04, 0.106, 0.457, '#b13524')
  }
  bench(b, 0, -4.54, 5.327, 1)
  for (let k = 0; k < 7; k++) b.pole(-2.243 + 0.697 * k, 1.143, -4.581, 0.598, 0.355, steel)
  b.panel(0, 2.654, -5.116, 3.149, 0.817, sign('米香 · 酒酿 · 人间味', '#4b3b27', '#f4deaa', 3.86))
  for (let j = 0; j < 4; j++)
    b.sphere(
      -2.275 + 0.483 * j,
      0.519,
      -2.992,
      0.47,
      0.701,
      0.567,
      seed() > 0.62 ? '#eadbb6' : '#c0ae8f',
    )
}
function fishRoom(b: Batch) {
  for (const s of [-1, 1]) {
    for (const z of [2.931, -0.277]) {
      const x = 3.413 * s
      b.pole(x, 0.597, z, 0.413, 0.84, wood)
      b.pole(x, 1.011, z, 1.741, 0.112, '#805138')
      b.pole(x, 1.083, z, 1.311, 0.045, clearPane)
      hotpot(b, x, 1.107, z, 0.526)
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + 0.194,
          u = x + Math.sin(a) * 1.118,
          v = z + Math.cos(a) * 1.118
        bench(b, u, v, 0.503, 0.525, 0.614)
        b.box(u + Math.sin(a) * 0.233, 0.974, v + Math.cos(a) * 0.233, 0.49, 0.724, 0.059, wood, 0, a)
        const cx = x + 0.652 * Math.sin(a),
          cz = z + 0.652 * Math.cos(a)
        b.pole(cx, 1.084, cz, 0.239, 0.035, porcelain)
        b.sphere(cx, 1.127, cz, 0.153, 0.109, 0.154, '#f9efe1')
        lip(b, cx, 1.163, cz, 0.144, '#5773a2')
        for (const k of [-1, 1])
          rail(
            b,
            [cx + 0.154 * Math.cos(a) + k * 0.008, 1.089, cz - 0.154 * Math.sin(a) - 0.122],
            [cx + 0.147 * Math.cos(a) + k * 0.008, 1.089, cz - 0.147 * Math.sin(a) + 0.123],
            0.008,
            iron,
          )
      }
    }
  }
  bench(b, 0, -2.527, 9.374, 1.137, 1.026)
  for (let j = 0; j < 6; j++) {
    const x = (j - 2.5) * 1.444
    b.box(x, 1.13, -2.544, 1.264, 0.196, 0.781, steel)
    for (let i = 0; i < 34; i++)
      b.box(
        x + ((i % 8) - 3.5) * 0.136,
        1.25,
        -2.803 + 0.122 * Math.floor(i / 8),
        0.116,
        0.104,
        0.122,
        ['#dad2a8', '#81a346', '#f2d29d', '#99612a', '#b22e15', '#a3bd61'][j],
        0.19,
        0.31 * i,
      )
  }
  for (const k of [-1, 1]) {
    hood(b, k * 2.896, -4.468, 2.691)
    bench(b, k * 2.894, -4.519, 3.697, 1.017)
    hotpot(b, k * 2.894, 0.98, -4.519, 0.949)
  }
  for (const side of [-1, 1]) {
    const x = side * 2.897
    b.box(x, 1.562, -4.836, 3.659, 0.058, 0.341, '#655340')
    for (let j = 0; j < 16; j++) {
      const u = x + (j - 7.5) * 0.195
      b.pole(u, 1.764, -4.841, 0.142, 0.339, j % 2 ? '#734022' : '#8e2821')
      b.pole(u, 1.963, -4.841, 0.069, 0.081, '#603621')
      b.pole(u, 2.016, -4.841, 0.074, 0.037, red)
      b.pole(u, 1.773, -4.841, 0.144, 0.133, '#f3e8bc')
    }
  }
  b.panel(0, 2.643, -5.114, 1.861, 2.181, boards[1])
}
function snackBar(b: Batch) {
  hood(b, -2.614, 2.714, 1.622)
  bench(b, -2.647, 2.664, 1.749, 2.962)
  for (const z of [2.067, 3.352]) {
    b.pole(-2.664, 1.079, z, 1.111, 0.255, iron)
    b.pole(-2.664, 1.209, z, 1.017, 0.024, '#763e18')
    lip(b, -2.664, 1.239, z, 1.068, '#241a14')
    for (let k = 0; k < 15; k++) {
      const a = k * 2.4,
        d = 0.105 * Math.sqrt(k)
      b.box(
        -2.664 + d * Math.sin(a),
        1.247,
        z + d * Math.cos(a),
        0.129,
        0.099,
        0.129,
        k % 2 ? '#c07c3c' : '#e8ae53',
        0.08,
        a,
      )
    }
  }
  bench(b, 0, -0.693, 6.648, 1.424, 1.035)
  for (let k = 0; k < 7; k++) {
    const x = (k - 3) * 0.825
    b.pole(x, 1.195, -0.636, 0.701, 0.291, steel)
    b.pole(
      x,
      1.337,
      -0.636,
      0.659,
      0.019,
      ['#f7da9b', '#def0be', '#cb7c36', '#b62610', '#6e9c40', '#b05c18', '#e3bb70'][k],
    )
    lip(b, x, 1.362, -0.636, 0.702, steel)
    for (let i = 0; i < 39; i++) {
      const a = i * 2.4,
        d = 0.046 * Math.sqrt(i)
      b.sphere(
        x + d * Math.sin(a),
        1.345,
        -0.636 + d * Math.cos(a),
        0.079,
        0.043,
        0.073,
        k === 3 ? (i % 7 ? '#db351b' : '#ffe692') : k % 2 ? '#daaa62' : '#f3d88c',
      )
    }
    rail(b, [x, 1.342, -0.636], [x + 0.271, 1.641, -0.828], 0.019, zinc)
  }
  for (const z of [1.95, 3.688]) {
    bench(b, 2.623, z, 1.164, 1.071)
    for (const s of [-1, 1]) bench(b, 2.623, z + s * 0.704, 0.365, 0.35, 0.569)
  }
  bench(b, 0, -4.561, 6.194, 0.91)
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * 0.547
    for (let j = 0; j < 5; j++)
      b.sphere(x, 1.028 + 0.071 * j, -4.502, 0.439, 0.099, 0.446, j % 2 ? '#dfa85e' : '#eebc79')
  }
  b.panel(0, 2.851, -5.137, 3.453, 0.783, sign('酥 脆 趁 热 吃', red, '#ffe9bc', 4.42))
}
function side(b: Batch, id: number, s: number) {
  const { width, shop } = shengliRow[id],
    d = (width - shop) * 0.5
  const x = s * (shop + d) * 0.5
  // Stagger open and shuttered bays to avoid a repeating shop window.
  if ((s < 0 && id === 1) || (s > 0 && id === 0)) {
    b.box(x, 1.919, 0, d, 3.837, 10.693, '#bfb7a4')
    upper(b, x, d, 2, 3.84, 8)
    for (let j = 0; j < 33; j++)
      b.box(x, 0.242 + j * 0.086, 5.408, d - 0.41, 0.083, 0.143, j % 2 ? '#8c928a' : '#9a9b8a')
    b.box(x, 3.436, 5.513, d - 0.217, 0.666, 0.354, wood)
    b.panel(
      x,
      3.441,
      5.703,
      d - 0.33,
      0.533,
      sign(id ? '南 货 行' : '篾 器 铺', wood, '#ffedc6', (d - 0.33) / 0.53),
    )
    pipe(b, x + s * (d / 2 - 0.085), 7.562, 5.576)
  } else {
    const title = ['衣裳裁缝', '布鞋作坊', '竹编草席', '粮油杂货', '锁匙修理', '老街茶叶'][
      id * 2 + (s > 0 ? 1 : 0)
    ]
    closed(b, x, d, title, ['#986845', '#487668', '#814e42'][id], s < 0 ? 3 : 2, 1 + id * 2)
  }
}
function block(id: number): Landmark {
  const { width, shop: w } = shengliRow[id],
    d = (width - w) * 0.5
  const boxes: LocalBox[] = [[0, -5.261, w, 0.178, 10.4]]
  for (const s of [-1, 1]) {
    boxes.push(
      [(s * (w + d)) / 2, 0, d, 10.7, 13.59],
      [s * (w / 4 + 0.483), 5.271, w / 2 - 0.966, 0.21, 3.128],
    )
    if (id === 1) for (const z of [2.931, -0.277]) boxes.push([s * 3.413, z, 2.633, 2.636, 1.19])
  }
  if (id === 0)
    boxes.push(
      [-2.263, 2.731, 1.035, 1.035, 1.661],
      [2.25, 2.93, 1.537, 2.981, 1.459],
      [0, -0.717, 5.659, 1.357, 1.376],
    )
  else if (id === 1) boxes.push([0, -2.527, 9.374, 1.137, 1.392])
  else
    boxes.push(
      [-2.647, 2.664, 1.749, 2.962, 1.327],
      [2.619, 2.814, 1.252, 3.483, 1.04],
      [0, -0.693, 6.648, 1.424, 1.43],
    )
  boxes.push([0, -4.543, w - 0.477, 1.039, 1.424], [0, id === 1 ? -3.596 : -1.902, 0.536, 0.503, 1.88])
  if (id === 0) boxes.push([-1.549, -2.992, 1.96, 0.568, 0.869])
  return {
    w: width,
    d: 10.7,
    h: 14.282,
    boxes,
    build(b) {
      shopfront(b, id)
      for (const s of [-1, 1]) side(b, id, s)
      ;[rice, fishRoom, snackBar][id](b)
    },
  }
}
export const steam = block(0),
  riverPot = block(1),
  laneSnack = block(2)
