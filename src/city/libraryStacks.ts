import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, rng, light, sign } from '../world/materials'
import { rail } from './landmarkShapes'

const honey = '#bd9060',
  edge = '#976441',
  label = '#306550'
const leaf = new T.BufferGeometry()
leaf.setAttribute(
  'position',
  new T.Float32BufferAttribute(
    [
      0, 0, 0, -0.38, 0.033, 0.19, -0.356, -0.115, 0.54, 0, -0.242, 1, 0.356, -0.115, 0.54, 0.38, 0.033,
      0.19, 0, 0.061, 0.433,
    ],
    3,
  ),
)
leaf.setIndex([0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0, 6])
leaf.computeVertexNormals()
const foliage = new T.MeshStandardMaterial({ side: T.DoubleSide })

export function pothos(b: Batch, x: number, y: number, z: number, size: number) {
  b.pole(x, y + 0.378 * size, z, size * 0.704, size * 0.731, '#eeeae1')
  b.pole(x, y + 0.719 * size, z, size * 0.814, size * 0.101, '#fff6e1')
  b.pole(x, y + 0.773 * size, z, size * 0.731, 0.018, '#443526')
  for (let i = 0; i < 23; i++) {
    const a = i * 2.39,
      k = size * (0.459 + 0.192 * (0.5 + 0.5 * Math.sin(i)))
    const spread = size * (i % 2 ? 0.271 : 0.104),
      h = (i % 2 ? 1.069 : 1.243) * size
    const tx = x + spread * Math.sin(a),
      tz = z + spread * Math.cos(a)
    if (i % 3 === 0) rail(b, [x, y + 0.711 * size, z], [tx, y + h, tz], size * 0.032, '#437039')
    b.add(
      leaf,
      tx,
      y + h,
      tz,
      k,
      k,
      k,
      foliage,
      (i % 3) * 0.42 - 0.503,
      a,
      i * 0.252,
      new T.Color(['#568036', '#789b42', '#456929', '#517b38'][i % 4]),
    )
  }
}
const spines = Array.from({ length: 3 }, (_, i) => {
  const map = canvas(1536, 640, (g) => {
    const r = rng(5671 + i * 547)
    const palette = [
      '#f4ecd4',
      '#efdabe',
      '#926e56',
      '#517b89',
      '#b66b45',
      '#ddd4bd',
      '#659180',
      '#b1baa4',
      '#5c5460',
      '#e8e1d2',
    ]
    g.fillStyle = '#f6dfae'
    g.fillRect(0, 0, 1536, 640)
    for (let row = 0; row < 6; row++) {
      const y = row * 107
      const grad = g.createLinearGradient(0, y, 0, y + 106)
      grad.addColorStop(0, '#b37c49')
      grad.addColorStop(0.116, '#fff4ce')
      grad.addColorStop(0.672, '#f8deaa')
      grad.addColorStop(1, '#c59a66')
      g.fillStyle = grad
      g.fillRect(0, y, 1536, 107)
      for (let j = 0; j < 3; j++) {
        const edge = j * 512 + 471 - r() * 137
        for (let x = 512 * j + 17 + r() * 47; x < edge;) {
          const h = 59 + r() * 42,
            w = 10 + r() * 23
          g.save()
          g.translate(x, y + 106)
          if (x + w >= edge) g.rotate(0.191)
          g.fillStyle = palette[Math.floor(10 * r())]
          g.fillRect(0, -h, w - 1, h)
          g.fillStyle = '#38211646'
          g.fillRect(1, -h, 3, h)
          g.fillStyle = '#fff7e1'
          g.fillRect(0, -17, w - 1, 13)
          g.fillStyle = '#41373498'
          g.fillRect(1, -14, w * 0.784, 4)
          for (let k = 0; k < 6; k++) g.fillRect(w * 0.34, -h + 8 + k * 6, w * 0.252, 4)
          g.restore()
          x += w
        }
      }
    }
  })
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#fff5db',
    emissiveIntensity: 0.364,
  })
})
// The 2018 ground-floor photograph shows a honey-coloured backlit wall,
// faceted shelf ends, narrow green labels, and plants in the upper niches.
export function litShelf(b: Batch, w: number, d: number, h: number, index: number, title: string) {
  const face = d * 0.5
  b.box(0, h * 0.5, 0, w, h, d - 0.117, honey)
  b.panel(0, h * 0.5, face - 0.048, w - 0.092, h - 0.116, spines[index % 3])
  for (let i = 0; i <= 6; i++) {
    const y = 0.057 + (i * (h - 0.114)) / 6
    b.box(0, y, 0.018, w + 0.018, 0.041, d, edge)
    if (i > 0) b.box(0, y - 0.029, face - 0.031, w - 0.078, 0.011, 0.027, light)
  }
  for (const s of [-1, 1]) {
    b.box(s * (w * 0.5 - 0.028), h * 0.5, 0, 0.056, h, d, honey)
    let x = s * (w / 6)
    for (let j = 0; j < 3; j++) {
      const next = s * (w / 6 + (j % 2 ? -0.104 : 0.116))
      b.box(
        (x + next) * 0.5,
        (h * (j + 0.5)) / 3,
        0.027,
        0.062,
        Math.hypot(h / 3, next - x),
        d + 0.063,
        honey,
        0,
        0,
        -Math.atan2(next - x, h / 3),
      )
      x = next
    }
  }
  b.box(0, h + 0.021, 0.015, w + 0.057, 0.073, d + 0.071, honey)
  b.box(-w * 0.5 + 0.438, h * 0.709, face + 0.026, 0.789, 0.193, 0.037, edge)
  b.panel(-w * 0.5 + 0.438, h * 0.709, face + 0.047, 0.767, 0.172, sign(title, '#fff6e8', label, 4.44))
  b.box(-w * 0.5 + 0.438, h * 0.605, face + 0.023, 0.79, 0.027, 0.029, label)
  if (index % 2 === 0) pothos(b, w * 0.245, h + 0.062, 0, 0.214)
}
