import * as T from 'three'
import { Batch } from '../world/batch'
import { canvas, night, rng, surface, wall } from '../world/materials'
import { lantern, rail, type, type Landmark } from './landmarkShapes'
import { canopy, rotateFace } from './wenchangRoof'
import { courtyard, terraceBoxes } from './wenchangCourt'
import { deck } from './terrace'

const ink = '#332a28',
  beam = '#492924',
  lacquer = '#702d25',
  ochre = '#93613a',
  stone = '#9a9890'
const dark = surface('#514e49', 'wall'),
  wood = surface('#6e3328', 'wall')
const cream = wall.clone()
cream.emissive.set('#634229')
night.push(cream)
function lattice() {
  const r = rng(472)
  const map = canvas(256, 512, (g) => {
    const glass = g.createLinearGradient(0, 0, 24, 512)
    glass.addColorStop(0, '#262022')
    glass.addColorStop(0.43, '#776050')
    glass.addColorStop(1, '#332425')
    g.fillStyle = glass
    g.fillRect(0, 0, 256, 512)
    for (let i = 0; i < 420; i++) {
      g.fillStyle = r() > 0.53 ? '#2914130c' : '#f2d3a60c'
      g.fillRect(r() * 256, r() * 512, 3, 85)
    }
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 4; i++) {
        const x = i * 64,
          y = j * 64
        g.strokeStyle = '#2c1612'
        g.lineWidth = 8
        g.strokeRect(x, y, 64, 64)
        g.strokeStyle = '#8f5941'
        g.lineWidth = 2
        g.strokeRect(x + 3, y + 3, 59, 59)
        g.strokeStyle = '#411e1b'
        g.lineWidth = 6
        g.beginPath()
        g.moveTo(x, y + 32)
        g.lineTo(x + 32, y)
        g.lineTo(x + 64, y + 32)
        g.lineTo(x + 32, y + 64)
        g.closePath()
        g.stroke()
      }
  })
  const mat = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#ffad5a',
    bumpMap: map,
    bumpScale: 0.022,
  })
  night.push(mat)
  return mat
}
const grill = lattice()
function leaf(b: Batch, x: number, y: number, z: number, w: number, h: number, close: boolean) {
  b.box(x, y + h * 0.5, z, w - 0.024, h, 0.12, wood)
  b.panel(x, y + h * 0.612, z + 0.062, w - 0.127, h * 0.664, grill)
  b.box(x, y + 0.156 * h, z + 0.064, w - 0.138, h * 0.184, 0.048, beam)
  if (!close) return
  b.box(x, y + 0.156 * h, z + 0.089, w - 0.226, h * 0.161, 0.018, wood)
  for (const s of [-1, 1]) {
    b.box(x + s * (w * 0.5 - 0.052), y + h * 0.5, z + 0.084, 0.074, h, 0.065, lacquer)
    b.box(x + s * (w * 0.5 - 0.082), y + h * 0.5, z + 0.117, 0.019, h, 0.013, ochre)
  }
  for (const k of [0.049, 0.255, 0.944])
    b.box(x, y + k * h, z + 0.089, w - 0.012, 0.097, 0.079, lacquer)
  b.box(x, y + h * 0.156, z + 0.116, 0.224, 0.224, 0.035, beam, 0, 0, Math.PI / 4)
  b.box(x, y + h * 0.156, z + 0.139, 0.151, 0.151, 0.012, ochre, 0, 0, Math.PI / 4)
}
function dougong(b: Batch, x: number, y: number, z: number) {
  b.box(x, y - 0.43, z, 0.46, 0.315, 0.516, ink)
  for (let i = 0; i < 3; i++) {
    const h = y - 0.292 + i * 0.21,
      k = z + 0.108 + i * 0.174
    b.box(x, h, k, 0.79 + i * 0.42, 0.148, 0.238, beam)
    b.box(x, h + 0.092, k, 0.186, 0.141, 0.78 + i * 0.301, lacquer)
    for (const s of [-1, 1]) b.box(x + s * (0.31 + 0.21 * i), h + 0.073, k, 0.167, 0.149, 0.246, ochre)
  }
  b.box(x, y - 0.39, z + 0.365, 0.156, 0.162, 1.54, beam, 0.436)
  b.box(x, y - 0.686, z + 1.036, 0.117, 0.112, 0.044, '#bf9f60', 0.436)
}
function balcony(b: Batch, y: number, r: number, detail: boolean) {
  b.box(0, y - 0.233, 0, r * 2 + 0.22, 0.48, r * 2 + 0.22, beam)
  b.box(0, y - 0.373, 0, r * 2 + 0.264, 0.124, r * 2 + 0.264, ink)
  rotateFace(b, () => {
    const n = 12,
      w = (2 * r) / n
    b.box(0, y - 0.13, r, 2 * r + 0.324, 0.053, 0.312, ochre)
    b.box(0, y + 0.954, r, 2 * r + 0.398, 0.129, 0.114, lacquer)
    b.box(0, y + 0.327, r, 2 * r, 0.15, 0.108, beam)
    for (let i = 0; i < n; i++) {
      const x = -r + i * w
      b.box(x, y + 0.61, r, 0.114, 1.269, 0.117, ink)
      if (!detail) continue
      b.sphere(x, y + 1.253, r, 0.128, 0.153, 0.128, ochre)
      for (let j = 1; j <= 4; j++) b.box(x + (w * j) / 5, y + 0.598, r, 0.048, 0.595, 0.053, beam)
      b.box(x + w * 0.5, y + 0.736, r, w - 0.063, 0.058, 0.071, beam)
      b.box(x, y - 0.48, r - 0.412, 0.202, 0.192, 1.21, lacquer)
    }
  })
}

// The pale lower drum, two intermediate galleries and the upper lookout have
// different bay widths and floor heights. They are not copies of a single storey.
function gallery(
  b: Batch,
  y: number,
  top: number,
  r: number,
  n: number,
  detail: boolean,
  white = false,
) {
  const h = top - y,
    w = (r * 2) / n
  b.box(0, y + h / 2, 0, 2 * r, h, 2 * r, white ? cream : beam)
  rotateFace(b, () => {
    b.box(0, top - 0.64, r + 0.11, 2 * r + 0.326, 0.332, 0.286, ink)
    b.box(0, top - 0.852, r + 0.19, 2 * r, 0.081, 0.161, ochre)
    b.box(0, top - 0.405, r + 0.348, 2 * r + 0.833, 0.117, 0.442, beam)
    b.box(0, y + 0.21, r + 0.112, 2 * r, 0.378, 0.12, ink)
    for (let k = 0; k < n; k++) {
      const x = k * w - r
      b.pole(x, y + h / 2, r + 0.163, 0.287, h, white ? ink : lacquer)
      if (detail) dougong(b, x, top - 0.354, r + 0.153)
      const width = w - (white ? 0.489 : 0.315)
      b.box(x + w / 2, y + h * 0.465, r + 0.093, width, h * 0.737, 0.145, beam)
      if (detail) {
        const panes = w > 3.9 ? 6 : 4
        for (let j = 0; j < panes; j++)
          leaf(
            b,
            x + (w - width) * 0.5 + ((j + 0.5) * width) / panes,
            y + 0.378,
            r + 0.16,
            width / panes,
            h - 0.97,
            false,
          )
      } else b.panel(x + w / 2, y + h * 0.54, r + 0.171, width - 0.2, h * 0.564, grill)
    }
  })
}
function entry(b: Batch, detail: boolean) {
  b.box(0, 3.68, 0, 15.5, 7.36, 15.5, cream)
  b.box(0, 1.683, 0, 15.57, 3.366, 15.57, dark)
  b.box(0, 0.26, 0, 15.963, 0.52, 15.963, stone)
  b.box(0, 3.39, 0, 15.875, 0.19, 15.875, ink)
  rotateFace(b, (face) => {
    b.box(0, 6.393, 7.829, 16.046, 0.33, 0.201, ink)
    for (const x of [-7.75, -3.06, 3.06, 7.75]) {
      b.pole(x, 3.545, 7.86, 0.456, 7.09, ink)
      b.pole(x, 0.395, 7.86, 0.677, 0.79, stone)
      b.pole(x, 0.798, 7.86, 0.548, 0.113, '#797970')
      if (detail) dougong(b, x, 6.667, 7.936)
    }
    if (face !== 0) {
      for (const x of [-5.45, 5.45, 0]) {
        b.box(x, 1.872, 7.839, 2.085, 1.968, 0.216, beam)
        b.panel(x, 1.872, 7.951, 1.824, 1.733, grill)
        b.box(x, 2.906, 7.934, 2.399, 0.13, 0.408, ink)
        for (let k = -3; k <= 3; k++) b.box(x + k * 0.249, 1.863, 7.977, 0.061, 1.761, 0.066, lacquer)
      }
    }
  })
  // Recessed red doors under the entrance porch.
  b.box(0, 2.525, 7.945, 5.872, 5.036, 0.359, '#251912')
  if (detail) {
    for (let i = -2; i <= 2; i++) {
      b.panel(i * 1.048, 4.185, 8.145, 1.005, 0.608, grill)
      b.box(i * 1.048 + 0.51, 4.21, 8.159, 0.072, 0.718, 0.119, lacquer)
    }
    for (const y of [3.764, 4.577]) {
      b.box(0, y, 8.127, 5.47, 0.173, 0.279, wood)
      b.box(0, y - 0.041, 8.279, 5.463, 0.021, 0.036, ochre)
    }
  }
  for (let i = 0; i < 6; i++) leaf(b, (i - 2.5) * 0.863, 0.171, 8.178, 0.863, 3.53, detail)
  for (const s of [-1, 1]) {
    const x = s * 2.827
    b.pole(x, 2.315, 10.65, 0.462, 4.63, lacquer)
    b.pole(x, 0.204, 10.65, 0.766, 0.411, stone)
    b.pole(x, 0.45, 10.65, 0.611, 0.14, '#beb8a6')
    b.pole(x, 0.577, 10.65, 0.471, 0.095, ochre)
    b.ao(x, 10.65, 2, 2, 0.044)
    b.box(x, 4.173, 9.26, 0.411, 0.342, 3.679, beam)
    rail(b, [x, 3.051, 10.65], [x - s * 0.915, 4.142, 10.65], 0.16, lacquer)
    if (detail) {
      dougong(b, x, 4.611, 10.65)
      lantern(b, s * 2.15, 3.4, 10.64, 0.485)
      b.pole(0.162 * s, 1.246, 8.329, 0.146, 0.039, '#bd965a', Math.PI / 2)
      b.pole(0.162 * s, 1.135, 8.37, 0.027, 0.191, '#ad8351')
    }
  }
  b.box(0, 4.277, 10.65, 6.76, 0.571, 0.475, beam)
  b.box(0, 4.061, 10.66, 6.84, 0.056, 0.503, ochre)
  b.box(0, 4.22, 10.942, 2.749, 0.958, 0.093, '#b08750')
  b.box(0, 4.22, 11.005, 2.626, 0.828, 0.053, '#232421')
  b.panel(0, 4.221, 11.038, 2.426, 0.783, type('文 昌 阁', '#f9d686'))
  const base = b.parent.clone()
  b.parent.multiply(new T.Matrix4().makeTranslation(0, 0, 8.235))
  canopy(b, 5.025, 4.263, 0.06, 1.907, 0.68, detail)
  b.parent.copy(base)
}

// Side pavilion visible just above the white terrace in the hill-side view.
function wing(b: Batch, detail: boolean) {
  const base = b.parent.clone()
  b.parent.multiply(new T.Matrix4().makeTranslation(13.96, 0, 4.677))
  b.box(0, 0.156, 0, 7.72, 0.312, 7.71, stone)
  b.box(0, 0.322, 0, 7.455, 0.114, 7.45, '#d4cbbc')
  b.box(0, 1.846, 0, 6.94, 2.964, 6.94, cream)
  b.box(0, 0.612, 0, 7.126, 0.491, 7.121, dark)
  rotateFace(b, (face) => {
    for (const x of [-3.48, -1.304, 1.304]) {
      b.pole(x, 1.829, 3.52, 0.21, 3.09, ink)
      b.pole(x, 0.564, 3.52, 0.351, 0.394, stone)
      if (detail) dougong(b, x, 3.175, 3.358)
    }
    for (const x of [-2.354, 2.354]) {
      b.box(x, 1.787, 3.482, 1.578, 1.714, 0.114, beam)
      b.panel(x, 1.787, 3.544, 1.397, 1.478, grill)
      b.box(x, 0.923, 3.53, 1.745, 0.135, 0.394, stone)
    }
    if (face % 2 === 0) {
      for (let i = 0; i < 4; i++) leaf(b, (i - 1.5) * 0.587, 0.389, 3.558, 0.587, 2.241, detail)
    }
    b.box(0, 2.893, 3.591, 7.831, 0.267, 0.297, beam)
  })
  b.box(0, 4.915, 0, 5.84, 3.225, 5.84, ink)
  for (const [y, r, t, h, l] of [
    [3.57, 4.895, 2.797, 1.235, 0.775],
    [5.042, 4.211, 2.621, 1.179, 0.686],
    [6.51, 3.576, 0.045, 1.677, 0.655],
  ]) {
    canopy(b, y, r, t, h, l, detail)
    b.box(0, y - 0.11, 0, r * 1.601, 0.15, r * 1.601, beam)
  }
  b.pole(0, 8.211, 0, 0.205, 0.36, ink)
  b.sphere(0, 8.414, 0, 0.172, 0.189, 0.172, ochre)
  b.ao(0, 0, 12, 12, 0.033)
  b.parent.copy(base)
}
function finial(b: Batch) {
  const profile = [
    [0.12, 34.32],
    [0.718, 34.61],
    [0.436, 34.85],
    [0.362, 35.04],
    [0.66, 35.164],
    [0.928, 35.571],
    [1, 35.907],
    [0.953, 36.276],
    [0.678, 36.673],
    [0.448, 36.796],
    [0.471, 37.72],
  ]
  for (let i = 0; i < 7; i++) {
    const y = 37.75 + i * 0.384,
      r = 0.827 - i * 0.032
    profile.push([r - 0.12, y], [r, y + 0.125], [r - 0.037, y + 0.206], [r - 0.277, y + 0.314])
  }
  profile.push(
    [0.346, 40.57],
    [0.483, 40.834],
    [0.471, 41.123],
    [0.182, 41.463],
    [0.053, 42.401],
    [0, 42.5],
  )
  const geo = new T.LatheGeometry(
    profile.map(([x, y]) => new T.Vector2(x, y)),
    36,
  )
  const gold = new T.MeshStandardMaterial({
    color: '#edc55c',
    metalness: 0.32,
    roughness: 0.356,
    emissive: '#59380d',
  })
  night.push(gold)
  b.add(geo, 0, 0, 0, 1, 1, 1, gold)
}
function build(detail: boolean) {
  const out = new T.Group(),
    b = new Batch(out)
  courtyard(b, detail)
  b.place(0, deck, 0)
  entry(b, detail)
  wing(b, detail)
  balcony(b, 7.29, 9.37, detail)
  gallery(b, 7.29, 11.92, 7.85, 5, detail)
  canopy(b, 11.92, 10.44, 6.95, 1.79, 1.08, detail)
  gallery(b, 13.29, 17.68, 7.04, 5, detail)
  balcony(b, 13.68, 8.523, detail)
  canopy(b, 17.68, 9.379, 6.092, 1.64, 1.04, detail)
  gallery(b, 19.052, 23.496, 6.115, 3, detail)
  canopy(b, 23.496, 8.694, 5.235, 1.756, 1.052, detail)
  gallery(b, 24.989, 30.824, 5.324, 3, detail, true)
  balcony(b, 26.297, 6.953, detail)
  canopy(b, 30.824, 7.581, 0.039, 3.799, 1.189, detail)
  finial(b)
  b.finish()
  return out
}
export const wenchang: Landmark = {
  w: 48,
  d: 48,
  h: deck + 42.5,
  boxes: [
    ...terraceBoxes,
    [13.96, 4.677, 7.72, 7.71, deck + 8.54],
    [0, 0, 16.16, 16.16, deck + 31],
    [0, 8.18, 5.643, 0.28, deck + 4.8],
    [-2.827, 10.65, 0.78, 0.78, deck + 4.71],
    [2.827, 10.65, 0.78, 0.78, deck + 4.71],
  ],
  build(b) {
    const lod = new T.LOD()
    lod.name = '文昌阁'
    lod.addLevel(build(true), 0)
    lod.addLevel(build(false), 108, 0.1)
    lod.applyMatrix4(b.parent)
    b.group.add(lod)
  },
}
