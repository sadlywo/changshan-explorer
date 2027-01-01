import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, night } from '../world/materials'

const cache = new Map<string, T.MeshStandardMaterial>()

// Compose a local facade onto the landmark placement. Some frontages are curved,
// others face the street behind, so details are always measured from the door.
export function facade(b: Batch, x: number, z: number, yaw: number, draw: () => void) {
  const base = b.parent.clone()
  b.parent.multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x, 0, z))
  draw()
  b.parent.copy(base)
}

function lit(key: string, paper: T.CanvasTexture, bulbs: T.CanvasTexture, letters = false) {
  const m = new T.MeshStandardMaterial({
    map: paper,
    emissiveMap: bulbs,
    emissive: 0xffffff,
    roughness: 0.39,
    metalness: 0.08,
    alphaTest: letters ? 0.34 : 0,
  })
  cache.set(key, m)
  night.push(m)
  return m
}

export function caption(name: string, colour: string, below = '') {
  const key = name + colour + below,
    hit = cache.get(key)
  if (hit) return hit
  const map = canvas(1024, 256, (g) => {
    g.fillStyle = colour
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '900 ' + (below ? 167 : 202) + 'px Microsoft YaHei, sans-serif'
    g.fillText(name, 512, below ? 94 : 132, 1008)
    if (below) {
      g.font = 'bold 60px Arial'
      g.fillText(below, 512, 220, 990)
    }
  })
  return lit(key, map, map, true)
}

// One atlas per facade type, with a second, independent mask for occupied rooms.
export function curtain(cols: number, rows: number, hue = 0) {
  const key = [cols, rows, hue].join('/'),
    hit = cache.get(key)
  if (hit) return hit
  const w = 64 * cols,
    h = rows * 96
  const paint = (bulbs: boolean) =>
    canvas(w, h, (g) => {
      const sky = g.createLinearGradient(0, 0, 0, h)
      ;['#abcad8', '#81a5b4', '#597e8d', '#344b52'].forEach((c, i) => sky.addColorStop(i / 3, c))
      g.fillStyle = bulbs ? 'black' : sky
      g.fillRect(0, 0, w, h)
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const x = c * 64,
            y = r * 96
          const seed = Math.abs(Math.sin(14.155 * r + 3.19 * Math.floor(c / 2) + hue) * 457.348)
          if (bulbs) {
            if (seed % 1 < 0.31) {
              g.fillStyle = ['#f4ba74', '#8b6750', '#d4b892', '#8a9a9d'][Math.floor(seed) % 4]
              g.fillRect(x + 2, y + 4, 60, 63)
            }
          } else {
            g.fillStyle = (seed + c * 0.123) % 1 < 0.5 ? '#daeaf424' : '#082d4021'
            g.fillRect(x, y, 64, 96)
            g.fillStyle = '#2237386a'
            g.fillRect(x, y + 67, 64, 29)
            g.fillStyle = '#ffffff26'
            g.fillRect(x + 3, y, 2, 96)
            if (seed % 1 > 0.675) {
              g.fillStyle = '#d5ccc65a'
              g.fillRect(x + 1, y, 12 + (seed % 18), 67)
            }
          }
          g.fillStyle = bulbs ? 'black' : '#273f4c'
          g.fillRect(x, y, 2, 96)
          g.fillRect(x, y, 64, 3)
          g.fillRect(x, y + 66, 64, 2)
          g.fillRect(x, y + 22, 64, 1)
        }
    })
  return lit(key, paint(false), paint(true))
}

export function vestibule(b: Batch, count: number, span: number, metal: string) {
  const w = span / count
  b.box(0, 1.86, -0.13, span, 3.42, 0.26, '#233235')
  b.panel(0, 1.88, 0.012, span, 3.38, curtain(count, 1, 8))
  for (let j = 0; j <= count; j++) {
    const x = j * w - span / 2
    b.box(x, 1.86, 0.054, 0.076, 3.42, 0.116, metal)
    if (j % 2 === 0) continue
    for (const dir of [-1, 1]) {
      b.box(x + dir * 0.135, 1.46, 0.16, 0.045, 1.36, 0.066, '#f8d48a')
      for (const h of [0.87, 2.05]) b.box(x + dir * 0.135, h, 0.094, 0.048, 0.044, 0.136, metal)
    }
  }
  for (const y of [0.26, 1.18, 2.82, 3.52])
    b.box(0, y, 0.062, span, y === 1.18 ? 0.047 : 0.096, 0.138, y === 1.18 ? '#d5dccf' : metal)
}
