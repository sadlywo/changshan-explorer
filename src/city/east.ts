import type { Batch } from '../world/batch'
import { tile, wall } from '../world/materials'
import { blueGlass } from './baimaGlass'
import type { LocalBox, Landmark } from './landmarkShapes'
import { deck } from './eastFloor'
import { eastRestaurant, bitesBoxes } from './eastBites'
import { eastInn, stayBoxes } from './eastStay'

function condenser(b: Batch, x: number, y: number) {
  b.box(x, y, 5.918, 0.991, 0.708, 0.346, '#dbd8cb')
  b.pole(x - 0.119, y, 6.101, 0.567, 0.023, '#625e5b', Math.PI / 2)
  for (let i = 0; i < 11; i++) {
    const h = (i - 5) * 0.048
    b.box(x - 0.119, y + h, 6.126, 2 * Math.sqrt(0.279 * 0.279 - h * h), 0.014, 0.015, '#cbc9bf')
  }
  b.pole(x - 0.119, y, 6.131, 0.124, 0.027, '#9d9e98', Math.PI / 2)
  for (const t of [-0.397, 0.397]) {
    b.box(x + t, y - 0.397, 5.866, 0.061, 0.052, 0.562, '#686559')
    b.box(x + t, y - 0.416, 5.791, 0.052, 0.222, 0.045, '#686559')
  }
}
function shell(b: Batch, inn: boolean, top: number) {
  const ledge = inn ? 8.255 : 4.817
  b.box(0, 0.069, 0, 10.63, 0.138, 11.38, '#70706d')
  b.ground(0, deck, 0, 10.56, 11.22, tile, 3.92)
  b.box(0, ledge * 0.5, -5.507, 10.6, ledge, 0.186, wall)
  for (const s of [-1, 1]) b.box(5.208 * s, ledge * 0.5, 0, 0.184, ledge, 11.2, wall)
  b.box(0, (top + ledge) * 0.5 - 0.193, 0, 10.6, top - ledge - 0.386, 11.2, wall)
  const dark = inn ? '#434443' : '#898c8a'
  const h = (top - ledge - 0.482) * 0.5
  for (let k = 0; k < 2; k++) {
    const y = ledge + h * (k + 0.5)
    b.box(0, y - h / 2, 5.606, 10.61, 0.165, 0.276, '#958d7f')
    for (const s of [-1, 1]) {
      const x = s * 2.43
      b.box(x, y, 5.62, 3.926, 2.173, 0.169, dark)
      for (let i = 0; i < 4; i++) {
        const u = x + 0.946 * (i - 1.5)
        b.panel(u, y, 5.713, 0.887, 2.051, blueGlass(k * 4 + i))
        b.box(u, y + (inn ? 0.526 : 0.198), 5.749, 0.901, 0.048, 0.056, dark)
      }
      b.box(x, y - 1.071, 5.693, 4.051, 0.121, 0.435, '#b8b5a5')
      b.box(x, y, -5.641, 3.36, 1.73, 0.124, dark)
      for (const j of [-1, 0, 1])
        b.panel(x + 1.085 * j, y, -5.711, 1.01, 1.646, blueGlass(3 * k + j + 1), Math.PI)
    }
  }
  if (!inn) condenser(b, 1.772, 6.21)
  b.box(0, top - 0.435, 0, 10.805, 0.167, 11.614, '#a8a49a')
  b.box(0, top - 0.239, 0, 10.516, 0.41, 11.187, '#76736a')
  b.box(0, top - 0.097, 0, 10.703, 0.148, 11.351, '#aaa399')
  for (const s of [-1, 1]) b.pole(s * 5.095, top * 0.5, 5.682, 0.116, top - 0.376, '#9a9a94')
}
const perimeter: LocalBox[] = [
  [0, -5.507, 10.6, 0.186, 12.81],
  [5.208, 0, 0.184, 11.2, 12.81],
  [-5.208, 0, 0.184, 11.2, 12.81],
]
export const eastBites: Landmark = {
  w: 10.6,
  d: 11.2,
  h: 12.81,
  boxes: [...perimeter, ...bitesBoxes],
  build(b) {
    shell(b, false, 12.81)
    eastRestaurant(b)
  },
}
export const eastStay: Landmark = {
  w: 10.6,
  d: 11.2,
  h: 15.12,
  boxes: [...perimeter, ...stayBoxes],
  build(b) {
    shell(b, true, 15.12)
    eastInn(b)
  },
}
