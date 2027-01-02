import * as T from 'three'
import { Batch } from '../world/batch'
import { canvas, leaves, light, sign, rng, tile } from '../world/materials'
import { makeTower } from '../world/tower'
import { makeBike } from '../vehicles/bike'
import type { LocalBox } from './landmarkShapes'
import { faceWidth as tw, faceX as tx, faceZ as tz } from './postalFloor'
import spec from '../../data/overrides/clock-tower.json'

const p = spec.preview
const width = p.bayWidth * (p.baysLeft + p.baysRight + p.baysClock),
  roof = p.groundHeight + p.storeyHeight * p.officeStoreys
const jade = '#106955',
  deep = '#193e35',
  cream = '#f0e8cb',
  alloy = '#9baba7'
export const postBoxes: LocalBox[] = [
  [0, 0, width + 0.31, p.depth + 0.39, roof + 0.8],
  [tx, tz - p.drumDepth / 2 + 0.17, tw, p.drumDepth + 0.31, roof + p.dialAboveRoof + p.capAboveDial],
  [tx - 2.26, tz + 0.81, 0.57, 0.57, 1.87],
  [-14.17, 8.17, 1.96, 1.18, 2.96],
  [13.36, 8.06, 3.37, 0.76, 2.65],
  [-7.8, 7.91, 3.76, 0.48, 2.94],
  [-16.65, 13.7, 7.05, 2.28, 1.35],
  [-12.44, 13.55, 0.96, 0.51, 2.86],
  [-18.31, 9.17, 3.19, 2.15, 2.86],
  [-4.48, 11.03, 2.5, 0.68, 0.96],
  [13.56, 12.14, 5.48, 1.83, 1.15],
  [-10.84, 9.99, 1.13, 1.12, 1.64],
]
for (const e of [-1, 1]) {
  postBoxes.push(
    [tx + e * (tw * 0.5 - 0.41), tz + 2.06, 0.35, 0.35, 3.2],
    [tx + e * (tw * 0.5 + 0.057), tz + 2.29, 0.13, 1.94, 1.42],
  )
}
function stationCard() {
  const map = canvas(384, 816, (g) => {
    g.fillStyle = cream
    g.fillRect(0, 0, 384, 816)
    g.fillStyle = jade
    g.fillRect(0, 0, 384, 248)
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.fillStyle = '#fff'
    g.font = '900 146px Arial'
    g.fillText('08', 192, 103)
    g.font = 'bold 34px "Microsoft YaHei"'
    g.fillText('公共自行车', 192, 207)
    g.fillStyle = deep
    g.font = 'bold 59px "Microsoft YaHei"'
    g.fillText('邮政钟楼', 192, 309)
    g.font = '500 23px Arial'
    g.fillText('POSTAL CLOCK TOWER', 192, 368)
    g.strokeStyle = jade
    g.lineWidth = 9
    for (const x of [101, 283]) {
      g.beginPath()
      g.arc(x, 555, 70, 0, Math.PI * 2)
      g.stroke()
    }
    g.beginPath()
    g.moveTo(101, 555)
    g.lineTo(158, 462)
    g.lineTo(193, 555)
    g.lineTo(101, 555)
    g.moveTo(193, 555)
    g.lineTo(245, 465)
    g.lineTo(158, 465)
    g.lineTo(149, 434)
    g.lineTo(119, 434)
    g.moveTo(248, 440)
    g.lineTo(283, 555)
    g.moveTo(230, 440)
    g.lineTo(267, 440)
    g.stroke()
    g.fillStyle = jade
    g.fillRect(0, 667, 384, 149)
    g.fillStyle = cream
    g.font = 'bold 41px "KaiTi",serif'
    g.fillText('常山  ·  2015', 192, 719)
    g.font = '24px "Microsoft YaHei"'
    g.fillText('街  头  记  忆', 192, 774)
  })
  return new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: cream, emissiveIntensity: 0.31 })
}
function memoryStation(b: Batch) {
  const x = -12.44,
    z = 13.55
  // An interpretive 2015 kiosk sits behind the row of docks.
  const u = -18.31,
    v = 9.17
  b.ao(u, v, 5, 3.75, 0.134)
  b.box(u, 1.341, v, 3.17, 2.435, 2.08, '#506763')
  b.box(u, 0.623, v, 3.19, 0.989, 2.1, jade)
  b.box(u, 1.113, v, 3.33, 0.108, 2.18, alloy)
  b.box(u, 2.62, v, 3.56, 0.384, 2.44, deep)
  b.box(u, 2.891, v, 3.64, 0.168, 2.57, cream)
  b.panel(u, 2.624, v + 1.232, 3.44, 0.36, sign('公共自行车  ·  服务亭', jade, cream, 9.56))
  b.box(u, 1.144, v + 1.218, 2.217, 0.071, 0.35, alloy)
  for (const s of [-1, 1]) {
    b.box(u + s * 1.565, 1.32, v + 1.034, 0.094, 2.49, 0.133, cream)
    b.box(u + s * 1.566, 1.32, v - 1.034, 0.094, 2.49, 0.133, cream)
    b.box(u + s * 0.57, 1.738, v + 1.046, 0.056, 1.35, 0.036, alloy)
    b.box(u + s * 1.591, 1.74, v, 0.046, 1.35, 0.051, alloy)
    b.box(u + s * 1.591, 2.129, v, 0.046, 0.047, 2.08, alloy)
  }
  b.box(u, 2.137, v + 1.052, 3.17, 0.047, 0.05, alloy)
  b.panel(u, 0.662, v + 1.057, 1.843, 0.548, sign('常山 · 绿色出行', jade, cream, 3.36))
  b.box(u, 2.417, v + 1.145, 2.01, 0.043, 0.12, light)
  b.pole(x, 0.41, z, 0.199, 0.81, alloy)
  b.box(x, 1.79, z, 0.98, 2.16, 0.21, deep)
  b.box(x, 2.9, z, 1.08, 0.122, 0.43, jade)
  b.box(x, 2.834, z + 0.153, 0.91, 0.033, 0.096, light)
  b.panel(x, 1.79, z + 0.112, 0.938, 2.09, stationCard())
  b.ao(-16.65, 13.68, 9.6, 3.35, 0.133)
  const parked = makeBike(2).root
  const rack = new T.Group()
  // Share one frame and two wheels between docked bikes. Hide the detailed rack at distance.
  for (let i = 0; i < 7; i++) {
    const u = -19.64 + i * 0.964
    b.box(u, 0.21, 13.05, 0.385, 0.159, 0.62, deep)
    b.box(u, 0.606, 13.05, 0.281, 0.912, 0.35, jade)
    b.box(u, 1.064, 13.05, 0.312, 0.089, 0.379, alloy)
    b.box(u, 0.973, 13.24, 0.194, 0.062, 0.02, i === 2 || i === 5 ? '#dd974d' : '#73ed9c')
    b.box(u, 0.677, 13.23, 0.18, 0.329, 0.04, '#163636')
    if (i === 2 || i === 5) continue
    const cycle = parked.clone()
    cycle.position.set(u + 0.17, 0.136, 13.92)
    cycle.rotation.y = 0.13
    rack.add(cycle)
  }
  const lod = new T.LOD()
  rack.position.set(16.65, 0, -13.7)
  lod.addLevel(rack, 0).addLevel(new T.Group(), 60, 0.12)
  lod.position.set(-16.65, 0, 13.7)
  lod.applyMatrix4(b.parent)
  b.group.add(lod)
}
function forecourt(b: Batch) {
  b.ground(-0.5, 0.126, 11.75, 43, 9, tile, 7)
  b.ao(0.3, 7.82, 40, 6, 0.134)
  for (const z of [9.1, 15.53]) b.box(-0.5, 0.129, z, 42.94, 0.009, 0.149, '#736f66')
  for (const x of [-21.73, -11.67, -0.6, 8.44, 18.5]) b.box(x, 0.13, 12.3, 0.126, 0.01, 6.52, '#777266')
  b.ao(-4.48, 11.03, 3.69, 1.22, 0.133)
  for (const s of [-1, 1]) {
    b.box(-4.48 + s, 0.413, 11.05, 0.112, 0.569, 0.568, deep)
    b.box(-4.48 + s, 0.792, 10.79, 0.105, 0.78, 0.072, deep, -0.133)
  }
  for (let i = 0; i < 5; i++) b.box(-4.48, 0.63, 11.05 + (i - 2) * 0.105, 2.5, 0.057, 0.091, '#985f34')
  for (let i = 0; i < 3; i++)
    b.box(-4.48, 0.825 + i * 0.113, 10.817 - i * 0.016, 2.5, 0.098, 0.048, '#a37349', -0.133)
  const r = rng(35214)
  for (const [x, z, w, d] of [
    [13.56, 12.14, 5.48, 1.83],
    [-10.84, 9.99, 1.13, 1.12],
  ]) {
    b.ao(x, z, w * 1.4, d * 1.69, 0.135)
    b.box(x, 0.36, z, w, 0.47, d, '#877e73')
    b.box(x, 0.612, z, w + 0.083, 0.087, d + 0.083, '#c7bcac')
    b.box(x, 0.662, z, w - 0.167, 0.029, d - 0.167, '#413525')
    for (let i = 0; i < Math.ceil(w * 15); i++) {
      const u = x + (r() - 0.5) * (w - 0.33),
        v = z + (r() - 0.5) * (d - 0.3)
      b.sphere(
        u,
        0.827,
        v,
        0.52 + r() * 0.39,
        0.42 + r() * 0.37,
        0.46 + r() * 0.24,
        ['#798135', '#46602c', '#42613c', '#556c32'][i % 4],
      )
      for (const s of [-1, 1]) {
        b.panel(
          u,
          1.019 + r() * 0.115,
          v + s * 0.155,
          0.569,
          0.477,
          leaves,
          r() * 5,
          s * 0.507,
          i % 2 ? '#467339' : '#829042',
        )
      }
      b.sphere(u, 1.104 + r() * 0.108, v, 0.135, 0.116, 0.115, i % 3 ? '#df7450' : '#ffcf90')
    }
  }
  b.box(10.21, 1.65, 8.04, 3.02, 2.16, 0.155, deep)
  b.panel(10.21, 2.422, 8.122, 2.91, 0.442, sign('常 山 集 邮', jade, cream, 6.5))
  for (let i = 0; i < 3; i++) {
    const u = 9.3 + 0.92 * i
    b.box(u, 1.425, 8.128, 0.86, 1.312, 0.037, cream)
    b.panel(u, 1.425, 8.152, 0.76, 1.197, stamp(i))
  }
}
function stamp(i: number) {
  const map = canvas(256, 406, (g) => {
    const colour = ['#516f60', '#375668', '#ae5337'][i]
    g.fillStyle = colour
    g.fillRect(0, 0, 256, 406)
    g.fillStyle = '#ffedc7'
    g.beginPath()
    g.arc(102 + i * 25, 156, 66, 0, Math.PI * 2)
    g.fill()
    for (let j = 0; j < 4; j++) {
      g.beginPath()
      g.moveTo(0, 360)
      for (let x = 0; x <= 256; x += 4)
        g.lineTo(x, 186 + j * 32 + 25 * Math.sin(x / 41 + i + j) + 11 * Math.cos(x / 17 + j))
      g.lineTo(256, 360)
      g.fillStyle = ['#adac87', '#73917d', '#485d58', '#2e474e'][j]
      g.fill()
    }
    g.fillStyle = '#172f32'
    if (i === 1) {
      // Woven awning, hull, pole and reflection of a river craft.
      g.fillStyle = '#94b4ad'
      g.fillRect(0, 258, 256, 102)
      g.fillStyle = '#f6edcf'
      for (let n = 0; n < 7; n++) g.fillRect(36 + Math.cos(n) * 31, 266 + 12 * n, 172, 3)
      g.fillStyle = '#162d34'
      g.beginPath()
      g.moveTo(28, 272)
      g.quadraticCurveTo(114, 300, 229, 272)
      g.lineTo(201, 303)
      g.lineTo(59, 303)
      g.fill()
      g.beginPath()
      g.ellipse(114, 285, 55, 42, 0, Math.PI, 2 * Math.PI)
      g.fill()
      g.fillRect(183, 208, 4, 82)
      g.fillStyle = '#be4639'
      g.fillRect(187, 208, 31, 18)
    } else {
      // Two separate silhouettes: the pagoda and a hilltop pavilion.
      const floors = i === 0 ? 7 : 1
      for (let j = 0; j < floors; j++) {
        const y = 281 - j * 28
        const d = (i === 0 ? 47 : 89) - 3 * j
        for (const s of [-1, 1]) g.fillRect(128 + s * d * 0.53 - 4, y, 8, i === 0 ? 35 : 56)
        if (!i) g.fillRect(128 - d * 0.44, y, d * 0.88, 31)
        g.beginPath()
        g.moveTo(128 - d, y)
        g.quadraticCurveTo(125, y + 12, 128, y - 36)
        g.quadraticCurveTo(130, y + 12, 128 + d, y)
        g.lineTo(128 + d * 0.77, y + 11)
        g.lineTo(128 - d * 0.77, y + 11)
        g.fill()
      }
    }
    g.fillStyle = '#fff3df'
    for (let n = 7; n < 405; n += 14) {
      for (const x of [0, 256]) {
        g.beginPath()
        g.arc(x, n, 5, 0, Math.PI * 2)
        g.fill()
      }
    }
    g.font = 'bold 44px KaiTi,serif'
    g.fillText(['文峰塔', '常山港', '塔山春'][i], 13, 61)
    g.font = 'bold 27px Georgia,serif'
    g.fillText('80 分', 161, 391)
    g.font = '24px serif'
    g.fillText('常山漫游', 12, 390)
  })
  return new T.MeshStandardMaterial({ map })
}
export function buildPost(b: Batch) {
  const tower = makeTower()
  tower.root.applyMatrix4(b.parent)
  b.group.add(tower.root)
  forecourt(b)
  memoryStation(b)
  return tower.update
}
