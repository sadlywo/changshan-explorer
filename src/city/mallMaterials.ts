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

// Recessed relief behind a lightly reflective real glass layer. The texture
// describes only the far wall. Columns, lighting, goods and seating stand
// between that wall and the glass, so they move relative to it from the street.
export const glazing = new T.MeshStandardMaterial({
  color: '#79aeb6',
  metalness: 0.18,
  roughness: 0.24,
  transparent: true,
  opacity: 0.195,
  depthWrite: false,
})

// Pool of light on honed stone under the two canopies. Share the existing
// day/night multiplier, without adding point lights to the whole city.
export function spill() {
  const hit = cache.get('spill')
  if (hit) return hit
  const map = canvas(128, 128, (g) => {
    const a = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    a.addColorStop(0, '#fff')
    a.addColorStop(0.35, '#ffffff9c')
    a.addColorStop(1, '#ffffff00')
    g.fillStyle = a
    g.fillRect(0, 0, 128, 128)
  })
  const m = new T.MeshStandardMaterial({
    map,
    color: '#000000',
    emissive: '#f5b069',
    emissiveMap: map,
    transparent: true,
    opacity: 0.235,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  night.push(m)
  cache.set('spill', m)
  return m
}
export function interior(retail: boolean) {
  const key = retail ? 'arcade' : 'reception'
  const hit = cache.get(key)
  if (hit) return hit
  function paint(glow: boolean) {
    return canvas(1024, 512, (g) => {
      const fill = (x: number, y: number, w: number, h: number, c: string) => {
        g.fillStyle = c
        g.fillRect(x, y, w, h)
      }
      fill(0, 0, 1024, 512, glow ? '#080504' : '#76563f')
      for (let i = 0; i < 10; i++) {
        const x = 102.4 * i
        fill(x, 0, 98, 493, glow ? '#342111' : i % 2 ? '#9b7e60' : '#85664e')
        fill(x, 19, 1.8, 455, '#ecb369')
      }
      fill(0, 27, 1024, 11, '#ffd597')
      fill(0, 42, 1024, 12, '#7f5439')
      if (!retail) {
        fill(224, 81, 576, 257, glow ? '#52331b' : '#ae9273')
        g.fillStyle = '#ffe8aa'
        g.font = 'bold 54px Microsoft YaHei,sans-serif'
        g.textAlign = 'center'
        g.fillText('东 方 广 场 酒 店', 512, 214)
        g.font = 'bold 26px Arial'
        g.fillText('ORIENTAL  PLAZA  HOTEL', 512, 256)
        for (const x of [0, 834]) {
          fill(x, 76, 190, 436, '#261f1e')
          fill(x + 14, 106, 162, 396, glow ? '#392312' : '#755137')
          for (let j = 0; j < 13; j++) fill(x + 18 + j * 12, 106, 4, 396, '#261913')
          fill(x + 14, 82, 162, 5, '#ffcc91')
        }
      } else {
        fill(20, 74, 984, 428, '#32241b')
        for (let j = 0; j < 4; j++) {
          const y = 177 + 101 * j
          for (let i = 0; i < 16; i++) {
            const x = 41 + 60 * i,
              c = ['#6f4931', '#344a3f', '#9b4133', '#ab8034'][(i + j) % 4]
            fill(x, y - 79, 52, 71, glow ? '#2d1c0f' : c)
            fill(x + 8, y - 67, 36, 44, glow ? '#977044' : '#f4ddac')
            fill(x + 10, y - 61, 32, 6, '#664128')
            fill(x + 12, y - 48, 26, 3, '#885539')
          }
          fill(20, y, 984, 11, '#83634b')
          fill(20, y + 11, 984, 6, '#ffe0a9')
        }
      }
    })
  }
  return lit(key, paint(false), paint(true))
}

export function flutedGlass() {
  const hit = cache.get('fluted')
  if (hit) return hit
  const map = canvas(256, 256, (g) => {
    for (let i = 0; i < 256; i++) {
      const v = Math.round(159 + Math.cos(i * 0.319) * 17 + Math.sin(i * 0.08) * 7)
      g.fillStyle = 'rgb(' + (v - 10) + ',' + (v + 22) + ',' + (v + 16) + ')'
      g.fillRect(i, 0, 1, 256)
    }
  })
  return lit(
    'fluted',
    map,
    canvas(64, 128, (g) => {
      const glow = g.createLinearGradient(0, 0, 0, 128)
      glow.addColorStop(0, '#da9859')
      glow.addColorStop(0.5, '#663114')
      glow.addColorStop(1, '#271504')
      g.fillStyle = glow
      g.fillRect(0, 0, 64, 128)
    }),
  )
}
