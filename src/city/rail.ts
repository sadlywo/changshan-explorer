import * as T from 'three'
import { Batch, block } from '../world/batch'
import { canvas, grass, leaves, light, rng, sign, tile } from '../world/materials'
import { local } from './network'
import { rail, skin, surface, tau } from './landmarkShapes'
import type { P } from './landmarkShapes'

// The two side platforms and four tracks follow the station layout. The ends
// are compressed to fit this scene. Colours refer to the 2017 platform photograph.
const track = [-29.2, -33.7, -38.2, -42.7]
const frame = '#4a5352',
  porcelain = '#ebe9df',
  cobalt = '#234992'

// A tiled, original sleeper texture keeps ground geometry independent of the tie count.
let gravel: T.Material | undefined
function ballast() {
  if (gravel) return gravel
  const map = canvas(512, 256, (g) => {
    const r = rng(3124)
    g.fillStyle = '#756d65'
    g.fillRect(0, 0, 512, 256)
    for (let j = 0; j < 18000; j++) {
      g.fillStyle = ['#797267', '#645e50', '#92877a', '#a49b8f', '#5c5958'][Math.floor(r() * 5)]
      g.fillRect(512 * r(), 256 * r(), 2 + r() * 6, 3 + r() * 4)
    }
    for (let i = 0; i < 12; i++) {
      const x = (512 * (i + 0.5)) / 12
      g.fillStyle = '#463d37'
      g.fillRect(x - 9, 41, 18, 176)
      g.fillStyle = '#ada291'
      g.fillRect(x - 8, 42, 14, 171)
      for (const y of [79, 177]) {
        g.fillStyle = '#544d44'
        g.fillRect(x - 6, y - 10, 12, 20)
      }
    }
  })
  return (gravel = new T.MeshStandardMaterial({ map, roughness: 1 }))
}

function line(b: Batch) {
  b.box(0, 0.071, -35.95, 390, 0.142, 22, '#6e665c')
  for (const z of track) {
    for (let i = -24; i <= 24; i++) b.ground(i * 7.92, 0.151, z, 7.92, 3.94, ballast())
    for (const s of [-1, 1]) {
      b.box(0, 0.226, z + s * 0.75, 388, 0.151, 0.125, '#745745')
      b.box(0, 0.313, z + s * 0.75, 388, 0.034, 0.081, '#b4b3a7')
    }
    b.box(0, 6.01, z, 388, 0.026, 0.026, frame)
  }
  for (let j = -4; j <= 4; j++) {
    const x = j * 44
    for (const s of [-1, 1]) {
      const z = -35.95 + s * 10.65
      b.box(x, 4.783, z, 0.216, 9.492, 0.225, '#67706b')
      rail(b, [x, 7.617, z], [x, 9.304, z - s * 1.9], 0.105, frame)
    }
    b.box(x, 9.321, -35.95, 0.22, 0.22, 21.6, frame)
    for (const z of track) {
      b.box(x, 7.693, z, 0.045, 3.38, 0.045, frame)
      b.pole(x, 8.84, z, 0.15, 0.52, '#776050')
      rail(b, [x, 6.392, z], [x, 7.485, z + 1.39], 0.063, frame)
      b.box(x, 7.46, z + 0.68, 0.08, 0.08, 1.66, frame)
      if (j < 4)
        for (const d of [0, 1]) {
          rail(
            b,
            [x + d * 22, d === 0 ? 7.46 : 6.618, z],
            [x + (d + 1) * 22, d === 0 ? 6.618 : 7.46, z],
            0.025,
            frame,
          )
        }
    }
  }
}

function platform(b: Batch, z: number, s: number) {
  const y = 1.598
  b.box(0, 0.78, z, 268, 1.56, 8.28, '#999289')
  b.box(0, 1.51, z, 268.4, 0.14, 8.43, '#d7d2c8')
  for (let j = -16; j <= 16; j++) b.ground(j * 8.12, y, z, 8.12, 8.394, tile)
  b.ground(0, y + 0.015, z + s * 3.59, 267.9, 0.28, '#ed991e')
  b.ground(0, y + 0.015, z + s * 3.09, 267.9, 0.224, '#d7bf83')
  // Butterfly canopy, central white columns, exposed beams and strip lights.
  for (const d of [-1, 1]) {
    b.box(0, 6.88, z + d * 2.014, 169, 0.205, 4.048, '#dad8d0', -d * 0.094)
    b.box(0, 7.04, z + d * 4.04, 169, 0.271, 0.106, porcelain)
    b.box(0, 6.53, z + d * 1.85, 168, 0.302, 0.179, '#cbc9c1')
  }
  b.box(0, 6.435, z, 168, 0.472, 0.542, porcelain)
  for (let i = -8; i <= 8; i++) {
    const x = i * 10
    b.pole(x, 4.07, z, 0.539, 4.965, porcelain)
    b.pole(x, 1.693, z, 0.561, 0.196, frame)
    for (const d of [-1, 1]) {
      rail(b, [x, 5.38, z], [x, 6.523, z + d * 1.21], 0.242, porcelain, 0.244)
      for (const u of [-3.33, 0, 3.33]) {
        b.box(x + u, 6.664, z + d * 2, 0.17, 0.216, 8 / 2, porcelain, -d * 0.094)
      }
      b.box(x, 6.306, z + d * 1.847, 2.337, 0.107, 0.197, light)
    }
    if (i % 3 === 1 || i % 3 === -1) {
      const u = x + 3.616
      for (const d of [-1, 1]) b.pole(u + d * 1.49, 5.909, z, 0.051, 1.085, frame)
      b.box(u, 4.901, z, 4.153, 1.249, 0.206, '#203e71')
      const label = sign('常 山', '#22467e', '#f9f9f4', 3.46, 'bold', 'CHANGSHAN')
      for (const d of [-1, 1])
        b.panel(u, 4.901, z + d * 0.113, 4.094, 1.211, label, d < 0 ? Math.PI : 0)
      for (let j = -2; j <= 2; j++) {
        b.box(u + j * 0.571, 2.066, z, 0.539, 0.084, 0.593, '#617386')
        b.box(u + j * 0.571, 2.364, z - s * 0.282, 0.532, 0.538, 0.098, '#748da3', -0.136 * s)
      }
      for (const d of [-1, 1]) b.box(u + d * 1.12, 1.849, z, 0.129, 0.441, 0.387, frame)
    }
  }
  // Low louvred entrance and the glazed enclosure of the underpass.
  const back = z - s * 2.08
  b.box(-8, 3.21, back, 10.61, 3.22, 2.984, '#415456')
  b.box(-8, 4.996, back, 11.21, 0.584, 3.36, '#d3d2ca')
  for (let i = 0; i < 11; i++)
    b.box(-13.18 + 1.036 * i, 3.162, back + s * 1.523, 0.061, 3.125, 0.113, '#9ba69e')
  for (let j = 0; j < 3; j++)
    b.box(-8, 4.856 + 0.143 * j, back + s * 1.694, 10.519, 0.085, 0.055, frame)
}

// A generic eight-car electric train. The loft tapers at each cab and the
// windscreen is sampled from the same profile, avoiding a flat billboard.
function train(b: Batch, z: number) {
  const blueBlack = '#25353f'
  const section = (u: number, t: number): P => {
    const a = u * tau,
      c = Math.cos(a),
      s = Math.sin(a)
    const p = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), 0.485 + 0.42 * t)
    const q = t * t * (3 - 2 * t)
    const width = Math.sqrt(Math.max(0, 1 - t ** 3.5))
    const height = (1 - 0.581 * q) * width
    return [t * 7.625, 2.474 - 0.874 * q + 1.761 * height * p(c), 1.641 * width * p(s)]
  }
  const car = surface('station-car', 32, 1, (u, t) => [t - 0.5, ...section(u, 0).slice(1)] as P)
  const nose = surface('station-nose', 32, 14, section)
  const glass = surface('station-windscreen', 22, 9, (u, v) => {
    const w = u - 0.5,
      t = 0.153 + 0.341 * v - Math.pow(w, 2) * 0.361 * v
    const p = section(w * (0.404 - 0.119 * v), t)
    return [p[0] + 0.04, p[1] + 0.044, p[2] * 1.024]
  })
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 23.8
    skin(b, car, [x, 0, z], [23.315, 1, 1], porcelain)
    b.box(x, 1.179, z, 22.728, 0.673, 3.095, '#686f72')
    b.box(x, 4.216, z, 19.172, 0.16, 2.07, '#b1b5b5')
    for (const s of [-1, 1]) {
      const end = x + s * 10.283
      b.box(x, 1.911, z + s * 1.623, 23.229, 0.24, 0.074, cobalt)
      b.box(x, 2.098, z + s * 1.631, 23.229, 0.044, 0.07, cobalt)
      b.box(x, 2.753, z + s * 1.642, 18.596, 0.943, 0.052, blueBlack)
      for (let j = -5; j <= 5; j++) {
        b.box(
          x + j * 1.65,
          2.797,
          z + s * 1.674,
          1.376,
          0.763,
          0.036,
          (i + j) % 4 ? '#465d67' : '#617780',
        )
        b.box(x + j * 1.65, 3.133, z + s * 1.704, 1.379, 0.08, 0.018, '#818e8d')
      }
      b.box(x + s * 6.7, 4.349, z, 3.245, 0.258, 1.828, '#a6acae')
      for (const dir of [-1, 1]) {
        b.box(end, 2.594, z + dir * 1.597, 1.282, 2.131, 0.162, '#6e7775')
        b.box(end, 2.604, z + dir * 1.664, 1.172, 2.048, 0.052, '#d5dad9')
        b.box(end, 2.792, z + dir * 1.702, 0.531, 0.781, 0.042, blueBlack)
        b.box(end, 1.94, z + dir * 1.703, 1.173, 0.247, 0.046, cobalt)
        b.pole(x + s * 8.519 + dir * 1.134, 0.745, z, 0.825, 1.927, '#373a3c', Math.PI / 2)
      }
      b.box(x + s * 8.519, 0.837, z, 3.406, 0.382, 2.311, '#474b4b')
    }
    if (i < 7) b.box(x + 11.9, 2.369, z, 0.711, 3.043, 2.947, '#42484b')
    if (i === 1 || i === 6) {
      rail(b, [x - 1.181, 4.303, z], [x + 1.3, 5.125, z], 0.109, frame)
      rail(b, [x + 1.3, 5.125, z], [x - 0.722, 5.961, z], 0.095, frame)
      b.box(x - 0.722, 5.974, z, 0.18, 0.064, 2.168, frame)
    }
  }
  for (const d of [-1, 1]) {
    const x = d * 94.956,
      a = d < 0 ? Math.PI : 0
    skin(b, nose, [x, 0, z], [1, 1, 1], porcelain, a)
    skin(b, glass, [x, 0, z], [1, 1, 1], blueBlack, a)
    for (const s of [-1, 1]) {
      const stripe = (t: number): P => {
        const p = section(0.265 + 0.009 * t, t)
        return [x + d * p[0], p[1], z + s * (p[2] + 0.017)]
      }
      for (let j = 0; j < 10; j++)
        rail(b, stripe(j * 0.074), stripe((j + 1) * 0.074), 0.052, cobalt, 0.242)
      const p = section(0.146, 0.783)
      b.sphere(x + d * p[0], p[1], z + s * p[2], 1.093, 0.269, 0.189, blueBlack)
      b.sphere(x + d * (p[0] + 0.194), p[1] + 0.047, z + s * (p[2] + 0.022), 0.625, 0.157, 0.133, light)
    }
  }
}

function garden(b: Batch, s: number) {
  const dark = '#44494a'
  b.ground(s * 96, 0.139, -15.512, 102, 7.241, grass, 7.5)
  // The low walls and metal pickets preserve a public view of the train.
  for (let j = 0; j < 4; j++) {
    const x = s * (48.875 + j * 7.75)
    b.box(x, 1.239, -18.44, 7.759, 2.376, 0.265, '#f2eee0')
    b.box(x, 2.49, -18.44, 7.807, 0.147, 0.492, dark)
    b.box(x, 1.48, -18.29, 1.054, 1.128, 0.086, dark)
    for (let k = -2; k <= 2; k++) b.box(x + 0.192 * k, 1.48, -18.221, 0.053, 1.078, 0.057, '#afaa9a')
  }
  for (const y of [0.38, 1.51]) b.box(s * 135, y, -19.02, 118, 0.062, 0.074, frame)
  for (let j = 0; j <= 236; j++) {
    const w = j % 6 === 0 ? 0.091 : 0.044
    b.box(s * (76 + j * 0.5), 0.834, -19.02, w, 1.556, w, frame)
  }
  const r = rng(727 + s)
  for (let i = 0; i < 29; i++) {
    const x = s * (47.487 + i * 3.448),
      h = 0.79 + 0.397 * r()
    const z = -16.47 + (r() - 0.5) * 0.627
    const reddish = i % 5 === 0
    b.sphere(x, 0.185 + h * 0.451, z, 4.027 + r() * 0.36, h, 2.09, reddish ? '#774634' : '#4d6035')
    for (let j = 0; j < 6; j++) {
      const u = (j - 2.5) * 0.613,
        normal = Math.sqrt(1 - (u * u) / 4.2)
      const color = reddish ? '#ae5f48' : j % 2 ? '#779340' : '#6b873b'
      b.panel(
        x + u,
        0.24 + h * (0.421 + 0.5 * normal),
        z + 0.227,
        0.996,
        0.809,
        leaves,
        r() - 0.5,
        -1.14 + r() * 0.53,
        color,
      )
      b.panel(
        x + u,
        0.24 + h * 0.5,
        z + normal * 1.07,
        1.067,
        h * 0.983,
        leaves,
        u * 0.374,
        -0.211 - r() * 0.35,
        color,
      )
    }
  }
  const x = s * 57,
    z = -13.57
  for (let j = 0; j < 4; j++)
    b.box(
      x + Math.sin(4 * j) * 0.198,
      0.277 + j * 0.241,
      z,
      3.489 - 0.331 * j,
      0.304,
      1.539,
      '#887e70',
      0.031,
      j * 0.107,
    )
  // Slow City snail on a layered stone, with an original spiral relief.
  b.sphere(x, 1.305, z, 2.588, 0.512, 0.729, '#b9894f')
  b.sphere(x - 0.128 * s, 1.974, z, 1.649, 1.697, 1.055, '#ce9451')
  b.sphere(x + s, 1.625, z, 0.541, 0.987, 0.625, '#b9894f')
  for (const d of [-1, 1]) {
    rail(b, [x + s, 1.963, z + d * 0.128], [x + s * 1.175, 2.312, z + d * 0.239], 0.078, dark)
    b.sphere(x + s * 1.175, 2.312, z + d * 0.239, 0.172, 0.185, 0.174, dark)
  }
  const spiral = (u: number): P => {
    const r = 0.734 * u,
      a = u * tau * 1.748
    return [
      x - 0.128 * s + s * Math.sin(a) * r,
      1.974 + Math.cos(a) * r,
      z + 0.531 * Math.sqrt(1 - (r * r) / 0.69),
    ]
  }
  for (let k = 0; k < 34; k++) rail(b, spiral(k / 34), spiral((k + 1) / 34), 0.085, '#885731')
}

export function stationScene(town: T.Group, x: number, z: number, a: number): void {
  const group = new T.Group(),
    b = new Batch(group)
  group.name = '常山站 · 站台与股道'
  b.place(x, 0, z, a)
  line(b)
  platform(b, -23.22, -1)
  platform(b, -48.68, 1)
  train(b, track[0])
  for (const s of [-1, 1]) garden(b, s)
  b.finish()
  town.add(group)
  const reserve = (u: number, v: number, w: number, d: number, h: number) => {
    const p = local(x, z, a, u, v)
    block(p.x, p.z, w, d, h, a)
  }
  for (let i = -4; i <= 4; i++) reserve(i * 43.1, -35.95, 43.11, 33.96, 4.49)
  for (const s of [-1, 1]) {
    reserve(s * 60.5, -18.558, 31, 0.623, 2.59)
    reserve(s * 96, -16.47, 100, 2.168, 1)
    reserve(s * 57, -13.57, 3.586, 1.827, 2.83)
  }
}
