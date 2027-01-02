import * as T from 'three'
import type { Batch } from '../world/batch'
import { light, rng, surface } from '../world/materials'
import { rail, type LocalBox } from './landmarkShapes'
import { hanging, panorama } from './inkPaper'

const oak = '#634233',
  dark = '#39281f',
  gold = '#bf9462',
  ink = '#282622',
  ceramic = '#afc7ba'
export const studioFurnishings: LocalBox[] = [
  [0, -4.273, 4.1, 1.246, 1.16],
  [-4.98, 2.4, 2.31, 2.21, 0.56],
  [5.18, 2.4, 2.85, 1.75, 1.72],
  ...[-1, 1].map<LocalBox>((s) => [s * 5.258, -5.75, 2.84, 0.942, 1.81]),
]

function table(b: Batch, x: number, z: number, w: number, d: number) {
  b.ao(x, z, w * 1.55, d * 2.3, 0.259)
  b.box(x, 1.056, z, w, 0.084, d, oak)
  b.box(x, 0.98, z, w - 0.04, 0.073, d - 0.04, dark)
  for (const s of [-1, 1]) {
    const u = x + s * (w / 2 - 0.156)
    b.box(u, 0.559, z, 0.066, 0.069, d - 0.202, oak)
    b.box(x, 0.92, z + s * (d / 2 - 0.158), w - 0.31, 0.129, 0.055, oak)
    b.box(x, 0.902, z + s * (d / 2 - 0.122), w - 0.37, 0.014, 0.022, gold)
    for (const f of [-1, 1]) {
      const v = z + f * (d / 2 - 0.16)
      b.box(u, 0.606, v, 0.103, 0.734, 0.103, oak)
      b.box(u, 0.29, v, 0.114, 0.085, 0.114, dark)
      rail(b, [u, 0.694, v], [u - s * 0.314, 0.92, v], 0.062, oak)
    }
  }
}

function supplies(b: Batch, x: number, z: number) {
  const y = 1.101
  // Pen rest, soapstone ink slab, two weights and a square vermilion seal.
  b.box(x, y + 0.016, z, 2.28, 0.025, 0.856, '#f2e8cf')
  for (const s of [-1, 1]) {
    b.box(x + s * 0.988, y + 0.053, z, 0.071, 0.06, 0.785, s > 0 ? '#526057' : '#896540')
    b.pole(x + s * 1.119, y + 0.059, z, 0.092, 0.892, '#d5c7a2', Math.PI / 2)
  }
  b.sphere(x + 1.432, y + 0.052, z + 0.22, 0.413, 0.108, 0.321, '#343438')
  b.pole(x + 1.429, y + 0.104, z + 0.21, 0.215, 0.009, '#171d21')
  b.pole(x + 1.64, y + 0.035, z - 0.112, 0.177, 0.061, ceramic)
  b.pole(x + 1.64, y + 0.071, z - 0.112, 0.142, 0.013, '#a03c2a')
  b.box(x + 1.775, y + 0.088, z + 0.09, 0.084, 0.166, 0.084, '#bc724c')
  b.sphere(x + 1.775, y + 0.194, z + 0.09, 0.113, 0.099, 0.087, '#cf916c')
  b.sphere(x - 1.478, y + 0.104, z + 0.246, 0.319, 0.245, 0.319, ceramic)
  b.pole(x - 1.478, y + 0.216, z + 0.246, 0.181, 0.047, ceramic)
  b.pole(x - 1.478, y + 0.244, z + 0.246, 0.15, 0.012, '#304c4b')
  for (let i = 0; i < 2; i++) b.pole(x - (1.248 + i * 0.559), y + 0.346, z - 0.245, 0.04, 0.694, dark)
  b.pole(x - 1.532, y + 0.638, z - 0.245, 0.044, 0.814, oak, 0, Math.PI / 2)
  for (let i = 0; i < 5; i++) {
    const u = x - 1.34 - i * 0.089,
      h = 0.287 + i * 0.029
    b.pole(u, y + 0.619, z - 0.245, 0.016, 0.078, gold)
    b.pole(u, y + 0.588 - h / 2, z - 0.245, 0.029, h, i % 2 ? oak : '#aa7942')
    b.pole(u, y + 0.591 - h, z - 0.245, 0.035, 0.079, ink)
    b.sphere(u, y + 0.511 - h, z - 0.245, 0.052, 0.145, 0.05, i % 2 ? '#ac9b74' : ink)
  }
}

export function brushRoom(b: Batch, plaster: T.Material) {
  const r = rng(402),
    floor = surface('#aa8b69', 'wood')
  b.box(0, 0.181, -3.883, 14.68, 0.13, 5.79, dark)
  for (let j = 0; j < 19; j++) b.ground(0, 0.25, -1.039 - 0.305 * j, 14.42, 0.302, floor)
  b.box(0, 2.33, -6.66, 14.7, 4.409, 0.24, plaster)
  b.box(0, 4.391, -3.885, 14.7, 0.248, 5.8, oak)
  b.box(0, 4.08, -0.92, 14.7, 0.84, 0.28, oak)
  b.box(0, 3.515, -0.924, 3.77, 0.316, 0.25, dark)
  b.box(0, 3.505, -0.776, 3.655, 0.032, 0.051, gold)
  for (const s of [-1, 1]) {
    b.box(s * 7.23, 2.326, -3.87, 0.24, 4.409, 5.83, plaster)
    b.box(s * 4.584, 0.707, -0.935, 5.52, 1.118, 0.227, oak)
    b.box(s * 1.84, 1.908, -0.948, 0.126, 3.61, 0.298, dark)
    b.box(s * 7.048, 0.61, -3.866, 0.15, 0.728, 5.525, oak)
    b.box(s * 7.018, 1.023, -3.866, 0.187, 0.097, 5.525, dark)
  }
  b.box(0, 0.675, -6.474, 14.41, 0.885, 0.146, oak)
  b.box(0, 1.097, -6.42, 14.41, 0.064, 0.146, dark)
  for (let j = -4; j <= 4; j++) {
    const x = j * 1.615
    b.box(x, 4.141, -3.825, 0.137, 0.283, 5.743, dark)
    b.box(x, 2.27, -6.463, 0.142, 4.021, 0.192, dark)
    if (j % 3 === 0) {
      b.pole(x, 3.888, -3.8, 0.036, 0.516, dark)
      b.pole(x, 3.548, -3.8, 0.463, 0.547, light)
      for (let k = -2; k <= 2; k++) b.pole(x, 3.548 + k * 0.125, -3.8, 0.48, k % 2 ? 0.012 : 0.033, oak)
      b.pole(x, 3.196, -3.8, 0.042, 0.201, '#993f26')
    }
  }
  // Fabric mat, hardwood frame and brass catches around the horizontal scroll.
  b.box(0, 2.46, -6.293, 4.886, 2.218, 0.105, dark)
  b.box(0, 2.46, -6.227, 4.762, 2.101, 0.04, '#a6926e')
  b.panel(0, 2.46, -6.199, 4.427, 1.771, panorama())
  const scrolls = ['云开塔影', '水抱山城', '墨里溪山', '柚香入画']
  for (const [i, x] of [-5.612, -3.241, 3.241, 5.612].entries()) {
    b.box(x, 2.438, -6.274, 0.769, 2.682, 0.038, i === 0 || i === 3 ? '#627267' : '#aa8b65')
    b.panel(x, 2.424, -6.242, 0.64, 2.302, hanging(scrolls[i]))
    for (const s of [-1, 1]) {
      b.pole(x, 2.438 + s * 1.346, -6.25, 0.051, 0.914, oak, 0, Math.PI / 2)
      rail(b, [x + s * 0.315, 3.781, -6.251], [x, 3.987, -6.35], 0.01, oak)
    }
  }
  table(b, 0, -4.273, 4.1, 1.246)
  supplies(b, 0, -4.273)
  for (const s of [-1, 1]) {
    const x = s * 5.258
    table(b, x, -5.75, 2.84, 0.942)
    b.sphere(x, 1.367, -5.71, 0.442, 0.576, 0.446, ceramic)
    b.pole(x, 1.668, -5.71, 0.182, 0.223, ceramic)
    for (let i = -3; i <= 3; i++) {
      const u = x + i * 0.127,
        y = 2.32 + r() * 0.47
      rail(b, [x, 1.78, -5.71], [u, y, -5.736], 0.018, oak)
      for (let j = 0; j < 5; j++)
        b.sphere(
          u + r() * 0.13,
          y - j * 0.071,
          -5.68 + r() * 0.08,
          0.09,
          0.081,
          0.09,
          s > 0 ? '#b45741' : '#738454',
        )
    }
    for (let i = 0; i < 6; i++) {
      b.pole(
        x + s * (0.545 + (i % 3) * 0.152),
        1.177 + Math.floor(i / 3) * 0.142,
        -5.75,
        0.151,
        0.696,
        '#d6c298',
        Math.PI / 2,
      )
      b.pole(
        x + s * (0.545 + (i % 3) * 0.152),
        1.177 + Math.floor(i / 3) * 0.142,
        -5.75,
        0.156,
        0.067,
        oak,
        Math.PI / 2,
      )
    }
  }
  // The worn step and paving stay below the soles across both terraces.
  b.box(0, 0.155, -0.666, 3.85, 0.071, 0.55, '#9c9587')
  b.ground(0, 0.147, 2.29, 19.61, 6.631, surface('#8d9075', 'grass', 0), 3)
  for (let j = 0; j < 9; j++)
    for (const s of [-1, 1])
      b.box(
        s * 0.569,
        0.146,
        -0.105 + j * 0.555,
        1.119,
        0.042,
        0.539,
        ['#c2b499', '#a69d88', '#b6af9f'][Math.floor(r() * 3)],
      )
  for (let j = 0; j < 2; j++)
    b.box(0, 0.194 + j * 0.151, 5.31 + j * 0.189, 2.347, 0.151, 1.642 - j * 0.38, '#756d63')
  b.pole(-4.98, 0.308, 2.4, 2.15, 0.317, '#696359')
  b.pole(-4.98, 0.481, 2.4, 1.899, 0.041, '#686046')
  b.box(5.18, 0.392, 2.4, 2.85, 0.491, 1.75, '#67615a')
  b.box(5.18, 0.646, 2.4, 2.641, 0.021, 1.599, '#57736e')
  for (let i = 0; i < 13; i++) {
    const x = 4.51 + r() * 1.32,
      z = 2.098 + r() * 0.614,
      h = 0.341 + r() * 1.162
    b.box(
      x,
      0.587 + h * 0.43,
      z,
      0.44,
      h,
      0.452,
      i % 2 ? '#747973' : '#656560',
      r() * 0.35,
      r() * 2,
      (r() - 0.5) * 0.61,
    )
    b.sphere(x, 0.653 + h * 0.862, z, 0.48, 0.15, 0.433, '#657546')
  }
  for (let i = 0; i < 52; i++) {
    const x = r() * 4.81 - 6,
      z = 0.23 + r() * 4.61
    b.sphere(x, 0.179, z, 0.085, 0.021, 0.067, i % 2 ? '#c09a2d' : '#e4c86d')
  }
}
