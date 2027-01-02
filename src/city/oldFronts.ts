import { trader, shopType } from './oldRecord.ts'
import { studio, shopRoom } from './oldInteriors'
import { departmentLayout } from './departmentFloor'
import { departmentRooms } from './departmentRooms'
import * as T from 'three'
import type { Batch } from '../world/batch'
import { rng, light, tile as streetTile } from '../world/materials'
import { panel, plaster, runoff } from './facadeAtlas'
import { lantern, rail, skin, surface } from './landmarkShapes'
import { print, fascia, raisedLetters } from './oldFrontPaint'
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
  // Apron reconnects the diagonal threshold to both pavements.
  b.ground(0.35, 0.123, 0.426, w + 0.96, d + 1.14, streetTile)
  const plasterTint = '#eadcca'
  const top = h * 0.29
  const layout = departmentLayout(w, d, h)
  if (layout) departmentRooms(b, layout, w, d, h, cut)
  else {
    wall(b, -cut / 2, (h + top) / 2, 0, w - cut, h - top, d, plasterTint)
    wall(b, (w - cut) / 2, (h + top) / 2, -cut / 2, cut, h - top, d - cut, plasterTint)
  }
  corner((w - cut) / 2, (d - cut) / 2, half / 2)
  // The two side walls already occupy the rear half of this rotated square.
  b.box(0, (h + top) / 2 - 0.008, -span / 4, span, h - top, span / 2, plasterTint)
  const eave = h * 0.933,
    counter = h * 0.29,
    lettering = h * 0.62
  b.box(0, (h + lettering) / 2, 0.03, span - 0.15, h - lettering, 0.16, '#b4a697')
  // The photograph has a dark, recessed band between the projecting piers
  // and a thin shadow under the lip of the roof, not a second set of windows.
  b.box(0, h * 0.951, 0.114, span - 0.863, h * 0.087, 0.125, '#766d61')
  b.box(0, h * 0.981, 0.238, span + 0.143, 0.215, 0.571, '#958674')
  // L09 photo 4. The upper openings share a single transom line; a
  // small outdoor compressor sits below the leftmost bay, clear of the letters.
  aircon(b, -span * 0.324, h * 0.683, 0.32)
  rail(b, [-span * 0.269, h * 0.683, 0.56], [-span * 0.203, h * 0.683, 0.56], 0.044, '#978770')
  rail(b, [-span * 0.203, h * 0.683, 0.56], [-span * 0.21, h * 0.711, 0.163], 0.044, '#978770')
  for (const s of [-1, 0, 1]) {
    windowBay(b, s * span * 0.294, h * 0.795, 0.117, span * 0.266, h * 0.151, 44)
    b.box(s * span * 0.294, h * 0.793, 0.193, span * 0.267, 0.077, 0.07, cream)
    for (const edge of [-1, 1])
      b.box((s * 0.294 + edge * 0.047) * span, h * 0.753, 0.196, 0.049, h * 0.066, 0.052, cream)
    b.box(s * span * 0.294, h * 0.902, 0.188, span * 0.286, 0.204, 0.214, cream)
    runoff(b, s * span * 0.294, h * 0.713, 0.127, span * 0.264, 0.644)
  }
  for (const j of [-1.5, -0.5, 0.5, 1.5]) {
    b.box(j * span * 0.294, h * 0.83, 0.294, 0.426, h * 0.347, 0.577, cream)
    b.box(j * span * 0.294, h * 0.662, 0.31, 0.452, 0.193, 0.573, '#d2c4af')
  }
  b.box(0, h, 0.107, span + 0.53, 0.173, 1.242, '#867c6b')
  b.box(0, h - 0.132, 0.011, span + 0.36, 0.116, 0.99, cream)
  b.box(0, lettering, 0.164, span + 0.08, h * 0.078, 0.36, '#ddcdb9')
  raisedLetters(b, span, lettering, h * 0.081)
  const billboardH = lettering - h * 0.043 - counter
  b.box(0, counter + billboardH / 2, 0.119, span + 0.12, billboardH, 0.28, iron)
  print(b, 9, 0, counter + billboardH / 2, 0.266, span - 0.029, billboardH - 0.11)
  for (const s of [-1, 1]) {
    b.box(s * span * 0.499, counter + billboardH * 0.5, 0.248, 0.076, billboardH, 0.112, '#746c5d')
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * span * 0.202
    rail(b, [x, counter + 0.089, 0.226], [x, counter + 0.231, 0.786], 0.048, iron)
    rail(b, [x, counter + 0.401, 0.224], [x, counter + 0.223, 0.717], 0.034, iron)
    b.box(x, counter + 0.28, 0.782, 0.318, 0.149, 0.168, iron, 0.65)
    b.box(x, counter + 0.337, 0.714, 0.246, 0.103, 0.028, light, 0.65)
  }
  function arcade(width: number, front = false) {
    if (front) b.box(0, counter * 0.845, 0.026, width, counter * 0.31, 0.11, '#443731')
    else b.box(0, counter / 2, 0.026, width, counter, 0.11, '#443731')
    const n = front ? 3 : Math.max(3, Math.round(width / 1.8))
    for (let i = 0; i < n; i++) {
      const x = width * ((i + 0.5) / n - 0.5)
      const door = Math.abs(i - (n - 1) / 2) <= 0.5
      const face = width / n - 0.13
      panel(b, 44, x, counter * 0.79, 0.092, face, counter * 0.155)
      if (!front && door) {
        panel(b, 45, x, counter * 0.364, 0.094, face, counter * 0.632)
        for (const j of [-1, 1]) b.pole(x + j * 0.083, counter * 0.323, 0.143, 0.038, 0.61, '#c9b191')
      } else if (!door) {
        b.box(x, counter * 0.146, 0.092, face, counter * 0.239, 0.09, '#876d57')
        b.box(x, counter * 0.271, 0.116, face, 0.099, 0.215, '#b29978')
        if (front) {
          print(b, i ? 31 : 29, x, counter * 0.483, 0.094, face, counter * 0.401)
          b.box(x, counter * 0.689, 0.107, face + 0.019, 0.057, 0.093, iron)
          for (const k of [-1, 1])
            b.box(
              x + k * face * 0.409,
              counter * 0.467,
              0.109,
              0.035,
              counter * 0.335,
              0.043,
              '#bc9357',
            )
        } else panel(b, i % 2 ? 61 : 62, x, counter * 0.483, 0.094, face, counter * 0.401)
        b.box(x, counter * 0.483, 0.161, 0.036, counter * 0.401, 0.053, '#c6a892')
      }
      b.box(x - width / n / 2, counter * 0.487, 0.143, 0.132, counter * 0.97, 0.24, '#927963')
      b.box(x, counter * 0.695, 0.163, width / n - 0.031, 0.086, 0.132, '#d8bca2')
    }
    b.box(0, counter - 0.01, 0.179, width + 0.17, 0.2, 0.645, '#c5b29a')
    const canopy = front ? width * 0.692 : width,
      off = front ? -width * 0.073 : 0
    b.box(off, counter - 0.36, 0.343, canopy, 0.081, 0.879, front ? '#b34336' : '#9a7555', 0.41)
    b.box(off, counter - 0.57, 0.73, canopy, 0.161, 0.05, front ? '#983226' : '#89664f')
    if (front)
      for (let i = 0; i < 9; i++) {
        const x = off + (canopy * (i - 4)) / 9
        b.box(x, counter - 0.649, 0.728, canopy / 9 - 0.013, 0.077 + (i % 2) * 0.037, 0.048, '#a03829')
        if (i % 4 === 0) rail(b, [x, counter - 0.873, 0], [x, counter - 0.553, 0.714], 0.032, iron)
      }
    b.box(0, 0.068, 0.157, width, 0.136, 0.695, '#9a9082')
  }
  arcade(span, true)
  for (const s of [0, 1]) {
    const width = s ? d - cut : w - cut
    corner(s ? w / 2 : -cut / 2, s ? -cut / 2 : d / 2, s * half)
    arcade(width)
    for (const floor of [0.46, 0.785])
      for (const j of s ? (layout && floor > 0.7 ? [-1.422, -0.508] : [-1]) : [-1, 1]) {
        const xx = (j * width) / 4
        const bay = width * (s ? (layout && floor > 0.7 ? 0.161 : 0.294) : 0.264)
        windowBay(b, xx, h * floor, 0, bay, h * 0.135, 45)
        b.box(xx, h * floor + 0.423, 0.078, bay, 0.059, 0.052, cream)
        runoff(b, xx, h * (floor - 0.07), 0.015, width * 0.276, 0.53)
      }
    b.box(0, eave, 0.085, width + 0.1, 0.156, 0.37, '#908575')
    b.box(0, eave - 0.12, 0.056, width, 0.135, 0.28, cream)
    b.box(0, h - 0.059, 0.009, width + 0.15, 0.118, 0.25, '#aba28e')
    if (s) {
      const x = width * 0.26
      if (layout) {
        // Keep the actual second-storey window clear. The projecting
        // third-storey fascia ends at its own pair of side windows.
        wall(b, x, h * 0.795, 0.177, width * 0.49, h * 0.432, 0.578, plasterTint)
        for (const k of [-1, 1]) {
          const xx = x + k * width * 0.115
          windowBay(b, xx, h * 0.782, 0.462, width * 0.148, h * 0.127, 45)
          b.box(xx, h * 0.823, 0.539, width * 0.152, 0.067, 0.078, cream)
        }
        for (const y of [h * 0.576, h * 0.598]) b.box(x, y, 0.237, width * 0.537, 0.157, 0.813, cream)
        b.box(x, h * 1.016, 0.141, width * 0.519, 0.128, 0.989, cream)
        b.box(x, h * 1.025, 0.144, width * 0.532, 0.097, 1.045, '#928879')
      } else {
        wall(b, x, h * 0.684, 0.079, width * 0.455, h * 0.667, 0.32, plasterTint)
        for (const floor of [0.46, 0.785])
          windowBay(b, x, h * floor, 0.243, width * 0.306, h * 0.141, 45)
        b.box(x, h * 1.016, 0.012, width * 0.486, 0.138, 0.774, cream)
      }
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
// Storefront number is stable within this street, unlike random detail seeds.
// Each elevation uses its own number of bays, proportion of glazing, balcony
// pattern (one character per bay) and roof. See docs/老城逐栋核对.md.
type Elevation = [
  finish: string,
  bays: number,
  glazing: number,
  railings: string,
  form: 'flat' | 'timber' | 'tile' | 'shed' | 'gate',
]
const elevations: Record<number, Elevation> = {
  0: ['#d6c5a7', 3, 0.679, '---', 'flat'],
  1: ['#c8c8b7', 3, 0.617, '-+-', 'flat'],
  2: ['#e9deb7', 3, 0.83, '+++', 'timber'],
  3: ['#b8c7bb', 3, 0.631, '+--', 'flat'],
  4: ['#d0b49e', 4, 0.601, '-+++', 'flat'],
  5: ['#bdac92', 2, 0.73, '--', 'shed'],
  6: ['#dfdccc', 4, 0.739, '+--+', 'timber'],
  7: ['#dbd8c9', 3, 0.39, '---', 'gate'],
  20: ['#cfbea0', 2, 0.638, '--', 'tile'],
  21: ['#cecbc4', 5, 0.68, '-----', 'flat'],
  22: ['#a9b5bd', 4, 0.704, '-++-', 'flat'],
  23: ['#d3cec3', 3, 0.568, '+-+', 'flat'],
  24: ['#f0e5cc', 4, 0.84, '++++', 'timber'],
  25: ['#cab896', 3, 0.782, '-+-', 'timber'],
  26: ['#e0d4c1', 2, 0.55, '--', 'tile'],
  27: ['#c1bdb1', 5, 0.632, '--+--', 'tile'],
  28: ['#b5afa0', 3, 0.486, '---', 'gate'],
}
function upper(
  b: Batch,
  w: number,
  d: number,
  h: number,
  slot: number,
  random: () => number,
  shop: number,
) {
  const [wallTint, bayCount, glazing, railings, form] = elevations[shop]
  const z = d / 2,
    timber = form === 'timber',
    old = form !== 'flat'
  if (form === 'shed') {
    // Photo 3 in L09: a pair of deep hall openings, exposed brick,
    // a small attic vent under each ridge and no row of apartment windows.
    const pitchLine = 5.21
    wall(b, 0, (pitchLine + 3.78) / 2, 0, w, pitchLine - 3.78, d, wallTint)
    roof(b, w, d, pitchLine, true)
    for (const side of [-1, 1]) {
      b.box(w * 0.25 * side, pitchLine - 0.046, z + 0.043, w * 0.496, 0.132, 0.157, '#97856d')
      runoff(b, w * 0.25 * side, pitchLine - 0.124, z + 0.016, w * 0.394, 0.79)
      for (let row = 0; row < 7; row++)
        b.box(w * 0.25 * side, 4.021 + row * 0.161, z + 0.011, w * 0.491, 0.018, 0.021, '#a69375')
      for (const x of [0.074, 0.433])
        b.box(w * x * side, 4.489, z + 0.076, 0.242, 1.44, 0.207, wallTint)
    }
    b.pole(-1.18, 2.627, z + 0.12, 0.125, 5.24, '#736f63')
    // The shared rainwater drop is offset to the jamb, outside the passage.
    return
  }
  const n = shop === 2 || shop === 24 ? 1 : Math.max(1, Math.round((h - 3.78) / 3.22)),
    span = w / bayCount,
    step = (h - 3.78) / n
  wall(b, 0, (h + 3.78) / 2, 0, w, h - 3.78, d, wallTint)
  if (old) roof(b, w, d, h, false)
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
    if (timber) {
      b.box(0, floor + 0.08, z + 0.054, w, 0.17, 0.177, wood)
      // L07. Broad timber lintels, cantilevered joists and horizontal rails.
      b.box(0, floor + step - 0.385, z + 0.121, w, 0.193, 0.416, wood)
      for (let i = 0; i <= bayCount; i++) {
        const x = ((i - bayCount / 2) * (w - 0.32)) / bayCount
        b.box(x, floor + 0.038, z + 0.286, 0.174, 0.166, 0.849, wood)
        rail(b, [x, floor - 0.39, z + 0.053], [x, floor + 0.038, z + 0.579], 0.097, wood)
      }
    }
    for (let k = 0; k < bayCount; k++) {
      const x = span * (k + 0.5 - bayCount / 2),
        size = span * glazing
      const balcony = railings[k] === '+' && (j === 0 || shop === 22)
      windowBay(
        b,
        x,
        y,
        z,
        size,
        wh,
        timber ? 48 + (j % 2) : slot === 0 ? 44 : 32 + Math.floor(random() * 12),
      )
      if (timber || slot === 0) {
        const trim = timber ? wood : slot === 0 ? '#b79c78' : '#baac93'
        b.box(x - span * 0.47, y - 0.03, z + 0.05, timber ? 0.167 : 0.272, step, 0.176, trim)
        b.box(x, y + wh / 2 + 0.09, z + 0.135, size + 0.23, 0.113, 0.338, trim)
      }
      if (balcony) {
        const metal = timber ? wood : '#496059',
          slab = timber ? wood : '#c9bfae'
        b.box(x, floor + 0.219, z + 0.29, span, 0.128, 0.685, slab)
        for (const dh of [0.37, 0.99]) b.box(x, floor + dh, z + 0.614, span, 0.063, 0.083, metal)
        if (timber && shop !== 6) {
          for (const dh of [0.544, 0.744]) b.box(x, floor + dh, z + 0.61, span, 0.048, 0.072, wood)
          for (const edge of [-1, 0, 1])
            b.box(x + edge * span * 0.471, floor + 0.692, z + 0.615, 0.073, 0.912, 0.073, wood)
        } else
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

// L04, P02, P04 and P05 describe four different facades. Details from
// those photos are kept separate even when shops share a ground-floor type.
function streetDetails(b: Batch, w: number, z: number, shop: number, bay: number, center: number) {
  if (shop === 23 || shop === 27 || shop === 7) {
    const side = shop === 7 ? 1 : shop === 23 ? 1 : -1
    const width = bay * 0.87,
      x = center * side
    const n = shop === 7 ? 10 : shop === 23 ? 13 : 6
    for (let i = 0; i < n; i++)
      b.box(x, 2.735 - 0.074 * i, z + 0.018, width, 0.066, 0.068, i % 2 ? '#817e77' : '#adaaa2')
    for (const s of [-1, 1]) {
      b.box(x + s * (width / 2 + 0.028), 1.521, z + 0.055, 0.071, 2.625, 0.145, '#8b8881')
      if (shop === 23) b.box(s * (w / 2 - 0.211), 0.653, z + 0.074, 0.394, 1.057, 0.094, '#934a40')
    }
    if (shop === 27) {
      for (const i of [-2, -1, 1, 2]) {
        const xx = (i * w) / 5
        aircon(b, xx, 4.337, z + 0.039)
        rail(b, [xx - 0.363, 4.52, z + 0.196], [xx - 0.503, 4.84, z + 0.051], 0.054, '#a19c91')
      }
    }
  }
  if (shop === 4 || shop === 22 || shop === 26) {
    // Projecting concrete window hoods with short side brackets and rain staining.
    const [, , glazing, railings] = elevations[shop]
    const bayWidth = w / railings.length
    for (let j = 0; j < railings.length; j++) {
      if (railings[j] === '+') continue
      const xx = (j + 0.5 - railings.length / 2) * bayWidth
      const yy = shop === 26 ? 7.056 : 6.982
      b.box(xx, yy, z + 0.256, bayWidth * glazing + 0.29, 0.124, 0.548, '#9a9484')
      for (const k of [-1, 1])
        b.box(xx + k * bayWidth * glazing * 0.41, yy - 0.123, z + 0.118, 0.104, 0.22, 0.258, '#a19c8b')
      runoff(b, xx, yy - 0.168, z + 0.024, bayWidth * glazing + 0.34, 0.542)
    }
  }
  if (shop === 28 || shop === 7) {
    const xx = -(w * 0.25 + 0.5)
    if (shop === 7) {
      // P04. The low entry stairs are under the recessed auxiliary door only.
      for (let j = 0; j < 3; j++)
        b.box(xx, 0.173 + j * 0.067, z + 0.197 - j * 0.033, 2.09, 0.073, 0.521 - j * 0.109, '#787567')
    } else {
      // P05. Stone foot, long wire bundle and a little tin awning to the side.
      for (let i = 0; i < 4; i++)
        b.box(xx, 3.545 + i * 0.038, z + 0.272, bay + 0.59, 0.019, 0.028, iron, 0, 0, -0.026)
      b.box(center, 2.873, z + 0.329, bay, 0.068, 0.752, '#6c695d', 0.267)
      for (const k of [-1, 1])
        rail(
          b,
          [center + k * bay * 0.45, 2.493, z],
          [center + k * bay * 0.45, 2.817, z + 0.506],
          0.036,
          iron,
        )
      aircon(b, -w * 0.407, 4.017, z + 0.144)
    }
  }
}
function storefront(b: Batch, w: number, d: number, id: number, color: string, shop: number) {
  const z = d / 2,
    antique = shop === 2 || shop === 6 || shop === 25 || shop === 24,
    trim = antique || id === 0 ? wood : id === 1 ? '#bc6333' : id === 7 ? iron : '#797565'
  const width = id === 7 ? 3.12 : id === 1 ? Math.min(w * 0.63, 5.9) : Math.min(w * 0.78, 5.13)
  const x = id === 1 ? (width - w) / 2 + 0.148 : id === 7 ? w * 0.241 : 0

  wall(b, 0, 3.35, z - 0.93, w, 0.86, 1.86, color)
  b.box(0, 0.063, z - 0.81, w, 0.127, 2.01, '#877d6e')
  for (const k of [-1, 1]) {
    const slab = w / 2 - 1
    b.box(k * (1 + slab / 2), 0.196, z - 0.897, slab, 0.119, 1.846, '#b9a990')
  }
  for (const s of [-1, 1]) {
    wall(b, s * (w / 2 - 0.205), 1.532, z - 0.93, 0.41, 3.064, 1.86, color)
    panel(b, 53, s * (w / 2 - 0.205), 0.576, z + 0.009, 0.41, 0.867)
    b.box(s * (w / 2 - 0.45), 1.59, z - 0.058, 0.13, 2.69, 0.29, trim)
    b.box(s * (w / 2 - 0.45), 0.412, z - 0.051, 0.234, 0.39, 0.39, '#6e6e63')
    b.box(s * w * 0.278, 2.853, z - 0.95, 1.5, 0.06, 0.143, light)
  }
  const bay = w / 2 - 1.44,
    center = 1 + bay / 2
  streetDetails(b, w, z, shop, bay, center)
  if (id === 6) {
    for (const j of [-1, 1])
      print(b, shop === 25 ? 29 : shop === 27 ? 31 : 12, center * j, 1.591, z - 1.746, bay, 2.285)
  } else if (id === 2) {
    for (const j of [-1, 1]) print(b, 17, j * center, 1.59, z - 1.746, bay, 2.43)
    for (const s of [-1, 1])
      for (let k = 0; k < 3; k++) {
        const xx = s * (w / 2 - 1.13),
          yy = 0.47 + k * 0.44
        b.box(xx, yy, z - 1.19, 1.07, 0.429, 0.74, '#a67d4a')
        print(b, 13, xx, yy, z - 0.812, 0.9, 0.23)
      }
  } else if (shop === 26) {
    print(b, 30, center, 1.857, z - 1.74, bay, 1.67)
    for (const j of [-1, 0, 1]) {
      const cx = w * 0.277 + j * 0.3
      b.pole(cx, 1.178, z - 0.28, 0.243, 0.099, '#994734', half)
      b.pole(cx, 1.178, z - 0.226, 0.219, 0.019, cream, half)
      b.box(cx, 1.208, z - 0.211, 0.013, 0.084, 0.012, dark, 0, 0, 0.52 * j)
    }
  } else if (shop === 28) {
    panel(b, 54, center, 1.58, z - 1.74, bay, 2.31)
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
    print(b, 19, center, 1.857, z - 1.74, bay, 1.672)
    b.box(w * 0.263, 1.135, z - 0.47, 0.536, 0.243, 0.386, iron)
    b.pole(w * 0.263, 1.262, z - 0.393, 0.314, 0.081, '#a39b85', half)
    b.box(w * 0.263, 1.036, z - 0.391, 0.591, 0.078, 0.463, '#4c7567')
  } else if (id === 5) {
    for (const side of [-1, 1]) {
      print(b, 18, side * center, 1.58, z - 1.74, bay, 2.318)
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
    for (const k of [-1, 1])
      panel(b, id === 1 ? 63 : 61, k * center, 1.536, z - 1.74, bay, 2.483, 0, 0, Math.ceil(w / 7.51))
  b.box(0, 2.873, z - 0.048, w - 0.34, 0.175, 0.292, trim)
  b.box(0, 3.8, z + 0.033, w + 0.018, 0.156, 0.254, antique ? wood : '#b2a990')
  const wideSign = id === 1 || id === 4 || shop === 21 || shop === 27
  const signW = wideSign ? w - 0.15 : width + 0.127
  b.box(x * (id === 1 ? 0 : 1), 3.354, z + 0.064, signW, 0.855, 0.172, wideSign ? fascia(shop) : trim)
  print(b, shop, x, 3.354, z + 0.159, width, 0.793)
  if (shop === 21) {
    // Grey fascia and saffron return around the right-hand shutter in L06.
    // The centre opening remains the uninterrupted walk-in threshold.
    const orange = '#ef921e'
    const cx = center
    b.box(cx, 2.697, z + 0.095, bay + 0.196, 0.423, 0.269, orange)
    for (const k of [-1, 1]) {
      b.box(cx + k * (bay / 2 - 0.128), 1.52, z + 0.088, 0.3, 2.721, 0.266, orange)
      b.box(-cx + k * (bay / 2 - 0.127), 1.52, z + 0.093, 0.282, 2.721, 0.257, '#ccc5c3')
    }
    for (let j = 0; j < 4; j++)
      b.box(cx, 2.47 - j * 0.06, z - 0.091, bay - 0.524, 0.047, 0.113, '#8e8881')
    b.box(cx, 0.711, z - 0.469, bay - 0.611, 0.91, 0.68, '#d7b88c')
    b.box(cx, 1.167, z - 0.473, bay - 0.553, 0.086, 0.727, cream)
    for (let i = -3; i <= 3; i++) {
      const xx = cx + i * 0.229
      b.pole(xx, 1.337, z - 0.398, 0.143, 0.244, i % 2 ? '#f2e3ab' : '#dfa039')
      b.pole(xx, 1.478, z - 0.398, 0.164, 0.037, cream)
      b.pole(xx, 1.542, z - 0.398, 0.017, 0.121, '#6e8d4a', 0, 0.214)
    }
  }
  if (id === 0) {
    const l = center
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
    print(b, 16, -l, 1.656, z - 1.74, bay, 2.148)
    studio(b, -l, z - 0.742)
    print(b, 10, l, 1.688, z - 0.148, bay * 0.925, 1.357)
    for (const s of [-1, 1]) {
      b.box(s * l, 0.563, z - 0.166, bay, 0.63, 0.202, trim)
      panel(b, 54, s * l, 0.562, z - 0.057, bay * 0.966, 0.56)
      for (const y of [0.897, 2.478]) b.box(s * l, y, z - 0.082, bay, 0.093, 0.186, trim)
      for (const off of [-1, 1])
        b.box(s * l + bay * 0.5 * off, 1.565, z - 0.088, 0.126, 2.687, 0.19, trim)

      for (let j = 0; j < 5; j++)
        b.box(s * l + (j - 2) * w * 0.066, 2.658, z - 0.095, 0.034, 0.329, 0.08, trim)
    }
  } else if (id === 3) {
    for (const j of [-1, 1]) {
      const cx = j * center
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
      const l = s * center
      if (shop === 5) {
        for (const j of [-1, 1]) {
          const cx = l + j * (bay * 0.5 - 0.136)
          wall(b, cx, 1.606, z + 0.047, 0.224, 2.769, 0.269, '#bead8e')
          b.box(cx, 1.539, z - 0.294, 0.102, 2.538, 0.701, '#8f7757', 0, j * 0.225)
        }
        b.box(l, 2.782, z + 0.056, bay, 0.127, 0.283, '#a28e6e')
      }
      b.box(s * 1.103, 1.565, z - 0.056, 0.29, 2.77, 0.34, '#ac9d82')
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
    const cx = -(w * 0.25 + 0.5)
    wall(b, cx, 1.902, z - 0.712, w * 0.5 - 1, 3.795, 1.472, '#d8d3bf')
    panel(b, 53, cx, 0.709, z + 0.035, w * 0.5 - 1.03, 1.092, 0, 0, 3)
    panel(b, 54, cx, 1.47, z + 0.056, 1.749, 2.457)
    for (const s of [-1, 1]) {
      b.box(cx + s * 0.913, 1.506, z + 0.12, 0.198, 2.589, 0.216, '#716c61')
      b.box(cx + s * 0.028, 1.469, z + 0.093, 0.037, 2.381, 0.066, wood)
      b.sphere(cx + s * 0.18, 1.508, z + 0.162, 0.128, 0.133, 0.097, '#b09151')
    }
    if (shop === 7 || shop === 28) {
      for (const s of [-1, 1]) {
        const tx = cx + 1.097 * s
        b.box(tx, 1.419, z + 0.225, 0.139, 2.06, 0.021, '#a03122')
        for (let i = 0; i < 8; i++)
          b.box(tx, 0.584 + i * 0.227, z + 0.243, 0.075, 0.114, 0.009, '#54221c')
        for (let j = 0; j < 5; j++) {
          b.box(
            cx + s * (1.013 + j * 0.092),
            3.188 + j * j * 0.011,
            z + 0.349,
            0.146,
            0.138,
            0.607,
            tile,
            0,
            0,
            s * j * 0.137,
          )
        }
      }
      b.box(cx, 2.632, z + 0.239, 0.754, 0.17, 0.023, red)
      runoff(b, cx, 3.692, z + 0.043, w * 0.31, 0.835)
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
    const cx = -center
    counter(b, cx, z, bay * 0.94, shop === 27 ? 27 : id)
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
    if (shop === 4) panel(b, 50, w * 0.305, 1.565, z - 0.063, w * 0.243, 2.577)
    if (antique)
      for (const s of [-1, 1]) {
        lantern(b, s * w * 0.345, 2.417, z + 0.039, 0.276, id === 2 ? '#bc3924' : '#eca44b')
        b.box(s * w * 0.357, 1.524, z - 0.449, 0.138, 2.607, 0.982, wood, 0, s * 0.24)
      }
  }
  if (shop === 4 || id === 3) sunshade(b, 0, z, w - 0.38, shop === 4 || shop === 22 ? 55 : 56)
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
  const section = slot ?? (road === '红旗街' ? 0 : 1 + Math.abs(seed % 7))
  const shop = trader(section, w, road),
    id = shopType(shop)
  shopRoom(b, w, d, h, shop)
  if (id === 8) return department(b, w, d, h)
  const color = elevations[shop][0]
  upper(b, w, d, h, id, rng(seed), shop)
  storefront(b, w, d, id, color, shop)
}
