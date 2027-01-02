import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, glass, light, sign, rng } from '../world/materials'
import { lettering } from './library'
import { rail } from './landmarkShapes'

const stone = '#bf946b',
  frame = '#4b4441',
  ivory = '#e3dfd4'
function symbol(b: Batch, y: number, z: number, size: number) {
  for (const s of [-1, 1]) {
    rail(
      b,
      [0, y + 0.465 * size, z],
      [s * 0.35 * size, y + 0.217 * size, z],
      0.187 * size,
      '#8f2b25',
      0.153 * size,
    )
    b.box(s * 0.35 * size, y + 0.014 * size, z, 0.174 * size, 0.507 * size, 0.166 * size, '#99281f')
    rail(
      b,
      [0, y - 0.142 * size, z + 0.047],
      [s * 0.49 * size, y - 0.429 * size, z + 0.047],
      0.112 * size,
      '#26385c',
    )
  }
}
function berries() {
  const map = canvas(450, 1024, (g) => {
    const r = rng(773)
    g.fillStyle = '#f1e8db'
    g.fillRect(0, 0, 450, 1024)
    g.textAlign = 'center'
    g.font = '42px KaiTi,serif'
    g.fillStyle = '#823533'
    g.fillText('鲜果西点', 225, 175)
    for (let i = 0; i < 56; i++) {
      const a = i * 2.4,
        x = 226 + Math.cos(a) * r() * 213,
        y = 603 + Math.sin(a) * r() * 132
      const grad = g.createRadialGradient(x - 10, y - 10, 1, x, y, 47)
      grad.addColorStop(0, '#fdac90')
      grad.addColorStop(0.22, '#e25d56')
      grad.addColorStop(1, '#932435')
      g.fillStyle = grad
      g.beginPath()
      g.arc(x, y, 44, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = '#58723d'
      g.beginPath()
      g.ellipse(x + 11, y - 40, 22, 7, -0.43, 0, Math.PI * 2)
      g.fill()
    }
  })
  return new T.MeshStandardMaterial({ map })
}
// Local origin sits on each of the eleven chords of the retail arcade.
export function groundShop(b: Batch, j: number) {
  const k = Math.abs(j)
  b.box(-1.023, 3.538, 0.072, 0.095, 6.695, 0.264, stone)
  if (!j) {
    b.box(0, 4.996, 0.093, 2.134, 3.735, 0.369, stone)
    symbol(b, 6.127, 0.383, 0.719)
    const lines = ['浙江舟山', '大宗商品交易所', '常山胡柚交易中心']
    lines.forEach((label, i) => {
      b.panel(0, 5.212 - i * 0.694, 0.302, 0.188 * label.length, 0.357, lettering(label, '#433632'))
      b.panel(0.016, 5.234 - i * 0.694, 0.318, 0.188 * label.length, 0.357, lettering(label, ivory))
    })
    for (const s of [-1, 1]) {
      b.box(s * 0.947, 1.698, 0.192, 0.143, 3.151, 0.215, frame)
      b.box(s * 0.849, 1.587, 0.104, 0.058, 2.919, 0.274, '#746a60')
      b.box(s * 0.811, 1.52, 0.281, 0.039, 0.635, 0.05, '#ba9054')
      for (let i = 0; i < 14; i++) {
        const y = 0.194 + i * 0.201
        rail(b, [s * 0.752, y, 0.261], [s * 0.917, y + 0.201, 0.261], 0.016, '#979694')
        rail(b, [s * 0.752, y + 0.201, 0.261], [s * 0.917, y, 0.261], 0.016, '#aba292')
        b.sphere(s * 0.835, y + 0.101, 0.27, 0.033, 0.052, 0.031, '#908167')
      }
    }
    for (let k = 0; k < 4; k++) b.box(0, 2.978 + k * 0.052, 0.131, 1.828, 0.034, 0.188, '#8a8278')
    return
  }
  b.box(0, 1.707, 0.032, 2.079, 3.149, 0.207, glass[k % 5])
  for (const s of [-1, 1]) {
    b.box(s * 0.973, 1.681, 0.171, 0.074, 3.045, 0.152, frame)
    b.box(s * 0.085, 1.433, 0.212, 0.036, 0.556, 0.055, '#a59471')
  }
  b.box(0, 3.767, 0.165, 2.09, 1.327, 0.342, stone)
  b.box(0, 3.091, 0.302, 2.088, 0.179, 0.438, frame)
  if (j < 0) {
    if (j === -1 || j === -2) {
      b.box(0, 3.764, 0.414, 2.061, 1.212, 0.224, '#982a23')
      b.panel(0, 3.747, 0.55, 1.714, 0.695, lettering(j === -1 ? '内衣' : '浪莎', ivory))
      b.box(0, 2.808, 0.772, 2.129, 0.115, 1.283, '#31313e', 0.385)
      b.box(0, 2.501, 1.367, 2.117, 0.221, 0.073, '#292836')
    } else {
      b.box(0, 3.768, 0.39, 2.074, 1.216, 0.178, '#322727')
      if (j === -3) b.panel(0, 3.755, 0.517, 1.905, 0.83, sign('甘茶度', '#322727', ivory, 2.2))
      for (let i = 0; i < 28; i++) b.box(0, 0.194 + i * 0.101, 0.291, 1.91, 0.093, 0.072, '#b6aa95')
    }
  } else {
    if (j >= 2 && j <= 4) {
      b.box(0, 3.749, 0.379, 2.125, 0.927, 0.187, '#a9423f')
      if (j === 4) b.panel(0, 3.744, 0.511, 1.94, 0.486, lettering('美妍西饼', ivory))
      if (j === 3) b.panel(0, 3.742, 0.508, 1.93, 0.581, sign('Maying', '#a9423f', ivory, 3.29))
      if (j === 2)
        for (let i = 0; i < 5; i++) {
          const a = i * Math.PI * 0.4
          b.sphere(
            0.171 * Math.cos(a),
            3.77 + 0.171 * Math.sin(a),
            0.525,
            0.258,
            0.258,
            0.087,
            '#e6d4bb',
          )
        }
    }
    if (j === 1) {
      const poster = berries()
      for (const s of [-1, 1]) {
        b.box(s * 0.452, 1.468, 0.232, 0.851, 2.511, 0.109, ivory)
        b.panel(s * 0.452, 1.468, 0.295, 0.846, 2.459, poster)
      }
    } else if (j === 5) {
      for (const s of [-1, 1]) {
        b.box(s * 0.459, 1.521, 0.207, 0.854, 2.815, 0.072, '#74432e')
        b.box(s * 0.459, 1.952, 0.249, 0.751, 1.87, 0.038, '#ab754a')
        b.box(s * 0.069, 1.453, 0.318, 0.044, 0.642, 0.081, '#b29b72')
        b.box(s * 0.459, 2.857, 0.287, 0.689, 0.036, 0.021, light)
      }
    } else if (j !== 3) {
      b.box(0, 1.29, 0.228, 1.82, 2.13, 0.157, '#684632')
      for (let i = 0; i < 3; i++) {
        const y = 0.692 + i * 0.611
        b.box(0, y, 0.41, 1.814, 0.056, 0.38, '#ac825c')
        b.box(0, y + 0.493, 0.457, 1.471, 0.022, 0.055, light)
        for (let m = -3; m <= 3; m++)
          b.sphere(m * 0.218, y + 0.119, 0.431, 0.212, 0.191, 0.201, m % 2 ? '#cc9051' : '#f4cc89')
      }
    }
  }
}

export function tradeSign(b: Batch, a: number) {
  const base = b.parent.clone()
  b.parent.multiply(
    new T.Matrix4().makeRotationY(a).setPosition(13.817 * Math.sin(a), 8.521, 13.817 * Math.cos(a) - 4),
  )
  symbol(b, 0, 0, 1.039)
  b.parent.copy(base)
}
