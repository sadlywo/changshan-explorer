import { Batch, block } from './batch'
import { wall, winLight, glass, surface, rng, sign } from './materials'
// A small passage to test pedestrian scale. No named historical building is placed here.
export function lane(b: Batch) {
  const rand = rng(5471),
    roof = '#3e4343',
    wood = '#63402e',
    stone = '#91897a',
    base = '#737471'
  b.place(0, 0, 0)
  const paving = surface('#9f9b8f', 'tile', 9)
  b.ground(55, 0.129, 43, 92, 5.8, paving, 5)
  for (let side of [-1, 1]) {
    let x = 12
    for (let i = 0; i < 11; i++) {
      const w = 7 + rand() * 1.3,
        h = rand() > 0.32 ? 5.5 + rand() * 0.78 : 3.1
      const a = side === 1 ? Math.PI : 0,
        z = 43 + side * (1.57 + rand() * 0.39)
      const center = x + w * 0.5
      if (i === 5) {
        x += 2.5
      }
      b.place(center + (i === 5 ? 2.5 : 0), 0, z, a)
      block(x + w * 0.5, z + 1.09 * side, w, 2.18, h, a)
      b.box(0, h / 2, -1.1, w, h, 2.2, wall, 0, 0, 0, rand() > 0.4 ? '#e1dbc8' : '#ccc6b4')
      b.box(0, 0.5, 0.04, w, 0.85, 0.1, base)
      b.box(0, h + 0.1, -1, w + 0.09, 0.18, 3.5, roof, -0.17)
      for (let j = 0.04; j < w; j += 0.19)
        b.pole(j - w / 2, h + 0.15, -0.93, 0.072, 3.4, '#555955', Math.PI / 2 - 0.17)
      b.box(0, h - 0.22, 0.7, w, 0.15, 0.14, wood)
      for (let j = 0; j < 3; j++) b.box(2.2 - j * 2.2, h - 0.37, 0.18, 0.12, 0.19, 1.08, wood)
      const dx = rand() > 0.5 ? 1.21 : -1.21
      b.box(dx, 1.34, 0.085, 1.72, 2.36, 0.2, '#45362b')
      for (let k = -3; k <= 3; k++) b.box(dx + k * 0.21, 1.35, 0.19, 0.198, 2.15, 0.05, wood)
      for (let s of [-1, 1]) {
        b.box(dx + s * 0.88, 1.36, 0.13, 0.17, 2.47, 0.31, '#8d8474')
        b.pole(dx + s * 0.085, 1.22, 0.24, 0.075, 0.065, '#b3a16e', Math.PI / 2)
        if (i % 3 === 1) b.box(dx + s * 0.88, 1.35, 0.289, 0.12, 1.85, 0.014, '#a03120')
      }
      b.box(dx, 2.63, 0.23, 2.16, 0.26, 0.59, stone)
      b.box(dx, 0.183, 0.27, 1.95, 0.15, 0.51, stone)
      b.panel(
        dx + 1.24,
        2.14,
        0.123,
        0.34,
        0.199,
        sign(String(i * 2 + (side < 0 ? 1 : 2)), '#244c79', '#f2ecd9', 1.7),
      )
      for (let y of h > 4 ? [1.79, 4.19] : [1.75]) {
        for (let offset of y > 3 ? [-1.68, 1.68] : [-dx]) {
          b.box(offset, y, 0.06, 1.53, 1.33, 0.09, wood)
          b.box(offset, y, 0.117, 1.35, 1.19, 0.04, rand() > 0.58 ? glass[3] : winLight)
          for (let k = -3; k <= 3; k++) b.box(offset + k * 0.194, y, 0.16, 0.045, 1.22, 0.051, wood)
          b.box(offset, y + 0.25, 0.19, 1.5, 0.048, 0.065, wood)
          b.box(offset, y - 0.72, 0.21, 1.67, 0.096, 0.43, stone)
        }
      }
      if (i % 2 === 1) {
        b.sphere(dx - 0.87, 2.24, 0.56, 0.37, 0.45, 0.37, '#b83c24')
        b.pole(dx - 0.87, 1.98, 0.56, 0.08, 0.19, '#d49744')
      }
      b.ao(0, 0.14, w * 1.5, 1.78, 0.137)
      x += w
    }
  }
  b.place(0, 0, 0)
}
