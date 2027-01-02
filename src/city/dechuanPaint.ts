import * as T from 'three'
import { canvas, rng, night } from '../world/materials'

// A lime coat peeling away from irregular brickwork above a band of rough cobble.
// All scales and patterns are generated here. No survey image is sampled.
function plaster() {
  const W = 2048,
    H = 576
  const map = canvas(W, H, (g) => {
    const r = rng(5241)
    g.fillStyle = '#594f41'
    g.fillRect(0, 0, W, H)
    g.save()
    g.scale(2 / 3, 2 / 3)
    for (let j = 0; j < 69; j++) {
      const footing = j >= 60,
        dx = footing ? 21 : 37
      for (let x = -dx * r(); x < 3072;) {
        const w = dx * (0.69 + r() * 0.54),
          y = j * 12.6
        const value = Math.floor(89 + r() * 37 + (footing ? 24 : 0))
        g.fillStyle = 'rgb(' + (value + 5) + ',' + (value + 1) + ',' + (value - 4) + ')'
        g.beginPath()
        g.moveTo(x, y + r() * 2)
        g.lineTo(x + w - 1, y + 1)
        g.lineTo(x + w - 1, y + 11.6)
        g.lineTo(x + 0.6, y + 11.6 + r())
        g.closePath()
        g.fill()
        g.fillStyle = '#eddcbe55'
        g.fillRect(x, y + 1, w - 1, 1)
        g.fillStyle = '#18181032'
        g.fillRect(x, y + 11, w - 1, 1)
        x += w
      }
    }
    g.restore()
    const tex = g.getImageData(0, 0, W, H),
      d = tex.data
    // Multiple octaves of interpolated value noise. Damp is strongest at grade, on
    // the west end of the wall and immediately below the eaves.
    const grid = Float32Array.from({ length: 512 * 256 }, () => r() * 2 - 1)
    function noise(x: number, y: number, f: number) {
      const a = Math.floor(x / f),
        b = Math.floor(y / f),
        u = x / f - a,
        v = y / f - b
      const k = (b % 255) * 512 + (a % 511)
      return (
        (1 - v) * (grid[k] * (1 - u) + grid[k + 1] * u) +
        v * (grid[k + 512] * (1 - u) + grid[k + 513] * u)
      )
    }
    const streaks = Float32Array.from(
      { length: W },
      (_, i) => 22 + 53 * r() + noise(i * 1.5, 7, 12) * 32,
    )
    for (let j = 0; j < H; j++) {
      const y = j * 1.5
      for (let i = 0; i < W; i++) {
        const drip = streaks[i],
          x = i * 1.5,
          k = (j * W + i) * 4
        const coarse = noise(x, y, 91)
        const fine = noise(x, y, 23) * 0.73 + noise(x, y, 6) * 0.27
        const wash = 0.6 * coarse + 0.7 * fine + 0.27 * noise(x, y, 190)
        // The entrance jambs and the wall below the awning have lost much
        // more lime than the upper courses. Let the original brick show through.
        const jamb = Math.abs(x - 1536)
        const run = Math.max(0, 1 - Math.abs(jamb - 182) / 146)
        const dripLine = Math.max(0, Math.min(1, (y - 379) / 103 + 0.29 * wash))
        const worn = run * dripLine
        const layer =
          1 -
          (y - 115) / 727 +
          wash * 0.21 +
          0.095 * noise(x, y, 210) -
          0.385 * worn -
          (x < 1536 ? worn * 0.13 : 0)
        const rise = Math.max(0, Math.min(1, (layer - 0.26) * 3.46 + (y > 751 ? -0.84 : 0)))
        const fleck = x < 220 || x > 2850 ? 0.09 : 0.055
        const peel =
          y < 712 && layer > 0 && (fine < -0.54 + coarse * 0.063 || (r() < fleck && fine < -0.36))
        const alpha = peel ? rise * 0.385 : rise
        const v = 232 + coarse * 25 + fine * 19 + wash * 9
        const ambient = Math.min(y / 145, 1) * Math.min(0.92 + (864 - y) * 0.002, 1)
        const tone =
          (r() + r() - 1) * 35 -
          worn * (12 + 13 * fine) +
          Math.min(0, y - drip) * 0.34 -
          72 * (1 - ambient) -
          Math.max(0, y - 768) * 0.46
        for (let i = 0; i < 3; i++)
          d[k + i] = d[k + i] * (1 - alpha) + (v + (i === 2 ? -9 : i === 1 ? 1 : 6)) * alpha + tone
      }
    }
    g.putImageData(tex, 0, 0)
    for (let j = 0; j < 470; j++) {
      const x = r() * W,
        y = H * r() * 0.89
      const len = (H - y) * (0.16 + 0.84 * r())
      const a = g.createLinearGradient(0, y, 0, y + len)
      a.addColorStop(0, '#36281715')
      a.addColorStop(1, '#33271600')
      g.fillStyle = a
      g.fillRect(x, y, 1 + r() * 6, len)
    }
    for (let i = 0; i < 42; i++) {
      let x = W * r(),
        y = H * 0.74 * r()
      g.beginPath()
      g.moveTo(x, y)
      for (let j = 0; j < 10; j++) {
        x += r() * 14 - 7
        y += r() * 15
        g.lineTo(x, y)
      }
      g.strokeStyle = '#443d3445'
      g.lineWidth = 0.88
      g.stroke()
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.034, roughness: 0.93 })
}
function tiled() {
  // Four overlapped rows of pan tiles per texture block.
  const map = canvas(384, 384, (g) => {
    const r = rng(917)
    g.fillStyle = '#1c2324'
    g.fillRect(0, 0, 384, 384)
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 8; i++) {
        const x = i * 48,
          y = j * 96 - 96
        const gradient = g.createLinearGradient(x, 0, x + 48, 0)
        for (const [u, t] of [
          [0, '#242421'],
          [0.15, '#636760'],
          [0.24, '#424748'],
          [0.29, '#242524'],
          [0.61, '#4c524f'],
          [0.99, '#333a3d'],
        ] as const)
          gradient.addColorStop(u, t)
        g.fillStyle = gradient
        g.fillRect(x + 0.5, y, 46.9, 92.9)
        g.fillStyle = r() < 0.44 ? '#19191341' : r() < 0.52 ? '#958f781c' : '#d9c8a515'
        g.fillRect(x, y, 47, 94)
        g.fillStyle = '#c7c6a44f'
        g.fillRect(x, y + 92, 45, 1.3)
        g.fillStyle = '#191916af'
        g.fillRect(x, y + 96, 48, 6)
      }
    for (let j = 0; j < 5500; j++) {
      g.fillStyle = r() < 0.5 ? '#26282622' : '#aa9f8538'
      g.fillRect(r() * 384, r() * 384, r() * 6, r() * 5)
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.034,
    roughness: 0.86,
    side: T.DoubleSide,
  })
}
function flowers() {
  // Relief of linked petalled medallions, keyed outlines and scrollwork.
  const map = canvas(1536, 144, (g) => {
    const r = rng(1449)
    g.fillStyle = '#726e63'
    g.fillRect(0, 0, 1536, 144)
    for (const [dy, col, weight] of [
      [4, '#322e27', 9],
      [-3, '#d3c6ad', 7],
      [0, '#89867c', 4.7],
    ] as const) {
      g.save()
      g.translate(0, dy)
      g.strokeStyle = col
      g.lineWidth = weight
      g.strokeRect(6, 11, 1524, 122)
      g.strokeRect(17, 18, 1502, 108)
      for (let n = 0; n < 9; n++) {
        g.save()
        g.translate(96 + 168 * n, 72)
        g.beginPath()
        g.arc(0, 0, 9, 0, Math.PI * 2)
        g.stroke()
        for (let i = 0; i < 8; i++) {
          g.rotate(Math.PI / 4)
          g.beginPath()
          g.moveTo(11, 0)
          g.bezierCurveTo(29, 32, 52, 0, 31, -9)
          g.bezierCurveTo(21, -14, 18, -6, 11, 0)
          g.stroke()
        }
        for (let i = 0; i < 2; i++) {
          g.rotate(Math.PI)
          g.beginPath()
          g.moveTo(34, 21)
          g.bezierCurveTo(58, -2, 93, 47, 57, 42)
          g.bezierCurveTo(38, 40, 52, 24, 63, 33)
          g.stroke()
          g.beginPath()
          g.moveTo(84, 0)
          g.quadraticCurveTo(42, -26, 45, -42)
          g.quadraticCurveTo(86, -51, 84, 0)
          g.stroke()
        }
        g.restore()
      }
      g.restore()
    }
    for (let n = 0; n < 10000; n++) {
      g.fillStyle = r() > 0.49 ? '#eeddbb3b' : '#201e1634'
      g.fillRect(r() * 1536, r() * 144, r() * 4, r() * 5)
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.061, roughness: 0.9 })
}
function doors() {
  const map = canvas(384, 768, (g) => {
    const r = rng(736)
    g.fillStyle = '#4b2e20'
    g.fillRect(0, 0, 384, 768)
    for (let j = 0; j < 2; j++) {
      const y = j ? 522 : 43
      const gradient = g.createLinearGradient(0, y, 0, y + (j ? 179 : 443))
      gradient.addColorStop(0, j ? '#351d13' : '#594431')
      gradient.addColorStop(1, j ? '#68402b' : '#b79665')
      g.fillStyle = gradient
      g.fillRect(33, y, 318, j ? 177 : 443)
      g.lineWidth = 9
      g.strokeStyle = '#24150d'
      g.strokeRect(30, y - 3, 324, j ? 183 : 449)
      g.lineWidth = 4
      g.strokeStyle = '#97755d'
      g.strokeRect(24, y - 9, 336, j ? 195 : 461)
    }
    for (const [x, y, col] of [
      [0, 5, '#20130d'],
      [0, 0, '#58301d'],
      [0, -3, '#865942'],
    ] as const) {
      g.save()
      g.translate(x, y)
      g.lineWidth = col === '#865942' ? 2 : 8
      g.strokeStyle = col
      g.strokeRect(47, 56, 290, 414)
      for (let j = 0; j < 6; j++) {
        for (let i = 0; i < 4; i++) {
          const u = 47 + i * 72.5,
            v = 56 + j * 69
          g.strokeRect(u, v, 72.5, 69)
          g.beginPath()
          g.moveTo(u + 36.25, v)
          g.lineTo(u + 72.5, v + 34.5)
          g.lineTo(u + 36.25, v + 69)
          g.lineTo(u, v + 34.5)
          g.closePath()
          g.stroke()
        }
      }
      g.strokeRect(61, 544, 262, 131)
      g.strokeRect(68, 551, 248, 117)
      g.restore()
    }
    for (let i = 0; i < 760; i++) {
      g.fillStyle = r() > 0.4 ? '#2716041c' : '#b0a09019'
      g.fillRect(r() * 384, r() * 768, r() * 4, r() * 92)
    }
  })
  const m = new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.02,
    emissiveMap: map,
    emissive: '#d08b44',
  })
  night.push(m)
  return m
}

function baseStone() {
  const map = canvas(512, 512, (g) => {
    const r = rng(112)
    g.fillStyle = '#2e302d'
    g.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 16; j++)
      for (let i = -1; i < 8; i++) {
        const x = i * 64 + 32 * (j % 2),
          y = j * 32
        const tone = Math.floor(127 + r() * 32)
        g.fillStyle = 'rgb(' + (tone + 4) + ',' + tone + ',' + (tone - 9) + ')'
        g.fillRect(x + 1, y + 1, 62, 30)
        g.fillStyle = '#cbc7b593'
        g.fillRect(x + 1, y + 1, 62, 1.57)
      }
    const pix = g.getImageData(0, 0, 512, 512)
    for (let j = 0; j < pix.data.length; j += 4) {
      const v = (r() + r() - 1) * 30
      for (let i = 0; i < 3; i++) pix.data[j + i] += v
    }
    g.putImageData(pix, 0, 0)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.029, roughness: 0.9 })
}

function prepare() {
  return { plaster: plaster(), tiled: tiled(), flowers: flowers(), doors: doors(), floor: baseStone() }
}
let cache: ReturnType<typeof prepare> | undefined
export function decor() {
  return (cache ||= prepare())
}
