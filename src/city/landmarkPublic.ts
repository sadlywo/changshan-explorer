import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, light, tile } from '../world/materials'
import { type as lettering, type Landmark } from './landmarkShapes'

let glassSheet: T.MeshStandardMaterial | undefined
function glass() {
  if (glassSheet) return glassSheet
  const map = canvas(320, 512, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 512)
    sky.addColorStop(0, '#88a4ad')
    sky.addColorStop(0.37, '#75929e')
    sky.addColorStop(0.83, '#45606c')
    sky.addColorStop(1, '#293d44')
    g.fillStyle = sky
    g.fillRect(0, 0, 320, 512)
    g.fillStyle = '#26373e29'
    for (let i = 0; i < 8; i++) g.fillRect(i * 40, 398 + Math.sin(i * 12) * 66, 40, 200)
    for (let j = 0; j < 12; j++)
      for (let i = 0; i < 6; i++) {
        g.strokeStyle = '#223644b9'
        g.lineWidth = 2
        g.strokeRect((i * 320) / 6, (j * 512) / 12, 320 / 6, 512 / 12)
        g.fillStyle = (j * 13 + i * 7) % 11 < 2 ? '#b6d5e320' : '#afcde105'
        g.fillRect((i * 320) / 6, (j * 512) / 12, 320 / 6, 512 / 12)
      }
  })
  return (glassSheet = new T.MeshStandardMaterial({ map, roughness: 0.25 }))
}

function doors(b: Batch, x: number, y: number, z: number, n: number, w: number, h: number) {
  const bay = w / n
  b.box(x, y + h * 0.5, z, w + 0.18, h, 0.125, '#213741')
  for (let i = 0; i < n; i++) {
    const mid = x + (i + 0.5 - n * 0.5) * bay
    b.box(mid, y + h * 0.5, z + 0.073, bay - 0.105, h - 0.129, 0.052, '#4d686d')
    b.box(mid, y + h * 0.57, z + 0.113, bay - 0.105, 0.046, 0.034, '#989a89')
    b.box(mid + (i % 2 === 0 ? 1 : -1) * bay * 0.34, y + 1.31, z + 0.135, 0.035, 0.67, 0.052, '#cfcbc0')
  }
  b.box(x, y + h - 0.082, z + 0.128, w, 0.094, 0.09, light)
}

export const museum: Landmark = {
  w: 51,
  d: 35,
  h: 18,
  boxes: [
    [-14.985, -2.1, 18.071, 25.6, 15],
    [13.23, -3.48, 21.38, 23.71, 16],
    [-1.722, -5.74, 8.43, 18.93, 12],
  ],
  build(b) {
    // An original civic gallery with two offset stone volumes and a recessed glazed foyer.
    b.ground(0, 0.135, 0, 50.8, 34.81, tile)
    b.box(-1.66, 6.387, -5.736, 8.825, 12.54, 18.992, glass())
    for (let i = 0; i < 5; i++) b.box(-5.832 + 2.06 * i, 6.464, 3.944, 0.08, 12.455, 0.27, '#414a48')
    doors(b, -1.54, 0.169, 4.137, 6, 8.667, 3.776)
    b.box(-0.54, 5.498, 7.908, 24.137, 0.51, 10.913, '#9d8660')
    b.box(-0.54, 5.208, 13.239, 23.563, 0.066, 0.11, light)
    for (let i = 0; i < 22; i++) b.box(-6.474 + i * 0.536, 5.142, 8.921, 0.14, 0.144, 8.93, '#86583c')
    for (const s of [-1, 1]) {
      const x = s === 1 ? 13.23 : -14.985,
        z = s === 1 ? -3.48 : -2.1,
        w = s === 1 ? 21.38 : 18.071,
        d = s === 1 ? 23.71 : 25.6
      const front = z + d / 2
      b.box(x, 3.223, z, w, 6.215, d, glass())
      for (let i = 0; i < 11; i++) {
        b.box(x + (i * 0.1 - 0.5) * w, 3.226, front + 0.183, 0.176, 6.213, 0.433, '#5e615d')
      }
      b.box(x, 9.718, z, w + 0.86, 7.157, d + 0.724, s > 0 ? '#d4c9b8' : '#c3b092')
      for (let j = 0; j < 4; j++)
        b.box(x, 7.296 + j * 1.532, front + 0.383, w + 0.79, 0.061, 0.073, '#a89780')
      for (let i = 0; i < 10; i++) {
        b.box(x + (i * 0.1 - 0.453) * w, 10.023, front + 0.393, 0.045, 5.79, 0.062, '#a49177')
      }
      for (let i = 0; i < 16; i++) {
        b.box(x + s * (w / 2 + 0.464), 9.339, z + (i / 16 - 0.45) * d, 0.212, 6, 0.498, '#493c30')
      }
      for (let i = 0; i < 9; i++)
        b.box(x + (i * 0.112 - 0.45) * w, 10.485, z - d / 2 - 0.414, 0.906, 4.631, 0.229, glass())
      b.box(x, 14.294, z, w - 0.81, 2.13, d - 1.045, glass())
      b.box(x, 15.577, z, w + 1.283, 0.57, d + 1.27, '#645e52')
      for (const k of [-1, 1]) b.box(x + k * w * 0.24, 16.347, z, 6.297, 1.24, 4.461, '#a49e8f')
    }
    b.box(-15.34, 9.786, 11.334, 13.52, 2.98, 0.567, '#b5a182')
    b.panel(-15.34, 9.786, 11.629, 12.193, 2.706, lettering('文 化 馆', '#3b322b'))
    b.ao(0, 6.514, 47.12, 18.39, 0.149)
  },
}
