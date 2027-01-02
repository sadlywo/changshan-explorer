import * as T from 'three'
import { canvas, rng } from '../world/materials'
import type { Batch } from '../world/batch'

type Brush = CanvasRenderingContext2D
function grain(g: Brush, n: number, amplitude: number, seed: number) {
  const random = rng(seed),
    data = g.getImageData(0, 0, n, n)
  const d = data.data
  for (let i = 0; i < d.length; i += 4) {
    const salt = (random() + random() - 1) * amplitude
    for (let j = i; j < i + 3; j++) d[j] += salt
  }
  g.putImageData(data, 0, 0)
}
function relief(map: T.Texture, depth: number) {
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: depth, roughness: 0.92 })
}
// Different scales for the aggregate, patched surface and marks from passing wheels.
export const asphalt = relief(
  canvas(1024, 1024, (g) => {
    const r = rng(975)
    g.fillStyle = '#626161'
    g.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 1650; i++) {
      const x = 1024 * r(),
        y = 1024 * r(),
        a = 3 + r() ** 4 * 81
      const spot = g.createRadialGradient(x, y, 0, x, y, a)
      spot.addColorStop(0, r() < 0.5 ? '#221d1b24' : '#ece9e816')
      spot.addColorStop(1, '#564c4100')
      g.fillStyle = spot
      g.fillRect(x - a, y - a, 2 * a, 2 * a)
    }
    for (let i = 0; i < 39000; i++) {
      g.fillStyle = r() > 0.65 ? '#f1ebe443' : '#1716143a'
      g.fillRect(1024 * r(), 1024 * r(), 1 + 2 * r(), 1 + 1.6 * r())
    }
    grain(g, 1024, 62, 515)
  }),
  0.014,
)
export const pavers = relief(
  canvas(1024, 1024, (g) => {
    const r = rng(369)
    g.fillStyle = '#807969'
    g.fillRect(0, 0, 1024, 1024)
    for (let j = 0; j < 20; j++)
      for (let i = -1; i < 10; i++) {
        const x = 102.4 * i + (j % 2) * 51.2,
          y = j * 51.2
        g.fillStyle = '#d4cbbb'
        g.fillRect(x + 1.8, y + 1.7, 100, 49)
        const l = 177 + Math.floor(r() * 30) - Math.floor(r() * 14)
        g.fillStyle = 'rgb(' + l + ',' + (l - 9) + ',' + (l - 22) + ')'
        g.fillRect(x + 3, y + 3, 98, 47)
        for (let k = 0; k < 6; k++) {
          g.fillStyle = r() < 0.58 ? '#958b7b74' : '#f1ead879'
          g.fillRect(x + r() * 98, y + r() * 3, 1 + r() * 6, 2.5)
        }
      }
    grain(g, 1024, 25, 413)
  }),
  0.015,
)

const manhole = new T.MeshStandardMaterial({
  map: canvas(384, 384, (g) => {
    g.translate(192, 192)
    const ring = (rad: number, w: number, color: string) => {
      g.beginPath()
      g.arc(0, 0, rad, 0, Math.PI * 2)
      g.lineWidth = w
      g.strokeStyle = color
      g.stroke()
    }
    g.fillStyle = '#59554e'
    g.beginPath()
    g.arc(0, 0, 190, 0, Math.PI * 2)
    g.fill()
    ring(185, 4, '#292623')
    ring(169, 9, '#2b2824')
    for (let i = 0; i < 3; i++) {
      ring(158 - i * 35, 5, '#88847b')
      ring(153 - i * 35, 5, '#38362f')
      for (let k = 0; k < 40; k++) {
        g.rotate(Math.PI / 20)
        g.fillStyle = '#393633'
        g.fillRect(-4, 128 - i * 35, 9, 21)
        g.fillStyle = '#98938a'
        g.fillRect(-4, 128 - i * 35, 3, 19)
      }
    }
    ring(48, 3, '#a2988d')
    g.textAlign = 'center'
    g.fillStyle = '#c2bbb0'
    g.font = 'bold 32px "Microsoft YaHei"'
    g.fillText('雨水', 0, 10)
    for (const s of [-1, 1]) {
      g.fillStyle = '#201f1e'
      g.fillRect(-16, 119 * s - 5, 32, 10)
    }
    g.translate(-192, -192)
    grain(g, 384, 42, 714)
  }),
  alphaTest: 0.48,
  roughness: 0.72,
  metalness: 0.16,
})
export const paintStrip = new T.MeshStandardMaterial({
  map: canvas(256, 256, (g) => {
    const r = rng(989)
    g.fillStyle = '#f9f8f4'
    g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 620; i++) {
      g.fillStyle = '#49484176'
      g.fillRect(r() * 256, r() * 256, 0.3 + Math.pow(r(), 6) * 4, r() * 2)
    }
    grain(g, 256, 26, 712)
  }),
  roughness: 0.81,
})
const trace = new T.MeshBasicMaterial({
  transparent: true,
  depthWrite: false,
  map: canvas(512, 128, (g) => {
    const r = rng(613)
    for (let j = 0; j < 128; j++) {
      g.fillStyle = 'rgba(29,25,22,' + 0.11 * Math.sin((Math.PI * j) / 128) ** 2 * r() + ')'
      g.fillRect(0, j, 512, 1)
    }
  }),
})
const melt = new T.MeshStandardMaterial({
  transparent: true,
  depthWrite: false,
  map: canvas(256, 256, (g) => {
    const r = rng(7154)
    g.fillStyle = '#3d3936ad'
    g.beginPath()
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 77; i++) g.lineTo(13 + i * 3, 7 + 12 * r())
      g.translate(256, 0)
      g.rotate(Math.PI / 2)
    }
    g.closePath()
    g.fill()
    g.fillStyle = '#524f4be4'
    g.fillRect(17, 17, 221, 221)
    grain(g, 256, 46, 390)
  }),
  roughness: 0.92,
})
const gutter = new T.MeshBasicMaterial({
  transparent: true,
  depthWrite: false,
  map: canvas(128, 128, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 128)
    grad.addColorStop(0, '#19151000')
    grad.addColorStop(0.63, '#1a15121c')
    grad.addColorStop(1, '#1d1308ac')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
  }),
})
const drain = new T.MeshStandardMaterial({
  map: canvas(256, 128, (g) => {
    g.fillStyle = '#4b4941'
    g.fillRect(0, 0, 256, 128)
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 12; i++) {
        g.fillStyle = '#a19b8c'
        g.fillRect(12 + i * 20, 10 + j * 58, 12, 50)
        g.fillStyle = '#212222'
        g.fillRect(10 + i * 20, 8 + j * 58, 11, 49)
      }
    grain(g, 256, 34, 786)
  }),
  metalness: 0.09,
  roughness: 0.75,
})
// One short run per chunk, so none of this needs a separate draw per brick.
export function roadside(b: Batch, length: number, w: number, seed: number, tactile: boolean) {
  const r = rng(seed + 211)
  for (const side of [-1, 1]) {
    const z = side * w
    b.ground(0, 0.039, z - side * 0.232, length, 0.46, gutter, 0, side < 0 ? Math.PI : 0)
    if (length > 5) {
      b.ground((r() - 0.5) * length * 0.55, 0.041, z - side * 0.181, 0.64, 0.301, drain)
      for (const v of [-0.74, 0.74]) b.ground(0, 0.038, side * (w * 0.46 + v), length, 0.66, trace)
    }
    b.box(0, 0.103, z + side * 0.09, length, 0.043, 0.174, '#a9a397')
    const count = Math.ceil(length / 0.93)
    for (let j = 0; j < count; j++) {
      const x = ((j + 0.5) / count) * length - length / 2
      b.box(
        x,
        0.124,
        z + side * 0.09,
        length / count - 0.012,
        0.01,
        0.17,
        r() < 0.3 ? '#bfb8ab' : '#c7c0b2',
      )
    }
    if (tactile) {
      const line = z + side * 2.08
      for (let i = -2; i <= 2; i++) {
        b.box(0, 0.131, line + i * 0.068, length, 0.008, 0.022, '#dfb36c')
      }
      const n = Math.ceil(length / 0.36)
      for (let j = 0; j < n; j++)
        b.box((j / n - 0.5) * length, 0.134, line, 0.006, 0.002, 0.345, '#998360')
    }
  }
  if (length >= 9) {
    const lane = (seed % 2 ? 1 : -1) * (w - 0.92)
    if (seed % 3 !== 1)
      b.ground((r() - 0.5) * length * 0.63, 0.041, lane, 0.79, 0.79, manhole, 0, r() * 2.6)
    if (seed % 5 === 2)
      b.ground(-length * 0.2, 0.037, -lane * 0.81, 1.42 + r() * 2, 0.94 + r() * 0.6, melt, 0, r() * 0.1)
  }
}
