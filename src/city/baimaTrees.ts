import * as T from 'three'
import { canvas, rng } from '../world/materials'
import type { Batch } from '../world/batch'
import { tau, type P } from './landmarkShapes'

// A forked evergreen. The trunk and its tapered roots share a bark texture;
// branches carry sprays of individual leaves rather than opaque green balls.
const taper = new T.CylinderGeometry(0.268, 0.5, 1, 9)
function bark() {
  const r = rng(5351)
  const map = canvas(256, 384, (g) => {
    g.fillStyle = '#726051'
    g.fillRect(0, 0, 256, 384)
    for (let j = 0; j < 1800; j++) {
      g.fillStyle = ['#a090745d', '#42332149', '#3f392739', '#d6ccb451'][j % 4]
      const x = r() * 256,
        y = r() * 398 - 17
      g.beginPath()
      g.ellipse(x, y, 0.5 + 3 * r(), 2 + 14 * r(), 0.21 * (r() - 0.5), 0, tau)
      g.fill()
    }
    for (let j = 0; j < 270; j++) {
      g.fillStyle = j % 3 ? '#51472b75' : '#443a31b7'
      const x = r() * 256,
        y = r() * 384
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + 4 * r(), y + 6)
      g.lineTo(x - 3 * r(), y + 23)
      g.strokeStyle = g.fillStyle
      g.stroke()
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: 1, bumpMap: map, bumpScale: 0.017 })
}
function spray() {
  const r = rng(1389)
  const map = canvas(384, 384, (g) => {
    for (let k = 0; k < 44; k++) {
      const a = k * 2.4,
        outer = 45 + 123 * Math.sqrt(r()),
        x = Math.sin(a),
        y = Math.cos(a)
      g.strokeStyle = '#645c3c'
      g.lineWidth = 1.35
      g.beginPath()
      g.moveTo(192, 192)
      g.lineTo(192 + outer * x, 192 + outer * y)
      g.stroke()
      for (let j = 0; j < 22; j++) {
        const f = 0.23 + r() * 0.77
        const u = 192 + outer * f * x + (r() - 0.5) * 29,
          v = 192 + outer * f * y + (r() - 0.5) * 38
        const brightness = Math.floor(92 + 106 * r() + f * 50)
        g.fillStyle = 'rgb(' + brightness + ',' + brightness + ',' + Math.floor(brightness * 0.82) + ')'
        g.beginPath()
        g.ellipse(u, v, 4.1 + r() * 3.1, 8 + r() * 7.1, -a + 1.1 * (j % 2 ? -1 : 1), 0, tau)
        g.fill()
      }
    }
  })
  return new T.MeshLambertMaterial({ map, alphaTest: 0.42, side: T.DoubleSide })
}

export const leaf = spray(),
  wood = bark()
export function branch(b: Batch, src: P, end: P, w: number, paint = false) {
  const [x, y, z] = src,
    dx = end[0] - x,
    dy = end[1] - y,
    dz = end[2] - z
  b.add(
    taper,
    x + dx / 2,
    y + dy / 2,
    z + dz / 2,
    w,
    Math.hypot(dx, dy, dz) + 0.036,
    w,
    wood,
    Math.atan2(Math.hypot(dx, dz), dy),
    Math.atan2(dx, dz),
    0,
    paint ? new T.Color(4.71, 5.81, 6.73) : undefined,
  )
}

export const trees = [
  // Inner walk kept free, including room for a person to pass a seated visitor.
  [9.98, -3.93, 8.23],
  [-9.97, 3.55, 8.19],
  [4.54, -7.994, 8.9],
  [-4.28, -8.02, 7.42],
  [9.94, 3.17, 5.67],
  [-10.12, -3.21, 6.82],
  [17.78, -0.54, 7.6],
  [-18.09, 0.7, 6.82],
  [16.41, -6.06, 7.05],
  [-16.63, 6.41, 7.27],
  [16.45, 6.32, 7.79],
  [-16.59, -6.14, 6.93],
  [12.13, 10.42, 7.68],
  [-11.64, 10.19, 8.5],
  [12.71, -10.75, 8.83],
  [-11.95, -11.49, 7.01],
  [3.78, -13.698, 6.46],
  [-8.66, -13.73, 7.63],
] as const

// Broad ambient shade under the crown (the street lighting controls directional shadows).
const dapple = new T.MeshBasicMaterial({
  transparent: true,
  depthWrite: false,
  map: canvas(384, 384, (g) => {
    const r = rng(836)
    const base = g.createRadialGradient(192, 192, 6, 192, 192, 191)
    base.addColorStop(0, '#13201d38')
    base.addColorStop(1, '#101c1800')
    g.fillStyle = base
    g.fillRect(0, 0, 384, 384)
    for (let j = 0; j < 380; j++) {
      const a = tau * r(),
        l = r() * 140 + 12
      const x = 192 + Math.sin(a) * l,
        y = 192 + Math.cos(a) * l
      const shade = g.createRadialGradient(x, y, 0, x, y, 9 + r() * 25)
      shade.addColorStop(0, '#101c1611')
      shade.addColorStop(1, '#101c1600')
      g.fillStyle = shade
      g.fillRect(x - 35, y - 35, 70, 70)
    }
  }),
})
export function grove(b: Batch) {
  const r = rng(1442)
  for (const [x, z, h] of trees) {
    b.ao(x, z, 2.96, 2.96, 0.169)
    // Only the two trees in the paved square need iron root grates.
    if (Math.abs(z + 8) < 0.1) {
      b.box(x, 0.152, z, 1.164, 0.019, 1.164, '#655243')
      for (const d of [-1, 1]) {
        b.box(x + 0.59 * d, 0.163, z, 0.046, 0.029, 1.207, '#a69d91')
        b.box(x, 0.163, z + 0.59 * d, 1.17, 0.029, 0.046, '#a69d91')
        for (let k = -10; k <= 10; k++) {
          const length = Math.abs(k) > 6 ? 0.57 : 0.22
          b.box(x + 0.053 * k, 0.169, z + d * (0.566 - length / 2), 0.032, 0.015, length, '#465149')
        }
      }
    }
    b.ground(x - 0.4, z > 0 ? 0.172 : 0.175, z + 0.252, 0.91 * h, 0.807 * h, dapple, 0, x)
    const foot: P = [x, 0.093, z]
    const rim: P = [x + r() * 0.11, 1.19 + r() * 0.31, z - 0.08]
    const crown: P = [x + r() * 0.32 - 0.16, h * 0.33, z + r() * 0.36 - 0.18]
    const w = 0.054 * h
    branch(b, foot, rim, w * 1.23, true)
    // Whitewash stops just above the foot of the trunk.
    branch(b, [rim[0], rim[1] - 0.081, rim[2]], crown, w * 0.665)
    for (let k = 0; k < 6; k++) {
      const a = k * 2.36 + x * 0.31 + z * 0.47
      branch(b, [x, 0.36, z], [x + Math.sin(a) * 0.43, 0.086, z + Math.cos(a) * 0.43], w * 0.52, true)
      const length = (k === 5 ? 0.04 : 0.168 + r() * 0.056) * h
      const fork: P = [
        x + Math.sin(a) * length * 0.44,
        h * (0.411 + 0.11 * r()),
        z + Math.cos(a) * length * 0.44,
      ]
      branch(b, crown, fork, w * 0.55)
      for (const side of [-1, 1]) {
        const dx = Math.sin(a + side * 0.334),
          dz = Math.cos(a + side * 0.334)
        const u = x + dx * length,
          v = z + dz * length,
          y = h * (k === 5 ? 0.852 : 0.636 + 0.134 * r())
        branch(b, fork, [u, y, v], w * 0.289)
        const span = h * (0.239 + 0.086 * r())
        for (let j = 0; j < 8; j++) {
          const t = j * 2.388 + r() * 0.9
          const tint = ['#567736', '#87a751', '#618849', '#9aaf60', '#6c8745'][j % 5]
          b.panel(
            u + Math.sin(t) * 0.289 * span,
            y + (r() - 0.439) * span * 0.71,
            v + Math.cos(t) * 0.267 * span,
            span,
            span * 0.913,
            leaf,
            t,
            j % 3 ? r() * 1.83 - 0.87 : 1.25,
            tint,
          )
        }
      }
    }
  }
}
