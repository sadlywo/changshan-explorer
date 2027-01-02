import * as T from 'three'
import { canvas, rng } from '../world/materials'
import type { Batch } from '../world/batch'

const barkMap = canvas(256, 512, (g) => {
  const r = rng(5819)
  g.fillStyle = '#5a4737'
  g.fillRect(0, 0, 256, 512)
  for (let i = 0; i < 2400; i++) {
    let x = r() * 256,
      y = r() * 590 - 80
    g.lineWidth = 1 + r() ** 3 * 12
    g.strokeStyle = r() < 0.44 ? '#d1c9ad2d' : '#26191131'
    g.beginPath()
    g.moveTo(x, y)
    for (let k = 0; k < 6; k++) {
      x += r() * 7 - 3.5
      y += r() * 17
      g.lineTo(x, y)
    }
    g.stroke()
  }
})
const bark = new T.MeshStandardMaterial({ map: barkMap, bumpMap: barkMap, bumpScale: 0.012 })
const stem = new T.CylinderGeometry(0.345, 0.535, 1, 9)
const card = new T.PlaneGeometry()
const branchMap = canvas(384, 384, (g) => {
  const r = rng(361)
  g.lineCap = 'round'
  for (let j = 0; j < 23; j++) {
    const t = j * 2.39996,
      b = 50 + r() * 119
    const x = 192 + Math.cos(t) * b,
      y = 183 + Math.sin(t) * b * 0.83
    g.beginPath()
    g.moveTo(190, 205)
    g.quadraticCurveTo((190 + x) * 0.5, (205 + y) * 0.5 - 32, x, y)
    g.lineWidth = 2.4
    g.strokeStyle = '#7c7060'
    g.stroke()
    for (let k = 0; k < 68; k++) {
      const a = k * 2.4 + t,
        d = 72 * r() ** 0.66
      const lx = x + Math.cos(a) * d,
        ly = y + Math.sin(a) * d * 0.82
      if (Math.hypot(lx - 192, (ly - 192) * 1.08) > 182 + r() * 8) continue
      const l = Math.min(255, Math.floor(221 + r() * 69 - ly * 0.26))
      g.fillStyle = 'rgb(' + l + ',' + l + ',' + Math.floor(0.93 * l) + ')'
      g.beginPath()
      g.ellipse(lx, ly, 5 + r() * 8, 2.3 + r() * 3.8, a * 0.23 + ly * 0.02, 0, 6.29)
      g.fill()
    }
  }
})
const foliage = new T.MeshLambertMaterial({ map: branchMap, alphaTest: 0.29, side: T.DoubleSide })
const seedpods = new T.MeshLambertMaterial({
  side: T.DoubleSide,
  alphaTest: 0.38,
  map: canvas(192, 192, (g) => {
    const r = rng(724)
    for (let i = 0; i < 17; i++) {
      const x = 86 + r() * 96 - 48,
        y = 14 + r() * 132
      g.fillStyle = i % 2 ? '#fff1c3' : '#dad4b3'
      for (let j = 0; j < 19; j++) {
        g.beginPath()
        g.ellipse(x + r() * 48 - 21, y + r() * 32, 3 + r() * 3, 3 + r() * 6, 0.27 * r(), 0, 6.29)
        g.fill()
      }
    }
  }),
})
const colors = ['#6d9340', '#547839', '#86a64f', '#658334', '#568043', '#85a252', '#759341']
const low = new T.IcosahedronGeometry(0.5)
const shade = new T.Color('#425934')
const forkStem = new T.CylinderGeometry(0.22, 0.5, 1, 6)
export function streetTree(b: Batch, id: number, near: boolean, forest = false, floral = false) {
  const r = rng(id * 73 + 917)
  const h = 3.65 + r() * 1.95,
    w = 2.62 + r() * 1.37,
    thick = 0.266 + r() * 0.142
  const coat = new T.Color(colors[Math.floor(r() * colors.length)])
  const whitewash = forest ? 0 : 1.24 + r() * 0.24
  b.add(stem, 0, h * 0.47, 0, thick, h * 0.94, thick, near ? bark : '#564438')
  if (whitewash) b.add(stem, 0, whitewash * 0.5, 0, thick * 1.12, whitewash, thick * 1.12, '#dbd7c5')
  if (!near) {
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4,
        spread = j === 4 ? 0 : 0.44 * w
      b.add(
        low,
        Math.sin(a) * spread,
        h + 0.47 + (j === 4 ? 1.37 : r() * 0.68),
        Math.cos(a) * spread,
        w * 1.33,
        w * 1.12,
        w * 1.19,
        floral && j === 4 ? '#c2944f' : colors[(id + j) % colors.length],
        0.21,
        a,
        0.21,
      )
    }
    return
  }
  if (!forest) {
    b.box(0, 0.135, 0, 1.26, 0.042, 1.27, '#514835')
    for (const s of [-1, 1]) {
      b.box(0, 0.158, s * 0.64, 1.34, 0.075, 0.096, '#a09d91')
      b.box(s * 0.64, 0.158, 0, 0.096, 0.075, 1.31, '#bbb6a1')
      for (let j = -3; j <= 3; j++) b.box(j * 0.16, 0.156, 0.39 * s, 0.054, 0.014, 0.39, '#3a4137')
    }
  }
  b.ao(0, 0, w * 1.94, w * 1.69, forest ? 0.021 : 0.157)
  b.ao(0, 0, 0.98, 0.98, forest ? 0.022 : 0.161)
  for (let j = 0; j < 7; j++) {
    const a = j * 2.39996 + id * 0.071 + r() * 0.34,
      reach = w * (j === 6 ? 0.12 : 0.35 + r() * 0.28),
      x = Math.sin(a) * reach,
      z = Math.cos(a) * reach,
      y = h + 0.12 + r() * 0.94 + (j === 6 ? 1.42 : 0),
      base = h * (0.51 + r() * 0.27),
      dy = y - base
    b.add(
      forkStem,
      x * 0.5,
      base + dy * 0.5,
      z * 0.5,
      0.144,
      Math.hypot(reach, dy),
      0.144,
      bark,
      Math.atan2(reach, dy),
      a,
    )
    const size = w * (0.74 + r() * 0.35)
    for (let k = 0; k < 7; k++) {
      const t = k * 2.4 + a,
        rad = size * (k === 0 ? 0 : 0.14 + r() * 0.19),
        lift = (r() - 0.47) * 0.57
      const c = coat
        .clone()
        .lerp(shade, 0.18 + r() * 0.34 - lift)
        .multiplyScalar(0.93 + r() * 0.38)
      b.add(
        card,
        x + Math.sin(t) * rad,
        y + lift * size,
        z + Math.cos(t) * rad,
        size,
        size * (0.64 + r() * 0.31),
        1,
        foliage,
        (r() - 0.47) * 2.9,
        t,
        (r() - 0.5) * 1.18,
        c,
        k < 3,
      )
    }
    if (floral) {
      const c = ['#e17741', '#edb335', '#ca593c', '#da8761', '#eeac37'][id % 5]
      for (let k = 0; k < 6; k++) {
        const angle = k * 2.4 + a,
          rad = 0.37 * size
        b.panel(
          x + Math.sin(angle) * rad,
          y + size * (0.16 + r() * 0.26),
          z + Math.cos(angle) * rad,
          0.6 + r() * 0.45,
          0.49 + r() * 0.34,
          seedpods,
          angle,
          0.54 - r(),
          r() < 0.28 ? '#efc547' : c,
        )
      }
    }
  }
}
