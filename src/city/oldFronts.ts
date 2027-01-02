import * as T from 'three'
import type { Batch } from '../world/batch'
import { rng, light } from '../world/materials'
import { panel, plaster, runoff } from './facadeAtlas'
import { lantern, rail, skin, surface } from './landmarkShapes'
import { print, fascia } from './oldFrontPaint'
import { cage, flowerBox, laundry } from './facadeLife'

const cream = '#e7dac1',
  dark = '#363333',
  iron = '#52544f',
  wood = '#613927',
  red = '#963924',
  tile = '#444843'
const half = Math.PI / 2

function wall(b: Batch, x: number, y: number, z: number, w: number, h: number, d: number, c: string) {
  b.box(x, y, z, w, h, d, plaster(), 0, 0, 0, c)
}
function windowBay(b: Batch, x: number, y: number, z: number, w: number, h: number, id: number) {
  b.box(x, y, z + 0.014, w + 0.11, h + 0.1, 0.075, '#48453d')
  panel(b, id, x, y, z + 0.054, w, h)
  b.box(x, y - h / 2 - 0.054, z + 0.081, w + 0.24, 0.083, 0.19, '#b6ae99')
}
function sunshade(b: Batch, x: number, z: number, w: number, id: number) {
  b.box(x, 2.81, z + 0.184, w, 0.05, 0.72, id === 55 ? '#92352d' : '#435a52', 0.43)
  panel(b, id, x, 2.84, z + 0.198, w, 0.72, 0, 0.43 - half, Math.ceil(w / 1.6))
  panel(b, id, x, 2.584, z + 0.52, w, 0.18, 0, 0, Math.ceil(w / 1.6))
  for (const s of [-1, 1])
    rail(b, [x + s * (w / 2 - 0.13), 2.31, z], [x + s * (w / 2 - 0.13), 2.655, z + 0.49], 0.033, iron)
}

// L09. Fold a three-storey building around the old junction. Its long face
// ends on the corner, so the lettering reads from both approaching streets.
function department(b: Batch, w: number, d: number, h: number) {
  const base = b.parent.clone(),
    cut = Math.min(w, d) * 0.45,
    span = cut * Math.SQRT2
  const corner = (x: number, z: number, a: number) =>
    b.parent
      .copy(base)
      .multiply(new T.Matrix4().makeTranslation(x, 0, z))
      .multiply(new T.Matrix4().makeRotationY(a))
  const plasterTint = '#ecd5bf'
  wall(b, -cut / 2, h / 2, 0, w - cut, h, d, plasterTint)
  wall(b, (w - cut) / 2, h / 2, -cut / 2, cut, h, d - cut, plasterTint)
  corner((w - cut) / 2, (d - cut) / 2, half / 2)
  // The two side walls already occupy the rear half of this rotated square.
  b.box(0, h / 2 - 0.008, -span / 4, span, h, span / 2, plasterTint)
  const eave = h * 0.92,
    counter = h * 0.29,
    lettering = h * 0.62
  b.box(0, (h + lettering) / 2, 0.03, span - 0.15, h - lettering, 0.16, '#aa907a')
  for (const s of [-1, 0, 1]) {
    windowBay(b, s * span * 0.294, h * 0.777, 0.117, span * 0.265, h * 0.161, s === 0 ? 46 : 44)
    b.box(s * span * 0.294, h * 0.78, 0.184, span * 0.267, 0.061, 0.07, cream)
  }
  for (const j of [-1.5, -0.5, 0.5, 1.5]) {
    b.box(j * span * 0.294, h * 0.83, 0.233, 0.36, h * 0.347, 0.46, cream)
    b.box(j * span * 0.294, h * 0.662, 0.27, 0.397, 0.193, 0.51, '#d2c4af')
  }
  b.box(0, h, 0.02, span + 0.45, 0.21, 1.05, '#867c6b')
  b.box(0, h - 0.132, 0.011, span + 0.36, 0.116, 0.99, cream)
  b.box(0, lettering, 0.164, span + 0.08, h * 0.078, 0.36, '#ddcdb9')
  print(b, 8, 0, lettering, 0.35, span, h * 0.078)
  const billboardH = lettering - h * 0.043 - counter
  b.box(0, counter + billboardH / 2, 0.119, span + 0.12, billboardH, 0.28, iron)
  print(b, 9, 0, counter + billboardH / 2, 0.266, span - 0.029, billboardH - 0.11)
  for (let i = -2; i <= 2; i++) {
    b.box(i * span * 0.204, counter + 0.05, 0.359, 0.089, 0.12, 0.266, iron)
    b.box(i * span * 0.204, counter + 0.121, 0.481, 0.282, 0.102, 0.088, light, 0.57)
  }
  function arcade(width: number, front = false) {
    b.box(0, counter / 2, 0.026, width, counter, 0.11, '#443731')
    const n = Math.max(3, Math.round(width / 1.8))
    for (let i = 0; i < n; i++) {
      const x = width * ((i + 0.5) / n - 0.5)
      const door = Math.abs(i - (n - 1) / 2) <= 0.5
      const face = width / n - 0.13
      panel(b, 44, x, counter * 0.79, 0.092, face, counter * 0.155)
      if (door) {
        panel(b, 45, x, counter * 0.364, 0.094, face, counter * 0.632)
        for (const j of [-1, 1]) b.pole(x + j * 0.083, counter * 0.323, 0.143, 0.038, 0.61, '#c9b191')
      } else {
        b.box(x, counter * 0.146, 0.092, face, counter * 0.239, 0.09, '#876d57')
        b.box(x, counter * 0.271, 0.116, face, 0.099, 0.215, '#b29978')
        panel(b, front || i % 2 ? 61 : 62, x, counter * 0.483, 0.094, face, counter * 0.401)
        b.box(x, counter * 0.483, 0.161, 0.036, counter * 0.401, 0.053, '#c6a892')
      }
      b.box(x - width / n / 2, counter * 0.487, 0.143, 0.132, counter * 0.97, 0.24, '#927963')
      b.box(x, counter * 0.695, 0.163, width / n - 0.031, 0.086, 0.132, '#d8bca2')
    }
    b.box(0, counter - 0.01, 0.179, width + 0.17, 0.2, 0.645, '#c5b29a')
    b.box(0, counter - 0.36, 0.225, width, 0.081, 0.61, '#b1422f', 0.41)
    b.box(0, counter - 0.55, 0.503, width, 0.158, 0.05, '#9a3828')
    b.box(0, 0.098, 0.157, width, 0.197, 0.695, '#9a9082')
  }
  arcade(span, true)
  for (const s of [0, 1]) {
    const width = s ? d - cut : w - cut
    corner(s ? w / 2 : -cut / 2, s ? -cut / 2 : d / 2, s * half)
    arcade(width)
    for (const floor of [0.46, 0.785])
      for (const j of s ? [-1] : [-1, 1])
        windowBay(b, (j * width) / 4, h * floor, 0, width * 0.326, h * 0.139, 45 + s)
    b.box(0, eave, 0.085, width + 0.1, 0.156, 0.37, '#908575')
    b.box(0, eave - 0.12, 0.056, width, 0.135, 0.28, cream)
    b.box(0, h - 0.059, 0.009, width + 0.15, 0.118, 0.25, '#aba28e')
    if (s) {
      const x = width * 0.26
      wall(b, x, h * 0.684, 0.079, width * 0.455, h * 0.667, 0.32, plasterTint)
      for (const floor of [0.46, 0.785]) windowBay(b, x, h * floor, 0.243, width * 0.306, h * 0.141, 45)
      b.box(x, h * 1.016, 0.012, width * 0.486, 0.138, 0.774, cream)
    }
  }
  for (const s of [0, 1]) {
    const width = s ? d : w
    corner(s ? -w / 2 : 0, s ? 0 : -d / 2, s ? -half : Math.PI)
    for (const floor of [0.46, 0.785])
      panel(b, 44, 0, h * floor, 0.012, width * 0.89, h * 0.132, 0, 0, Math.round(width / 2.5))
  }
  b.parent.copy(base)
}

// Reference motifs include the paired gables and loft vents of the old
// shopping hall, and timber lightwells of the streets off Beimen Street.
function roof(b: Batch, w: number, d: number, y: number, split: boolean) {
  const z = d / 2
  const gable = surface('cs-shop-gable', 2, 1, (u, v) => [u - 0.5, v * (1 - Math.abs(2 * u - 1)), 0])
  if (split) {
    const a = w / 4,
      pitch = 0.46,
      len = (a + 0.14) / Math.cos(pitch)
    for (const x of [-a, a]) {
      for (const s of [-1, 1]) {
        skin(b, gable, [x, y, s * (z + 0.004)], [a * 2, a * Math.tan(pitch), 1], '#bcad94')
        const side = x + s * (a + 0.14) * 0.5,
          level = y + ((a - 0.14) * Math.tan(pitch)) / 2
        b.box(side, level, 0, len, 0.1, d + 0.53, tile, 0, 0, -s * pitch)
        panel(
          b,
          52,
          side + s * 0.027,
          level + 0.059,
          0,
          d + 0.53,
          len,
          s * half,
          pitch - half,
          Math.round(d / 1.65),
          2,
        )
        b.box(side, level - 0.053, z + 0.261, len, 0.187, 0.075, '#887862', 0, 0, -s * pitch)
      }
      b.pole(x, y + a * 0.19, z + 0.063, 0.642, 0.134, '#d6c8b0', half)
      b.pole(x, y + a * 0.19, z + 0.137, 0.463, 0.039, dark, half)
      for (let j = -1; j <= 1; j++)
        b.box(x, y + a * 0.19 + j * 0.104, z + 0.168, 0.42, 0.043, 0.045, '#938774')
      b.pole(x, y + a * Math.tan(pitch) + 0.057, 0, 0.2, d + 0.69, tile, half)
    }
  } else {
    const pitch = 0.283,
      len = (z + 0.39) / Math.cos(pitch),
      level = y + ((z - 0.39) * Math.tan(pitch)) / 2
    for (const s of [-1, 1]) {
      skin(b, gable, [(s * w) / 2, y, 0], [d, z * Math.tan(pitch), 1], '#c9c1ab', s * half)
      b.box(0, level, (s * (z + 0.39)) / 2, w + 0.22, 0.13, len, tile, s * pitch)
      panel(
        b,
        52,
        0,
        level + 0.074,
        s * ((z + 0.39) / 2 + 0.023),
        w + 0.23,
        len,
        s === 1 ? 0 : Math.PI,
        pitch - half,
        Math.round(w / 1.43),
        4,
      )
      b.box(0, y - 0.207, s * (z + 0.29), w + 0.21, 0.149, 0.163, wood)
    }
    b.pole(0, y + z * Math.tan(pitch) + 0.08, 0, 0.198, w + 0.21, tile, 0, half)
  }
}
function aircon(b: Batch, x: number, y: number, z: number) {
  b.box(x, y, z + 0.183, 0.886, 0.566, 0.344, '#c1beaf')
  panel(b, 51, x, y, z + 0.361, 0.872, 0.543)
  for (const a of [-0.31, 0.31]) b.box(x + a, y - 0.308, z + 0.183, 0.046, 0.05, 0.372, iron)
}
function upper(
  b: Batch,
  w: number,
  d: number,
  h: number,
  slot: number,
  random: () => number,
  wallTint: string,
) {
  const z = d / 2,
    timber = slot === 2 || slot === 6,
    old = timber || slot === 5 || slot === 7
  const n = Math.max(1, Math.round((h - 3.78) / 3.22)),
    bayCount = Math.max(2, Math.round(w / (slot === 0 ? 3.4 : 2.92))),
    span = w / bayCount,
    step = (h - 3.78) / n
  wall(b, 0, (h + 3.78) / 2, 0, w, h - 3.78, d, wallTint)
  if (old) roof(b, w, d, h, slot === 5)
  else {
    b.box(0, h - 0.054, 0, w + 0.18, 0.21, d + 0.3, '#bcb5a5')
    b.box(0, h + 0.103, z - 0.075, w, 0.272, 0.194, wallTint)
    b.box(0, h + 0.284, z - 0.09, w + 0.18, 0.102, 0.319, '#9e998b')
    if (slot === 0) {
      for (const s of [-1, 1])
        b.box(0, h + 0.39 + s * 0.158, z - 0.134, w * (s > 0 ? 0.32 : 0.52), 0.327, 0.314, '#dccda9')
      for (let j = -2; j <= 2; j++)
        b.box(j * 0.248, h + 0.51, z + 0.063, 0.107, 0.49 - 0.106 * Math.abs(j), 0.12, '#86745b')
    }
  }
  for (let j = 0; j < n; j++) {
    const floor = 3.78 + j * step,
      y = floor + step * 0.53
    const wh = Math.min(step * 0.63, 1.94)
    if (timber || slot === 5)
      b.box(0, floor + 0.08, z + 0.054, w, 0.17, 0.177, timber ? wood : '#d7cdb9')
    for (let k = 0; k < bayCount; k++) {
      const x = span * (k + 0.5 - bayCount / 2),
        size = span * (timber ? 0.81 : slot === 0 ? 0.68 : slot === 7 ? 0.47 : 0.61)
      const balcony = (slot === 3 && k === 0) || (slot === 4 && k > 0 && j === 0) || (timber && j === 0)
      windowBay(
        b,
        x,
        y,
        z,
        size,
        wh,
        timber ? 48 + (j % 2) : slot === 0 ? 44 : 32 + Math.floor(random() * 12),
      )
      if (timber || slot === 0 || slot === 5) {
        const trim = timber ? wood : slot === 0 ? '#b79c78' : '#baac93'
        b.box(x - span * 0.47, y - 0.03, z + 0.05, timber ? 0.167 : 0.272, step, 0.176, trim)
        b.box(x, y + wh / 2 + 0.09, z + 0.135, size + 0.23, 0.113, 0.338, trim)
      }
      if (balcony) {
        const metal = timber ? wood : '#496059',
          slab = timber ? wood : '#c9bfae'
        b.box(x, floor + 0.219, z + 0.29, span, 0.128, 0.685, slab)
        for (const dh of [0.37, 0.99]) b.box(x, floor + dh, z + 0.614, span, 0.063, 0.083, metal)
        for (let m = 0; m < 10; m++)
          b.box(x + (m / 10 - 0.45) * span, floor + 0.68, z + 0.615, 0.033, 0.624, 0.031, metal)
        for (const side of [-1, 1])
          b.box(x + side * span * 0.48, floor + 0.99, z + 0.316, 0.042, 0.045, 0.625, metal)
        if (!timber && j === 0 && k <= 1) laundry(b, x, y + wh * 0.373, z, span, slot + k + 2)
        if (k % 2 === 0 && j === 0) flowerBox(b, x, floor + 0.291, z + 0.365, span, k + slot)
      } else if (!old && slot !== 0 && (k + j) % 3 === 0) aircon(b, x + 0.38, y - wh * 0.5 - 0.325, z)
      else if (!old && slot !== 0 && j === 0) cage(b, x, y, z, size, wh, k % 2 === 0)
      if (j === 0 && k % 2 === 0) runoff(b, x, y - wh * 0.5 - 0.09, z + 0.009, size + 0.26, 0.52)
    }
    for (const s of [-1, 1])
      panel(
        b,
        old ? 48 : 42,
        s * (w / 2 + 0.014),
        y,
        -s * z * 0.14,
        Math.max(d * 0.61, 3),
        wh,
        s * half,
        0,
        Math.ceil(d / 4),
      )
    panel(b, old ? 49 : 36, 0, y, -z - 0.014, w * 0.81, wh, Math.PI, 0, bayCount)
  }
  const side = w * 0.47
  b.pole(side, h / 2, z + 0.109, 0.083, h, '#878073')
  for (let j = 1; j < h; j += 2.1) b.pole(side, j, z + 0.109, 0.11, 0.072, iron)
  const cable = h - 0.332
  for (let j = 0; j < 6; j++) {
    const point = (i: number): [number, number, number] => [
      (i / 6 - 0.5) * w,
      cable - 0.245 * Math.sin((i * Math.PI) / 6),
      z + 0.167,
    ]
    rail(b, point(j), point(j + 1), 0.024, '#292a27')
  }
}

// A physical studio camera. The bellows, brass lens, tripod and focusing
// cloth stay visible above and through the display window from street level.
function studio(b: Batch, x: number, z: number) {
  const y = 1.59
  for (const a of [0, 2.094, -2.094]) {
    const sx = Math.sin(a),
      sz = Math.cos(a)
    rail(
      b,
      [x + 0.105 * sx, y - 0.17, z + 0.092 * sz],
      [x + 0.51 * sx, 0.21, z + 0.461 * sz],
      0.069,
      '#a76a39',
    )
    rail(b, [x + 0.344 * sx, 0.814, z + 0.31 * sz], [x, 0.87, z], 0.024, '#ab8b52')
  }
  b.box(x, y - 0.204, z, 0.55, 0.1, 0.682, '#ad6d3e')
  for (let i = 0; i < 7; i++)
    b.box(
      x,
      y,
      z - 0.201 + i * 0.062,
      0.451 - i * 0.014,
      0.391 - i * 0.014,
      0.064,
      i % 2 ? '#3c302b' : '#251f1c',
    )
  b.box(x, y, z + 0.199, 0.454, 0.39, 0.072, '#a06239')
  for (const j of [0, 1, 2])
    b.pole(
      x,
      y,
      z + 0.27 + j * 0.051,
      j === 2 ? 0.127 : 0.192,
      0.059,
      ['#302822', '#cf9a4b', '#161c1d'][j],
      half,
    )
  b.box(x, y + 0.13, z - 0.244, 0.57, 0.32, 0.21, red, 0.21, 0, -0.09)
  b.box(x - 0.18, y - 0.191, z - 0.29, 0.435, 0.922, 0.205, '#9d241d', 0.337, 0, -0.24)
  b.box(x - 0.343, y + 0.089, z - 0.15, 0.136, 0.474, 0.292, '#b72d23', 0.31, 0, -0.15)
}
function counter(b: Batch, x: number, z: number, w: number, id: number) {
  b.box(x, 0.57, z - 0.4, w, 0.8, 0.707, wood)
  panel(b, id === 6 ? 54 : 58, x, 0.593, z - 0.037, w - 0.12, 0.668, 0, 0, Math.round(w / 1.76))
  b.box(x, 0.982, z - 0.39, w + 0.12, 0.069, 0.84, id === 1 ? '#c6c8bd' : '#966a42')
  if (id === 1) {
    for (const s of [-1, 1]) {
      const x0 = x + s * w * 0.31
      for (let j = 0; j < (s === 1 ? 4 : 2); j++) {
        b.pole(x0, 1.094 + j * 0.151, z - 0.381, 0.51, 0.148, '#d9a358')
        b.pole(x0, 1.14 + j * 0.151, z - 0.381, 0.516, 0.018, '#88572c')
      }
    }
    for (let j = 0; j < 4; j++) b.pole(x, 1.073 + j * 0.062, z - 0.308, 0.272, 0.087, '#f0eddf')
  } else if (id === 2) {
    for (let i = 0; i < 3; i++) {
      const center = x + (w * (i - 1)) / 3
      b.box(center, 1.126, z - 0.39, w * 0.31, 0.218, 0.68, '#987241')
      for (let k = 0; k < 10; k++) {
        const y = 1.25 + (k % 3) * 0.027
        b.sphere(
          center + ((k % 5) - 2) * w * 0.056,
          y,
          z - (k < 5 ? 0.192 : 0.515),
          0.252,
          0.284,
          0.258,
          ['#eebf3a', '#c7aa35', '#dea533'][k % 3],
        )
      }
    }
    print(b, 13, x, 0.65, z - 0.018, 1.52, 0.452)
  } else if (id === 6) {
    for (let i = -2; i <= 2; i++) {
      b.pole(x + i * 0.321, 1.18, z - 0.378, 0.242, 0.328, '#c8c7b2')
      b.pole(x + i * 0.321, 1.371, z - 0.378, 0.184, 0.068, red)
      b.box(x + i * 0.321, 1.19, z - 0.256, 0.084, 0.131, 0.022, '#ab392d')
    }
  }
}

// The two sides of Dajie and Hongqi Jie reuse a few building types. Give
// the tenants different signs, goods and workshop equipment on either side.
function trader(id: number, w: number, road: string) {
  const west = road === '大街'
  switch (id) {
    case 1:
      return west ? 1 : 20
    case 2:
      return west ? 2 : 21
    case 3:
      return w < 11 ? 3 : 22
    case 4:
      return west ? 23 : 4
    case 5:
      return west ? 24 : 5
    case 6:
      return west ? 6 : w < 11 ? 25 : 27
    case 7:
      return west ? 7 : w < 9 ? 26 : 28
    default:
      return id
  }
}
function storefront(b: Batch, w: number, d: number, id: number, color: string, shop: number) {
  const z = d / 2,
    antique = id === 2 || id === 6,
    trim = antique || id === 0 ? wood : id === 1 ? '#bc6333' : id === 7 ? iron : '#797565'
  const width = id === 7 ? 3.12 : id === 1 ? Math.min(w * 0.63, 5.9) : Math.min(w * 0.78, 5.13)
  const x = id === 1 ? (width - w) / 2 + 0.148 : id === 7 ? w * 0.241 : 0
  wall(b, 0, 1.89, -0.93, w, 3.78, d - 1.86, '#786155')
  wall(b, 0, 3.35, z - 0.93, w, 0.86, 1.86, color)
  b.box(0, 0.145, z - 0.81, w, 0.155, 2.01, '#877d6e')
  b.box(0, 0.229, z - 0.87, w - 0.24, 0.054, 1.825, '#b9a990')
  for (const s of [-1, 1]) {
    wall(b, s * (w / 2 - 0.205), 1.532, z - 0.93, 0.41, 3.064, 1.86, color)
    panel(b, 53, s * (w / 2 - 0.205), 0.576, z + 0.009, 0.41, 0.867)
    b.box(s * (w / 2 - 0.45), 1.59, z - 0.058, 0.13, 2.69, 0.29, trim)
    b.box(s * (w / 2 - 0.45), 0.412, z - 0.051, 0.234, 0.39, 0.39, '#6e6e63')
    b.box(s * w * 0.278, 2.853, z - 0.95, 1.5, 0.06, 0.143, light)
  }
  // Recessed counters need a visible dark back wall even at grazing angles.
  b.box(0, 1.575, z - 1.83, w - 0.756, 2.703, 0.109, '#3c3028')
  if (id === 6) {
    const n = Math.ceil(w / 4)
    for (let j = 0; j < n; j++)
      print(
        b,
        shop === 25 ? 29 : shop === 27 ? 31 : 12,
        (w - 1) * ((j + 0.5) / n - 0.5),
        1.591,
        z - 1.767,
        (w - 1) / n,
        2.285,
      )
  } else if (id === 2) {
    print(b, 17, 0, 1.59, z - 1.767, Math.min(w - 0.975, 5.44), 2.43)
    for (const s of [-1, 1])
      for (let k = 0; k < 3; k++) {
        const xx = s * (w / 2 - 1.13),
          yy = 0.47 + k * 0.44
        b.box(xx, yy, z - 1.19, 1.07, 0.429, 0.74, '#a67d4a')
        print(b, 13, xx, yy, z - 0.812, 0.9, 0.23)
      }
  } else if (shop === 26) {
    print(b, 30, w * 0.24, 1.857, z - 1.757, w * 0.37, 1.67)
    for (const j of [-1, 0, 1]) {
      const cx = w * 0.277 + j * 0.3
      b.pole(cx, 1.178, z - 0.28, 0.243, 0.099, '#994734', half)
      b.pole(cx, 1.178, z - 0.226, 0.219, 0.019, cream, half)
      b.box(cx, 1.208, z - 0.211, 0.013, 0.084, 0.012, dark, 0, 0, 0.52 * j)
    }
  } else if (shop === 28) {
    panel(b, 54, w * 0.252, 1.58, z - 1.76, w * 0.38, 2.31)
    const folds = surface('old-shop-umbrella', 16, 3, (u, v) => {
      const r = (0.024 + 0.101 * v) * (Math.round(u * 16) % 2 ? 0.72 : 1)
      return [r * Math.sin(u * Math.PI * 2), v, r * Math.cos(u * Math.PI * 2)]
    })
    for (let j = 0; j < 6; j++) {
      const cx = w * 0.249 + (j - 2.5) * 0.277
      b.pole(cx, 1.769, z - 0.913, 0.032, 1.374, iron)
      skin(b, folds, [cx, 1.22, z - 0.913], [1, 0.892, 1], ['#ac3b27', '#525e3e', '#324352'][j % 3])
      b.pole(cx, 1.86, z - 0.913, 0.185, 0.043, cream)
      b.pole(cx, 2.462, z - 0.981, 0.033, 0.17, iron, half)
      b.pole(cx, 2.391, z - 1.054, 0.033, 0.154, iron)
    }
    b.box(w * 0.25, 2.417, z - 0.986, 2.114, 0.047, 0.054, wood)
    for (const j of [-1, 1]) b.pole(w * 0.25 + j * 0.925, 2.667, z - 0.986, 0.026, 0.515, iron)
  } else if (id === 7) {
    print(b, 19, w * 0.24, 1.857, z - 1.757, w * 0.369, 1.672)
    b.box(w * 0.263, 1.135, z - 0.47, 0.536, 0.243, 0.386, iron)
    b.pole(w * 0.263, 1.262, z - 0.393, 0.314, 0.081, '#a39b85', half)
    b.box(w * 0.263, 1.036, z - 0.391, 0.591, 0.078, 0.463, '#4c7567')
  } else if (id === 5) {
    for (const side of [-1, 1]) {
      print(b, 18, side * w * 0.228, 1.58, z - 1.76, w * 0.386, 2.318)
      for (let j = 0; j < 5; j++)
        b.pole(
          side * (w * 0.364 + j * 0.093),
          1.47,
          z - 0.91,
          0.091,
          2.412,
          '#b39b55',
          0,
          side * (j - 3) * 0.095,
        )
    }
  } else if (id !== 0 && id !== 3)
    panel(b, id === 1 ? 63 : 61, 0, 1.536, z - 1.766, w - 0.947, 2.483, 0, 0, Math.ceil(w / 3.51))
  b.box(0, 2.873, z - 0.048, w - 0.34, 0.175, 0.292, trim)
  b.box(0, 3.8, z + 0.033, w + 0.018, 0.156, 0.254, antique ? wood : '#b2a990')
  const signW = id === 1 || id === 4 ? w - 0.15 : width + 0.127
  b.box(
    x * (id === 1 ? 0 : 1),
    3.354,
    z + 0.064,
    signW,
    0.855,
    0.172,
    id === 1 || id === 4 ? fascia(shop) : trim,
  )
  print(b, shop, x, 3.354, z + 0.159, width, 0.793)
  if (id === 0) {
    const l = w * 0.269
    // The raking light beneath the coping and a double-faced blade pick
    // out the studio in the row even when approached from the junction.
    const u = w * 0.416
    b.box(u, 3.47, z + 0.37, 0.059, 0.081, 0.84, iron)
    b.box(u, 3.184, z + 0.889, 0.172, 0.945, 0.753, '#483325')
    for (const s of [-1, 1]) {
      print(b, 10, u + s * 0.09, 3.064, z + 0.891, 0.682, 0.522, s * half)
      print(b, 0, u + s * 0.09, 3.46, z + 0.891, 0.682, 0.248, s * half)
      const xx = s * w * 0.218
      b.box(xx, 3.827, z + 0.314, 0.044, 0.052, 0.617, iron)
      b.box(xx, 3.797, z + 0.594, 0.427, 0.083, 0.191, '#523928')
      b.box(xx, 3.749, z + 0.586, 0.348, 0.035, 0.136, light)
      flowerBox(b, s * l, 0.93, z - 0.216, w * 0.239, s + 3)
    }
    print(b, 16, -l, 1.656, z - 1.755, w * 0.35, 2.148)
    studio(b, -l, z - 0.742)
    print(b, 10, l, 1.688, z - 0.148, w * 0.33, 1.357)
    for (const s of [-1, 1]) {
      b.box(s * l, 0.563, z - 0.166, w * 0.364, 0.63, 0.202, trim)
      panel(b, 54, s * l, 0.562, z - 0.057, w * 0.34, 0.56)
      for (const y of [0.897, 2.478]) b.box(s * l, y, z - 0.082, w * 0.374, 0.093, 0.186, trim)
      for (const off of [-1, 1])
        b.box(s * l + w * 0.179 * off, 1.565, z - 0.088, 0.126, 2.687, 0.19, trim)
      b.box(s * w * 0.053, 1.546, z - 0.663, 0.087, 2.619, 0.711, trim, 0, -s * 0.3)
      for (let j = 0; j < 5; j++)
        b.box(s * l + (j - 2) * w * 0.066, 2.658, z - 0.095, 0.034, 0.329, 0.08, trim)
    }
    b.box(0, 1.588, z - 1.608, w * 0.137, 2.633, 0.164, '#791d1d')
  } else if (id === 3) {
    for (let j = -1; j <= 1; j++) {
      const cx = j * w * 0.273
      b.box(cx, 1.661, z - 1.648, 1.48, 1.779, 0.173, '#a37e52')
      panel(b, 42, cx, 1.664, z - 1.55, 1.354, 1.685)
      b.box(cx, 0.879, z - 1.42, 1.672, 0.086, 0.457, '#dcd0b4')
      b.pole(cx, 0.468, z - 0.741, 0.13, 0.43, '#cfc8bd')
      b.box(cx, 0.692, z - 0.741, 0.567, 0.182, 0.512, '#7e382b')
      b.box(cx, 0.982, z - 0.964, 0.567, 0.471, 0.124, '#783728', -0.14)
    }
    const cx = w * 0.5 - 0.44
    b.box(cx, 1.94, z + 0.153, 0.092, 1.52, 0.288, iron)
    for (let j = 0; j < 12; j++)
      b.pole(
        cx,
        1.38 + 0.1 * j,
        z + 0.287,
        j === 0 || j === 11 ? 0.261 : 0.217,
        0.103,
        [iron, '#ca3828', '#e7e6db', '#3a6d91', '#e7e6db'][j === 0 || j === 11 ? 0 : 1 + (j % 4)],
      )
    print(b, 14, -w * 0.3, 2.209, z + 0.071, 1.592, 0.39)
    for (const off of [-0.627, 0.627]) b.pole(-w * 0.3 + off, 2.624, z + 0.069, 0.019, 0.457, iron)
  } else if (id === 5) {
    for (const s of [-1, 1]) {
      const l = s * w * 0.25
      b.box(l - s * w * 0.19, 1.565, z - 0.056, 0.29, 2.77, 0.34, '#ac9d82')
      for (let k = -1; k <= 1; k++) {
        const cx = l + k * 0.695
        b.pole(cx, 0.528, z - 0.384, 0.558, 0.56, '#c49a53')
        for (let i = 0; i < 5; i++) b.pole(cx, 0.31 + i * 0.118, z - 0.384, 0.579, 0.021, '#8b592f')
        b.pole(cx, 0.811, z - 0.384, 0.497, 0.016, '#7a5129')
        rail(b, [cx, 2.75, z - 0.215], [cx, 2.308, z - 0.215], 0.017, iron)
        b.pole(cx, 2.058, z - 0.228, 0.65, 0.09, '#825328', half)
        b.pole(cx, 2.058, z - 0.17, 0.578, 0.049, '#d7af62', half)
      }
    }
  } else if (id === 7) {
    // Deep grey door surround and stepped corbels at the neighbouring home.
    const cx = -w * 0.235
    wall(b, cx, 1.902, z - 0.712, w * 0.529, 3.795, 1.472, '#d8d3bf')
    panel(b, 53, cx, 0.709, z + 0.035, w * 0.521, 1.092, 0, 0, 3)
    panel(b, 54, cx, 1.47, z + 0.056, 1.749, 2.457)
    for (const s of [-1, 1]) {
      b.box(cx + s * 0.913, 1.506, z + 0.12, 0.198, 2.589, 0.216, '#716c61')
      b.box(cx + s * 0.028, 1.469, z + 0.093, 0.037, 2.381, 0.066, wood)
      b.sphere(cx + s * 0.18, 1.508, z + 0.162, 0.128, 0.133, 0.097, '#b09151')
    }
    for (let j = 0; j < 4; j++)
      b.box(
        cx,
        2.751 + j * 0.137,
        z + 0.11,
        2.15 + 0.148 * j,
        0.143,
        0.278 + j * 0.093,
        j % 2 ? '#6e695e' : '#938e80',
      )
    counter(b, w * 0.281, z, w * 0.251, id)
    if (shop === 7) print(b, 15, w * 0.28, 0.642, z - 0.014, 1.453, 0.409)
  } else {
    const cx = -w * 0.154
    counter(b, cx, z, w * 0.496, shop === 27 ? 27 : id)
    if (shop === 27) {
      for (let j = -2; j <= 2; j++) {
        b.pole(
          cx + j * 0.42,
          1.17,
          z - 0.41,
          0.292,
          0.789,
          ['#632637', '#4f6373', '#b7805c', '#37465b', '#572d28'][j + 2],
          half,
        )
        b.pole(cx + j * 0.42, 1.17, z, 0.144, 0.058, '#dbbf90', half)
      }
    }
    if (id === 1) {
      const menuX = w * 0.28
      b.box(menuX, 1.889, z - 0.129, 1.971, 1.221, 0.123, wood)
      print(b, 11, menuX, 1.892, z - 0.057, 1.87, 1.134)
      for (const off of [-0.861, 0.861]) b.pole(menuX + off, 2.658, z - 0.128, 0.026, 0.38, iron)
      // Bundles of fresh noodles hanging over the counter.
      b.box(cx, 2.384, z - 0.702, w * 0.361, 0.064, 0.05, iron)
      for (let j = 0; j < 22; j++) {
        const len = 0.49 + Math.sin(j * 1.3) * 0.089
        b.box(cx + w * 0.014 * (j - 10.5), 2.39 - len / 2, z - 0.69, w * 0.011, len, 0.072, '#efddb1')
      }
      for (const off of [-1, 1]) b.pole(cx + off * w * 0.156, 2.627, z - 0.705, 0.029, 0.473, iron)
    }
    if (id === 4) panel(b, 50, w * 0.305, 1.565, z - 0.063, w * 0.243, 2.577)
    if (antique)
      for (const s of [-1, 1]) {
        lantern(b, s * w * 0.345, 2.417, z + 0.039, 0.276, id === 2 ? '#bc3924' : '#eca44b')
        b.box(s * w * 0.357, 1.524, z - 0.449, 0.138, 2.607, 0.982, wood, 0, s * 0.24)
      }
  }
  if (id === 4 || id === 3) sunshade(b, 0, z, w - 0.38, shop === 4 || shop === 22 ? 55 : 56)
  if (antique || id === 7) {
    b.box(0, 3.794, z + 0.151, w, 0.099, 0.747, tile, 0.273)
    panel(b, 52, 0, 3.85, z + 0.164, w, 0.747, 0, 0.273 - half, Math.ceil(w / 1.28))
    b.box(0, 3.668, z + 0.503, w, 0.078, 0.074, tile)
  }
}

export function oldFront(
  b: Batch,
  w: number,
  d: number,
  h: number,
  seed: number,
  road: string,
  slot?: number,
) {
  const id = slot ?? (road === '红旗街' ? 0 : 1 + Math.abs(seed % 7))
  if (id === 8) return department(b, w, d, h)
  const color = [
    '#d6c5a7',
    '#c9c5b4',
    '#e7dfca',
    '#b9c1b5',
    '#d8b699',
    '#cac0a5',
    '#dfdccb',
    '#dbd8c9',
  ][id]
  upper(b, w, d, h, id, rng(seed), color)
  storefront(b, w, d, id, color, trader(id, w, road))
}
