import * as T from 'three'
import { canvas, rng, night } from '../world/materials'
import { diningRecords, type Shop } from './diningFloor'
const brush = 'KaiTi, STKaiti, FangSong, serif'
const signs = new Map<Shop, T.MeshStandardMaterial>()
export function fascia(key: Shop) {
  const m = signs.get(key)
  if (m) return m
  const name = diningRecords[key].name.split(' · ')[1],
    hill = key === 'chungeng',
    noodles = key === 'yaoji'
  const bg = {
    chungeng: '#112439',
    duoyuan: '#8b2d48',
    yaoji: '#84281a',
    tiantian: '#e5c895',
    dazhong: '#f0e9dc',
    donglu: '#fcf9f1',
  }[key]
  const tex = canvas(2048, 320, (g) => {
    g.fillStyle = bg
    g.fillRect(0, 0, 2048, 320)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    if (hill) {
      g.strokeStyle = '#31678a'
      g.lineWidth = 2
      for (let j = 0; j < 16; j++)
        for (let i = 0; i < 62; i++) {
          g.beginPath()
          g.arc(i * 35 + (j % 2) * 17.5, j * 24, 18, Math.PI, Math.PI * 2)
          g.stroke()
        }
      g.shadowBlur = 14
      g.shadowColor = '#3ebaff'
      for (let s of [1, -1]) {
        g.save()
        g.translate(1024, 0)
        g.scale(s, 1)
        for (let k = 0; k < 4; k++) {
          g.beginPath()
          for (let [x, y] of [
            [260, 202],
            [443, 82],
            [495, 106],
            [693, 24],
            [744, 64],
            [826, 91],
            [909, 59],
            [1024, 139],
          ])
            g.lineTo(x, y + k * 28)
          g.strokeStyle = k ? '#376793' : '#effdff'
          g.lineWidth = k ? 3 : 8
          g.stroke()
        }
        g.restore()
      }
      g.fillStyle = '#0b2436'
      g.fillRect(572, 65, 904, 235)
      g.strokeStyle = '#d7fcff'
      g.lineWidth = 5
      g.strokeRect(572, 65, 904, 235)
    } else {
      g.strokeStyle = noodles || key === 'duoyuan' ? '#f9dda0' : '#4b3931'
      g.lineWidth = 6
      g.strokeRect(8, 8, 2032, 304)
    }
    const spacing = hill ? 205 : name.length > 4 ? 298 : 407
    Array.from(name).forEach((c, i) => {
      g.save()
      g.translate(1024 + (i - (name.length - 1) / 2) * spacing, hill ? 183 : 156)
      g.font =
        '900 ' +
        (hill ? 176 : key === 'donglu' ? 224 : 211) +
        'px ' +
        (key === 'donglu' || key === 'duoyuan' ? 'Microsoft Yahei,sans-serif' : brush)
      if (key === 'dazhong') g.transform(1, -0.048, -0.17, 1, 0, 0)
      if (!hill) {
        g.shadowColor = '#220d0e96'
        g.shadowBlur = 12
        g.fillStyle = '#4e2621'
        g.fillText(c, 4, 12)
        g.shadowBlur = 0
        g.strokeStyle = '#ebcca0'
        g.lineWidth = 6
        g.strokeText(c, 0, 1)
      }
      g.fillStyle =
        hill || key === 'duoyuan'
          ? '#fcffff'
          : noodles
            ? '#ffe8ac'
            : key === 'tiantian'
              ? '#3c2d23'
              : '#c91917'
      g.fillText(c, 0, 0)
      g.restore()
    })
  })
  const made = new T.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: '#ffffff',
    emissiveIntensity: hill ? 0.68 : 0.19,
  })
  night.push(made)
  signs.set(key, made)
  return made
}
const dishes = [
  '辣椒炒肉',
  '口水鸡',
  '红烧鸡爪',
  '蒸臭豆腐',
  '红烧大头鱼',
  '椒盐小排',
  '家常豆腐',
  '红烧茄子',
  '生炒鸡',
  '炒脆肠',
  '清蒸鱼',
  '清炒时蔬',
  '黑鱼面',
  '干锅花菜',
  '蒸蛋',
  '白切鸡',
  '蛋炒饭',
  '炒粉干',
  '啤酒鸭',
  '剁椒蒸海鲈鱼',
  '红烧肉',
  '番茄炒蛋',
  '糖醋里脊',
  '丝瓜汤',
  '梅干菜扣肉',
  '蒜泥空心菜',
  '黄瓜',
  '辣子鸡',
  '炒腰花',
  '香菇青菜',
  '老鸭汤',
  '肉末豆腐',
]
export function handwritten(black: boolean) {
  const tex = canvas(1536, 616, (g) => {
    const r = rng(44)
    g.fillStyle = black ? '#252823' : '#ece9db'
    g.fillRect(0, 0, 1536, 616)
    for (let i = 0; i < 96000; i++) {
      g.fillStyle = i % 2 ? '#ffffff17' : '#41290b0a'
      g.fillRect(r() * 1536, r() * 616, 2, 2)
    }
    g.textBaseline = 'middle'
    if (black) {
      g.fillStyle = '#bf4327'
      g.fillRect(0, 0, 1536, 77)
      g.font = 'bold 57px sans-serif'
      g.textAlign = 'center'
      g.fillStyle = '#fff9df'
      g.fillText('常 山 柚 里 人 家', 768, 43)
    }
    const n = black ? 5 : 4
    for (let i = 0; i < n; i++) {
      const u = (1536 * i) / n
      g.fillStyle = black ? '#9b8e6b' : '#b5b4aa'
      g.fillRect(u, 0, 4, 616)
      g.textAlign = 'left'
      if (!black) {
        const category = ['点击率高的菜', '快手小炒', '小朋友的菜', '家常小炒'][i]
        g.font = 'bold 44px ' + brush
        g.fillStyle = '#92291c'
        Array.from(category).forEach((c, k) => g.fillText(c, u + 18, 106 + k * 76))
      }
      for (let j = 0; j < 9; j++) {
        const idx = (i * 9 + j + (black ? 16 : 0)) % dishes.length,
          y = (black ? 112 : 40) + j * (black ? 58 : 66)
        g.fillStyle = black ? '#f3e8c9' : '#302923'
        g.font = (black ? 34 : 36) + 'px ' + brush
        g.save()
        g.translate(u + (black ? 24 : 87), y + r() * 4)
        g.rotate(r() * 0.06 - 0.04)
        g.fillText(dishes[idx], 0, 0, 199)
        g.fillText(String(8 + (idx % 5) * 2), 220, 0)
        g.restore()
      }
    }
  })
  if (!black) return new T.MeshBasicMaterial({ map: tex, color: '#ede9de', toneMapped: false })
  return new T.MeshStandardMaterial({
    map: tex,
    roughness: 1,
    emissive: '#aaaaaa',
    emissiveMap: tex,
    emissiveIntensity: 0.31,
  })
}
// Small framed landscapes painted directly from polygons, not photographs.
export function panorama() {
  return new T.MeshStandardMaterial({
    map: canvas(1250, 706, (g) => {
      const r = rng(793)
      g.fillStyle = '#dac8ad'
      g.fillRect(0, 0, 1250, 706)
      g.fillStyle = '#fff5df'
      g.font = 'bold 88px ' + brush
      g.textAlign = 'center'
      g.shadowBlur = 9
      g.shadowColor = '#664324'
      g.shadowOffsetY = 6
      g.fillText('寻 味 常 山', 625, 114)
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 7; i++) {
          const x = 20 + i * 174,
            y = 194 + j * 165,
            w = 135 + r() * 29,
            h = 109 + r() * 40
          g.fillStyle = '#5d3523'
          g.fillRect(x, y, w, h)
          g.save()
          g.shadowBlur = 0
          g.shadowColor = 'transparent'
          g.fillStyle = '#fff3da'
          g.fillRect(x + 8, y + 8, w - 16, h - 16)
          g.beginPath()
          g.rect(x + 16, y + 16, w - 32, h - 32)
          g.clip()
          g.fillStyle = i % 3 ? '#b0cbd0' : '#fab887'
          g.fillRect(x, y, w, h)
          for (let k = 0; k < 3; k++) {
            g.fillStyle = ['#748c99', '#4b7664', '#91adb2'][k]
            g.beginPath()
            g.moveTo(x, y + h)
            for (let n = 0; n < 10; n++)
              g.lineTo(x + (n * w) / 9, y + h * (0.39 + k * 0.15 + r() * 0.19))
            g.lineTo(x + w, y + h)
            g.fill()
          }
          if ((i + j) % 2)
            for (let l = 0; l < 5; l++) {
              const u = x + w * 0.45,
                v = y + h * 0.66 - l * 11
              g.fillStyle = '#ece2cc'
              g.fillRect(u - 10, v, 20, 10)
              g.fillStyle = '#553e2b'
              g.beginPath()
              g.moveTo(u - 19 + l * 2, v)
              g.lineTo(u, v - 7)
              g.lineTo(u + 19 - l * 2, v)
              g.fill()
            }
          g.restore()
        }
    }),
  })
}
