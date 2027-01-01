import * as T from 'three'
import { Batch, block } from '../world/batch'
import { light, sign, rng, grass, tile } from '../world/materials'
import { local, type Network } from './network'
import { tree } from './streets'
import type { Pose } from '../save/game'

const rim = new T.TorusGeometry(0.183, 0.049, 7, 28)
const steel = '#9a9e98',
  dark = '#2e3332',
  silver = '#d2d1c9'
function scooter(b: Batch, coat: string, basket: boolean) {
  b.ao(0, 0, 2.17, 0.87, 0.134)
  for (const s of [-1, 1]) {
    const x = s * 0.574
    b.add(rim, x, 0.36, 0, 1, 1, 1, dark)
    b.pole(x, 0.36, 0, 0.261, 0.128, '#696e69', Math.PI * 0.5)
    b.pole(x, 0.36, 0, 0.168, 0.133, silver, Math.PI * 0.5)
    b.pole(x, 0.36, 0, 0.079, 0.142, dark, Math.PI * 0.5)
    b.pole(0.57, 1.07, s * 0.183, 0.037, 0.259, dark, Math.PI * 0.5)
    b.pole(0.58, 1.179, s * 0.238, 0.018, 0.204, steel, 0.45 * s)
    b.sphere(0.587, 1.281, s * 0.288, 0.066, 0.106, 0.159, dark)
    b.sphere(0.57, 1.281, s * 0.289, 0.056, 0.095, 0.141, silver)
    b.pole(-0.029, 0.242, 0.109 * s, 0.024, 0.234, dark, 0, -0.19)
  }
  b.box(-0.048, 0.362, 0, 0.92, 0.093, 0.334, coat)
  b.box(-0.012, 0.425, 0, 0.62, 0.046, 0.345, dark)
  b.sphere(-0.375, 0.583, 0, 0.895, 0.439, 0.427, coat)
  b.sphere(-0.347, 0.777, 0, 0.821, 0.176, 0.405, '#392e2a')
  b.sphere(-0.739, 0.652, 0, 0.117, 0.096, 0.214, '#bd422e')
  b.pole(0.529, 0.568, 0, 0.094, 0.45, steel, 0, 0.194)
  b.sphere(0.466, 0.739, 0, 0.257, 0.61, 0.394, coat)
  b.sphere(0.562, 1.025, 0, 0.266, 0.198, 0.308, coat)
  b.sphere(0.668, 1.041, 0, 0.099, 0.126, 0.225, '#e8e4cb')
  if (basket) {
    for (let j = 0; j < 5; j++) {
      for (const s of [-1, 1]) {
        b.box(0.749, 0.71 + 0.048 * j, s * 0.173, 0.366, 0.016, 0.015, dark)
        b.box(0.749 + s * 0.183, 0.71 + 0.048 * j, 0, 0.014, 0.016, 0.361, dark)
        b.box(0.59 + 0.077 * j, 0.811, s * 0.17, 0.013, 0.234, 0.015, dark)
        b.box(0.749 + s * 0.181, 0.811, -0.15 + 0.077 * j, 0.015, 0.23, 0.013, dark)
      }
    }
  } else {
    b.box(-0.779, 0.904, 0, 0.374, 0.324, 0.387, coat)
    b.box(-0.781, 0.961, 0, 0.39, 0.052, 0.406, dark)
  }
}

function pavement(b: Batch, origin: Pose) {
  const set = (u: number, v: number, a = 0) => {
    const p = local(origin.x, origin.z, origin.a, u, v)
    b.place(p.x, 0, p.z, p.a + a)
    return p
  }
  // Coordinates relative to the front door of the studio, clear of the crosswalks.
  for (const [u, width] of [
    [15.45, 61.5],
    [-52.8, 30.2],
  ])
    for (const side of [-1, 1]) {
      set(u, 7.65 + side * 5.729)
      b.ground(0, 0.124, side * 0.28, width, 2.9, tile, 5.1)
      b.box(0, 0.125, -side * 1.13, width, 0.018, 0.142, '#b8b3a5')
      for (let x = 2 - width / 2; x < width / 2; x += 6.3) {
        b.box(x, 0.131, -side * 0.85, 0.741, 0.027, 0.31, dark)
        for (let j = 0; j < 10; j++)
          b.box(x + (j - 4.5) * 0.069, 0.154, -side * 0.85, 0.028, 0.021, 0.313, '#797c72')
      }
    }
  for (const [i, [u, v, a]] of [
    [-10.6, 2.565, 0.093],
    [-8.78, 2.45, -0.123],
    [9.82, 2.53, 3.19],
    [5.2, 12.79, 0.08],
    [-40, 2.46, 3.17],
    [-39, 12.79, 0.172],
  ].entries()) {
    const p = set(u, v, a)
    scooter(b, ['#81a5a2', '#994437', '#e4d8bb', '#6d7879'][i % 4], i % 2 === 0)
    block(p.x, p.z, 1.714, 0.55, 1.265, p.a + a)
  }
  for (const [u, v, label, eng] of [
    [-14.55, 2.51, '红旗街', 'HONGQI JIE'],
    [-30.7, 12.78, '大街', 'DA JIE'],
  ] as const) {
    const p = set(u, v)
    b.pole(0, 1.673, 0, 0.103, 3.179, steel)
    b.pole(0, 0.36, 0, 0.178, 0.522, '#5e6966')
    b.box(0, 2.963, 0, 2.528, 0.847, 0.088, '#e9e7dc')
    const mat = sign(label, '#195879', '#fcf8ed', 3.1, '700', eng)
    for (const s of [-1, 1]) b.panel(0, 2.963, s * 0.0495, 2.468, 0.787, mat, s === 1 ? 0 : Math.PI)
    block(p.x, p.z, 0.141, 0.141, 3.4, p.a)
  }
  // Ceramic insulators, timber telegraph arms and gravity sag in each overhead span.
  const stations = [-45, -12.34, 15.26, 42.1]
  for (const [i, u] of stations.entries()) {
    const p = set(u, 2.63)
    b.pole(0, 3.75, 0, 0.203, 7.5, '#88857a')
    b.pole(0, 0.781, 0, 0.214, 1.313, '#ede6d7')
    for (let j = 0; j < 6; j++) b.pole(0, 0.26 + 0.153 * j, 0, 0.223, 0.076, j % 2 ? dark : '#e3ae41')
    b.box(0, 7.269, 0, 0.132, 0.128, 1.354, '#46453f')
    b.box(0, 6.44, 0, 0.19, 0.195, 0.886, dark)
    b.box(0, 4.16, -0.066, 0.476, 0.671, 0.263, '#717778')
    b.box(0, 4.16, 0.074, 0.443, 0.627, 0.046, steel)
    b.pole(0, 5.127, 0.599, 0.051, 1.62, steel, 1.23)
    b.box(0, 5.408, 1.479, 0.318, 0.122, 0.827, steel)
    b.box(0, 5.337, 1.52, 0.274, 0.047, 0.698, light)
    block(p.x, p.z, 0.26, 0.26, 7.55, p.a)
    for (const [lane, v] of [-0.536, -0.301, 0.19, 0.493].entries()) {
      const y = lane === 2 ? 6.535 : 7.483
      b.pole(0, y - 0.096, v, 0.077, 0.235, '#424942')
      for (let k = 0; k < 3; k++) b.pole(0, y - 0.112 + 0.056 * k, v, 0.138, 0.038, '#d2d3bf')
      if (i <= 1) continue
      const span = u - stations[i - 1],
        len = span / 16
      const height = (t: number) => y - 4 * t * (1 - t) * span * (0.018 + lane * 0.0023)
      for (let j = 0; j < 16; j++) {
        const h = height(j / 16),
          next = height((j + 1) / 16),
          gauge = lane === 2 ? 0.048 : 0.021
        b.box(
          -(j + 0.5) * len,
          (h + next) * 0.5,
          v,
          Math.hypot(len, h - next) + 0.016,
          gauge,
          gauge,
          dark,
          0,
          0,
          Math.atan2(h - next, len),
        )
      }
    }
  }
}
function gardens(b: Batch, origin: Pose) {
  const r = rng(4968)
  const set = (u: number, v: number, y = 0) => {
    const p = local(origin.x, origin.z, origin.a, u, v)
    b.place(p.x, y, p.z, p.a)
    return p
  }
  for (const s of [-1, 1]) {
    const p = set(s * 19, 34)
    b.ground(0, 0.135, 0, 27, 17.8, grass, 6)
    b.box(0, 0.349, 0, 26.7, 0.455, 17.28, '#948b7b')
    b.box(0, 0.604, 0, 26.83, 0.121, 17.42, '#d6c8af')
    b.box(0, 0.709, 0, 26.57, 0.134, 17.1, '#577038')
    block(p.x, p.z, 26.77, 17.33, 1.46, p.a)
    for (let j = 0; j < 31; j++) {
      const x = (r() - 0.5) * 20,
        v = (r() - 0.5) * 12
      b.sphere(x, 0.61, v, 6.33, 1 + r() * 3.92, 5, ['#627e41', '#65743c', '#647635'][j % 3])
    }
    for (let j = 0; j < 130; j++) {
      const x = (r() - 0.5) * 25,
        v = (r() - 0.5) * 16
      const blossom = r() < 0.16
      b.sphere(
        x,
        1.078,
        v,
        1.52,
        1.16 + r(),
        1.47,
        blossom ? '#a2635c' : ['#425e29', '#768546', '#406038'][j % 3],
      )
    }
    for (let j = 0; j < 12; j++) {
      const x = s * 19 + ((j % 6) - 2.5) * 4 + r(),
        v = 29 + Math.floor(j / 6) * 6.64 + r() * 2.91
      set(x, v, 0.91)
      tree(b, 1841 + j + 39 * s, true, true)
    }
    for (const [u, v] of [
      [10.5, -27],
      [22.3, -28.1],
      [33, -27.4],
      [32.7, -13],
      [33, 4],
      [31.51, 18],
    ]) {
      const p = set(u * s, v)
      block(p.x, p.z, 1.23, 1.23, 4.7, p.a)
      tree(b, 945 + Math.floor(u * 3 + s), true)
    }
  }
}

export function dressCore(town: T.Group, net: Network) {
  for (const [id, build] of [
    ['oldtown', pavement],
    ['wenfeng', gardens],
  ] as const) {
    const p = net.sites[id]
    const lod = new T.LOD(),
      group = new T.Group(),
      b = new Batch(group)
    build(b, p)
    b.finish()
    lod.position.set(p.x, 0, p.z)
    group.position.copy(lod.position).negate()
    lod.addLevel(group, 0).addLevel(new T.Group(), 312, 0.1)
    town.add(lod)
  }
}
