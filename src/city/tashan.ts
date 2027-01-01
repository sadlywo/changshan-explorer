import * as T from 'three'
import type { Batch } from '../world/batch'
import { light, night } from '../world/materials'
import { rail, skin, surface, type Landmark, type LocalBox, type P } from './landmarkShapes'
import { lacquer, limestone, nameBoard, tile } from './tashanMaterials'
export { tashanGate } from './tashanGate'

const panel = nameBoard('豁然亭', false)
const pi = Math.PI,
  side = pi / 3,
  cos = Math.sqrt(3) * 0.5
const red = '#643524',
  walnut = '#45271f',
  ash = '#535862',
  peg = '#935638',
  copper = '#a97856'
const lightCove = new T.MeshStandardMaterial({
  color: '#9d6040',
  emissive: '#bf773e',
  emissiveIntensity: 0.032,
})
night.push(lightCove)
const r = 2.36,
  eavesR = 3.858,
  pillarZ = cos * r,
  peak = 6.33
const boxes: LocalBox[] = []
const rotated: [number, number, number, number, number, number][] = []
for (let i = 0; i < 6; i++) {
  const a = side * i + pi / 6
  boxes.push([Math.sin(a) * r, Math.cos(a) * r, 0.426, 0.426, 4.056])
  if (i === 5) continue
  const t = (i + 1) * side
  // The benches follow each side of the hexagon, with the southern bay open.
  rotated.push([Math.sin(t) * (pillarZ - 0.017), Math.cos(t) * (pillarZ - 0.017), 2.32, 0.564, 1.38, t])
}
for (const s of [-1, 1]) boxes.push([s * 3.607, 0.27, 2.202, 0.298, 1.55])

// A ridge curve traced through the centre of the decorated half tiles, rising again at each tip.
const rows = 20
function roofPoint(u: number, t: number, offset = 0, tiles = false): P {
  const q = 1 - 2 * u
  const flare = Math.abs(q) ** 2.21 * t ** 3.64
  const height = peak - 1.795 * (1 - (1 - t) ** 1.717) + 0.634 * flare
  const curl = tiles ? 0.054 * (0.5 - 0.5 * Math.cos(2 * pi * rows * u)) * (0.4 + t * 0.6) : 0
  const reach = t * eavesR
  return [reach * q * 0.5, height + offset + curl, reach * cos]
}
function hood(b: Batch) {
  const cladding = surface('huoran-eave-top', rows * 6, 13, (u, t) =>
    roofPoint(u, t * 0.982 + 0.018, 0, true),
  )
  const uv = cladding.getAttribute('uv')
  if (uv.getX(rows * 6) === 1) {
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * rows) / 4, 2 - uv.getY(i) * 2)
  }
  b.add(cladding, 0, 0, 0, 1, 1, 1, tile)
  const soffit = surface('huoran-eave-bottom', 24, 14, (u, t) => roofPoint(u, t, -0.156))
  const fascia = surface('huoran-eave-edge', 34, 1, (u, t) => roofPoint(u, 1, -0.026 - 0.147 * t))
  skin(b, soffit, [0, 0, 0], [1, 1, 1], '#502a21')
  skin(b, fascia, [0, 0, 0], [1, 1, 1], walnut)
  for (let i = 0; i < rows; i++) {
    const u = (i + 0.5) / rows
    const [x, y, z] = roofPoint(u, 1)
    b.pole(x, y - 0.015, z - 0.017, 0.124, 0.103, '#52565a', pi / 2)
    b.pole(x, y - 0.014, z + 0.038, 0.088, 0.013, '#787976', pi / 2)
    b.pole(x, y - 0.014, z + 0.047, 0.039, 0.011, '#414348', pi / 2)
    b.box(x, y - 0.137, z - 0.174, 0.058, 0.078, 0.29, red)
    if (i % 2 === 0) {
      for (let k = 0; k < 5; k++) {
        const along = (j: number) => roofPoint(u, 0.566 + j * 0.083, -0.162)
        rail(b, along(k), along(k + 1), 0.073, peg, 0.053)
      }
    }
  }
  for (let k = 0; k < 16; k++) {
    const a = k / 16,
      q = (k + 1) / 16
    rail(b, roofPoint(0, a, 0.057), roofPoint(0, q, 0.057), 0.15, ash, 0.151)
    rail(b, roofPoint(0, a, 0.147), roofPoint(0, q, 0.147), 0.055, '#888783', 0.023)
    rail(b, roofPoint(0, a, -0.162), roofPoint(0, q, -0.162), 0.158, walnut, 0.121)
    rail(b, roofPoint(a, 1, -0.165), roofPoint(q, 1, -0.165), 0.052, copper, 0.037)
    // Fine warm guide lights follow the concave wood fascia.
    const [x1, y1, z1] = roofPoint(a, 1, -0.189),
      [x2, y2] = roofPoint(q, 1, -0.189)
    b.box(
      (x1 + x2) / 2,
      (y1 + y2) / 2,
      z1,
      Math.hypot(x1 - x2, y1 - y2) + 0.002,
      0.016,
      0.017,
      lightCove,
      0,
      0,
      Math.atan2(y1 - y2, x1 - x2),
    )
  }
  const [x, y, z] = roofPoint(0, 1)
  rail(b, [x, y + 0.061, z], [x + 0.041, y + 0.166, z + 0.073], 0.122, ash, 0.136)
  b.sphere(x + 0.046, y + 0.166, z + 0.075, 0.139, 0.149, 0.154, ash)
  const corner = roofPoint(0, 0.886, -0.178)
  rail(b, roofPoint(0, 0.55, -0.161), corner, 0.21, red, 0.214)
  b.box(...corner, 0.217, 0.184, 0.178, peg, -0.314, side / 2)
  // Cable fastened to the upturned hip and wrapped around the central finial.
  for (let j = 0; j < 14; j++) {
    const wire = (t: number): P => [
      x * t,
      (1 - t) * 6.963 + t * (y + 0.173) - 1.912 * t * (1 - t),
      z * t,
    ]
    rail(b, wire(j / 14), wire((j + 1) / 14), 0.012, '#855036')
  }
}

function timberBay(b: Batch, i: number) {
  const z = pillarZ,
    x = r * 0.5
  b.box(x, 0.354, z, 0.43, 0.192, 0.43, limestone)
  b.box(x, 0.457, z, 0.399, 0.042, 0.399, limestone, 0, 0, 0, '#aca39a')
  b.pole(x, 2.351, z, 0.358, 3.8, lacquer)
  b.pole(x, 0.528, z, 0.377, 0.091, walnut)
  b.pole(x, 3.901, z, 0.381, 0.084, walnut)
  b.pole(x, 4.109, z, 0.386, 0.221, red)
  for (const s of [-1, 1]) {
    const u = x * s
    b.box(u, 4.234, z, 0.424, 0.175, 0.424, walnut)
    b.box(u - s * 0.044, 4.371, z, 0.569, 0.119, 0.32, red)
    // Overhanging stepped brackets.
    for (const [j, v] of [0.08, 0.267, 0.428].entries()) {
      b.box(u - s * v * 0.248, 4.35 + j * 0.135, z + v, 0.25, 0.146, 0.394, walnut)
      b.box(u - s * v * 0.241, 4.36 + j * 0.135, z + v + 0.196, 0.193, 0.098, 0.061, peg)
    }
    rail(b, [u - s * 0.139, 3.741, z], [u - s * 0.376, 4.086, z], 0.119, red, 0.138)
  }
  b.box(0, 3.955, z, r - 0.165, 0.222, 0.189, lacquer)
  b.box(0, 4.137, z, r - 0.094, 0.176, 0.279, walnut)
  b.box(0, 4.282, z, r + 0.717, 0.139, 0.246, red)
  b.box(0, 4.419, z, r + 0.181, 0.243, 0.332, walnut)
  for (let j = -8; j <= 8; j++) b.box(j * 0.141, 4.489, z + 0.156, 0.081, 0.211, 0.183, red)
  b.box(0, 4.297, z - 0.197, 1.867, 0.035, 0.048, lightCove)
  if (i === 0) {
    b.box(0, 4.061, z + 0.21, 1.104, 0.494, 0.091, walnut)
    b.panel(0, 4.061, z + 0.259, 1.032, 0.438, panel)
    for (const u of [-0.419, 0.419]) b.box(u, 3.797, z + 0.219, 0.068, 0.071, 0.089, copper)
  } else {
    b.box(0, 0.476, z, 2.281, 0.419, 0.389, limestone)
    b.box(0, 0.691, z - 0.038, 2.325, 0.081, 0.508, walnut)
    b.box(0, 0.751, z - 0.035, 2.228, 0.044, 0.488, lacquer)
    const d = z + 0.157
    for (const u of [-0.947, 0, 0.947]) b.box(u, 1.043, d + 0.042, 0.061, 0.668, 0.073, walnut, -0.142)
    for (let j = -8; j <= 8; j++) {
      if (j === 0) continue
      b.box(j * 0.108, 1.043, d + 0.05, 0.038, 0.523, 0.037, red, 0.132)
    }
    b.box(0, 0.851, d + 0.016, 1.994, 0.065, 0.085, walnut)
    b.box(0, 1.241, d + 0.079, 1.994, 0.078, 0.081, walnut)
    b.box(0, 1.336, d + 0.093, 2.091, 0.077, 0.137, lacquer)
  }
}

const cap = new T.LatheGeometry(
  [
    [0, 0],
    [0.31, 0],
    [0.35, 0.067],
    [0.35, 0.106],
    [0.286, 0.18],
    [0.205, 0.229],
    [0.31, 0.248],
    [0.31, 0.315],
    [0.206, 0.352],
    [0.26, 0.395],
    [0.255, 0.496],
    [0.186, 0.547],
    [0.205, 0.606],
    [0.18, 0.693],
    [0.141, 0.757],
    [0.147, 0.84],
    [0.17, 0.92],
    [0.171, 0.988],
    [0, 0.988],
  ].map(([x, y]) => new T.Vector2(x, y)),
  24,
)
const hexagon = new T.CylinderGeometry(1, 1, 1, 6, 1, false, pi / 6)
function balustrades(b: Batch) {
  for (const s of [-1, 1]) {
    const x = s * 3.607,
      z = 0.27
    b.box(x, 0.276, z, 2.156, 0.3, 0.32, limestone, 0, 0, 0, '#a69d8d')
    b.box(x, 0.662, z, 2.144, 0.47, 0.19, limestone, 0, 0, 0, '#c3c2a5')
    b.box(x, 0.949, z, 2.144, 0.102, 0.241, limestone, 0, 0, 0, '#a9aa95')
    b.box(x, 1.189, z, 2.143, 0.142, 0.229, limestone, 0, 0, 0, '#b2b3a2')
    for (const u of [-0.965, 0.965]) {
      b.box(x + u, 0.717, z, 0.242, 1.173, 0.248, limestone, 0, 0, 0, '#b0aa91')
      b.box(x + u, 1.292, z, 0.269, 0.089, 0.277, limestone)
      b.box(x + u, 1.437, z, 0.213, 0.201, 0.214, limestone, 0, 0, 0, '#a29f8f')
    }
    for (const u of [-0.449, 0.449]) {
      const point = (i: number): P => [
        x + u + Math.cos((i * pi) / 4) * 0.313,
        0.658 + Math.sin((i * pi) / 4) * 0.129,
        z + 0.116,
      ]
      for (let j = 0; j < 8; j++) rail(b, point(j), point(j + 1), 0.035, '#8e8b79')
    }
  }
}

export const huoran: Landmark = {
  w: 9.4,
  d: 8.2,
  h: 7.32,
  boxes,
  rotated,
  build(b) {
    b.add(hexagon, 0, 0.127, 0, 2.949, 0.187, 2.949, limestone, 0, 0, 0, new T.Color('#b9aea1'))
    b.add(hexagon, 0, 0.243, 0, 2.947, 0.046, 2.947, limestone)
    b.ao(0, 0, 7.87, 6.452, 0.269)
    const base = b.parent.clone()
    for (let i = 0; i < 6; i++) {
      b.parent.copy(base).multiply(new T.Matrix4().makeRotationY(i * side))
      timberBay(b, i)
      hood(b)
      b.ground(0.725, 0.273, 1.256, 0.012, 2.897, '#746f69', 0, pi / 6)
    }
    b.parent.copy(base)
    b.add(cap, 0, peak - 0.025, 0, 1, 1, 1, '#684a38')
    for (let i = 0; i < 3; i++) b.pole(0, 6.46 + i * 0.16, 0, 0.608 - i * 0.07, 0.024, copper)
    b.pole(0, 5.73, 0, 0.029, 0.73, walnut)
    b.pole(0, 5.376, 0, 0.51, 0.087, red)
    b.pole(0, 5.321, 0, 0.398, 0.045, light)
    balustrades(b)
  },
}
