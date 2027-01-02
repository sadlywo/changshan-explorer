import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, night, rng } from '../world/materials'
import { studioScenery } from './studioScenery'

// Fictional traders. Storefront printing, product boards and the department
// store hoarding share a single material and a single geometry per city cell.
const signs = [
  ['天马照相馆', '照 相    ·    冲 印    ·    放 大', '#382d24', '#efd294'],
  ['老西门贡面', '手拉细面       当日现煮', '#324753', '#ffd396'],
  ['三衢胡柚行', '常 山 胡 柚     ·     自 产 自 销', '#493324', '#f1c15f'],
  ['大众理发', '理  发    ·    修  面', '#aeccc4', '#263f4b'],
  ['南 货 店', '糖果   糕点   烟酒   日用', '#922e24', '#f4db95'],
  ['竹器作坊', '竹 篮    ·    箩 筐    ·    晒 匾', '#ddd1af', '#563121'],
  ['济民药铺', '中 药 饮 片     ·     参 茸 补 品', '#322420', '#ead2a1'],
  ['修配锁匙', '配钥匙    ·    换锁芯', '#213852', '#f9e2a6'],
  ['百   货   大   楼', '', '#ddcdb9', '#732519'],
  ['红旗面馆', '手工贡面    ·    小馄饨', '#385043', '#fff0c6'],
  ['柚香果饮', '常  山  胡  柚     ·     鲜  榨  果  饮', '#848e97', '#ffdd4c'],
  ['春风发艺', '男 女 理 发', '#622526', '#faf2d8'],
  ['大街食品店', '副食品   调味品   糕点', '#b5cadb', '#923e31'],
  ['青篾坊', '农 具    ·    竹 编', '#4e4231', '#ffdd93'],
  ['三衢茶庄', '高 山 云 雾    ·    春 茶', '#234131', '#faedc8'],
  ['精修钟表', '手 表    ·    挂 钟', '#d7cfc1', '#8c3522'],
  ['红旗布店', '布 匹    ·    来 料 加 工', '#393f54', '#dedbc7'],
  ['老式修伞', '修 伞    ·    配 伞 骨', '#79261d', '#f9dfb4'],
]
export function fascia(id: number) {
  return signs[id < 9 ? id : id - 11][2]
}
let backdrop: T.MeshStandardMaterial | undefined
let atlas: T.MeshStandardMaterial | undefined
const quad = new T.PlaneGeometry()
function makePrint() {
  const r = rng(9908)
  const map = canvas(2048, 2048, (g) => {
    const rect = (x: number, y: number, w: number, h: number, c: string) => {
      g.fillStyle = c
      g.fillRect(x, y, w, h)
    }
    const label = (
      s: string,
      x: number,
      y: number,
      size: number,
      c: string,
      w = 465,
      family = 'KaiTi, STKaiti, SimSun, serif',
    ) => {
      g.font = 'bold ' + size + 'px ' + family
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = c
      g.fillText(s, x, y, w)
    }
    for (let id = 0; id < 32; id++) {
      g.save()
      g.translate((id % 4) * 512, Math.floor(id / 4) * 256)
      g.beginPath()
      g.rect(0, 0, 512, 256)
      g.clip()
      if (id < 9 || (id >= 20 && id <= 28)) {
        const [name, sub, bg, fg] = signs[id < 9 ? id : id - 11]
        rect(0, 0, 512, 256, bg)
        g.scale(1, 2)
        if (id !== 8 && id !== 21) {
          g.lineWidth = 2
          g.strokeStyle = fg
          g.strokeRect(6, 5, 500, 118)
          if (id % 2 === 0) {
            for (const x of [10, 488]) for (const y of [9, 105]) g.strokeRect(x, y, 14, 14)
            for (let j = 0; j < 256; j++) rect(r() * 512, r() * 128, 20 + r() * 80, 0.7, '#ffecb208')
          }
        }
        const font = [1, 3, 4, 7].includes(id) ? 'Microsoft YaHei, sans-serif' : undefined
        label(name, 258, id === 8 ? 72 : 55, id === 8 ? 84 : 74, '#110d0c69', 449, font)
        label(name, 256, id === 8 ? 69 : 52, id === 8 ? 84 : 74, fg, 449, font)
        if (sub) label(sub, 256, 103, 23, fg, 390, 'SimSun, serif')
      } else if (id === 9) {
        // Hand-drawn vintage development poster for the chamfer, no external photos.
        const sky = g.createLinearGradient(0, 0, 0, 245)
        sky.addColorStop(0, '#7396ad')
        sky.addColorStop(0.77, '#f7e8cb')
        sky.addColorStop(1, '#ccb99e')
        g.fillStyle = sky
        g.fillRect(0, 0, 512, 256)
        label('常 山 新 貌', 137, 32, 35, '#e9ddc7', 201)
        label('CHANGSHAN', 127, 57, 12, '#efe6d0')
        for (let j = 0; j < 2; j++)
          for (let k = 0; k < 42; k++) {
            const h = 25 + Math.sin(k * 0.4) * 13 + Math.sin(k * 0.23) * 21 + r() * 27
            rect(k * 13, 148 - h + j * 16, 15, h, j ? '#8d9d91' : '#96a8a8')
          }
        for (let i = 0; i < 10; i++) {
          const x = 21 + i * 48,
            y = 116 - Math.sin(i * 0.32) * 28 + r() * 11
          rect(x, y - 6, 42, 185 - y, '#d0ae85')
          rect(x + 5, y, 43, 182 - y, i % 2 ? '#f0d5a2' : '#f3e1c1')
          for (let j = 0; j < 6; j++)
            for (let k = 0; k < 4; k++) rect(x + 9 + 9 * k, y + 4 + j * 12, 6, 7, '#977869')
          for (let j = 0; j < 5; j++) rect(x + 4, y + 11 + j * 12, 44, 2, '#fff1da')
        }
        for (let i = 0; i < 65; i++) {
          g.beginPath()
          g.arc(512 * r(), 166 + r() * 14, 4 + r() * 8, 0, Math.PI * 2)
          g.fillStyle = r() > 0.5 ? '#7e875e' : '#86885c'
          g.fill()
        }
        rect(0, 193, 512, 3, '#b56a48')
        label('天 马 镇    ·    十 字 街', 255, 214, 19, '#92533e')
      } else if (id === 10) {
        rect(0, 0, 512, 256, '#271c19')
        // L08 describes old wedding portraits and colour family groups.
        // Original tiny illustrations, with no likenesses or source images.
        const ellipse = (x: number, y: number, rx: number, ry: number, ink: string, tilt = 0) => {
          g.beginPath()
          g.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2)
          g.fillStyle = ink
          g.fill()
        }
        function portrait(x: number, y: number, scale: number, person: number, colour: boolean) {
          g.save()
          g.translate(x, y)
          g.scale(scale, scale)
          const dark = colour ? '#312621' : '#2e2824',
            skin = colour ? '#e9b390' : '#dcd1be'
          const jacket = colour
            ? ['#373c44', '#ebd2a8', '#892927', '#3d595c', '#975f3e'][person % 5]
            : ['#34312d', '#c4baa3', '#514932'][person % 3]
          ellipse(0, 19, 22, 13, jacket)
          rect(-3, 2, 6, 10, colour ? '#b38564' : '#a49178')
          ellipse(0, -6, 10.6, person % 2 ? 15 : 11.3, dark)
          ellipse(0, -4, 8.06, 10.38, skin, 0.037 * person)
          ellipse(-2, -13, 7.8, 3.15, dark, person % 2 ? -0.37 : 0.29)
          for (const s of [-1, 1]) {
            ellipse(s * 3.29, -5.23, 1.64, 0.87, dark)
            ellipse(s * 4, 14, 2.13, 4.79, '#e9e4d4', s * 0.68)
          }
          rect(-2, 1.6, 4, 0.98, colour ? '#914635' : '#695347')
          if (person % 4 === 1) ellipse(6, -14, 2.52, 2.52, colour ? '#ca3f31' : '#d4d1be')
          g.restore()
        }
        for (let j = 0; j < 2; j++)
          for (let k = 0; k < 4; k++) {
            const x = 9 + k * 125,
              y = 8 + j * 123
            const colored = j === 1
            rect(x, y, 118, 115, '#a1804d')
            rect(x + 2, y + 2, 114, 111, '#efe4ce')
            rect(
              x + 8,
              y + 8,
              102,
              95,
              colored ? ['#a7402c', '#6c7b89', '#9b7054', '#5d7671'][k] : '#928a7a',
            )
            g.save()
            g.beginPath()
            g.rect(x + 8, y + 8, 102, 95)
            g.clip()
            if (k === 2) portrait(x + 59, y + 52, 2.14, k + j, colored)
            else {
              portrait(x + 39, y + 49, 1.6, k + 1, colored)
              portrait(x + 79, y + 48, 1.69, k + 2, colored)
              if (colored) portrait(x + 57, y + 79, 1.19, k + 3, true)
            }
            g.restore()
            rect(x + 29, y + 106, 61, 2, '#af9263')
          }
      } else if (id === 11) {
        rect(0, 0, 512, 256, '#f3dbaf')
        ;['排骨贡面', '辣炒粉干', '三鲜面', '常山索面', '肉丝面', '小馄饨'].forEach((s, i) => {
          const x = 130 + (i % 2) * 250,
            y = 52 + Math.floor(i / 2) * 79
          label(s, x, y, 45, '#853e22', 207)
          rect(x - 110, y + 33, 220, 2, '#b99b75')
        })
      } else if (id === 12) {
        rect(0, 0, 512, 256, '#40291d')
        ;[
          '白芷',
          '黄芪',
          '茯苓',
          '陈皮',
          '甘草',
          '枸杞',
          '山楂',
          '白术',
          '党参',
          '当归',
          '麦冬',
          '桔梗',
        ].forEach((s, i) => {
          const x = 6 + (i % 4) * 126,
            y = 6 + Math.floor(i / 4) * 82
          rect(x, y, 122, 78, '#7c4226')
          rect(x + 4, y + 3, 111, 68, '#6b301d')
          rect(x + 21, y + 10, 76, 35, '#d6b975')
          label(s, x + 60, y + 28, 29, '#31211c')
          rect(x + 47, y + 54, 26, 7, '#dcac67')
        })
      } else if (id < 16) {
        const [name, bg, ink] = [
          ['胡 柚 鲜 果', '#f2cb6c', '#493521'],
          ['老 式 理 发', '#f2eee3', '#933228'],
          ['换 锁 修 伞', '#dd4025', '#ffe9c3'],
        ][id - 13]
        rect(0, 0, 512, 256, bg)
        g.scale(1, 2)
        label(name, 256, 68, 88, ink)
      } else if (id === 16) {
        // The studio print now uses its own cloth. Advance by the original
        // landscape's sample count so later shop tiles keep their patina.
        for (let j = 0; j < 4 * 257 + 3 * 200; j++) r()
      } else if (id === 17) {
        rect(0, 0, 512, 256, '#243725')
        for (let i = 0; i < 225; i++) {
          const x = 512 * r(),
            y = 256 * r()
          g.beginPath()
          g.ellipse(x, y, 27, 9, r() * Math.PI, 0, Math.PI * 2)
          g.fillStyle = ['#485c36', '#5a6936', '#34482e', '#87924f'][i % 4]
          g.fill()
        }
        for (let j = 0; j < 15; j++) {
          const x = r() * 510,
            y = r() * 251
          g.beginPath()
          g.arc(x, y, 18 + r() * 8, 0, Math.PI * 2)
          g.fillStyle = ['#ba8632', '#d59d3a', '#cdaf46'][j % 3]
          g.fill()
        }
        rect(95, 75, 322, 107, '#352216bb')
        label('常山胡柚', 256, 119, 60, '#fff2d8')
        label('三 衢 山 下    ·    柚 香 十 里', 256, 161, 21, '#efd098')
      } else if (id === 18) {
        rect(0, 0, 512, 256, '#6d482e')
        for (let i = 0; i < 42; i++)
          for (let j = 0; j < 22; j++) {
            const c = ['#9b7b51', '#a8885d', '#917549'][(j + i) % 3]
            rect(i * 13, j * 12, (j + i) % 2 ? 12 : 10, (j + i) % 2 ? 9 : 11, c)
            if ((j + i) % 2) rect(i * 13, j * 12, 12, 2, '#c9a96c')
            else rect(i * 13, j * 12, 2, 11, '#c6a467')
          }
      } else if (id === 19) {
        rect(0, 0, 512, 256, '#514737')
        for (let i = 0; i < 18; i++)
          for (let j = 0; j < 4; j++) {
            const x = i * 28 + 16,
              y = j * 60 + 19,
              c = ['#d5bf8a', '#c4bca7', '#cf9744'][(j + i) % 3]
            g.beginPath()
            g.arc(x, y, 6, 0, Math.PI * 2)
            g.lineWidth = 3
            g.strokeStyle = c
            g.stroke()
            rect(x - 3, y + 4, 6, 19 + r() * 13, c)
            rect(x - 2, y + 22, 10, 3, c)
            rect(x - 2, y + 26, 8, 3, c)
          }
      } else if (id === 29) {
        rect(0, 0, 512, 256, '#382418')
        for (let j = 0; j < 3; j++)
          for (let k = 0; k < 7; k++) {
            const x = k * 72 + 9,
              y = j * 83 + 12
            rect(x + 4, y, 55, 8, '#bea067')
            rect(x, y + 8, 63, 64, ['#83734b', '#546342', '#813124'][j])
            rect(x + 16, y + 18, 31, 38, '#d8bc84')
            label('茶', x + 32, y + 39, 27, '#433218')
            rect(x - 5, y + 72, 72, 6, '#9b6145')
          }
      } else if (id === 30) {
        rect(0, 0, 512, 256, '#544136')
        for (let j = 0; j < 2; j++)
          for (let k = 0; k < 4; k++) {
            const x = k * 124 + 70,
              y = j * 121 + 67
            g.save()
            g.translate(x, y)
            g.beginPath()
            g.arc(0, 0, 53, 0, Math.PI * 2)
            g.fillStyle = '#e9dbc3'
            g.fill()
            g.strokeStyle = j ? '#7e3929' : '#a18a5f'
            g.lineWidth = 7
            g.stroke()
            for (let i = 0; i < 12; i++) {
              rect(-2, -45, 4, 9, '#31251e')
              g.rotate(Math.PI / 6)
            }
            for (const len of [24, 36]) {
              g.rotate(r() * 6.28)
              rect(-2, -len, 4, len + 3, '#201c19')
            }
            g.restore()
          }
      } else {
        for (let j = 0; j < 21; j++) {
          const x = j * 25
          rect(x, 0, 25, 256, ['#793433', '#555b74', '#c4b394', '#874337', '#3d5354', '#96674a'][j % 6])
          rect(x, 0, 3, 256, '#18121844')
          for (let k = 0; k < 15; k++) rect(x + 6, k * 17, 9, 3, '#deb88666')
        }
      }
      for (let j = 0; j < 2100; j++)
        rect(512 * r(), 256 * r(), 1 + r() * 3, 1 + r() * 4, r() > 0.45 ? '#120a0716' : '#ffdc9b11')
      g.restore()
    }
  })
  const mat = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#c2ad89',
    emissiveIntensity: 0.048,
    roughness: 0.75,
  })
  mat.name = '老城 · 橱窗与老招牌'
  night.push(mat)
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
    vMapUv = (vMapUv*vec2(.988,.976)+vec2(.006,.012)+vec2(mod(instanceColor.r,4.),7.-floor(instanceColor.r/4.))) / vec2(4.,8.);
    vEmissiveMapUv = vMapUv;`,
    )
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '')
  }
  return mat
}
export function print(
  b: Batch,
  id: number,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  angle = 0,
) {
  if (id === 16) {
    backdrop ??= studioScenery()
    b.add(quad, x, y, z, w, h, 1, backdrop, 0, angle, 0, undefined, false)
    return
  }
  atlas ??= makePrint()
  b.add(quad, x, y, z, w, h, 1, atlas, 0, angle, 0, new T.Color(id, 0, 0), false)
}

// L09 shows air between the four character shapes. Relief is a visual
// interpretation of the dark contours, not a tracing of the original font.
let shopLetters: T.MeshStandardMaterial | undefined
export function raisedLetters(b: Batch, width: number, y: number, height: number) {
  shopLetters ??= new T.MeshStandardMaterial({
    map: canvas(1536, 240, (g) => {
      g.font = 'bold 198px KaiTi, STKaiti, SimSun, serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = '#fff'
      for (let i = 0; i < 4; i++) {
        g.save()
        g.translate(768 + (i - 1.5) * 447, 121)
        g.transform(1, 0.015 * (1.5 - i), -0.133, 1, 0, 0)
        g.fillText('百货大楼'[i], 0, 0, 222)
        g.restore()
      }
    }),
    alphaTest: 0.38,
    roughness: 0.75,
  })
  b.panel(0.033, y - 0.022, 0.354, width, height, shopLetters, 0, 0, '#b0a391')
  for (let j = 0; j < 5; j++)
    b.panel(0, y, 0.366 + j * 0.014, width, height, shopLetters, 0, 0, j === 4 ? '#85342a' : '#512a24')
}
