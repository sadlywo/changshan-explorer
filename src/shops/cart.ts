import * as T from 'three'
import { Draft, placard, v } from './mesh'

const bamboo = '#d8a561',
  rim = '#9d632f'

function steamer(d: Draft, x: number, y: number, z: number, r: number, count: number, cap: boolean) {
  for (let i = 0; i < count; i++) {
    const yy = y + 0.052 + i * 0.101
    d.tube(i % 2 ? '#c8914e' : bamboo, x, yy, z, r, 0.099)
    for (const s of [-1, 1]) {
      d.ring(rim, x, yy + 0.044 * s, z, r, 0.006)
      d.box('#855527', x + r * s, yy, z, 0.048, 0.028, 0.08)
    }
    d.box('#ecbe7a', x, yy, z + r, 0.034, 0.098, 0.008)
    for (let n = -2; n <= 2; n++) d.box(rim, x, yy + 0.015 * n, z + r + 0.004, 0.026, 0.004, 0.005)
  }
  if (cap) {
    const yy = y + 0.101 * count
    d.tube('#e4b873', x, yy + 0.028, z, r + 0.005, 0.054, r - 0.004)
    d.ring(rim, x, yy + 0.015, z, r + 0.005, 0.006)
    d.ring(rim, x, yy + 0.053, z, r - 0.002, 0.006)
    for (let n = -9; n <= 9; n++) {
      const w = 2 * Math.sqrt(r * r - (n * r * 0.1) ** 2)
      d.box(n % 2 ? '#be8a42' : '#d8a05c', x, yy + 0.056, z + r * 0.1 * n, w, 0.004, 0.009)
    }
    for (const i of [-1, 1])
      d.rod(rim, v(x + i * 0.04, yy + 0.054, z), v(x + i * 0.04, yy + 0.095, z), 0.008)
    d.rod(rim, v(x - 0.04, yy + 0.095, z), v(x + 0.04, yy + 0.095, z), 0.009)
  }
}

export function bunLid(root: T.Group) {
  const lid = new Draft()
  steamer(lid, 0, 0, 0, 0.286, 0, true)
  return lid.mount(root, 'steamerLid')
}

function food(d: Draft, s: Draft, bun: boolean) {
  if (bun) {
    steamer(d, -1.069, 0.9, -0.134, 0.231, 5, true)
    steamer(d, -0.791, 0.9, 0.241, 0.202, 2, true)
    steamer(d, -1.195, 0.9, 0.27, 0.156, 3, true)
    steamer(d, 0.866, 0.9, -0.143, 0.211, 2, true)
    steamer(d, -0.308, 0.9, -0.065, 0.281, 2, false)
    d.tube('#d8c9a5', -0.308, 1.103, -0.065, 0.265, 0.005)
    d.ring('#f4edd0', -0.308, 1.107, -0.065, 0.263, 0.008)
    // Folded towels and flour pail.
    d.box('#dbc7a6', -0.174, 0.917, 0.34, 0.296, 0.032, 0.129)
    d.box('#f6e4c3', -0.19, 0.941, 0.344, 0.271, 0.024, 0.117)
    for (const x of [-0.282, -0.269]) d.box('#7c9d9b', x, 0.954, 0.344, 0.008, 0.002, 0.116)
    d.tube('#f5f0dd', 0.625, 0.973, 0.284, 0.098, 0.143, 0.112)
    d.ring('#354e68', 0.625, 1.045, 0.284, 0.113, 0.006)
    d.oval('#ece0cb', 0.625, 1.04, 0.284, 0.102, 0.028, 0.102)
  } else {
    // Cast iron wok, brass-coloured oil and raised draining rack.
    s.tube('#343638', -0.344, 0.964, -0.078, 0.187, 0.133, 0.302)
    s.tube('#9b5418', -0.344, 1.03, -0.078, 0.283, 0.004)
    s.ring('#46413a', -0.344, 1.029, -0.078, 0.301, 0.013)
    for (const n of [-1, 1]) {
      s.box('#433a32', -0.344 + n * 0.334, 1.011, -0.078, 0.099, 0.026, 0.064)
      s.tube('#4a403b', -0.344 + n * 0.366, 1.019, -0.078, 0.023, 0.036)
    }
    for (let i = 0; i < 7; i++) {
      const x = -0.344 + 0.184 * Math.cos((i * 6.28) / 7),
        z = -0.078 + 0.172 * Math.sin((i * 6.28) / 7)
      d.box(i % 2 ? '#dda045' : '#9d4c21', x, 1.043, z, 0.075, 0.032, 0.068, 0, i * 0.61)
      for (let j = 0; j < 6; j++)
        s.oval('#f8ce71', x + 0.052 * Math.cos(j), 1.036, z + 0.053 * Math.sin(j), 0.008, 0.005, 0.008)
    }
    s.box('#6e6457', -0.425, 0.926, 0.335, 0.672, 0.048, 0.205)
    for (let i = 0; i < 22; i++)
      s.rod('#cfcac2', v(-0.74 + i * 0.03, 0.972, 0.238), v(-0.74 + i * 0.03, 0.972, 0.43), 0.004)
    for (const z of [0.239, 0.43]) s.rod('#eee6dc', v(-0.759, 0.971, z), v(-0.091, 0.971, z), 0.006)
    for (let i = 0; i < 7; i++)
      d.box(
        i % 2 ? '#c7843d' : '#a45327',
        -0.685 + i * 0.084,
        0.994,
        0.332,
        0.067,
        0.04,
        0.078,
        0,
        i * 0.827,
      )
    // Fried flatbread in an enamel bowl and stacked wrappers.
    d.tube('#f5ebcc', -1.028, 0.956, -0.084, 0.153, 0.106, 0.242)
    d.ring('#2c6960', -1.028, 1.009, -0.084, 0.241, 0.006)
    for (let i = 0; i < 12; i++) {
      const x = -1.033 + ((i % 2) - 0.5) * 0.18,
        z = -0.078 + (i % 4 < 2 ? -0.088 : 0.088)
      d.tube('#c3803d', x, 1.015 + Math.floor(i / 4) * 0.033, z, 0.091, 0.032, 0.094, 0.838)
      d.oval('#e3ac5c', x, 1.031 + Math.floor(i / 4) * 0.033, z, 0.09, 0.012, 0.078)
    }
    for (let i = 0; i < 3; i++) {
      const x = 0.486 + i * 0.196
      d.tube('#794333', x, 0.978, -0.21, 0.075, 0.155, 0.083)
      d.ring('#53342a', x, 1.054, -0.21, 0.082, 0.009)
      d.tube(['#b42710', '#7c9941', '#aa5f24'][i], x, 1.055, -0.21, 0.074, 0.008)
      for (let j = 0; j < 14; j++) {
        const r = 0.018 + 0.0032 * j
        d.oval(
          i === 0 ? '#f47f23' : i === 1 ? '#bbce5a' : '#f8c76d',
          x + r * Math.sin(j * 3.55),
          1.06,
          -0.21 + r * Math.cos(j * 3.55),
          0.007,
          0.003,
          0.005,
        )
      }
      if (i > 0) s.rod('#bdb9aa', v(x, 1.058, -0.21), v(x + 0.035, 1.18, -0.26), 0.006)
    }
    d.tube('#d1cbc0', -0.993, 0.995, 0.281, 0.073, 0.188, 0.095)
    d.tube('#4f4231', -0.993, 1.086, 0.281, 0.088, 0.01)
    for (let i = 0; i < 33; i++) {
      const x = -0.993 + Math.cos(i) * 0.012 * (i % 5),
        z = 0.281 + Math.sin(i) * 0.012 * (i % 5)
      d.rod(bamboo, v(x, 1.09, z), v(x + (x + 0.99) * 0.36, 1.211 + 0.017 * Math.sin(i), z), 0.005)
    }
  }
  // Napkins, folded paper bags and a freestanding price card.
  d.box('#806042', 0.121, 0.929, 0.335, 0.236, 0.055, 0.145)
  for (let i = 0; i < 7; i++)
    d.box(
      i % 2 ? '#f1d697' : '#d8b37a',
      0.121,
      0.959 + i * 0.005,
      0.335,
      0.226,
      0.005,
      0.139,
      0,
      Math.sin(i) * 0.04,
    )
  d.box('#684937', 1.125, 1.21, 0.385, 0.512, 0.511, 0.032, -0.14)
  d.box('#4a392a', 1.125, 0.933, 0.318, 0.485, 0.062, 0.182)
  d.rod('#614735', v(1.125, 0.903, 0.138), v(1.125, 1.338, 0.359), 0.025)
}

export function cart(root: T.Group, bun: boolean) {
  const d = new Draft(),
    s = new Draft(),
    glow = new Draft()
  const trim = bun ? '#32574f' : '#8c3022',
    fabric = bun ? '#42786e' : '#b3472c',
    wood = '#74452e'
  for (const x of [-1.22, 1.22])
    for (const z of [-0.283, 0.283]) {
      d.ring('#272624', x, 0.117, z, 0.085, 0.032, 0)
      s.ring('#aaa99f', x, 0.117, z, 0.059, 0.013, 0)
      s.box('#878883', x, 0.188, z, 0.064, 0.154, 0.029)
    }
  d.box(wood, 0, 0.542, 0, 2.78, 0.622, 0.826)
  for (let i = 0; i < 38; i++)
    d.box(
      ['#af7649', '#94603e', '#9b6a46'][i % 3],
      -1.332 + i * 0.072,
      0.545,
      0.429,
      0.069,
      0.581,
      0.041,
    )
  for (const y of [0.263, 0.809]) d.box(trim, 0, y, 0.459, 2.811, 0.067, 0.043)
  for (let i = -2; i <= 2; i++) {
    d.box(trim, i * 0.683, 0.544, 0.465, 0.051, 0.489, 0.031)
    for (const y of [0.33, 0.76]) s.oval('#c5a771', i * 0.683, y, 0.481, 0.008)
  }
  s.box('#bebfbb', 0, 0.873, 0, 2.869, 0.054, 0.914)
  s.box('#7c827f', 0, 0.851, 0.455, 2.855, 0.019, 0.008)
  for (const i of [-1, 1]) {
    const x = i * 1.415
    s.rod('#887c66', v(x, 0.221, -0.308), v(x, 2.546, -0.308), 0.024)
    s.rod('#887c66', v(x, 2.35, 0.544), v(x, 2.672, -1.24), 0.021)
    s.rod('#6b6f68', v(x, 2.028, -0.307), v(x, 2.368, 0.36), 0.013)
    const bx = i * 0.949
    d.rod('#403529', v(bx, 2.46, 0.05), v(bx, 2.168, 0.05), 0.005)
    d.tube('#402f26', bx, 2.159, 0.05, 0.027, 0.069)
    d.tube(trim, bx, 2.107, 0.05, 0.149, 0.094, 0.045)
    s.ring('#a88a5b', bx, 2.06, 0.05, 0.149, 0.005)
    glow.oval('#fff5c1', bx, 2.042, 0.05, 0.056, 0.064, 0.056)
    glow.tube('#ffdb85', bx, 2.06, 0.05, 0.139, 0.008)
  }
  for (let i = 0; i < 15; i++) {
    const x = -1.4 + 0.2 * i,
      color = i % 5 === 1 || i % 5 === 3 ? '#f1dbb4' : fabric
    d.box(color, x, 2.55, -0.342, 0.2001, 0.025, 1.845, 0.179)
    d.box(color, x, 2.309, 0.56, 0.2, 0.176, 0.02)
    d.oval(color, x, 2.226, 0.56, 0.1, 0.077, 0.011)
    d.box(trim, x, 2.375, 0.571, 0.2, 0.021, 0.005)
  }
  food(d, s, bun)
  d.mount(root, 'cartAndCanopy')
  s.mount(root, 'hardware', 'steel')
  placard(root, bun)
  return glow.mount(root, 'bulbs', 'lit')
}
