import * as T from 'three'
import type { DajieProfile } from './dajie'
import type { Batch } from '../world/batch'
import { rng, light, canvas } from '../world/materials'
import { panel, plaster, runoff } from './facadeAtlas'
import { bay, blade, cage, flowerBox, laundry, serviceWall } from './facadeLife'

const shopGlow = new T.MeshBasicMaterial({
  map: canvas(128, 128, (g) => {
    const sun = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    sun.addColorStop(0, '#ffd68e9e')
    sun.addColorStop(0.45, '#ffbe7250')
    sun.addColorStop(1, '#feb77700')
    g.fillStyle = sun
    g.fillRect(0, 0, 128, 128)
  }),
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
})
export function shopLights(hour: number) {
  shopGlow.visible = hour >= 16
  shopGlow.opacity = hour >= 19.5 ? 0.57 : 0.23
}
const iron = '#3d4645',
  oldWood = '#5c3d30',
  steel = '#929894',
  ivory = '#e2ddcb'
const stone = '#8e8a7f',
  slate = '#444748'
const pi = Math.PI
const walls = ['#dad5ce', '#dfd5bb', '#c2c7bf', '#d7d7cf', '#c8bbae', '#c59a7d', '#e1d6c3', '#b8c5c2']
const signColors = ['#984939', '#226383', '#6c4c39', '#8b473e', '#c2af87', '#435948', '#5c3d30']
const displays = new Map([
  [9, 64],
  [12, 65],
  [16, 65],
  [23, 65],
  [19, 66],
  [21, 67],
  [13, 68],
  [8, 68],
  [17, 69],
  [18, 69],
  [14, 70],
  [15, 70],
  [10, 70],
  [1, 71],
  [30, 71],
])
const gableGeometry = new T.CircleGeometry(0.5, 3, pi / 2)
gableGeometry.scale(1.15, 1.334, 1).translate(0, -0.1667, 0)

type Rand = () => number
const choose = <A>(r: Rand, values: readonly A[]) => values[Math.floor(values.length * r())]
function reliefVent(b: Batch, x: number, y: number, z: number) {
  b.box(x, y, z + 0.203, 0.79, 0.49, 0.416, '#bdbbac')
  b.box(x, y - 0.269, z + 0.19, 0.917, 0.058, 0.488, '#706f65')
  panel(b, 51, x, y, z + 0.415, 0.782, 0.469)
  b.box(x + 0.413, y + 0.139, z + 0.172, 0.045, 0.22, 0.047, '#ddd8c7')
  b.box(x + 0.414, y + 0.246, z + 0.092, 0.048, 0.048, 0.198, '#d0c5ac')
  for (const s of [-1, 1]) b.box(x + s * 0.275, y - 0.401, z + 0.139, 0.033, 0.026, 0.369, steel, 0.627)
}

function diningRoom(b: Batch, x: number, z: number, w: number, antique: boolean, r: Rand) {
  const timber = antique ? oldWood : '#70513a',
    top = choose(r, ['#bd925f', '#af734e', '#927752'])
  const width = Math.min(w * 0.566, 2.779)
  const right = r() > 0.5 ? 1 : -1
  const mid = x + right * (w * 0.5 - width * 0.5 - 0.269)
  panel(b, 63, mid, 1.317, z - 1.501, width, 2.06)
  const jamb = x - right * w * 0.283
  b.box(jamb, 1.271, z - 1.42, 0.837, 2.114, 0.104, iron)
  panel(b, antique ? 48 : 33, jamb, 1.536, z - 1.362, 0.711, 1.41)
  b.box(mid, 1.026, z - 0.386, 1.173, 0.062, 0.568, top)
  for (const side of [-1, 1]) {
    b.box(mid + side * 0.454, 0.643, z - 0.381, 0.087, 0.761, 0.432, timber)
    b.box(mid + side * 0.778, 0.723, z - 0.372, 0.318, 0.082, 0.36, top)
    b.box(mid + side * 0.778, 0.491, z - 0.372, 0.217, 0.417, 0.226, timber)
  }
  b.pole(mid + 0.217, 1.161, z - 0.466, 0.139, 0.208, '#9c7459')
  b.box(mid + 0.205, 1.31, z - 0.475, 0.069, 0.113, 0.051, oldWood, 0, 0, 0.102)
  b.box(mid - 0.198, 1.115, z - 0.35, 0.247, 0.107, 0.108, ivory)
  b.pole(mid, 2.104, z - 0.343, 0.018, 0.392, iron)
  b.pole(mid, 1.902, z - 0.343, 0.324, 0.105, timber)
  b.pole(mid, 1.834, z - 0.342, 0.298, 0.041, light)
}
function terrace(b: Batch, x: number, y: number, z: number, w: number, timber: boolean, r: Rand) {
  const metal = timber ? oldWood : choose(r, [iron, steel, '#844a37'])
  b.box(x, y - 0.074, z + 0.39, w + 0.145, 0.159, 0.794, timber ? oldWood : stone)
  b.box(x, y + 0.721, z + 0.722, w + 0.109, 0.067, 0.061, metal)
  for (const i of [-1, 1]) {
    b.box(x + i * (w * 0.5 + 0.036), y + 0.338, z + 0.718, 0.061, 0.812, 0.066, metal)
    b.box(x + i * (w * 0.5 + 0.036), y + 0.716, z + 0.361, 0.048, 0.059, 0.738, metal)
  }
  for (let j = 0; j < 3; j++) b.box(x, y + 0.136 + j * 0.18, z + 0.721, w, 0.043, 0.048, metal)
  if (!timber) {
    flowerBox(b, x, y + 0.008, z + 0.424, w, Math.floor(r() * 12))
  } else if (r() > 0.44) {
    const col = choose(r, ['#b39f8b', '#a6bac0', '#796762', '#c7c0a6'])
    b.box(x + w * 0.21, y + 0.492, z + 0.769, w * 0.359, 0.511, 0.043, col, 0.019)
    b.box(x + w * 0.21, y + 0.279, z + 0.789, w * 0.359, 0.044, 0.012, ivory)
  } else {
    b.box(x - w * 0.301, y + 0.101, z + 0.348, w * 0.212, 0.212, 0.237, '#905b43')
    b.sphere(x - w * 0.311, y + 0.309, z + 0.385, w * 0.264, 0.31, 0.381, '#546b36')
  }
}
function lobby(b: Batch, z: number, w: number, base: number, accent: string) {
  const width = Math.min(3.861, w * 0.441)
  b.box(0, base * 0.486, z + 0.069, w - 0.18, base * 0.951, 0.177, '#4f514c')
  b.box(0, 1.527, z + 0.089, width + 0.421, 2.686, 0.196, iron)
  panel(b, 45, 0, 1.56, z + 0.199, width, 2.581, 0, 0, 2)
  b.box(0, 0.177, z + 0.276, width + 1.029, 0.146, 0.731, '#85877f')
  for (const s of [-1, 1]) {
    b.box(s * 0.089, 1.272, z + 0.256, 0.034, 0.596, 0.096, steel)
    b.box(s * (width * 0.5 + 0.159), 1.572, z + 0.189, 0.245, 2.998, 0.337, accent)
    panel(
      b,
      44,
      s * (w + width) * 0.25,
      1.713,
      z + 0.179,
      (w - width) * 0.5 - 0.548,
      2.515,
      0,
      0,
      Math.max(1, Math.round((w - width) / 4)),
    )
    b.box(s * (width * 0.5 - 0.222), 2.797, z + 0.573, 0.041, 0.042, 1.067, steel, 0.407)
  }
  b.box(0, 2.916, z + 0.611, width + 0.914, 0.161, 1.343, '#475b5f')
  b.box(0, 2.871, z + 1.29, width + 0.952, 0.16, 0.051, '#9d988b')
  b.box(0, 2.821, z + 0.937, width * 0.612, 0.033, 0.09, light)
}
function oldGate(b: Batch, z: number, w: number, base: number) {
  const y = base - 0.217
  b.box(0, y + 0.026, z + 0.214, w, 0.152, 0.488, '#605348')
  b.box(0, y + 0.233, z + 0.286, w + 0.139, 0.141, 0.819, slate, 0.173)
  panel(b, 52, 0, y + 0.306, z + 0.311, w, 0.792, 0, 0.173 - pi / 2, Math.round(w / 0.907))
  for (let j = 0; j < 3; j++) b.box(0, y - 0.185 - j * 0.045, z + 0.142, w, 0.027, 0.032, '#39342f')
}

// Open storefronts are recessed into the building footprint. They retain a
// raised sill and three layers of depth even with shadows disabled.
function shopfront(
  b: Batch,
  x: number,
  z: number,
  w: number,
  h: number,
  label: number,
  r: Rand,
  antique: boolean,
) {
  const timber = antique ? oldWood : choose(r, [iron, steel, '#684b39'])
  const closed = !antique && r() < 0.065
  const awning = !antique && r() < 0.51
  const groceries = label < 8 || label > 23
  const soffit = h - 0.922
  const decor = rng((Math.round(x * 101) ^ ((label + 1) * 0x913c5)) >>> 0)
  const accent = antique ? '#563725' : choose(r, signColors)
  const background = antique ? '#6e5742' : choose(r, ['#998770', '#72776e', '#b7a27f', '#67574a'])
  b.box(x, soffit * 0.5, z - 1.583, w, soffit, 0.078, background)
  b.box(x, soffit, z - 0.7, w, 0.106, 1.881, '#646158')
  b.box(x, 0.201, z - 0.622, w - 0.05, 0.161, 1.749, stone)
  b.box(x, 0.166, z + 0.306, w - 0.157, 0.077, 0.138, '#9c998f')
  for (const side of [-1, 1]) {
    b.box(x + side * (w / 2 - 0.082), soffit * 0.5, z - 0.728, 0.153, soffit, 1.684, timber)
    b.box(x + side * (w / 2 - 0.082), 0.496, z + 0.117, 0.184, 0.61, 0.14, '#67625a')
  }
  if (!closed) {
    b.ground(x, 0.152, z + 0.26, w * 1.45, 5.81, shopGlow)
    b.panel(x, soffit * 0.58, z - 1.536, w, soffit * 0.96, shopGlow)
  }
  if (closed) {
    panel(b, 50, x, soffit * 0.5 + 0.083, z - 0.014, w - 0.251, soffit - 0.21)
  } else if ([0, 2, 3, 4, 5, 7, 26, 28, 29].includes(label)) {
    diningRoom(b, x, z, w, antique, r)
    if (!antique && w > 3.4) {
      const u = x - w * 0.37
      for (const s of [-1, 1]) {
        b.pole(u + s * 0.06, soffit - 0.47, z + 0.049, 0.011, 0.92, iron)
        b.sphere(u + s * 0.032, soffit - 0.951, z + 0.049, 0.36, 0.452, 0.36, '#9a2618')
      }
      b.pole(u, soffit - 1.196, z + 0.049, 0.139, 0.065, '#d0a647')
      b.pole(u, soffit - 1.304, z + 0.049, 0.048, 0.18, '#8b2a1a')
    }
  } else {
    const openSide = r() < 0.48 ? -1 : 1
    const rackW = Math.min(w * 0.534, 2.96)
    const rackX = x + openSide * (w * 0.5 - rackW * 0.5 - 0.22)
    b.box(x, soffit - 0.19, z - 0.872, Math.min(1.421, w * 0.58), 0.044, 0.109, light)
    b.box(x, soffit - 0.29, z - 0.093, w, 0.083, 0.123, timber)
    b.box(rackX - openSide * (rackW * 0.52), soffit / 2, z - 0.074, 0.062, soffit, 0.106, timber)
    const display = groceries && r() > 0.14
    const decorId = displays.get(label)
    panel(
      b,
      decorId ?? (display ? 61 : 62),
      rackX,
      1.309,
      z - 1.433,
      rackW,
      Math.min(1.89, soffit - 0.444),
      0,
      0,
      decorId ? 1 : Math.ceil(rackW / 2.3),
    )
    b.box(rackX, 0.694, z - 0.421, rackW, 0.747, 0.604, accent)
    b.box(rackX, 1.077, z - 0.414, rackW + 0.038, 0.063, 0.698, display ? '#9a9082' : timber)
    const doorX = x - openSide * w * 0.273
    const doorW = Math.min(w * 0.251, 0.944)
    b.box(doorX, 1.274, z - 1.45, doorW, 2.164, 0.094, '#373332')
    panel(b, antique ? 48 : 34, doorX, 1.663, z - 1.397, doorW * 0.837, 1.181)
    if (!antique && [9, 11, 12, 14, 16, 17, 18, 19, 20, 21, 23].includes(label)) {
      const edge = x + openSide * (w * 0.5 - 0.202)
      b.box(edge - openSide * rackW * 0.5, 0.47, z + 0.019, rackW, 0.349, 0.121, timber)
      b.box(edge - openSide * rackW * 0.5, 1.653, z + 0.012, rackW, 0.051, 0.104, steel)
      b.box(edge - openSide * rackW * 0.501, 1.432, z + 0.012, 0.046, 2.203, 0.097, steel)
      b.box(edge - openSide * rackW * 0.5, 0.527, z + 0.093, rackW, 0.067, 0.051, '#cebda4')
    }
    if (antique) {
      for (const s of [-1, 1])
        b.box(doorX + s * doorW * 0.45, 1.278, z - 1.343, 0.063, 2.11, 0.071, oldWood)
    } else {
      b.box(doorX, 1.242, z - 1.371, 0.028, 0.236, 0.094, steel)
    }
    if (label === 21) {
      flowerBox(b, rackX, 1.11, z - 0.292, rackW, 2)
    } else if (label === 12 || label === 16 || label === 23) {
      for (let i = 0; i < 4; i++) {
        b.pole(
          rackX + (i - 1.5) * 0.255,
          1.233,
          z - 0.38,
          0.236,
          0.57,
          ['#e8a465', '#334857', '#84a794', '#ac5448'][i],
          pi / 2,
        )
        b.pole(rackX + (i - 1.5) * 0.255, 1.233, z - 0.09, 0.078, 0.024, ivory, pi / 2)
      }
    } else if (display) {
      const pots = Math.max(2, Math.min(5, Math.floor(rackW / 0.441)))
      for (let i = 0; i < pots; i++) {
        const u = rackX + rackW * ((i + 0.5) / pots - 0.5)
        if (label === 1 || label === 30 || label === 22) {
          b.box(u, 1.194, z - 0.362, rackW / pots - 0.041, 0.16, 0.444, '#946445')
          b.sphere(u, 1.279, z - 0.375, 0.399, 0.153, 0.349, i % 2 ? '#b2ab43' : '#ce7436')
        } else {
          const hh = 0.169 + r() * 0.188
          b.pole(u, 1.111 + hh / 2, z - 0.414, 0.291, hh, i % 2 ? '#ad8256' : '#6a6352')
          b.pole(u, 1.119 + hh, z - 0.414, 0.311, 0.027, ivory)
        }
      }
    } else if (decorId === 64 || decorId === 66) {
      for (const s of [-1, 1]) {
        const mid = rackX + s * rackW * 0.245
        b.box(mid, 1.129, z - 0.31, 0.47, 0.035, 0.276, ivory)
        if (decorId === 64) {
          b.box(mid, 1.185, z - 0.231, 0.205, 0.012, 0.013, iron)
          for (const a of [-1, 1]) b.pole(mid + a * 0.067, 1.18, z - 0.228, 0.112, 0.024, iron, pi / 2)
        } else {
          b.sphere(mid, 1.197, z - 0.351, 0.373, 0.111, 0.163, s < 0 ? iron : '#895933')
          b.sphere(mid - 0.067, 1.233, z - 0.354, 0.206, 0.134, 0.161, s < 0 ? iron : '#895933')
        }
      }
    } else {
      panel(b, 50, rackX, 0.715, z - 0.114, rackW * 0.899, 0.549)
      b.box(rackX + 0.026, 1.247, z - 0.253, 0.363, 0.263, 0.181, iron, -0.194)
    }
  }
  if (antique && !closed) {
    for (const side of [-1, 1]) {
      const u = x + side * (w / 2 - 0.267)
      b.box(u, soffit * 0.5 + 0.092, z + 0.014, 0.263, soffit - 0.233, 0.107, oldWood)
      panel(b, 54, u, soffit * 0.5 + 0.092, z + 0.073, 0.258, soffit - 0.233)
    }
  }
  const boardWidth = antique ? Math.min(w - 0.26, 3.123) : w - 0.035
  b.box(x, h - 0.454, z + 0.049, w - 0.02, 0.914, 0.287, antique ? oldWood : accent)
  b.box(x, h - 0.436, z + 0.211, boardWidth, 0.818, 0.083, timber)
  panel(b, label, x, h - 0.447, z + 0.257, boardWidth - 0.052, 0.771)
  b.box(x, h - 0.009, z + 0.206, w + 0.037, 0.085, 0.464, antique ? slate : stone)
  if (!antique && !closed && !awning && decor() < 0.5) blade(b, x - w * 0.447, z, h - 1.098, label)
  if (awning) {
    const angle = 0.207,
      cloth = r() < 0.51 ? 55 : 56
    b.box(
      x,
      soffit - 0.091,
      z + 0.622,
      w - 0.112,
      0.034,
      1.254,
      cloth === 55 ? '#8a4638' : '#46614d',
      angle,
    )
    panel(
      b,
      cloth,
      x,
      soffit - 0.07,
      z + 0.624,
      w - 0.11,
      1.252,
      0,
      angle - pi / 2,
      Math.round(w / 0.976),
    )
    b.box(x, soffit - 0.309, z + 1.238, w - 0.096, 0.187, 0.029, accent)
    panel(b, cloth, x, soffit - 0.311, z + 1.256, w - 0.115, 0.183, 0, 0, Math.round(w / 0.976))
    for (const side of [-1, 1])
      b.box(x + side * (w / 2 - 0.158), soffit - 0.462, z + 0.527, 0.036, 0.04, 1.138, steel, -0.461)
  }
  if (antique && r() > 0.45) {
    const u = x - w * 0.381
    b.pole(u, soffit - 0.162, z + 0.218, 0.017, 0.31, iron)
    b.sphere(u, soffit - 0.524, z + 0.218, 0.309, 0.433, 0.309, '#a53a24')
    b.pole(u, soffit - 0.749, z + 0.218, 0.138, 0.074, '#e1b259')
  }
}
function roof(
  b: Batch,
  w: number,
  d: number,
  h: number,
  rise: number,
  aged: boolean,
  render: string,
  r: Rand,
) {
  const pitch = Math.atan2(rise, d / 2),
    span = Math.hypot(d / 2, rise),
    eave = h - rise
  const tile = aged ? slate : choose(r, [slate, '#704338', '#595c54'])
  const thick = aged ? 0.185 : 0.136
  for (const side of [-1, 1]) {
    const y = eave + rise * 0.5 - 0.14
    b.box(0, y, d * 0.25 * side, w + 0.125, thick, span + 0.55, tile, side * pitch)
    panel(
      b,
      52,
      0,
      y + Math.cos(pitch) * thick * 0.53,
      d * 0.25 * side + side * Math.sin(pitch) * thick * 0.53,
      w + 0.122,
      span + 0.55,
      side < 0 ? pi : 0,
      pitch - pi / 2,
      Math.ceil(w / 0.974),
      Math.ceil(span / 1.053),
    )
    b.box(0, eave - 0.216, side * (d / 2 + 0.252), w + 0.165, 0.211, 0.106, tile)
    b.add(
      gableGeometry,
      (side * w) / 2,
      eave + rise * 0.5,
      0,
      d,
      rise,
      1,
      render,
      0,
      (side * pi) / 2,
      0,
      undefined,
      true,
    )
    if (aged) {
      const count = 3
      for (let j = 0; j < count; j++) {
        const z = (d * (j - 1)) / count,
          top = j === 1 ? h - 0.016 : h - rise * 0.24
        b.box(
          side * (w / 2 - 0.051),
          (top + eave - 0.44) / 2,
          z,
          0.197,
          top - eave + 0.44,
          d / count + 0.011,
          plaster(),
          0,
          0,
          0,
          render,
        )
        b.box(side * (w / 2 - 0.051), top - 0.062, z, 0.311, 0.152, d / count + 0.21, slate)
      }
    }
  }
  b.box(0, h - 0.098, 0, w + 0.093, 0.181, 0.233, tile)
  if (aged) {
    b.box(0, eave - 0.433, d / 2 + 0.16, w, 0.121, 0.491, oldWood)
    for (let j = 0; j < Math.min(23, Math.floor(w / 0.489)); j++) {
      const u = w * ((j + 0.5) / Math.min(23, Math.floor(w / 0.489)) - 0.5)
      b.box(u, eave - 0.329, d / 2 + 0.073, 0.093, 0.105, 0.536, oldWood, 0.146)
    }
  }
}
function doorway(b: Batch, z: number, w: number, old: boolean, r: Rand) {
  const x = choose(r, [-0.16, 0.12, 0]) * w,
    wood = old ? '#483128' : '#414746'
  const gateW = old ? 1.712 : 1.84
  b.box(x, 1.372, z + 0.036, gateW, 2.519, 0.125, wood)
  panel(b, old ? 54 : 45, x, 1.424, z + 0.109, gateW - 0.113, 2.283)
  for (const side of [-1, 1]) {
    b.box(
      x + side * (gateW / 2 + 0.079),
      1.331,
      z + 0.087,
      0.211,
      2.513,
      0.227,
      old ? '#817465' : stone,
    )
    b.box(x + side * 0.091, 1.313, z + 0.168, 0.026, 0.232, 0.065, '#ad9364')
  }
  b.box(x, 2.621, z + 0.141, gateW + 0.416, 0.21, 0.336, old ? '#898076' : '#a29d91')
  b.box(x, 0.194, z + 0.194, gateW + 0.521, 0.153, 0.394, stone)
  b.box(x, 2.831, z + 0.289, gateW + 0.619, 0.094, 0.806, old ? slate : steel, 0.196)
  if (old) {
    b.box(x, 2.742, z + 0.148, gateW + 0.626, 0.099, 0.328, '#5c524a')
    for (let j = -4; j <= 4; j++) b.box(x + 0.234 * j, 2.777, z + 0.262, 0.08, 0.088, 0.485, oldWood)
  }
}
function frontDetails(b: Batch, z: number, w: number, h: number, r: Rand) {
  const side = r() < 0.5 ? -1 : 1
  b.pole(side * (w * 0.5 - 0.122), h * 0.495, z + 0.126, 0.089, h * 0.99, '#a5a394')
  for (const u of [-1, 1])
    b.box(side * (w * 0.5 - 0.122), h * (0.5 + u * 0.263), z + 0.095, 0.138, 0.082, 0.134, steel)
  b.box(side * (w * 0.5 - 0.407), 1.976, z + 0.087, 0.353, 0.379, 0.134, '#777d72')
  b.box(side * (w * 0.5 - 0.407), 2.058, z + 0.156, 0.189, 0.091, 0.012, iron)
  b.box(side * (w * 0.5 - 0.402), 2.673, z + 0.096, 0.028, 1.049, 0.03, '#545a57')
}

// A streaming block can be torn down and built again in any order. Keep shop
// names deterministic within that block, avoiding repetition in nearby bays.
const signs = new WeakMap<Batch, { x: number; z: number; id: number }[]>()
function nameFor(b: Batch, x: number, z: number, preferred: number) {
  const world = new T.Vector3(x, 0, z).applyMatrix4(b.parent)
  let list = signs.get(b)
  if (!list) signs.set(b, (list = []))
  const start = preferred >= 30 ? 30 : preferred >= 24 ? 24 : 0
  const count = start === 30 ? 2 : start === 24 ? 6 : 24
  let id = preferred,
    score = -1
  for (let k = 0; k < count; k++) {
    const next = start + ((preferred - start + k * 5) % count)
    let min = 32 * 32
    for (const other of list)
      if (other.id === next) min = Math.min(min, (other.x - world.x) ** 2 + (other.z - world.z) ** 2)
    if (min > score) {
      score = min
      id = next
    }
    if (min >= 32 * 32) break
  }
  list.push({ x: world.x, z: world.z, id })
  return id
}

// Building coordinates are local to the caller's transform. Only the caller
// registers collisions. Width and depth are measured at the actual wall face.
export function facade(
  b: Batch,
  style: string,
  w: number,
  d: number,
  h: number,
  seed: number,
  street: string,
  profile?: DajieProfile,
): void {
  const key =
    Math.floor(w * 76) +
    Math.floor(d * 11) +
    Math.round(b.parent.elements[12] * 2) +
    Math.round(b.parent.elements[14] * 3)
  const r = rng((Math.imul((seed | 0) ^ key, 0x35a9ffe1) ^ 0x71f10dad) >>> 0)
  const trim = rng(Math.imul(seed ^ key, 0x17e2c7))
  const old = style === 'old',
    home = style === 'house',
    modern = style === 'modern',
    mall = style === 'market',
    factory = style === 'factory'
  const shop = style === 'shop' || mall
  const tiled = old || home
  const pitch = tiled ? Math.min(3.21, d * 0.199, h * 0.21) : 0
  const cap = tiled ? 0 : Math.min(h * 0.097, 1.319)
  const eave = h - pitch - cap,
    z = d / 2
  const render =
    profile?.tint ??
    (modern || mall
      ? choose(r, ['#dbd8d0', '#bbb9b0', '#cbcbbe', '#d7d5d0'])
      : old
        ? choose(r, ['#e0ddcd', '#d6d0bb', '#ede5d6', '#dfdccf'])
        : factory
          ? choose(r, ['#d0d4ce', '#c1c7ca', '#c7cdcb'])
          : choose(r, walls))
  const accent =
    profile?.trim ??
    choose(
      r,
      modern
        ? ['#4b565c', '#807564', '#6a797c', '#5c534a']
        : ['#847968', '#a4866f', '#767364', '#b09b80', '#934f3f'],
    )
  const wall = modern || mall || factory ? 'white' : plaster()
  const streetShop = old && (/大街|老街|红旗|解放/.test(street) ? r() > 0.39 : r() > 0.74)
  const commercial = shop || streetShop || !!profile
  const base = Math.min(
    eave - 0.124,
    mall ? 4.31 : old ? 3.19 : factory ? Math.min(eave - 0.24, 4.61) : 3.62,
  )
  const reveal = commercial ? 1.647 : 0
  const core = /白马路|人民路|大桥路|文峰|红旗街|大街|解放|内河路/.test(street)
  const occupied = (home || style === 'shop') && core
  b.box(0, (eave + base) / 2, 0, w, eave - base, d, wall, 0, 0, 0, render)
  b.box(0, base / 2, -reveal / 2, w, base, d - reveal, wall, 0, 0, 0, commercial ? '#948674' : render)
  b.box(0, 0.362, -reveal / 2, w + 0.033, 0.499, d - reveal + 0.068, old ? '#605b51' : stone)
  if (commercial) {
    const n = Math.max(1, Math.round(w / (old ? 5.3 : mall ? 7.69 : 4.89)))
    const width = w / n
    const first =
      profile?.shop ?? (mall ? 30 + (seed & 1) : old ? 24 + Math.floor(r() * 6) : Math.floor(r() * 24))
    for (let j = 0; j < n; j++) {
      const x = -w / 2 + width * (j + 0.5)
      const id = nameFor(
        b,
        x,
        z,
        j === 0
          ? first
          : first >= 24 && first < 30
            ? 24 + ((first - 24 + j) % 6)
            : (first + 7 * j) % 24,
      )
      shopfront(b, x, z, width, base, id, r, old)
    }
  } else if (modern) {
    lobby(b, z, w, base, accent)
  } else if (factory) {
    const wide = Math.min(5.72, w * 0.43)
    b.box(-w * 0.178, base * 0.49, z + 0.038, wide + 0.181, base - 0.21, 0.149, iron)
    panel(b, 50, -w * 0.178, base * 0.485, z + 0.117, wide, base - 0.299)
    b.box(-w * 0.178, base + 0.048, z + 0.479, wide + 0.866, 0.118, 1.12, '#4e666f', 0.097)
    panel(
      b,
      34,
      w * 0.279,
      2.142,
      z + 0.028,
      w * 0.291,
      1.441,
      0,
      0,
      Math.max(1, Math.round(w * 0.087)),
    )
  } else {
    b.box(0, 0.699, z + 0.048, w, 1.133, 0.091, old ? '#6d655a' : stone)
    if (old) panel(b, 53, 0, 0.807, z + 0.099, w, 1.328, 0, 0, Math.ceil(w / 1.294))
    doorway(b, z, w, old, r)
    for (const side of [-1, 1])
      if (w > 8.4) {
        const width = Math.min(w * 0.145, 2.362),
          u = side * w * 0.387
        b.box(u, 1.917, z + 0.063, width + 0.124, 1.476, 0.131, old ? oldWood : iron)
        panel(b, old ? 48 : 34, u, 1.917, z + 0.131, width, 1.362)
        b.box(u, 1.148, z + 0.146, width + 0.199, 0.099, 0.232, stone)
      }
  }
  if (old && !commercial) oldGate(b, z, w, base)
  if (tiled) roof(b, w, d, h, pitch, old, render, r)
  else {
    const parapet = Math.min(0.485, cap * 0.831)
    b.box(0, eave + 0.051, 0, w + 0.344, 0.168, d + 0.351, accent)
    b.box(0, eave + parapet * 0.5, 0, w, parapet, d, wall, 0, 0, 0, render)
    b.box(0, eave + parapet, 0, w + 0.18, 0.09, d + 0.189, stone)
    if (!factory) b.box(-w * 0.19, eave + cap * 0.5, -d * 0.118, w * 0.388, cap, d * 0.362, accent)
    if (cap > 0.88 && !mall) {
      b.pole(w * 0.254, eave + cap * 0.621, -d * 0.17, 0.954, cap * 0.614, steel)
      b.pole(w * 0.254, eave + cap * 0.943, -d * 0.17, 1.05, 0.061, iron)
    }
  }
  const gap = eave - base
  const levelCount = profile
    ? profile.floors - 1
    : gap < 1.47
      ? 0
      : Math.max(1, Math.round(gap / (factory ? 4.97 : modern ? 3.33 : 3.052)))
  if (levelCount) {
    const fh = gap / levelCount,
      step = modern || mall ? Math.max(1, Math.ceil(levelCount / 6)) : 1
    const cols =
        profile?.bays.length ?? Math.max(2, Math.min(8, Math.round(w / (modern ? 3.653 : 3.255)))),
      span = w / cols
    const centerLine = modern || mall
    for (let j = 0; j < cols; j++) {
      const u = -w / 2 + span * (j + 0.5)
      const balcony = profile
        ? profile.bays[j] === '+'
        : !factory && !old && !mall && (j % 3 === 1 || (j === cols - 1 && r() < 0.47))
      const extension = balcony ? 0.376 + r() * 0.337 : 0
      const ww = old
        ? span * 0.622
        : factory
          ? span * 0.889
          : balcony
            ? span * 0.902
            : centerLine
              ? span * 0.807
              : span * (0.494 + 0.117 * r())
      if (balcony)
        b.box(
          u,
          base + gap / 2,
          z + extension * 0.5,
          span - 0.116,
          gap,
          extension,
          wall,
          0,
          0,
          0,
          r() > 0.51 ? accent : render,
        )
      if (modern || mall) {
        b.box(u - span * 0.476, base + gap / 2, z + 0.142, 0.221, gap, 0.386, accent)
        if (j === 0 || j === cols - 1)
          b.box(u - span * 0.378, base + gap / 2, z + 0.119, 0.191, gap, 0.31, render)
      }
      for (let row = 0; row < levelCount; row += step) {
        const levels = Math.min(levelCount - row, step),
          blockHeight = fh * levels
        const y = base + fh * row + blockHeight * 0.53
        const wh = Math.min(
          blockHeight * 0.813,
          levels * (factory ? 1.789 : centerLine ? 2.719 : old ? 1.477 : 1.716),
        )
        const depth = z + extension
        const tenant = Math.floor(trim() * 10000)
        const life = occupied && row < 4 && ww > 1.32 && wh > 1.21
        const veranda = row === 0 && j === 0 && !balcony && life
        const tile = old
          ? r() > 0.86
            ? 49
            : 48
          : centerLine
            ? 44 + Math.floor(r() * 4)
            : 32 + Math.floor(r() * 12)
        if (row < 4 && !factory)
          b.box(u, y, depth + 0.034, ww + 0.088, wh + 0.083, 0.096, old ? oldWood : iron)
        panel(b, tile, u, y, depth + 0.089, ww, wh, 0, 0, 1, levels)
        if (row < 5 || balcony)
          b.box(u, y - wh * 0.5 - 0.063, depth + 0.125, ww + 0.176, 0.102, 0.267, old ? oldWood : stone)
        if (
          !old &&
          !factory &&
          !centerLine &&
          r() < 0.247 &&
          row < 5 &&
          !veranda &&
          (!balcony || !life)
        )
          reliefVent(b, u + 0.1, y - wh * 0.5 - 0.416, depth)
        if (life) {
          if (balcony) {
            bay(b, u, y - wh / 2, depth, ww, tenant)
            if (tenant % 5 === 1 && ww > 1.6) laundry(b, u, y + wh * 0.36, depth, ww, tenant)
            if (tenant % 5 === 0) flowerBox(b, u, y - wh * 0.5 - 0.01, depth + 0.248, ww, tenant)
          } else if (veranda && tenant % 3 !== 1) laundry(b, u, y + wh * 0.44, depth, ww + 0.21, tenant)
          else if (!veranda && tile % 4 !== 3 && tenant % 3 === 0)
            cage(b, u, y, depth, ww, wh, tenant % 4 === 0)
        }
        if (row < 3 && !factory && !centerLine)
          runoff(b, u, y - wh * 0.5 - 0.049, depth + 0.007, ww + 0.185, 0.604)
        if (
          (home || style === 'shop' || old) &&
          row === 0 &&
          j === 0 &&
          ww > 0.974 &&
          extension < 0.07
        ) {
          terrace(b, u, y - wh * 0.5 - 0.116, depth, ww + 0.27, old, r)
        }
        if ((home || style === 'shop') && balcony && row < 4) {
          b.box(u, y + wh * 0.5 + 0.107, depth + 0.164, ww + 0.161, 0.087, 0.413, stone)
          b.box(u, y, depth + 0.117, 0.059, wh, 0.091, '#a6a399')
        }
        if (old && row === 0 && j % 2 === 1) {
          b.box(u, y - wh * 0.5 + 0.18, z + 0.261, ww + 0.053, 0.069, 0.081, oldWood)
          for (let i = -2; i <= 2; i++)
            b.box(u + ww * 0.217 * i, y - wh * 0.5 + 0.038, z + 0.266, 0.049, 0.299, 0.053, oldWood)
        }
      }
    }
    for (let level = 0; level < levelCount; level += step) {
      b.box(
        0,
        base + level * fh,
        0,
        w + 0.164,
        0.11,
        d + 0.183,
        old ? oldWood : level % 2 === 0 ? accent : stone,
      )
    }
    // Repetition stays on the secondary elevations. Each side still gets its
    // own recessed light wells, jamb colours and independent window rhythm.
    for (const side of [-1, 1]) {
      const count = Math.max(1, Math.min(4, Math.floor(d / 4.28)))
      for (let j = 0; j < count; j++) {
        const u = d * ((j + 0.5) / count - 0.5),
          width = Math.min((d / count) * 0.526, modern ? 3.5 : 2.39)
        const id = old ? 48 : modern ? 45 : 32 + Math.floor(r() * 10)
        if ((home || shop) && !mall) {
          for (let floor = 0; floor < levelCount; floor++) {
            const y = base + fh * (floor + 0.53)
            const wh = Math.min(fh * 0.614, 1.79)
            panel(
              b,
              32 + Math.floor(trim() * 12),
              side * (w * 0.5 + 0.017),
              y,
              u,
              width,
              wh,
              (side * pi) / 2,
            )
            b.box(side * (w * 0.5 + 0.067), y - wh / 2 - 0.065, u, 0.19, 0.115, width + 0.174, stone)
          }
        } else
          panel(
            b,
            id,
            side * (w * 0.5 + 0.013),
            base + gap * 0.51,
            u,
            width,
            gap * 0.91,
            (side * pi) / 2,
            0,
            1,
            levelCount,
          )
      }
      if (occupied && shop && d > 9)
        serviceWall(b, side * w * 0.5, d, base, side, seed + (side > 0 ? 1 : 0))
      b.box(side * (w / 2 - 0.29), eave * 0.5, -z - 0.045, 0.168, eave, 0.112, accent)
    }
    const count = Math.max(2, Math.round(w / 3.215))
    if ((home || shop) && !mall) {
      for (let floor = 0; floor < levelCount; floor++) {
        const y = base + fh * (floor + 0.52)
        const wh = Math.min(fh * 0.59, 1.758)
        for (let j = 0; j < count; j++) {
          const x = w * ((j + 0.5) / count - 0.5)
          panel(b, 32 + Math.floor(trim() * 12), x, y, -z - 0.017, (w * 0.568) / count, wh, pi)
        }
      }
    } else
      panel(
        b,
        old ? 48 : modern ? 45 : 34,
        0,
        base + gap * 0.51,
        -z - 0.013,
        w * 0.831,
        gap * 0.867,
        pi,
        0,
        count,
        levelCount,
      )
  }
  if (old || home || shop) frontDetails(b, z, w, eave, r)
  if (home || shop) {
    b.box(0, base + 0.078, z + 0.137, w - 0.112, 0.046, 0.067, '#42413e')
    for (let j = -1; j <= 1; j++) {
      b.box(w * 0.28 * j, base + 0.079, z + 0.109, 0.071, 0.172, 0.134, '#7b7267')
    }
  }
  if (old || home || style === 'shop') {
    runoff(b, 0, eave - 0.024, z + 0.007, w, old ? 0.948 : 0.669)
  }
  if (modern || mall) {
    const side = r() < 0.5 ? 1 : -1
    b.box(side * (w / 2 - 0.269), eave * 0.501, z + 0.337, 0.478, eave * 0.994, 0.693, accent)
    b.box(side * (w / 2 - 0.172), eave * 0.51, z + 0.689, 0.071, eave * 0.975, 0.087, '#aba89b')
    b.box(0, eave - 0.228, z + 0.239, w + 0.177, 0.331, 0.706, accent)
  }
  if (factory || mall) {
    for (const side of [-1, 1])
      b.box(side * (w / 2 - 0.199), eave * 0.5, z + 0.163, 0.361, eave, 0.381, accent)
    if (factory) {
      b.box(0, eave - 0.267, z + 0.12, w, 0.623, 0.307, '#456879')
      for (let j = 0; j < 3; j++)
        b.box(
          -w * 0.312 + j * 0.333,
          eave - 0.237,
          z + 0.283,
          0.155,
          0.514,
          0.028,
          '#d9ceaa',
          0,
          0,
          -0.33,
        )
    }
  }
  b.ao(0, z, w * 1.327, 1.655, 0.139)
}
