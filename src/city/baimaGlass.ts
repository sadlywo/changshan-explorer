import * as T from 'three'
import { canvas, night, rng } from '../world/materials'
import type { Batch } from '../world/batch'

// Separate exterior reflection from the warm curtains. Only actual transparent
// panes are used in the two rooms where the player can look back at the street.
export const clearPane = new T.MeshStandardMaterial({
  color: '#85abb4',
  transparent: true,
  opacity: 0.147,
  roughness: 0.22,
  depthWrite: false,
  side: T.DoubleSide,
})
export const lit = new T.MeshStandardMaterial({
  color: '#fff1cf',
  emissive: '#ffdd9d',
  emissiveIntensity: 0.77,
})
export const copper = '#a66e47'
const cache = new Map<number, T.MeshStandardMaterial>()
export function blueGlass(i: number) {
  let m = cache.get(i)
  if (m) return m
  const r = rng(281 + i)
  const map = canvas(192, 360, (g) => {
    const sky = g.createLinearGradient(0, 0, 62, 364)
    sky.addColorStop(0, '#86b6cb')
    sky.addColorStop(0.42, i % 2 ? '#b6dbeb' : '#99d4ee')
    sky.addColorStop(1, '#6da6bf')
    g.fillStyle = sky
    g.fillRect(0, 0, 192, 360)
    g.fillStyle = '#effafa26'
    for (let j = 0; j < 6; j++) g.fillRect(r() * 180, 0, r() * 18, 360)
    for (let j = 0; j < 10; j++) {
      g.fillStyle = '#25363654'
      g.fillRect(j * 24, 291 + r() * 46, 25, 91)
    }
    for (let j = 0; j < 91; j++) {
      g.fillStyle = r() > 0.5 ? '#303e4344' : '#b2d0c922'
      g.beginPath()
      g.arc(r() * 192, 321 + 64 * r() - 24 * Math.cos(j + i), 6 + r() * 19, 0, Math.PI * 2)
      g.fill()
    }
    if (i % 3 === 0) {
      g.fillStyle = '#e6e4d949'
      g.fillRect(0, 0, 192, 111)
      for (let j = 0; j < 16; j++) {
        g.fillStyle = '#56504444'
        g.fillRect(0, 7 * j, 192, 2)
      }
    }
    g.fillStyle = '#14212644'
    g.fillRect(0, 0, 192, 13)
    g.fillRect(0, 0, 9, 360)
  })
  const glow = canvas(192, 360, (g) => {
    g.fillStyle = '#2a1b15'
    g.fillRect(0, 0, 192, 360)
    const gradient = g.createLinearGradient(0, 0, 0, 360)
    gradient.addColorStop(0, '#34211b')
    gradient.addColorStop(0.18, '#ffcb80')
    gradient.addColorStop(1, '#c6803d')
    g.fillStyle = gradient
    g.fillRect(0, 8, 192, i % 3 ? 351 : 108)
    if (i % 3 === 0) g.fillRect(0, 219, 192, 139)
    for (let j = 0; j < 13; j++) {
      g.fillStyle = '#491c0d30'
      g.fillRect(j * 16, 0, r() * 11, 360)
    }
    g.fillStyle = '#1f1b1a'
    g.fillRect(12 + 65 * r(), 283, 65, 77)
    g.fillRect(0, 345, 192, 15)
  })
  m = new T.MeshStandardMaterial({
    map,
    emissiveMap: glow,
    emissive: i < 4 ? '#ffead1' : '#142b42',
    roughness: 0.24,
    emissiveIntensity: 0.04,
  })
  night.push(m)
  cache.set(i, m)
  return m
}

export function innLettering(b: Batch) {
  const map = canvas(1536, 260, (g) => {
    g.fillStyle = '#ffffff'
    g.beginPath()
    for (const [x, y] of [
      [16, 154],
      [97, 16],
      [144, 16],
      [64, 154],
      [16, 154],
    ])
      g.lineTo(x, y)
    g.fill()
    for (const [x, y] of [
      [126, 154],
      [207, 16],
      [160, 16],
      [80, 154],
      [126, 154],
    ])
      g.lineTo(x, y)
    g.fill()
    g.beginPath()
    for (const [x, y] of [
      [191, 154],
      [162, 103],
      [185, 62],
      [237, 154],
      [191, 154],
    ])
      g.lineTo(x, y)
    g.fill()
    g.font = 'bold 50px Arial'
    g.fillText('A i f e i', 59, 232)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = 'bold 193px "Microsoft YaHei",sans-serif'
    Array.from('艾扉酒店').forEach((c, i) => g.fillText(c, 433 + i * 322, 135))
  })
  const title = new T.MeshStandardMaterial({
    map,
    alphaTest: 0.45,
    emissive: '#fcf7e3',
    emissiveIntensity: 0.21,
  })
  night.push(title)
  const shade = new T.MeshStandardMaterial({ map, color: '#484547', alphaTest: 0.42 })
  for (let j = 0; j < 3; j++)
    b.panel(3.59, 4.796 - j * 0.013, 6.079 - 0.05 * j, 7.39, 1.23, j ? shade : title)
  const small = canvas(640, 82, (g) => {
    g.font = 'bold 74px "Microsoft YaHei"'
    g.fillStyle = '#fff'
    g.fillText('如家旗下品牌', 15, 69, 610)
  })
  const second = title.clone()
  second.map = small
  night.push(second)
  b.panel(7.045, 3.608, 8.538, 3.02, 0.39, second)
}

// Pile stripes, a dark skirting and a soft pool of light along the wall.
export const carpet = new T.MeshStandardMaterial({
  roughness: 0.97,
  map: canvas(1024, 384, (g) => {
    const r = rng(903)
    g.fillStyle = '#9d9387'
    g.fillRect(0, 0, 1024, 384)
    for (let j = 0; j < 17000; j++) {
      const a = r() ** 3
      g.fillStyle = r() > 0.5 ? '#35271f42' : '#ffeece55'
      g.fillRect(1024 * r(), 384 * r(), 1.3 + a * 4, 6 + 116 * a)
    }
    const edge = g.createLinearGradient(0, 0, 0, 384)
    edge.addColorStop(0, '#30261cb8')
    edge.addColorStop(0.12, '#443a2d19')
    edge.addColorStop(0.5, '#f1e3d112')
    edge.addColorStop(0.88, '#443a2d19')
    edge.addColorStop(1, '#30261cb8')
    g.fillStyle = edge
    g.fillRect(0, 0, 1024, 384)
  }),
})
export const marble = new T.MeshStandardMaterial({
  roughness: 0.48,
  map: canvas(1024, 1024, (g) => {
    const r = rng(653)
    g.fillStyle = '#efe5d5'
    g.fillRect(0, 0, 1024, 1024)
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 9; j++) {
        const a = 1024 / 9
        g.strokeStyle = '#68584955'
        g.lineWidth = 1
        g.strokeRect(i * a + 0.5, j * a + 0.5, a - 1, a - 1)
        g.fillStyle = r() > 0.54 ? '#cba97514' : '#fff8dd20'
        g.fillRect(i * a, j * a, a, a)
      }
    for (let j = 0; j < 17000; j++) {
      g.fillStyle = r() > 0.5 ? '#ffffff3e' : '#76635713'
      g.fillRect(1024 * r(), 1024 * r(), 16 * r(), 1 + 1.2 * r())
    }
  }),
})
export const tapestry = new T.MeshStandardMaterial({
  map: canvas(768, 432, (g) => {
    const r = rng(216)
    g.fillStyle = '#eedcc1'
    g.fillRect(0, 0, 768, 432)
    g.fillStyle = '#cf8455'
    g.beginPath()
    g.arc(541, 127, 46, 0, Math.PI * 2)
    g.fill()
    for (let i = 0; i < 5; i++) {
      g.beginPath()
      g.moveTo(0, 343)
      g.fillStyle = ['#c9bfa5', '#9da99c', '#839892', '#59756a', '#475f57'][i]
      for (let x = 0; x <= 768; x++)
        g.lineTo(x, 110 + 47 * i + 64 * Math.cos(x / 128 + i * 7) + 17 * Math.sin(x / 23 + i) + r() * 5)
      g.lineTo(768, 375)
      g.lineTo(0, 375)
      g.fill()
    }
    g.fillStyle = '#bfc6b9'
    g.fillRect(0, 369, 768, 63)
    for (let j = 0; j < 96; j++) {
      g.fillStyle = j % 2 ? '#fff4d280' : '#5a817676'
      g.fillRect(r() * 765, 369 + 62 * r(), r() * 59, 2)
    }
    g.fillStyle = '#3a4c43'
    for (let j = 0; j < 7; j++) {
      const y = 309 - 21 * j,
        w = 34 - j * 3
      g.fillRect(227 - w * 0.58, y - 21, w * 1.16, 25)
      g.beginPath()
      g.moveTo(227 - w, y - 17)
      g.lineTo(227, y - 34)
      g.lineTo(227 + w, y - 17)
      g.fill()
    }
    g.fillRect(225, 139, 4, 31)
    g.fillStyle = '#953b2a'
    g.fillRect(697, 37, 22, 22)
  }),
})
