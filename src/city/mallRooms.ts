import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, light, rng, sign, tile } from '../world/materials'
import { rail, type LocalBox } from './landmarkShapes'
import { glazing } from './mallMaterials'
import {
  stairX,
  stairZ,
  stairHalf,
  rise,
  tread,
  stepsPerFlight,
  landing,
  lobbyY,
  galleryY,
  galleryX,
  galleryZ,
  upperX,
  foodZ,
  foodHalf,
} from './mallFloor'

const cream = '#f1e7ce',
  ink = '#202f30',
  gold = '#c79b59',
  oak = '#9f7145',
  walnut = '#664535',
  green = '#285b4b',
  darkRed = '#853e30',
  granite = '#79756a',
  half = Math.PI / 2,
  gap = 1.96

const shopWidth = 11.08,
  shops = [galleryX + shopWidth / 2, galleryX + 1.5 * shopWidth, galleryX + 2.5 * shopWidth],
  storefront = -4.24,
  entry = 1.83

export const roomBoxes: LocalBox[] = [
  [0, -14.34, 46.76, 0.49, 15],
  [-23.102, -3.43, 0.446, 22.23, 15],
  [23.102, -3.43, 0.446, 22.23, 15],
  [(stairX + gap + 23.36) / 2, 7.435, 23.36 - stairX - gap, 0.398, 15],
  [(stairX - gap - 23.36) / 2, 7.435, stairX - gap + 23.36, 0.398, 15],
  [-11.93, 7.51, 0.883, 0.846, 4.31],
  [-20.63, 7.51, 0.883, 0.846, 4.31],
  [galleryX, (galleryZ + 7.48) / 2, 0.305, 7.48 - galleryZ, 5.73],
  [-22.337, -0.67, 1.182, 14.764, 2.52],
  [-20.369, -0.905, 4.93, 0.188, 4.49],
  [-20.419, 3.95, 1.08, 2.386, 1.12],
  [-20.419, -4.57, 1.08, 2.386, 1.12],
  [-11.86, 4.625, 0.773, 3.686, 1.26],
  [-11.057, 4.626, 0.428, 0.553, 1.96],
  [-11.285, -3.56, 1.7, 3.26, 1.26],
]

for (const s of [-1, 1]) {
  const edge = stairX + s * stairHalf
  const stop = s < 0 ? -23 : galleryX
  roomBoxes.push(
    [edge, (stairZ + galleryZ) / 2, 0.183, stairZ - galleryZ, 5.68],
    [(edge + stop) / 2, galleryZ, Math.abs(stop - edge), 0.155, 5.68],
  )
}

for (const x of shops) {
  const wings = x === shops[2] ? [-1] : [-1, 1]
  for (const d of wings)
    roomBoxes.push([
      x + (d * (shopWidth / 2 + entry)) / 2,
      storefront,
      shopWidth / 2 - entry,
      0.248,
      8.98,
    ])
  roomBoxes.push([x - shopWidth / 2, (storefront + 7.49) / 2, 0.224, 7.49 - storefront, 8.98])
  const end = x === shops[2] ? upperX : x + shopWidth / 2
  roomBoxes.push([(end + x - shopWidth / 2) / 2, 6.674, end - x + shopWidth / 2, 1.135, 7.14])
  for (const s of wings) {
    roomBoxes.push([x + s * 2.94, 0.73, 2.14, 1.423, 5.83])
    roomBoxes.push([x + s * 3.72, 4.58, 2.54, 1.364, 5.79])
    roomBoxes.push([x + s * 3.49, -3.51, 2.84, 0.984, 5.73])
  }
}
for (const x of [0.72, 11.8]) roomBoxes.push([x, -8.26, 4.27, 1.16, 6.03])

export function mallEntrance(b: Batch) {
  // Ground-floor doors are open. The hotel entrance keeps its own glazing.
  for (const d of [-1, 1]) {
    const x = (d * (3.9 + gap)) / 2
    b.panel(x, 1.858, 0.028, 3.9 - gap, 3.417, glazing)
    for (const i of [0, 1, 2])
      b.box(d * (gap + (i * (3.9 - gap)) / 2), 1.862, 0.06, 0.073, 3.399, 0.123, gold)
    for (const y of [0.238, 1.19, 3.48]) b.box(x, y, 0.073, 3.9 - gap, 0.087, 0.148, gold)
    b.box(d * 2.114, 1.327, 0.176, 0.059, 1.34, 0.062, cream)
    b.box(d * 5.746, 2.309, -0.092, 2.153, 4.36, 0.276, walnut)
    for (let j = -4; j <= 4; j++) b.box(d * 5.746 + 0.224 * j, 2.309, 0.068, 0.065, 4.36, 0.109, oak)
  }
  b.box(0, 3.321, 0, 3.94, 0.448, 0.147, ink)
  b.box(0, 3.094, 0, 3.926, 0.051, 0.185, gold)
  b.box(0, 4.591, -0.11, 13.745, 0.559, 0.21, walnut)
  b.box(0, 8.898, -0.11, 13.745, 0.409, 0.21, walnut)
  b.panel(0, 6.81, 0, 13.75, 3.94, glazing, Math.PI)
  b.panel(0, 6.81, 0.016, 13.75, 3.94, glazing)
  b.box(0, 6.164, 0.025, 13.75, 0.106, 0.18, ink)
  b.panel(0, 3.312, -0.081, 1.389, 0.389, sign('出 口', green, cream, 3.6, 'bold', 'EXIT'), Math.PI)
}

function stairs(b: Batch) {
  const h = rise / (stepsPerFlight * 2),
    w = stairHalf * 2,
    run = tread * stepsPerFlight,
    mid = stairZ - run - landing / 2
  b.box(stairX, lobbyY + rise / 4, mid, w, rise / 2, landing, granite)
  b.box(stairX, lobbyY + rise / 2 - 0.038, mid, w, 0.076, landing, cream)
  for (let flight = 0; flight < 2; flight++) {
    const z0 = stairZ - flight * (run + landing),
      base = lobbyY + (flight * rise) / 2
    for (let i = 0; i < stepsPerFlight; i++) {
      const z = z0 - (i + 0.5) * tread,
        y = base + (i + 1) * h
      b.box(stairX, (y + lobbyY) / 2, z, w, y - lobbyY, tread, granite)
      b.box(stairX, y - 0.021, z, w, 0.042, tread + 0.006, cream)
      b.box(stairX, y - 0.025, z + tread / 2, w, 0.048, 0.032, oak)
      b.box(stairX, y + 0.002, z + 0.104, w, 0.006, 0.03, ink)
    }
    for (const s of [-1, 1]) {
      const x = stairX + s * stairHalf
      for (const dy of [0.159, 1.098]) {
        rail(
          b,
          [x, base + dy, z0],
          [x, base + dy + rise / 2, z0 - run],
          0.114,
          dy > 1 ? walnut : gold,
          0.087,
        )
        if (!flight) b.box(x, base + rise / 2 + dy, mid, 0.114, 0.087, landing, dy > 1 ? walnut : gold)
      }
      for (let i = 0; i <= stepsPerFlight; i++)
        b.box(x, base + i * h + 0.578, z0 - i * tread, 0.046, 1.041, 0.047, i % 3 === 0 ? gold : walnut)
    }
  }
  for (const s of [-1, 1]) {
    const edge = stairX + s * stairHalf,
      end = s < 0 ? -22.929 : galleryX,
      span = Math.abs(end - edge)
    for (const dy of [0.114, 1.097])
      b.box((end + edge) / 2, galleryY + dy, galleryZ, span, 0.074, 0.12, dy > 1 ? walnut : gold)
    for (let i = 0; i <= 12; i++)
      b.box(edge + ((end - edge) * i) / 12, galleryY + 0.587, galleryZ, 0.05, 1.051, 0.05, walnut)
  }
  for (const dy of [0.114, 1.097])
    b.box(galleryX, galleryY + dy, (7.5 + galleryZ) / 2, 0.131, 0.084, 7.5 - galleryZ, walnut)
  for (let i = 0; i <= 46; i++)
    b.box(galleryX, galleryY + 0.587, galleryZ + i * 0.354, 0.05, 1.051, 0.05, i % 4 ? walnut : gold)
}

export function mallRooms(b: Batch) {
  // Recessed shopfronts and internal wayfinding are interpretive. The
  // independent hotel foyer and guest towers stay outside the public route.
  b.box(0, 4.635, -14.292, 46.41, 9.01, 0.349, cream)
  for (const s of [-1, 1]) b.box(23.065 * s, 4.635, -3.51, 0.317, 9.01, 21.98, cream)
  b.box(
    (-22.925 + galleryX) / 2,
    (galleryY + lobbyY) / 2,
    (galleryZ - 14.22) / 2,
    galleryX + 22.925,
    rise,
    14.22 + galleryZ,
    cream,
  )
  b.box((galleryX + 22.97) / 2, (galleryY + lobbyY) / 2, -3.382, 22.97 - galleryX, rise, 21.716, cream)
  b.ground(stairX, lobbyY, -0.7, 13.23, 16.419, tile, 5.92)
  b.ground((galleryX + 22.924) / 2, galleryY + 0.005, -0.742, 22.924 - galleryX, 16.34, tile, 6.19)
  b.ground(0, galleryY + 0.005, (galleryZ - 14.254) / 2, 45.857, 14.254 + galleryZ, tile, 6.19)
  b.box(6.33, 6.83, 7.355, 33.39, 4.499, 0.23, cream)
  // Break the slab and beams at the second stairwell, retaining the
  // original room ceiling on each side of the cut.
  for (const [start, end] of [
    [-14.459, foodZ - foodHalf],
    [foodZ + foodHalf, 7.417],
  ])
    b.box(0, 9.052, (start + end) / 2, 46.06, 0.11, end - start, '#dbc8a6')
  b.box(-7.16, 9.052, foodZ, 31.74, 0.11, foodHalf * 2, '#dbc8a6')
  for (let j = -8; j <= 8; j++) {
    const x = 2.625 * j
    if (x < 8.9) b.box(x, 8.983, -3.519, 0.121, 0.096, 21.721, walnut)
    else b.box(x, 8.983, -0.928, 0.121, 0.096, 16.385, walnut)
    for (let i = x < 8.9 ? -2 : -1; i <= 2; i++)
      b.box(x, 8.917, -3.519 + i * 4.198, 0.092, 0.043, 2.93, light)
  }
  stairs(b)
  shopsAndGallery(b)
}

function shopsAndGallery(b: Batch) {
  const r = rng(143)
  lobby(b)
  const print = panorama()
  b.box(0, 6.801, -14.016, 45.11, 3.683, 0.149, walnut)
  b.panel(0, 6.801, -13.932, 44.87, 3.446, print)
  b.box(0, 8.587, -13.895, 44.76, 0.051, 0.109, light)
  for (const s of [-1, 1]) {
    if (s > 0) continue
    b.box(22.788 * s, 6.817, -9.159, 0.13, 4.286, 9.886, green)
    for (let j = -14; j <= 14; j++) b.box(22.69 * s, 6.821, -9.159 + j * 0.334, 0.094, 4.25, 0.055, oak)
    b.panel(
      22.628 * s,
      6.793,
      -9.159,
      4.396,
      1.236,
      sign(s > 0 ? '←　下楼出口' : '商铺　→', green, cream, 3.55, 'bold', s > 0 ? 'EXIT' : 'SHOPS'),
      -half * s,
    )
    b.box(22.738 * s, 4.723, -9.159, 0.25, 0.243, 9.886, walnut)
  }
  b.box(stairX, 7.633, -8.997, 5.31, 0.769, 0.164, ink)
  b.panel(stairX, 7.633, -8.903, 5.229, 0.706, sign('2F　书屋　·　茶室　·　箱包　→', ink, cream, 7.4))
  b.panel(stairX, 7.633, -9.09, 5.229, 0.706, sign('↓　1F　伴手礼　·　出口', ink, cream, 7.4), Math.PI)
  for (const x of [stairX - 1.982, stairX + 1.982]) b.pole(x, 8.472, -8.997, 0.042, 1.071, walnut)
  for (const x of [0.72, 11.8]) {
    b.ao(x, -8.26, 5.9, 2.33, 4.601)
    for (const u of [x - 1.08, x + 1.08]) b.box(u, 4.824, -8.26, 0.196, 0.451, 0.971, ink)
    for (let j = 0; j < 9; j++) b.box(x, 5.041, -8.712 + j * 0.114, 3.234, 0.082, 0.093, oak)
    for (const u of [x - 1.839, x + 1.839]) {
      b.pole(u, 4.908, -8.26, 0.598, 0.631, cream)
      b.pole(u, 5.226, -8.26, 0.555, 0.027, walnut)
      for (let j = 0; j < 20; j++) {
        const a = j * 2.4
        b.sphere(
          u + 0.244 * Math.sin(a),
          5.332 + r() * 0.326,
          -8.26 + 0.244 * Math.cos(a),
          0.217,
          0.533,
          0.229,
          j % 2 ? green : '#647744',
        )
      }
    }
  }
  b.box(-20.369, 2.36, -0.905, 4.93, 4.419, 0.188, walnut)
  for (const [i, x] of shops.entries()) {
    const active = [green, darkRed, ink][i]
    b.box(x - shopWidth / 2, 6.823, (storefront + 7.49) / 2, 0.224, 4.485, 7.49 - storefront, cream)
    const header = i === 2 ? 15.113 : x
    b.box(x, 8.443, storefront, shopWidth, 1.114, 0.315, active)
    b.box(x, 7.86, storefront, shopWidth, 0.063, 0.346, gold)
    b.panel(
      header,
      8.437,
      storefront - 0.169,
      4.58,
      0.933,
      sign(
        ['文峰书屋', '慢城茶室', '山行 · 箱包'][i],
        active,
        cream,
        4.9,
        'bold',
        ['BOOKS', 'TEA HOUSE', 'BAGS'][i],
      ),
      Math.PI,
    )
    for (const d of i === 2 ? [-1] : [-1, 1]) {
      const width = shopWidth / 2 - entry,
        u = x + d * (entry + width / 2)
      b.panel(u, 6.232, storefront, width, 3.246, glazing, Math.PI)
      b.box(u, 4.718, storefront, width, 0.252, 0.201, walnut)
      b.box(u, 5.782, storefront, width, 0.067, 0.146, gold)
      for (const offset of [0, 0.5, 1])
        b.box(x + d * (entry + offset * width), 6.232, storefront, 0.099, 3.251, 0.218, walnut)
    }
    b.ground(x, 4.596, 1.481, shopWidth - 0.27, 11.38, '#bc986e')
    for (let i = 0; i < 35; i++)
      b.ground(x, 4.602, -4.116 + i * 0.326, shopWidth - 0.27, 0.013, '#826244')
    retailRoom(b, x, i, active, r)
  }
}

function lobby(b: Batch) {
  // Two street-level display rooms share a timber canopy. The lower flight
  // remains visible from the projecting front doors.
  const r = rng(372)
  for (const [i, z] of [3.95, -4.57].entries()) {
    b.box(-20.945, 4.381, z - 0.2, 4.028, 0.262, 7.655, walnut)
    b.box(-18.94, 3.902, z - 0.2, 0.23, 0.894, 7.671, green)
    b.panel(
      -18.811,
      3.896,
      z - 0.2,
      4.285,
      0.733,
      sign(
        i ? '三衢茶礼' : '常山胡柚',
        green,
        cream,
        5.9,
        'bold',
        i ? 'LOCAL TEA' : 'CHANGSHAN POMELO',
      ),
      half,
    )
    b.box(-18.905, 3.418, z - 0.2, 0.31, 0.051, 7.69, gold)
    b.box(-22.823, 1.854, z - 0.2, 0.189, 3.396, 7.468, walnut)
    for (const h of [0.825, 1.464, 2.103]) {
      b.box(-22.436, h, z - 0.2, 0.841, 0.076, 7.442, oak)
      b.box(-22.051, h - 0.048, z - 0.2, 0.057, 0.034, 7.432, light)
      for (let k = -8; k <= 8; k++) {
        const v = z - 0.2 + 0.421 * k,
          height = 0.287 + r() * 0.168
        if (i) b.pole(-22.329, h + height / 2 + 0.038, v, 0.235, height, k % 3 ? green : darkRed)
        else
          b.box(-22.329, h + height / 2 + 0.038, v, 0.367, height, 0.361, k % 3 ? '#df9942' : '#aec276')
        b.box(i ? -22.211 : -22.141, h + height * 0.567, v, 0.014, 0.127, 0.129, cream)
        b.box(i ? -22.199 : -22.131, h + height * 0.567, v, 0.013, 0.087, 0.039, darkRed)
      }
    }
    b.box(-20.419, 0.615, z, 0.995, 0.909, 2.26, green)
    b.box(-20.419, 1.031, z, 1.08, 0.082, 2.386, oak)
    b.ao(-20.419, z, 1.85, 3.24, 0.168)
    for (let j = -1; j <= 1; j++) {
      const v = z + 0.773 * j
      b.box(-20.419, 1.121, v, 0.998, 0.132, 0.729, walnut)
      for (let k = 0; k < 12; k++) {
        const x = -20.419 + ((k % 4) - 1.5) * 0.228,
          t = v + (Math.floor(k / 4) - 1) * 0.226
        if (!i) {
          b.sphere(x, 1.264, t, 0.224, 0.225, 0.217, k % 3 ? '#e7b33c' : '#c0c258')
          b.sphere(x + 0.022, 1.371, t, 0.086, 0.024, 0.037, green)
        } else {
          b.pole(x, 1.346, t, 0.181, 0.319, j ? green : darkRed)
          b.pole(x, 1.501, t, 0.188, 0.036, gold)
        }
      }
      b.pole(-20.419, 3.961, v, 0.023, 0.704, ink)
      b.pole(-20.419, 3.593, v, 0.293, 0.114, gold)
      b.sphere(-20.419, 3.529, v, 0.181, 0.156, 0.181, light)
    }
  }
  b.box(-10.501, 2.43, -0.623, 0.18, 4.308, 15.906, green)
  for (let i = 0; i < 36; i++) b.box(-10.611, 2.41, -8.391 + i * 0.443, 0.101, 4.132, 0.037, oak)
  b.box(-11.86, 0.615, 4.625, 0.718, 0.911, 3.63, walnut)
  b.box(-11.86, 1.134, 4.625, 0.773, 0.132, 3.686, cream)
  b.box(-12.231, 0.886, 4.625, 0.024, 0.028, 3.527, light)
  b.panel(
    -10.689,
    2.58,
    4.625,
    3.392,
    0.856,
    sign('服务台', green, cream, 4, 'bold', 'INFORMATION'),
    -half,
  )
  for (const z of [3.831, 5.419]) {
    b.box(-11.848, 1.394, z, 0.071, 0.382, 0.049, ink)
    b.box(-11.864, 1.561, z, 0.069, 0.329, 0.529, ink)
  }
  b.box(-11.211, 0.413, -3.56, 1.433, 0.511, 3.26, walnut)
  for (let i = 0; i < 12; i++) b.box(-11.872 + i * 0.11, 0.703, -3.56, 0.094, 0.096, 3.244, oak)
  b.box(-10.789, 1.01, -3.56, 0.209, 0.761, 3.246, oak)
  b.panel(
    -10.68,
    2.619,
    -3.56,
    3.484,
    0.753,
    sign('休 息 区', green, cream, 4.66, 'bold', 'SEATING'),
    -half,
  )
  b.panel(
    -20.636,
    2.219,
    -0.801,
    3.939,
    1.029,
    sign('慢城有礼', darkRed, cream, 3.8, 'bold', 'GIFTS FROM CHANGSHAN'),
  )
  b.panel(
    -12.431,
    2.138,
    -8.857,
    2.947,
    1.361,
    sign('1F　休息区', green, cream, 2.16, 'bold', 'SEATING'),
  )
}

function tastingTable(b: Batch, u: number, z: number) {
  b.pole(u, 4.972, z, 0.183, 0.731, walnut)
  b.pole(u, 5.346, z, 0.976, 0.072, oak)
  b.pole(u, 5.387, z, 0.942, 0.018, '#cd9c55')
  for (const s of [-1, 1]) {
    const x = u + s * 0.813
    b.pole(x, 5.022, z, 0.506, 0.084, darkRed)
    b.pole(x, 4.972, z, 0.496, 0.04, walnut)
    for (const side of [-1, 1]) {
      b.box(x + 0.177 * s, 5.153, z + side * 0.147, 0.046, 1.066, 0.046, walnut)
      b.box(x - 0.163 * s, 4.786, z + side * 0.147, 0.051, 0.357, 0.053, walnut)
    }
    b.box(x + 0.178 * s, 5.626, z, 0.068, 0.172, 0.478, oak)
    b.pole(u + s * 0.266, 5.411, z, 0.16, 0.032, cream)
    b.pole(u + s * 0.266, 5.456, z, 0.098, 0.066, green)
    b.pole(u + s * 0.266, 5.491, z, 0.084, 0.007, walnut)
  }
  b.sphere(u, 5.469, z, 0.215, 0.154, 0.209, cream)
  b.pole(u, 5.541, z, 0.125, 0.021, green)
  b.pole(u, 5.561, z, 0.037, 0.023, gold)
  b.pole(u, 5.502, z - 0.122, 0.046, 0.137, cream, -0.927)
}

function retailRoom(b: Batch, x: number, kind: number, accent: string, r: () => number) {
  const colors = [accent, '#747845', '#487886', '#dbb85c', '#af5d48', '#f1d3ad']
  // Small objects are instanced. Books have printed spines, tea caddies
  // use metal lids, and every bag has two straps and a clasp.
  function goods(u: number, y: number, z: number, index: number) {
    const color = colors[index % colors.length]
    if (kind === 0) {
      for (let i = -1; i <= 1; i++) {
        const h = 0.25 + r() * 0.123
        b.box(u + i * 0.123, y + h / 2, z, 0.117, h, 0.271, colors[Math.floor(r() * 6)])
        b.box(u + i * 0.123, y + h * 0.78, z - 0.138, 0.081, 0.029, 0.011, cream)
      }
    } else if (kind === 1) {
      b.pole(u, y + 0.141, z, 0.226, 0.281, color)
      b.pole(u, y + 0.296, z, 0.236, 0.032, gold)
      b.box(u, y + 0.144, z - 0.116, 0.082, 0.136, 0.027, cream)
    } else {
      b.box(u, y + 0.134, z, 0.379, 0.271, 0.194, color)
      for (const side of [-1, 1]) b.box(u + 0.094 * side, y + 0.303, z, 0.024, 0.131, 0.042, walnut)
      b.box(u, y + 0.365, z, 0.21, 0.023, 0.042, walnut)
      b.box(u, y + 0.149, z - 0.103, 0.058, 0.053, 0.016, gold)
    }
  }
  const name = ['常山文史　·　风物', '茶歇　·　品茗', '城市　·　远行'][kind]
  b.box(x, 5.916, 7.061, 10.663, 2.631, 0.189, walnut)
  b.box(x, 4.797, 6.672, 10.657, 0.388, 0.978, oak)
  b.panel(kind === 2 ? 15.142 : x, 7.936, 7.216, 4.78, 0.995, sign(name, accent, cream, 4.8), Math.PI)
  for (let i = -5; i <= 5; i++) b.box(x + 1.022 * i, 6.031, 6.643, 0.071, 2.148, 0.861, oak)
  for (let row = 0; row < 5; row++) {
    const y = 5.013 + row * 0.542
    b.box(x, y, 6.672, 10.584, 0.051, 1.077, oak)
    if (row === 4) break
    b.box(x, y + 0.504, 6.177, 10.53, 0.026, 0.062, light)
    for (let i = -10; i < 10; i++) {
      if ((i + row) % 7 === 0) continue
      goods(x + (i + 0.5) * 0.511, y + 0.027, 6.43, i + 10 + row)
    }
  }
  for (const s of [-1, 1]) {
    const side = kind === 2 && s === 1 ? upperX - 0.241 : x + s * 5.38
    b.box(side, 5.193, 1.482, 0.106, 1.183, 11.233, oak)
    for (const h of [4.684, 5.747, 8.006])
      b.box(side - s * 0.056, h, 1.482, 0.144, 0.072, 11.233, walnut)
    b.box(side - s * 0.087, 7.938, 1.482, 0.084, 0.047, 11.224, light)
    for (let i = 0; i < 5; i++) {
      const z = -2.794 + i * 2.184
      b.box(side, 6.792, z, 0.116, 1.752, 1.44, walnut)
      b.box(side - s * 0.066, 6.792, z, 0.024, 1.652, 1.342, cream)
      b.pole(side - s * 0.101, 6.943, z, 1.079, 0.017, colors[(kind + i) % 6], 0, half)
      for (let j = 0; j < 6; j++)
        b.box(side - s * 0.121, 6.373 + 0.054 * j, z, 0.024, 0.026, 1.13 - j * 0.132, accent)
    }
    if (kind === 2 && s === 1) continue
    for (const [u, z, w, d, h] of [
      [x + s * 2.94, 0.73, 2.14, 1.423, 0.861],
      [x + s * 3.72, 4.58, 2.54, 1.364, 0.862],
      [x + s * 3.49, -3.51, 2.84, 0.984, 0.724],
    ]) {
      b.ao(u, z, w * 1.48, d * 1.55, 4.609)
      if (kind === 1 && z > 0) {
        tastingTable(b, u, z)
        b.pole(u, 8.077, z, 0.032, 1.823, walnut)
        b.sphere(u, 7.164, z, 0.712, 0.434, 0.712, light)
        b.pole(u, 7.16, z, 0.723, 0.061, gold)
        continue
      }
      b.box(u, 4.605 + h / 2, z, w - 0.133, h, d - 0.127, accent)
      b.box(u, 4.605 + h, z, w, 0.074, d, cream)
      b.box(u, 4.801, z, w - 0.116, 0.045, d - 0.097, gold)
      b.box(u, 7.813, z, w, 0.062, 0.274, walnut)
      b.box(u, 7.775, z, w - 0.147, 0.037, 0.112, light)
      for (const q of [-1, 1]) b.pole(u + q * w * 0.385, 8.423, z, 0.027, 1.215, walnut)
      for (let i = -2; i <= 2; i++) goods(u + i * 0.404, h + 4.642, z - 0.192, 2 + i)
      if (!kind) {
        b.box(u, h + 4.756, z + 0.207, w - 0.189, 0.232, 0.38, oak)
        for (let i = -2; i <= 2; i++) goods(u + i * 0.405, h + 4.872, z + 0.201, 4 + i)
      }
    }
  }
}

function panorama() {
  const old = mural
  if (old) return old
  // A continuous river painting in three hanging panels, drawn for the game.
  const map = canvas(3584, 272, (g) => {
    g.scale(3584 / 1536, 272 / 366)
    const grad = g.createLinearGradient(0, 0, 0, 366)
    grad.addColorStop(0, '#849d9a')
    grad.addColorStop(0.53, '#f6ebcd')
    grad.addColorStop(1, '#76a2a6')
    g.fillStyle = grad
    g.fillRect(0, 0, 1536, 366)
    g.fillStyle = '#c66740'
    g.beginPath()
    g.arc(1138, 99, 49, 0, Math.PI * 2)
    g.fill()
    for (let j = 0; j < 4; j++) {
      g.fillStyle = ['#9da892', '#779286', '#466f69', '#345654'][j]
      g.beginPath()
      g.moveTo(0, 274)
      for (let x = 0; x <= 1536; x += 3) {
        const k = (x / 1536) * Math.PI * 2
        g.lineTo(
          x,
          139 +
            27 * j +
            32 * Math.sin(2 * k + j) +
            22 * Math.sin(8 * k + j * 3) +
            4 * Math.cos(61 * k + j),
        )
      }
      g.lineTo(1536, 274)
      g.fill()
    }
    const r = rng(181)
    for (let j = 0; j < 420; j++) {
      g.fillStyle = j % 3 ? '#ffe7ad6b' : '#2d69594a'
      g.fillRect(r() * 1536, 276 + r() * 90, 12 + r() * 64, 1 + r() * 2)
    }
    g.fillStyle = '#20393c'
    g.save()
    g.translate(277, 0)
    g.scale(0.374, 1)
    for (let i = 0; i < 7; i++) {
      const w = 34 - 2.5 * i,
        y = 193 - i * 19
      g.fillRect(424 - w / 2, y, w, 24)
      g.beginPath()
      g.moveTo(424 - w, y)
      g.lineTo(424, y - 16)
      g.lineTo(424 + w, y)
      g.lineTo(424 + w * 0.7, y + 5)
      g.lineTo(424 - w * 0.7, y + 5)
      g.fill()
    }
    g.fillRect(423, 47, 2, 26)
    g.restore()
    g.scale(0.325, 1)
    g.font = 'bold 52px KaiTi,serif'
    g.fillText('常 山 江 畔', 535, 90)
    g.fillStyle = '#ab472a'
    g.fillRect(855, 73, 21, 21)
  })
  return (mural = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#fff2ce',
    emissiveIntensity: 0.29,
  }))
}
let mural: T.MeshStandardMaterial | undefined
