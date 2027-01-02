import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, leaves, light, rng, surface } from '../world/materials'
import { tau, type as lettering } from './landmarkShapes'
import { horse } from './wenfengHorse'
import { fountain, wetFinish } from './wenfengWater'

const disc = new T.CircleGeometry(0.5, 128)
const shaft = new T.CylinderGeometry(0.41, 0.5, 1, 24)
const bowl = new T.LatheGeometry(
  [
    [0, 0],
    [0.22, 0],
    [0.25, 0.09],
    [0.4, 0.15],
    [0.54, 0.3],
    [0.58, 0.4],
    [0.6, 0.42],
    [0.6, 0.48],
    [0.5, 0.48],
    [0.4, 0.26],
    [0, 0.26],
  ].map(([x, y]) => new T.Vector2(x, y)),
  24,
)
const limestone = surface('#b6aea4', 'wall')
const pool = surface('#568384', 'grass')
pool.roughness = 0.18
pool.bumpScale = 0.009
wetFinish(pool, true)
const florets = new T.IcosahedronGeometry(0.5, 0)
const ash = '#535252',
  granite = '#827970',
  edge = '#d6ccbd'
let medallion: T.MeshStandardMaterial

// Two concentric drainage grilles, a flower of overlapping pointed petals and
// short radial inlays. Draw in metres so the nozzles align with the grilles.
function pavement() {
  if (medallion) return medallion
  const r = rng(8071)
  const size = 2048
  const map = canvas(size, size, (g) => {
    g.translate(size / 2, size / 2)
    g.scale(size / 64, size / 64)
    g.fillStyle = '#adaea9'
    g.fillRect(-32, -32, 64, 64)
    const ring = (radius: number, width: number, colour: string) => {
      g.beginPath()
      g.strokeStyle = colour
      g.lineWidth = width
      g.arc(0, 0, radius, 0, tau)
      g.stroke()
    }
    ring(31.64, 0.72, '#8b8880')
    ring(26.94, 8.7, '#9fa2a0')
    for (let j = 0; j < 12; j++) {
      g.rotate(tau / 12)
      g.fillStyle = '#c0bcb4'
      g.fillRect(-0.429, 20, 0.858, 12)
      g.beginPath()
      g.moveTo(0, 32)
      g.lineTo(-2.6, 21.6)
      g.lineTo(2.6, 21.6)
      g.closePath()
      g.strokeStyle = '#c0bcb4'
      g.lineWidth = 0.43
      g.stroke()
    }
    ring(19.05, 7.57, '#ccc5b8')
    ring(15.9, 5.8, '#cdc8be')
    ring(21.46, 0.107, '#a19e99')
    ring(22.8, 0.371, '#b1a99e')
    ring(22.35, 0.089, '#898680')
    g.fillStyle = '#dad5c8'
    g.beginPath()
    g.arc(0, 0, 13, 0, tau)
    g.fill()
    for (let i = -28; i < 28; i++)
      for (let j = -28; j < 28; j++) {
        g.fillStyle = r() < 0.5 ? '#fff1' : '#49412e0e'
        g.fillRect(i * 1.154, j * 1.154, 1.154, 1.154)
        g.strokeStyle = '#655e534f'
        g.lineWidth = 0.023
        g.strokeRect(i * 1.154, j * 1.154, 1.154, 1.154)
      }
    const wet = g.createRadialGradient(0, 0, 0.85, 0, 0, 6.7)
    wet.addColorStop(0, '#3a52558a')
    wet.addColorStop(0.7, '#43525051')
    wet.addColorStop(1, '#485e5e00')
    g.fillStyle = wet
    g.fillRect(-7, -7, 14, 14)
    ring(12.64, 0.72, '#aba59c')
    ring(12.28, 0.19, '#71665b')
    ring(12.92, 0.095, '#6b6e6b')
    for (let j = 0; j < 12; j++) {
      g.rotate(tau / 12)
      g.beginPath()
      g.moveTo(-1.13, 4.15)
      g.bezierCurveTo(-5.16, 6.73, -3.38, 9.87, 0, 12.27)
      g.bezierCurveTo(3.38, 9.87, 5.16, 6.73, 1.13, 4.15)
      g.fillStyle = '#f6f5e728'
      g.fill()
      g.strokeStyle = '#555551'
      g.lineJoin = 'round'
      g.lineWidth = 0.225
      g.stroke()
      g.fillStyle = '#595852'
      g.fillRect(-0.218, 6.11, 0.436, 3.73)
    }
    for (const radius of [1.87, 4.29]) {
      ring(radius, 0.3, '#878880')
      ring(radius, 0.225, '#383e3b')
      g.setLineDash([0.023, 0.048])
      ring(radius, 0.181, '#979789')
      g.setLineDash([])
    }
    const image = g.getImageData(0, 0, size, size)
    for (let i = 0; i < image.data.length; i += 4) {
      const grey = (r() + r() - 1) * 27
      for (let j = 0; j < 3; j++) image.data[i + j] += grey
    }
    g.putImageData(image, 0, 0)
  })
  medallion = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.013,
    roughness: 0.61,
  })
  wetFinish(medallion, false)
  return medallion
}

export function square(b: Batch) {
  const z = 4.824
  b.add(disc, 0, 0.157, z, 34.4, 34.4, 1, pavement(), -Math.PI / 2, 0, 0, undefined, false)
  fountain(b, z, 34.4 / 64)
  // Narrow drain slats follow the diagram in the stone texture, with a
  // shallow metal border and a free gap at each of the 20 nozzles.
  for (const [r, n] of [
    [(1.87 * 34.4) / 64, 8],
    [(4.29 * 34.4) / 64, 12],
  ]) {
    const gaps = n === 8 ? 15 : 23
    const count = n * gaps
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count
      if (i % gaps < 2 || i % gaps === gaps - 1) continue
      b.box(Math.sin(a) * r, 0.16, z + Math.cos(a) * r, 0.022, 0.007, 0.113, '#848783', 0, a)
    }
  }
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24,
      x = 13.56 * Math.sin(a),
      dz = z + 13.56 * Math.cos(a)
    b.pole(x, 0.16, dz, 0.215, 0.023, ash)
    b.pole(x, 0.175, dz, 0.129, 0.014, light)
  }
  const at = -12.4
  b.ao(0, at, 10.29, 8.2, 0.169)
  for (let j = 0; j < 3; j++) {
    b.box(
      0,
      0.214 + 0.157 * j,
      at,
      5.52 - 0.45 * j,
      0.157,
      4.33 - 0.46 * j,
      j === 1 ? granite : limestone,
    )
    b.box(0, 0.284 + 0.157 * j, at, 5.54 - 0.45 * j, 0.023, 4.35 - 0.46 * j, edge)
  }
  b.box(0, 0.622, at, 4.13, 0.086, 3.019, ash)
  horse(b, at)
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const x = 1.686 * side,
        dz = at + 1.199 * end
      b.pole(x, 0.692, dz, 0.259, 0.065, '#35312c')
      b.pole(x, 0.729, dz, 0.188, 0.021, light)
    }
  b.box(0, 0.478, -10.49, 2.659, 0.603, 0.559, surface('#443f3b', 'wall'))
  for (const s of [-1, 1]) {
    b.box(0, 0.48 + s * 0.258, -10.202, 2.573, 0.013, 0.02, '#ba9765')
    b.box(1.282 * s, 0.48, -10.202, 0.014, 0.513, 0.02, '#ba9765')
    for (const j of [-1, 1])
      b.pole(s * 1.211, 0.48 + 0.19 * j, -10.194, 0.042, 0.027, '#b89666', Math.PI / 2)
  }
  b.panel(0, 0.474, -10.199, 2.292, 0.442, lettering('文 峰 广 场', '#f2d99e'))

  // Low retaining walls and a two-stage pool along the back approach.
  for (let i = 0; i < 2; i++) {
    const z = -16.75 - 4.37 * i,
      h = 0.75 - 0.257 * i
    b.box(0, h / 2, z, 5.1, h, 4.415, granite)
    b.ground(0, h + 0.016, z, 4.84, 4.31, pool, 3.52)
    for (const s of [-1, 1]) {
      b.box(2.537 * s, h * 0.54, z, 0.29, h + 0.13, 4.454, limestone)
      b.box(2.537 * s, h + 0.132, z, 0.36, 0.076, 4.482, edge)
      for (let j = 0; j < 5; j++) {
        const y = h - 0.039 * j
        b.box(s * 3.687, y * 0.5, z - 1.75 + j * 0.876, 1.96, y, 0.875, limestone)
        b.box(s * 3.687, y, z - 1.35 + j * 0.876, 1.96, 0.027, 0.103, edge)
      }
    }
  }
  for (const z of [-14.6, -18.94, -23.31]) {
    const h = z < -20 ? 0.581 : 0.83
    b.box(0, h * 0.5, z, 5.22, h, 0.243, limestone)
    b.box(0, h, z, 5.265, 0.05, 0.297, edge)
    for (const s of [-1, 1]) flower(b, s * 2.54, z, h + 0.075)
  }
}

function flower(b: Batch, x: number, z: number, y: number) {
  b.add(bowl, x, y, z, 1, 1, 1, limestone)
  b.pole(x, y + 0.463, z, 1.217, 0.056, '#d9c8ab')
  b.sphere(x, y + 0.524, z, 1.091, 0.364, 1.094, '#526338')
  const random = rng(x * 217 + z)
  for (let j = 0; j < 22; j++) {
    const a = 2.409 * j,
      radius = Math.sqrt(random()) * 0.564
    const px = x + Math.cos(a) * radius,
      pz = z + Math.sin(a) * radius
    const py = y + 0.715 - 0.344 * radius + random() * 0.114
    b.panel(px, py, pz, 0.414, 0.251, leaves, a, random() * 1.92, j % 3 ? '#617730' : '#983524')
    b.add(
      florets,
      px,
      py + 0.033,
      pz,
      0.169,
      0.112,
      0.168,
      j % 5 ? '#c45440' : '#ffc157',
      0,
      a,
      random() * 0.6,
    )
  }
}

export function post(b: Batch, x: number, z: number, h: number, tall: boolean) {
  b.ao(x, z, 2.73, 2.73, 0.167)
  b.box(x, 0.243, z, 1.218, 0.218, 1.218, granite)
  b.box(x, 0.401, z, 1.083, 0.119, 1.083, edge)
  if (tall) {
    b.add(shaft, x, h * 0.5 + 0.164, z, 1.134, h - 0.623, 1.134, limestone)
    for (let j = 0; j < 9; j++) {
      const a = (tau * j) / 9
      b.box(
        x + Math.cos(a) * 0.529,
        h / 2,
        z + Math.sin(a) * 0.529,
        0.064,
        h - 0.969,
        0.048,
        granite,
        0,
        -a,
        0.019,
      )
    }
    for (const y of [0.58, 0.695, h - 0.45, h - 0.324]) b.pole(x, y, z, 1.216, 0.091, granite)
    b.pole(x, h - 0.184, z, 1.371, 0.165, limestone)
    b.pole(x, h - 0.067, z, 1.457, 0.088, edge)
  } else {
    b.box(x, h * 0.5 + 0.121, z, 0.819, h - 0.523, 0.819, limestone)
    for (const s of [-1, 1]) {
      b.box(x, h * 0.5 + 0.184, z + s * 0.418, 0.522, h - 1.07, 0.023, granite)
      b.box(x, h * 0.5 + 0.184, z + s * 0.44, 0.424, h - 1.164, 0.019, '#a6a198')
    }
    b.box(x, h - 0.174, z, 0.957, 0.181, 0.957, granite)
    b.box(x, h - 0.057, z, 1.11, 0.112, 1.11, edge)
  }
  flower(b, x, z, h)
}
