import * as T from 'three'
import { type Batch } from '../world/batch'
import { rng, sign, shade, light } from '../world/materials'
import {
  type Landmark,
  type LocalBox,
  type P,
  rail,
  surface,
  skin,
  lantern,
  courses,
} from './landmarkShapes'
import { crossHalf, crossZ } from './heritageFloor'
import { sideRooms, roomWalls, roomBoxes } from './heritageRooms'
import { finishes } from './heritageMaterials'
import {
  courtyardFloor,
  rise,
  sillTop,
  sillZ,
  stairBase,
  stairTop,
  tread,
  treads,
} from './heritageFloor'

const ink = '#302b26',
  roofGrey = '#383d3e',
  sand = '#976653',
  umber = '#663821'
const sides = [-1, 1]
const halfTile = surface('fang-barrel', 8, 1, (u, t) => [
  -Math.cos(u * Math.PI),
  Math.sin(u * Math.PI),
  t - 0.5,
])
const collar = new T.TorusGeometry(1, 0.135, 6, 24)
const moulding = new T.TorusGeometry(1, 0.038, 5, 52)
const flowerPot = new T.CylinderGeometry(0.5, 0.37, 1, 10)
const leaf = new T.OctahedronGeometry(0.5)
const cap = new T.MeshStandardMaterial({ roughness: 0.84, side: T.DoubleSide })
const lintel = 2.85,
  eave = 6.25,
  front = 10.5
const opening = 0.74

// One continuous weathered plane, with a live portal and no stretching at the jambs.
function eastWall() {
  const g = new T.BufferGeometry()
  const xyz: number[] = [],
    uv: number[] = [],
    indices: number[] = []
  for (const [l, r, y] of [
    [-5.25, -opening, 0],
    [-opening, opening, lintel],
    [opening, 5.25, 0],
  ]) {
    const n = xyz.length / 3
    for (const h of [y, eave])
      for (const x of [l, r]) {
        xyz.push(x, h, 0)
        uv.push(x / 10.5 + 0.5, h / eave)
      }
    indices.push(n, n + 1, n + 3, n, n + 3, n + 2)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}
const facade = eastWall()

function hood(b: Batch) {
  const { stone, frieze, left, right, motto } = finishes()
  // Four shallow stair treads and a high greenstone sill on the pedestrian surface.
  for (let i = 0; i < treads; i++) {
    const h = stairBase + rise * (treads - i)
    b.box(
      0,
      h / 2,
      stairTop + (i + 0.5) * tread,
      2.12,
      h,
      tread + 0.011,
      stone,
      0,
      0,
      0,
      i % 2 ? '#bc9687' : '#b08a79',
    )
  }
  b.box(0, sillTop - 0.105, sillZ, 1.57, 0.21, 0.235, stone, 0, 0, 0, '#cecbb8')
  for (let j = 0; j < 2; j++) {
    const h = courtyardFloor + ((sillTop - courtyardFloor) * (2 - j)) / 3
    b.box(0, h / 2, sillZ - 0.239 - j * 0.259, 1.537, h, 0.259, stone, 0, 0, 0, '#aaa897')
  }
  for (const side of sides) {
    rail(b, [side * 1.076, 0.442, 10.55], [side * 1.076, 0.218, 11.61], 0.102, '#8d6654', 0.12)
    const x = side * 0.863
    b.box(x, 1.61, 10.51, 0.251, 2.58, 0.274, stone, 0, 0, 0, '#e7efd4')
    for (const [y, w, h] of [
      [0.456, 0.315, 0.068],
      [0.562, 0.27, 0.15],
      [0.672, 0.306, 0.068],
    ])
      b.box(x, y, 10.59, w, h, 0.338, stone)
    b.panel(x, 1.847, 10.655, 0.235, 2.179, side < 0 ? left : right)
    for (let i = 0; i < 4; i++)
      b.box(side * (0.595 + i * 0.036), 2.82 - i * 0.037, 10.37, 0.3 - i * 0.072, 0.078, 0.22, stone)
    b.box(x, 3.53, 10.571, 0.105, 0.639, 0.125, stone)
    for (let i = 0; i < 6; i++) {
      const y = 3.283 + i * 0.092
      b.box(x, y, 10.641, 0.058, 0.058, 0.026, '#635b4b', 0, 0, Math.PI / 4)
      b.box(x, y, 10.66, 0.028, 0.028, 0.016, '#b2a68a', 0, 0, Math.PI / 4)
    }
  }
  b.box(0, 3.008, 10.513, 1.98, 0.329, 0.268, stone, 0, 0, 0, '#e4efd8')
  b.panel(0, 3.009, 10.656, 0.56, 0.271, motto)
  b.box(0, 3.514, 10.546, 1.636, 0.624, 0.079, '#776e5b')
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 5 + (j % 2); i++) {
      const l = Math.max(-0.812, -0.812 + 0.325 * (i - 0.5 * (j % 2)))
      const r = Math.min(0.812, -0.812 + 0.325 * (i + 1 - 0.5 * (j % 2)))
      b.box(
        (l + r) / 2,
        3.284 + j * 0.144,
        10.573,
        r - l - 0.007,
        0.138,
        0.061,
        stone,
        0,
        0,
        0,
        (i + j) % 3 ? '#eee9da' : '#e2dfd1',
      )
    }
  // Progressively corbelled brickwork carries a relief band and the upswept eaves.
  for (const [y, w, h, d] of [
    [3.206, 1.89, 0.057, 0.188],
    [3.815, 1.94, 0.045, 0.225],
    [3.878, 2.12, 0.087, 0.275],
    [4.015, 2.265, 0.211, 0.296],
    [4.154, 2.37, 0.072, 0.326],
    [4.243, 2.261, 0.116, 0.319],
    [4.324, 2.389, 0.059, 0.403],
    [4.399, 2.469, 0.082, 0.474],
    [4.486, 2.55, 0.083, 0.547],
    [4.567, 2.65, 0.087, 0.616],
  ]) {
    b.box(0, y, 10.476 + d / 2, w, h, d, stone, 0, 0, 0, h > 0.1 ? '#b3a992' : '#bfb5a2')
  }
  b.panel(0, 4.02, 10.778, 2.235, 0.208, frieze)
  for (const s of sides)
    for (let i = 0; i < 3; i++)
      b.box(s * (1.02 - i * 0.028), 3.85 - i * 0.05, 10.606, 0.18 - i * 0.045, 0.05, 0.271, stone)
  const lift = (x: number) => 0.335 * Math.pow(Math.abs(x) / 1.53, 5)
  const point = (x: number, z: number): P => [x, 4.895 + lift(x) - 0.37 * z, 10.5 + z]
  const lining = surface('fang-hood', 28, 1, (u, t) => point((u - 0.5) * 3.04, t * 0.726))
  skin(b, lining, [0, 0, 0], [1, 1, 1], roofGrey)
  const fascia = surface('fang-hood-edge', 48, 1, (u, t) => {
    const p = point((u - 0.5) * 3.04, 0.711)
    p[1] -= 0.116 * t
    return p
  })
  skin(b, fascia, [0, 0, 0], [1, 1, 1], '#675e50')
  b.box(0, 4.701, 10.744, 2.723, 0.222, 0.482, stone)
  for (const s of sides) {
    const cheek = surface('fang-cheek' + s, 1, 1, (u, t) => {
      const p = point(1.508 * s, 0.719 * u)
      p[0] -= 0.201 * t * s
      p[1] -= 0.404 * t
      return p
    })
    skin(b, cheek, [0, 0, 0], [1, 1, 1], '#746956')
    rail(b, [s * 1.209, 4.465, 10.668], [s * 1.492, 4.941, 10.668], 0.103, '#716453', 0.084)
    rail(b, [s * 1.221, 4.507, 11.171], [s * 1.473, 4.903, 11.171], 0.104, '#827565', 0.096)
  }
  // Paired concave pan tiles and convex covers, including the exposed edge profiles.
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.235
    const pitch = Math.atan((lift(x + 0.09) - lift(x - 0.09)) / 0.18)
    b.add(
      halfTile,
      x,
      4.794 + lift(x),
      10.864,
      0.12,
      0.067,
      0.788,
      cap,
      0.35,
      0,
      pitch + Math.PI,
      new T.Color('#615e56'),
    )
    if (i !== 6) {
      const u = x + 0.1175
      b.add(
        halfTile,
        u,
        4.834 + lift(u),
        10.895,
        0.105,
        0.087,
        0.864,
        cap,
        0.35,
        0,
        pitch,
        new T.Color('#43423e'),
      )
    }
  }
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.235,
      y = 4.633 + lift(x)
    b.pole(x, y, 11.252, 0.143, 0.107, '#7d786e', Math.PI / 2)
    b.pole(x, y, 11.315, 0.087, 0.026, '#474b49', Math.PI / 2)
    b.sphere(x, y, 11.346, 0.048, 0.049, 0.044, '#b5ad98')
  }
  const upper = (x: number, dh: number): P => [x, 4.917 + lift(x) + dh, 10.599]
  for (let i = -9; i < 9; i++) {
    const x = i * 0.165
    for (const h of [0.02, 0.152]) rail(b, upper(x, h), upper(x + 0.165, h), 0.081, '#968e7b', 0.047)
    rail(b, upper(x, 0.02), upper(x, 0.152), 0.046, '#a49b86', 0.065)
    b.box(x + 0.077, 4.997 + lift(x + 0.077), 10.594, 0.065, 0.065, 0.067, '#958775', 0, 0, Math.PI / 4)
  }
  for (const s of sides) {
    const x = s * 1.493
    rail(b, [x, 5.364, 10.595], [s * 1.55, 5.541, 10.583], 0.038, '#766e5f')
    b.sphere(x, 5.418, 10.57, 0.081, 0.102, 0.081, '#847967')
    rail(b, [s * 0.887, 5.07, 10.597], [s * 1.082, 5.214, 10.604], 0.072, '#756e62', 0.091)
    b.sphere(s * 1.011, 5.197, 10.61, 0.129, 0.105, 0.085, '#685e51')
  }
}

function plants(b: Batch, x: number, y: number, z: number, h: number, n: number) {
  const r = rng(302 + n),
    w = 0.193 + 0.055 * r()
  const clay = ['#af502e', '#be6c42', '#797b70', '#a45035'][n % 4]
  b.add(flowerPot, x, y + w * 0.465, z, w, w * 0.93, w, clay)
  b.pole(x, y + w * 0.882, z, w * 1.08, 0.033, clay)
  b.pole(x, y + w * 0.956, z, w * 0.945, 0.013, '#34271c')
  const top = y + w * 0.941
  for (let i = 0; i < 3; i++) {
    const tip: P = [x + 0.31 * (r() - 0.5), top + h * (0.55 + 0.45 * r()), z + 0.211 * (r() - 0.5)]
    rail(b, [x, top, z], tip, 0.009, '#6b6834')
    for (let k = 0; k < 5; k++) {
      const a = k * 2.38 + i
      const t = 0.24 + k * 0.179
      const tint = r() > 0.5 ? '#6d8934' : '#455c2d'
      const u = x + t * (tip[0] - x) + 0.056 * Math.sin(a)
      const v = z + t * (tip[2] - z) + 0.056 * Math.cos(a)
      b.add(leaf, u, top + (tip[1] - top) * t + 0.036, v, 0.075, 0.161, 0.025, tint, 1.02, a)
    }
    if (n % 3 === 1 || n === 5) b.sphere(...tip, 0.069, 0.055, 0.069, i % 2 ? '#d2502d' : '#d89168')
  }
  b.ao(x, z, 0.4, 0.34, y + 0.004)
}

function streetLife(b: Batch) {
  const { notice, stone, community } = finishes()
  b.panel(-3.76, 1.916, 10.53, 2.861, 1.49, community)
  b.box(-4.617, 1.126, 10.558, 0.37, 0.297, 0.026, '#e0d9c6', 0, 0, 0.051)
  b.box(-4.267, 1.186, 10.557, 0.247, 0.231, 0.019, '#c7c3b9', 0, 0, -0.083)
  b.box(-2.823, 1.205, 10.572, 0.374, 0.138, 0.025, '#dddbd2')
  b.box(-1.833, 2.559, 10.53, 1.271, 0.379, 0.04, '#947234')
  b.panel(
    -1.833,
    2.559,
    10.557,
    1.236,
    0.355,
    sign('方文彬故居', '#b69852', '#443223', 3.45, 'bold', '浙江省文物保护单位'),
  )
  b.panel(-4.817, 2.768, 10.548, 0.702, 0.211, sign('上水三弄', '#19447e', '#ecf1ff', 3.5))
  b.box(-1.985, 1.931, 10.551, 0.949, 0.674, 0.041, '#5c3d32')
  b.panel(-1.985, 1.931, 10.58, 0.885, 0.613, notice)
  for (let i = 0; i < 4; i++)
    b.box(
      -2.393 + 0.218 * i,
      1.48,
      10.592,
      0.171,
      0.294,
      0.008,
      '#e0dccc',
      0.042,
      0,
      0.154 * Math.sin(i * 5),
    )
  // The neighbouring roll-up shutter, patched canopy and row of potted geraniums.
  b.box(2.43, 1.775, 10.541, 2.853, 2.845, 0.085, '#2b3826')
  b.box(2.302, 1.673, 10.603, 1.135, 2.494, 0.086, '#493f35')
  for (let i = 0; i < 26; i++)
    b.box(2.302, 0.558 + i * 0.09, 10.656, 1.028, 0.085, 0.046, i % 3 ? '#a8a69a' : '#b3b0a3')
  b.box(2.302, 0.494, 10.672, 1.071, 0.066, 0.065, '#625e55')
  b.box(2.302, 1.345, 10.681, 0.127, 0.052, 0.024, '#554938')
  b.box(2.318, 3.035, 10.988, 2.019, 0.046, 1.055, '#bb774a', 0.235)
  for (const s of sides) {
    rail(b, [2.318 + s * 0.894, 2.68, 10.597], [2.318 + s * 0.894, 2.928, 11.458], 0.024, '#796550')
    b.box(2.318 + s * 0.981, 3.043, 10.991, 0.076, 0.046, 1.056, '#ccb69a', 0.235)
  }
  b.box(2.318, 2.889, 11.489, 2.01, 0.087, 0.044, '#e5d4ac')
  for (let k = 0; k < 13; k++) {
    b.box(
      2.323 + (k - 6) * 0.145,
      3.065,
      10.987,
      0.137,
      0.015,
      1.033,
      k % 3 ? '#b37551' : '#af6a49',
      0.235,
    )
  }
  b.box(2.321, 1.774, 10.684, 0.362, 0.084, 0.009, '#e8e0c9', 0, 0, 0.085)
  b.box(2.312, 1.079, 10.683, 0.313, 0.108, 0.01, '#f7e9c4', 0, 0, -0.029)
  for (let i = 0; i < 4; i++) {
    const hh = 0.158 + (4 - i) * 0.094
    b.box(2.39, hh / 2, 10.767 + i * 0.254, 2.526, hh, 0.281, i % 2 ? '#5f773d' : '#647e44')
  }
  for (let i = 0; i < 9; i++)
    plants(
      b,
      1.242 + i * 0.278,
      0.535,
      10.807 + (i % 2) * 0.056,
      0.525 + Math.sin(1 + i * 5) * 0.17 + (i === 2 || i === 7 ? 0.306 : 0),
      i,
    )
  // An empty wooden chair stands beside the raised flower shelf.
  for (const s of sides) {
    const x = 3.86 + s * 0.203
    rail(b, [x, 0.139, 11.082], [x, 0.963, 10.941], 0.036, '#865d3d')
    rail(b, [x, 0.139, 11.438], [x, 0.587, 11.353], 0.036, '#996d46')
    b.box(x, 0.691, 11.163, 0.045, 0.046, 0.381, '#ac815b')
    b.box(x, 0.597, 11.31, 0.03, 0.241, 0.031, '#805537')
  }
  b.box(3.86, 0.85, 10.963, 0.43, 0.286, 0.059, '#a94f2c', -0.174)
  for (let i = 0; i < 5; i++)
    b.box(3.86, 0.527, 11.032 + i * 0.08, 0.463, 0.023, 0.072, i % 2 ? '#b68861' : '#a17750')
  b.ao(3.86, 11.225, 1, 0.91, 0.153)
  for (let k = 0; k < 3; k++) {
    const span = (x: number): P => [
      x,
      4.227 + k * 0.029 + 0.172 * Math.pow(x / 5, 2) + 0.067 * Math.cos(x * 1.62 + k * 0.777),
      10.927 + k * 0.018,
    ]
    for (let i = -8; i < 8; i++) rail(b, span(i * 0.653), span((i + 1) * 0.653), 0.013, '#211f22')
  }
  for (const x of [-5.18, -1.26, 1.21, 5.18]) b.box(x, 4.377, 10.723, 0.037, 0.18, 0.465, '#484540')
  rail(b, [-5.2, 3.179, 10.703], [5.16, 3.228, 10.722], 0.018, '#3a3835')
  b.box(-1.389, 0.511, 10.843, 0.353, 0.293, 0.292, '#554236')
  b.box(-1.389, 0.749, 10.843, 0.368, 0.207, 0.309, stone)
  // Salvaged board shelter beneath the public notices.
  b.box(-2.724, 0.558, 10.854, 1.25, 0.87, 0.583, '#644b37')
  b.box(-2.724, 1.047, 10.812, 1.433, 0.036, 0.744, '#827968', -0.072)
  b.box(-2.724, 0.918, 10.941, 1.146, 0.086, 0.455, '#354561')
  for (const s of sides) {
    b.box(-2.724 + s * 0.312, 0.529, 11.167, 0.605, 0.789, 0.029, stone, 0, 0, -s * 0.034, '#fffbf1')
    for (const y of [0.184, 0.866]) b.box(-2.724 + s * 0.542, y, 11.192, 0.121, 0.024, 0.018, '#835d46')
  }
  b.ao(-2.724, 10.854, 2.711, 1.511, 0.141)
}

function roof(b: Batch, z: number, depth: number, y: number) {
  const slope = 0.399,
    run = depth * 0.5,
    peak = y + Math.tan(slope) * run
  const pitch = run / Math.cos(slope)
  for (const s of sides) {
    const mid = z + s * run * 0.5
    b.box(0, (peak + y) / 2, mid, 10.39, 0.138, pitch, roofGrey, s * slope)
    for (let i = -22; i <= 22; i++) {
      const x = i * 0.228

      b.add(
        halfTile,
        x,
        (peak + y) * 0.5 + 0.061,
        mid,
        0.082,
        0.071,
        pitch + 0.061,
        cap,
        s * slope,
        0,
        0,
        new T.Color(i % 3 ? '#444948' : '#4c504e'),
      )
      b.pole(x, y + 0.039, z + s * run, 0.141, 0.11, i % 2 ? '#464d4c' : '#555450', Math.PI / 2)
    }
    b.box(0, y - 0.131, z + s * (run - 0.18), 10.39, 0.149, 0.202, ink)
    b.box(0, y - 0.275, z + s * (run - 0.33), 10.39, 0.149, 0.185, umber)
    // Stepped firewalls flank the two roof pitches, not the street-facing eave.
    for (let j = 0; j < 3; j++) {
      const h = peak - 0.011 + ((0.28 - j * 0.45) * run) / 3
      const v = z + (s * run * (j + 0.5)) / 3
      for (const side of sides) {
        b.box(side * 5.216, h * 0.5, v, 0.23, h, run / 3 + 0.005, finishes().lime)
        b.box(side * 5.216, h + 0.047, v, 0.333, 0.12, run / 3 + 0.12, '#6d6c5e')
        b.box(side * 5.216, h + 0.153, v, 0.376, 0.097, run / 3 + 0.184, roofGrey)
        b.box(side * 5.216, h + 0.222, v + (s * run) / 6, 0.336, 0.148, 0.163, roofGrey, -s * 0.393)
      }
    }
  }
  b.box(0, peak + 0.127, z, 10.48, 0.165, 0.177, roofGrey)
}

function panels(b: Batch, x: number, z: number, angle: number, count: number, upperOnly = false) {
  const { wood, lattice } = finishes()
  const c = Math.cos(angle),
    s = Math.sin(angle)
  for (let j = 0; j < count; j++) {
    const u = (j + 0.5 - count / 2) * 0.693
    const px = x + c * u,
      pz = z - s * u
    b.box(px, upperOnly ? 4.411 : 3.011, pz, 0.679, upperOnly ? 2.88 : 5.68, 0.086, wood, 0, angle)
    for (const y of upperOnly ? [4.651] : [1.866, 4.651]) {
      b.panel(px + s * 0.061, y, pz + c * 0.061, 0.581, 1.376, lattice, angle)
      b.box(px + s * 0.067, y - 0.737, pz + c * 0.067, 0.692, 0.082, 0.082, '#8b5436', 0, angle)
      b.box(px + s * 0.054, y - 1.052, pz + c * 0.054, 0.526, 0.449, 0.041, '#522d1b', 0, angle)
      b.box(px + s * 0.063, y - 1.052, pz + c * 0.063, 0.455, 0.396, 0.048, '#794830', 0, angle)
    }
  }
}

// Radial quads connect a circular cutout to the rectangular end wall.
// Extra samples at the four diagonals preserve the sharp corners.
function moonGate(b: Batch) {
  const cy = 1.204,
    z = -3.51,
    r = 1.317,
    top = 3.142,
    w = 2.103
  const { stone } = finishes()
  const positions: number[] = [],
    indices: number[] = [],
    uv: number[] = []
  const angles = Array.from({ length: 57 }, (_, i) => (i * Math.PI * 2) / 56)
  for (const s of sides)
    for (const y of [-cy, top - cy]) angles.push((Math.atan2(y, w * s) + Math.PI * 2) % (Math.PI * 2))
  angles.sort((a, b) => a - b)
  for (const a of angles) {
    const i = positions.length / 3,
      c = Math.cos(a),
      s = Math.sin(a)
    const outer = Math.min(
      w / Math.abs(c),
      Math.abs(s) < 1e-8 ? Infinity : s > 0 ? (top - cy) / s : -cy / s,
    )
    for (const rad of [r, Math.max(r, outer)]) {
      const x = rad * c,
        y = cy + rad * s
      positions.push(x, y, 0)
      uv.push(x / (2 * w) + 0.5, y / top)
    }
    if (i) indices.push(i - 2, i - 1, i, i - 1, i + 1, i)
  }
  const panel = new T.BufferGeometry()
  panel.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  panel.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  panel.setIndex(indices)
  panel.computeVertexNormals()
  for (const s of sides)
    b.add(panel, 0, 0, z + s * 0.042, 1, 1, 1, stone, 0, s < 0 ? Math.PI : 0, 0, new T.Color('#f8f3df'))
  for (let i = 0; i < 40; i++) {
    const a = (i * Math.PI) / 20
    b.box(
      r * Math.cos(a),
      cy + r * Math.sin(a),
      z,
      0.228,
      0.192,
      0.236,
      stone,
      0,
      0,
      a + Math.PI / 2,
      i % 3 ? '#979280' : '#88857f',
    )
  }
  for (const radius of [r - 0.117, r + 0.118])
    b.add(moulding, 0, cy, z, radius, radius, 3.31, '#746d5d')
  for (const s of sides) {
    for (const y of [0.33, 0.484])
      b.box(s * 1.621, y, z, 0.965, y === 0.33 ? 0.281 : 0.055, 0.156, y === 0.33 ? sand : '#b18767')
    plants(b, s * 1.652, 0.196, z + 0.359, 0.644, s + 3)
  }
}

function teaTable(b: Batch) {
  const { wood } = finishes()
  const z = -6.584
  b.box(0, 0.967, z, 2.059, 0.091, 0.564, wood)
  b.box(0, 0.895, z, 1.923, 0.065, 0.498, '#713c25')
  b.box(0, 0.839, z, 1.718, 0.093, 0.092, '#83492b')
  for (const s of sides) {
    for (const v of sides) {
      const x = s * 0.869
      b.box(x, 0.54, z + v * 0.175, 0.083, 0.694, 0.081, wood)
      rail(b, [x, 0.596, z + v * 0.175], [s * 0.648, 0.87, z + v * 0.175], 0.047, umber, 0.067)
    }
    b.box(0.863 * s, 0.346, z, 0.068, 0.091, 0.378, umber)
    b.pole(s * 0.263, 1.019, z, 0.159, 0.022, '#c5af91')
    b.add(flowerPot, s * 0.263, 1.071, z, 0.111, 0.086, 0.111, '#dbd1ba')
    b.pole(s * 0.263, 1.114, z, 0.091, 0.003, '#85502c')
    b.ao(s * 0.263, z, 0.28, 0.244, 1.017)
    plants(b, s * 0.799, 1.013, z, 0.327, s + 6)
  }
  b.sphere(0, 1.117, z, 0.245, 0.185, 0.219, '#924329')
  b.ao(0, z, 0.463, 0.448, 1.017)
  rail(b, [-0.08, 1.105, z], [-0.169, 1.181, z], 0.044, '#924329')
  b.add(collar, 0.114, 1.125, z, 0.063, 0.054, 0.12, '#924329')
  b.pole(0, 1.204, z, 0.133, 0.032, '#793820')
  b.sphere(0, 1.236, z, 0.041, 0.043, 0.045, '#713623')
  b.ao(0, z, 3.096, 1.773, 0.206)
}

function court(b: Batch) {
  const { wood, lime } = finishes()
  b.ground(0, 0.159, -0.42, 10.55, 21.8, '#776255')
  for (let row = 0; row < 23; row++)
    for (let i = 0; i < 8; i++) {
      b.box(
        (i - 3.5) * 0.797,
        0.168,
        -7.18 + row * 0.756,
        0.785,
        0.045,
        0.744,
        row < 6 || row > 12
          ? ['#9c7862', '#a98269', '#b38e78', '#a68069'][(row * 7 + i * 3) % 4]
          : '#927a68',
      )
    }
  b.ao(0, 8.4, 5.345, 8.752, 0.199)
  b.ao(0, -0.258, 9, 8.552, 0.199)
  // Front room. The open timber leaves fold back against the passage walls.
  for (const s of sides) {
    b.box(s * 2.995, 3.161, 10.282, 4.508, 6.15, 0.406, '#908574')
    b.box(s * 3.192, 3.08, 8.293, 4.013, 6.1, 3.92, wood)
    for (let j = 0; j < 5; j++) {
      const z = 6.49 + j * 0.581
      b.box(s * 1.135, 1.552, z, 0.091, 2.66, 0.073, '#492919')
      if (j < 4)
        b.panel(s * 1.152, 1.754, z + 0.285, 0.474, 1.385, finishes().lattice, (-s * Math.PI) / 2)
    }
    for (const y of [0.315, 0.942, 2.559]) b.box(s * 1.124, y, 7.64, 0.084, 0.131, 2.603, '#532e20')
    b.box(s * 0.938, 1.567, 9.807, 0.137, 2.53, 0.733, wood, 0, -s * 0.345)
    for (const y of [0.67, 1.41, 2.409])
      b.box(s * 0.845, y, 9.835, 0.061, 0.084, 0.718, ink, 0, -s * 0.345)
    b.box(s * 0.723, 1.52, 10.155, 0.146, 2.57, 0.17, wood)
    b.add(collar, s * 0.781, 1.618, 9.906, 0.071, 0.071, 0.081, '#ad8650', 0, Math.PI / 2)
    panels(b, s * 3.134, 6.282, Math.PI, 5)
  }
  b.box(0, 4.588, 10.272, 1.491, 3.45, 0.428, '#716452')
  b.box(0, 4.688, 8.122, 2.432, 2.894, 3.674, wood)
  b.box(0, 3.03, 8.087, 2.533, 0.243, 4.111, '#372820')
  for (let i = 0; i < 6; i++) b.box(0, 2.91, 6.34 + i * 0.65, 2.52, 0.156, 0.152, umber)
  b.add(facade, 0, 0, front, 1, 1, 1, lime)
  b.box(0, 6.18, 10.495, 10.51, 0.18, 0.22, ink)
  b.panel(0, 5.943, 10.518, 10.355, 0.74, shade)
  // The three halls share the long axis. The middle hall opens back onto a circular gate.
  roof(b, 8.31, 4.92, 6.243)
  roof(b, -0.526, 6.961, 5.899)
  roof(b, -9.112, 4.886, 6.041)
  b.box(0, 4.47, -9.273, 10.494, 2.966, 4.262, lime)
  panels(b, 0, -7.092, 0, 14, true)
  sideRooms(b)
  for (const s of sides) {
    b.box(s * 3.622, 3.081, -0.539, 3.057, 6.047, 5.678, wood)
    panels(b, s * 3.617, 2.326, 0, 4)
    panels(b, s * 3.617, -3.399, Math.PI, 4)
    b.box(s * 4.264, 4.062, -0.3, 2.118, 2.74, 14.7, lime)
    b.box(s * 4.148, 5.475, -0.3, 2.622, 0.194, 14.29, roofGrey, 0, 0, s * 0.274)
    for (const z of [4.253, -5.219]) {
      panels(b, s * 3.136, z, (-s * Math.PI) / 2, 5, z > 0)
      b.box(s * 3.084, 2.975, z, 0.149, 0.247, 4.26, wood)
      b.box(s * 3.042, 5.365, z, 0.149, 0.171, 4.27, wood)
    }
    for (const z of [-6.749, -3.801, 2.758, 5.877]) {
      const x = s * (z === -6.749 ? 0.981 : 1.935)
      b.pole(x, 3.028, z, 0.219, 5.61, wood)
      b.pole(x, 0.282, z, 0.359, 0.238, '#a29b87')
      b.pole(x, 0.449, z, 0.281, 0.096, '#857c6b')
      b.box(x, 2.911, z, 0.273, 0.164, 0.296, '#83452b')
      for (const k of sides) {
        rail(b, [x, 2.175, z], [x + k * 0.598, 2.793, z], 0.093, umber, 0.161)
        b.add(collar, x + k * 0.191, 2.548, z, 0.153, 0.153, 0.169, '#98633e')
      }
      b.ao(x, z, 1.431, 1.485, 0.206)
    }
  }
  b.box(0, 4.49, -0.477, 4.29, 3.097, 5.685, wood)
  panels(b, 0, 2.399, 0, 6, true)
  panels(b, 0, -3.412, Math.PI, 6, true)
  for (const s of sides) {
    panels(b, s * 2.04, -0.45, (-s * Math.PI) / 2, 7)
    for (const z of [-2.982, -0.477, 2.039]) {
      b.pole(1.913 * s, 1.596, z, 0.175, 2.76, wood)
      b.pole(1.913 * s, 0.306, z, 0.274, 0.213, '#8a7b65')
      if (s === 1) b.box(0, 2.905, z, 4.013, 0.148, 0.139, '#422719')
      b.ao(1.913 * s, z, 0.986, 0.952, 0.197)
    }
  }
  for (let j = 0; j < 12; j++) b.box(j * 0.336 - 1.816, 2.954, -0.477, 0.086, 0.107, 5.602, '#523320')
  for (const z of [-6.796, -3.715, 2.715, 5.917]) {
    for (const y of [2.959, 5.486]) b.box(0, y, z, 6.757, 0.246, 0.284, wood)
    b.box(0, 2.845, z, 6.551, 0.085, 0.313, '#985333')
    b.box(0, 3.095, z, 6.582, 0.089, 0.311, ink)
    for (const side of sides) lantern(b, side * 1.37, 2.486, z, 0.239, '#a93121')
  }
  moonGate(b)
  teaTable(b)
  for (const v of [6.14, -6.844]) {
    b.box(0, 0.206, v, 6, 0.051, 0.112, '#695448')
    b.box(0, 0.226, v + 0.147, 6, 0.073, 0.161, sand)
  }
}

function alleyWindow(b: Batch, x: number, y: number, z: number, angle: number) {
  const { stone, lattice } = finishes()
  const s = Math.sin(angle),
    c = Math.cos(angle)
  b.box(x, y, z, 1.169, 1.092, 0.092, stone, 0, angle, 0, '#a6a290')
  b.box(x + s * 0.039, y, z + c * 0.039, 1.033, 0.983, 0.093, ink, 0, angle)
  b.panel(x + s * 0.092, y, z + c * 0.092, 0.954, 0.921, lattice, angle, 0, '#a6aaa3')
  for (const k of sides) {
    b.box(x + s * 0.064, y + k * 0.567, z + c * 0.064, 1.259, 0.079, 0.179, stone, 0, angle)
    b.box(
      x + s * 0.106 + k * c * 0.201,
      y,
      z + c * 0.106 - k * s * 0.201,
      0.052,
      0.917,
      0.043,
      '#533523',
      0,
      angle,
    )
  }
}

function adjoining(b: Batch) {
  const { lime, wood } = finishes()
  const gable = surface('fang-gable', 2, 1, (u, t) => [
    (u - 0.5) * 5.339,
    1.034 * t * (1 - Math.abs(2 * u - 1)),
    0,
  ])
  for (const x of [-3.173, 0, 3.173]) alleyWindow(b, x, 4.692, -11.414, Math.PI)
  for (const s of sides) {
    const d = s > 0 ? 18.358 : 17.088
    const face = s > 0 ? 10.355 : 9.221
    const h = s > 0 ? 3.688 : 5.003
    const x = s * 8.03
    b.box(x, (h + 2.7) / 2, face - d / 2, 5.367, h - 2.7, d, s < 0 ? courses() : lime)
    for (const sign of sides)
      skin(b, gable, [x, h, face - d * 0.5 + sign * (d * 0.5 - 0.064)], [1, 1, 1], '#655a4f')
    const side = x + s * 2.697
    const yaw = (s * Math.PI) / 2
    const bays = 5
    for (let i = 0; i < bays; i++) {
      const z = face - (d * (i + 0.5)) / bays
      if (s < 0 && Math.abs(z - crossZ) < crossHalf) {
        b.panel(side, (h + 2.68) / 2, z, d / bays + 0.003, h - 2.68, courses(), yaw)
      } else {
        b.panel(side, h * 0.5, z, d / bays + 0.003, h, s < 0 ? courses() : lime, yaw)
        if (i !== 2 || s > 0) alleyWindow(b, side, h * 0.604, z, yaw)
      }
      b.box(side, h * 0.5, z + d / (2 * bays) - 0.043, 0.096, h - 0.111, 0.095, wood)
    }
    b.box(side, h - 0.253, face - d * 0.5, 0.11, 0.101, d + 0.055, '#716456')
    if (s > 0) b.box(side, 0.53, face - d * 0.5, 0.11, 0.101, d + 0.055, '#716456')
    else {
      for (const [a, f] of [
        [face - d, crossZ - crossHalf],
        [crossZ + crossHalf, face],
      ])
        b.box(side, 0.53, (a + f) / 2, 0.11, 0.101, f - a, '#716456')
      for (const sign of sides) {
        const z = crossZ + sign * 1.017
        b.box(side - 0.074, 1.312, z, 0.259, 2.47, 0.205, wood)
        b.box(side - 0.074, 0.348, z, 0.314, 0.472, 0.304, '#807566')
      }
      b.box(side - 0.115, 2.531, crossZ, 0.307, 0.21, 2.438, wood)
      b.box(side - 0.249, 2.783, crossZ, 0.958, 0.115, 2.74, roofGrey, 0, 0, 0.28)
      for (let i = -5; i <= 5; i++)
        b.pole(side - 0.27, 2.861, crossZ + 0.244 * i, 0.118, 0.986, '#575957', 0, Math.PI / 2 + 0.28)
      b.panel(
        side - 0.286,
        2.532,
        crossZ,
        1.146,
        0.257,
        sign('上水三弄', '#19447e', '#ecf1ff', 4.42),
        -Math.PI / 2,
      )
      b.ao(side + 0.25, crossZ, 2.07, 2.796, 0.196)
    }
    for (const z of [face - 0.311, face - d + 0.34]) {
      b.pole(side + s * 0.101, h * 0.5, z, 0.087, h, '#686960')
      for (const y of [0.435, 2.179, h - 0.309]) b.pole(side + s * 0.101, y, z, 0.11, 0.042, '#a49a85')
    }
    const rear = face - d - 0.021
    alleyWindow(b, x + 1.165, h * 0.62, rear, Math.PI)
    b.box(x - 0.817, 1.368, rear, 1.426, 2.546, 0.102, ink)
    for (let i = 0; i < 6; i++)
      b.box(x - 1.36 + i * 0.217, 1.35, rear - 0.074, 0.204, 2.359, 0.087, wood)
    b.box(x - 0.817, 2.747, rear - 0.204, 1.821, 0.097, 0.498, roofGrey, -0.275)
    b.box(x - 0.817, 0.173, rear - 0.138, 1.528, 0.202, 0.374, '#967b68')
    for (let i = 0; i < Math.floor(d / 0.252); i++)
      b.box(
        side + s * 0.072,
        h + 0.042,
        face + 0.151 - i * 0.252,
        0.408,
        0.078,
        0.119,
        '#535451',
        0,
        0,
        -s * 0.382,
      )
    for (const sign of sides) {
      b.box(
        x + sign * 1.39,
        h + 0.515,
        face - d / 2,
        3.05,
        0.172,
        d + 0.599,
        roofGrey,
        0,
        0,
        -sign * 0.382,
      )
      b.box(x + sign * 2.744, h - 0.083, face - d / 2, 0.109, 0.131, d + 0.543, ink)
    }
    b.box(x, h + 1.151, face - d * 0.5, 0.174, 0.216, d + 0.732, roofGrey)
    b.box(x, 1.41, face + 0.07, 1.761, 2.604, 0.129, wood)
    b.box(x, 1.41, face + 0.145, 1.719, 2.604, 0.063, '#452925')
    for (let i = 0; i < 6; i++)
      b.box(x + (i - 2.5) * 0.277, 1.449, face + 0.183, 0.266, 2.45, 0.062, wood)
    b.box(x, 2.809, face + 0.129, 2.052, 0.164, 0.341, '#6b3e26')
    b.box(x, 0.161, face + 0.27, 2.205, 0.292, 0.724, '#87755f')
    b.box(x, 3.054, face + 0.447, 4.941, 0.091, 1.147, s < 0 ? roofGrey : '#376267', 0.247)
    for (let i = 0; i < 24; i++)
      b.box(
        x + (i - 11.5) * 0.21,
        3.106,
        face + 0.454,
        0.061,
        0.051,
        1.159,
        s < 0 ? '#4d514c' : '#557e80',
        0.247,
      )
    for (const u of sides) {
      const v = x + u * 1.663
      b.box(v, 1.748, face + 0.066, 1.157, 1.379, 0.084, wood)
      b.panel(v, 1.747, face + 0.127, 1.009, 1.243, finishes().lattice)
      b.box(v, 1.052, face + 0.091, 1.246, 0.119, 0.227, '#524031')
      rail(b, [v, 2.487, face + 0.077], [v, 2.919, face + 0.808], 0.057, '#673e2e')
    }
    b.box(x, 1.377, face + 0.223, 0.411, 0.413, 0.03, '#b73123', 0, 0, Math.PI / 4)
    b.panel(x, 1.376, face + 0.245, 0.309, 0.311, sign('福', '#b73123', '#efd49e', 1))
    b.pole(x + 1.371, 2.734, face + 0.571, 0.099, 0.166, light)
  }
}

const boxes: LocalBox[] = [...roomWalls, ...roomBoxes]
for (const s of sides) {
  boxes.push(
    [s * 3.037, 10.238, 4.589, 0.683, 6.452],
    [s * 3.247, 8.122, 4.271, 3.84, 6.389],
    [s * 3.637, -0.541, 3.084, 5.856, 6.4],
    [s * 1.69, -3.514, 1.062, 0.348, 2.978],
    [s * 1.962, -0.482, 0.244, 5.283, 2.978],
  )
  for (const z of [-6.749, -3.801, 2.758, 5.877])
    boxes.push([s * (z === -6.749 ? 0.981 : 1.935), z, 0.335, 0.335, 6.2])
}
boxes.push(
  [2.537, 11.054, 3.033, 1.029, 0.975],
  [-1.377, 10.841, 0.389, 0.373, 0.897],
  [0, -6.584, 2.059, 0.564, 1.021],
  [-2.724, 10.854, 1.351, 0.675, 1.053],
)

/** Fang Wenbin residence. The east portal faces local +Z. Dimensions are interpretive. */
export const heritage: Landmark = {
  w: 22,
  d: 24,
  h: 9,
  boxes,
  build(b) {
    b.box(0, 0.062, 0, 21.846, 0.124, 23.947, '#93877a')
    court(b)
    hood(b)
    streetLife(b)
    adjoining(b)
    b.ao(0, 10.33, 11.685, 3.332, 0.141)
  },
}
