import type { Batch } from '../world/batch'
import { light, tile } from '../world/materials'
import { rail, type Landmark } from './landmarkShapes'
import { caption, curtain, facade, vestibule } from './mallMaterials'
import { plazaHotel } from './plazaLobby'
import { frontage, hotelEntry, arcade, plazaBoxes } from './mallForecourt'
import { foodBoxes, mallDining } from './mallDining'
import { mallEntrance, mallRooms, roomBoxes } from './mallRooms'

const bronze = '#b19d82',
  iron = '#3a474a',
  stone = '#ddcdb6'

// Set the ribbon windows back from the corner glazing. The open crown is
// structural so the skyline is still visible through it at street level.
function hotel(b: Batch, side: number) {
  const n = side > 0 ? 17 : 15,
    h = n * 2.66,
    top = 14 + h,
    half = 8.45
  facade(b, side * 12.35, side > 0 ? -3.25 : -5.05, 0, () => {
    if (side > 0) {
      b.box(0, 14 + 6 * 2.66, 0, 16.9, 12 * 2.66, 16.9, iron)
      b.box(0, top - 2 * 2.66, 0, 16.9, 4 * 2.66, 16.9, iron)
      b.box(0, 14 + 12.5 * 2.66, -5.96, 16.9, 2.66, 4.98, iron)
    } else b.box(0, 14 + h / 2, 0, 16.9, h, 16.9, iron)
    b.box(0, top + 1, 0, 9, 2, 10, '#737f81')
    for (let i = 0; i < 4; i++)
      facade(b, 0, 0, (i * Math.PI) / 2, () => {
        if (i === 1 && side > 0) {
          b.panel(0, 14 + 6 * 2.66, half + 0.018, 16.9, 12 * 2.66, curtain(14, 12, 2))
          b.panel(0, top - 2 * 2.66, half + 0.018, 16.9, 4 * 2.66, curtain(14, 4, 2))
          b.panel(2.546, 14 + 12.5 * 2.66, half + 0.018, 11.808, 2.66, curtain(10, 1, 2))
        } else b.panel(0, 14 + h / 2, half + 0.018, 16.9, h, curtain(14, n, i + side))
        for (let j = 0; j <= n; j++) {
          const y = 14 + 2.66 * j
          b.box(-side * 2.45, y, 8.61, 12.15, 0.62, 0.56, bronze)
          b.box(-side * 2.45, y - 0.322, 8.65, 12.22, 0.103, 0.58, iron)
        }
        for (let j = 0; j <= 14; j++) {
          const x = ((j - 7) * 16.9) / 14
          b.box(x, top + 2.55, half, 0.089, 5.1, 0.127, iron)
          if (x * side >= 3.4 || j === 0 || j === 14)
            b.box(x, 14 + h / 2, half + 0.078, 0.061, h, 0.104, '#516372')
        }
        for (let j = 0; j <= 6; j++)
          b.box(0, top + j * 0.845, half, 16.996, j % 3 ? 0.076 : 0.164, 0.155, '#50626e')
        b.box(0, top + 4.82, half, 16.86, 0.088, 0.192, light)
        b.box(0, top + 0.59, half, 16.85, 1.14, 0.108, '#778c95')
        for (let j = -1; j <= 1; j++)
          rail(b, [j * 4, top, 5.02], [j * 4, top + 3.38, 8.42], 0.078, iron)
      })
  })
}

function entrance(b: Batch) {
  const w = 7.8
  mallEntrance(b)
  b.box(0, 3.92, 0.13, w + 0.45, 0.74, 0.38, '#341d15')
  b.panel(0, 3.93, 0.34, w - 0.46, 0.54, caption('东方广场　欢迎光临', '#ff643f'))
  b.box(0, 4.54, 1.12, w + 1.8, 0.52, 2.98, iron)
  for (const z of [0.7, 1.65, 2.49]) b.box(0, 4.255, z, w + 1.4, 0.056, 0.078, light)
  for (let j = -2; j <= 2; j++)
    rail(b, [(j * w) / 5, 4.79, 2.49], [(j * w) / 5, 5.97, 0.54], 0.055, iron)
  b.box(0, 4.71, 2.613, w + 1.82, 0.09, 0.036, bronze)
  for (const dir of [-1, 1]) {
    const x = dir * (w / 2 + 0.45)
    b.box(x, 2.21, 0.01, 0.78, 4.16, 0.73, stone)
    b.box(x, 0.44, 0.017, 0.88, 0.58, 0.8, iron)
    b.box(x, 2.67, 0.398, 0.285, 1.08, 0.13, iron)
    b.box(x, 2.68, 0.483, 0.18, 0.92, 0.055, light)
  }
  b.ground(0, 0.153, 1.05, w - 0.9, 1.95, '#4a514f')
  b.ao(0, 1, w * 1.57, 5.7, 0.159)
}

export const mall: Landmark = {
  w: 48,
  d: 31,
  h: 65,
  boxes: [
    ...roomBoxes,
    ...foodBoxes,
    [0, 9.1, 19, 3.18, 14],
    [0, 10.43, 13.2, 1.15, 14],
    [16.28, 7.926, 10.838, 0.737, 4.32],
    ...plazaBoxes,
  ],
  build(b) {
    b.ground(0, 0.14, 0, 47.9, 30.9, tile)
    frontage(b)
    mallDining(b)
    mallRooms(b)
    plazaHotel(b)
    b.box(0, 13.89, -3.51, 47.33, 0.32, 22.7, iron)
    for (const dir of [-1, 1]) {
      hotel(b, dir)
      facade(b, dir * 23.23, -3.53, (dir * Math.PI) / 2, () => {
        b.panel(0, 7.28, 0.03, 21.87, 11.78, curtain(18, 3, 2))
        b.box(0, 1.09, 0.044, 21.96, 0.39, 0.38, iron)
        for (let j = -4; j <= 4; j++) b.box(j * 2.43, 7.15, 0.19, 0.61, 12.64, 0.48, stone)
      })
    }
    facade(b, 0, -14.49, Math.PI, () => {
      b.panel(0, 8.61, 0.018, 45.23, 8.79, curtain(36, 3, 5))
      for (let j = -9; j <= 9; j++) b.box(j * 2.42, 8.63, 0.19, 0.58, 9.8, 0.48, stone)
      for (const x of [-12, 12]) facade(b, x, 0.03, 0, () => vestibule(b, 4, 5, iron))
    })
    for (const s of [-1, 1]) {
      facade(b, 16.28 * s, 7.49, 0, () => {
        if (s < 0) b.panel(0, 11.365, 0, 13.61, 4.64, curtain(10, 1, s))
        else b.panel(0, 7.05, 0, 13.61, 13.27, curtain(10, 3, s))
        for (let j = -5; j <= 5; j++)
          b.box(1.34 * j, 9.08, 0.14, j % 2 ? 0.088 : 0.38, 8.58, 0.43, stone)
        if (s < 0) {
          entrance(b)
          b.box(0, 11.71, 0.45, 12.89, 2.85, 0.24, iron)
          b.panel(
            0,
            11.73,
            0.59,
            10.56,
            2.36,
            caption('东方广场', '#ffdc94', 'D O N G F A N G   P L A Z A'),
          )
        } else {
          arcade(b)
          for (let i = -2; i <= 2; i++) b.box(i * 2.64, 2.47, 0.135, 0.466, 4.64, 0.55, stone)
          b.box(0, 4.57, 0.27, 13.88, 0.48, 0.94, iron)
          b.box(0, 4.3, 0.68, 13.82, 0.074, 0.11, light)
        }
      })
    }
    b.box(0, 9.203, 8.04, 16.16, 9.594, 1.22, iron)
    b.box(0, 9.17, 9.1, 11.13, 9.5, 3.28, iron)
    facade(b, 0, 11.37, 0, () => hotelEntry(b))
    // Segmented curved facade, roof and stone fins share exactly the same radius.
    for (let j = -8; j <= 8; j++) {
      const a = j * 0.123,
        r = 12.08
      facade(b, Math.sin(a) * r, Math.cos(a) * r + 0.19, a, () => {
        b.panel(0, 9.24, 0.018, 1.505, 9.36, curtain(2, 2, j % 3))
        b.box(0.74, 9.12, 0.06, 0.077, 9.53, 0.14, iron)
        if (j === -3 || j === 3 || j === 1)
          b.box(-0.37, j === 1 ? 8.81 : 11.43, 0.139, 0.709, 0.061, 0.312, iron, 0.167)
        b.box(0, 13.78, -2.6, 1.6, 0.48, 5.71, iron)
        // The outer canopy tapers where the curved facade meets the gallery.
        // A constant depth here used to project through the upstairs shop floor.
        const reach = Math.min(3.72, Math.max(0.32, 12.3 - 7.72 / Math.cos(a)))
        b.box(0, 4.63, 0.23 - reach / 2, 1.61, 0.41, reach, iron)
        b.box(0, 9.24, -0.056, 1.52, 9.36, 0.11, iron)
        if (Math.abs(j) >= 5) {
          b.box(0, 6.99, -0.131, 0.42, 13.71, 0.61, stone)
          b.box(0, 2.32, -0.24, 1.49, 4.37, 0.49, stone)
          b.box(0, 0.47, -0.134, 1.54, 0.62, 0.46, iron)
        }
      })
    }
    for (const y of [14.25, 15.54]) b.box(0, y, 12.19, 12, 0.064, 0.063, iron)
    for (let j = -3; j <= 3; j++) b.box(j * 1.92, 14.93, 12.18, 0.067, 2.22, 0.106, iron)
    b.panel(0, 15.29, 12.31, 12.55, 2.46, caption('东方广场酒店', '#c63529', 'ORIENTAL PLAZA HOTEL'))
    b.ao(0, 8.4, 47, 11.8, 0.149)
  },
}
