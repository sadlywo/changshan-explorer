import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, light, sign, tile } from '../world/materials'
import { plaster } from './facadeAtlas'
import { rail } from './landmarkShapes'
import { print } from './oldFrontPaint'
import type { departmentLayout } from './departmentFloor'

type Plan = NonNullable<ReturnType<typeof departmentLayout>>
const half = Math.PI / 2
const leaf = new T.IcosahedronGeometry(0.5, 1)
const stone = '#bab29c',
  ivory = '#e5dabc',
  oak = '#854e35',
  dark = '#4a3025',
  iron = '#484c47',
  brass = '#ca9949',
  green = '#547772'

function shell(b: Batch, p: Plan, w: number, d: number, h: number, cut: number) {
  const { side, divider, wall, start, top } = p
  const cap = h * 0.29,
    ceiling = h * 0.588,
    end = d * 0.5,
    corner = -side - cut
  function block(
    left: number,
    right: number,
    back: number,
    front: number,
    low: number,
    high: number,
    c = '#eadcca',
  ) {
    b.box(
      (left + right) * 0.5,
      (low + high) * 0.5,
      (back + front) * 0.5,
      right - left,
      high - low,
      front - back,
      plaster(),
      0,
      0,
      0,
      c,
    )
  }
  // Open up the former solid upper storeys. Split the ceiling around
  // the actual flight and the floor around the clipped shop entrance.
  for (const [l, r, v] of [
    [side, corner, end],
    [corner, -side, end - cut],
  ]) {
    block(l, r, -end, v, ceiling, h)
    block(Math.max(l, divider), r, wall, v, cap, ceiling)
    b.box(
      (Math.max(l, divider) + r) / 2,
      cap - 0.019,
      (wall + v) / 2,
      r - Math.max(l, divider),
      0.052,
      v - wall,
      ivory,
    )
  }
  block(side, divider, start, end, cap, ceiling)
  block(side, side + 0.208, -end, start, cap, ceiling)
  block(side, -side, -end, -end + 0.208, cap, ceiling)
  block(divider - 0.083, divider + 0.011, wall, start, top, ceiling, ivory)
  // The open shutters give a real line of sight to the neighbouring buildings.
  const L = -side - 0.19,
    R = -side
  block(L, R, -end, wall, cap, top + 1.018)
  block(L, R, -end, wall, top + 3.209, ceiling)
  block(L, R, -end, -5.377, top + 1.018, top + 3.209)
  block(L, R, -3.013, wall, top + 1.018, top + 3.209)
  const mid = -4.195
  for (const z of [-5.377, -4.737, -3.653, -3.013]) {
    b.box(R + 0.052, top + 2.117, z, 0.123, 2.274, 0.063, ivory)
  }
  for (const y of [1.015, 2.528, 3.189]) {
    b.box(R + 0.055, top + y, mid, 0.136, 0.092, 2.4, ivory)
  }
  b.box(R - 0.038, top + 1.014, mid, 0.773, 0.106, 2.603, stone)
  b.box(R - 0.144, top + 0.514, mid, 0.174, 0.87, 2.539, green)
  for (const s of [-1, 1]) {
    b.box(R - 0.249, top + 0.514, mid + s * 0.624, 0.049, 0.683, 1.141, '#406059')
    b.box(R - 0.259, top + 0.514, mid + s * 0.624, 0.047, 0.572, 1.053, green)
  }
  for (const k of [-1, 1]) {
    const z = mid + k * 0.903
    b.box(R + 0.113, top + 1.812, z, 0.071, 1.495, 0.725, green, 0, -k * 0.526)
    for (let i = -4; i <= 4; i++)
      b.box(R + 0.116, top + 1.812 + i * 0.131, z, 0.102, 0.062, 0.589, '#415653', 0, -k * 0.526)
  }
  // A pair of small earthenware planters fit the window ledge.
  for (const s of [-1, 1]) {
    const x = R - 0.268,
      z = mid + s * 0.905
    b.pole(x, top + 1.169, z, 0.216, 0.192, '#994e37')
    b.pole(x, top + 1.248, z, 0.243, 0.056, '#ba7251')
    b.pole(x, top + 1.278, z, 0.206, 0.013, dark)
    b.pole(x, top + 1.322, z, 0.046, 0.097, '#486345')
    for (let k = 0; k < 12; k++) {
      const a = k * 2.416
      b.add(
        leaf,
        x + 0.093 * Math.sin(a),
        top + 1.341 + (k % 3) * 0.041,
        z + 0.093 * Math.cos(a),
        0.074,
        0.039,
        0.394,
        k % 2 ? '#497553' : '#65753f',
        -0.399 - (k % 3) * 0.216,
        a,
      )
    }
  }
  // One uninterrupted mezzanine, with an open landing at the left.
  b.box(0, (top + cap) / 2, (wall - end) * 0.5, w, top - cap, wall + end, ivory)
  b.ground(0, top + 0.003, (wall - end) / 2, w, end + wall, tile, 2.49)
  b.box(0, top + 0.488, -end + 0.231, w, 0.981, 0.068, green)
  b.box((divider - side) / 2, top + 0.488, wall - 0.043, -side - divider, 0.981, 0.092, green)
  b.box((divider - side) / 2, top + 1.011, wall - 0.095, -side - divider, 0.065, 0.065, oak)
  b.box((divider - side) / 2, top + 0.102, wall - 0.095, -side - divider, 0.159, 0.065, dark)
  for (let j = 0; j < 5; j++) {
    const x = divider + 1.227 + j * 2.511
    b.box(x, top + 1.972, wall - 0.065, 1.701, 1.437, 0.078, oak)
    b.box(x, top + 1.972, wall - 0.11, 1.581, 1.32, 0.035, ivory)
    print(b, [31, 29, 9, 30, 29][j], x, top + 1.972, wall - 0.133, 1.433, 1.15, Math.PI)
    b.box(x, top + 2.834, wall - 0.036, 0.027, 0.33, 0.033, iron)
    b.box(x, top + 2.978, wall - 0.036, 0.087, 0.085, 0.048, brass)
  }
  b.box(divider + 0.117, top + 2.65, wall - 0.624, 0.095, 0.413, 1.053, green)
  b.panel(
    divider + 0.167,
    top + 2.65,
    wall - 0.624,
    0.929,
    0.341,
    sign('楼梯', '#41625d', '#ffebba', 2.73),
    half,
  )
  b.box(divider + 0.117, top + 2.919, wall - 0.516, 0.052, 0.048, 0.992, iron)
  b.pole(divider + 0.117, top + 2.899, wall - 0.801, 0.041, 0.143, iron)
  for (const x of [-4.742, -1.861, 1.014, 3.881, 6.732]) {
    b.box(x, top + 0.006, -3.027, 0.269, 0.006, 0.041, brass)
    b.box(x, ceiling - 0.077, -4.346, 0.122, 0.184, 3.291, stone)
    b.pole(x, ceiling - 0.335, -4.141, 0.033, 0.604, iron)
    b.box(x, ceiling - 0.645, -4.141, 1.683, 0.105, 0.249, green)
    for (const s of [-1, 1])
      b.pole(x, ceiling - 0.719, -4.141 + s * 0.067, 0.058, 1.573, light, 0, half)
  }
  for (const z of [-1.556, 2.968]) {
    const l = divider + 0.091,
      r = -side - Math.max(0, z - end + cut) - 0.258
    b.box((r + l) / 2, cap - 0.084, z, r - l, 0.16, 0.246, oak)
    for (const x of [-3.355, 2.891]) {
      b.pole(x, cap - 0.221, z, 0.022, 0.334, iron)
      b.pole(x, cap - 0.397, z, 0.425, 0.114, oak)
      b.sphere(x, cap - 0.46, z, 0.345, 0.205, 0.345, light)
    }
  }
  const base = b.parent.clone()
  b.parent
    .multiply(new T.Matrix4().makeTranslation((w - cut) / 2, 0, (d - cut) / 2))
    .multiply(new T.Matrix4().makeRotationY(half / 2))
  b.box(0, cap - 0.017, -cut * Math.SQRT1_2 * 0.5, cut * Math.SQRT2, 0.063, cut * Math.SQRT1_2, ivory)
  b.parent.copy(base)
}
function stairs(b: Batch, p: Plan) {
  const { side, divider, wall, start, top, steps } = p
  const run = (start - wall) / steps,
    rise = (top - 0.14) / steps,
    left = side + 0.226,
    right = divider - 0.014
  const width = right - left,
    center = (right + left) * 0.5
  const at = (i: number) => start - run * i
  const y = (i: number) => 0.14 + rise * i
  for (let j = 0; j < steps; j++) {
    const z = at(j + 0.5)
    b.box(center, (y(j + 1) + 0.14) / 2, z, width, y(j + 1) - 0.14, run + 0.001, stone)
    b.box(center, y(j + 1) - 0.021, z + 0.011, width + 0.016, 0.046, run + 0.016, ivory)
    b.box(center, y(j + 1) + 0.005, z + run * 0.331, width - 0.051, 0.012, 0.025, oak)
    if (j % 2 === 0) {
      b.pole(right, y(j + 1) + 0.392, z, 0.041, 0.865, iron)
      b.pole(right, y(j + 1) + 0.071, z, 0.085, 0.119, brass)
    }
  }
  for (const x of [left + 0.075, right]) {
    rail(b, [x, y(0) + 1.032, at(0)], [x, y(steps) + 1.032, at(steps)], 0.092, oak, 0.071)
    for (const j of [0, steps]) {
      b.pole(x, y(j) + 0.52, at(j), 0.113, 1.034, iron)
      b.sphere(x, y(j) + 1.067, at(j), 0.149, 0.137, 0.149, brass)
    }
  }
  for (const hh of [0.411, 0.691])
    rail(b, [right, y(0) + hh, start], [right, y(steps) + hh, wall], 0.034, brass)
  for (const i of [1, 7, 13, 19, 23]) b.box(left, y(i) + 0.947, at(i), 0.187, 0.048, 0.063, iron)
  b.box(center, 3.82, start - 0.023, 0.049, 0.52, 0.055, iron)
  b.box(center, 3.33, start + 0.003, width + 0.22, 0.642, 0.128, green)
  b.panel(
    center,
    3.351,
    start - 0.066,
    width - 0.021,
    0.512,
    sign('一楼  ↓  出口', '#41625d', '#ffebba', 4),
    Math.PI,
  )
  b.panel(
    center,
    3.351,
    start + 0.071,
    width - 0.021,
    0.512,
    sign('二楼  ↑  布匹  钟表', '#41625d', '#ffebba', 4),
  )
  b.panel(
    center,
    top + 1.714,
    p.back + 0.252,
    1.882,
    0.514,
    sign('二楼营业厅  →', '#873229', '#f5dcaa', 3.58),
  )
  // Small framed samples on the left follow the angle of the steps.
  for (const [j, id] of [
    [4, 29],
    [11, 31],
    [18, 30],
  ]) {
    const yy = y(j) + 1.967,
      z = at(j)
    b.box(left + 0.025, yy, z, 0.078, 1.206, 1.195, dark)
    b.box(left + 0.073, yy, z, 0.037, 1.093, 1.076, ivory)
    print(b, id, left + 0.095, yy, z, 0.956, 0.923, half)
  }
  // Turn the unused triangular face below the steps into a display cabinet.
  const base = b.parent.clone()
  b.parent
    .multiply(new T.Matrix4().makeTranslation(divider, 0, -1.26))
    .multiply(new T.Matrix4().makeRotationY(half))
  b.box(0, 1.14, 0.032, 2.679, 2.021, 0.074, oak)
  print(b, 29, 0, 1.201, 0.079, 2.516, 1.697)
  for (const x of [-0.854, 0, 0.854]) b.box(x, 1.211, 0.098, 0.044, 1.742, 0.045, brass)
  b.parent.copy(base)
  b.box(1.082, 3.018, wall + 0.147, 4.531, 0.862, 0.103, oak)
  print(b, 8, 1.082, 3.015, wall + 0.209, 4.395, 0.736)
  b.panel(-3.016, 3.133, wall + 0.113, 2.456, 0.578, sign('←  二楼营业厅', '#41625d', '#ffebba', 4.12))
}

const palette = ['#983c32', '#ede0b8', '#406b6c', '#bc7449', '#793e39', '#406998', '#768948', '#edb99e']
const gingham = new T.MeshStandardMaterial({
  map: canvas(256, 256, (g) => {
    g.fillStyle = '#fdfbf0'
    g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 16; i++) {
      g.fillStyle = '#583a335a'
      g.fillRect(i * 16, 0, 6, 256)
      g.fillRect(0, i * 16, 256, 6)
      g.fillStyle = '#523a3499'
      g.fillRect(i * 16 + 8, 0, 1, 256)
      g.fillRect(0, i * 16 + 8, 256, 1)
    }
  }),
  roughness: 0.89,
})
const dial = new T.MeshStandardMaterial({
  map: canvas(256, 256, (g) => {
    g.fillStyle = '#cfbf9f'
    g.fillRect(0, 0, 256, 256)
    g.translate(128, 128)
    g.fillStyle = '#302720'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = 'bold 27px serif'
    for (let k = 0; k < 60; k++) {
      g.fillRect(-1.75, -124, 3.5, k % 5 ? 7 : 15)
      g.rotate(Math.PI / 30)
    }
    for (let k = 0; k < 12; k++)
      g.fillText(String(k || 12), Math.sin((k * Math.PI) / 6) * 91, -Math.cos((k * Math.PI) / 6) * 91)
  }),
})
const circle = new T.CircleGeometry(0.5, 40)
function timepiece(b: Batch, x: number, y: number, z: number, size: number, k: number) {
  b.pole(x, y, z, size, 0.122, [dark, brass, green][k % 3], half)
  b.pole(x, y, z + 0.065, size * 0.937, 0.029, brass, half)
  b.add(circle, x, y, z + 0.086, size * 0.893, size * 0.893, 1, dial)
  for (const [a, l] of [
    [0.61 + k * 1.666, size * 0.255],
    [-0.914 + k * 1.086, size * 0.364],
  ]) {
    b.box(
      x - Math.sin(a) * l * 0.5,
      y + Math.cos(a) * l * 0.5,
      z + 0.093,
      0.017,
      l,
      0.014,
      dark,
      0,
      0,
      a,
    )
  }
  b.pole(x, y, z + 0.112, 0.032, 0.016, oak, half)
}
function displays(b: Batch, p: Plan) {
  const { top, back } = p,
    z = back + 0.49
  const base = b.parent.clone()
  b.parent.multiply(new T.Matrix4().makeTranslation(0.213, top, z))
  for (const k of [-1, 1]) {
    const x = k * 2.69
    b.box(x, 1.232, 0, 5.349, 2.384, 0.442, oak)
    b.box(x, 1.598, 0.246, 5.102, 1.536, 0.087, k < 0 ? '#52382e' : '#7c6047')
    for (const y of [0.233, 0.982, 2.404]) b.box(x, y, 0.119, 5.35, 0.082, 0.681, k < 0 ? oak : dark)
    b.box(x, 0.485, 0.307, 5.353, 0.953, 0.539, green)
    b.box(x, 1.016, 0.317, 5.389, 0.072, 0.576, ivory)
    b.box(x, 0.107, 0.577, 5.344, 0.149, 0.095, dark)
    b.box(x, 0.911, 0.581, 5.352, 0.037, 0.065, brass)
    b.ao(x, 0.518, 6.523, 1.283, 0.011)
    for (let i = -3; i <= 3; i++) {
      b.box(x + i * 0.742, 0.533, 0.583, 0.689, 0.627, 0.051, '#486966')
      b.box(x + i * 0.742, 0.738, 0.617, 0.181, 0.034, 0.052, brass)
    }
    b.box(x, 2.663, 0.17, 2.658, 0.572, 0.197, oak)
    b.panel(
      x,
      2.663,
      0.273,
      2.552,
      0.494,
      sign(k < 0 ? '布  匹  柜  台' : '钟  表  柜  台', '#853629', '#ffebba', 4.81),
    )
  }
  for (let k = 0; k < 12; k++) {
    const x = -5.027 + k * 0.245
    const len = 1.145 + 0.111 * Math.sin(k * 0.753),
      r = 0.202 + 0.022 * Math.cos(k * 2.83)
    b.add(
      roll,
      x,
      1.05 + len * 0.5,
      0.407,
      r,
      len,
      r,
      k % 3 ? gingham : ivory,
      0,
      0.773,
      Math.sin(k) * 0.016,
      new T.Color(palette[k % 8]),
    )
    b.pole(x, 1.052 + len, 0.407, 0.083, 0.066, stone)
    b.pole(x, 1.089 + len, 0.407, 0.054, 0.004, dark)
  }
  for (let j = 0; j < 4; j++) {
    b.box(-1.096, 1.065 + 0.332 * j, 0.363, 1.844, 0.036, 0.446, oak)
    for (let s = 0; s < 2; s++)
      for (let t = 0; t <= 2; t++)
        b.box(
          -1.529 + 0.84 * s,
          1.132 + 0.332 * j + 0.076 * t,
          0.369,
          0.758,
          0.072,
          0.374,
          t === 2 ? gingham : ivory,
          0,
          t * 0.021,
          0,
          palette[(j + s + t) % 8],
        )
  }
  b.box(-3.5, 1.146, 0.581, 2.111, 0.078, 0.057, brass)
  for (let j = 0; j < 19; j++)
    b.box(-4.411 + 0.103 * j, 1.15, 0.614, 0.005, j % 5 ? 0.031 : 0.076, 0.008, dark)
  for (let k = 0; k < 5; k++) {
    const x = 0.571 + k * 0.746
    timepiece(b, x, 1.915, 0.376, 0.561, k)
    timepiece(b, x, 1.293, 0.469, 0.304, k + 1)
    for (const s of [-1, 1]) {
      b.pole(x + s * 0.099, 1.435, 0.471, 0.096, 0.059, k % 2 ? green : oak, 0, -s * 0.696)
      b.box(x + s * 0.084, 1.1, 0.494, 0.027, 0.131, 0.092, dark, 0, 0, s * 0.467)
    }
  }
  b.box(4.46, 1.699, 0.398, 0.891, 1.303, 0.193, dark)
  b.box(4.46, 1.477, 0.48, 0.712, 0.783, 0.098, oak)
  b.box(4.46, 1.517, 0.536, 0.029, 0.592, 0.021, brass)
  b.pole(4.46, 1.265, 0.537, 0.223, 0.052, brass, half)
  timepiece(b, 4.46, 1.967, 0.507, 0.618, 3)
  b.parent.copy(base)
}
const roll = new T.CylinderGeometry(0.5, 0.5, 1, 18)
export function departmentRooms(b: Batch, p: Plan, w: number, d: number, h: number, cut: number) {
  shell(b, p, w, d, h, cut)
  stairs(b, p)
  displays(b, p)
}
