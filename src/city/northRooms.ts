import * as T from 'three'
import type { Batch } from '../world/batch'
import { sign, tile, light, rng, canvas } from '../world/materials'
import { rail, lantern, courses, type LocalBox } from './landmarkShapes'

const paper = canvas(384, 384, (g) => {
  const rand = rng(191)
  g.fillStyle = '#ede6d9'
  g.fillRect(0, 0, 384, 384)
  for (let j = 0; j < 19000; j++) {
    g.fillStyle = rand() > 0.43 ? '#cbbfa92a' : '#fff7e92f'
    g.fillRect(rand() * 384, rand() * 384, rand() * 4, rand() * 4)
  }
  const shade = g.createLinearGradient(0, 0, 0, 384)
  shade.addColorStop(0, '#6e442b30')
  shade.addColorStop(0.26, '#cabba400')
  shade.addColorStop(0.77, '#cabba400')
  shade.addColorStop(1, '#60523e41')
  g.fillStyle = shade
  g.fillRect(0, 0, 384, 384)
})
const wall = new T.MeshStandardMaterial({
  map: paper,
  roughness: 0.9,
  bumpMap: paper,
  bumpScale: 0.025,
})
const dark = '#482e23',
  red = '#932d20',
  amber = '#bb8042',
  oak = '#72422d',
  rice = '#e4dbbd',
  half = Math.PI / 2
export const roomBoxes: LocalBox[] = []
function obstacle(x: number, z: number, w: number, d: number, h = 3.35) {
  roomBoxes.push([x, z, w, d, h])
}
for (const side of [-1, 1]) {
  obstacle(side * 11.99, -4.91, 0.23, 13.92)
  for (const edge of [2.02, -11.81]) obstacle(side * 8.45, edge, 7.26, 0.17)
}
for (const z of [-1.4, -8.32]) {
  for (const s of [-1, 1]) obstacle(4.67, z + s * 2.0, 0.63, 2.75)
}
obstacle(8.5, -4.86, 7.25, 0.15)
obstacle(10.42, -1.4, 0.19, 6.91)
obstacle(6.94, -0.01, 2.21, 1.04, 1.35)
obstacle(8.17, 0.65, 0.27, 0.32)
obstacle(7.61, 1.68, 5.11, 0.53)
obstacle(9.67, -2.65, 0.76, 0.78)
obstacle(9.67, -0.14, 0.76, 0.78)
obstacle(10.47, -8.32, 1.45, 5.98)
for (const z of [-10.31, -6.27]) obstacle(7.1, z, 3.13, 1.7, 1.07)
for (const z of [-1.96, -7.74]) obstacle(-8.45, z, 7.31, 0.181)
for (const [x, z, d] of [
  [-4.69, 1.54, 1.1],
  [-4.69, -1.47, 1.12],
  [-4.92, -3.97, 4.06],
  [-4.92, -7.54, 0.49],
  [-3.71, -8.75, 2.02],
  [-3.71, -11.53, 0.59],
])
  obstacle(x, z, 0.36, d)
obstacle(-4.31, -7.75, 1.58, 0.19)
obstacle(-4.31, -11.79, 1.58, 0.19)
obstacle(-9.96, 0, 0.22, 3.91)
obstacle(-8.52, -3.1, 0.92, 2.68, 1.11)
obstacle(-8.54, -8.72, 1.09, 1.33, 1.12)
for (const z of [-4.18, -9.82]) obstacle(-11.51, z, 0.69, 3.77)
obstacle(-3.17, -5.05, 1.18, 1.18, 2.49)
obstacle(3.17, -3.32, 1.18, 1.18, 2.49)
function letters(text: string, bg: string, fg: string) {
  const map = canvas(128, 896, (g) => {
    g.fillStyle = bg
    g.fillRect(0, 0, 128, 896)
    g.fillStyle = fg
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = 'bold ' + Math.min(93, 805 / text.length) + 'px KaiTi,serif'
    Array.from(text).forEach((s, i) => g.fillText(s, 64, 32 + ((i + 0.5) * 832) / text.length, 120))
  })
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.22,
  })
}
function bookshop(b: Batch) {
  const random = rng(9831),
    colors = ['#857767', '#ada787', '#e0ceaf', '#c48259', '#7c3b24', '#5c7c6f', '#7f8a9a', '#d5ba72']
  const wood = '#493023'
  b.ao(6.91, -0.01, 3.37, 1.807, 0.262)
  b.ao(7.63, 1.5, 6.74, 1.02, 0.263)
  b.ao(10.41, -1.4, 2.019, 8.71, 0.264)
  b.box(10.4, 2.99, -1.4, 0.18, 0.628, 6.74, wall)
  for (const d of [-1, 1]) {
    b.box(10.4, 1.523, -1.4 + d * 2.153, 0.18, 2.705, 2.41, wall)
    b.box(10.27, 1.497, -1.4 + d * 0.981, 0.23, 2.361, 0.16, courses())
    b.panel(
      10.16,
      1.656,
      -1.4 + d * 1.243,
      0.199,
      1.814,
      letters(d === 1 ? '一城书香满庭芳' : '半卷诗书迎远客', '#af3826', '#40231d'),
      -half,
    )
    b.pole(9.72, 0.607, -1.4 + d * 1.36, 0.49, 0.5, '#5a5949')
    b.pole(9.72, 1.023, -1.4 + d * 1.36, 0.049, 0.63, wood)
    for (let i = 0; i < 11; i++)
      b.sphere(
        9.47 + random() * 0.51,
        1.14 + random() * 0.47,
        -1.68 + d * 1.36 + random() * 0.52,
        0.382,
        0.398,
        0.271,
        i % 3 ? '#416448' : '#65814c',
      )
  }
  for (let j = 0; j < 3; j++)
    b.box(9.869 + 0.21 * j, 0.32 + 0.124 * j, -1.4, 0.23, 0.123, 1.89, '#a59a89')
  b.box(10.19, 2.632, -1.4, 0.191, 0.2, 2.21, '#59584f')
  b.panel(10.173, 2.859, -1.4, 0.959, 0.209, sign('书 香 常 山', red, rice, 4.5), -half)
  b.box(11.753, 1.669, -1.4, 0.085, 2.745, 2.45, wood)
  b.panel(11.387, 2.182, -1.4, 1.18, 0.295, sign('南 孔 书 屋', rice, wood, 4), -half)
  for (let j = 0; j < 9; j++) b.box(11.691, 1.617, -2.4 + j * 0.25, 0.081, 2.486, 0.047, oak)
  for (let j = 0; j < 5; j++) b.box(5.37 + j * 1.12, 1.59, 1.678, 0.071, 2.72, 0.433, wood)
  for (let i = 0; i < 6; i++) {
    b.box(7.61, 0.33 + i * 0.522, 1.678, 4.6, 0.063, 0.471, wood)
    if (i === 5) break
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 4; k++) {
        const x = 5.547 + j * 1.12 + 0.237 * k,
          y = 0.523 + i * 0.522
        b.box(x, y, 1.611, 0.204, 0.321, 0.058, colors[Math.floor(random() * 8)], -0.231)
        b.box(x, y + 0.049, 1.562, 0.136, 0.041, 0.01, rice, -0.231)
      }
  }
  b.box(6.91, 0.659, -0.01, 2.178, 0.89, 1.021, wood)
  for (let i = 0; i < 5; i++) b.box(6.078 + i * 0.418, 0.681, -0.535, 0.379, 0.79, 0.046, '#553526')
  b.box(6.91, 1.124, -0.01, 2.31, 0.093, 1.118, oak)
  b.pole(8.02, 1.742, 0.65, 0.229, 2.975, wood)
  b.pole(8.02, 0.381, 0.65, 0.32, 0.224, '#84796d')
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++) {
      const z = -0.39 + i * 0.248,
        y = 0.423 + j * 0.276
      b.box(5.81, y, z, 0.042, 0.247, 0.21, '#271c17')
      if (random() > 0.48) b.sphere(5.758, y, z, 0.147, 0.168, 0.154, '#e8b73b')
    }
  for (let i = 0; i < 6; i++) {
    const x = 6.13 + i * 0.291
    b.pole(x, 1.302, 0.189, 0.196, 0.244, i % 2 ? '#c27529' : '#f3d871')
    b.pole(x, 1.439, 0.189, 0.206, 0.047, rice)
    b.sphere(x, 1.269, -0.191, 0.183, 0.201, 0.193, '#dfae31')
    b.sphere(x + 0.021, 1.374, -0.186, 0.103, 0.046, 0.058, '#627346')
  }
  for (const z of [0.42, 0.89]) {
    b.box(7.871, 1.914, z, 0.07, 0.388, 0.378, '#f0dbaf')
    b.sphere(7.826, 1.903, z, 0.042, 0.188, 0.196, '#efba2a')
    for (const t of [-1, 1])
      rail(b, [7.871, 2.102, z + t * 0.134], [7.999, 2.39, 0.659], 0.026, '#dfca98')
  }
  b.panel(6.8, 1.431, -0.368, 1.166, 0.286, sign('常山胡柚　文创', rice, oak, 4.1), Math.PI)
}
function stage(b: Batch) {
  const gold = '#ae793b',
    bamboo = '#c6924d'
  b.box(10.83, 0.438, -8.32, 2.16, 0.501, 6.224, '#65473b')
  const mask = canvas(512, 384, (g) => {
    g.fillStyle = '#561d1d'
    g.fillRect(0, 0, 512, 384)
    for (let i = 0; i < 38; i++) {
      g.fillStyle = i % 2 ? '#7e2220' : '#8e2923'
      g.fillRect(i * 14, 0, 10, 384)
    }
    const oval = (x: number, y: number, w: number, h: number, c: string, a = 0) => {
      g.fillStyle = c
      g.beginPath()
      g.ellipse(x, y, w, h, a, 0, Math.PI * 2)
      g.fill()
    }
    oval(256, 190, 123, 164, '#262422')
    oval(256, 205, 99, 143, '#e8cb95')
    for (const t of [-1, 1]) {
      oval(256 + 61 * t, 178, 47, 75, '#292420', 0.59 * t)
      oval(256 + 59 * t, 181, 36, 13, '#faf4d8', -0.35 * t)
      oval(256 + 48 * t, 187, 10, 11, '#221711')
      oval(256 + 61 * t, 250, 16, 49, '#b1291f', 0.26 * t)
    }
    oval(256, 147, 22, 106, '#bf3725')
    oval(256, 82, 16, 23, '#f4bf44')
    oval(256, 282, 37, 12, '#302a21')
  })
  b.panel(11.68, 1.897, -8.32, 3.187, 2.302, new T.MeshBasicMaterial({ map: mask }), -half)
  for (let i = 0; i < 4; i++) b.box(9.927, 0.984, -10.91 + i * 1.734, 0.073, 0.666, 0.078, red)
  for (const h of [0.765, 1.199]) b.box(9.93, h, -8.31, 0.083, 0.07, 5.31, red)
  for (const s of [-1, 1]) {
    const z = -8.32 + 2.013 * s
    lantern(b, 9.97, 2.38, z, 0.45)
    b.pole(9.986, 1.99, z + 0.52 * s, 0.12, 2.64, dark)
    b.ao(7.114, z, 4.65, 2.262, 0.266)
    for (let k = -4; k <= 4; k++) b.box(7.123, 0.991, z + 0.118 * k, 1.172, 0.071, 0.115, bamboo)
    for (const j of [-1, 1]) {
      for (const t of [-1, 1]) b.pole(7.12 + j * 0.509, 0.609, z + t * 0.439, 0.084, 0.746, gold)
      const x = 7.12 + j * 0.969
      b.box(x, 0.608, z, 0.509, 0.081, 0.491, bamboo)
      for (const t of [-1, 1]) {
        b.pole(x + j * 0.221, 0.764, z + t * 0.209, 0.053, 1.057, gold)
        b.pole(x - j * 0.217, 0.562, z + t * 0.209, 0.057, 0.667, gold)
        b.box(x, 0.873, z + t * 0.209, 0.485, 0.046, 0.047, gold)
      }
      for (const y of [1.09, 1.248]) b.box(x + j * 0.22, y, z, 0.071, 0.079, 0.478, bamboo)
    }
  }
  for (let i = 0; i < 25; i++) {
    const t = i / 24
    const x = 8.51 + 0.24 * Math.sin(11 * t),
      y = 2.79 + Math.cos(t * 10) * 0.16,
      z = -11.4 + t * 6.18
    b.sphere(x, y, z, 0.374, 0.37, 0.415, i % 3 ? '#c88326' : '#f2bc4c')
    for (let k = 0; k < 4; k++)
      b.sphere(
        x - 0.183 + 0.021 * (k % 2),
        y - 0.104 + k * 0.064,
        z + 0.051 * (k % 2),
        0.044,
        0.065,
        0.102,
        k % 2 ? '#8c3f2a' : '#e5b249',
      )
    b.box(x, y - 0.203, z, 0.064, 0.111, 0.158, '#d2a629', -0.39)
    b.sphere(x, y + 0.187, z, 0.117, 0.134, 0.263, '#a3371f')
  }
  b.sphere(8.234, 2.739, -5.22, 0.58, 0.466, 0.459, red)
  for (const j of [-1, 1]) b.sphere(8.074, 2.806, -5.22 + j * 0.149, 0.15, 0.146, 0.112, rice)
}
export function eastRooms(b: Batch) {
  b.box(12, 1.776, -4.89, 0.166, 3.16, 13.872, wall)
  for (const z of [-11.76, -4.86, 1.995]) b.box(8.42, 1.756, z, 7.21, 3.2, 0.17, wall)
  for (const z of [-1.4, -8.32]) {
    b.ground(8.417, 0.26, z, 7.184, 6.752, tile, 3.56)
    for (let i = 0; i < 6; i++) b.box(5.271 + i * 1.194, 3.155, z, 0.156, 0.202, 6.744, dark)
    for (const j of [-1, 1]) {
      b.box(8.278, 3.048, z + j * 1.987, 6.833, 0.047, 0.064, light)
      b.box(4.806, 1.723, z + 3.122 * j, 0.17, 3.19, 0.594, wall)
      b.box(5.02, 1.617, z + 2.251 * j, 0.075, 2.574, 1.125, oak, 0, -j * 0.29)
    }
    b.box(4.722, 2.913, z, 0.182, 0.716, 1.156, dark)
  }
  bookshop(b)
  stage(b)
}

function clinicGate(b: Batch) {
  const stone = '#bca684'
  for (const side of [-1, 1]) {
    b.box(-4.804, 2.04, 1.498 * side, 0.445, 3.8, 1.134, wall, 0, 0, 0, stone)
    b.box(-4.734, 2.28, 1.821 * side, 0.66, 4.251, 0.456, courses())
    b.box(-4.684, 4.253, 1.821 * side, 0.789, 0.105, 0.644, '#72746e')
    b.box(-4.73, 4.493, 1.821 * side, 0.453, 0.384, 0.334, '#626463')
    b.box(-4.568, 1.223, 0.997 * side, 0.098, 1.984, 0.183, '#7a7669')
    b.box(-4.379, 1.907, 1.821 * side, 0.083, 2.918, 0.397, dark)
    b.panel(
      -4.329,
      1.908,
      1.821 * side,
      0.391,
      2.892,
      letters(side > 0 ? '常山县中医院北门院区' : '杨氏针灸学术传承', '#632e22', '#ebc677'),
      half,
    )
    b.box(-4.749, 0.376, 1.821 * side, 0.688, 0.379, 0.558, courses())
  }
  // Fan-shaped arch stones sit over a genuinely open doorway.
  for (let j = 0; j < 21; j++) {
    const a = ((j + 0.5) / 21) * Math.PI,
      y = 2.074 + Math.sin(a) * 1.013,
      z = Math.cos(a) * 1.013
    const h = 3.997 - y
    b.box(-4.784, y + h * 0.5, z, 0.39, h, 0.168, '#baa47d')
    b.box(-4.754, y, z, 0.584, 0.202, 0.149, j % 2 ? '#877e6b' : '#898371', Math.PI / 2 - a)
  }
  b.box(-4.484, 3.434, 0, 0.151, 0.685, 2.299, '#53231b')
  b.panel(-4.397, 3.434, 0, 2.261, 0.641, sign('濟 時 醫 館', '#622c21', '#e3b15c', 3.51), half)
  lantern(b, -4.229, 3.926, 0.084, 0.3)
  b.box(-4.78, 4.031, 0, 1.23, 0.148, 3.64, '#4b5250')
  for (let i = -10; i <= 10; i++) b.pole(-4.785, 4.137, i * 0.167, 0.153, 1.334, '#676961', 0, half)
  b.ao(-4.82, 0.02, 2.64, 5.12, 0.243)
  b.box(-9.98, 1.921, 0.021, 0.227, 3.551, 3.79, courses())
  b.box(-9.833, 1.687, 0.011, 0.132, 1.487, 1.399, '#32271f')
  for (const d of [-1, 1]) {
    b.box(-9.724, 1.657, d * 0.716, 0.118, 1.56, 0.114, '#817d70')
    b.box(-9.724, 1.664 + d * 0.762, 0, 0.173, 0.144, 1.549, '#9b978d')
    for (let j = 0; j < 5; j++) {
      const z = d * (0.104 + j * 0.135)
      b.box(-9.721, 1.672, z, 0.056, 1.484, 0.035, oak)
      b.box(-9.714, 1.665 + z, 0, 0.062, 0.029, 1.356, oak)
    }
    b.ao(-8.414, 1.263 * d, 1.222, 1.122, 0.241)
    b.pole(-8.414, 0.452, 1.263 * d, 0.469, 0.435, '#806b53')
    for (let i = 0; i < 7; i++)
      b.sphere(
        -8.414 + 0.189 * Math.sin(i),
        0.967 + 0.273 * Math.cos(i),
        1.263 * d + 0.214 * Math.cos(1.43 * i),
        0.334,
        0.601,
        0.258,
        i % 3 ? '#416842' : '#668349',
      )
  }
}
function display(b: Batch, z: number) {
  const paint = ['#995b32', '#e9d5b1', '#93603b', '#694536', '#dfb58b']
  const rand = rng(266)
  b.ao(-11.37, z, 1.71, 4.82, 0.248)
  b.box(-11.576, 1.436, z, 0.468, 2.472, 3.616, dark)
  for (let i = 0; i < 9; i++)
    for (let j = 0; j < 8; j++) {
      const u = z + (i - 4) * 0.383,
        y = 0.411 + j * 0.283
      b.box(-11.323, y, u, 0.104, 0.257, 0.369, rand() > 0.5 ? oak : '#875536')
      b.box(-11.261, y + 0.052, u, 0.025, 0.063, 0.117, rice)
      b.sphere(-11.209, y - 0.049, u, 0.098, 0.064, 0.062, amber)
    }
  const table = z < -6 ? -8.711 : -3.155,
    d = z < -6 ? 1.381 : 2.582
  b.box(-8.52, 0.659, table, 0.951, 0.896, d, dark)
  b.box(-8.52, 1.119, table, 1.061, 0.113, d + 0.042, oak)
  b.ao(-8.52, table, 1.439, d + 0.48, 0.249)
  for (let i = 0; i < 6; i++) {
    const u = table + ((i - 2.5) * d) / 6
    b.pole(-8.641, 1.362, u, 0.176, 0.375, paint[i % 5])
    b.pole(-8.641, 1.568, u, 0.172, 0.05, amber)
    b.box(-8.55, 1.362, u, 0.012, 0.184, 0.082, rice)
    b.pole(-8.225, 1.224, u, 0.161, 0.086, '#d3b374')
  }
}
export function westRooms(b: Batch) {
  b.box(-11.99, 1.928, -4.879, 0.171, 3.586, 13.96, wall)
  for (const z of [2, -1.96, -7.74, -11.79]) {
    b.box(-8.378, 1.927, z, 7.41, 3.584, 0.17, wall)
    b.box(-8.36, 0.523, z, 7.42, 0.618, 0.192, courses())
  }
  b.ground(-8.39, 0.236, -4.917, 7.32, 13.88, tile, 3.4)
  b.ground(-4.317, 0.236, -9.743, 1.353, 4.19, tile, 3.4)
  b.box(-8.432, 3.816, -4.874, 7.719, 0.252, 13.873, dark)
  for (const s of [-1, 1])
    b.box(-8.31 + 1.982 * s, 4.447, -4.837, 4.266, 0.211, 13.994, '#515659', 0, 0, -s * 0.294)
  b.box(-8.312, 5.103, -4.81, 0.259, 0.221, 14.028, '#676964')
  for (let i = 0; i < 75; i++)
    b.pole(
      -6.299,
      4.547,
      -11.747 + 0.186 * i,
      0.125,
      4.332,
      i % 3 ? '#616563' : '#575b5a',
      0,
      half - 0.294,
    )
  clinicGate(b)
  for (const [x, z, d] of [
    [-4.93, -4.86, 5.806],
    [-3.71, -9.736, 4.11],
  ]) {
    b.box(x, 3.15, z, 0.213, 1.051, d, dark)
    b.box(x + 0.166, 3.674, z, 1.615, 0.272, d + 0.19, '#544940', 0, 0, -0.089)
    for (let i = 0.084; i < d; i += 0.174)
      b.pole(x + 0.176, 3.822, z + d * 0.5 - i, 0.129, 1.626, '#5e6362', 0, half - 0.089)
    const door = z < -7 ? -10.46 : -6.64
    b.panel(-7.01, 1.972, z + d * 0.5 - 0.139, 0.965, 1.416, letters('常山古街', rice, oak), Math.PI)
    const count = Math.ceil(d / 0.216)
    for (let j = 0; j < count; j++) {
      const u = z - d / 2 + (d / count) * (j + 0.5)
      if (Math.abs(u - door) < 0.695) continue
      b.box(x, 1.451, u, 0.176, 2.471, d / count - 0.004, j % 2 ? '#674335' : '#60402f')
    }
    for (const s of [-1, 1]) {
      b.box(x - 0.713, 1.887, z + s * d * 0.5, 1.503, 3.451, 0.127, oak)
      b.pole(x + 0.133, 1.896, z + s * d * 0.49, 0.198, 3.444, dark)
    }
    b.panel(
      x + 0.119,
      3.051,
      z,
      2.51,
      0.604,
      sign(z < -7 ? '济时造物阁' : '中医文创馆', dark, rice, 4.15),
      half,
    )
    lantern(b, x + 0.469, 3.041, z + d * 0.39, 0.376)
    b.box(x - 3.517, 3.41, z, 0.168, 0.327, d, oak)
    b.box(x - 3.517, 3.218, z, 0.084, 0.039, d - 0.423, light)
    display(b, z)
    for (const side of [-1, 1]) {
      b.box(-8.5, 0.564, z + side * (d * 0.5 - 0.102), 6.786, 0.683, 0.079, oak)
      b.pole(-10.524, 1.964, z + side * (d * 0.5 - 0.219), 0.182, 3.487, dark)
    }
  }
  for (const [i, t] of ['中医文创', '养生茶饮', '创意手作', '养生零食'].entries())
    b.panel(-4.83, 1.672, -2.613 - 0.389 * i, 0.321, 1.411, letters(t, '#664639', '#eddfcf'), half)
  b.panel(-3.591, 1.715, -8.829, 1.029, 2.176, letters('药食同源', '#f6f0dc', '#182d28'), half)
}
