import * as T from 'three'
import { readingBoxes, readingRoom } from './northReading'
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
export const roomBoxes: LocalBox[] = [...readingBoxes]
function obstacle(x: number, z: number, w: number, d: number, h = 3.35) {
  roomBoxes.push([x, z, w, d, h])
}
for (const side of [-1, 1]) {
  if (side < 0) obstacle(-11.99, -4.91, 0.23, 13.92)
  else obstacle(11.99, -8.342, 0.23, 6.955)
  for (const edge of [2.02, -11.81]) obstacle(side * 8.45, edge, 7.26, 0.17)
}
for (const z of [-1.4, -8.32]) {
  for (const s of [-1, 1]) obstacle(4.67, z + s * 2.0, 0.63, 2.75)
}
obstacle(8.5, -4.86, 7.25, 0.15)
for (const s of [-1, 1]) obstacle(10.345, -1.4 + s * 2.153, 0.377, 2.509)
obstacle(6.819, -0.01, 2.524, 1.04, 1.35)
obstacle(6.447, 0.628, 0.31, 0.373)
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
obstacle(-3.17, 1.917, 1.18, 1.18, 2.49)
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
function fruitTag() {
  const map = canvas(448, 182, (g) => {
    g.fillStyle = '#fff5df'
    g.fillRect(32, 26, 378, 121)
    for (let i = 0; i < 23; i++) {
      const a = i * 0.273
      g.beginPath()
      g.ellipse(223 + 175 * Math.cos(a), 89 + 47 * Math.sin(a), 48, 40, 0, 0, 6.284)
      g.fill()
    }
    g.font = 'bold 62px KaiTi,serif'
    g.fillStyle = '#764633'
    g.fillText('来常山', 61, 84)
    g.fillText('赏花读书', 127, 144)
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? '#99ac55' : '#60733d'
      g.beginPath()
      g.ellipse(304 + 44 * Math.cos(i * 1.2), 55 + 15 * Math.sin(i * 1.2), 23, 7, i, 0, 6.284)
      g.fill()
    }
    g.beginPath()
    g.arc(311, 57, 26, 0, 6.284)
    g.fillStyle = '#efc34e'
    g.fill()
  })
  return new T.MeshStandardMaterial({
    map,
    alphaTest: 0.5,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.18,
  })
}
function bookshop(b: Batch) {
  const random = rng(9831),
    colors = ['#857767', '#ada787', '#e0ceaf', '#c48259', '#7c3b24', '#5c7c6f', '#7f8a9a', '#d5ba72']
  const wood = '#493023'
  b.ao(6.91, -0.01, 3.37, 1.807, 0.262)
  b.ao(7.63, 1.5, 6.74, 1.02, 0.263)
  b.ao(10.41, -1.4, 2.019, 8.71, 0.264)
  b.box(8.419, 3.026, 0.626, 6.899, 0.226, 0.271, wood)
  b.pole(8.046, 2.822, 0.522, 0.048, 6.262, red, 0, half)
  for (const x of [6.42, 7.87, 9.52]) {
    b.box(x, 2.975, -1.143, 0.041, 0.047, 3.384, dark)
    for (const z of [-2.213, -0.223]) {
      b.pole(x, 2.897, z, 0.048, 0.163, wood)
      b.pole(x, 2.816, z, 0.115, 0.101, '#312f29')
      b.pole(x, 2.764, z, 0.097, 0.014, light)
    }
  }
  b.box(10.4, 2.982, -1.4, 0.18, 0.69, 6.778, wall)
  b.box(10.249, 3.066, -1.4, 0.101, 0.128, 6.699, wood)
  for (const d of [-1, 1]) {
    b.pole(10.172, 1.813, -1.4 + d * 2.578, 0.142, 3.023, wood)
    b.box(10.168, 0.359, -1.4 + d * 2.59, 0.303, 0.193, 1.51, courses())
    rail(b, [10.173, 2.734, -1.4 + d * 2.564], [10.173, 3.064, -1.4 + d * 2.139], 0.128, wood)
  }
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
    b.ao(9.689, -1.4 + d * 1.36, 1.413, 1.32, 0.268)
    b.pole(9.72, 0.513, -1.4 + d * 1.36, 0.355, 0.51, '#aca284')
    b.pole(9.72, 0.766, -1.4 + d * 1.36, 0.414, 0.066, '#7f7b62')
    b.pole(9.72, 0.801, -1.4 + d * 1.36, 0.366, 0.012, wood)
    b.pole(9.72, 1.023, -1.4 + d * 1.36, 0.049, 0.63, wood)
    for (let i = 0; i < 11; i++) {
      const x = 9.713 + Math.sin(i * 2.44) * 0.338,
        y = 1.265 + random() * 0.424,
        z = -1.4 + d * 1.36 + Math.cos(i * 2.44) * 0.298
      rail(b, [9.72, 0.904, -1.4 + d * 1.36], [x, y, z], 0.024, wood)
      for (let k = 0; k < 6; k++)
        b.sphere(
          x + 0.126 * Math.cos(k),
          y + 0.177 * random(),
          z + 0.158 * Math.sin(k),
          0.237,
          0.173,
          0.221,
          k % 2 ? '#456440' : '#365437',
        )
      if (i % 2 === 0) {
        b.pole(x - 0.121, y - 0.092, z, 0.008, 0.226, red)
        b.box(x - 0.126, y - 0.202, z, 0.031, 0.092, 0.064, rice, 0.122, 0.239)
        b.pole(x - 0.122, y - 0.265, z, 0.017, 0.06, red)
      }
    }
  }
  for (let i = 0; i < 2; i++) {
    b.box(10.189, 0.316 + i * 0.124, -1.4, 0.409, 0.122, 1.88, '#938976')
  }
  for (let j = 0; j < 3; j++)
    b.box(9.869 + 0.21 * j, 0.32 + 0.124 * j, -1.4, 0.23, 0.123, 1.89, '#a59a89')
  b.box(10.19, 2.632, -1.4, 0.191, 0.2, 2.21, '#59584f')
  b.box(10.215, 2.751, -1.4, 0.156, 0.046, 1.823, '#797565')
  b.box(10.202, 2.794, -1.4, 0.111, 0.039, 1.574, '#625d54')
  b.box(10.205, 2.908, -1.4, 0.214, 0.172, 0.869, oak)
  b.panel(10.091, 2.908, -1.4, 0.848, 0.163, sign('书 香 常 山', red, rice, 5.2), -half)
  readingRoom(b, wall)
  const good = sign('福', '#aa2318', '#411a13', 1)
  for (let j = 0; j < 5; j++) b.box(5.37 + j * 1.12, 1.59, 1.678, 0.071, 2.72, 0.433, wood)
  for (let i = 0; i < 6; i++) {
    b.box(7.61, 0.33 + i * 0.522, 1.678, 4.6, 0.063, 0.471, wood)
    if (i === 5) break
    if (i === 4) {
      for (let j = 0; j < 4; j++) b.panel(5.938 + j * 1.12, 2.682, 1.76, 0.328, 0.328, good, Math.PI)
      continue
    }
    for (let j = 0; j < 4; j++)
      for (let k = 0; k < 4; k++) {
        const x = 5.547 + j * 1.12 + 0.237 * k,
          y = 0.523 + i * 0.522
        const h = 0.276 + random() * 0.094,
          cover = colors[Math.floor(random() * 8)]
        b.box(x, y, 1.631, 0.204, h, 0.055, cover, 0.384)
        b.box(x, y + 0.047, 1.601, 0.138, 0.042, 0.014, rice, 0.384)
        b.box(x, y - 0.102, 1.541, 0.109, 0.008, 0.01, wood, 0.384)
      }
  }
  b.box(6.91, 0.659, -0.01, 2.178, 0.89, 1.021, wood)
  for (let i = 0; i < 5; i++) b.box(6.078 + i * 0.418, 0.681, -0.535, 0.379, 0.79, 0.046, '#553526')
  b.box(6.91, 1.124, -0.01, 2.31, 0.093, 1.118, oak)
  b.pole(8.02, 1.742, 0.65, 0.229, 2.975, wood)
  b.pole(8.02, 0.381, 0.65, 0.32, 0.224, '#84796d')
  b.pole(6.447, 1.742, 0.628, 0.221, 2.97, wood)
  b.pole(6.447, 0.387, 0.628, 0.316, 0.244, '#8c7e6f')
  b.box(5.68, 0.481, -0.011, 0.25, 0.451, 0.987, '#af865c')
  b.box(5.797, 1.024, -0.013, 0.079, 0.711, 1.001, '#382219')
  for (let i = 0; i < 5; i++) b.box(5.686, 0.688 + i * 0.17, -0.012, 0.224, 0.021, 1.017, oak)
  for (let j = 0; j < 7; j++) b.box(5.686, 1.022, -0.513 + j * 0.167, 0.224, 0.708, 0.017, wood)
  for (const index of [7, 10, 12, 14, 17, 20, 22]) {
    const y = 0.766 + Math.floor(index / 6) * 0.17,
      z = -0.429 + (index % 6) * 0.167
    b.sphere(5.641, y, z, 0.118, 0.137, 0.127, '#efbd41')
    b.sphere(5.623, y + 0.061, z + 0.027, 0.063, 0.021, 0.036, '#8a873d')
  }
  b.panel(5.544, 0.517, -0.012, 0.803, 0.211, sign('常 山 胡 柚', rice, wood, 3.85), -half)
  b.box(5.674, 1.433, -0.064, 0.073, 0.165, 0.016, dark)
  b.panel(5.614, 1.486, -0.072, 0.732, 0.299, fruitTag(), -half)
  for (let i = 0; i < 6; i++) {
    const x = 6.13 + i * 0.291
    b.pole(x, 1.302, 0.189, 0.196, 0.244, i % 2 ? '#c27529' : '#f3d871')
    b.pole(x, 1.439, 0.189, 0.206, 0.047, rice)
    b.sphere(x, 1.269, -0.191, 0.183, 0.201, 0.193, '#dfae31')
    b.sphere(x + 0.021, 1.374, -0.186, 0.103, 0.046, 0.058, '#627346')
  }
  for (const [i, x] of [6.291, 7.871].entries()) {
    const y = 1.799 + i * 0.181,
      z = 0.622
    b.box(x, y, z, 0.081, 0.414, 0.382, '#f0dbaf', 0.035)
    b.sphere(x - 0.041, y - 0.014, z, 0.036, 0.211, 0.224, '#efba2a')
    b.sphere(x - 0.037, y + 0.094, z + 0.042, 0.044, 0.053, 0.086, '#839440')
    for (const t of [-1, 1])
      rail(b, [x, y + 0.186, z + t * 0.134], [x + 0.113, y + 0.458, 0.659], 0.026, '#dfca98')
    b.sphere(x - 0.057, y - 0.036, z + 0.226, 0.134, 0.141, 0.114, '#edbb31')
    rail(b, [x - 0.057, y - 0.021, z + 0.226], [x + 0.113, y + 0.458, 0.659], 0.012, '#dfba67')
  }
  for (let i = 0; i < 5; i++) {
    b.box(6.263, 1.191 + i * 0.035, -0.303, 0.317, 0.031, 0.246, rice, 0, 0.091 * i)
    b.box(6.263, 1.207 + i * 0.035, -0.303, 0.327, 0.007, 0.253, i % 2 ? red : oak, 0, 0.091 * i)
  }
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
  b.box(12, 1.776, -8.343, 0.166, 3.16, 6.97, wall)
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

function clinicPoster() {
  const map = canvas(288, 636, (g) => {
    g.fillStyle = '#d5e0d9'
    g.fillRect(0, 0, 288, 636)
    const random = rng(7841)
    for (let i = 0; i < 32; i++) {
      const z = (i % 16) * 39 + 23,
        x = i < 16 ? 9 : 279
      g.fillStyle = i % 2 ? '#d4ac79' : '#a7784f'
      g.beginPath()
      g.arc(x, z, 32, 0, 2 * Math.PI)
      g.fill()
      for (let k = 0; k < 20; k++) {
        g.fillStyle = ['#88462d', '#806c3e', '#e5c689', '#562a2b', '#9c692e'][i % 5]
        g.beginPath()
        g.ellipse(x + random() * 35 - 19, z + random() * 33 - 18, 8, 4, random() * 3, 0, 2 * Math.PI)
        g.fill()
      }
    }
    g.font = 'bold 108px KaiTi,serif'
    g.textAlign = 'center'
    g.fillStyle = '#192927'
    Array.from('药食同源').forEach((c, i) => g.fillText(c, 144, 163 + i * 120, 137))
    g.strokeStyle = '#513f34'
    g.lineWidth = 17
    g.strokeRect(0, 0, 288, 636)
  })
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.27,
  })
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
    if (side > 0)
      b.panel(
        -4.329,
        1.908,
        1.821,
        0.391,
        2.892,
        letters('常山县中医院北门院区', '#632e22', '#ebc677'),
        half,
      )
    else {
      b.panel(
        -4.329,
        1.908,
        -1.821,
        0.392,
        2.892,
        letters('　　　　　　浙西医院', '#632e22', '#ebc677'),
        half,
      )
      for (const [i, text] of ['浙江中医药大学附属第二医院', '浙江省新华医院'].entries()) {
        b.panel(
          -4.324,
          2.466,
          -1.741 - 0.155 * i,
          0.153,
          1.689,
          letters(text, '#632e22', '#ebc677'),
          half,
        )
      }
    }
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
  for (let i = 0; i < 13; i++) {
    const t = (2 * Math.PI * i) / 13
    b.sphere(
      -4.271 + 0.055 * Math.cos(t * 3),
      3.745 + 0.115 * Math.sin(t),
      0.121 * Math.cos(t),
      0.166,
      0.134,
      0.136,
      i % 3 ? '#c72421' : '#ae1613',
    )
  }
  b.sphere(-4.168, 3.743, 0, 0.139, 0.161, 0.166, red)
  for (const s of [-1, 1]) {
    b.box(-4.436, 3.369, 1.274 * s, 0.142, 0.177, 0.167, dark)
    b.box(-4.369, 3.366, 1.274 * s, 0.025, 0.13, 0.129, '#dbd0aa')
  }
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
      sign(z < -7 ? '济时造物局' : '中医文创馆', dark, rice, 4.15),
      half,
    )
    for (const off of [-1, 1]) {
      const u = z + off * (d * 0.5 - 0.232)
      b.pole(x + 0.319, 3.331, u, 0.203, 0.307, light)
      for (const j of [-1, 1]) b.pole(x + 0.319, 3.331 + 0.147 * j, u, 0.226, 0.045, dark)
      for (let i = 0; i < 6; i++)
        b.pole(
          x + 0.319 + 0.098 * Math.sin(i * 1.0472),
          3.331,
          u + 0.098 * Math.cos(i * 1.0472),
          0.018,
          0.298,
          dark,
        )
      b.pole(x + 0.319, 3.064, u, 0.026, 0.212, oak)
    }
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
  b.box(-4.307, 1.578, -7.739, 1.283, 2.735, 0.176, wall)
  b.panel(-4.332, 1.719, -7.592, 1.033, 2.179, clinicPoster())
  for (const [i, t] of ['中医文化', '不时不食', '食养身心', '药食同源'].entries())
    b.panel(-3.591, 1.672, -8.137 - 0.405 * i, 0.311, 1.404, letters(t, '#654639', '#eddfcf'), half)
}
