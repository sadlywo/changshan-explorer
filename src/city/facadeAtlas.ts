import * as T from 'three'
import { canvas, light, rng } from '../world/materials'
import type { Batch } from '../world/batch'

// Fictitious businesses. The city generator never copies establishment names,
// phone numbers or logos from private references.
const labels = [
  ['石坎贡面', '肉丝面   ·   三鲜面', '#903920'],
  ['胡柚人家', '鲜果礼盒     胡柚茶', '#43643d'],
  ['江畔小炒', '常山家常菜', '#793526'],
  ['阿霞早点', '包子  豆浆  油条', '#ae4932'],
  ['一爿茶馆', '龙顶茶    菊花茶', '#385a50'],
  ['南门菜粿', '手工现做', '#783e2e'],
  ['麦香饼屋', '老面发酵    当日出炉', '#875536'],
  ['老街小吃', '油炸粿    臭豆腐', '#8c3f21'],
  ['红椿五金', '水暖   电器   工具', '#32618d'],
  ['佳明眼镜', '验光配镜', '#2b3941'],
  ['邻里百货', '烟酒副食   日用百货', '#c7d9e1'],
  ['远山书屋', '图书  文化用品', '#304952'],
  ['金剪裁缝店', '改衣   扦边   换拉链', '#874d44'],
  ['桥头车行', '修车补胎', '#295b80'],
  ['春晖药房', '便民服务', '#205e48'],
  ['安和粮油', '柴米油盐   五谷杂粮', '#aa3532'],
  ['木棉布庄', '窗帘   床上用品', '#63534a'],
  ['清风照相馆', '照相  冲印  装裱', '#284b56'],
  ['江南理发', '剪发   烫发', '#6a3422'],
  ['西街鞋店', '皮鞋   布鞋   修补', '#37444f'],
  ['新桥文具', '文具    办公用品', '#30578e'],
  ['小满花店', '鲜花  绿植   花艺', '#6a7547'],
  ['山里土特产', '山茶油   葛粉   茶叶', '#665135'],
  ['双喜窗帘', '布艺  墙布  软装', '#96363d'],
  ['油茶工坊', '山茶油', '#583d29'],
  ['溪口酱园', '手作酱料', '#482e23'],
  ['青石茶叙', '品茗   茶点', '#3d4936'],
  ['小城手作', '竹编    木作', '#50392b'],
  ['北门糕团', '米糕  麻糍', '#702921'],
  ['客来小馆', '江南风味', '#6a3622'],
  ['江畔生鲜', '果蔬   粮油   水产', '#236353'],
  ['天马生活广场', '食  ·  购  ·  休  ·  闲', '#3c485a'],
]
type Ctx = CanvasRenderingContext2D
const chars = '"Microsoft YaHei","Noto Sans CJK SC",sans-serif'
const brush = '"STKaiti","KaiTi","STSong",' + chars
function paintLabel(g: Ctx, id: number) {
  const [title, sub, bg] = labels[id],
    old = id >= 24 && id < 30
  const fg = id === 10 ? '#bd1c21' : old ? '#ebc993' : '#fff8dc'
  g.fillStyle = bg
  g.fillRect(0, 0, 512, 128)
  const glow = g.createLinearGradient(0, 0, 0, 128)
  glow.addColorStop(0, '#08030582')
  glow.addColorStop(0.17, '#0000')
  glow.addColorStop(0.78, '#ffffee09')
  glow.addColorStop(1, '#27150e45')
  g.fillStyle = glow
  g.fillRect(0, 0, 512, 128)
  if (old || id % 4 === 0) {
    g.strokeStyle = fg
    g.lineWidth = 2
    g.strokeRect(10, 10, 492, 108)
    g.lineWidth = 0.7
    g.strokeRect(14, 14, 484, 100)
  }
  const seal = !old && id % 3 === 0
  g.fillStyle = fg
  g.textBaseline = 'middle'
  g.textAlign = 'center'
  if (seal) {
    g.beginPath()
    g.arc(62, 63, 39, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = bg
    g.font = 'bold 51px ' + brush
    g.fillText(title[0], 62, 65)
    g.fillStyle = fg
  }
  const offset = seal ? 43 : 0
  g.font = 'bold ' + (old ? 79 : 67) + 'px ' + (old || id % 2 === 1 ? brush : chars)
  g.shadowColor = '#1b100dea'
  g.shadowOffsetY = 4
  g.shadowOffsetX = 1
  g.shadowBlur = 4
  g.fillText(
    title.split('').join(old ? ' ' : id % 3 === 1 ? ' ' : ''),
    256 + offset,
    old ? 67 : 52,
    seal ? 365 : 436,
  )
  g.shadowBlur = g.shadowOffsetX = g.shadowOffsetY = 0
  if (!old) {
    g.font = '600 24px ' + chars
    g.fillText(sub, 256 + offset, 99, 342)
    if (!seal && id % 4 === 1) {
      g.fillRect(52, 98, 71, 1.8)
      g.fillRect(389, 98, 71, 1.8)
    }
  }
}
function windowTile(g: Ctx, id: number, r: () => number) {
  const timber = id === 48 || id === 49,
    warm = id === 37 || id === 42 || id === 47 || id === 49
  const metal = id >= 44,
    frame = timber ? '#47291c' : metal ? '#2e383e' : '#b9b9ae'
  const gradient = g.createLinearGradient(0, 0, 54, 256)
  gradient.addColorStop(0, warm ? '#8f6741' : metal ? '#678798' : '#748586')
  gradient.addColorStop(0.62, warm ? '#dabb86' : metal ? '#496470' : '#435258')
  gradient.addColorStop(1, warm ? '#805f44' : '#243238')
  g.fillStyle = gradient
  g.fillRect(0, 0, 256, 256)
  if (!warm) {
    for (let i = 0; i < 7; i++) {
      const u = 42 * i - 13,
        y = 65 + r() * 110,
        dw = 36 + r() * 23
      g.fillStyle = '#26333554'
      g.fillRect(u, y, dw, 220)
      g.fillStyle = '#bcdddc1b'
      for (let j = 0; j < 5; j++)
        for (let k = 0; k < 3; k++) if (r() > 0.2) g.fillRect(u + 4 + 12 * k, y + j * 23 + 7, 7, 11)
    }
  }
  // Interior curtains, sunlight and a partly open sash.
  if ((id % 5 !== 1 && !metal) || warm) {
    const left = id % 2 === 0
    for (let j = 0; j < (id % 3 === 0 ? 23 : 9); j++) {
      g.fillStyle = j % 2 ? '#dbcbaa80' : '#e1dbbb60'
      g.fillRect(left ? j * 7 : 247 - j * 7, 0, 8, 218 + r() * 22)
    }
  }
  if (id % 5 === 0 && !timber) {
    g.fillStyle = '#1a2426cc'
    g.fillRect(8, 71, 73, 185)
  }
  const shade = g.createLinearGradient(0, 0, 0, 46)
  shade.addColorStop(0, '#080a0cdc')
  shade.addColorStop(1, '#14171b00')
  g.fillStyle = shade
  g.fillRect(0, 0, 256, 46)
  const bars = timber ? 6 : id % 3 === 1 ? 2 : 3
  const rail = (x: number, y: number, w: number, h: number) => {
    g.fillStyle = '#15191ade'
    g.fillRect(x - 1, y, w + 3, h + 3)
    g.fillStyle = frame
    g.fillRect(x, y, w, h)
    g.fillStyle = timber ? '#a7724a' : '#e7f0ea78'
    g.fillRect(x, y, w > h ? w : 1, w > h ? 1.3 : h)
  }
  rail(1, 1, 8, 251)
  rail(247, 1, 8, 251)
  rail(0, 0, 256, 7)
  rail(0, 245, 256, 10)
  for (let j = 1; j < bars; j++) rail((256 * j) / bars - 3, 0, 6, 256)
  rail(0, timber ? 42 : 63, 256, 6)
  if (timber) {
    rail(0, 194, 256, 8)
    rail(0, 119, 256, 5)
  }
  if (!timber && !metal && id % 4 === 3) {
    for (let i = 0; i < 15; i++) rail(9 + i * 16, 9, 2.3, 235)
    for (let j = 0; j < 3; j++) rail(4, 93 + j * 50, 248, 3)
  }
  if (!metal && !timber && id % 4 !== 3) {
    const u = id % 3 === 1 ? 125 : 83
    g.fillStyle = '#222921'
    g.fillRect(u, 152, 12, 4)
  }
}
function supplies(g: Ctx, id: number, r: () => number) {
  const dark = id === 61
  g.fillStyle = dark ? '#38281d' : '#4d4336'
  g.fillRect(0, 0, 256, 256)
  for (let row = 0; row < 4; row++) {
    let x = 0
    const bottom = 60 + 64 * row
    g.fillStyle = '#1f1915'
    g.fillRect(0, bottom - 58, 256, 17)
    while (x < 256) {
      const width = 13 + Math.round(r() * 17),
        height = 31 + r() * 20
      const c = ['#b2512d', '#dfc682', '#806e36', '#bba490', '#577160', '#814423', '#624238'][
        Math.floor(r() * 7)
      ]
      const box = id === 62 || r() < 0.34
      g.fillStyle = '#281c16'
      g.fillRect(x, bottom - height, width + 2, height)
      g.fillStyle = c
      g.fillRect(x + 1, bottom - height, width - 2, height)
      if (!box) g.fillRect(x + width * 0.28, bottom - height - 6, width * 0.45, 8)
      g.fillStyle = '#eee1b7bb'
      g.fillRect(x + 2, bottom - height + 6, width - 5, box ? 6 : 15)
      g.fillStyle = '#31241290'
      g.fillRect(x + 2, bottom - height + 10, width - 5, 2)
      g.fillStyle = '#ffffff36'
      g.fillRect(x + 1, bottom - height + 1, 2, height - 1)
      x += width + 1
    }
    g.fillStyle = '#967657'
    g.fillRect(0, bottom, 256, 5)
    g.fillStyle = '#d2b886'
    g.fillRect(0, bottom, 256, 1.4)
    for (let j = 0; j < 3; j++) {
      g.fillStyle = '#faf2d4'
      g.fillRect(11 + 74 * j, bottom, 18, 9)
    }
  }
}
// One extra row in the shared atlas. Merchandise silhouettes are also legible
// when the product is too small to justify individual meshes.
function display(g: Ctx, kind: number, r: () => number) {
  const rect = (u: number, v: number, w: number, h: number, c: string) => {
    g.fillStyle = c
    g.fillRect(u, v, w, h)
  }
  const ellipse = (x: number, y: number, w: number, h: number, c: string) => {
    g.fillStyle = c
    g.beginPath()
    g.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    g.fill()
  }
  const shades = ['#496960', '#cd9a4f', '#a54037', '#516a84', '#e2cdb1', '#7f3f39', '#404b5e']
  const pale = '#efe1c3'
  const metal = '#3e342b'
  const rows = kind === 64 ? 6 : kind === 65 || kind === 69 ? 2 : 4
  rect(
    0,
    0,
    256,
    256,
    [pale, '#373131', '#8f7663', '#305047', '#9e825a', '#d3bea6', '#ddb785', '#675241'][kind - 64],
  )
  for (let j = 0; j < rows; j++) {
    const y = (j + 1) * (243 / rows) + 9
    const n = [5, 9, 4, 5, 6, 3, 8, 8][kind - 64]
    for (let i = 0; i < n; i++) {
      const x = 10 + (236 / n) * (i + 0.5)
      const c = shades[Math.floor(r() * shades.length)]
      switch (kind) {
        case 64:
          for (const s of [-1, 1]) {
            ellipse(x + 9 * s, y - 15, 8.6, 7.3, metal)
            ellipse(x + 9 * s, y - 15, 7, 5.7, j === 1 ? '#44505b' : '#c8dbd5')
            rect(x + 9 * s - 5, y - 18, 6, 1, pale)
          }
          rect(x - 3, y - 17, 6, 2, metal)
          break
        case 65: {
          const h = 78 + r() * 22
          rect(x - 11, y - h, 23, h, c)
          rect(x - 10, y - h, 4, h, '#ffffff3f')
          rect(x + 7, y - h, 4, h, '#00000046')
          for (let k = 0; k < 6; k++)
            rect(x - 11, y - 7 - 11 * k, 23, 2, i % 2 ? '#fffbe551' : '#26080837')
          ellipse(x, y - h, 11, 4, pale)
          ellipse(x, y - h, 6, 3, metal)
          break
        }
        case 66:
          ellipse(x - 2, y - 10, 22, 9, c)
          ellipse(x - 10, y - 18, 13, 13, c)
          ellipse(x - 10, y - 28, 11, 3, metal)
          rect(x - 23, y - 6, 42, 5, '#e3cdb1')
          for (let k = 0; k < 4; k++) rect(x - 5 + 3 * k, y - 24 + k * 2, 2, 6, pale)
          break
        case 67:
          rect(x - 12, y - 18, 24, 18, '#904734')
          rect(x - 15, y - 22, 30, 5, '#bc8551')
          for (let k = 0; k < 12; k++) {
            const u = x + 33 * (r() - 0.5),
              v = y - 24 - 19 * r()
            ellipse(u, v, 6, 7, k % 2 ? '#72a753' : '#406432')
            if (k % 3 === 0) ellipse(u, v - 5, 6, 5, c)
          }
          break
        case 68:
          if (i % 2 === 0) {
            ellipse(x, y - 28, 18, 23, metal)
            ellipse(x, y - 28, 12, 16, '#bd956b')
            ellipse(x, y - 28, 10, 14, metal)
            ellipse(x, y - 28, 9, 13, '#956d47')
          } else {
            rect(x - 4, y - 37, 9, 32, c)
            rect(x - 2, y - 49, 4, 22, '#aea288')
            rect(x - 12, y - 48, 24, 8, metal)
          }
          break
        case 69:
          rect(x - 28, y - 102, 56, 92, metal)
          rect(x - 24, y - 98, 48, 84, '#d9d5b7')
          rect(x - 20, y - 94, 40, 76, '#a6b9c4')
          ellipse(x, y - 23, 18, 15, c)
          rect(x - 21, y - 25, 42, 8, c)
          ellipse(x, y - 59, 16, 23, metal)
          ellipse(x, y - 50, 13, 19, '#d5ab8a')
          rect(x - 7, y - 54, 4, 2, metal)
          rect(x + 4, y - 54, 4, 2, metal)
          break
        case 70:
          rect(x - 12, y - 39, 23, 39, c)
          rect(x - 12, y - 36, 23, 16, pale)
          rect(x - 7, y - 32, 12, 3, metal)
          rect(x - 12, y - 7, 23, 3, '#00000046')
          break
        default:
          for (let k = 0; k < 6; k++) {
            const u = x + 24 * (r() - 0.5),
              v = y - 12 - 22 * r()
            ellipse(u, v, 11, 11, j % 2 ? '#9ca940' : '#eea22f')
            ellipse(u - 3, v - 5, 3, 2, '#fff6b97f')
            ellipse(u + 3, v - 10, 4, 2, '#4a692d')
          }
          rect(x - 15, y - 12, 30, 12, '#b48542')
      }
    }
    rect(0, y, 256, 9, '#443930')
    rect(0, y, 256, 3, '#c8b68d')
    const under = g.createLinearGradient(0, y + 9, 0, y + 30)
    under.addColorStop(0, '#180b03a6')
    under.addColorStop(1, '#28190c00')
    g.fillStyle = under
    g.fillRect(0, y + 9, 256, 21)
  }
  rect(0, 0, 256, 7, '#d5c39b')
  rect(0, 3, 256, 2, '#fff8df')
  for (const x of [0, 251]) rect(x, 0, 5, 256, metal)
}
function finishTile(g: Ctx, id: number, r: () => number) {
  if (id >= 64) return display(g, id, r)
  if (id <= 49) {
    windowTile(g, id, r)
    return
  }
  if (id === 63) {
    // Painted details of a narrow recessed service counter.
    g.fillStyle = '#3d3830'
    g.fillRect(0, 0, 256, 256)
    for (let row = 0; row < 16; row++)
      for (let col = 0; col < 8; col++) {
        g.fillStyle = r() > 0.2 ? '#a09276' : '#ae9d7f'
        g.fillRect(col * 32, row * 16, 31.3, 15)
      }
    g.fillStyle = '#574b38'
    g.fillRect(12, 19, 232, 19)
    g.fillRect(65, 80, 128, 134)
    g.fillStyle = '#d8c595'
    g.fillRect(17, 22, 222, 12)
    g.fillStyle = '#37372d'
    g.fillRect(69, 85, 120, 120)
    const shade = g.createLinearGradient(0, 28, 0, 150)
    shade.addColorStop(0, '#eddbb876')
    shade.addColorStop(1, '#84956e00')
    g.fillStyle = shade
    g.fillRect(0, 27, 256, 130)
    g.fillStyle = '#866e47'
    g.fillRect(0, 178, 256, 78)
    g.fillStyle = '#463426'
    g.fillRect(0, 173, 256, 7)
    g.fillStyle = '#c1b19d'
    g.fillRect(0, 164, 256, 9)
    g.fillStyle = '#692822'
    for (let j = 0; j < 6; j++) {
      g.fillRect(11 + 21 * j, 140 + r() * 6, 16, 24)
      g.fillStyle = ['#675c33', '#7c5638', '#845448', '#cebd91', '#545c4b', '#a33f2e'][j]
    }
    g.fillStyle = '#51443a'
    for (let k = 0; k < 8; k++) g.fillRect(k * 32, 180, 2, 76)
    return
  }
  if (id >= 61) {
    supplies(g, id, r)
    return
  }
  const stone = id === 53
  g.fillStyle = [
    '#998c76',
    '#b7b5a6',
    '#5f615b',
    '#686258',
    '#5e4435',
    '#9e3e33',
    '#486550',
    '#575b57',
    '#887767',
    '#3b4143',
    '#636963',
  ][id - 50]
  g.fillRect(0, 0, 256, 256)
  switch (id) {
    case 50:
    case 51: {
      if (id === 50) {
        for (let i = 0; i < 27; i++) {
          g.fillStyle = '#454948'
          g.fillRect(0, i * 10, 256, 2)
          g.fillStyle = '#c1bca8'
          g.fillRect(0, i * 10 + 2, 256, 2)
        }
        g.fillStyle = '#59554b'
        g.fillRect(91, 217, 74, 8)
        g.fillStyle = '#89877e'
        g.fillRect(91, 216, 74, 4)
      } else {
        g.strokeStyle = '#464c4a'
        g.lineWidth = 3
        for (let j = 0; j < 6; j++) g.strokeRect(171, 42 + 25 * j, 64, 9)
        g.fillStyle = '#3b4041'
        g.beginPath()
        g.ellipse(84, 128, 74, 109, 0, 0, Math.PI * 2)
        g.fill()
        g.strokeStyle = '#888984'
        g.lineWidth = 3
        for (let j = 1; j < 13; j++) {
          g.beginPath()
          g.ellipse(84, 128, 6 * j, 8.8 * j, 0, 0, Math.PI * 2)
          g.stroke()
        }
        for (let j = 0; j < 4; j++) {
          g.beginPath()
          g.moveTo(84, 128)
          g.lineTo(84 + 73 * Math.cos((j * Math.PI) / 2), 128 + 105 * Math.sin((j * Math.PI) / 2))
          g.stroke()
        }
        g.fillStyle = '#888b7c'
        g.beginPath()
        g.ellipse(84, 128, 13, 18, 0, 0, Math.PI * 2)
        g.fill()
      }
      break
    }
    case 52:
    case 53: {
      const cols = stone ? 4 : 6,
        rows = stone ? 9 : 7,
        w = 256 / cols,
        h = 256 / rows
      for (let i = 0; i < rows; i++)
        for (let j = -1; j < cols; j++) {
          const x = (j + (i % 2 && stone ? 0.5 : 0)) * w
          g.fillStyle = r() > 0.45 ? '#b1abb340' : '#120f184a'
          g.fillRect(x, i * h, w - 1, h - 1)
          g.fillStyle = '#201d1be0'
          g.fillRect(x, i * h, w, 2)
          g.fillStyle = '#c5bdaf4f'
          g.fillRect(x, i * h + 2, w, 1.7)
          if (!stone) {
            g.fillStyle = '#2b2b2b'
            g.fillRect(x, i * h, 10, h)
            g.fillStyle = '#a1a29c'
            g.fillRect(x + 6, i * h, 3, h)
          }
        }
      break
    }
    case 55:
    case 56: {
      for (let j = 0; j < 4; j++) {
        g.fillStyle = '#e4d6b7'
        g.fillRect(j * 64, 0, 18, 256)
        g.fillStyle = '#15131760'
        g.fillRect(j * 64 + 19, 0, 4, 256)
      }
      break
    }
    case 58:
    case 59: {
      for (let j = 0; j < 8; j++) {
        const u = j * 32
        g.fillStyle = '#232e285a'
        g.fillRect(u, 0, 5, 256)
        g.fillStyle = '#f7f8e859'
        g.fillRect(u + 5, 0, 3, 256)
      }
      break
    }
    default: {
      for (let j = 0; j < 16; j++) {
        g.fillStyle = '#d0b59640'
        g.fillRect(j * 16, 0, 1.3, 256)
        g.fillStyle = '#18150d6f'
        g.fillRect(j * 16 + 2, 0, 1.5, 256)
      }
    }
  }
}
const pane = new T.PlaneGeometry()
let atlas: T.MeshStandardMaterial | undefined
export function panel(
  b: Batch,
  id: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  angle = 0,
  rx = 0,
  repeatX = 1,
  repeatY = 1,
) {
  if (!atlas) {
    const r = rng(63002)
    const map = canvas(2048, 2304, (g) => {
      for (let j = 0; j < 72; j++) {
        const label = j < 32,
          w = label ? 512 : 256,
          h = label ? 128 : 256
        const x = label ? (j % 4) * 512 : (j % 8) * 256,
          y = label ? Math.floor(j / 4) * 128 : 1024 + Math.floor((j - 32) / 8) * 256
        g.save()
        g.translate(x, y)
        g.beginPath()
        g.rect(0, 0, w, h)
        g.clip()
        if (label) paintLabel(g, j)
        else finishTile(g, j, r)
        for (let k = 0; k < 920; k++) {
          g.fillStyle = r() > 0.5 ? '#140f1218' : '#ffe8a917'
          g.fillRect(w * r(), r() * h, r() * 3, r() * 2)
        }
        g.restore()
      }
    })
    map.anisotropy = 4
    atlas = new T.MeshStandardMaterial({ map, roughness: 0.55, side: T.FrontSide })
    atlas.name = '常山街屋 · 共享招牌与构件'
    const dusk = { value: 0 }
    atlas.onBeforeRender = () => {
      dusk.value = light.emissiveIntensity > 1 ? 1 : 0
    }
    atlas.onBeforeCompile = (shader) => {
      shader.uniforms.facadeDusk = dusk
      // Instance colour carries atlas index and integral repeat counts. Texture
      // derivatives use unwrapped UVs so repeated panes never show dark seams.
      shader.fragmentShader = 'uniform float facadeDusk;\n' + shader.fragmentShader
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '').replace(
        '#include <map_fragment>',
        `
      float kind=floor(vColor.r+.5);
      vec2 raw=vMapUv*max(vColor.gb,vec2(1.));
      vec2 size=kind<32.?vec2(.25,.0625):vec2(.125,.125);
      vec2 origin=kind<32.?vec2(mod(kind,4.)*.25,1.-(1.+floor(kind/4.))*.0625)
                         :vec2(mod(kind,8.)*.125,.375-floor((kind-32.)/8.)*.125);
      size.y*=8./9.;
      origin.y=(1.+8.*origin.y)/9.;
      vec2 coord=origin+size*mix(vec2(.013),vec2(.987),fract(raw));
      vec3 texel=textureGrad(map,coord,dFdx(raw)*size,dFdy(raw)*size).rgb;
      diffuseColor.rgb*=texel;
      if(kind<32.)totalEmissiveRadiance+=texel*(.135+.94*facadeDusk);
      if(kind>60.)totalEmissiveRadiance+=texel*(.18+.84*facadeDusk);
      if(kind==37.||kind==42.||kind==47.||kind==49.){
        diffuseColor.rgb=mix(texel*vec3(.59,.72,.83),texel,facadeDusk);
        totalEmissiveRadiance+=texel*(.027+1.09*facadeDusk);
      }
      if(kind>=32.&&kind<50.){
        vec2 p=fract(raw);
        if(kind==33.||kind==39.||kind==45.){
           float panes=smoothstep(.026,.16,texel.g)*(1.-smoothstep(.38,.58,texel.g));
           totalEmissiveRadiance+=panes*vec3(.42,.231,.092)*facadeDusk;
        }
        float shade=1.-.38*pow(p.y,8.)-.21*pow(1.-p.x,12.);
        diffuseColor.rgb*=shade;
        // Restrict the reflected light to the cool glass, off mullions
        // and warm curtains. Slide a distant roofline with the view ray.
        vec3 V=normalize(vViewPosition);
        vec3 ray=reflect(-V,normalize(vNormal))*mat3(viewMatrix);
        float sky=smoothstep(.03,.66,ray.y);
        float horizon=.08+.022*floor(fract(ray.x*7.)*4.);
        float weight=smoothstep(.005,.062,texel.b-texel.r)*(.044+.16*pow(1.-abs(dot(V,normalize(vNormal))),2.));
        vec3 shine=mix(vec3(.52,.63,.66),vec3(.32,.56,.86),sky);
        shine=mix(shine,vec3(.52,.28,.193),facadeDusk);
        totalEmissiveRadiance+=shine*weight*smoothstep(horizon-.07,horizon+.016,ray.y);
      }
    `,
      )
    }
    atlas.customProgramCacheKey = () => 'facade-atlas-v2'
  }
  b.add(pane, x, y, z, w, h, 1, atlas, rx, angle, 0, new T.Color(id, repeatX, repeatY), false)
}

let masonry: T.MeshStandardMaterial | undefined
export function plaster() {
  if (masonry) return masonry
  const r = rng(302)
  const tex = canvas(512, 512, (g) => {
    g.fillStyle = '#f2f2ee'
    g.fillRect(0, 0, 512, 512)
    for (let j = 0; j < 1200; j++) {
      const x = 512 * r(),
        y = 512 * r(),
        s = r() ** 2 * 39 + 1
      g.fillStyle = r() > 0.5 ? '#53452f08' : '#ffffff35'
      g.beginPath()
      g.ellipse(x, y, s, s * 1.84, r() * 0.15, 0, Math.PI * 2)
      g.fill()
    }
    for (let j = 0; j < 390; j++) {
      const x = 512 * r(),
        y = 512 * r(),
        length = r() * 125,
        width = r() * 6
      const drip = g.createLinearGradient(0, y, 0, y + length)
      drip.addColorStop(0, '#5646381b')
      drip.addColorStop(1, '#46301c00')
      g.fillStyle = drip
      g.fillRect(x, y, width, length)
    }
    for (let j = 0; j < 3; j++) {
      g.fillStyle = '#352e2726'
      g.fillRect(0, j * 171, 512, 1.6)
      g.fillStyle = '#ffffff50'
      g.fillRect(0, j * 171 + 1, 512, 1)
    }
    const img = g.getImageData(0, 0, 512, 512)
    for (let i = 0; i < img.data.length; i += 4) {
      const s = (r() + r() - 1) * 17
      for (let k = 0; k < 3; k++) img.data[i + k] += s
    }
    g.putImageData(img, 0, 0)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  masonry = new T.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.012, roughness: 0.94 })
  masonry.name = '常山街屋 · 粉刷墙与水渍'
  masonry.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <uv_vertex>',
      `
    #include <uv_vertex>
    vec3 widths=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vec2 size=vec2(abs(normal.x)>.5?widths.z:widths.x,abs(normal.y)>.5?widths.z:widths.y);
    vMapUv=uv*size/4.65;
    vBumpMapUv=vMapUv;
  `,
    )
    // Cooler apartment blocks use narrow glazed tiles. Resolve a fine grout
    // line only where the screen footprint can show it without shimmer.
    s.fragmentShader = s.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    vec2 grid = vMapUv * vec2(20., 52.);
    vec2 foot = max(fwidth(grid),vec2(.001));
    if (vColor.g > vColor.r + .014) {
      vec2 joint = abs(fract(grid+.5)-.5);
      vec2 seam = 1.-smoothstep(vec2(.0),foot+vec2(.025,.066),joint);
      seam *= 1.-smoothstep(vec2(.26),vec2(.89),foot);
      diffuseColor.rgb *= 1.-.21*max(seam.x,seam.y);
    }
    `,
    )
  }
  masonry.customProgramCacheKey = () => 'plaster-facade-v2'
  return masonry
}

// One transparent material for contact shading behind sills and under eaves.
let rain: T.MeshBasicMaterial | undefined
export function runoff(b: Batch, x: number, y: number, z: number, w: number, h: number) {
  if (!rain) {
    const map = canvas(256, 128, (g) => {
      const random = rng(706)
      const gradient = g.createLinearGradient(0, 0, 0, 128)
      gradient.addColorStop(0, '#261f18a8')
      gradient.addColorStop(0.14, '#30261749')
      gradient.addColorStop(0.4, '#41351f22')
      gradient.addColorStop(1, '#29261f00')
      g.fillStyle = gradient
      g.fillRect(0, 0, 256, 128)
      for (let i = 0; i < 160; i++) {
        const u = random() * 256,
          h = Math.pow(random(), 3) * 114 + 6
        const drip = g.createLinearGradient(0, 0, 0, h)
        drip.addColorStop(0, '#29281e50')
        drip.addColorStop(1, '#342c2400')
        g.fillStyle = drip
        g.fillRect(u, 0, 1 + 3 * random(), h)
      }
    })
    rain = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  }
  b.panel(x, y - h * 0.5, z, w, h, rain)
}
