import * as T from 'three'
import { study, chair } from './libraryRooms'
import { litShelf } from './libraryStacks'
import type { Batch } from '../world/batch'
import { sign, light, tile, canvas, rng } from '../world/materials'
import { rail, type LocalBox } from './landmarkShapes'
import {
  rightEntry as entry,
  rightRail as gallery,
  stairDivider as divider,
  libraryDeck as deck,
  wingLength as length,
  wingDepth as depth,
  wingAxis,
  upperDeck as level,
  stairStart,
  stairRun,
  stairRest,
  stairEnd,
} from './libraryFloor'

const q = Math.SQRT1_2,
  half = Math.PI / 2
const dark = '#394947',
  wood = '#845d3c',
  silver = '#a8a9a5',
  gray = '#807e73',
  white = '#e9e6d9',
  green = '#2d655c',
  cream = '#f3dfb9'
const ceiling = 8.143,
  mid = (length + entry) * 0.5
export const rightBoxes: [...LocalBox, number][] = []
function block(u: number, t: number, w: number, d: number, h = 8.14) {
  rightBoxes.push([(u + t) * q, wingAxis + (u - t) * q, w, d, h, -Math.PI / 4])
}
block(mid, 0.106, length - entry, 0.219, 23)
block(length - 0.121, depth * 0.5, 0.242, depth, 23)
block((length + 6.185) * 0.5, depth - 0.118, length - 6.185, 0.236, 23)
block(entry, (gallery + depth) * 0.5, 0.22, depth - gallery)
block((divider + 4.042) * 0.5, gallery, divider - 4.042, 0.195)
const railStart = stairStart + 0.249
block(divider, (stairEnd + railStart) / 2, 0.142, stairEnd - railStart)
const desks = [10.132, 14.67],
  seats = 5.625
for (const x of desks) {
  block(x, seats, 2.976, 1.092, 5.31)
  for (const s of [-1, 1])
    for (const j of [-1, 1]) block(x + s * 0.779, seats + j * 0.939, 0.536, 0.588, 5.573)
}
block(18.847, 5.57, 1.59, 1.602, 5.21)
for (const j of [-1, 1]) {
  block(18.847 + j * 1.081, 5.57, 0.468, 0.507, 5.214)
  block(18.847, 5.57 + j * 1.081, 0.469, 0.497, 5.214)
}
const bookWall = [8.174, 11.824, 15.474, 18.952]
for (const [i, x] of bookWall.entries()) block(x, 9.156, i === 3 ? 3.055 : 3.498, 0.451, 6.674)
block(6.581, 5.658, 0.644, 3.811, 6.613)

const glazing = new T.MeshStandardMaterial({
  color: '#63868c',
  roughness: 0.31,
  transparent: true,
  opacity: 0.133,
  depthWrite: false,
  side: T.DoubleSide,
})
// Back-to-back lower and upper openings in the facade. The inner sill is
// open to a gallery, so both storeys can look out at the avenue.
function front(b: Batch, wall: T.Material) {
  const span = length - entry
  for (const [lo, hi] of [
    [0.109, 0.771],
    [3.832, 5.297],
    [7.421, ceiling],
  ])
    b.box(mid, (lo + hi) / 2, -0.108, span, hi - lo, 0.224, wall)
  for (const [y, h, bays] of [
    [
      2.301,
      3.061,
      [
        [8.391, 3.656, 4],
        [12.418, 3.382, 4],
        [15.694, 2.102, 2],
        [18.594, 1.952, 2],
        [21.667, 2.765, 3],
      ],
    ],
    [
      6.359,
      2.124,
      [
        [9.94, 6.761, 8],
        [15.664, 1.824, 2],
        [18.651, 1.829, 2],
        [22.248, 0.944, 1],
      ],
    ],
  ] as const) {
    let prev = entry
    for (const [x, width, count] of bays) {
      const a = x - width / 2
      b.box((a + prev) / 2, y, -0.108, a - prev, h + 0.002, 0.224, wall)
      const z = -0.066
      b.panel(x, y, z, width, h, glazing)
      for (let k = 0; k <= count; k++) b.box(a + (k * width) / count, y, z, 0.063, h, 0.119, silver)
      for (const dy of [-0.5, 0.292, 0.5])
        b.box(x, y + dy * h, z, width, 0.069, 0.169, dy === -0.5 ? dark : silver)
      b.box(x, y - h / 2 - 0.033, z, width + 0.11, 0.117, 0.398, gray)
      if (h > 2.8) b.box(x, 2.841, z, width, 0.071, 0.137, silver)
      prev = x + width / 2
    }
    b.box((length + prev) / 2, y, -0.108, length - prev, h + 0.002, 0.224, wall)
  }
  b.box(mid, 4.616, 0.012, span, 0.361, 0.075, '#a9a39b')
  b.box(mid, 4.632, -0.222, span, 0.188, 0.164, white)
  b.pole(20.427, 4.09, 0.158, 0.079, 7.912, silver)
  for (const y of [1.179, 3.959, 6.961]) b.pole(20.427, y, 0.158, 0.113, 0.102, gray)
}
function tower(b: Batch, wall: T.Material) {
  const x = length - 0.117
  // Two small punched openings flank the glazed strip on the return.
  for (const [start, end] of [
    [0, 0.578],
    [2.316, 3.416],
    [5.937, 6.647],
    [8.225, depth],
  ])
    b.box(x, 4.073, -(start + end) * 0.5, 0.234, 8.146, end - start, wall)
  for (const [t, w] of [
    [1.447, 1.738],
    [7.436, 1.578],
  ]) {
    for (const [lo, hi] of [
      [0.119, 1.54],
      [3.091, 5.616],
      [7.148, ceiling],
    ])
      b.box(x, (lo + hi) / 2, -t, 0.237, hi - lo, w, wall)
    for (const y of [2.316, 6.382]) {
      b.panel(x, y, -t, w, 1.557, glazing, half)
      for (const k of [-0.5, -0.164, 0.164, 0.5]) b.box(x, y, -t + w * k, 0.115, 1.579, 0.055, silver)
      for (const dy of [-0.744, 0.382, 0.743]) b.box(x, y + dy, -t, 0.122, 0.064, w, silver)
    }
  }
  const pane = length + 0.921
  b.panel(pane, 4.118, -4.677, 2.522, 8.239, glazing, half)
  b.box(length + 0.381, 0.083, -4.677, 1.256, 0.182, 2.527, dark)
  for (const d of [-1, 1]) {
    b.panel(length + 0.382, 4.116, -4.677 + d * 1.238, 1.102, 8.208, glazing)
    b.box(length - 0.151, 4.098, -4.677 + d * 1.238, 0.092, 8.177, 0.105, dark)
    b.box(length + 0.394, 4.214, -4.677 + d * 1.238, 1.147, 0.075, 0.078, dark)
  }
  b.box(pane, 4.136, -4.677, 0.083, 8.242, 0.063, dark)
  for (const y of [0.444, 2.162, 3.873, 5.583, 7.306]) b.box(pane, y, -4.677, 0.087, 0.072, 2.532, dark)
  b.box(length - 0.164, 4.186, -4.677, 0.097, 0.041, 2.488, silver)
}
function steps(b: Batch) {
  const rise = (level - deck) / 24,
    run = stairRun / 12
  const span = length - divider,
    center = length - span / 2
  b.ground(center, deck, -stairStart / 2, span, stairStart, tile, 3.24)
  for (let j = 0; j < 2; j++) {
    const t0 = stairStart + j * (stairRun + stairRest),
      h0 = deck + j * 12 * rise
    for (let i = 0; i < 12; i++) {
      const t = t0 + i * run,
        h = h0 + rise * (i + 1)
      b.box(center, h * 0.5, -t - run * 0.5, span, h, run + 0.001, i % 2 ? '#a9a393' : '#b6ab9b')
      b.box(center, h - 0.022, -t - run * 0.5, span + 0.022, 0.044, run + 0.024, '#d5cbbc')
      b.box(center, h + 0.003, -t - 0.031, span - 0.193, 0.006, 0.025, dark)
      if (i % 2 === 0)
        for (const x of [divider + 0.146, length - 0.362]) {
          b.pole(x, h + 0.431, -t - run * 0.5, 0.046, 0.946, dark)
          b.pole(x, h + 0.034, -t - run * 0.5, 0.105, 0.054, silver)
        }
    }
    for (const x of [divider + 0.146, length - 0.362]) {
      rail(b, [x, h0 + 1.017, -t0], [x, h0 + 1.017 + 12 * rise, -t0 - stairRun], 0.084, wood)
      rail(b, [x, h0 + 0.636, -t0], [x, h0 + 0.636 + 12 * rise, -t0 - stairRun], 0.046, silver)
      if (!j) {
        const t = t0 + stairRun + stairRest * 0.5,
          y = h0 + 12 * rise
        b.box(x, y + 1.017, -t, 0.084, 0.084, stairRest + 0.017, wood)
        b.pole(x, y + 0.483, -t, 0.05, 0.993, dark)
      }
    }
  }
  const top = (deck + level) / 2
  b.box(center, top / 2, -(stairStart + stairRun + stairRest * 0.5), span, top, stairRest, white)
  b.ground(
    center,
    top + 0.002,
    -(stairStart + stairRun + stairRest * 0.5),
    span,
    stairRest,
    tile,
    3.686,
  )
  for (const x of [divider + 0.146, length - 0.362]) {
    b.pole(x, deck + 0.529, -stairStart, 0.064, 0.983, wood)
    b.pole(x, level + 0.502, -stairEnd, 0.075, 1.011, wood)
  }
  b.box(divider + 0.079, 3.798, -3.274, 0.038, 0.746, 1.573, green)
  b.panel(divider + 0.104, 3.798, -3.274, 1.525, 0.69, sign('2F  阅览室', green, cream, 2.216), half)
  b.panel(center, 6.326, -9.381, 1.664, 0.423, sign('阅览室    ←', green, cream, 3.96))
}
function galleryRail(b: Batch) {
  const lo = entry,
    hi = divider
  for (let i = 0; i <= 16; i++) {
    const x = lo + ((hi - lo) * i) / 16
    b.box(x, level + 0.509, -gallery, 0.055, 1.082, 0.083, dark)
    if (i === 16) break
    for (const j of [1, 2, 3, 4, 5])
      b.box(x + 0.156 * j, level + 0.516, -gallery, 0.023, 0.847, 0.031, silver)
  }
  for (const h of [0.126, 0.903, 1.021])
    b.box(
      (hi + lo) / 2,
      level + h,
      -gallery,
      hi - lo + 0.042,
      h > 1 ? 0.083 : 0.057,
      0.117,
      h > 1 ? wood : dark,
    )
  b.box(divider, level / 2, -(stairEnd + gallery) * 0.5, 0.141, level, stairEnd - gallery, white)
  for (let i = 0; i < 12; i++)
    b.box(divider, level + 0.52, -gallery - ((stairEnd - gallery) * i) / 11, 0.067, 1.061, 0.067, dark)
  for (const y of [level + 0.16, level + 0.633, level + 1.022])
    b.box(divider, y, -(stairEnd + gallery) * 0.5, 0.094, 0.068, stairEnd - gallery, wood)
}

function illustration(index: number) {
  const map = canvas(512, 692, (g) => {
    const sea = ['#256a6a', '#784f35', '#525e7a', '#456449'][index]
    g.fillStyle = ['#f8edd0', '#ecdfb8', '#eee4cc', '#fff0c7'][index]
    g.fillRect(0, 0, 512, 692)
    g.lineWidth = 4
    g.strokeStyle = sea
    g.strokeRect(19, 19, 474, 654)
    const circle = (x: number, y: number, w: number, h: number, color: string, a = 0) => {
      g.fillStyle = color
      g.beginPath()
      g.ellipse(x, y, w, h, a, 0, 2 * Math.PI)
      g.fill()
    }
    const sun = ['#cc6a35', '#d99b36', '#9c3932', '#cb862a'][index]
    circle(index % 2 ? 151 : 372, 289, 61, 61, sun)
    for (let j = 0; j < 4; j++) {
      g.fillStyle = [sea + '44', sea + '77', sea + 'bb', sea][j]
      g.beginPath()
      g.moveTo(20, 573)
      for (let x = 20; x < 493; x++)
        g.lineTo(
          x,
          345 + 47 * j + 56 * Math.cos(x * 0.0154 + 1.47 * j + index * 1.81) + 11 * Math.sin(x * 0.048),
        )
      g.lineTo(492, 573)
      g.fill()
    }
    g.fillStyle = '#fff5ca'
    if (index === 0) {
      for (let j = 0; j < 7; j++) {
        g.fillRect(162 + 5 * j, 423 - j * 19, 87 - j * 10, 6)
        g.fillRect(171 + 5 * j, 406 - j * 19, 69 - j * 10, 16)
      }
      g.fillRect(201, 259, 7, 45)
    }
    if (index === 1) {
      for (let j = 0; j < 5; j++) {
        const x = 226 + j * 46,
          y = 412 + Math.sin(j) * 16
        g.fillStyle = '#fff5ca'
        g.fillRect(x, y, 42, 61)
        g.fillStyle = sea
        g.fillRect(x - 5, y - 6, 53, 8)
        g.fillRect(x + 8, y + 5, 6, 13)
      }
    }
    if (index === 2) {
      for (let j = 0; j < 3; j++) {
        const x = 194 + j * 61,
          y = 411 - j * 26
        circle(x, y, 34, 34, '#db8c26')
        circle(x + 21, y - 33, 24, 11, '#447653', -0.61)
      }
    }
    g.fillStyle = sea
    g.font = 'bold 71px KaiTi,serif'
    g.textAlign = 'center'
    g.fillText(['塔山远眺', '古巷寻踪', '胡柚花开', '常山港畔'][index], 256, 131)
    g.font = '33px KaiTi,serif'
    g.fillText('读 常 山   ·   0' + (index + 1), 256, 634)
  })
  return new T.MeshStandardMaterial({
    map,
    emissive: 0xffffff,
    emissiveMap: map,
    emissiveIntensity: 0.132,
  })
}
function corridor(b: Batch) {
  // An open handrail facing the double-height passage allows street views above.
  b.box(12.652, 2.246, -gallery, 17.365, 4.494, 0.186, white)
  b.box(12.683, 0.841, -gallery + 0.101, 17.364, 1.355, 0.072, '#adbfad')
  for (const y of [0.251, 1.547, 4.361]) b.box(12.663, y, -gallery + 0.144, 17.35, 0.09, 0.063, green)
  for (let i = 0; i < 4; i++) {
    const x = 7.019 + 3.645 * i
    b.box(x, 2.392, -1.966, 1.132, 1.505, 0.096, wood)
    b.panel(x, 2.392, -1.911, 1.068, 1.441, illustration(i))
    b.box(x, 3.257, -1.894, 0.853, 0.058, 0.272, dark)
    b.box(x, 3.218, -1.862, 0.787, 0.035, 0.183, light)
  }
  b.box(20.332, 2.948, -0.966, 0.109, 0.596, 1.626, green)
  b.panel(20.269, 2.951, -0.966, 1.577, 0.529, sign('二楼  ↖', green, cream, 2.98), -half)
  for (const t of [0.37, 1.562]) b.pole(20.333, 5.641, -t, 0.026, 4.996, silver)
  b.box(9.844, 3.24, -1.008, 0.077, 0.448, 1.656, green)
  b.panel(9.793, 3.239, -1.008, 1.604, 0.399, sign('阅览室   ↑', green, cream, 4.02), -half)
  b.panel(9.899, 3.239, -1.008, 1.604, 0.399, sign('借还台   ↑', green, cream, 4.02), half)
  for (const t of [0.383, 1.659]) b.pole(9.844, 5.714, -t, 0.027, 4.979, silver)
}
function mosaic(b: Batch, x: number, z: number) {
  const rand = rng(877)
  const palette = ['#23817f', '#638d9d', '#db973a', '#cebda1', '#96503a', '#e8dcb9']
  for (let j = 0; j < 6; j++) {
    const r = [0.076, 0.094, 0.087, 0.064, 0.037, 0.052][j]
    b.pole(x, 0.626 + j * 0.042, z, r * 1.911, 0.043, cream)
    for (let k = 0; k < 11; k++) {
      const a = (2 * Math.PI * k) / 11
      b.box(
        x + r * Math.sin(a),
        0.626 + j * 0.042,
        z + r * Math.cos(a),
        r * 0.512,
        0.036,
        0.009,
        palette[Math.floor(rand() * 6)],
        0,
        a,
      )
    }
  }
}
function children(b: Batch) {
  const x = 18.847,
    z = -5.57
  b.ao(x, z, 3.457, 3.457, 0.004)
  b.pole(x, 0.268, z, 0.212, 0.549, wood)
  b.pole(x, 0.042, z, 0.565, 0.059, green)
  b.pole(x, 0.561, z, 1.583, 0.095, '#c39765')
  for (let i = 0; i < 4; i++) {
    const a = i * half
    const q = x + 1.081 * Math.cos(a),
      r = z + 1.081 * Math.sin(a)
    b.ao(q, r, 0.741, 0.731, 0.005)
    b.pole(q, 0.378, r, 0.436, 0.063, ['#9c4936', '#586f58', '#45757e', '#c29641'][i])
    for (const l of [-1, 1])
      for (const k of [-1, 1]) b.pole(q + k * 0.115, 0.183, r + l * 0.115, 0.048, 0.347, wood)
    b.box(x + 0.513 * Math.cos(a), 0.627, z + 0.513 * Math.sin(a), 0.31, 0.036, 0.221, white, 0, -a)
    b.box(
      x + 0.513 * Math.cos(a),
      0.647,
      z + 0.513 * Math.sin(a),
      0.313,
      0.011,
      0.222,
      i % 2 ? '#588787' : '#af6446',
      0,
      -a,
    )
    b.box(x + 0.513 * Math.cos(a), 0.656, z + 0.513 * Math.sin(a), 0.166, 0.007, 0.085, cream, 0, -a)
  }
  mosaic(b, x, z)
}
function magazines(b: Batch) {
  const base = b.parent.clone()
  b.parent.multiply(new T.Matrix4().makeRotationY(half).setPosition(6.561, 0, -5.677))
  b.box(0, 0.957, -0.183, 3.814, 1.922, 0.207, wood)
  for (let i = 0; i < 3; i++) {
    const y = 0.156 + i * 0.575
    b.box(0, y, 0.019, 3.81, 0.059, 0.527, gray)
    b.box(0, y + 0.071, 0.274, 3.817, 0.105, 0.031, wood)
    for (let k = 0; k < 9; k++) {
      const x = -1.672 + k * 0.418
      b.box(x, y + 0.251, 0.099, 0.324, 0.466, 0.04, white, -0.447)
      b.box(
        x,
        y + 0.322,
        0.092,
        0.306,
        0.244,
        0.058,
        ['#c87052', '#5a7668', '#76634e', '#c99b53'][(k + i) % 4],
        -0.447,
      )
      b.box(x, y + 0.364, 0.084, 0.227, 0.043, 0.059, cream, -0.447)
    }
  }
  b.panel(0, 2.341, -0.276, 2.751, 0.456, sign('报 刊 阅 览', green, cream, 6.01))
  b.parent.copy(base)
}
export function rightWing(b: Batch, wall: T.Material) {
  const base = b.parent.clone()
  b.box(mid, 8.091, -depth * 0.5, length - entry, 0.146, depth, white)
  b.box(entry, 4.078, -(depth + gallery) * 0.5, 0.201, 8.151, depth - gallery, wall)
  b.box((length + 6.136) * 0.5, 4.064, 0.118 - depth, length - 6.136, 8.142, 0.243, wall)
  b.box(entry * 0.5, 6.226, -depth * 0.5, entry, 3.858, depth, wall)
  b.ground((length + 3.991) * 0.5, deck - 0.002, -gallery * 0.5, length - 3.991, gallery, tile, 3.861)
  b.box(
    (divider + entry) * 0.5,
    2.245,
    -(depth + gallery) * 0.5,
    divider - entry,
    4.484,
    depth - gallery,
    wall,
  )
  b.box(
    (length + divider) * 0.5,
    2.238,
    -(depth + stairEnd) * 0.5,
    length - divider,
    4.476,
    depth - stairEnd,
    wall,
  )
  b.ground(
    (divider + entry) * 0.5,
    level,
    -(depth + gallery) * 0.5,
    divider - entry,
    depth - gallery,
    tile,
    4.08,
  )
  b.ground(
    (length + divider) * 0.5,
    level,
    -(depth + stairEnd) * 0.5,
    length - divider,
    depth - stairEnd,
    tile,
    4.08,
  )
  front(b, wall)
  tower(b, wall)
  corridor(b)
  steps(b)
  galleryRail(b)
  // Ceiling fixtures are staggered along the two bays.
  for (const t of [3.686, 7.086])
    for (let i = 0; i < 5; i++) {
      const x = 7.941 + 3.363 * i
      b.box(x, 7.937, -t, 1.978, 0.14, 0.407, dark)
      for (const s of [-1, 1]) b.box(x, 7.844, -t + s * 0.094, 1.89, 0.049, 0.119, light)
    }
  b.box(18.827, 7.233, -9.351, 2.413, 0.55, 0.086, green)
  b.panel(18.827, 7.233, -9.299, 2.322, 0.507, sign('少 儿 阅 览', green, cream, 4.64))
  b.box(11.175, 7.215, -9.351, 3.021, 0.521, 0.085, green)
  b.panel(11.175, 7.221, -9.299, 2.973, 0.475, sign('二 楼  阅 览 室', green, cream, 6.253))
  const upstairs = base.clone().multiply(new T.Matrix4().makeTranslation(0, level, 0))
  b.parent.copy(upstairs)
  magazines(b)
  children(b)
  for (const x of desks) {
    b.parent.copy(upstairs).multiply(new T.Matrix4().makeTranslation(x, 0, -seats))
    b.ao(0, 0, 3.954, 2.077, 0.003)
    study(b, 2.976, 1.092)
    for (const k of [-1, 1])
      for (const j of [-1, 1]) {
        b.parent
          .copy(upstairs)
          .multiply(
            new T.Matrix4()
              .makeRotationY(j === 1 ? 0 : Math.PI)
              .setPosition(x + k * 0.779, 0, -seats - j * 0.939),
          )
        b.ao(0, 0, 0.822, 0.785, 0.004)
        chair(b, 0.536, 0.588)
      }
  }
  for (let i = 0; i < 4; i++) {
    b.parent.copy(upstairs).multiply(new T.Matrix4().makeTranslation(bookWall[i], 0, -9.156))
    litShelf(b, i === 3 ? 3.055 : 3.498, 0.451, 2.114, i, ['文史', '科技', '文学', '童书'][i])
  }
  b.parent.copy(base)
}
