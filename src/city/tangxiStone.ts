import * as T from 'three'
import { canvas, rng } from '../world/materials'

function finish(map: T.CanvasTexture, bumpScale: number) {
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale,
    roughness: 0.965,
    side: T.DoubleSide,
  })
}

function grain(g: CanvasRenderingContext2D, seed: number) {
  const w = g.canvas.width,
    h = g.canvas.height,
    r = rng(seed)
  for (let i = 0; i < (w * h) / 60; i++) {
    g.fillStyle = r() > 0.55 ? '#ebdebc18' : '#19180f17'
    g.fillRect(w * r(), h * r(), 3 + 12 * r(), 1 + 7 * r())
  }
  const data = g.getImageData(0, 0, w, h)
  for (let i = 0; i < data.data.length; i += 4) {
    const n = (r() + r() - 1) * 46
    for (let j = 0; j < 3; j++) data.data[i + j] += n
  }
  g.putImageData(data, 0, 0)
}

// 16 m of running bond, matching the pier spacing. The upper half remains drier.
export const masonry = finish(
  canvas(1536, 1024, (g) => {
    const r = rng(966),
      w = 1536,
      h = 1024
    g.fillStyle = '#544741'
    g.fillRect(0, 0, w, h)
    const tones = [
      '#8e7061',
      '#a48271',
      '#786963',
      '#967364',
      '#886256',
      '#998274',
      '#94786b',
      '#9f8574',
    ]
    for (let j = 0; j < 28; j++) {
      const count = 13 + Math.floor(6 * r()),
        step = w / count
      const xs = Array.from({ length: count }, (_, i) => (i + 0.12 + 0.42 * r()) * step)
      for (let i = 0; i < count; i++) {
        const start = xs[i],
          end = i < count - 1 ? xs[i + 1] : w + xs[0],
          y = (j * h) / 28
        const colour = tones[Math.floor(r() * tones.length)]
        for (const a of [0, -w]) {
          g.fillStyle = colour
          g.fillRect(a + start + 1, y + 1, end - start - 2, h / 28 - 2)
          g.fillStyle = '#d5cabc5c'
          g.fillRect(a + start + 2, y + 2, end - start - 4, 1.8)
          g.fillStyle = '#382a2757'
          g.fillRect(a + start + 2, y + h / 28 - 4, end - start - 4, 2.8)
        }
      }
    }
    for (let i = 0; i < 219; i++) {
      const x = w * r(),
        y = r() ** 2 * h * 0.69,
        d = 6 + r() * 51
      const col = g.createLinearGradient(x - d, y, x + d, y)
      col.addColorStop(0, '#19180900')
      col.addColorStop(0.5, r() > 0.27 ? '#21190e24' : '#d1c2b22c')
      col.addColorStop(1, '#19180900')
      g.fillStyle = col
      g.fillRect(x - d, y, d * 2, 20 + 360 * r())
    }
    const damp = g.createLinearGradient(0, 0, 0, h)
    for (const [offset, color] of [
      [0, '#2e2b1f88'],
      [0.2, '#39382a22'],
      [0.475, '#4f412811'],
      [0.635, '#ceb5984d'],
      [0.746, '#66633369'],
      [0.79, '#2e3821cd'],
      [1, '#2b291cc9'],
    ] as const)
      damp.addColorStop(offset, color)
    g.fillStyle = damp
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 2400; i++) {
      g.fillStyle = r() < 0.45 ? '#373b2446' : '#74773f59'
      g.fillRect(w * r(), h * (0.731 + (r() + r() - 1) * 0.066), 1 + 11 * r(), 3 + 8 * r())
    }
    grain(g, 1733)
  }),
  0.083,
)

export const sandstone = finish(
  canvas(384, 256, (g) => {
    g.fillStyle = '#b39c8c'
    g.fillRect(0, 0, 384, 256)
    const r = rng(906)
    for (let j = 0; j < 145; j++) {
      g.fillStyle = r() < 0.5 ? '#49352b18' : '#eee3cd18'
      g.fillRect(r() * 384, r() * 256, 56 + r() * 128, 1 + r() * 7)
    }
    grain(g, 334)
  }),
  0.042,
)

export const paving = finish(
  canvas(768, 768, (g) => {
    const r = rng(729)
    g.fillStyle = '#a9a497'
    g.fillRect(0, 0, 768, 768)
    for (let j = 0; j < 3650; j++) {
      g.fillStyle = r() > 0.52 ? '#ddddcc0f' : '#6854450c'
      g.fillRect(768 * r(), 768 * r(), 6 + 23 * r(), 3 + 83 * r())
    }
    for (let j = 0; j < 2; j++) {
      g.fillStyle = '#4b392975'
      g.fillRect(0, j * 384, 768, 2)
      g.fillStyle = '#dcd0bb94'
      g.fillRect(0, j * 384 + 2, 768, 1.45)
    }
    for (let i = 0; i < 9; i++) {
      let x = 768 * r(),
        y = 768 * r()
      g.beginPath()
      g.moveTo(x, y)
      for (let j = 0; j < 26; j++) {
        x += 6 * (r() - 0.15)
        y += 19 * (r() - 0.5)
        g.lineTo(x, y)
      }
      g.strokeStyle = '#49443d63'
      g.lineWidth = 1.1
      g.stroke()
    }
    const wear = g.createLinearGradient(0, 0, 768, 0)
    for (const [t, color] of [
      [0, '#45422ddc'],
      [0.104, '#77613d38'],
      [0.22, '#ccbfa800'],
      [0.5, '#c4b69c58'],
      [0.76, '#ae927100'],
      [0.9, '#6e603e3b'],
      [1, '#383723eb'],
    ] as const)
      wear.addColorStop(t, color)
    g.fillStyle = wear
    g.fillRect(0, 0, 768, 768)
    grain(g, 115)
  }),
  0.035,
)

export function nameStone(name: string) {
  return finish(
    canvas(512, 180, (g) => {
      g.fillStyle = '#b6aa97'
      g.fillRect(0, 0, 512, 180)
      g.lineWidth = 3
      g.strokeStyle = '#756455'
      g.strokeRect(7, 7, 498, 166)
      g.font = 'bold 113px "KaiTi","STKaiti",serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      Array.from(name).forEach((v, i) => {
        g.fillStyle = '#ebd7b5'
        g.fillText(v, 110 + i * 146, 99)
        g.fillStyle = '#473a32'
        g.fillText(v, 108 + i * 146, 96)
      })
      grain(g, 295)
    }),
    0.027,
  )
}
