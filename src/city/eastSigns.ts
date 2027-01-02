import * as T from 'three'
import { canvas, rng } from '../world/materials'
type Paint = (g: CanvasRenderingContext2D) => void
export function artwork(w: number, h: number, paint: Paint, glow = 0.18) {
  const map = canvas(w, h, paint)
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: glow,
  })
}
function center(
  g: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  w: number,
  font: string,
  color: string,
) {
  g.fillStyle = color
  g.font = font
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, x, y, w)
}
export const dinerHeader = artwork(
  1792,
  344,
  (g) => {
    const r = rng(218),
      grad = g.createLinearGradient(0, 0, 0, 344)
    grad.addColorStop(0, '#202b34')
    grad.addColorStop(0.59, '#434e59')
    grad.addColorStop(1, '#35404b')
    g.fillStyle = grad
    g.fillRect(0, 0, 1792, 344)
    for (let i = 0; i < 170; i++) {
      g.fillStyle = i % 2 ? '#88795f10' : '#39475d22'
      g.fillRect(r() * 1792, r() * 47, 1 + 7 * r(), 210 + r() * 118)
    }
    for (let j = 0; j < 10; j++) {
      g.fillStyle = '#0d1e2a43'
      g.fillRect(33 + 191 * j, 0, 4, 344)
      g.fillStyle = '#ddd8b533'
      g.fillRect(38 + 191 * j, 0, 2, 344)
    }
    g.fillStyle = '#ead692'
    g.beginPath()
    g.roundRect(215, 41, 78, 161, 8)
    g.fill()
    center(g, '晴', 258, 99, 77, 'bold 67px KaiTi', '#b2311b')
    center(g, '记', 253, 158, 67, 'bold 57px KaiTi', '#533623')
    g.shadowColor = '#101824'
    g.shadowOffsetY = 13
    g.shadowOffsetX = 5
    g.shadowBlur = 11
    Array.from('晴记小馆').forEach((a, i) =>
      center(g, a, 567 + i * 256, 156, 227, 'bold 204px STKaiti,KaiTi,serif', '#ffe69b'),
    )
    Array.from('早点铺').forEach((a, i) =>
      center(g, a, 1592, 69 + 52 * i, 64, 'bold 40px KaiTi,serif', '#f6d979'),
    )
    g.shadowOffsetY = 0
    g.shadowOffsetX = 0
    g.shadowBlur = 0
    center(g, '贡 面　 菜 粿　 辣 肉 包', 1378, 283, 474, 'bold 34px Microsoft YaHei', '#f3a3a0')
  },
  0.245,
)
export const led = artwork(
  960,
  80,
  (g) => {
    g.fillStyle = '#21171a'
    g.fillRect(0, 0, 960, 80)
    center(g, '常山早点　 现包现做', 480, 42, 882, 'bold 66px Microsoft YaHei', '#e74d3b')
    g.fillStyle = '#0a0b0d99'
    for (let i = 0; i < 960; i += 5) g.fillRect(i, 0, 2, 80)
    for (let i = 0; i < 80; i += 5) g.fillRect(0, i, 960, 2)
  },
  0.58,
)
export const menu = artwork(
  1024,
  258,
  (g) => {
    g.fillStyle = '#fbf3da'
    g.fillRect(0, 0, 1024, 258)
    center(g, '晴 记 小 馆　·　常 山 早 点', 505, 46, 814, 'bold 50px KaiTi,serif', '#8d3026')
    for (let i = 0; i < 4; i++) {
      const x = 128 + 256 * i
      g.fillStyle = '#c69d5a'
      g.fillRect(18 + 256 * i, 87, 218, 2)
      center(
        g,
        ['常山贡面', '菜粿', '辣肉包', '醅糕'][i],
        x,
        129,
        218,
        'bold 39px Microsoft YaHei',
        '#602c21',
      )
      center(
        g,
        ['加鲜葱辣油', '现煎趁热吃', '热腾出笼', '米香松软'][i],
        x,
        205,
        215,
        '30px Microsoft YaHei',
        '#5a5153',
      )
    }
  },
  0.421,
)
export function redStrip(i: number) {
  return artwork(94, 640, (g) => {
    g.fillStyle = '#bd221b'
    g.fillRect(0, 0, 94, 640)
    Array.from(i ? '街坊共品一笼春' : '巷口犹闻千缕香').forEach((v, k) =>
      center(g, v, 47, 62 + 85 * k, 86, 'bold 66px KaiTi,serif', '#341810'),
    )
  })
}
export const hotelHeader = artwork(
  1792,
  352,
  (g) => {
    const r = rng(211),
      gradient = g.createLinearGradient(0, 0, 0, 352)
    gradient.addColorStop(0, '#615e68')
    gradient.addColorStop(0.2, '#a9a4a5')
    gradient.addColorStop(1, '#807478')
    g.fillStyle = gradient
    g.fillRect(0, 0, 1792, 352)
    for (let j = 0; j < 16; j++) {
      const y = j * 22 + 9
      for (let i = 0; i < 84; i++) {
        const x = i * 22 + (j % 2) * 9,
          v = i % 2 ? 1 : -1,
          d = 1.6 + 9 * Math.exp(-Math.pow((y - 194) / 57, 2)) * (0.512 + 0.538 * r())
        g.fillStyle = '#292636'
        g.beginPath()
        g.moveTo(x - d, y + v * d)
        g.lineTo(x + d, y + v * d)
        g.lineTo(x, y - v * d)
        g.fill()
      }
    }
    for (let i = 1; i < 9; i++) {
      g.fillStyle = '#675d60'
      g.fillRect(i * 201, 0, 2, 352)
    }
    g.shadowOffsetY = 11
    g.shadowOffsetX = 2
    g.shadowColor = '#222536'
    g.shadowBlur = 9
    Array.from('栖光电竞旅店').forEach((v, i) =>
      center(g, v, 391 + i * 233, 174, 216, '900 181px Microsoft YaHei', '#f7faff'),
    )
    g.shadowOffsetY = 0
    g.shadowOffsetX = 0
    g.fillStyle = '#292d59'
    g.strokeStyle = '#eee9ff'
    g.lineWidth = 8
    g.beginPath()
    g.arc(159, 168, 105, 0, Math.PI * 2)
    g.fill()
    g.stroke()
    center(g, '栖', 159, 168, 143, 'bold 121px KaiTi,serif', '#ebefff')
    g.fillStyle = '#c54027'
    g.beginPath()
    g.moveTo(872, 44)
    g.lineTo(912, 44)
    g.lineTo(880, 79)
    g.lineTo(905, 77)
    g.lineTo(824, 146)
    g.lineTo(851, 99)
    g.lineTo(828, 102)
    g.fill()
  },
  0.336,
)
export const circuit = artwork(
  512,
  306,
  (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 306)
    grad.addColorStop(0, '#192350')
    grad.addColorStop(1, '#093840')
    g.fillStyle = grad
    g.fillRect(0, 0, 512, 306)
    for (let j = 0; j < 11; j++) {
      g.fillStyle = '#43747f'
      g.fillRect(0, 226 + j * j, 512, 2)
    }
    g.strokeStyle = '#e9a257'
    g.lineWidth = 9
    g.beginPath()
    g.moveTo(58, 152)
    g.lineTo(138, 102)
    g.bezierCurveTo(234, 113, 222, 53, 279, 55)
    g.lineTo(418, 127)
    g.lineTo(358, 193)
    g.quadraticCurveTo(226, 111, 156, 183)
    g.lineTo(55, 164)
    g.stroke()
    g.fillStyle = '#d4fffa'
    g.fillRect(271, 49, 22, 16)
    g.fillRect(139, 95, 17, 19)
    center(g, '常 山　赛 道', 253, 239, 377, 'bold 39px Microsoft YaHei', '#eaffff')
    center(g, 'CHANGSHAN', 253, 277, 311, '22px monospace', '#8fe7ef')
  },
  0.718,
)

// Very faint, outward-facing canopy colour in the shop glass. The inner face
// stays clear and sees the real road, including moving traffic.
export const glassTint = new T.MeshStandardMaterial({
  map: canvas(512, 384, (g) => {
    const gradient = g.createLinearGradient(0, 0, 0, 384),
      r = rng(272)
    gradient.addColorStop(0, '#91aeb9')
    gradient.addColorStop(0.4, '#afcdc2')
    gradient.addColorStop(0.68, '#76797b')
    gradient.addColorStop(0.73, '#ac9e91')
    gradient.addColorStop(1, '#4b5660')
    g.fillStyle = gradient
    g.fillRect(0, 0, 512, 384)
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? '#465451' : '#6c6762'
      g.fillRect(i * 67, 124 + r() * 97, 59, 89)
      for (let j = 0; j < 3; j++) {
        g.fillStyle = '#a3b2b0'
        g.fillRect(i * 67 + j * 19, 189, 14, 18)
      }
    }
    g.fillStyle = '#242d2d'
    g.fillRect(76, 63, 18, 222)
    for (let i = 0; i < 904; i++) {
      g.fillStyle = ['#1f392e', '#384a2b', '#68833d', '#b7c799'][Math.floor(r() * 4)]
      g.beginPath()
      g.arc(230 + r() * 550 - 274, 86 + r() * 143 - 98, r() * 18, 0, Math.PI * 2)
      g.fill()
    }
    for (let i = 0; i < 29; i++) {
      g.fillStyle = '#e8e7de'
      g.fillRect(512 * r(), 293 + r() * 73, 14 + 68 * r(), r() * 3)
    }
  }),
  transparent: true,
  opacity: 0.224,
  depthWrite: false,
  roughness: 0.218,
})
