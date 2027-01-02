import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, night, rng, light, parkTile, sign, wall, winLight } from '../world/materials'
import { courses, lantern, rail, roof, skin, stone, surface, tau, timber } from './landmarkShapes'
import type { Landmark, LocalBox, P } from './landmarkShapes'

import { eastRooms, westRooms, roomBoxes } from './northRooms'
import { guanlan } from './gateDetails'

// Backlit paper and timber lattice. Recesses keep the shopfront dark between lighted windows.
function lattice() {
  const map = canvas(224, 384, (g) => {
    const glow = g.createRadialGradient(112, 160, 6, 112, 170, 205)
    glow.addColorStop(0, '#fad98a')
    glow.addColorStop(1, '#865441')
    g.fillStyle = glow
    g.fillRect(0, 0, 224, 384)
    const random = rng(79)
    for (let i = 0; i < 230; i++) {
      g.fillStyle = '#f8ead021'
      g.fillRect(i, 0, 1, random() * 384)
    }
    g.strokeStyle = '#593422'
    g.lineWidth = 9
    g.strokeRect(4, 4, 216, 376)
    g.lineWidth = 5
    for (let i = 0; i < 4; i++) {
      const x = 4 + 54 * i
      for (let j = 0; j < 7; j++) {
        const y = 4 + 54 * j
        if (j < 2 || j > 4) {
          g.strokeRect(x, y, 54, 54)
          g.beginPath()
          g.moveTo(x + 27, y)
          g.lineTo(x + 54, y + 27)
          g.lineTo(x + 27, y + 54)
          g.lineTo(x, y + 27)
          g.closePath()
          g.stroke()
        } else if (j === 2) g.strokeRect(x, y, 54, 162)
      }
    }
  })
  const material = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#b67f55',
    roughness: 0.75,
  })
  night.push(material)
  return material
}

function paperLantern() {
  const map = canvas(512, 256, (g) => {
    g.fillStyle = '#fac982'
    g.fillRect(0, 0, 512, 256)
    for (let j = 0; j < 8; j++) {
      const x = j * 64
      g.fillStyle = '#502311'
      g.fillRect(x, 0, 4, 256)
      g.fillStyle = '#952710'
      g.fillRect(x, 14, 64, 5)
      g.fillRect(x, 237, 64, 5)
      g.fillStyle = '#952710b0'
      g.fillRect(x, 5, 64, 5)
      g.fillRect(x, 246, 64, 5)
      if (j % 2) {
        g.font = 'bold 43px "KaiTi",serif'
        g.textAlign = 'center'
        Array.from('常山').forEach((letter, i) => g.fillText(letter, x + 34, 113 + i * 59, 48))
      } else {
        g.beginPath()
        g.moveTo(x + 34, 79)
        g.lineTo(x + 57, 128)
        g.lineTo(x + 34, 177)
        g.lineTo(x + 11, 128)
        g.closePath()
        g.strokeStyle = '#952710af'
        g.lineWidth = 5
        g.stroke()
      }
    }
    for (let i = 0; i < 32; i++) {
      g.fillStyle = '#7a32082b'
      g.fillRect(0, i * 8, 512, 1)
    }
  })
  const material = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#ffbc8b',
    roughness: 0.76,
  })
  night.push(material)
  return material
}

function teaStand(b: Batch, x: number, z: number) {
  const stem = '#54251c'
  b.ao(x, z, 2.28, 2.28, 0.147)
  b.pole(x, 1.38, z, 0.083, 2.51, stem)
  b.pole(x, 0.207, z, 0.62, 0.13, '#3d3230')
  b.pole(x, 0.78, z, 1.15, 0.114, '#945f32')
  b.pole(x, 0.683, z, 1.01, 0.093, stem)
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12,
      dx = Math.cos(a),
      dz = Math.sin(a)
    rail(b, [x, 2.64, z], [x + 1.19 * dx, 2.16, z + 1.19 * dz], 0.024, '#c38a5a')
    rail(b, [x, 2.08, z], [x + 0.655 * dx, 2.38, z + 0.655 * dz], 0.022, stem)
    if (j % 4 === 0) {
      const u = x + 0.372 * dx,
        v = z + 0.372 * dz
      b.pole(u, 0.849, v, 0.156, 0.022, '#e2dac1')
      b.pole(u, 0.896, v, 0.106, 0.095, '#afc3b4')
      b.pole(u, 0.945, v, 0.083, 0.005, '#664031')
    }
  }
  b.sphere(x - 0.15, 0.939, z + 0.06, 0.268, 0.224, 0.253, '#964126')
  b.pole(x - 0.15, 1.048, z + 0.06, 0.192, 0.038, '#6c2d1d')
  b.pole(x - 0.15, 1.083, z + 0.06, 0.061, 0.041, '#9a4828')
  rail(b, [x - 0.15, 0.94, z + 0.117], [x - 0.15, 1.06, z + 0.256], 0.053, '#883d22')
  b.pole(x, 2.713, z, 0.098, 0.119, '#a35933')
  skin(
    b,
    surface('old-umbrella', 12, 1, (u, t) => [
      (1 - t) * Math.cos(u * tau),
      t,
      (1 - t) * Math.sin(u * tau),
    ]),
    [x, 2.18, z],
    [1.18, 0.49, 1.18],
    '#c3331a',
  )
}

function lanterns(b: Batch) {
  const papers = [paperLantern()]
  // Instanced tint does not affect emission, so give apricot and rose
  // lanterns their own warm paper response after sunset.
  for (const color of ['#bb4824', '#bd7758']) {
    const warm = papers[0].clone()
    warm.emissive.set(color)
    night.push(warm)
    papers.push(warm)
  }
  const shade = new T.CylinderGeometry(0.5, 0.5, 1, 8, 1, true)
  const bulb = ['#ffedb8', '#ff8a55', '#ffbc78', '#ffccaa'].map((col) => new T.Color(col))
  const random = rng(723)
  // A bank of lanterns at the far end leaves the clinic's tiled caps clear.
  for (let j = 0; j < 5; j++) {
    const z = -8.208 - j * 0.772
    const point = (i: number): P => [i * 0.778, 5.262 + 0.014 * i * i + (j % 2) * 0.29, z]
    for (const s of [-1, 1]) {
      const y = 5.73 + (j % 2) * 0.29
      rail(b, point(5 * s), [s * 4.86, y, z], 0.024, '#41261c')
      rail(b, [s * 4.86, y, z], [s * 4.86, 3.971, z], 0.047, '#554e45')
      rail(b, [s * 4.86, y - 0.088, z], [s * 5.628, 4.239, z], 0.019, '#544d47')
    }
    for (let i = -5; i <= 5; i++) {
      if (i < 5) rail(b, point(i), point(i + 1), 0.021, '#44362b')
      const [x, y] = point(i)
      const h = 0.386 + random() * 0.154,
        drop = 0.21 + random() * 0.23
      b.box(x, y - drop / 2, z, 0.016, drop, 0.016, timber)
      b.add(
        shade,
        x,
        y - drop - h / 2,
        z,
        0.296,
        h,
        0.296,
        papers[Math.abs(i + j * 2) % 3],
        0,
        random() * tau,
        0,
        bulb[Math.floor(random() * 4)],
      )
      for (const p of [0, h]) b.pole(x, y - drop - p, z, 0.316, 0.038, '#742112')
      b.box(x, y - drop - h - 0.091, z, 0.034, 0.182, 0.034, '#b72f1c')
    }
  }
}

function stoneLane(b: Batch) {
  const rand = rng(601)
  const map = canvas(768, 768, (g) => {
    g.fillStyle = '#595654'
    g.fillRect(0, 0, 768, 768)
    for (let j = 0; j < 14; j++)
      for (let i = -1; i < 7; i++) {
        const x = ((i + (j % 2) * 0.5) * 768) / 7,
          y = (j * 768) / 14
        const v = Math.floor(157 + rand() * 26)
        g.fillStyle = 'rgb(' + (v + 5) + ',' + (v + 2) + ',' + (v - 6) + ')'
        g.fillRect(x, y, 108, 53)
        g.fillStyle = '#f2ead473'
        g.fillRect(x, y, 108, 1.4)
        g.fillRect(x, y, 1.4, 53)
        for (let k = 0; k < 13; k++) {
          g.fillStyle = rand() > 0.5 ? '#51423814' : '#e9e1ce27'
          g.fillRect(x + rand() * 82, y + rand() * 42, rand() * 24, rand() * 9)
        }
      }
    const data = g.getImageData(0, 0, 768, 768)
    for (let k = 0; k < data.data.length; k += 4) {
      const v = (rand() + rand() - 1) * 31
      for (let j = 0; j < 3; j++) data.data[k + j] += v
    }
    g.putImageData(data, 0, 0)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  const stone = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.018, roughness: 0.82 })
  b.ground(0, 0.139, 0, 25.6, 24.9, stone, 5.6)
  const pool = canvas(96, 96, (g) => {
    const shade = g.createRadialGradient(48, 48, 0, 48, 48, 48)
    shade.addColorStop(0, '#fff')
    shade.addColorStop(0.56, '#777')
    shade.addColorStop(1, '#000')
    g.fillStyle = shade
    g.fillRect(0, 0, 96, 96)
  })
  const spot = new T.MeshStandardMaterial({
    color: '#000',
    emissiveMap: pool,
    emissive: '#bb631c',
    transparent: true,
    depthWrite: false,
    opacity: 0.23,
    blending: T.AdditiveBlending,
  })
  night.push(spot)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) b.ground(s * 2.24, 0.149, 6.65 + (i - 2) * 1.1, 2.8, 1.57, spot)
    for (let i = 0; i < 4; i++) b.ground(s * 3.9, 0.149, -0.14 - i * 3.31, 4.13, 4.72, spot)
    b.ground(s * 1.99, 0.142, 0, 0.092, 24.7, '#655e54')
    b.ground(s * 3.69, 0.142, -4.71, 0.115, 14.9, '#5e5a53')
    b.ao(s * 4.24, -5, 3.56, 20, 0.144)
  }
  b.ao(0, 6.72, 23.8, 11.68, 0.145)
  b.ao(0, 6.65, 6.48, 10.38, 0.146)
}

function planter(b: Batch, x: number, z: number) {
  const rand = rng(5272 + Math.floor(z * x * 100))
  b.ao(x, z, 1.24, 1.09, 0.146)
  b.pole(x, 0.38, z, 0.471, 0.426, '#534a3f')
  b.pole(x, 0.553, z, 0.52, 0.072, '#8c7b5c')
  b.pole(x, 0.603, z, 0.427, 0.021, '#392d21')
  for (let i = 0; i < 15; i++) {
    const a = tau * rand(),
      reach = rand() * 0.348,
      h = 0.82 + rand() * 0.76
    const u = x + reach * Math.cos(a),
      v = z + reach * Math.sin(a)
    rail(b, [x, 0.6, z], [u, h, v], 0.012, '#536128')
    const leaf = surface('beimen-shrub-leaf', 2, 3, (r, t) => [
      (r - 0.5) * Math.sin(t * Math.PI),
      t * 0.7 + Math.sin(t * Math.PI) * 0.31,
      t * t - 0.18 * Math.sin(r * Math.PI) * Math.sin(t * Math.PI),
    ])
    skin(
      b,
      leaf,
      [u, h, v],
      [0.184, 0.172 + rand() * 0.214, 0.221],
      rand() < 0.56 ? '#648039' : '#759238',
      Math.PI / 2 - a,
    )
    skin(b, leaf, [u, h, v], [0.124, 0.091 + rand() * 0.217, 0.175], '#50712f', -a - 0.45)
  }
}

function lanes(b: Batch) {
  const panes = lattice()
  westRooms(b)
  eastRooms(b)
  for (const s of [1]) {
    const x = 8.45 * s,
      face = s * 4.79,
      h = s === 1 ? 6.89 : 7.62
    b.box(
      x,
      (h + 3.19) / 2 + 0.12,
      -4.86,
      7.25,
      h - 3.19,
      13.76,
      wall,
      0,
      0,
      0,
      s > 0 ? '#d9cfc0' : '#f6eee1',
    )
    b.box(x, 3.52, -4.86, 7.58, 0.44, 13.92, '#644231')
    for (let i = 0; i < 2; i++) {
      const z = -8.32 + i * 6.92
      b.box(x, h + 0.143, z, 7.92, 0.103, 6.18, '#2e3338')
      for (const signum of [-1, 1]) {
        b.box(x + 1.968 * signum, h + 0.88, z, 4.413, 0.24, 6.85, '#3b3a36', 0, 0, -signum * 0.408)
      }
      b.box(x, h + 1.839, z, 0.29, 0.304, 6.95, '#565649')
      b.box(face - 0.45 * s, 3.79, z, 1.56, 0.19, 6.76, '#3b3b36', 0, 0, s * 0.278)
      b.box(face - 1.15 * s, 3.43, z, 0.09, 0.039, 6.7, light)
      b.box(face - 0.195 * s, 0.213, z, 0.784, 0.151, 6.38, '#78736c')
      b.box(face - 0.08 * s, h - 2.33, z, 0.398, 0.17, 6.52, '#5d3225')
      b.box(face - 0.283 * s, h - 1.56, z, 0.13, 0.108, 6.52, '#7f472b')
      b.box(face - 0.127 * s, h - 0.394, z, 0.316, 0.238, 6.44, '#593023')
      for (let n = -11; n <= 11; n++) {
        const v = z + n * 0.284
        b.box(face - 0.41 * s, 3.881, v, 1.623, 0.084, 0.081, '#555454', 0, 0, s * 0.278)
        b.box(face - 0.298 * s, h - 1.91, v, 0.064, 0.706, 0.064, '#733720')
        b.box(face - 0.31 * s, h - 0.176, v, 0.619, 0.093, 0.118, '#713b25', 0, 0, s * 0.274)
      }
      for (let n = -2; n <= 2; n++)
        b.box(face - 0.11 * s, h - 1.282, z + n * 1.514, 0.223, 2.659, 0.156, '#713b25')
      b.box(face - 0.69 * s, 3.026, z, 0.101, 0.814, 2.898, '#a26637')
      b.box(face - 0.081 * s, h - 1.311, z, 0.155, 1.867, 6.011, '#411e17')
      for (let j = -2; j <= 2; j++) {
        const p = z + j * 1.154
        if (!j) {
          b.panel(face - 0.171 * s, h - 1.301, p, 0.961, 1.551, panes, (-s * Math.PI) / 2, 0, '#8a7563')
          continue
        }
        b.box(face - 0.09 * s, 1.75, p, 0.19, 3.19, 1.095, '#5a3928')
        b.panel(
          face - 0.191 * s,
          1.95,
          p,
          0.966,
          1.763,
          panes,
          (-s * Math.PI) / 2,
          0,
          j === 0 ? '#705552' : 'white',
        )
        b.panel(
          face - 0.171 * s,
          h - 1.301,
          p,
          0.961,
          1.551,
          panes,
          (-s * Math.PI) / 2,
          0,
          j % 3 === 0 ? '#8a7563' : '#d1c5ab',
        )
        for (const level of [0.39, 0.955, 1.05, 2.875])
          b.box(face - 0.203 * s, level, p, 0.066, 0.052, 1.011, '#7a452d')
        for (const q of [-1, 1]) {
          b.box(face - 0.213 * s, 0.667, p + q * 0.346, 0.052, 0.575, 0.058, '#8a5030')
          b.box(face - 0.212 * s, 1.611, p + q * 0.506, 0.078, 2.784, 0.068, '#8b5134')
          if (j === 0) b.sphere(face - 0.249 * s, 1.093, p + q * 0.113, 0.078, 0.129, 0.081, '#c99656')
        }
        b.box(face - 0.212 * s, 1.61, p, 0.08, 2.786, 0.049, '#713824')
      }
      for (const end of [-1, 1]) {
        b.pole(face - 0.67 * s, 1.89, z + end * 2.99, 0.19, 3.5, '#80452a')
        b.pole(face - 0.67 * s, 0.394, z + end * 2.99, 0.31, 0.52, stone)
        lantern(b, face - 0.89 * s, 2.959, z + end * 2.14, 0.392)
      }
      const plaque = sign(['非遗活态馆', '南孔书屋'][i], '#482821', '#ffe3a1', 3.8)
      b.panel(face - 0.747 * s, 3.026, z, 2.79, 0.732, plaque, -Math.PI * 0.5 * s)
    }
    for (const z of [-11.86, -4.85, 2.02]) {
      for (let i = 0; i <= 2; i++) {
        const w = 7.61 - i * 2.8
        b.box(x, h + 0.47 + 0.64 * i, z, w, 0.85, 0.26, '#d5cabc')
        b.box(x, h + 0.88 + 0.64 * i, z, w + 0.21, 0.152, 0.427, '#414038')
      }
    }
    teaStand(b, 3.17, -3.32)
    for (const z of [-10.59, -4.935, 0.98]) planter(b, s * 4.23, z)
  }
  lanterns(b)
}

export const beimen: Landmark = {
  w: 26,
  d: 25,
  h: 16.92,
  boxes: [
    [-5.565, 6.65, 6.22, 6.17, 7.92],
    [5.565, 6.65, 6.22, 6.17, 7.92],
    [-10.505, 6.65, 3.7, 3.36, 6.66],
    [10.505, 6.65, 3.7, 3.36, 6.66],
    ...roomBoxes,
  ],
  build(b) {
    stoneLane(b)
    lanes(b)
    guanlan(b)
  },
}

const posts: LocalBox[] = []
for (const x of [-2.52, 2.52]) for (const z of [-2.52, 2.52]) posts.push([x, z, 0.454, 0.454, 4.1])
for (const side of [-1, 1]) posts.push([side * 2.52, 0, 0.485, 4.88, 1.1])
export const pavilion: Landmark = {
  w: 9,
  d: 9,
  h: 8,
  boxes: posts,
  build(b) {
    b.box(0, 0.133, 0, 6.29, 0.062, 6.29, '#b8b4a3')
    b.ground(0, 0.168, 0, 5.82, 5.82, parkTile)
    b.ao(0, 0, 8.91, 8.91, 0.17)
    for (const s of [-1, 1]) {
      for (const j of [-1, 1]) {
        const x = s * 2.52,
          z = j * 2.52
        b.pole(x, 2.063, z, 0.291, 3.8, '#813f29')
        b.pole(x, 0.385, z, 0.475, 0.452, stone)
        b.pole(x, 0.587, z, 0.372, 0.198, '#8c8b80')
        for (let i = 0; i < 3; i++)
          b.box(x, 3.304 + i * 0.163, z, 0.53 + i * 0.23, 0.17, 0.51 + i * 0.23, '#633c29')
        rail(b, [x, 2.85, z], [x - 0.87 * s, 3.45, z], 0.116, timber, 0.139)
        rail(b, [x, 2.85, z], [x, 3.45, z - 0.87 * j], 0.116, timber, 0.139)
        lantern(b, x, 3.22, z + 0.721 * j, 0.334)
      }
      const x = s * 2.52
      b.box(x, 0.595, 0, 0.484, 0.139, 4.947, '#994d28')
      b.box(x, 0.987, 0, 0.123, 0.104, 4.951, timber)
      for (let i = -5; i <= 5; i++) b.box(x, 0.772, 0.444 * i, 0.087, 0.55, 0.091, timber)
      b.box(x, 3.464, 0, 0.225, 0.271, 5.731, timber)
      b.box(0, 3.464, x, 5.731, 0.271, 0.225, timber)
    }
    roof(b, 0, 3.92, 0, 8.4, 8.4, 2.37, 'peak')
    b.box(0, 5.52, 0, 3.016, 1.184, 3.016, '#6c3827')
    for (let i = -3; i <= 3; i++)
      for (const s of [-1, 1]) {
        b.box(i * 0.371, 5.454, 1.534 * s, 0.228, 0.49, 0.076, winLight)
        b.box(1.534 * s, 5.454, i * 0.371, 0.076, 0.49, 0.228, winLight)
      }
    roof(b, 0, 6.126, 0, 5.774, 5.774, 1.44, 'peak')
    b.pole(0, 7.656, 0, 0.18, 0.426, '#3a3e3b')
    b.sphere(0, 7.79, 0, 0.259, 0.372, 0.259, '#978264')
  },
}
