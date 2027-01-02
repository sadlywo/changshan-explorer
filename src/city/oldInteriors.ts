import { studioAngle, cameraX, cameraZ } from './studioPrint'
import { trader } from './oldRecord.ts'
import { departmentLayout } from './departmentFloor'
import * as T from 'three'
import type { Lot } from './types'
import { type Batch, block } from '../world/batch'
import { canvas, rng, light, sign, tile } from '../world/materials'
import { panel, plaster } from './facadeAtlas'
import { rail, surface, skin } from './landmarkShapes'
import { print } from './oldFrontPaint'

const half = Math.PI / 2,
  wood = '#634029',
  red = '#983e29',
  brass = '#c39852',
  metal = '#46443e',
  ivory = '#e7ddc6',
  floor = 0.141
// A physical studio camera. The bellows, brass lens, tripod and focusing
// cloth stay visible above and through the display window from street level.
export function studio(b: Batch, x: number, z: number) {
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
  // A draped focussing cloth, brass guide rails and a translucent-looking
  // inset behind the bellows, as described by the photographer in L14.
  b.box(x, y, z - 0.256, 0.46, 0.372, 0.061, '#975e39')
  b.box(x + 0.053, y - 0.027, z - 0.295, 0.251, 0.156, 0.021, '#30403d')
  for (const k of [-1, 1]) {
    rail(b, [x + 0.253 * k, y - 0.123, z - 0.31], [x + 0.253 * k, y - 0.123, z + 0.239], 0.024, brass)
    b.pole(x + 0.247 * k, y - 0.095, z + 0.225, 0.054, 0.026, brass, half)
  }
  const cloth = surface('studio-red-cloth', 24, 19, (u, v) => {
    const t = Math.max(0, (v - 0.26) / 0.74),
      crease = Math.sin(u * 23.42 + v * 1.303)
    return [
      (u - 0.5) * (0.612 + t * 0.237) - t * 0.106,
      0.231 - 0.752 * t + 0.023 * crease - 0.078 * t * Math.sin(4 * u),
      0.044 - Math.min(1, v / 0.26) * 0.355 - 0.184 * t + 0.029 * crease,
    ]
  })
  skin(b, cloth, [x, y, z], [1, 1, 1], '#ab2924')
}

export const doorHalf = 0.96
const diagonal = Math.PI / 4
type Part =
  | 'wall'
  | 'showcase'
  | 'jamb'
  | 'shelf'
  | 'desk'
  | 'table'
  | 'seat'
  | 'camera'
  | 'lamp'
  | 'bench'
  | 'stool'
  | 'cabinet'
  | 'display'
  | 'rail'
interface Fitting {
  kind: Part
  x: number
  z: number
  w: number
  d: number
  h: number
  angle: number
}

// Drawing and collisions consume the same specification in lot coordinates.
// The diagonal shop is a pentagon. Leave its cut-out free up to the actual threshold.
function plan(w: number, d: number, h: number, shop: number) {
  const parts: Fitting[] = []
  const put = (kind: Part, x: number, z: number, w: number, d: number, h: number, angle = 0) =>
    parts.push({ kind, x, z, w, d, h, angle })
  const side = w / 2,
    end = d / 2,
    corner = shop === 8,
    cut = corner ? Math.min(w, d) * 0.45 : 0
  const sill = corner ? h * 0.29 : 3.78
  const span = corner ? cut * Math.SQRT2 : w
  const gap = corner ? span / 6 : doorHalf
  const shoulder = span / 2 - gap
  const doorX = corner ? (w - cut) / 2 : 0,
    doorZ = corner ? (d - cut) / 2 : end
  put('wall', 0, -end + 0.105, w, 0.21, h)
  put('wall', -side + 0.105, 0, 0.21, d, h)
  put('wall', side - 0.105, -cut / 2, 0.21, d - cut, h)
  if (corner) put('wall', -cut / 2, end - 0.105, w - cut, 0.21, h)
  for (const k of [-1, 1]) {
    const u = k * (gap + shoulder / 2)
    if (corner)
      put(
        'jamb',
        doorX + (u - 0.09) * Math.SQRT1_2,
        doorZ - (u + 0.09) * Math.SQRT1_2,
        shoulder,
        0.23,
        h,
        diagonal,
      )
    else put('showcase', u, end - 0.93, shoulder, 1.86, h)
  }
  const rack = (x: number, z: number, width: number, angle = 0) =>
    put('shelf', x, z, width, 0.45, 2.37, angle)
  const desk = (x: number, z: number, width: number, angle = 0) =>
    put('desk', x, z, width, 0.81, 1.02, angle)
  const dining = (x: number, z: number) => {
    put('table', x, z, 1.4, 0.83, 0.92)
    for (const k of [-1, 1]) put('bench', x, z + k * 0.73, 1.24, 0.32, 0.59)
  }
  const y = -end + 0.455
  switch (shop) {
    case 0: // Photo gallery, tripod and twin studio lights.
      desk(-side + 1.01, 0, 2.65, half)
      put('camera', cameraX, cameraZ, 1, 0.94, 1.83)
      put('stool', 0, -end + 1.53, 0.52, 0.52, 0.62)
      for (const s of [-1, 1]) put('lamp', s * 2.26, -end + 2.03, 0.49, 0.49, 2.15)
      put('bench', side - 0.79, -0.55, 2.68, 0.52, 0.62, -half)
      break
    case 8: {
      // Illustrated department store, with stairs beside the two original islands.
      const upper = departmentLayout(w, d, h)
      if (upper) {
        const { wall, divider, start, back, top } = upper
        put('wall', (divider + side) / 2, wall, side - divider, 0.172, top)
        // On plan the rail separates high steps from the ground floor. The
        // upper showcases sit on the same rear line as their actual meshes.
        put('rail', divider, (wall + start) / 2, 0.113, start - wall, h)
        put('rail', 0.213, back + 0.663, 10.902, 0.906, top + 2.7)
        rack(-2.589, wall + 0.326, 4.702)
        rack(3.48, wall + 0.326, 6.283)
        put('display', -w * 0.218, -0.707, w * 0.212, 1.161, 1.35)
        put('display', -w * 0.218, d * 0.235, w * 0.212, 1.2, 1.35)
        desk(w * 0.214, -0.705, w * 0.296)
        break
      }
      for (const s of [-1, 1]) rack(s * w * 0.224, y, w * 0.411)
      rack(-side + 0.46, -0.47, d * 0.696, half)
      put('display', -w * 0.224, -d * 0.11, w * 0.234, 1.2, 1.35)
      put('display', -w * 0.224, d * 0.235, w * 0.234, 1.2, 1.35)
      desk(w * 0.214, -d * 0.243, w * 0.296)
      break
    }
    case 1:
    case 20:
    case 25:
      rack(shop === 1 ? w * 0.196 : -w * 0.202, y, w * 0.431)
      desk(shop === 1 ? -w * 0.205 : w * 0.205, -end + 1.07, w * 0.359)
      dining(-w * 0.259, -0.35)
      if (shop === 25) rack(side - 0.46, -0.14, d * 0.407, -half)
      else dining(w * 0.259, shop === 1 ? 0.27 : -0.67)
      break
    case 3:
    case 22:
      for (const s of [-1, 1]) {
        if (shop === 3) {
          put('seat', s * w * 0.236, -end + 1.667, 0.93, 1.13, 1.18)
          desk(s * w * 0.236, -end + 0.626, w * 0.342)
        } else {
          put('seat', -side + 1.89, -0.9 + s * d * 0.175, 0.93, 1.13, 1.18, half)
          desk(-side + 0.626, -0.9 + s * d * 0.175, d * 0.306, half)
        }
      }
      put(
        'bench',
        shop === 3 ? -side + 0.65 : side - 0.65,
        0.03,
        1.92,
        0.47,
        0.62,
        shop === 3 ? half : -half,
      )
      break
    case 5:
    case 24:
      rack(0, y, w * 0.782)
      put('display', -w * 0.264, -0.38, 1.83, 1.15, 0.8)
      desk(w * 0.256, shop === 5 ? 0 : -1, 2.13, shop === 5 ? half : 0)
      break
    case 7:
    case 26:
    case 28:
      rack(-w * 0.204, y, w * 0.438)
      desk(-w * 0.229, -1, w * 0.332)
      put('stool', -w * 0.225, -2.13, 0.48, 0.48, 0.62)
      put('cabinet', w * 0.239, -end + 0.59, w * 0.315, 0.67, 2.08)
      break
    case 2:
    case 21:
      rack(0, y, w * 0.74)
      put('display', -w * 0.271, -0.87, w * 0.235, 1.22, 1.15)
      if (shop === 2) put('display', w * 0.271, 0.1, w * 0.235, 1.22, 1.15)
      else desk(w * 0.27, -0.33, d * 0.267, -half)
      break
    default:
      rack(-w * 0.213, y, w * 0.396)
      rack(w * 0.213, y, w * 0.396)
      rack((shop === 4 ? 1 : -1) * (side - 0.465), -0.47, d * 0.4, shop === 4 ? -half : half)
      if (shop === 6 || shop === 27) desk(w * 0.22, -0.4, w * 0.36)
      else put('display', shop === 4 ? -w * 0.219 : w * 0.219, -1, w * 0.316, 1.27, 1.25)
  }
  return { parts, sill, cut, doorX, doorZ, gap }
}

export function oldShopBody(lot: Lot, slot: number) {
  const [x, z, a, w, d, h, , road] = lot,
    co = Math.cos(a),
    si = Math.sin(a)
  const { parts } = plan(w, d, h, trader(slot, w, road))
  for (const piece of parts)
    block(
      x + piece.x * co + piece.z * si,
      z - piece.x * si + piece.z * co,
      piece.w,
      piece.d,
      piece.h,
      a + piece.angle,
    )
}

function transform(b: Batch, start: T.Matrix4, x: number, z: number, a = 0) {
  b.parent.copy(start).multiply(new T.Matrix4().makeRotationY(a).setPosition(x, 0, z))
}

function openPlaque(b: Batch, gap: number, corner: boolean) {
  const top = corner ? 2.93 : 2.82
  for (const k of [-1, 1]) {
    b.box(k * gap, top / 2, 0, 0.098, top, 0.176, wood)
    b.box(k * (gap + 0.055), 1.42, -0.36, 0.093, 2.53, 0.77, wood, 0, k * 0.17)
    b.box(k * gap, 1.21, -0.611, 0.088, 0.285, 0.05, brass)
    b.box(k * 0.33, top - 0.152, 0.111, 0.018, 0.29, 0.024, metal)
  }
  b.box(0, top - 0.025, 0.023, gap * 2 + 0.115, 0.166, 0.227, wood)
  b.box(0, top - 0.327, 0.115, 0.984, 0.324, 0.053, wood)
  b.panel(0, top - 0.327, 0.145, 0.932, 0.278, sign('欢迎光临', '#86352a', '#ffdfa2', 3.33))
  b.box(0, 0.147, -0.42, gap * 1.922, 0.012, 0.85, '#913728')
  for (const k of [-1, 1]) b.box(0, 0.154, -0.42 + k * 0.341, gap * 1.782, 0.003, 0.022, '#c79963')
}

// Workshop props stay on the furniture and wall surfaces, clear of the aisle.
function bambooRack(b: Batch, width: number, depth: number, h: number) {
  const z = depth * 0.42
  const trays = Math.max(4, Math.floor(width / 1.12))
  b.box(0, 1.26, z, width - 0.093, 1.94, 0.042, '#382a1e')
  for (const y of [0.319, 1.039, h - 0.136]) b.box(0, y, z + 0.079, width, 0.064, 0.225, '#a86f36')
  for (let i = 0; i < trays; i++) {
    const x = width * ((i + 0.5) / trays - 0.5)
    const dia = Math.min((width / trays) * 0.862, [0.744, 0.956, 0.828][i % 3])
    const y = 1.348 + dia * 0.318
    b.pole(x, y, z + 0.112, dia, 0.115, '#9b602e', half)
    b.pole(x, y, z + 0.174, dia - 0.068, 0.025, i % 2 ? '#ce9a4c' : '#deb572', half)
    for (let j = -4; j <= 4; j++) {
      const u = j * 0.088 * dia,
        len = 2 * Math.sqrt((dia * 0.424) ** 2 - u * u)
      b.box(x + u, y, z + 0.189, 0.018, len, 0.006, '#bd8748')
      b.box(x, y + u, z + 0.193, len, 0.012, 0.009, '#e9c177')
    }
    b.box(x, (h + y + dia * 0.5) / 2, z + 0.083, 0.028, h - y - dia * 0.5, 0.037, brass)
    b.box(x - (width / trays) * 0.5, 1.272, z + 0.097, 0.062, 2.113, 0.069, '#81542e')
    const radius = dia * 0.671
    for (let j = 0; j < 3 + (i % 2); j++) {
      b.pole(x, 0.413 + j * 0.134, z + 0.047, radius, 0.125, j % 2 ? '#cca55f' : '#b88943')
      b.pole(x, 0.481 + j * 0.134, z + 0.047, radius + 0.019, 0.026, '#815229')
    }
  }
  for (const k of [-1, 1]) {
    const x = k * width * 0.39
    for (let i = 0; i < 4; i++) {
      const y = h + 0.063 + i * 0.091
      b.box(x, y, 0, width * 0.188, 0.081, 0.284, i % 2 ? '#a87d3e' : '#cba056')
      for (const s of [-1, 1]) b.box(x + s * width * 0.057, y, 0, 0.029, 0.087, 0.301, '#755333')
    }
  }
}
function locksmithBoard(b: Batch, width: number, depth: number, h: number) {
  const z = depth * 0.424
  b.box(0, h * 0.541, z, width - 0.132, h * 0.791, 0.053, '#594435')
  b.box(0, h * 0.519, z + 0.066, width - 0.085, 0.075, 0.17, '#a37b53')
  const count = Math.max(4, Math.floor(width / 0.422))
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) / count - 0.5) * (width - 0.206)
    const pad = i % 2 ? '#c19d57' : '#acafa7'
    b.box(x, 0.71, z + 0.093, 0.214, 0.208, 0.141, pad)
    for (const k of [-1, 1]) b.pole(x + k * 0.061, 0.864, z + 0.094, 0.032, 0.166, '#c7c4b4')
    b.box(x, 0.942, z + 0.096, 0.147, 0.035, 0.036, '#c7c4b4')
    b.pole(x, 0.714, z + 0.171, 0.036, 0.016, metal, half)
    const y = h * 0.746
    b.pole(x, y + 0.148, z + 0.079, 0.024, 0.132, brass, half)
    if (i % 2) {
      b.box(x, y - 0.079, z + 0.088, 0.069, 0.422, 0.073, '#c79258', 0, 0, 0.092)
      b.box(x - 0.016, y + 0.122, z + 0.09, 0.232, 0.094, 0.093, '#85827c', 0, 0, 0.092)
    } else
      for (const s of [-1, 1]) {
        b.box(
          x + s * 0.044,
          y - 0.136,
          z + 0.097,
          0.047,
          0.312,
          0.069,
          i % 4 ? '#b8502d' : '#3e6559',
          0,
          0,
          s * 0.299,
        )
        b.box(x - s * 0.042, y + 0.083, z + 0.098, 0.041, 0.202, 0.065, '#aba999', 0, 0, s * 0.331)
      }
    b.box(x, 0.476, z + 0.055, 0.237, 0.062, 0.029, '#d0be94')
  }
}
function hairSupplies(b: Batch, width: number, modern: boolean) {
  // Towel cubbies and a rail of capes mounted on the wall.
  b.box(0, 1.949, 0.254, width, 1.552, 0.079, modern ? '#4f443d' : '#455951')
  for (const y of [1.315, 1.985, 2.668]) b.box(0, y, 0.348, width + 0.084, 0.064, 0.221, '#b79368')
  for (const s of [-1, 1]) b.box(s * width * 0.49, 1.976, 0.324, 0.063, 1.53, 0.211, wood)
  for (let i = 0; i < 6; i++) {
    const x = width * (i - 2.5) * 0.144
    const rise = 0.201 + 0.044 * (i % 4)
    b.pole(x, 1.348 + rise / 2, 0.369, 0.113, rise, goods[(i + 1) % 6])
    b.pole(x, 1.373 + rise, 0.368, 0.073, 0.057, ivory)
    b.box(x, 1.457, 0.425, 0.081, 0.091, 0.012, ivory)
    for (let j = 0; j < 2; j++) {
      b.pole(
        x,
        2.117 + j * 0.182,
        0.351,
        0.171,
        0.222,
        j === 0 ? '#cec9b5' : modern ? '#be8878' : '#90ada6',
        half,
      )
      b.pole(x, 2.117 + j * 0.182, 0.466, 0.079, 0.013, j === 0 ? '#9d9789' : '#8d7671', half)
    }
  }
}
// A wall-mounted fan and a shallow tool rail leave the floor usable.
function wallFan(b: Batch) {
  b.box(0, 2.347, 0.252, 0.204, 0.336, 0.074, '#4c5655')
  rail(b, [0, 2.371, 0.287], [0, 2.622, 0.474], 0.063, '#a6a496')
  b.pole(0, 2.612, 0.426, 0.211, 0.23, metal, half)
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3
    b.box(
      0.116 * Math.sin(a),
      2.612 + 0.116 * Math.cos(a),
      0.569,
      0.129,
      0.198,
      0.042,
      '#608377',
      0,
      0,
      -a - 0.24,
    )
  }
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 12
    b.box(0, 2.612, 0.613, 0.55, 0.009, 0.012, '#bcbbaa', 0, 0, a)
    for (const s of [-1, 1])
      b.box(
        s * 0.273 * Math.sin(a),
        2.612 + s * 0.273 * Math.cos(a),
        0.609,
        0.079,
        0.012,
        0.048,
        '#9e9b91',
        0,
        0,
        -a,
      )
  }
  b.pole(0, 2.612, 0.625, 0.119, 0.037, ivory, half)
  b.pole(0.027, 2.124, 0.315, 0.007, 0.522, metal)
  b.pole(0.027, 1.85, 0.315, 0.039, 0.085, ivory)
}
function barberWall(b: Batch, w: number, d: number, modern: boolean) {
  const base = b.parent.clone()
  if (modern) {
    for (const s of [-1, 1]) {
      transform(b, base, s * w * 0.265, -d / 2)
      hairSupplies(b, Math.min(2.14, w * 0.187), true)
    }
    transform(b, base, 0, -d / 2)
    b.box(0, 3.146, 0.274, 3.42, 0.421, 0.139, '#622526')
    print(b, 22, 0, 3.146, 0.349, 3.34, 0.397)
    b.parent.copy(base)
  } else {
    transform(b, base, 0, -d / 2)
    hairSupplies(b, Math.min(1.44, w * 0.16), false)
    b.parent.copy(base)
  }
  // Dark rubber mats beneath the hydraulic chairs, bordered tile in the waiting area.
  const offset = modern ? 0.117 * w : 0,
    rugWidth = w * (modern ? 0.49 : 0.674),
    rugDepth = d * (modern ? 0.545 : 0.337)
  const z = modern ? -0.876 : d * 0.031
  for (const s of [-1, 1]) {
    for (const t of [0.026, 0.103]) {
      const trim = t < 0.04 ? '#7f5a36' : '#978976'
      b.box(offset + s * (rugWidth * 0.5 - t), floor + 0.003, z, 0.037, 0.004, rugDepth - 2 * t, trim)
      b.box(offset, floor + 0.003, z + s * (rugDepth * 0.5 - t), rugWidth - 2 * t, 0.004, 0.037, trim)
    }
    for (const k of [-1, 1])
      b.box(
        offset + s * (rugWidth * 0.5 - 0.195),
        floor + 0.003,
        z + k * (rugDepth * 0.5 - 0.199),
        0.116,
        0.005,
        0.116,
        '#835137',
        0,
        0.785,
      )
  }
  transform(b, base, (modern ? 1 : -1) * w * 0.5, -d * 0.29, modern ? -half : half)
  wallFan(b)
  transform(b, base, (modern ? 1 : -1) * w * 0.5, -d * 0.318, modern ? -half : half)
  b.box(0, 1.604, 0.284, 1.583, 0.099, 0.177, '#86583c')
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.268
    b.pole(x, 1.762, 0.324, 0.132, 0.222, goods[5 - i])
    b.pole(x, 1.882, 0.324, 0.066, 0.062, ivory)
  }
  transform(b, base, ((modern ? 1 : -1) * w) / 2, -0.679, modern ? -half : half)
  b.box(0, 2.425, 0.346, 2.822, 0.067, 0.059, brass)
  for (const s of [-1, 1]) b.box(s * 1.332, 2.425, 0.281, 0.043, 0.053, 0.164, metal)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.626
    b.box(x, 1.944, 0.342, 0.514, 0.976, 0.062, i % 2 ? '#9da9a3' : '#e4d8bf')
    for (const y of [1.523, 1.563])
      b.box(x, y, 0.375, 0.51, 0.017, 0.012, modern ? '#8f4841' : '#48615d')
  }
  b.box(0, 2.94, 0.291, 2.56, 0.44, 0.116, wood)
  print(b, 14, 0, 2.94, 0.354, 2.468, 0.383)
  b.parent.copy(base)
}

// Large shelves are opaque at eye height. Retain solid depth, mitred side
// trim and recessed goods; only small packages on the back use the atlas.
function cabinet(b: Batch, width: number, depth: number, h: number, shop: number, seed: number) {
  b.box(0, (floor + h) / 2, -depth * 0.05, width, h - floor, depth * 0.89, wood)
  if (shop === 5 || shop === 24) return bambooRack(b, width, depth, h)
  if (shop === 7 && seed === 1) return locksmithBoard(b, width, depth, h)
  if (shop === 28) {
    b.box(0, h * 0.565, depth * 0.405, width - 0.09, h * 0.777, 0.027, '#45382c')
    b.box(0, h - 0.203, depth * 0.5, width, 0.051, 0.067, brass)
    const n = Math.floor(width / 0.367)
    const folded = surface('indoor-umbrella', 16, 5, (u, v) => {
      const a = u * 2 * Math.PI,
        r = (0.016 + v * 0.142) * (Math.round(u * 16) % 2 === 0 ? 1 : 0.657)
      return [r * Math.sin(a), v, r * Math.cos(a)]
    })
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5 - n / 2) * width) / n
      const colour = ['#74634f', '#ad362b', '#3e665c', '#262e43', '#87382a'][i % 5]
      b.pole(x, h * 0.565, depth * 0.59, 0.023, h * 0.722, metal)
      skin(b, folded, [x, h * 0.264, depth * 0.59], [1, h * 0.48, 1], colour)
      b.pole(x, h * 0.744, depth * 0.59, 0.233, 0.056, ivory)
      b.box(x, h - 0.24, depth * 0.548, 0.107, 0.044, 0.031, brass)
    }
    return
  }
  const insert =
    shop === 8
      ? [30, 31, 29][seed % 3]
      : (
          {
            0: 10,
            1: 11,
            2: 17,

            6: 12,
            7: 19,
            20: 11,
            21: 17,

            25: 29,
            26: 30,
            27: 31,
          } as Record<number, number>
        )[shop]
  const n = Math.max(
      1,
      insert === 30 ? Math.ceil(width / h) : Math.round(width / (insert === 29 ? 2.58 : 3.32)),
    ),
    bay = width / n
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5 - n / 2) * bay
    if (insert === 30) {
      for (const k of [-1, 1])
        print(b, insert, x, h * (0.555 + k * 0.192), depth * 0.412, bay - 0.1, h * 0.378)
    } else if (insert) print(b, insert, x, h * 0.555, depth * 0.412, bay - 0.1, h * 0.775)
    else panel(b, 61 + ((i + seed) % 2), x, h * 0.555, depth * 0.412, bay - 0.1, h * 0.775)
    b.box(x - bay * 0.5, h * 0.53, depth * 0.45, 0.084, h * 0.912, 0.095, '#986b49')
  }
  for (const y of [0.27, h - 0.109]) b.box(0, y, depth * 0.455, width + 0.078, 0.091, 0.124, '#946945')
  for (let j = 0; j < Math.round(width * 2.4); j++) {
    const x = j * 0.406 - width / 2 + 0.214
    if (shop === 6 || shop === 25 || shop === 27) break
    b.box(x, h + 0.063, 0.071, 0.318, 0.126, 0.264, ['#d9bf8b', '#bc7c47', '#8f5638'][j % 3])
  }
}

const goods = ['#466460', '#b75d3c', '#d6b56d', '#a13c32', '#b28a67', '#ece0b8']
function merchandise(b: Batch, w: number, d: number, h: number, shop: number) {
  const fruit = shop === 2 || shop === 21,
    woven = shop === 5 || shop === 24
  b.box(0, (floor + h) / 2, 0, w, h - floor, d, fruit || woven ? '#a57947' : '#716358')
  b.box(0, h - 0.028, 0, w + 0.055, 0.098, d + 0.048, '#d9c096')
  if (woven) {
    for (const s of [-1, 1]) {
      const x = s * w * 0.23
      b.pole(x, h + 0.23, 0, 0.671, 0.42, '#dba962')
      for (const y of [0.041, 0.205, 0.387, 0.444]) b.pole(x, h + y, 0, 0.69, 0.026, '#855129')
      b.pole(x, h + 0.443, 0, 0.595, 0.034, '#8f6a43')
      for (const k of [-1, 1])
        rail(b, [x + k * 0.284, h + 0.42, 0], [x + k * 0.099, h + 0.738, 0], 0.04, brass)
      b.box(x, h + 0.738, 0, 0.237, 0.047, 0.045, brass)
    }
  } else {
    for (const k of [-1, 1]) {
      b.box(0, h - 0.279, d * 0.497 * k, w - 0.094, 0.35, 0.058, fruit ? '#c19151' : '#463126')
      if (fruit)
        print(b, 13, 0, h - 0.269, k * (d * 0.51 + 0.022), w * 0.561, 0.286, k === 1 ? 0 : Math.PI)
      else panel(b, 62, 0, h - 0.286, k * (d * 0.51 + 0.023), w - 0.151, 0.326, k === 1 ? 0 : Math.PI)
    }
    const count = Math.floor(w / 0.38)
    for (let i = 0; i < count; i++)
      for (let j = 0; j < 3; j++) {
        const x = w * ((i + 0.5) / count - 0.5),
          z = d * (j - 1) * 0.296
        if (fruit)
          b.sphere(x, h + 0.164, z, 0.284, 0.293, 0.28, ['#dabc3a', '#eda331', '#db952a'][(i + j) % 3])
        else {
          const height = 0.158 + 0.043 * ((j + i) % 4)
          b.box(x, h + height * 0.5, z, (w / count) * 0.872, height, 0.313, goods[(i + shop) % 6])
          if (j !== 1)
            b.box(x, h + height * 0.5, z + (j - 1) * 0.158, 0.164, height * 0.314, 0.006, ivory)
        }
      }
  }
}

// The left counter doubles as a small exhibition of analogue printing.
// These fictional prints and equipment never enter the portrait camera's sight line.
let proofs: ReturnType<typeof proofStrip> | undefined
function proofStrip() {
  const random = rng(137)
  const map = canvas(768, 290, (g) => {
    g.fillStyle = '#fff8e8'
    g.fillRect(0, 0, 768, 290)
    for (let i = 0; i < 3; i++) {
      g.save()
      g.translate(i * 256, 0)
      const backdrop = g.createRadialGradient(105, 92, 10, 128, 146, 159)
      backdrop.addColorStop(0, '#d4d2c8')
      backdrop.addColorStop(1, '#737572')
      g.fillStyle = backdrop
      g.fillRect(11, 10, 234, 254)
      g.beginPath()
      g.rect(11, 10, 234, 254)
      g.clip()
      const oval = (x: number, y: number, w: number, h: number, c: string) => {
        g.fillStyle = c
        g.beginPath()
        g.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
        g.fill()
      }
      if (i === 1) {
        for (let j = 0; j < 3; j++) {
          for (let x = 10; x < 246; x++) {
            g.fillStyle = ['#9e9e95', '#777870', '#4f4d47'][j]
            g.fillRect(x, 135 + 37 * j + 17 * Math.cos(x * 0.028 + j * 2) + random() * 6, 2, 195)
          }
        }
        for (let k = 0; k < 5; k++) {
          const w = 21 - k * 2,
            y = 166 - k * 19
          g.fillStyle = '#3a3531'
          g.fillRect(95 - w, y, w * 2, 21)
          g.beginPath()
          g.moveTo(95 - w - 13, y + 3)
          g.lineTo(95, y - 11)
          g.lineTo(95 + w + 13, y + 3)
          g.fill()
          g.fillStyle = '#cdc9b7'
          g.fillRect(92, y + 4, 6, 8)
        }
        g.fillStyle = '#413e36'
        g.fillRect(94, 54, 3, 28)
      } else {
        for (const m of [-1, 1]) {
          const x = 128 + 56 * m,
            y = 119 + 9 * m
          oval(x, y + 151, 76, 89, m < 0 ? '#30312f' : '#484946')
          oval(x, y + 64, 25, 22, '#d9d3c4')
          oval(x, y - 7, 48, 62, '#232323')
          oval(x, y + 9, 39, 49, '#d1c8b9')
          oval(x - m * 14, y - 34, 31, 13, '#2a2b28')
          for (const s of [-1, 1]) oval(x + s * 16, y + 2, 6, 3, '#272724')
          oval(x, y + 33, 11, 2, '#6b5852')
          if (m < 0) {
            g.strokeStyle = '#403c39'
            g.lineWidth = 2.7
            for (const s of [-1, 1]) {
              g.beginPath()
              g.arc(x + s * 16, y + 3, 13, 0, Math.PI * 2)
              g.stroke()
            }
            g.fillStyle = '#403c39'
            g.fillRect(x - 3, y, 6, 3)
          } else {
            oval(x + 17, y - 39, 24, 19, '#252525')
            oval(x + 36, y - 11, 14, 32, '#252525')
          }
        }
        if (i === 2) {
          oval(128, 276, 57, 62, '#a19c8c')
          oval(128, 189, 39, 42, '#2c2927')
          oval(128, 197, 32, 33, '#d7cebf')
          for (const s of [-1, 1]) oval(128 + s * 12, 197, 4, 3, '#282723')
          oval(128, 214, 7, 2, '#75625a')
        }
      }
      for (let j = 0; j < 4200; j++) {
        g.fillStyle = j % 2 ? '#ffeed729' : '#2c211a1d'
        g.fillRect(random() * 256, random() * 265, 2, 2)
      }
      g.restore()
    }
  })
  const material = new T.MeshStandardMaterial({ map, roughness: 0.77, side: T.DoubleSide })
  const prints = [0, 1, 2].map((i) => {
    const geo = new T.PlaneGeometry()
    const uv = geo.getAttribute('uv')
    for (let j = 0; j < 4; j++) uv.setX(j, (i + uv.getX(j)) / 3)
    return geo
  })
  return { material, prints }
}
function printingCounter(b: Batch, w: number, d: number, h: number) {
  const { prints, material } = (proofs ??= proofStrip())
  const black = '#242323',
    grey = '#747974'
  const x = w * 0.363,
    z = 0.062
  // Enlarger baseboard, movable carriage on the rack, negative stage,
  // focusing bellows and downward-facing lens aligned over the easel.
  b.box(x, h + 0.036, 0, 0.587, 0.057, d - 0.11, wood)
  b.box(x, h + 0.071, 0, 0.566, 0.021, d - 0.132, ivory)
  b.box(x, h + 0.684, -0.261, 0.062, 1.209, 0.071, grey)
  b.box(x, h + 0.729, -0.218, 0.024, 1.041, 0.019, black)
  for (let i = 0; i < 22; i++)
    b.box(x - 0.013, h + 0.217 + i * 0.029, -0.207, i % 5 ? 0.012 : 0.026, 0.004, 0.005, ivory)
  b.box(x, h + 0.91, -0.25, 0.119, 0.218, 0.132, black)
  b.box(x, h + 0.969, -0.116, 0.109, 0.096, 0.234, metal)
  b.pole(x + 0.101, h + 0.889, -0.249, 0.116, 0.097, brass, 0, half)
  b.pole(x, h + 1.019, z, 0.254, 0.259, metal)
  b.sphere(x, h + 1.141, z, 0.253, 0.147, 0.253, metal)
  b.pole(x, h + 1.219, z, 0.068, 0.064, black)
  for (const y of [0.887, 1.097, 1.122]) b.pole(x, h + y, z, 0.264, 0.016, black)
  b.box(x, h + 0.864, z, 0.38, 0.043, 0.302, black)
  b.box(x, h + 0.846, z, 0.443, 0.016, 0.173, '#995f3b')
  for (let j = 0; j < 6; j++)
    b.box(
      x,
      h + 0.823 - j * 0.027,
      z,
      0.195 - (j % 2) * 0.023,
      0.028,
      0.193 - (j % 2) * 0.023,
      j % 2 ? metal : black,
    )
  b.pole(x, h + 0.603, z, 0.126, 0.142, black)
  b.pole(x, h + 0.585, z, 0.139, 0.029, brass)
  b.pole(x, h + 0.523, z, 0.085, 0.025, '#363e45')
  // Hinged red safety filter parked beside the lens and a loop of flex.
  b.pole(x + 0.098, h + 0.612, z, 0.017, 0.242, black)
  b.box(x + 0.139, h + 0.495, z, 0.101, 0.014, 0.017, black)
  b.pole(x + 0.192, h + 0.495, z, 0.109, 0.018, black)
  b.pole(x + 0.192, h + 0.495, z, 0.094, 0.022, '#a81212')
  const loop = (j: number): [number, number, number] => [
    x + 0.062 * Math.sin(j * 0.263),
    h + 1.249 + 0.146 * Math.sin((j * Math.PI) / 12) - (0.072 * j) / 12,
    z - (0.33 * j) / 12,
  ]
  for (let j = 0; j < 12; j++) rail(b, loop(j), loop(j + 1), 0.013, black)
  b.box(x, h + 1.031, z + 0.129, 0.139, 0.041, 0.013, black)
  b.box(x, h + 1.031, z + 0.137, 0.092, 0.012, 0.005, brass)
  b.pole(x - 0.124, h + 0.772, z, 0.063, 0.072, grey, 0, half)
  b.box(x, h + 0.096, z, 0.401, 0.034, 0.423, metal)
  b.add(prints[0], x, h + 0.115, z, 0.283, 0.323, 1, material, -half, 0, 0, undefined, false)
  for (const s of [-1, 1]) b.box(x + s * 0.17, h + 0.12, z, 0.037, 0.014, 0.385, brass)
  // The old cash box and albums stay in place beneath this hanging line.
  const left = -w * 0.468,
    right = x - 0.369,
    back = -d * 0.396
  const point = (i: number): [number, number, number] => [
    left + ((right - left) * i) / 6,
    h + 1.08 - 0.098 * Math.sin((Math.PI * i) / 6),
    back,
  ]
  for (const post of [left, right]) {
    b.pole(post, h + 0.55, back, 0.022, 1.09, metal)
    b.pole(post, h + 0.034, back, 0.114, 0.049, metal)
    b.sphere(post, h + 1.107, back, 0.055, 0.052, 0.055, brass)
  }
  for (let i = 0; i < 6; i++) rail(b, point(i), point(i + 1), 0.009, metal)
  for (let i = 0; i < 3; i++) {
    const [px, py] = point(2 * i + 1)
    b.add(
      prints[i],
      px,
      py - 0.24,
      back + 0.024,
      0.387,
      0.439,
      1,
      material,
      -0.058,
      0,
      (i - 1) * 0.061,
      undefined,
      false,
    )
    b.box(px, py - 0.009, back + 0.015, 0.034, 0.129, 0.033, '#c5915b', -0.096)
    b.pole(px, py - 0.012, back + 0.018, 0.019, 0.041, brass, 0, half)
  }
}

function table(b: Batch, w: number, d: number, h: number, shop: number, desk: boolean) {
  for (const k of [-1, 1])
    for (const s of [-1, 1])
      b.box(k * (w * 0.5 - 0.085), h * 0.53, s * (d * 0.5 - 0.082), 0.085, h - 0.075, 0.085, wood)
  b.box(0, h - 0.077, 0, w, 0.147, d, shop === 20 ? '#965037' : '#8e623e')
  b.box(0, h - 0.016, 0, w + 0.053, 0.046, d + 0.046, desk ? '#d2bf9d' : '#b98456')
  if (desk) {
    b.box(0, (h - 0.12 + floor) / 2, 0, w - 0.121, h - 0.12 - floor, d - 0.14, wood)
    for (const k of [-1, 1])
      panel(
        b,
        54,
        0,
        h * 0.531,
        k * (d / 2 - 0.065),
        w - 0.186,
        h * 0.526,
        k === 1 ? 0 : Math.PI,
        0,
        Math.ceil(w / 1.3),
      )
    if (shop === 3 || shop === 22) {
      // A small enamel hand basin, chromium gooseneck, hairdryer and comb.
      const x = -w * 0.206
      b.sphere(x, h + 0.081, 0.035, 0.611, 0.191, 0.443, ivory)
      b.sphere(x, h + 0.149, 0.035, 0.511, 0.074, 0.361, '#a2b2b2')
      b.pole(x, h + 0.176, -0.204, 0.031, 0.347, '#b9b8ab')
      b.pole(x, h + 0.339, -0.119, 0.031, 0.188, '#b9b8ab', half)
      b.pole(x, h + 0.301, -0.031, 0.035, 0.079, '#b9b8ab')
      b.pole(w * 0.223, h + 0.218, -0.173, 0.184, 0.396, shop === 22 ? '#b26354' : metal, 0, half)
      b.pole(w * 0.223 - 0.238, h + 0.218, -0.173, 0.106, 0.129, metal, 0, half)
      b.box(w * 0.223 + 0.069, h + 0.085, -0.173, 0.072, 0.181, 0.079, metal, 0, 0, -0.215)
      b.box(w * 0.239, h + 0.023, 0.112, 0.344, 0.035, 0.031, wood)
      for (let i = 0; i < 13; i++)
        b.box(w * 0.239 + (i - 6) * 0.025, h + 0.024, 0.169, 0.009, 0.019, 0.104, wood)
      for (let i = -1; i <= 1; i++) {
        b.pole(i * 0.117, h + 0.113, -0.147, 0.099, 0.221, goods[i + 2])
        b.pole(i * 0.117, h + 0.247, -0.147, 0.051, 0.062, ivory)
      }
    } else if (shop === 6 || shop === 25 || shop === 21) {
      for (let i = -2; i <= 2; i++) {
        const x = i * 0.177
        b.pole(x, h + 0.127, 0, 0.137, 0.24, goods[(shop + i + 6) % 6])
        b.pole(x, h + 0.265, 0, 0.091, 0.052, ivory)
        b.box(x, h + 0.122, 0.063, 0.082, 0.088, 0.01, '#efdfb4')
      }
    } else if (shop === 7 || shop === 26 || shop === 28) {
      b.box(-0.41, h + 0.158, 0, 0.69, 0.305, 0.352, '#466057')
      b.pole(-0.41, h + 0.198, 0.182, 0.173, 0.063, metal, half)
      b.box(0.28, h + 0.04, 0.09, 0.48, 0.066, 0.241, '#b59552')
      for (let i = 0; i < 6; i++) b.box(0.1 + 0.064 * i, h + 0.091, 0.09, 0.022, 0.035, 0.145, metal)
      if (shop === 7) {
        const x = -w * 0.362
        b.pole(x, h + 0.046, -0.214, 0.29, 0.079, metal)
        rail(b, [x, h + 0.066, -0.214], [x - 0.09, h + 0.539, -0.238], 0.036, metal)
        rail(b, [x - 0.09, h + 0.539, -0.238], [x + 0.369, h + 0.669, -0.194], 0.036, metal)
        b.pole(x + 0.37, h + 0.618, -0.194, 0.26, 0.133, '#2f6359', 0.34)
        b.pole(x + 0.37, h + 0.546, -0.217, 0.207, 0.022, light, 0.34)
        b.box(0.749, h + 0.143, -0.019, 0.265, 0.272, 0.291, '#724944')
        for (const j of [-1, 1])
          b.box(0.749 + j * 0.087, h + 0.32, -0.02, 0.069, 0.092, 0.242, '#a5a5a2')
        b.pole(0.938, h + 0.186, -0.02, 0.058, 0.324, '#837b6d', 0, half)
        b.pole(1.083, h + 0.186, -0.02, 0.029, 0.308, metal)
      }
    } else if (shop === 5 || shop === 24) {
      for (let i = 0; i < 16; i++)
        b.box(
          -0.32,
          h + 0.027 + i * 0.004,
          (i - 7.5) * 0.028,
          1.18,
          0.009,
          0.023,
          i % 2 ? brass : '#e5c585',
          0,
          0.013 * (i - 8),
        )
      for (let i = 0; i < 7; i++) b.box(-0.43 + i * 0.078, h + 0.085, 0, 0.027, 0.012, 0.547, '#a27b42')
      b.pole(0.668, h + 0.179, -0.027, 0.224, 0.351, '#7f5031')
      for (let i = 0; i < 11; i++)
        b.box(
          0.668 + (i - 5) * 0.015,
          h + 0.478,
          -0.019,
          0.018,
          0.604,
          0.023,
          '#d9bc71',
          0,
          0,
          0.044 * (5 - i),
        )
    } else if (shop === 27) {
      for (let i = -3; i <= 3; i++)
        b.pole(0.34 * i, h + 0.154, 0, 0.292, 0.745, goods[(i + 3) % 6], half)
    } else {
      if (shop === 0) printingCounter(b, w, d, h)
      b.box(-w * 0.241, h + 0.107, -0.09, 0.485, 0.209, 0.337, '#524a42')
      b.box(-w * 0.241, h + 0.219, -0.176, 0.437, 0.173, 0.132, '#846953', -0.29)
      for (let i = 0; i < 3; i++)
        b.box(0.32, h + 0.033 + i * 0.061, 0.084, 0.487, 0.062, 0.297, goods[5 - i], 0, i * 0.095)
    }
  } else if (shop === 25) {
    b.box(0, h + 0.031, 0, 0.815, 0.066, 0.534, '#56321f')
    b.sphere(0, h + 0.209, -0.045, 0.264, 0.226, 0.25, '#8c432d')
    rail(b, [0.09, h + 0.211, -0.045], [0.195, h + 0.317, -0.045], 0.076, '#8c432d')
    b.pole(0, h + 0.336, -0.045, 0.114, 0.051, wood)
    for (const k of [-1, 1]) b.pole(k * 0.281, h + 0.126, 0.12, 0.115, 0.109, ivory)
  } else {
    for (const k of [-1, 1]) {
      b.pole(k * 0.362, h + 0.064, k * 0.123, 0.224, 0.119, ivory)
      b.pole(k * 0.362, h + 0.126, k * 0.123, 0.192, 0.011, '#be7c33')
      for (const s of [-1, 1])
        b.box(k * 0.534 + s * 0.013, h + 0.013, k * 0.115, 0.013, 0.012, 0.284, wood)
    }
    b.pole(0, h + 0.096, 0, 0.122, 0.184, '#9d3a2e')
    for (let i = 0; i < 7; i++)
      b.box(0.012 * (i - 3), h + 0.227, 0, 0.011, 0.183, 0.012, '#dfb773', 0, 0, -0.086 * (i - 3))
  }
}

// L05 records the existence of a wedding-sedan workshop, not the contents
// of the building. This miniature is an original crafts exhibit.
function sedan(b: Batch, w: number, d: number, h: number) {
  b.box(0, (h + floor) / 2, 0, w, h - floor, d, wood)
  b.box(0, h, 0, w + 0.03, 0.048, d + 0.034, brass)
  b.box(0, h + 0.111, 0, 0.77, 0.167, 0.691, '#943023')
  for (const s of [-1, 1]) {
    b.box(0, h + 0.093, 0.246 * s, w - 0.05, 0.051, 0.051, '#c09358')
    b.box(0.344 * s, h + 0.618, 0, 0.053, 0.83, 0.681, '#9f3422')
    for (const k of [-1, 1]) {
      b.box(0.352 * s, h + 0.615, 0.347 * k, 0.05, 0.883, 0.048, brass)
      b.box(0.264 * s, h + 0.653, 0.342 * k, 0.161, 0.76, 0.052, '#c53928', 0, 0, s * 0.122)
    }
    b.box(0, h + 0.26, s * 0.334, 0.741, 0.128, 0.045, '#b63126')
    b.box(0, h + 0.942, s * 0.334, 0.742, 0.078, 0.045, '#ca4532')
  }
  b.box(0, h + 0.988, 0, 0.891, 0.077, 0.809, '#943023')
  for (const s of [-1, 1])
    b.box(0.221 * s, h + 1.103, 0, 0.533, 0.068, 0.876, '#b53724', 0, 0, -s * 0.382)
  b.pole(0, h + 1.209, 0, 0.074, 0.937, brass, half)
  b.sphere(0, h + 1.28, 0, 0.114, 0.117, 0.114, brass)
}
function fit(b: Batch, p: Fitting, shop: number, index: number) {
  const { kind, w, d, h } = p
  b.ao(0, 0, w + 0.8, d + 0.89, floor + 0.005)
  switch (kind) {
    case 'shelf':
    case 'cabinet':
      cabinet(b, w, d, h, shop, index)
      break
    case 'display':
      if (shop === 24) sedan(b, w, d, h)
      else merchandise(b, w, d, h, shop)
      break
    case 'table':
    case 'desk':
      table(b, w, d, h, shop, kind === 'desk')
      break
    case 'lamp':
      b.pole(0, 0.176, 0, 0.392, 0.061, metal)
      b.pole(0, 0.996, 0, 0.044, 1.688, metal)
      b.pole(0, 1.872, 0, 0.412, 0.489, metal, half + 0.24)
      b.pole(0, 1.933, 0.24, 0.364, 0.034, light, half + 0.24)
      break
    case 'camera':
      studio(b, 0, 0)
      break
    case 'stool':
      b.pole(0, h - 0.04, 0, 0.479, 0.081, '#773229')
      b.pole(0, h * 0.57, 0, 0.093, h - 0.12, metal)
      b.pole(0, 0.184, 0, 0.37, 0.082, metal)
      break
    case 'seat':
      b.pole(0, floor + 0.008, 0, 1.268, 0.011, '#4d4d45')
      b.pole(0, floor + 0.017, 0, 1.172, 0.01, '#5f625b')
      b.pole(0, 0.21, 0, 0.654, 0.139, metal)
      b.pole(0, 0.42, 0, 0.14, 0.37, '#a69d86')
      b.box(0, 0.678, 0, 0.702, 0.19, 0.661, '#7e3529')
      b.box(0, 0.964, 0.292, 0.676, 0.567, 0.126, '#76372b', 0.145)
      for (const k of [-1, 1]) {
        b.box(k * 0.376, 0.905, 0.02, 0.076, 0.093, 0.58, wood)
        b.box(k * 0.342, 0.81, 0.011, 0.038, 0.19, 0.072, '#928d7e')
        rail(b, [k * 0.23, 0.654, -0.194], [k * 0.23, 0.403, -0.49], 0.037, metal)
      }
      b.box(0, 0.414, -0.476, 0.52, 0.057, 0.154, metal)
      b.box(0, 1.288, 0.336, 0.074, 0.245, 0.041, '#9b9b95')
      b.box(0, 1.438, 0.339, 0.332, 0.144, 0.118, shop === 3 ? '#893828' : '#413939')
      b.box(0, 1.192, 0.376, 0.481, 0.211, 0.06, '#efe4c9', 0.13)
      break
    case 'bench':
      for (const s of [-1, 1]) b.box(s * (w * 0.5 - 0.2), h * 0.55, 0, 0.097, h - 0.11, d * 0.716, wood)
      b.box(0, h - 0.052, 0, w, 0.105, d, '#935932')
      if (d > 0.4) b.box(0, h + 0.19, -d * 0.42, w, 0.51, 0.101, '#7f3727', -0.117)
  }
}

function photoWall(b: Batch, w: number, d: number) {
  const end = d / 2
  b.box(0, 1.863, -end + 0.287, 5.29, 2.972, 0.1, wood)
  print(b, 16, 0, 1.881, -end + 0.347, 5.126, 2.812)
  for (const k of [-1, 1]) {
    const x = k * (w * 0.5 - 0.268)
    b.box(x, 1.867, -0.768, 0.076, 2.201, d * 0.578, wood)
    print(b, 10, x - 0.047 * k, 1.87, -0.768, d * 0.559, 2.098, -k * half)
    for (let j = 0; j < 10; j++) {
      const xx = k * (2.257 + j * 0.081)
      b.pole(
        xx,
        1.778,
        -end + 0.537 + Math.sin(j * 2.613) * 0.081,
        0.172,
        3.198,
        j % 2 ? '#852722' : '#af3727',
      )
    }
    b.box(k * 2.637, 1.48, -end + 0.541, 0.987, 0.122, 0.414, brass)
    b.box(k * 1.21, 3.287, -end + 0.501, 2.472, 0.172, 0.211, red)
    for (let j = -1; j <= 1; j++)
      b.box(x - 0.056 * k, 1.877, -0.768 + j * d * 0.14, 0.021, 2.129, 0.042, brass)
    b.box(x - 0.056 * k, 1.877, -0.768, 0.024, 0.047, d * 0.561, brass)
  }
  // A cable release hangs beside the old camera.
  for (let j = 0; j < 8; j++) {
    const t = (i: number): [number, number, number] => [
      -1.05 + i * 0.052,
      1.495 - 0.402 * Math.sin((i * Math.PI) / 8) - 0.049 * i,
      0.14 + i * 0.051,
    ]
    rail(b, t(j), t(j + 1), 0.014, metal)
  }
}

// Shared floor finishes bake a little contact shade at skirtings. Avoid
// spawning a light or allocating an individual texture for every room.
const finishes = new Map<boolean, T.MeshStandardMaterial>()
function floorFinish(boards: boolean) {
  const existing = finishes.get(boards)
  if (existing) return existing
  const n = 512,
    r = rng(8463)
  const map = canvas(n, n, (g) => {
    const nx = boards ? 38 : 16,
      ny = boards ? 5 : 16
    g.fillStyle = boards ? '#533828' : '#826d59'
    g.fillRect(0, 0, n, n)
    for (let i = 0; i < nx; i++)
      for (let j = -1; j <= ny; j++) {
        const x = (i * n) / nx,
          y = ((j + (boards ? (i % 3) / 3 : 0)) * n) / ny
        g.fillStyle = boards
          ? ['#b8895d', '#a97d52', '#bd9166'][Math.floor(r() * 3)]
          : ['#ccbc9e', '#c2b699', '#d4c6af'][Math.floor(r() * 3)]
        g.fillRect(x + 0.48, y + 0.44, n / nx - 0.8, n / ny - 0.81)
        if (!boards) {
          g.fillStyle = '#94664b'
          g.fillRect(x - 1.46, y - 1.46, 3, 3)
        }
      }
    for (let j = 0; j < 34000; j++) {
      g.fillStyle = j % 2 ? '#2e211114' : '#f8ede124'
      g.fillRect(r() * n, r() * n, 1 + r() * 1.6, boards ? 1 + r() * 14 : 1.15)
    }
    const edge = g.createLinearGradient(0, 0, n, 0)
    for (const [t, ink] of [
      [0, '#291d13bf'],
      [0.104, '#291d1300'],
      [0.896, '#291d1300'],
      [1, '#291d13bf'],
    ] as const)
      edge.addColorStop(t, ink)
    for (let i = 0; i < 2; i++) {
      g.fillStyle = edge
      g.fillRect(0, 0, n, n)
      g.translate(n, 0)
      g.rotate(half)
    }
  })
  const m = new T.MeshStandardMaterial({
    map,
    roughness: 0.79,
    emissiveMap: map,
    emissive: '#ffc891',
    emissiveIntensity: 0.112,
  })
  finishes.set(boards, m)
  return m
}

export function shopRoom(b: Batch, w: number, d: number, h: number, shop: number) {
  const base = b.parent.clone(),
    end = d / 2
  const { parts, sill, cut, doorX, doorZ, gap } = plan(w, d, h, shop)
  if (!cut) {
    b.ground(0, floor, 0, w, d, floorFinish([0, 2, 6, 24, 25, 27].includes(shop)))
    b.box(0, sill - 0.134, 0, w, 0.27, d, '#d9c7ab')
  } else {
    b.ground(-cut / 2, floor, 0, w - cut, d, tile)
    b.ground((w - cut) / 2, floor, -cut / 2, cut, d - cut, tile)
    transform(b, base, doorX, doorZ, diagonal)
    // The rotated rectangle overlaps the other two slabs, so inset their shared finish.
    b.ground(0, floor + 0.002, (-cut * Math.SQRT1_2) / 2, cut * Math.SQRT2, cut * Math.SQRT1_2, tile)
  }
  transform(b, base, doorX, doorZ, cut ? diagonal : 0)
  openPlaque(b, gap, !!cut)
  const trim = shop === 8 ? '#8a6350' : shop === 3 || shop === 22 ? '#57726c' : '#805239'
  let cabinets = 0
  for (const p of parts) {
    if (p.kind === 'rail') continue
    transform(b, base, p.x, p.z, p.angle)
    if (p.kind === 'wall' || p.kind === 'jamb') {
      b.box(0, sill / 2, 0, p.w, sill, p.d, plaster(), 0, 0, 0, '#dfd4ba')
      b.box(0, 0.59, 0, p.w + 0.025, 0.91, p.d + 0.025, trim)
      b.box(0, 1.071, 0, p.w + 0.081, 0.075, p.d + 0.082, '#563b2c')
    } else if (p.kind === 'showcase') {
      b.box(0, 1.597, -0.899, p.w, 2.707, 0.112, '#4a3428')
      // The same opening is visible from inside, including the reverse of each display.
      b.box(0, 1.603, -0.964, p.w - 0.183, 2.371, 0.046, trim)
      if (shop !== 0) panel(b, 54, 0, 1.63, -0.991, p.w - 0.26, 2.12, Math.PI, 0, Math.ceil(p.w / 1.3))
      else print(b, p.x < 0 ? 16 : 10, 0, 1.645, -0.992, p.w - 0.308, 2.082, Math.PI)
      b.box(-Math.sign(p.x) * p.w * 0.5, 1.58, 0, 0.092, 2.744, p.d, wood)
    } else {
      if (p.kind === 'camera') transform(b, base, p.x, p.z, studioAngle(d))
      if (p.kind === 'lamp') transform(b, base, p.x, p.z, -Math.sign(p.x) * 0.48)
      fit(b, p, shop, cabinets)
      if (p.kind === 'shelf') cabinets++
    }
  }
  b.parent.copy(base)
  const cap = cut ? sill : sill - 0.26
  const upper = cut ? departmentLayout(w, d, h) : undefined
  if (cut && !upper) {
    // Two surfaces follow the uncut sides. The diagonal slab is behind the entrance.
    b.box(-cut / 2, cap - 0.018, 0, w - cut, 0.052, d, ivory)
    b.box((w - cut) / 2, cap - 0.018, -cut / 2, cut, 0.052, d - cut, ivory)
    transform(b, base, doorX, doorZ, diagonal)
    b.box(0, cap - 0.011, (-cut * Math.SQRT1_2) / 2, cut * Math.SQRT2, 0.051, cut * Math.SQRT1_2, ivory)
    b.parent.copy(base)
  }
  if (!upper)
    for (const i of [-1, 0, 1]) {
      const x = i * w * 0.241
      const len = cut && i === 1 ? d - cut : d - 0.41
      b.box(x, cap - 0.031, cut && i === 1 ? -cut / 2 : 0, 0.083, 0.099, len, trim)
    }
  if (!upper)
    for (const k of [-1, 1]) {
      const z = k * d * 0.229 - 0.589
      b.box(0, cap - 0.065, z, w - 0.3, 0.163, 0.226, trim)
      for (const s of [-1, 1]) {
        const x = s * w * 0.225
        b.pole(x, cap - 0.197, z, 0.019, 0.354, metal)
        b.pole(x, cap - 0.39, z, 0.318, 0.084, trim)
        b.sphere(x, cap - 0.444, z, 0.233, 0.171, 0.233, light)
      }
    }
  if (shop === 5 || shop === 24) {
    for (const k of [-1, 1]) {
      transform(b, base, (k * w) / 2, -d * 0.255, -k * half)
      for (let i = 0; i < 8; i++) {
        const y = 1.203 + i * 0.144
        b.pole(0, y, 0.296, 0.108, d * 0.309 + i * 0.044, i % 2 ? '#c8a359' : '#af8240', 0, half)
        for (const s of [-1, 1]) b.pole(0.11 * d * s, y, 0.296, 0.128, 0.039, wood, 0, half)
      }
      for (const s of [-1, 1]) {
        b.box(0.127 * d * s, 1.709, 0.392, 0.068, 1.344, 0.059, wood)
        b.box(0.127 * d * s, 1.088, 0.333, 0.073, 0.091, 0.232, wood)
      }
    }
    b.parent.copy(base)
  }
  if (shop === 7) {
    transform(b, base, -w / 2, -d * 0.221, half)
    b.box(0, 1.93, 0.278, 2.665, 1.577, 0.119, wood)
    print(b, 19, 0, 1.943, 0.346, 2.559, 1.454)
    transform(b, base, w / 2, -d * 0.182, -half)
    wallFan(b)
    b.box(0, 1.688, 0.297, 2.397, 0.157, 0.138, '#795138')
    for (let i = -4; i <= 4; i++) {
      b.box(i * 0.248, 1.761, 0.365, 0.051, 0.694, 0.029, '#aba997')
      b.pole(i * 0.248, 1.399, 0.352, 0.099, 0.291, i % 2 ? '#2d6e62' : '#a34423')
    }
    b.parent.copy(base)
  }
  if (shop === 0) photoWall(b, w, d)
  if (shop === 3 || shop === 22) {
    barberWall(b, w, d, shop === 22)
    for (const k of [-1, 1]) {
      if (shop === 22) transform(b, base, -w / 2, -0.9 + k * d * 0.175, half)
      else transform(b, base, k * w * 0.236, -end)
      const size = shop === 22 ? d * 0.249 : w * 0.294
      b.box(0, 1.963, 0.271, size, 1.882, 0.104, wood)
      panel(b, 42, 0, 1.961, 0.329, size - 0.088, 1.774)
      b.box(0, 2.929, 0.42, size * 0.802, 0.049, 0.138, light)
      for (const s of [-1, 1]) b.box(s * (size / 2 - 0.132), 1.985, 0.35, 0.048, 1.54, 0.044, '#cfab73')
    }
    b.parent.copy(base)
  }
  if (shop === 1 || shop === 20 || shop === 22 || shop === 25) {
    const side = shop === 1 || shop === 25 ? -1 : 1
    const rear = shop === 22
    if (rear) transform(b, base, 0, -end)
    else transform(b, base, side * w * 0.5, -0.71, -side * half)
    b.box(0, 2.028, 0.276, 3.425, 1.823, 0.089, wood)
    print(b, rear ? 10 : 16, 0, 2.029, 0.329, 3.33, 1.72)
    b.parent.copy(base)
  }
  if (!upper && shop !== 0 && shop !== 3 && shop !== 22) {
    b.box(0, 2.883, -end + 0.289, Math.min(4.36, w * 0.5), 0.729, 0.136, wood)
    print(b, shop, 0, 2.884, -end + 0.365, Math.min(4.23, w * 0.47), 0.652)
  }
}
