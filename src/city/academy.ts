import * as T from 'three'
import { brushRoom, studioFurnishings } from './brushRoom'
import { Batch } from '../world/batch'
import { canvas, rng, surface as finish, tile, light } from '../world/materials'
import { type Landmark, type LocalBox, rail, courses, roof } from './landmarkShapes'

const charcoal = '#373936',
  slate = '#4c4d4b',
  lime = '#e8e3d9',
  red = '#653f36',
  bark = '#645142'
const roundTile = new T.CylinderGeometry(0.5, 0.5, 1, 10, 1, true, 0, Math.PI)
function coping(b: Batch, x: number, y: number, z: number, w: number, d: number, angle = 0) {
  const saved = b.parent.clone()
  b.parent.multiply(new T.Matrix4().makeRotationY(angle).setPosition(x, y, z))
  b.box(0, 0, 0, w, 0.106, d, charcoal)
  for (const e of [-1, 1]) {
    b.box(0, 0.101, e * d * 0.244, w, 0.066, d * 0.56, slate, e * 0.36)
    const count = Math.ceil(w / 0.197)
    for (let i = 0; i < count; i++) {
      const u = ((i + 0.5) * w) / count - w / 2
      b.add(
        roundTile,
        u,
        0.142,
        e * d * 0.25,
        0.147,
        0.586 * d,
        0.142,
        i % 4 ? '#51524f' : '#434444',
        Math.PI / 2 + e * 0.36,
        0,
        Math.PI * 0.5,
      )
      b.pole(u, 0.039, e * d * 0.525, 0.153, 0.074, i % 4 ? slate : charcoal, Math.PI / 2)
    }
  }
  b.box(0, 0.242, 0, w + 0.057, 0.155, 0.175, '#414340')
  b.parent.copy(saved)
}
function plaque() {
  const map = canvas(1280, 410, (g) => {
    g.fillStyle = '#1e201f'
    g.fillRect(0, 0, 1280, 410)
    const r = rng(113)
    for (let i = 0; i < 700; i++) {
      g.fillStyle = r() < 0.5 ? '#af886a11' : '#27160c29'
      g.fillRect(r() * 1220, r() * 410, r() * 300, r() * 4)
    }
    g.font = '182px "STXingkai","KaiTi",serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (const [i, letter] of Array.from('常山书画院').entries()) {
      g.save()
      g.translate(161 + i * 226, 205 + 13 * Math.sin(i * 4))
      g.rotate(0.033 * Math.cos(i * 2))
      g.fillStyle = '#96a396'
      g.fillText(letter, 0, 0)
      g.restore()
    }
    g.fillStyle = '#94a095'
    g.font = '47px KaiTi,serif'
    ;[...'塔山'].forEach((c, i) => g.fillText(c, 1198, 163 + i * 52))
    g.fillStyle = '#a44936'
    g.fillRect(1184, 254, 31, 33)
  })
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#fff1df',
    emissiveIntensity: 0.17,
  })
}

// Paired lancet leaves on fine bamboo branches, cut out of a hand drawn alpha map.
function bamboo() {
  const map = canvas(512, 512, (g) => {
    const r = rng(271)
    for (let j = 0; j < 7; j++) {
      g.save()
      g.translate(265 + r() * 45, 477)
      g.rotate((r() - 0.53) * 1.32)
      g.strokeStyle = '#646632'
      g.lineWidth = 2
      g.beginPath()
      g.moveTo(0, 0)
      g.quadraticCurveTo(17, -155, 0, -360)
      g.stroke()
      for (let i = 0; i < 13; i++) {
        const s = i % 2 ? -1 : 1
        g.save()
        g.translate(9, -74 - i * 23)
        g.rotate(s * (0.5 + r() * 1.1))
        g.scale(0.45 + r() * 0.75, 0.43 + r() * 0.9)
        g.fillStyle = ['#536634', '#8ba452', '#385c36', '#657541', '#4b6d44'][Math.floor(r() * 5)]
        g.beginPath()
        g.moveTo(0, 0)
        g.quadraticCurveTo(-21, -30, 5, -96)
        g.quadraticCurveTo(5, -43, 0, 0)
        g.fill()
        g.restore()
      }
      g.restore()
    }
  })
  return new T.MeshLambertMaterial({ map, side: T.DoubleSide, alphaTest: 0.43 })
}

const boxes: LocalBox[] = [[0, -7.075, 20.16, 0.941, 4.48], ...studioFurnishings]
for (const s of [-1, 1])
  boxes.push(
    [s * 4.43, 6.6, 5.09, 1.55, 3.5],
    [s * 9.94, -0.76, 0.33, 13.43, 3.97],
    [s * 5.636, 5.782, 8.934, 0.59, 4.01],
    [s * 7.23, -3.87, 0.25, 5.83, 4.53],
    [s * 4.57, -0.924, 5.625, 0.296, 4.53],
  )
export const academy: Landmark = {
  w: 20.6,
  d: 16,
  h: 7.6,
  boxes,
  rotated: [
    [-0.982, 5.421, 0.184, 1.246, 3.42, -0.243],
    [0.982, 5.421, 0.184, 1.246, 3.42, 0.243],
  ],
  build(b) {
    const r = rng(2227),
      plaster = finish('#ede9df', 'wall'),
      grain = finish('#654138', 'wall'),
      leaf = bamboo()
    // Walled garden and tiled studio wing glimpsed above the white perimeter.
    b.ground(0, 0.127, 6.8, 20.72, 5.45, tile, 4)
    b.ao(0, 5.981, 26, 6, 0.13)
    b.box(0, 1.978, -7.34, 20.14, 3.71, 0.34, plaster)
    coping(b, 0, 3.89, -7.34, 20.48, 0.63)
    for (const s of [-1, 1]) {
      b.box(9.94 * s, 2.015, -0.76, 0.329, 3.8, 13.43, plaster)
      coping(b, 9.94 * s, 3.925, -0.76, 13.47, 0.676, Math.PI / 2)
      b.box(5.99 * s, 2.015, 5.752, 8.31, 3.8, 0.384, plaster)
      b.box(5.99 * s, 0.378, 5.77, 8.34, 0.525, 0.439, '#a79583')
      coping(b, 5.99 * s, 3.92, 5.751, 8.41, 0.72)
      b.box(s * 9.7, 2.023, 5.847, 0.306, 3.777, 0.387, lime)
    }
    brushRoom(b, plaster)
    roof(b, 0, 4.51, -3.885, 15.97, 7.48, 1.985, 'hall')
    for (let i = -5; i <= 5; i++) {
      if (Math.abs(i) < 2) continue
      b.box(i * 1.23, 2.07, -0.915, 1.15, 3.63, 0.143, red)
      b.box(i * 1.23, 2.505, -0.821, 1.026, 2.36, 0.072, '#34342e')
      for (let j = -2; j <= 2; j++)
        b.box(i * 1.23 + j * 0.184, 2.51, -0.77, 0.031, 2.36, 0.043, '#89624b')
    }
    // Swing the planks inward. Each iron strap now follows its own leaf.
    for (const s of [-1, 1]) {
      const original = b.parent.clone()
      b.parent
        .multiply(new T.Matrix4().makeTranslation(s * 1.126, 0, 6.017))
        .multiply(new T.Matrix4().makeRotationY(s * 0.243))
        .multiply(new T.Matrix4().makeTranslation(-s * 1.126, 0, -6.017))
      for (let i = 0; i < 8; i++)
        b.box(1.126 * s, 1.902, 5.957 - i * 0.1475, 0.111, 2.87, 0.145, i % 3 ? grain : '#623c35')
      for (let j = 0; j < 3; j++) {
        const y = 0.976 + j * 0.851
        b.box(s * 1.054, y, 5.427, 0.04, 0.086, 1.149, charcoal)
        for (const v of [5.024, 5.86]) b.sphere(s * 1.029, y, v, 0.03, 0.046, 0.046, '#917955')
        b.pole(1.136 * s, y, 6.017, 0.079, 0.266, charcoal)
      }
      b.box(s * 1.029, 1.67, 4.997, 0.085, 0.133, 0.149, charcoal)
      if (s < 0) {
        b.box(-0.979, 1.695, 5.186, 0.044, 0.044, 0.603, '#423d34')
        b.box(-0.946, 1.593, 5.281, 0.052, 0.147, 0.096, '#b5944d')
      }
      b.parent.copy(original)
      b.box(s * 1.342, 1.969, 5.963, 0.348, 3.277, 0.495, courses())
      for (let k = 0; k < 39; k++) {
        b.box(s * 1.342, 0.38 + k * 0.084, 6.215, 0.343, 0.007, 0.008, '#a5a297')
        b.box(
          s * 1.342 + (k % 2 ? 0.08 : -0.08),
          0.423 + k * 0.084,
          6.215,
          0.006,
          0.081,
          0.008,
          '#92897d',
        )
      }
      b.box(s * 1.722, 2.759, 5.838, 0.41, 5.33, 1.253, '#f5f2e9')
      for (let j = 0; j < 3; j++)
        b.box(s * 1.722, 4.84 + 0.185 * j, 6.386 + j * 0.122, 0.421, 0.195, 0.343 + j * 0.101, lime)
    }
    b.box(0, 3.337, 5.878, 2.361, 0.071, 0.656, '#524a41')
    b.box(0, 3.532, 5.96, 3.025, 0.326, 0.512, courses())
    b.box(0, 4.598, 5.866, 3.114, 1.771, 0.82, '#efece3')
    b.box(0, 4.578, 6.331, 2.521, 1.077, 0.133, charcoal)
    b.panel(0, 4.566, 6.404, 2.445, 0.938, plaque())
    b.box(0, 0.428, 6.042, 2.31, 0.037, 0.223, '#ae8972')
    for (let j = 0; j < 2; j++)
      b.box(0, 0.195 + j * 0.153, 6.56 - 0.155 * j, 3.224, 0.153, 1.096 - 0.31 * j, '#756d63')
    coping(b, 0, 5.515, 5.889, 4.265, 1.84)
    b.box(0, 5.436, 6.409, 3.43, 0.082, 0.316, slate)
    b.box(0, 5.39, 6.54, 0.68, 0.026, 0.059, light)
    // Interleaved horizontal wicker and tied vertical reeds, in front of the bamboo.
    for (const s of [-1, 1]) {
      b.box(s * 4.43, 0.245, 6.596, 5.063, 0.23, 1.244, '#634937')
      for (let i = 0; i < 12; i++) {
        const x = s * (1.994 + i * 0.445)
        b.pole(x, 0.879, 7.202, 0.051, 1.546, bark)
        for (let k = 0; k < 33; k++) {
          const tint = ['#7c5f4a', '#6d4f40', '#a58869', '#906f5b'][Math.floor(r() * 4)]
          b.pole(
            x,
            0.196 + k * 0.041,
            7.197 + (k % 2 ? 0.022 : -0.022),
            0.036,
            0.463,
            tint,
            0,
            Math.PI * 0.5 + 0.022 * (r() - 0.5),
          )
        }
        if (i < 11)
          for (let j = 0; j < 6; j++)
            b.pole(
              x + s * (j + 0.4) * 0.073,
              0.531,
              7.246,
              0.046,
              0.771,
              '#917461',
              0,
              (r() - 0.5) * 0.16,
            )
      }
      for (let i = 0; i < 25; i++) {
        const u = s * (2.293 + r() * 4.46),
          z = 6.254 + r() * 0.704,
          h = 1.98 + r() * 2.18,
          bend = (r() - 0.45) * 0.982
        rail(b, [u, 0.23, z], [u + bend, h, z + 0.05], 0.026, '#7a773c')
        for (const j of [0, 1, 2])
          b.panel(
            u + bend * (1 - j * 0.15),
            h - j * 0.612,
            z + 0.045,
            1.95,
            1.734,
            leaf,
            r() * Math.PI,
            r() * 0.51,
          )
      }
    }
    // Golden fan-shaped canopy visible beyond the courtyard wall.
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        x = -4.98 + Math.sin(a) * 2.09,
        z = 2.4 + Math.cos(a) * 2.18,
        y = 5 + r() * 2.456
      rail(b, [-4.98, 3.5, 2.4], [x, y, z], 0.112, bark)
      b.sphere(x, y, z, 2.9, 1.989, 2.97, ['#a09731', '#bcaa43', '#bdb64b'][i % 3])
      for (let j = 0; j < 4; j++)
        b.panel(
          x + Math.sin(j) * 0.98,
          y + 0.25,
          z + Math.cos(j) * 0.93,
          3.46,
          3.57,
          leaf,
          j * 1.5,
          0,
          '#ffe273',
        )
    }
    b.pole(-4.98, 2.5, 2.4, 0.422, 5, bark)
  },
}
