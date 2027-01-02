import type { Batch } from '../world/batch'
import { panel, runoff } from './facadeAtlas'

// Details stay within the shop reveal or above the sign band. Reuse the
// instanced box, tube and sphere bins of the surrounding street block.
const alloy = '#acb5b4',
  iron = '#474d4b',
  dark = '#343f42'
const cloth = ['#aabdc4', '#b95a45', '#e4decd', '#506282', '#d8a256', '#83a59c', '#eee6d8']

export function laundry(b: Batch, x: number, y: number, z: number, w: number, seed: number) {
  const span = Math.min(w - 0.08, 2.45)
  for (const s of [-1, 1]) {
    const u = x + s * (span / 2 - 0.09)
    b.box(u, y, z + 0.385, 0.035, 0.04, 0.78, iron)
    b.box(u, y - 0.144, z + 0.366, 0.027, 0.031, 0.713, alloy, -0.42)
  }
  b.box(x, y, z + 0.691, span, 0.028, 0.033, alloy)
  const count = Math.min(3, Math.floor(span / 0.58))
  for (let j = 0; j < count; j++) {
    const u = x + 0.597 * (j - (count - 1) / 2)
    const color = cloth[(seed + 3 * j) % cloth.length]
    if ((j + seed) % 3 === 1) {
      // Cotton bath towel folded over the rail.
      b.box(u, y - 0.341, z + 0.693, 0.456, 0.724, 0.052, color)
      for (const dh of [0.057, 0.113])
        b.box(u, y - 0.703 + dh, z + 0.721, 0.456, 0.024, 0.009, '#e0d4b5')
      continue
    }
    b.box(u, y - 0.064, z + 0.699, 0.013, 0.164, 0.017, iron)
    const pants = (j + seed) % 5 === 2
    if (pants) {
      b.box(u, y - 0.195, z + 0.699, 0.392, 0.146, 0.047, '#3a4e62')
      for (const s of [-1, 1])
        b.box(
          u + s * 0.109,
          y - 0.601,
          z + 0.699,
          0.177,
          0.726,
          0.042,
          '#394657',
          0.025 * s,
          0,
          0.039 * s,
        )
    } else {
      b.box(u, y - 0.481, z + 0.702, 0.377, 0.59, 0.044, color, 0, 0.03, 0.016)
      for (const s of [-1, 1])
        b.box(u + s * 0.19, y - 0.288, z + 0.699, 0.157, 0.225, 0.047, color, 0, 0, 0.48 * s)
      b.box(u, y - 0.176, z + 0.704, 0.138, 0.045, 0.048, '#ded9c9')
      b.box(u - 0.088, y - 0.508, z + 0.725, 0.027, 0.512, 0.006, color, 0, 0, 0.08)
    }
  }
}

export function flowerBox(b: Batch, x: number, y: number, z: number, width: number, seed: number) {
  const w = Math.min(1.22, width * 0.75)
  b.box(x, y + 0.089, z, w, 0.18, 0.248, '#8b5438')
  b.box(x, y + 0.16, z, w + 0.045, 0.049, 0.28, '#b97d55')
  b.box(x, y + 0.183, z, w - 0.056, 0.012, 0.206, '#473b30')
  for (let k = -2; k <= 2; k++) {
    const u = x + k * w * 0.194
    const dh = 0.078 * Math.sin(seed + k * 1.67)
    const green = ['#3b5731', '#598032', '#668747', '#35563a'][(k + 2 + seed) % 4]
    b.sphere(u, y + 0.25 + dh, z + 0.019, w * 0.289, 0.266 + dh, 0.324, green)
    if (k % 2)
      b.sphere(u, y + 0.346 + dh, z + 0.111, 0.133, 0.126, 0.123, seed % 2 ? '#d45853' : '#eec079')
  }
}

// P02 shows weathered undersides, steel security cages and glazed-in bays,
// each with a different infill. Vary sash and railing by apartment.
export function cage(
  b: Batch,
  x: number,
  y: number,
  z: number,
  width: number,
  h: number,
  plants: boolean,
) {
  const w = width + 0.071
  const mt = plants ? '#809088' : '#868b88'
  const lo = y - h * 0.5
  const depth = 0.381
  b.box(x, lo - 0.044, z + 0.201, w + 0.061, 0.068, depth, '#85847b')
  b.box(x, y + h * 0.5 + 0.038, z + 0.21, w + 0.088, 0.063, depth + 0.088, '#53727b', 0.096)
  for (const s of [-1, 1]) {
    b.box(x + s * w * 0.5, y, z + 0.38, 0.038, h, 0.041, iron)
    b.box(x + s * w * 0.5, y - 0.06, z + 0.236, 0.023, 0.028, 0.304, mt)
  }
  for (let i = 0; i < 3; i++) b.box(x, lo + h * (0.023 + i * 0.471), z + 0.389, w, 0.028, 0.028, mt)
  const n = Math.max(4, Math.round(w / 0.16))
  for (let j = 1; j < n; j++) b.box(x + w * (j / n - 0.5), y, z + 0.391, 0.018, h, 0.017, mt)
  if (plants) flowerBox(b, x, lo, z + 0.229, w, 3)
}

// Lightbox on a projecting bracket so each shop can be read while walking
// along the street. The lower edge clears the pavement by over 2.3 m.
export function blade(b: Batch, x: number, z: number, h: number, label: number) {
  b.box(x, h, z + 0.24, 0.065, 0.079, 0.471, iron)
  b.box(x, h, z + 0.911, 0.175, 0.429, 1.294, dark)
  for (const side of [-1, 1]) {
    panel(b, label, x + 0.091 * side, h, z + 0.911, 1.229, 0.394, (side * Math.PI) / 2)
    b.box(x, h + side * 0.213, z + 0.144, 0.081, 0.045, 0.301, iron)
  }
}

export function serviceWall(b: Batch, x: number, d: number, base: number, side: number, seed: number) {
  // The ends of the rows face the junction. Fit a ground-level service door,
  // louvred frieze and street-facing display instead of a bare extruded wall.
  const u = -d * 0.158
  const face = (side * Math.PI) / 2
  const edge = x + side * 0.071
  b.box(edge, 1.39, u, 0.137, 2.501, 1.856, iron)
  panel(b, 50, edge + side * 0.072, 1.355, u, 1.728, 2.303, face)
  b.box(edge, 2.675, u, 0.269, 0.144, 2.071, '#646b6d')
  const width = d * 0.298
  const p = d * 0.152
  b.box(edge, 1.716, p, 0.116, 1.669, width + 0.151, dark)
  const id = [34, 35, 38, 61, 43, 41][seed % 6]
  panel(b, id, edge + side * 0.064, 1.724, p, width, 1.536, face, 0, 2)
  b.box(edge, 1.716, p, 0.186, 1.657, 0.075, alloy)
  b.box(edge, 0.86, p, 0.297, 0.144, width + 0.249, '#9a9485')
  b.box(edge, base - 0.18, -0.811, 0.188, 0.288, d - 1.647, '#736d65')
}

export function bay(b: Batch, x: number, y: number, z: number, width: number, seed: number) {
  b.box(x, y - 0.305, z + 0.039, width + 0.065, 0.439, 0.13, seed % 2 ? '#96abac' : '#d9d4c5')
  b.box(x, y - 0.085, z + 0.122, width + 0.101, 0.078, 0.152, '#627174')
  runoff(b, x, y - 0.546, z + 0.009, width, 0.485)
  for (const s of [-1, 1]) b.box(x + width * 0.479 * s, y + 0.119, z + 0.081, 0.056, 1.24, 0.079, alloy)
}
