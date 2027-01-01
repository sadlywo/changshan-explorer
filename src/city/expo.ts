import * as T from 'three'
import { Batch } from '../world/batch'
import { light, night, canvas, rng, tile, grass, surface, glass } from '../world/materials'
import { type Landmark, type LocalBox, type P, rail } from './landmarkShapes'
import { expoBoxes, flower, expoWings, entryAxes } from './expoLeaves'
import { Sheets } from './expoSkin'

const { blocks, rotated } = expoBoxes()
const pale = '#d9d5cb',
  slate = '#555f5e',
  cedar = '#816247',
  charcoal = '#263e47',
  silver = '#b1b9ba'
const planters: LocalBox[] = []
for (const side of [-1, 1]) {
  for (const x of [19, 42.8, 66.6]) planters.push([side * x, 64, 19, 6.4, 1])
  for (const x of [27, 52, 70]) planters.push([side * x, -66, 13.5, 4.6, 1])
}
const poles: [number, number][] = []
for (const side of [-1, 1]) {
  for (const x of [26.8, 56.2, 77.5]) poles.push([side * x, 59.3])
  for (const z of [-39, -18, 18, 39]) poles.push([side * 79, z])
}
blocks.push(...planters, [14.4, 54, 15, 0.69, 2.35])
for (const [x, z] of poles) blocks.push([x, z, 0.29, 0.29, 6.4])
// Queue islands with wide passages between them and the paved central axis.
for (const side of [-1, 1]) blocks.push([side * 14.6, 32.6, 12.4, 4, 1.08])

function lettering(title: string, sub: string) {
  const map = canvas(2048, 256, (g) => {
    g.fillStyle = '#233a44'
    g.fillRect(0, 0, 2048, 256)
    g.save()
    g.translate(117, 119)
    g.fillStyle = '#efce83'
    for (let i = 0; i < 5; i++) {
      g.beginPath()
      g.ellipse(0, -50, 20, 42, 0.28, 0, Math.PI * 2)
      g.fill()
      g.rotate(Math.PI * 0.4)
    }
    g.restore()
    g.fillStyle = '#f3eccf'
    g.textAlign = 'center'
    g.font = 'bold 134px "KaiTi", "Microsoft YaHei",serif'
    g.fillText(title.split('').join(' '), 1120, 157, 1720)
    g.fillStyle = '#dfc686'
    g.font = 'bold 35px Georgia,serif'
    g.fillText(sub.split('').join(' '), 1120, 221, 1722)
  })
  const m = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#ffe5b2',
    emissiveIntensity: 0.048,
  })
  night.push(m)
  return m
}

// Graphic created for the game, without any claim about an actual exhibition.
function calendar() {
  const map = canvas(448, 768, (g) => {
    g.fillStyle = '#f5e9c7'
    g.fillRect(0, 0, 448, 768)
    g.fillStyle = '#d88136'
    g.beginPath()
    g.arc(293, 303, 91, 0, Math.PI * 2)
    g.fill()
    for (let i = 0; i < 5; i++) {
      g.fillStyle = ['#abbdac', '#729f99', '#456f6c', '#2c5355', '#193d43'][i]
      g.beginPath()
      g.moveTo(0, 720)
      for (let j = 0; j < 460; j += 8) {
        const y =
          318 +
          54 * i +
          Math.sin(j * 0.017 - i * 5) * 53 +
          Math.cos(j * 0.055 + i * 9) * 18 +
          Math.sin(j * 0.09 + i) * 5
        g.lineTo(j, y)
      }
      g.lineTo(460, 768)
      g.lineTo(0, 768)
      g.fill()
    }
    g.fillStyle = '#203d3a'
    g.textAlign = 'center'
    g.font = 'bold 81px KaiTi,serif'
    g.fillText('宋 诗 之 河', 224, 109, 371)
    g.font = 'bold 27px Georgia,serif'
    g.fillText('C H A N G S H A N', 224, 167)
    g.fillStyle = '#f5e9c7'
    g.font = '32px KaiTi,serif'
    g.fillText('常山港  ·  山水长卷', 224, 677)
    g.fillRect(88, 704, 272, 2)
  })
  const m = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#ffe5b2',
    emissiveIntensity: 0.04,
  })
  night.push(m)
  return m
}

function plaza(b: Batch) {
  b.ground(0, 0.125, 0, 169.7, 147.7, tile, 10)
  const granite = surface('#c8cbc9', 'tile', 10)
  for (const [x, z, w, d] of [
    [0, 0, 12, 147],
    [0, 1.45, 169, 8.2],
  ]) {
    b.ground(x, w === 12 ? 0.129 : 0.131, z, w, d, granite, 11.67)
  }
  const strips = new Sheets()
  for (let j = 0; j < 96; j++) {
    const p = (a: number, r: number): P => [
      r * Math.sin((a * Math.PI) / 48),
      0.139,
      1.5 + r * Math.cos((a * Math.PI) / 48),
    ]
    for (const [r, w] of [
      [3.1, 0.12],
      [7.19, 0.33],
      [8.08, 0.089],
      [15.54, 0.31],
      [18.25, 0.18],
      [18.92, 0.08],
    ]) {
      strips.quad(p(j, r), p(j + 1, r), p(j + 1, r + w), p(j, r + w), slate)
    }
    if (j % 3 === 0)
      strips.quad(p(j, 8.08), p(j + 0.074, 8.08), p(j + 0.041, 15.54), p(j, 15.54), '#777872')
  }
  for (const { angle } of expoWings) {
    const at = (a: number, t: number): P => {
      const r = 1.2 + 2.85 * Math.pow(Math.sin(t * Math.PI), 0.78)
      return [r * Math.sin(angle + a * 0.39), 0.14, 1.5 + r * Math.cos(angle + a * 0.39)]
    }
    for (let j = 0; j < 15; j++)
      strips.quad(
        at(-j / 15, j / 15),
        at(-(j + 1) / 15, (j + 1) / 15),
        at((j + 1) / 15, (j + 1) / 15),
        at(j / 15, j / 15),
        '#b89868',
      )
  }
  for (const s of [-1, 1]) {
    for (const x of [5.775, 6.022]) b.box(s * x, 0.137, 0, 0.068, 0.008, 146, slate)
    for (let i = 0; i < 4; i++) {
      const u = 6.36 + i * 0.083
      b.box(s * u, 0.142, 43, 0.039, 0.015, 56, '#c69850')
    }
    // Three folded paving lines angle out of the lobes towards the entrance.
    for (let i = 0; i < 6; i++) {
      const z = 25 + i * 3.83
      const pts: P[] = [
        [6.8 * s, 0.142, z],
        [26 * s, 0.142, z + 10],
        [39 * s, 0.142, z + 13],
        [68 * s, 0.142, z + 13],
      ]
      for (let j = 0; j < pts.length - 1; j++)
        rail(b, pts[j], pts[j + 1], 0.93, i % 2 ? '#8a9296' : '#b9bcbb', 0.016)
    }
    for (let k = 0; k < 3; k++) {
      b.box(
        s * 14.6,
        0.27 + 0.21 * k,
        32.84 - 0.415 * k,
        12.4,
        0.261,
        3.64 - 0.829 * k,
        k === 2 ? '#a7acaa' : pale,
      )
      b.box(s * 14.6, 0.38 + 0.21 * k, 34.64 - 0.829 * k, 12.4, 0.045, 0.054, slate)
    }
    for (let j = 0; j < 7; j++) b.box(s * 14.6, 0.838, 32.805 - 0.095 * j, 11.97, 0.08, 0.083, cedar)
  }
  const paving = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide })
  paving.name = '胡柚花地嵌'
  strips.emit(b, paving)
  b.box(14.4, 1.161, 54, 15, 2.1, 0.63, charcoal)
  b.box(14.4, 0.245, 54, 15.36, 0.26, 0.98, slate)
  b.box(14.4, 2.221, 54, 15.06, 0.056, 0.72, '#d3ba85')
  b.panel(
    14.4,
    1.283,
    54.324,
    14.81,
    1.846,
    lettering('常山县文化旅游博览中心', 'CHANGSHAN CULTURE AND TOURISM EXPO CENTER'),
  )
  b.ao(14.4, 54, 18, 2.57, 0.141)
  // The main forecourt has one entrance on each side of the breezeway.
  const entry = lettering('常山文化博览中心', 'CHANGSHAN   •   MAIN HALL')
  const poster = calendar()
  for (const s of [-1, 1]) {
    const { x: tx, z: tz, a } = entryAxes(s)
    const p = (x: number, z: number) => [
      tx + x * Math.cos(a) + z * Math.sin(a),
      tz - x * Math.sin(a) + z * Math.cos(a),
    ]
    const rect = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      mat: string | T.Material,
    ) => {
      const [X, Z] = p(x, z)
      b.box(X, y, Z, w, h, d, mat, 0, a)
    }
    rect(0, 2.47, -0.446, 8.61, 4.69, 1.48, charcoal)
    rect(0, 4.613, 0.356, 9.38, 0.38, 2.81, pale)
    rect(0, 3.939, 0.418, 8.79, 0.991, 0.24, charcoal)
    const [x, z] = p(0, 0.546)
    b.panel(x, 3.935, z, 8.47, 0.977, entry, a)
    for (let j = -2; j <= 2; j++) rect(1.611 * j, 1.79, 0.348, 1.554, 3.19, 0.073, glass[j % 2 ? 1 : 0])
    for (let j = -2; j <= 3; j++) rect((j - 0.5) * 1.611, 1.787, 0.43, 0.081, 3.195, 0.099, '#a1a7a7')
    rect(0, 1.28, 0.481, 8.195, 0.099, 0.06, '#dbc288')
    for (const dir of [-1, 1]) {
      rect(0.68 * dir, 1.564, 0.56, 0.061, 0.74, 0.064, '#e6d09f')
      rect(0.94 * dir, 1.564, 0.56, 0.061, 0.74, 0.064, '#e6d09f')
      rect(3.24 * dir, 1.838, 0.495, 1.25, 2.046, 0.076, '#94a4a7')
      const [u, v] = p(3.24 * dir, 0.54)
      b.panel(u, 1.838, v, 1.17, 1.968, poster, a)
      rect(dir * 2.42, 2.652, 0.463, 3.19, 0.066, 0.07, silver)
    }
    rect(0, 0.271, 0.47, 8.13, 0.15, 0.095, slate)
    rect(0, 2.652, 0.465, 1.59, 0.066, 0.07, silver)
    rect(0, 2.879, 0.452, 0.36, 0.129, 0.12, charcoal)
    rect(0, 2.879, 0.519, 0.09, 0.053, 0.018, light)
    rect(0, 4.422, 1.76, 9.41, 0.071, 0.099, silver)
    for (let i = -15; i <= 15; i++) rect(0.289 * i, 4.403, 1.032, 0.045, 0.057, 1.331, cedar)
    for (const x of [-3, 0, 3]) rect(x, 4.416, 1.36, 1.61, 0.027, 0.126, light)
  }
}
function edges(b: Batch) {
  const r = rng(69820)
  const foliage = new T.IcosahedronGeometry(0.5, 0)
  for (const [x, z, w, d] of planters) {
    b.box(x, 0.36, z, w, 0.461, d, '#777970')
    b.box(x, 0.615, z, w + 0.12, 0.117, d + 0.127, '#cdcec5')
    b.ground(x, 0.681, z, w - 0.3, d - 0.3, grass, 4.2)
    for (let j = 0; j < 16; j++) {
      const dx = (r() - 0.5) * (w - 1.8),
        dz = (r() - 0.5) * (d - 1.8)
      b.add(
        foliage,
        x + dx,
        0.85,
        z + dz,
        1.4 + r(),
        1.2 * r() + 0.36,
        1.33,
        ['#75893f', '#577746', '#77834a', '#7f533d'][j % 4],
      )
    }
    for (let j = -1; j <= 1; j++) {
      const dx = j * w * 0.291,
        h = 3.31 + r() * 1.8
      b.pole(x + dx, 0.47 + h * 0.5, z, 0.189, h, '#594739')
      for (const v of [-1, 1])
        b.pole(x + dx + v * 0.58, h - 0.33, z, 0.084, 1.95, '#594739', 0, -v * 0.66)
      b.pole(x + dx, 1.192, z, 0.197, 1.006, '#d6d7cd')
      for (let i = 0; i < 7; i++) {
        const a = i * 2.399
        b.add(
          foliage,
          x + dx + Math.sin(a),
          h + r() * 1.7,
          z + Math.cos(a),
          2.84,
          2.46,
          2.24,
          ['#778e41', '#658439', '#53713e'][i % 3],
        )
      }
    }
  }
  for (const [x, z] of poles) {
    b.pole(x, 3.224, z, 0.166, 6.25, slate)
    b.pole(x, 0.683, z, 0.268, 1.13, slate)
    b.pole(x, 6.497, z, 0.846, 0.18, charcoal)
    b.pole(x, 6.359, z, 0.704, 0.117, light)
  }
}

export const expo: Landmark = {
  w: 170,
  d: 148,
  h: 28,
  boxes: blocks,
  rotated,
  build(b) {
    plaza(b)
    flower(b)
    edges(b)
  },
}
