import * as T from 'three'
import { canvas, night, rng } from '../world/materials'

type Brush = CanvasRenderingContext2D
function material(w: number, h: number, draw: (g: Brush) => void, bump = 0.012) {
  const map = canvas(w, h, draw)
  return new T.MeshStandardMaterial({
    map,
    bumpMap: bump ? map : null,
    bumpScale: bump,
    roughness: 0.91,
  })
}

function dust(g: Brush, w: number, h: number, amount: number) {
  const r = rng(1157)
  const layer = document.createElement('canvas')
  const bg = layer.getContext('2d')!
  g.save()
  g.globalCompositeOperation = 'overlay'
  for (const scale of [64, 16, 4, 1]) {
    layer.width = Math.ceil(w / scale)
    layer.height = Math.ceil(h / scale)
    const img = bg.createImageData(layer.width, layer.height)
    for (let i = 0; i < img.data.length; i += 4) {
      img.data[i] = img.data[i + 1] = img.data[i + 2] = r() * 255
      img.data[i + 3] = 255
    }
    bg.putImageData(img, 0, 0)
    g.globalAlpha = amount
    g.drawImage(layer, 0, 0, w, h)
  }
  g.restore()
}

// Whitewash on blue brick. Worn plaster, rows of exposed red sandstone and water streaks
// are generated at the scale of the east elevation, including the corners of the portal.
function lime() {
  return material(
    1024,
    640,
    (g) => {
      const r = rng(1884)
      g.fillStyle = '#eeeae1'
      g.fillRect(0, 0, 1024, 640)
      for (let j = 0; j < 42; j++) {
        for (let k = -1; k < 37; k++) {
          const x = k * 29 + (j % 2) * 14.5,
            y = j * 15
          const v = Math.floor(113 + 58 * r())
          g.globalAlpha =
            (0.15 + 0.47 * r()) * (0.33 + Math.max(0, 1 - y / 206) + Math.max(0, (y - 362) / 280))
          g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v - 5) + ')'
          g.fillRect(x, y, 28.3, 14.2)
        }
      }
      g.globalAlpha = 1
      g.fillStyle = '#735649'
      g.fillRect(0, 496, 1024, 144)
      for (let j = 0; j < 8; j++) {
        for (let x = -68 * r(); x < 1024;) {
          const w = 43 + r() * 54
          g.fillStyle = ['#907162', '#836458', '#905f4c', '#9d7363'][Math.floor(4 * r())]
          g.fillRect(x, 496 + j * 19, w - 1, 18)
          g.fillStyle = '#d5bb9a7a'
          g.fillRect(x, 496 + j * 19, w, 1.3)
          x += w
        }
      }
      for (let i = 0; i < 9700; i++) {
        const x = 1024 * r(),
          y = r() < 0.34 ? 470 + r() * 45 : 640 * r()
        const aging = Math.max(
          0.08,
          (1 - x / 460) * (1 - Math.abs(y - 130) / 205),
          0.48 - y / 309,
          0.4 - Math.abs(y - 485) / 240,
        )
        g.fillStyle = r() < 0.32 ? '#f7eee3' : '#2f3029'
        g.globalAlpha = aging * r() * 0.62
        g.fillRect(x, y, r() * 13, r() * 12)
      }
      for (let i = 0; i < 520; i++) {
        g.fillStyle = '#4d483d'
        g.globalAlpha = 0.018 + r() * 0.08
        g.fillRect(1024 * r(), 0, r() * 7, r() * r() * 325)
      }
      g.globalAlpha = 1
      // Patchy erosion to the left of the hood, concentrated along mortar joints.
      for (let j = 2; j < 22; j++) {
        for (let i = 0; i < 16; i++) {
          const x = i * 29 + (j % 2) * 14.5,
            y = j * 15
          const area = Math.max(0, 1 - Math.hypot((x - 156) / 277, (y - 152) / 146))
          if (r() > area + 0.22) continue
          g.globalAlpha = area * (0.28 + 0.44 * r())
          g.fillStyle = r() < 0.28 ? '#716552' : '#676464'
          g.fillRect(x, y, 28, 14)
          g.fillStyle = '#f8ebd1'
          g.fillRect(x, y + 13, 29, 1.4)
          for (let k = 0; k < 27; k++) g.fillRect(x + r() * 27, y + r() * 14, 1 + r() * 4, 1 + r() * 2)
        }
      }
      g.globalAlpha = 1
      const shadow = g.createLinearGradient(0, 0, 0, 640)
      for (const [offset, col] of [
        [0, '#211b19d4'],
        [0.037, '#2e241727'],
        [0.123, '#653f2500'],
        [0.91, '#3a322300'],
        [1, '#1c201baf'],
      ] as const)
        shadow.addColorStop(offset, col)
      g.fillStyle = shadow
      g.fillRect(0, 0, 1024, 640)
      dust(g, 1024, 640, 0.24)
    },
    0.032,
  )
}

// Two passes of pale arrises and incised grooves around a vine relief.
function frieze() {
  return material(
    1024,
    128,
    (g) => {
      g.fillStyle = '#898373'
      g.fillRect(0, 0, 1024, 128)
      for (const [weight, offset, col] of [
        [14, 4, '#3f3c34'],
        [11, -3, '#c1b6a1'],
        [7, 0, '#827e70'],
      ] as const) {
        g.save()
        g.translate(0, offset)
        g.strokeStyle = col
        g.lineWidth = weight
        g.strokeRect(6, 11, 1012, 106)
        for (let i = 0; i < 10; i++) {
          const x = 12 + i * 100
          g.save()
          g.translate(x, 64)
          if (i % 2) g.scale(1, -1)
          g.beginPath()
          g.moveTo(0, 0)
          g.bezierCurveTo(25, -55, 73, -55, 100, 0)
          g.bezierCurveTo(70, 42, 41, 40, 48, 10)
          g.bezierCurveTo(53, -8, 87, -5, 69, 14)
          g.stroke()
          g.restore()
        }
        g.restore()
      }
      dust(g, 1024, 128, 0.18)
    },
    0.045,
  )
}
function paper(label: string) {
  const vertical = label.length === 7,
    w = vertical ? 100 : 400,
    h = vertical ? 845 : 158
  return material(
    w,
    h,
    (g) => {
      g.fillStyle = '#cd2d27'
      g.fillRect(0, 0, w, h)
      g.lineWidth = 1.8
      g.strokeStyle = '#f8d79f'
      g.strokeRect(5, 5, w - 10, h - 10)
      g.fillStyle = '#241c19'
      g.font = 'bold 80px STKaiti, KaiTi, serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      Array.from(label).forEach((letter, i) =>
        g.fillText(letter, vertical ? 50 : 50 + i * 100, vertical ? 66 + 119 * i : 87),
      )
      for (let i = 0; i < 4; i++) {
        g.fillStyle = '#ffe4b8'
        g.font = '18px serif'
        g.fillText('❀', i % 2 ? 10 : w - 10, i < 2 ? 12 : h - 12)
      }
      dust(g, w, h, 0.11)
    },
    0,
  )
}
// Public notice boards use invented graphics only. The shields, squat green
// plaque and peeling paint are visible on the left of the P04 reference.
function community() {
  return material(
    864,
    448,
    (g) => {
      const r = rng(314)
      g.fillStyle = '#d5d4c4'
      g.fillRect(0, 0, 864, 448)
      for (let i = 0; i < 1700; i++) {
        const u = r() * 864,
          v = r() * 448
        if (r() > 0.21 && u > 44 && u < 775 && v > 67 && v < 387) continue
        g.fillStyle = r() > 0.73 ? '#7c6b5328' : '#faf8e63a'
        g.fillRect(u, v, r() * 38, 2 + r() * 6)
      }
      g.strokeStyle = '#22634e'
      g.lineWidth = 17
      g.beginPath()
      g.moveTo(45, 247)
      g.lineTo(127, 158)
      g.lineTo(219, 246)
      g.stroke()
      g.fillStyle = '#237062'
      g.fillRect(61, 245, 43, 82)
      g.fillRect(151, 249, 62, 75)
      for (let k = 0; k < 2; k++) {
        const u = 375 + 244 * k,
          v = k === 0 ? 145 : 115
        g.beginPath()
        g.moveTo(u - 92, 349)
        g.lineTo(u - 92, v + 75)
        g.bezierCurveTo(u - 80, v - 17, u - 51, v + 23, u, v)
        g.bezierCurveTo(u + 50, v + 23, u + 84, v - 17, u + 92, v + 75)
        g.lineTo(u + 92, 349)
        g.closePath()
        g.fillStyle = '#e2e8d5'
        g.fill()
        g.lineWidth = 5
        g.strokeStyle = k ? '#4d8178' : '#447274'
        g.stroke()
        g.textAlign = 'center'
        g.font = 'bold 22px KaiTi'
        g.fillStyle = '#97574b'
        g.fillText(k ? '睦邻守望' : '居民公约', u, v + 53)
        for (let j = 0; j < 9; j++) {
          g.fillStyle = '#58736b'
          g.fillRect(u - 73, v + 71 + j * 12, 111 + r() * 39, 3)
        }
        for (let j = 0; j < 16; j++) {
          g.beginPath()
          g.fillStyle = j % 2 ? '#599167' : '#74a374'
          g.ellipse(u - 89 + j * 11.8, 334 + r() * 17, 14, 4 + r() * 8, r() * 1.3, 0, Math.PI * 2)
          g.fill()
        }
      }
      dust(g, 864, 448, 0.123)
    },
    0.003,
  )
}
function notice() {
  return material(
    768,
    416,
    (g) => {
      const r = rng(41)
      g.fillStyle = '#d6d2bf'
      g.fillRect(0, 0, 768, 416)
      g.fillStyle = '#27534b'
      g.font = 'bold 34px "Microsoft YaHei",sans-serif'
      g.fillText('居民公约', 43, 127)
      g.strokeStyle = '#27534b'
      g.lineWidth = 9
      g.beginPath()
      g.moveTo(21, 94)
      g.lineTo(107, 38)
      g.lineTo(195, 94)
      g.stroke()
      for (let k = 0; k < 6; k++) {
        const x = 24 + (k % 3) * 245,
          y = (k < 3 ? 29 : 213) + (k === 0 ? 116 : 0)
        g.fillStyle = k === 0 ? '#e4dec9' : '#f0ece2'
        g.fillRect(x, y, 192, k === 0 ? 60 : 153)
        g.fillStyle = k % 2 ? '#93553a' : '#416b5a'
        g.fillRect(x, y, 192, 7)
        for (let j = 0; j < (k === 0 ? 3 : 11); j++) {
          g.fillStyle = '#575e55'
          g.globalAlpha = 0.3 + r() * 0.44
          g.fillRect(x + 9, y + 17 + j * 11, 165 - r() * 80, 3)
        }
        g.globalAlpha = 1
      }
      dust(g, 768, 416, 0.065)
    },
    0,
  )
}
function lattice() {
  const silk = material(
    256,
    512,
    (g) => {
      const grad = g.createLinearGradient(0, 0, 0, 512)
      grad.addColorStop(0, '#393330')
      grad.addColorStop(0.52, '#cbac84')
      grad.addColorStop(1, '#9a7b5d')
      g.fillStyle = grad
      g.fillRect(0, 0, 256, 512)
      for (const [color, offset] of [
        ['#1b1512', 4],
        ['#603824', 0],
        ['#8c5034', -2],
      ] as const) {
        g.strokeStyle = color
        g.lineWidth = offset === -2 ? 2 : 8
        g.save()
        g.translate(0, offset)
        g.strokeRect(7, 8, 242, 496)
        g.strokeRect(21, 21, 214, 470)
        for (let j = 0; j < 6; j++)
          for (let i = 0; i < 3; i++) {
            const x = 56 + i * 72,
              y = 60 + j * 78
            g.beginPath()
            g.moveTo(x - 36, y)
            g.lineTo(x - 15, y)
            g.lineTo(x, y - 15)
            g.lineTo(x, y - 39)
            g.moveTo(x + 36, y)
            g.lineTo(x + 15, y)
            g.lineTo(x, y + 15)
            g.lineTo(x, y + 39)
            g.moveTo(x - 15, y)
            g.lineTo(x, y + 15)
            g.moveTo(x + 15, y)
            g.lineTo(x, y - 15)
            g.stroke()
          }
        g.restore()
      }
      dust(g, 256, 512, 0.1)
    },
    0.018,
  )
  silk.emissiveMap = silk.map
  silk.emissive.set('#c37c42')
  night.push(silk)
  return silk
}
let cached: ReturnType<typeof palettes> | undefined
function palettes() {
  return {
    lime: lime(),
    frieze: frieze(),
    lattice: lattice(),
    notice: notice(),
    community: community(),
    left: paper('迎春迎喜迎富贵'),
    right: paper('接财接福接平安'),
    motto: paper('出入平安'),
    stone: material(
      384,
      256,
      (g) => {
        g.fillStyle = '#b3a891'
        g.fillRect(0, 0, 384, 256)
        dust(g, 384, 256, 0.19)
      },
      0.028,
    ),
    wood: material(256, 256, (g) => {
      const r = rng(613)
      g.fillStyle = '#68402c'
      g.fillRect(0, 0, 256, 256)
      for (let j = 0; j < 810; j++) {
        g.fillStyle = r() > 0.4 ? '#281a111e' : '#f9d29f0d'
        g.fillRect(r() * 256, 0, r() * 2.8, 256 * r())
      }
      dust(g, 256, 256, 0.12)
    }),
  }
}
export function finishes() {
  return (cached ||= palettes())
}
