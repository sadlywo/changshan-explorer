import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, night, rng, sign } from '../world/materials'
import { type LocalBox, rail, skin, surface, lantern } from './landmarkShapes'
import { finishes } from './heritageMaterials'
import { chair, work, workStool, sample, ladder, joinery, seat, atrium } from './sedanFloor'

const lacquer = '#89211a',
  red = '#bd3022',
  gold = '#ecb757',
  yellow = '#cf9044',
  dark = '#461f16',
  wood = '#845432',
  paper = '#f9ddae'
const barrel = new T.CylinderGeometry(0.407, 0.5, 1, 16)
const ring = new T.TorusGeometry(0.5, 0.046, 5, 24)
const sides = [-1, 1],
  half = Math.PI / 2,
  pi = Math.PI
let silk: T.MeshStandardMaterial
function embroidered() {
  if (silk) return silk
  const map = canvas(512, 512, (g) => {
    const r = rng(52)
    const bg = g.createLinearGradient(0, 0, 512, 0)
    for (let i = 0; i <= 20; i++) bg.addColorStop(i / 20, i % 2 ? '#be3529' : '#901917')
    g.fillStyle = bg
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 8500; i++) {
      g.fillStyle = i % 2 ? '#ffb96b14' : '#410e121e'
      g.fillRect(r() * 512, r() * 512, 1, 6)
    }
    g.strokeStyle = '#edc978'
    for (const j of [7, 22, 45]) {
      g.lineWidth = j === 22 ? 6 : 2
      g.strokeRect(j, j, 512 - 2 * j, 512 - 2 * j)
    }
    g.translate(256, 256)
    for (let i = 0; i < 16; i++) {
      g.rotate(pi / 8)
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(0, 109)
      g.bezierCurveTo(58, 190, -19, 179, 0, 201)
      g.bezierCurveTo(-82, 134, -4, 192, 0, 109)
      g.stroke()
      g.fillStyle = '#daa347'
      g.fill()
      g.fillStyle = '#edc978'
      g.beginPath()
      g.arc(17, 181, 5, 0, pi * 2)
      g.fill()
    }
    for (const radius of [106, 117, 205]) {
      g.beginPath()
      g.arc(0, 0, radius, 0, pi * 2)
      g.stroke()
    }
    g.font = 'bold 148px KaiTi, serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('囍', 0, 5)
  })
  silk = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.009, roughness: 0.761 })
  return silk
}

function knot(b: Batch, x: number, y: number, z: number, size: number) {
  b.pole(x, y - 0.125 * size, z, 0.019 * size, 0.26 * size, gold)
  b.sphere(x, y - 0.149 * size, z, 0.098 * size, 0.102 * size, 0.098 * size, red)
  b.add(barrel, x, y - 0.32 * size, z, 0.103 * size, 0.213 * size, 0.103 * size, lacquer)
  for (let k = -2; k <= 2; k++)
    b.pole(
      x + k * 0.015 * size,
      y - 0.42 * size,
      z + 0.042 * size,
      0.016 * size,
      0.211 * size,
      k % 2 ? red : yellow,
      0,
      k * 0.031,
    )
}
// The hand-built exhibit borrows the palette and hanging ornaments of
// Zhejiang wedding chairs. The local chairs' actual structure is undocumented.
function bridalChair(b: Batch) {
  const [x, z] = chair
  const cloth = embroidered()
  b.box(x, 0.253, z, 4.99, 0.069, 1.55, '#584135')
  b.box(x, 0.309, z, 4.872, 0.057, 1.44, '#876347')
  for (const s of sides) {
    b.box(x + s * 0.978, 0.535, z, 0.104, 0.401, 0.898, wood)
    b.box(x + s * 0.978, 0.746, z, 0.162, 0.102, 1.344, dark)
    for (const k of sides) {
      const v = z + k * 0.617
      b.pole(x, 0.805, v, 0.101, 4.713, lacquer, 0, half)
      b.pole(x + s * 2.312, 0.805, v, 0.114, 0.122, gold, 0, half)
      b.pole(x + s * 2.392, 0.805, v, 0.071, 0.114, dark, 0, half)
      for (const i of [0.812, 1.788, 1.876]) b.pole(x + s * i, 0.805, v, 0.109, 0.027, yellow, 0, half)
      b.box(x + s * 0.563, 1.427, v, 0.092, 1.734, 0.089, lacquer)
      b.box(x + s * 0.54, 1.608, v + k * 0.056, 0.028, 1.264, 0.029, gold)
      b.pole(x + s * 0.559, 2.217, v, 0.147, 0.091, gold)
      b.pole(x + s * 0.562, 1.203, v, 0.118, 0.041, yellow)
      b.box(x + s * 0.516, 0.532, v, 0.116, 0.464, 0.127, dark)
    }
    const bx = x + s * 0.563
    b.box(bx, 1.426, z, 0.072, 1.529, 1.215, red)
    b.panel(bx + s * 0.042, 1.623, z, 0.901, 0.947, cloth, s * half)
    b.panel(bx - s * 0.045, 1.773, z, 0.689, 0.592, cloth, -s * half)
    for (const k of sides) b.box(bx + s * 0.076, 1.623, z + k * 0.474, 0.072, 1.012, 0.051, gold)
    b.box(x, 1.044, z + s * 0.534, 1.107, 0.485, 0.061, red)
  }
  b.box(x, 0.864, z, 1.14, 0.274, 1.134, lacquer)
  b.box(x, 1.581, z - 0.534, 1.122, 1.131, 0.056, '#57261a')
  b.box(x, 1.189, z - 0.201, 0.956, 0.101, 0.489, '#aa6832')
  b.box(x, 1.108, z - 0.201, 0.938, 0.106, 0.487, inkRed)
  b.panel(x, 1.704, z - 0.48, 0.813, 0.688, cloth)
  b.box(x, 1.289, z - 0.149, 0.833, 0.071, 0.577, '#af3025')
  b.sphere(x, 1.361, z - 0.201, 0.819, 0.125, 0.573, '#c55536')
  for (const s of sides) {
    const u = x + s * 0.452
    b.box(u, 1.546, z - 0.133, 0.064, 0.069, 0.741, inkRed)
    b.pole(u, 1.588, z - 0.133, 0.026, 0.749, gold, half)
    for (let j = 0; j < 6; j++) {
      const v = z + 0.189 - j * 0.122
      b.pole(u, 1.414, v, 0.044, 0.294, yellow)
      b.sphere(u, 1.43, v, 0.077, 0.081, 0.077, lacquer)
    }
    b.sphere(u, 1.554, z + 0.205, 0.094, 0.088, 0.089, gold)
    b.box(x + s * 0.434, 1.697, z - 0.486, 0.036, 0.797, 0.077, yellow)
  }
  b.panel(x, 1.013, z + 0.581, 1.018, 0.429, cloth)
  for (const y of [0.685, 0.931, 1.233, 2.109, 2.256]) {
    b.box(x, y, z, 1.232, 0.057, 1.264, yellow)
    if (y > 1.1 && y < 1.4) continue
    b.box(x, y + 0.049, z, 1.269, 0.061, 1.299, lacquer)
  }
  for (const s of sides) {
    const drape = surface('sedan-drape' + s, 24, 19, (u, v) => {
      const tied = Math.sin(Math.pow(v, 0.853) * pi),
        fold = Math.sin(u * 26 + v) * 0.024
      return [
        s * (0.571 - u * (0.498 - 0.329 * tied)),
        2.099 - v * 0.927 + 0.042 * Math.sin(u * 10),
        0.646 + fold + 0.041 * tied,
      ]
    })
    skin(b, drape, [x, 0, z], [1, 1, 1], s > 0 ? red : '#aa1d17')
    b.box(x + s * 0.479, 1.65, z + 0.712, 0.202, 0.046, 0.085, yellow, 0, 0, s * 0.206)
    knot(b, x + s * 0.352, 1.648, z + 0.733, 0.479)
    b.box(x + s * 0.358, 1.035, z + 0.626, 0.172, 0.157, 0.043, yellow, 0, 0, pi / 4)
    b.sphere(x + s * 0.358, 1.035, z + 0.659, 0.126, 0.126, 0.064, red)
  }
  b.box(x, 2.173, z, 1.368, 0.145, 1.381, lacquer)
  for (let k = 0; k < 4; k++) {
    const a = k * half,
      c = Math.cos(a),
      s = Math.sin(a)
    const canopy = surface('bridal-roof', 16, 7, (u, t) => {
      const v = 2 * u - 1,
        span = 0.728 - 0.521 * t
      return [span * v, 2.284 + 0.297 * t * t + 0.114 * Math.pow(v, 6) * (1 - t), span]
    })
    skin(b, canopy, [x, 0, z], [1, 1, 1], red, a)
    for (let j = -4; j <= 4; j++) {
      const u = j * 0.154,
        y = 2.189 + 0.074 * Math.pow(u / 0.647, 6)
      const px = x + 0.709 * s + u * c,
        pz = z + 0.709 * c - u * s
      b.add(ring, px, y, pz, 0.152, 0.092, 0.142, gold, 0, a, 0)
      b.sphere(px, y - 0.008, pz, 0.05, 0.054, 0.05, gold)
      if (!(j % 2)) knot(b, px, y - 0.067, pz, j === 0 ? 0.391 : 0.463)
    }
    for (let j = 0; j < 12; j++) {
      const edge = (i: number): [number, number, number] => {
        const u = i / 6 - 1
        return [x + 0.722 * (s + u * c), 2.283 + 0.114 * Math.pow(u, 6), z + 0.722 * (c - u * s)]
      }
      rail(b, edge(j), edge(j + 1), 0.032, gold)
    }
    const tx = x + 0.72 * (c + s),
      tz = z + 0.72 * (c - s)
    b.sphere(tx, 2.426, tz, 0.066, 0.109, 0.066, gold)
    knot(b, tx, 2.348, tz, 1.16)
  }
  b.box(x, 2.556, z, 0.466, 0.124, 0.466, inkRed)
  b.box(x, 2.632, z, 0.389, 0.05, 0.389, yellow)
  b.sphere(x, 2.722, z, 0.17, 0.191, 0.17, gold)
  b.pole(x, 2.81, z, 0.054, 0.102, lacquer)
}
const inkRed = '#6b2015'
let shade: T.MeshStandardMaterial
const cage = new T.CylinderGeometry(0.421, 0.421, 1, 8)
function festivalLamp(b: Batch, x: number, y: number, z: number, size: number, bare = false) {
  if (!shade) {
    const map = canvas(512, 128, (g) => {
      const r = rng(417)
      g.fillStyle = '#e8ad62'
      g.fillRect(0, 0, 512, 128)
      for (let i = 0; i < 8; i++) {
        const x = i * 64
        g.fillStyle = i % 2 ? '#f8c774' : '#ffdda0'
        g.fillRect(x + 3, 6, 58, 116)
        g.strokeStyle = '#a75f2e'
        g.lineWidth = 1.5
        g.strokeRect(x + 7, 10, 50, 108)
        g.save()
        g.translate(x + 32, 73)
        g.strokeStyle = '#654a32'
        g.beginPath()
        g.moveTo(-21, 39)
        g.lineTo(-11, -4)
        g.lineTo(18, -34)
        g.stroke()
        g.fillStyle = '#b63228'
        for (let j = 0; j < 7; j++) {
          const u = 4 + 18 * (r() - 0.5),
            v = -u - 16 + 10 * r()
          for (let k = 0; k < 5; k++) {
            g.beginPath()
            g.arc(u + 4 * Math.cos(k * pi * 0.4), v + 4 * Math.sin(k * pi * 0.4), 2.4, 0, pi * 2)
            g.fill()
          }
        }
        g.restore()
      }
    })
    shade = new T.MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: '#ffcf8c',
      emissiveIntensity: 0.15,
      side: T.DoubleSide,
    })
    night.push(shade)
  }
  if (!bare) b.add(cage, x, y, z, size, size, size, shade)
  for (const s of sides) {
    b.add(cage, x, y + s * size * 0.522, z, size * 1.21, size * 0.13, size * 1.21, inkRed)
    b.add(cage, x, y + s * size * 0.581, z, size * 1.32, size * 0.022, size * 1.32, yellow)
    b.add(cage, x, y + s * size * 0.656, z, size * 0.78, size * 0.111, size * 0.78, lacquer)
  }
  for (let k = 0; k < 8; k++) {
    const a = (pi * k) / 4,
      u = x + 0.429 * size * Math.cos(a),
      v = z + 0.429 * size * Math.sin(a)
    b.box(u, y, v, 0.039 * size, 1.02 * size, 0.039 * size, dark, 0, -a)
    if (k % 2 === 1 && !bare) knot(b, u, y - size * 0.59, v, size * 0.591)
  }
  if (!bare) knot(b, x, y - 0.716 * size, z, 1.2 * size)
}
function table(b: Batch, fit: LocalBox) {
  const [x, z, w, d, h] = fit
  const { wood: planks } = finishes()
  b.box(x, h - 0.043, z, w, 0.093, d, planks)
  b.box(x, h - 0.152, z, w - 0.141, 0.119, d - 0.141, dark)
  const side = (w - 0.21) / 2,
    length = (d - 0.21) / 2
  for (const s of sides) {
    for (const k of sides)
      b.box(x + s * side, (h + 0.123) / 2, z + k * length, 0.083, h - 0.278, 0.083, wood)
    b.box(x + s * side, 0.32, z, 0.057, 0.061, d - 0.149, dark)
    b.box(x, 0.351, z + s * length, w - 0.114, 0.055, 0.051, dark)
  }
}
function lanternRoom(b: Batch) {
  const [x, z, , , h] = work
  const reed = '#d3a968'
  table(b, work)
  table(b, workStool)
  table(b, sample)
  festivalLamp(b, x, h + 0.371, z - 0.353, 0.52, true)
  festivalLamp(b, sample[0] - 0.527, sample[4] + 0.453, sample[1], 0.632)
  for (let i = 0; i < 5; i++) {
    const u = -16.372 + i * 2.021,
      v = 1.084
    const size = [0.412, 0.572, 0.491, 0.674, 0.467][i]
    const y = 2.387 + (i % 3) * 0.157
    b.pole(u, (y + 3.418) / 2, v, 0.017, 3.418 - y, dark)
    if (i === 1 || i === 3) lantern(b, u, y, v, size)
    else festivalLamp(b, u, y, v, size)
  }
  for (const s of sides) {
    const x = -12.37 + s * 2.141
    b.pole(x, 2.873, -3.697, 0.018, 1.018, wood)
    festivalLamp(b, x, 2.273, -3.697, 0.804)
  }
  // Bamboo hoops, paper patterns and split ribs hang from a peg rail.
  const left = -17.036,
    right = -6.692
  for (const [wall, side] of [
    [left, 1],
    [right, -1],
  ]) {
    for (let i = 0; i < 4; i++) {
      const u = 1.859 - i * 2.196
      b.box(wall, 1.798, u, 0.133, 3.171, 0.154, wood)
      rail(b, [wall, 2.851, u], [wall + side * 0.458, 3.32, u], 0.074, wood)
    }
    b.box(wall + side * 0.087, 2.548, -1.46, 0.108, 0.11, 6.788, dark)
    for (let i = 0; i < 6; i++) {
      const u = 1.19 - i * 1.038,
        xx = wall + side * 0.21
      b.pole(xx, 2.557, u, 0.039, 0.283, wood, 0, half)
      b.pole(xx + side * 0.137, 2.557, u, 0.067, 0.035, yellow, 0, half)
      if (side < 0 || i % 3 === 0) {
        const y = 1.944 + (i % 2) * 0.099
        rail(b, [xx, 2.563, u], [xx, y + 0.374, u - 0.239], 0.014, wood)
        rail(b, [xx, 2.563, u], [xx, y + 0.374, u + 0.239], 0.014, wood)
        for (const s of sides) b.pole(xx, y + s * 0.374, u, 0.031, 0.628, inkRed, half)
        if (side < 0 && i % 2) b.panel(xx, y, u, 0.533, 0.734, embroidered(), -half)
        else {
          b.box(xx, y, u, 0.015, 0.752, 0.503, i % 2 ? '#ca743a' : '#e3c784')
          for (let k = 0; k < 3; k++)
            b.add(
              ring,
              xx + 0.024 * side,
              y + 0.14 - k * 0.14,
              u,
              0.123,
              0.128,
              0.116,
              inkRed,
              0,
              half,
              0,
            )
        }
      } else {
        for (let j = 0; j < 3; j++) {
          const r = 0.821 - 0.126 * j
          b.add(
            ring,
            xx + 0.037 * j,
            2.557 - 0.5 * r,
            u,
            r,
            0.964 * r,
            r,
            j % 2 ? wood : reed,
            0,
            half,
            0,
          )
        }
      }
    }
  }
  // Paste pot, bristle brush, weights and split-bamboo knives.
  b.pole(x - 0.577, h + 0.086, z + 1.592, 0.173, 0.167, '#a97d56')
  b.pole(x - 0.577, h + 0.166, z + 1.592, 0.182, 0.017, '#543622')
  b.pole(x - 0.577, h + 0.176, z + 1.592, 0.143, 0.012, '#f1dbb4')
  for (const j of [-1, 1]) {
    b.pole(x - 0.572 + j * 0.047, h + 0.265, z + 1.58, 0.022, 0.297, dark, 0, j * 0.208)
    b.box(x + 0.551, h + 0.034, z + 0.384 + j * 0.066, 0.064, 0.033, 0.152, dark)
    b.box(x + 0.551, h + 0.051, z + 0.603 + j * 0.066, 0.052, 0.015, 0.29, '#ae9c7b')
  }
  // A paper roll, split bamboo strips and a partly covered frame.
  for (let i = 0; i < 7; i++) {
    b.pole(x - 0.48 + i * 0.04, h + 0.025, z - 0.214, 0.023, 2.248, reed, half)
    b.pole(x + 0.19, h + 0.021 + i * 0.016, z - 1.482, 0.038, 0.788, i % 2 ? red : reed, 0, half)
  }
  for (let i = 0; i < 3; i++) {
    b.add(ring, x + 0.423, h + 0.045 + 0.082 * i, z - 0.977, 0.604, 0.604, 0.677, reed, half)
    b.box(
      x + 0.011,
      h + 0.016 + 0.007 * i,
      z + 1.254,
      1.018,
      0.009,
      0.791,
      [red, reed, paper][i],
      0,
      0.048 * i,
    )
  }
  b.pole(x + 0.346, h + 0.086, z + 1.242, 0.101, 0.882, '#daaa65', half)
  b.pole(x - 0.363, h + 0.066, z + 1.286, 0.018, 0.794, '#373b36', half)
  for (const s of sides) {
    b.box(-12.37, 1.758 + s * 0.541, -5.466, 3.411, 0.072, 0.111, dark)
  }
  b.panel(
    -12.37,
    1.758,
    -5.486,
    3.238,
    1.018,
    sign('竹 篾 成 灯', '#ae854e', '#422a1b', 3.194, 'bold', '扎架   ·   裱糊   ·   绘花'),
  )
}
function bareRoom(b: Batch) {
  const [x, z] = ladder
  table(b, seat)
  table(b, joinery)
  const [u, v, w, d] = atrium
  for (const s of sides) {
    b.box(u + s * (w / 2 - 0.089), 0.309, v, 0.179, 0.196, d, '#877661')
    b.box(u, 0.309, v + s * (d / 2 - 0.081), w, 0.195, 0.162, '#948575')
    b.box(x + s * 0.519, 1.679, z, 0.106, 3.053, 0.086, wood, 0, 0, -0.069)
    b.box(x + s * 0.518, 1.775, z - 0.277, 0.086, 3.111, 0.081, dark, 0.199, 0, -0.069)
  }
  b.box(u, 0.241, v, w - 0.337, 0.036, d - 0.325, '#4d5e56')
  for (let j = 0; j < 9; j++)
    b.pole(x + (j - 4) * 0.022, 0.478 + j * 0.303, z + 0.03, 0.076, 1.091, '#a58155', 0, half)
  for (let j = 0; j < 3; j++) {
    const [cx, cz] = joinery
    const y = joinery[4] + j * 0.104
    for (const k of sides) {
      b.box(cx, y + 0.041, cz + k * 0.366, 2.182, 0.082, 0.087, tone(j))
      b.box(cx + k * 1.046, y + 0.041, cz, 0.081, 0.082, 0.745, tone(j))
    }
    for (let i = -6; i <= 6; i++) b.box(cx + i * 0.156, y + 0.039, cz, 0.029, 0.034, 0.711, wood)
    b.box(cx, y + 0.053, cz, 2.019, 0.029, 0.029, dark)
  }
  for (const s of sides) {
    const u = 16.314 + s * 0.653
    b.box(u, 0.408, 2.575, 1.17, 0.341, 0.951, wood)
    b.box(u, 0.598, 2.575, 1.201, 0.084, 0.97, dark)
    for (let k = -1; k <= 1; k++) b.box(u, 0.703 + k * 0.116, 2.575, 1.128, 0.105, 0.876, '#967b60')
  }
  // Exposed wall posts and bracing in the empty house, including a
  // replacement hinged lattice awaiting installation above the stack.
  for (const s of sides) {
    const wall = 12.13 + s * 5.393
    for (const offset of [-4.821, -2.119, 0.453, 3.227]) {
      b.box(wall, 1.776, offset, 0.163, 3.181, 0.196, wood)
      rail(b, [wall, 2.683, offset], [wall - s * 0.539, 3.375, offset], 0.124, wood)
      b.box(wall - s * 0.289, 3.242, offset, 0.763, 0.176, 0.239, wood)
    }
    for (const y of [0.78, 2.632]) b.box(wall, y, -0.241, 0.085, 0.056, 10.376, '#926a4b')
    const u = wall - s * 0.126
    for (const side of sides) {
      b.box(u, 1.796, 1.785 + side * 0.851, 0.139, 1.614, 0.074, dark)
      b.box(u, 1.796 + side * 0.792, 1.785, 0.146, 0.076, 1.773, wood)
      b.box(u, 1.796 + side * 0.216, 1.785, 0.111, 0.046, 1.742, wood)
    }
    for (let i = 0; i < 11; i++) {
      b.box(u, 1.796, 1.785 + (i - 5) * 0.154, 0.048, 1.593, 0.033, wood)
    }
  }
  for (let j = 0; j < 7; j++) {
    const len = 0.823 + 0.101 * j,
      xx = 15.656 + j * 0.101
    b.box(xx, 0.922, 2.434, 0.065, 0.065, len, wood)
  }
  for (const k of [-1, 1]) {
    const u = 16.823 + k * 0.172
    b.box(u, 0.942, 2.493, 0.058, 0.06, 0.56, dark)
    b.box(u, 0.954, 2.292, 0.184, 0.094, 0.096, wood)
  }
  function tone(j: number) {
    return ['#684b33', '#8d633c', '#b7874c'][j]
  }
}
export function furnish(b: Batch) {
  bridalChair(b)
  lanternRoom(b)
  bareRoom(b)
  for (const s of sides) {
    for (let i = 0; i < 2; i++) {
      const x = s * (2.943 + i * 1.598)
      b.pole(x, 2.961, -3.27, 0.019, 0.871, dark)
      lantern(b, x, 2.562, -3.27, 0.394)
      b.box(x, 2.097, -5.933, 0.821, 1.993, 0.121, lacquer)
      b.panel(x, 2.159, -5.866, 0.711, 1.724, embroidered())
    }
  }
  b.box(0, 2.523, -5.915, 2.738, 0.718, 0.164, dark)
  b.panel(0, 2.523, -5.821, 2.612, 0.595, sign('花  轿  行', '#4b1e15', '#ffda94', 4.315))
}
