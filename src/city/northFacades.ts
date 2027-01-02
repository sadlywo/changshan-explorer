import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, rng } from '../world/materials'
import { rail, surface, tau } from './landmarkShapes'

const half = Math.PI / 2,
  timber = '#55352b',
  shade = '#37281f',
  stone = '#9b9789',
  lime = '#e1dcd2',
  slate = '#515a5e'
// Two independent maps keep the weathering continuous across plank seams
// and the lettering in register with each individual shop.
function patina(brick: boolean) {
  const map = canvas(768, 1024, (g) => {
    const r = rng(brick ? 741 : 742)
    g.fillStyle = brick ? '#83796b' : '#8b5c44'
    g.fillRect(0, 0, 768, 1024)
    if (brick) {
      for (let j = 0; j < 26; j++)
        for (let i = -1; i < 6; i++) {
          const x = 136 * i + (j % 2) * 68,
            y = j * 41
          const c = 107 + r() * 66
          g.fillStyle = 'rgb(' + c + ',' + c * 0.942 + ',' + c * 0.86 + ')'
          g.fillRect(x + 1, y + 1, 134, 39)
          g.fillStyle = '#e1d8be83'
          g.fillRect(x + 3, y + 1, 131, 2)
        }
      for (let j = 0; j < 104; j++) {
        const x = r() * 768,
          y = 90 + r() * 851
        g.fillStyle = j % 4 ? '#cfc1a564' : '#e7e0cc8c'
        for (let i = 0; i < 21; i++) {
          g.beginPath()
          g.arc(x + r() * 152 - 76, y + r() * 133 - 64, r() * 51, 0, tau)
          g.fill()
        }
      }
      for (let j = 0; j < 13; j++) {
        let x = r() * 768,
          y = r() * 994
        g.beginPath()
        g.moveTo(x, y)
        for (let i = 0; i < 16; i++) g.lineTo((x += r() * 17 - 7), (y += r() * 19))
        g.strokeStyle = '#3a352e5a'
        g.lineWidth = r() * 3
        g.stroke()
      }
    } else {
      for (let i = 0; i < 665; i++) {
        const x = r() * 768,
          y = r() * 1122 - 78
        const width = 0.25 + Math.pow(r(), 3) * 10
        g.lineWidth = width
        g.strokeStyle = r() > 0.5 ? '#38251623' : '#ffc58729'
        g.beginPath()
        g.moveTo(x, y)
        g.bezierCurveTo(x + 21 * r() - 8, y + 135, x - 21 * r() + 9, y + 221, x + 1, y + 566)
        g.stroke()
      }
      for (let i = 0; i < 8; i++) {
        const x = r() * 768,
          y = r() * 936
        for (let j = 1; j < 8; j++) {
          g.strokeStyle = '#2c211b31'
          g.beginPath()
          g.ellipse(x, y, j * 1.67, j * 4.16, 0, 0, tau)
          g.stroke()
        }
      }
    }
    const dim = g.createLinearGradient(0, 0, 0, 1024)
    dim.addColorStop(0, '#1d171577')
    dim.addColorStop(0.209, '#27171004')
    dim.addColorStop(0.7, '#4b3a3108')
    dim.addColorStop(1, '#2d261fb8')
    g.fillStyle = dim
    g.fillRect(0, 0, 768, 1024)
    for (let i = 0; i < 1270; i++) {
      const x = r() * 768,
        y = r() > 0.51 ? 0 : 1024
      g.fillStyle = i % 2 ? '#312a1a25' : '#efdbc51f'
      g.fillRect(x, y, r() * 6, (y === 0 ? 1 : -1) * r() ** 3 * 257)
    }
    const data = g.getImageData(0, 0, 768, 1024)
    for (let i = 0; i < data.data.length; i += 4) {
      const d = (r() + r() - 1) * (brick ? 46 : 27)
      for (let j = 0; j < 3; j++) data.data[i + j] += d
    }
    g.putImageData(data, 0, 0)
  })
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: brick ? 0.071 : 0.017,
    roughness: 0.91,
  })
}
const aged = patina(true),
  boards = patina(false)
function dryLettering(text: string, horizontal = false) {
  const w = horizontal ? 768 : 148,
    h = horizontal ? 185 : 624
  const map = canvas(w, h, (g) => {
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.font = 'bold ' + (horizontal ? 131 : 112) + 'px KaiTi,serif'
    g.fillStyle = '#f5f1ef'
    Array.from(text).forEach((s, i) => {
      if (horizontal) g.fillText(s, (w * (i + 0.5)) / text.length, 83, 143)
      else g.fillText(s, 74, (h * (i + 0.5)) / text.length, 130)
    })
  })
  return new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#dfdcdd',
    emissiveIntensity: 0.21,
    alphaTest: 0.31,
  })
}
const signs = ['中医文创馆', '济时造物局'].map((t) => dryLettering(t, true))
const copy = [
  ['中医文创', '养生茶饮', '创意手作', '养生零食'],
  ['中医文化', '不时不食', '食养身心', '药食同源'],
].map((lines) => lines.map((t) => dryLettering(t)))
const lanternGlow = new T.MeshStandardMaterial({
  color: '#f5b259',
  emissive: '#f69935',
  emissiveIntensity: 0.53,
})

// Concave pan tiles alternate with rounded cover tiles. The lip is rolled
// underneath instead of reading as a flat ribbon across the end grain.
function eave(
  b: Batch,
  x: number,
  y: number,
  z: number,
  length: number,
  reach: number,
  pitch: number,
  scale = 0.283,
) {
  const n = Math.round(length / scale),
    size = length / n
  const roll = surface('north-pan', 11, 3, (u, t) => {
    const a = Math.PI * (u - 0.5)
    return [t - 1, 0.091 - 0.101 * Math.cos(a), 0.5 * Math.sin(a)]
  })
  const lip = surface('north-roll', 14, 4, (u, t) => {
    const a = Math.PI * (u - 0.5)
    return [0.042 * Math.sin(t * Math.PI), 0.091 - 0.101 * Math.cos(a) - 0.039 * t, 0.5 * Math.sin(a)]
  })
  const top = surface('north-cover', 12, 4, (u, t) => {
    const a = Math.PI * (u - 0.5)
    return [t - 1, 0.097 + 0.047 * Math.cos(a), 0.172 * Math.sin(a)]
  })
  for (let i = 0; i < n; i++) {
    const v = z + size * (i + 0.5) - length / 2
    const col = ['#69747c', '#687478', '#606c73', '#636b70'][i % 4]
    // Skin uses a fixed local axis. Tip the roof assembly, not the world.
    const draw = (geo: T.BufferGeometry, v: number, depth: number, m: string) => {
      b.add(geo, x, y, v, depth, 1, size, roofClay, 0, 0, -pitch, new T.Color(m))
    }
    draw(roll, v, reach, col)
    draw(lip, v, 0.969, '#899195')
    draw(top, v - size / 2, reach, slate)
    b.pole(x + 0.012, y + 0.093, v - size / 2, 0.099, 0.064, col, 0, half)
    b.pole(x + 0.051, y + 0.093, v - size / 2, 0.067, 0.01, '#444e54', 0, half)
  }
  b.box(
    x - reach / 2,
    y + 0.5 * reach * Math.sin(pitch) - 0.045,
    z,
    reach,
    0.121,
    length + 0.013,
    shade,
    0,
    0,
    -pitch,
  )
}
const roofClay = new T.MeshStandardMaterial({ roughness: 0.89, side: T.DoubleSide })
function wingLamp(b: Batch, x: number, z: number, y: number) {
  b.box(x - 0.127, y + 0.241, z, 0.31, 0.04, 0.044, shade)
  b.pole(x, y + 0.196, z, 0.023, 0.11, timber)
  b.pole(x, y, z, 0.194, 0.276, lanternGlow)
  for (const s of [-1, 1]) b.pole(x, y + s * 0.137, z, 0.232, 0.039, shade)
  for (let i = 0; i < 6; i++)
    b.pole(x + 0.1 * Math.cos((i * tau) / 6), y, z + 0.1 * Math.sin((i * tau) / 6), 0.018, 0.268, shade)
  b.pole(x, y - 0.173, z, 0.059, 0.054, timber)
}
function archCrown(b: Batch, s: number) {
  const z = 1.821 * s
  b.box(-4.751, 2.192, z, 0.638, 4.032, 0.512, aged)
  b.box(-4.713, 4.08, z, 0.678, 0.134, 0.623, aged)
  b.box(-4.713, 4.163, z, 0.721, 0.068, 0.686, stone)
  b.box(-4.685, 4.238, z, 0.759, 0.121, 0.731, lime)
  for (const side of [-1, 1]) {
    const t = z + side * 0.183
    b.box(-4.708, 4.361, t, 0.763, 0.084, 0.448, slate, -side * 0.274)
    b.box(-4.693, 4.318, t, 0.783, 0.046, 0.444, lime, -side * 0.274)
  }
  b.box(-4.729, 4.579, z, 0.461, 0.408, 0.251, lime)
  b.box(-4.712, 4.801, z, 0.494, 0.045, 0.302, '#363e41')
  b.box(-4.686, 3.604, z, 0.758, 0.072, 0.526, s > 0 ? '#496179' : '#6e4540')
  for (let j = 0; j < 3; j++)
    b.box(
      -4.749,
      0.265 + j * 0.109,
      z,
      0.704,
      0.103,
      0.55,
      aged,
      0,
      0,
      0,
      j === 2 ? '#d8d0c4' : '#b7b9ae',
    )
}
export function lintel(b: Batch) {
  for (const s of [-1, 1]) {
    archCrown(b, s)
    // Sandstone jambs have individual joints, water marks and a darker foot.
    b.box(-4.795, 2.039, s * 1.376, 0.446, 3.775, 0.965, aged, 0, 0, 0, '#e8d6b5')
    for (let k = 0; k < 5; k++)
      b.box(
        -4.759,
        0.39 + 0.372 * k,
        s * 0.99,
        0.557,
        0.369,
        0.142,
        aged,
        0,
        0,
        0,
        k ? '#c9c1b2' : '#818172',
      )
    b.box(-4.748, 2.1, s * 0.993, 0.571, 0.126, 0.179, aged)
    b.box(-4.734, 1.182, s * 0.912, 0.536, 1.921, 0.047, aged, 0, 0, 0, '#cebfa9')
    b.box(-4.613, 0.25, s * 1.242, 0.398, 0.089, 0.541, stone)
  }
  const ring = surface('north-clinic-arch', 6, 1, (u, t) => {
    const a = ((u - 0.5) * Math.PI) / 19.25,
      r = 0.914 + t * 0.148
    return [0, r * Math.cos(a), r * Math.sin(a)]
  })
  for (let i = -9; i <= 9; i++) {
    const a = (i * Math.PI) / 19,
      v = Math.sin(a) * 0.983,
      y = 2.126 + Math.cos(a) * 0.974
    b.box(-4.795, (y + 3.961) / 2, v, 0.449, 3.961 - y, 0.177, aged)
    b.box(-4.781, y, v, 0.582, 0.162, 0.168, i % 2 ? '#887c6f' : '#827c71', a)
    b.add(ring, -4.476, 2.126, 0, 1, 1, 1, aged, a, 0, 0, new T.Color(i % 2 ? '#d4c4ae' : '#c8c3b0'))
  }
  // Upper parapet and the second short cap visible behind the red lintel.
  b.box(-4.857, 4.017, 0, 0.288, 0.54, 3.462, aged)
  b.box(-4.575, 4.043, 0, 0.293, 0.268, 3.315, aged)
  b.box(-4.421, 4.114, 0, 0.049, 0.085, 3.34, slate)
  b.box(-4.776, 3.819, 0, 0.82, 0.163, 3.411, timber)
  eave(b, -4.144, 3.865, 0, 3.344, 1.221, 0.126, 0.327)
  eave(b, -4.392, 4.164, 0, 3.315, 1.012, 0.095, 0.326)
  for (let j = -4; j <= 4; j++) b.box(-4.351, 3.799, j * 0.325, 0.281, 0.171, 0.074, timber)
  // Concentric folds of the red fabric rosette over the plaque.
  const fold = surface('north-clinic-fabric', 104, 6, (u, t) => {
    const a = tau * u,
      pleat = Math.sin(13 * a + t * 0.71),
      r = (0.042 + 0.119 * t) * (1 + 0.086 * pleat)
    return [0.077 * t + 0.024 * pleat, r * Math.sin(a), r * Math.cos(a)]
  })
  for (let j = 0; j < 4; j++) {
    const r = 1 - j * 0.212
    b.add(
      fold,
      -4.217 + j * 0.021,
      3.698,
      0,
      1,
      r,
      r,
      roofClay,
      j * 0.224,
      0,
      0,
      new T.Color(j % 2 ? '#fa271e' : '#da1713'),
    )
  }
  b.sphere(-4.288, 3.698, 0, 0.282, 0.269, 0.269, '#af1b15')
  b.sphere(-4.086, 3.698, 0, 0.107, 0.075, 0.076, '#d5231d')
  // Small white housing and elbow on the left pier.
  rail(b, [-4.492, 3.034, 1.512], [-4.274, 3.143, 1.52], 0.047, stone)
  b.box(-4.193, 3.158, 1.513, 0.245, 0.114, 0.118, '#d1d4ce', 0, 0.253, -0.254)
  b.box(-4.073, 3.125, 1.481, 0.021, 0.087, 0.089, '#282b2b', 0, 0.253, -0.254)
  b.pole(-4.054, 3.123, 1.479, 0.047, 0.022, '#414a55', 0, half)
  rail(b, [-4.521, 3, 1.505], [-4.532, 3.782, 1.507], 0.015, '#433b37')
}

export function laneWall(b: Batch) {
  b.box(-9.977, 2.331, 0.024, 0.229, 4.353, 3.809, aged, 0, 0, 0, '#bfc7cc')
  const center = -0.663,
    height = 2.111
  b.box(-9.771, height, center, 0.179, 1.371, 1.211, '#211d1b')
  for (const s of [-1, 1]) {
    b.box(-9.683, height, center + s * 0.62, 0.138, 1.47, 0.146, aged)
    b.box(-9.657, height + s * 0.712, center, 0.156, 0.127, 1.373, aged)
    b.box(-7.442, 2.067, s * 1.85, 4.927, 3.747, 0.16, aged, 0, 0, 0, '#a0a6a3')
  }
  for (let i = -3; i <= 3; i++) {
    b.box(-9.677, height, center + i * 0.147, 0.077, 1.327, 0.031, shade)
    b.box(-9.672, height + i * 0.157, center, 0.063, 0.038, 1.106, shade)
  }
  b.box(-9.612, height - 0.745, center, 0.277, 0.136, 1.411, stone)
  b.box(-9.824, 0.817, 0.019, 0.103, 1.197, 3.581, aged, 0, 0, 0, '#a1a6aa')
  b.box(-9.771, 0.297, 0.019, 0.076, 0.148, 3.529, aged, 0, 0, 0, '#535349')
  b.pole(-9.67, 2.192, 1.388, 0.105, 3.894, '#653c33')
  rail(b, [-9.67, 4.14, 1.388], [-10.219, 4.18, 1.388], 0.111, '#653c33')
  for (const y of [0.482, 1.632, 3.671]) {
    b.box(-9.757, y, 1.388, 0.269, 0.066, 0.122, '#454443')
    b.pole(-9.67, y, 1.388, 0.131, 0.094, '#5b5850')
  }
  b.ground(-7.423, 0.238, 0, 4.851, 3.54, '#44433e')
  for (let k = 0; k < 6; k++)
    for (let j = 0; j < 4; j++)
      b.ground(
        -5.402 - k * 0.808,
        0.24,
        (j - 1.5) * 0.886,
        0.799,
        0.879,
        ['#81817b', '#7b7c78', '#7d7d79'][(j + 2 * k) % 3],
      )
  for (let j = 0; j < 13; j++) b.ground(-9.573, 0.242, 1.376 - j * 0.061, 0.213, 0.023, '#383935')
  b.ao(-9.136, 0.85, 1.944, 2.714, 0.243)
}

export function tiledWings(b: Batch) {
  // Three roof sections instead of one continuous cap. Keep a light well
  // above the rear lattice, as suggested by the visible return walls.
  const pitch = 0.305
  for (const [i, near, far] of [
    [0, 2.013, -1.961],
    [1, -1.961, -7.74],
    [2, -7.74, -11.847],
  ]) {
    const z = (near + far) / 2,
      d = near - far + 0.012
    const y = i === 2 ? 4.721 : i === 1 ? 4.514 : 4.583
    if (i === 0) {
      b.box(-5.958, 3.805, z, 2.413, 0.217, d, shade)
      b.box(-11.202, 3.946, z, 2.016, 0.159, d, shade)
      b.box(-11.133, 4.334, z, 2.327, 0.179, d, slate, 0, 0, pitch)
      b.box(-5.827, 4.098, z, 2.546, 0.162, d, slate, 0, 0, -pitch)
      continue
    }
    const reach = i === 2 ? 4.396 : 4.082
    b.box(i === 2 ? -7.917 : -8.424, 3.814, z, i === 2 ? 8.237 : 7.712, 0.227, d, shade)
    for (const s of [-1, 1]) {
      const x = -8.076 + s * reach * 0.48
      b.box(x, y, z, reach, 0.168, d, slate, 0, 0, -s * pitch)
      const n = Math.round(d / 0.214)
      for (let j = 0; j < n; j++) {
        const t = far + ((j + 0.5) * d) / n
        b.pole(
          x,
          y + 0.105,
          t,
          0.139,
          reach + 0.038,
          (j + i) % 3 ? '#656d6d' : '#737674',
          0,
          half - s * pitch,
        )
      }
    }
    b.box(-8.076, y + 0.736, z, 0.214, 0.254, d + 0.119, '#697278')
  }
  for (const [i, z] of [2.012, -1.953, -7.742, -11.808].entries()) {
    const top = i > 1 ? 5.477 : 5.091
    for (let k = 0; k < 3; k++) {
      const w = 7.123 - k * 2.599
      const y = top - 0.435 * (2 - k)
      b.box(-8.328, y, z, w, 0.476, 0.173, aged)
      b.box(-8.327, y + 0.229, z, w + 0.091, 0.066, 0.232, '#a7a39a')
      b.box(-8.317, y + 0.301, z, w + 0.131, 0.104, 0.287, slate)
    }
  }
  // The outer shop turns the corner. The shallow return has lime plaster
  // below a bare timber girder and a pitched strip of overlapping tiles.
  b.box(-4.281, 3.11, -7.715, 1.193, 0.654, 0.193, boards)
  b.box(-4.288, 3.479, -7.598, 1.354, 0.091, 0.139, shade)
  b.box(-4.027, 3.842, -7.663, 2.198, 0.204, 0.57, boards)
  b.box(-4.023, 3.961, -7.649, 2.119, 0.06, 0.592, '#666869')
  for (let j = 0; j < 14; j++)
    b.box(-4.286, 3.909, -7.459 - j * 0.205, 2.183, 0.28, 0.066, timber, 0, 0, -0.124)
}

function lowerCourse(b: Batch, x: number, z: number, d: number) {
  const count = Math.max(1, Math.round(d / 0.901))
  for (let j = 0; j < count; j++) {
    const v = z - d / 2 + (d * (j + 0.5)) / count
    b.box(
      x + 0.217,
      0.189,
      v,
      0.671,
      0.111,
      d / count - 0.011,
      aged,
      0,
      0,
      0,
      j % 2 ? '#c6c6c2' : '#b1b6b4',
    )
  }
}

export function boardStore(b: Batch, x: number, z: number, d: number) {
  const idx = z < -7 ? 1 : 0,
    door = idx ? -10.46 : -6.64,
    near = z + d / 2,
    far = z - d / 2
  const halfDoor = idx ? 0.709 : 0.667
  b.box(x, 3.116, z, 0.174, 1.111, d, boards)
  b.box(x + 0.071, 2.916, z, 0.132, 0.441, d, boards, 0, 0, 0, '#a28979')
  for (const y of [2.702, 3.148, 3.626]) b.box(x + 0.131, y, z, 0.077, 0.061, d, timber)
  const eaveY = idx ? 3.841 : 3.741
  const reveal = idx ? 0.919 : 0.788
  b.box(x + 0.091, 3.642, z, 0.514, 0.116, d, shade)
  eave(b, x + reveal, eaveY, z, d + 0.116, 1.683, 0.149)
  for (let i = 0; i < Math.ceil(d / 0.299); i++)
    b.box(x + 0.317, eaveY - 0.111, far + 0.097 + i * 0.291, 0.841, 0.107, 0.084, timber, 0, 0, -0.137)
  for (const s of [-1, 1]) {
    const v = z + s * (d * 0.5 - 0.069)
    b.box(x - 0.727, 1.884, v, 1.503, 3.467, 0.151, boards)
    b.pole(x + 0.138, 1.91, v, 0.211, 3.359, shade)
    b.pole(x + 0.138, 0.301, v, 0.277, 0.218, aged)
    b.pole(x + 0.138, 0.411, v, 0.217, 0.047, stone)
    b.box(x + 0.19, 2.932, v, 0.341, 0.161, 0.162, boards)
    b.box(x + 0.293, 3.161, v, 0.461, 0.204, 0.087, timber, 0, 0, 0.761)
    for (let j = 0; j < 3; j++)
      b.box(x + 0.295, 3.22 + j * 0.068, v, 0.211 + j * 0.107, 0.073, 0.102, boards)
  }
  // The field of broad dark door planks is on the left. The narrow right
  // return and open leaf leave an unobstructed entrance just right of centre.
  for (const [a, h] of [
    [door + halfDoor, near],
    [far, door - halfDoor],
  ]) {
    if (h <= a) continue
    const count = Math.max(1, Math.round((h - a) / 0.496)),
      spacing = (h - a) / count
    for (let i = 0; i < count; i++) {
      const v = a + spacing * (i + 0.5)
      const tone = ['#b8a297', '#ccbbb3', '#b8a99e', '#ccb4aa'][(idx * 2 + i) % 4]
      b.box(x, 1.468, v, 0.214, 2.399, spacing - 0.012, boards, 0, 0, 0, tone)
      b.box(x + 0.11, 1.483, v - spacing / 2, 0.014, 2.262, 0.024, '#402d26')
      for (const y of [0.514, 2.509]) b.pole(x + 0.115, y, v + 0.151, 0.022, 0.02, shade, 0, half)
    }
    b.box(x + 0.017, 0.333, (a + h) * 0.5, 0.286, 0.176, h - a, boards, 0, 0, 0, '#88786e')
    b.box(x + 0.052, 2.624, (a + h) * 0.5, 0.249, 0.092, h - a, boards)
  }
  for (const s of [-1, 1]) {
    const v = door + s * (halfDoor + 0.013)
    b.box(x + 0.039, 1.449, v, 0.261, 2.413, 0.063, shade)
    b.box(x - 0.347, 1.451, v, 0.718, 2.391, 0.046, boards)
    b.box(x - 0.674, 1.451, v, 0.094, 2.389, 0.083, shade)
  }
  lowerCourse(b, x, z, d)
  b.panel(x + 0.157, 2.924, z, idx ? 1.97 : 2.16, 0.449, signs[idx], half)
  const first = idx ? -8.081 : -2.599,
    spacing = idx ? 0.392 : 0.473
  for (const [i, line] of copy[idx].entries()) {
    b.panel(x + 0.143, 1.729, first - spacing * i, idx ? 0.301 : 0.348, 1.31, line, half)
  }
  if (!idx) {
    b.box(-4.741, 1.959, -2.153, 0.309, 3.451, 0.279, lime)
    b.box(-4.681, 0.414, -2.152, 0.231, 0.366, 0.278, aged)
    wingLamp(b, x + 0.328, near - 0.406, 3.397)
    wingLamp(b, x + 0.328, far + 0.19, 3.371)
  } else {
    wingLamp(b, x + 0.33, near - 0.218, 3.448)
    b.box(-4.313, 0.187, -7.502, 1.719, 0.117, 0.627, aged)
    b.box(-4.766, 3.351, -7.587, 0.022, 0.477, 0.03, '#78634a')
  }
}
