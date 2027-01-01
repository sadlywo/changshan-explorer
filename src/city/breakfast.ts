import { MeshStandardMaterial } from 'three'
import type { Batch } from '../world/batch'
import { canvas, light, sign, tile } from '../world/materials'
import { panel, plaster, runoff } from './facadeAtlas'

const timber = '#654733',
  china = '#e6d9b9',
  pine = '#875f3f'
const steel = '#949888',
  metal = '#b4b8b2',
  iron = '#444e49',
  pot = '#77351f'
let print: MeshStandardMaterial | undefined
function riverscape() {
  if (print) return print
  const map = canvas(512, 340, (g) => {
    g.fillStyle = '#f4e4c6'
    g.fillRect(0, 0, 512, 340)
    g.fillStyle = '#be6040'
    g.beginPath()
    g.arc(294, 89, 25, 0, 2 * Math.PI)
    g.fill()
    for (let j = 0; j < 4; j++) {
      g.fillStyle = ['#c9c5a5', '#93a698', '#628576', '#47645a'][j]
      g.beginPath()
      g.moveTo(0, 217)
      for (let x = 0; x <= 512; x += 2)
        g.lineTo(
          x,
          95 + 31 * j + 45 * Math.sin(x / 113 - j) + 13 * Math.sin(x / 29 + j) + 3 * Math.cos(x / 6),
        )
      g.lineTo(512, 229)
      g.lineTo(0, 229)
      g.fill()
    }
    g.fillStyle = '#a9b6a1'
    g.fillRect(0, 228, 512, 112)
    for (let j = 0; j < 28; j++) {
      g.fillStyle = j % 3 ? '#d1d4b4' : '#8aa499'
      g.fillRect((j * 83) % 510, 235 + ((j * 47) % 99), 18 + ((j * 23) % 64), 2.4)
    }
    g.fillStyle = '#233e37'
    for (let j = 0; j < 7; j++) {
      const w = 34 - j * 2.99,
        y = 182 - j * 17
      g.fillRect(398 - w / 2, y, w, 19)
      g.fillRect(394, y - 17, 8, 24)
      g.beginPath()
      g.moveTo(398 - w, y + 3)
      g.lineTo(398, y - 9)
      g.lineTo(398 + w, y + 3)
      g.fill()
    }
    g.font = '700 36px "STKaiti","KaiTi",serif'
    g.fillText('常山港', 34, 61)
    g.fillStyle = '#af4226'
    g.fillRect(152, 43, 16, 19)
  })
  return (print = new MeshStandardMaterial({ map }))
}
function jar(b: Batch, x: number, y: number, z: number, i: number) {
  const h = 0.179 + 0.034 * (i % 3),
    c = ['#9f562f', '#664232', '#d2b575', '#874529', '#617143'][i % 5]
  b.pole(x, y + h * 0.5, z, 0.145, h, c)
  b.pole(x, y + h + 0.009, z, 0.133, 0.027, pot)
  b.box(x, y + h * 0.51, z + 0.071, 0.083, 0.078, 0.008, china)
}

function stock(b: Batch, x: number, bun: boolean) {
  const color = bun ? '#954135' : '#20554b'
  b.box(x, 0.594, -0.631, 1.562, 0.852, 1.152, timber)
  b.box(x, 1.032, -0.621, 1.63, 0.064, 1.181, metal)
  for (let i = 0; i < 11; i++) {
    b.box(x - 0.694 + i * 0.139, 0.598, -0.046, 0.125, 0.69, 0.041, i % 3 === 0 ? '#74533c' : pine)
  }
  for (const s of [-1, 1]) {
    b.box(x + s * 0.765, 1.627, -0.053, 0.047, 1.152, 0.067, steel)
    b.box(x + s * 0.701, 1.573, -1.283, 0.061, 1.16, 0.109, timber)
  }
  for (let j = 0; j < 3; j++) {
    const y = 1.058 + j * 0.369
    b.box(x, y, -1.137, 1.508, 0.048, 0.348, timber)
    for (let k = 0; k < 7; k++) jar(b, x + (k - 3) * 0.199, y + 0.024, -1.117, j + k)
  }
  b.box(x, 2.269, -0.041, 1.62, 0.217, 0.098, color)
  b.box(x, 2.139, -0.334, 1.44, 0.042, 0.073, light)
  b.box(x, 1.642, -0.062, 0.052, 1.132, 0.06, steel)
  b.box(x, 1.673, -0.066, 1.62, 0.051, 0.065, steel)
  for (let j = 0; j < 2; j++) {
    const u = x + (j ? -0.44 : 0.063)
    if (bun) {
      for (let k = 0; k < 3 + j; k++) {
        const y = 1.116 + 0.119 * k
        b.pole(u, y, -0.452, 0.454, 0.115, k % 2 ? '#c08d46' : '#dbac72')
        for (const s of [-1, 1]) b.pole(u, y + s * 0.048, -0.452, 0.464, 0.012, '#8c592e')
        b.box(u, y, -0.226, 0.037, 0.091, 0.017, '#e4b770')
      }
      const y = 1.449 + 0.119 * j
      b.pole(u, y, -0.452, 0.468, 0.068, '#b4783e')
      b.box(u, y + 0.039, -0.452, 0.104, 0.021, 0.033, timber)
    } else {
      const y = 1.258 + j * 0.108
      b.pole(u, (y + 1.061) * 0.5, -0.433, 0.382, y - 1.061, steel)
      b.pole(u, y, -0.433, 0.419, 0.034, metal)
      b.box(u, y - 0.069, -0.433, 0.492, 0.045, 0.053, iron)
      b.box(u, y + 0.039, -0.433, 0.121, 0.053, 0.034, iron)
    }
  }
  for (let j = 0; j < 6; j++) {
    const y = 1.083 + j * 0.046
    b.pole(x + 0.485, y, -0.347, 0.251, 0.049, china)
    b.pole(x + 0.485, y + 0.022, -0.347, 0.258, 0.013, '#376367')
  }
}

function table(b: Batch, x: number, accent: string) {
  const s = Math.sign(x)
  b.box(s * 3.23, 1.678, -0.692, 0.042, 0.721, 1.059, timber)
  b.panel(s * 3.204, 1.678, -0.692, 0.982, 0.654, riverscape(), (-s * Math.PI) / 2)
  panel(b, 35, x, 1.693, -1.307, 1.476, 1.665)
  b.box(x, 1.012, -1.198, 1.584, 0.067, 0.266, timber)
  b.box(x, 0.939, -0.693, 0.742, 0.069, 0.932, '#9e7044')
  b.pole(x, 0.561, -0.693, 0.143, 0.693, iron)
  b.pole(x, 0.25, -0.693, 0.543, 0.065, iron)
  for (const s of [-1, 1]) {
    const u = x + 0.55 * s
    b.pole(u, 0.598, -0.621, 0.353, 0.06, accent)
    for (const k of [-1, 1])
      for (const j of [-1, 1])
        b.box(
          u + j * 0.113,
          0.393,
          -0.621 + k * 0.098,
          0.04,
          0.363,
          0.045,
          timber,
          k * 0.115,
          0,
          -j * 0.113,
        )
  }
  b.pole(x + 0.183, 1.063, -0.962, 0.127, 0.179, china)
  for (let i = 0; i < 11; i++)
    b.box(
      x + 0.14 + i * 0.009,
      1.21 + (i % 3) * 0.02,
      -0.971 + 0.011 * (i % 4),
      0.008,
      0.201,
      0.008,
      pine,
      0,
      0,
      (5 - i) * 0.044,
    )
  b.box(x - 0.13, 1.035, -0.93, 0.211, 0.117, 0.114, '#d2b277')
  b.box(x - 0.13, 1.101, -0.93, 0.128, 0.051, 0.034, china)
  b.pole(x - 0.179, 1.054, -0.729, 0.098, 0.154, pot)
  b.pole(x - 0.179, 1.139, -0.729, 0.106, 0.019, metal)
  b.pole(x + 0.266, 1.113, -1.182, 0.166, 0.151, '#a35738')
  for (let j = 0; j < 7; j++)
    b.sphere(
      x + 0.266 + 0.085 * Math.sin(j),
      1.245 + 0.079 * Math.sin(j * 1.311),
      -1.182 + 0.039 * Math.cos(j),
      0.1,
      0.184,
      0.082,
      j % 2 ? '#829349' : '#4e7040',
    )
  b.pole(x, 2.701, -0.676, 0.012, 0.624, iron)
  b.pole(x, 2.397, -0.676, 0.123, 0.166, iron)
  b.pole(x, 2.287, -0.676, 0.35, 0.119, accent)
  b.pole(x, 2.224, -0.676, 0.333, 0.015, light)
  b.sphere(x, 2.213, -0.676, 0.126, 0.126, 0.126, light)
}

// The moving cart and its canopy occupy |x|<1.5 out to z=-1.26.
// The vendor's feet, apron and arms move in front of z=-1.0.
export function counter(b: Batch, bun: boolean): void {
  const color = bun ? '#8e3327' : '#246454',
    accent = bun ? '#35594f' : '#993e2b'
  const word = bun ? '阿 满 包 子 铺' : '巷 口 夹 饼'
  b.box(0, 6.37, -4.82, 7.52, 12.74, 6.95, plaster(), 0, 0, 0, bun ? '#d2c6ad' : '#cdbaa2')
  b.box(0, 0.144, -0.712, 7.346, 0.064, 1.441, steel)
  b.ground(0, 0.18, -0.703, 6.614, 1.399, tile, 4.61)
  b.box(0, 1.518, -1.338, 6.617, 2.757, 0.053, bun ? '#beb198' : '#ad9d87')
  for (let i = -10; i <= 10; i++) b.box(i * 0.304, 1.572, -1.308, 0.009, 2.727, 0.009, '#90846f')
  for (let i = 0; i < 10; i++) b.box(0, 0.37 + 0.26 * i, -1.305, 6.5, 0.009, 0.008, '#90846f')
  b.box(0, 2.972, -0.631, 7.166, 0.117, 1.582, timber)
  for (const s of [-1, 1]) {
    const u = s * 3.51
    b.box(u, 1.595, -0.737, 0.52, 2.996, 1.53, '#968b79')
    b.box(u, 0.529, -0.718, 0.556, 0.796, 1.567, '#615b51')
    b.box(u, 0.949, -0.701, 0.577, 0.057, 1.613, '#8b7f68')
    b.box(s * 1.572, 1.581, -0.644, 0.108, 2.859, 1.298, timber)
    b.box(s * 1.572, 0.494, -0.643, 0.122, 0.636, 1.321, accent)
    b.box(u, 1.863, 0.057, 0.099, 1.801, 0.048, metal)
    b.box(u, 2.059, 0.089, 0.315, 0.435, 0.069, timber)
    b.panel(
      u,
      2.059,
      0.129,
      0.279,
      0.391,
      sign(s < 0 ? (bun ? '手工' : '现炸') : bun ? '现包' : '现夹', accent, '#ffe5bd', 1.12),
    )
    const rear = s * 0.932
    b.box(rear, 1.782, -1.252, 0.984, 0.721, 0.081, timber)
    const label = s < 0 ? (bun ? '手工辣包子' : '常山夹饼') : bun ? '每个二元' : '每份六元'
    b.panel(
      rear,
      1.782,
      -1.205,
      0.927,
      0.657,
      sign(
        label,
        color,
        '#ffeece',
        1.51,
        'bold',
        s < 0 ? (bun ? '05:00 – 12:00' : '07:00 – 21:00') : bun ? '每日现包' : '辣度自选',
      ),
    )
    b.box(rear, 1.094, -1.19, 0.991, 0.047, 0.226, steel)
    for (let j = 0; j < 4; j++) jar(b, rear + (j - 1.5) * 0.212, 1.121, -1.181, j)
  }
  b.box(0, 1.449, -1.271, 0.816, 1.475, 0.071, steel)
  b.box(0, 1.568, -1.214, 0.74, 1.192, 0.047, '#595a4b')
  b.box(0, 1.959, -1.181, 0.744, 0.038, 0.032, iron)
  for (const s of [-1, 1]) {
    const x = 0.284 * s
    b.pole(x, 1.779, -1.166, 0.017, 0.368, timber)
    b.pole(x, 1.533, -1.152, 0.126, 0.033, '#aba38d', Math.PI / 2)
  }
  b.box(0, 2.42, -1.27, 2.549, 0.368, 0.106, steel)
  for (let i = -9; i <= 9; i++) b.box(i * 0.123, 2.456, -1.21, 0.084, 0.219, 0.008, iron)
  b.box(0, 2.24, -1.207, 2.65, 0.062, 0.197, metal)
  b.box(0, 2.198, -1.168, 2.51, 0.035, 0.058, light)
  stock(b, bun ? -2.432 : 2.432, bun)
  table(b, bun ? 2.432 : -2.432, accent)
  b.box(0, 3.57, -0.536, 7.61, 1.007, 1.86, color)
  b.panel(0, 3.57, 0.409, 7.51, 0.97, sign(word, color, '#ffefd4', 7.55))
  for (const y of [3.071, 4.074]) b.box(0, y, 0.394, 7.642, 0.045, 0.085, '#d1ad76')
  b.box(0, 3.043, -0.279, 7.672, 0.064, 1.443, '#47453d')
  for (let i = 0; i < 3; i++) {
    const y = 5.13 + 2.98 * i
    b.box(0, y - 1.02, -0.873, 7.71, 0.147, 1.42, '#d9d5c9')
    b.box(0, y - 1.042, -0.161, 7.73, 0.131, 0.074, '#9a958e')
    for (let n = -1; n <= 1; n++) {
      const u = n * 2.344
      b.box(u, y, -1.306, 2, 1.866, 0.136, '#ede8db')
      panel(b, 32 + ((i * 3 + n + (bun ? 1 : 5)) % 10), u, y, -1.225, 1.834, 1.675)
      b.box(u, y, -1.189, 0.056, 1.656, 0.083, '#e4dfcc')
      b.box(u, y + 0.436, -1.186, 1.888, 0.043, 0.071, '#e4dfcc')
      b.box(u, y - 0.889, -1.179, 2.161, 0.075, 0.365, steel)
      runoff(b, u, y - 1.12, -1.317, 1.861, 0.436)
    }
    for (let j = -18; j <= 18; j++) b.box(j * 0.19, y - 0.61, -0.12, 0.048, 0.923, 0.042, iron)
    b.box(0, y - 0.15, -0.12, 7.36, 0.067, 0.088, iron)
    b.box(0, y - 0.902, -0.13, 7.36, 0.052, 0.079, iron)
    for (const s of [-1, 1]) {
      b.box(s * 3.594, y + 0.335, -0.56, 0.113, 2.716, 0.117, '#aca898')
      b.box(s * 3.594, y - 0.15, -0.675, 0.064, 0.082, 1.183, iron)
    }
    const side = (i + (bun ? 0 : 1)) % 2 ? 1 : -1
    b.box(side * 2.91, y - 0.658, -0.701, 0.869, 0.584, 0.453, '#c6beaa')
    panel(b, 51, side * 2.91, y - 0.658, -0.465, 0.828, 0.527)
    if (i % 2 === 0) {
      b.box(-side * 1.651, y + 0.628, -0.519, 2.23, 0.035, 0.034, iron)
      for (let j = 0; j < 3; j++) {
        const x = -side * (1.021 + 0.621 * j),
          c = ['#9c5343', '#d5cdb6', '#425668'][(i + j) % 3]
        b.box(x, y + 0.561, -0.518, 0.028, 0.131, 0.031, iron)
        b.box(x, y + 0.186, -0.518, 0.373, 0.632, 0.061, c)
        for (const s of [-1, 1])
          b.box(x + s * 0.205, y + 0.332, -0.517, 0.139, 0.275, 0.064, c, 0, 0, s * 0.322)
      }
    }
  }
  b.pole(3.687, 8.256, -1.073, 0.101, 8.415, '#a4a499')
  b.box(0, 12.81, -4.62, 7.92, 0.286, 7.96, '#54534b')
}
