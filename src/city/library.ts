import * as T from 'three'
import { Batch } from '../world/batch'
import { glass, light, sign, tile, surface, rng, night, canvas } from '../world/materials'
import { tree } from './landmarkGreen'
import { type Landmark, type LocalBox, rail } from './landmarkShapes'

const rim = '#cbc8b8',
  shade = '#5d6362',
  dark = '#333d3e',
  silver = '#a3a4a0',
  brick = '#978c80'
export function frame(
  b: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  count: number,
  variant = 0,
) {
  b.box(x, y, z, w + 0.152, h + 0.172, 0.113, shade)
  b.box(x, y, z + 0.068, w + 0.065, h + 0.077, 0.055, rim)
  b.box(x, y, z + 0.101, w, h, 0.041, glass[variant % glass.length])
  for (let i = 1; i < count; i++) b.box(x - w / 2 + (i * w) / count, y, z + 0.14, 0.049, h, 0.049, rim)
  b.box(x, y + h * 0.247, z + 0.141, w, 0.047, 0.042, rim)
  b.box(x, y - h * 0.5 - 0.072, z + 0.093, w + 0.22, 0.107, 0.33, silver)
}
export function lettering(label: string, colour: string, lit = false) {
  const map = canvas(168 * label.length, 174, (g) => {
    g.fillStyle = colour
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = '900 145px "Microsoft YaHei",sans-serif'
    for (let i = 0; i < label.length; i++) g.fillText(label[i], 84 + 168 * i, 91)
  })
  const material = new T.MeshStandardMaterial({
    map,
    alphaTest: 0.4,
    emissiveMap: map,
    emissive: '#ffecd0',
    emissiveIntensity: 0.16,
    side: T.DoubleSide,
  })
  if (lit) night.push(material)
  return material
}

function roofName(b: Batch, s: number, top: number, label: string) {
  const span = label.length * 2.52
  const x = s * 11.8
  for (let i = 0; i < label.length; i++) {
    const a = x + (i - (label.length - 1) / 2) * 2.52
    for (const side of [-1, 1]) {
      b.box(a + side * 0.85, top + 1.15, -0.243, 0.051, 2.32, 0.061, shade)
      rail(b, [a + side * 0.85, top + 0.04, -1.59], [a + side * 0.85, top + 2.22, -0.24], 0.053, shade)
    }
    for (const dy of [0.48, 2.22]) b.box(a, top + dy, -0.246, 1.74, 0.054, 0.052, shade)
    rail(b, [a - 0.85, top + 0.58, -0.288], [a + 0.85, top + 2.22, -0.288], 0.028, shade)
  }
  b.panel(x, top + 1.38, -0.173, span, 2.136, lettering(label, '#941f1d', true))
}
function books() {
  const map = canvas(640, 512, (g) => {
    const r = rng(3312)
    g.fillStyle = '#302521'
    g.fillRect(0, 0, 640, 512)
    for (let i = 0; i < 6; i++) {
      const base = 84 * (i + 1)
      for (let x = 5; x < 625;) {
        const w = 5 + r() * 14,
          h = 44 + r() * 31
        g.fillStyle = ['#864431', '#405d5b', '#b18e4e', '#d4c3a2', '#ce8f53', '#b75b4b'][
          Math.floor(6 * r())
        ]
        g.fillRect(x, base - h, w, h)
        g.fillStyle = '#f5e5bc9d'
        g.fillRect(x + 1, base - h + 8, w - 2, 2)
        g.fillRect(x + 1, base - 11, w - 2, 3)
        x += w + 1
      }
      g.fillStyle = '#996b41'
      g.fillRect(0, base - 3, 640, 8)
    }
  })
  const m = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#ffc686',
    emissiveIntensity: 0.19,
  })
  night.push(m)
  return m
}

const wing = 23.6,
  thickness = 9.64,
  axis = -7
const pillars: LocalBox[] = [
  [0, -10.87, 11.75, 12.18, 24],
  [0, -3.08, 8.68, 4.06, 4.5],
  [-3.9, 2.66, 0.582, 0.582, 4.6],
  [3.9, 2.66, 0.582, 0.582, 4.6],
]
const rotated: [number, number, number, number, number, number][] = []
for (const s of [-1, 1]) {
  rotated.push([
    (s * (wing + thickness) * Math.SQRT1_2) / 2,
    axis + ((wing - thickness) * Math.SQRT1_2) / 2,
    wing + 0.41,
    thickness + 0.48,
    24,
    (-s * Math.PI) / 4,
  ])
  pillars.push(
    [s * 19.3, 12.6, 1.57, 1.57, 7.68],
    [s * 10.29, 12.88, 10.3, 2.89, 1.19],
    [s * 4.55, 5.33, 0.92, 0.93, 1.3],
  )
}

export const library: Landmark = {
  w: 54,
  d: 40,
  h: 26.4,
  boxes: pillars,
  rotated,
  build(b) {
    const base = b.parent.clone(),
      wall = surface('#c9c4ba', 'tile', 17),
      band = '#a9a39b',
      stacks = books(),
      r = rng(256)
    b.ground(0, 0.128, 4, 53.8, 40, tile, 5.7)
    b.ao(0, 0, 39, 28, 0.139)
    b.box(0, 12, -10.87, 11.75, 24, 12.18, wall)
    b.box(0, 24.14, -10.87, 11.95, 0.18, 12.28, band)
    // Two perpendicular wings, six and five storeys, with a common recessed lobby.
    for (const s of [-1, 1]) {
      const levels = s === -1 ? 6 : 5
      const top = 4.5 + 3.72 * (levels - 1) + 0.839
      const center = (s * wing) / 2
      b.parent
        .copy(base)
        .multiply(new T.Matrix4().makeRotationY((-s * Math.PI) / 4).setPosition(0, 0, axis))
      b.box(center, top / 2, -thickness / 2, wing, top, thickness, wall)
      b.box(center, 0.462, -thickness / 2, wing + 0.127, 0.693, thickness + 0.17, brick)
      b.box(center, top - 0.677, -thickness / 2, wing + 0.228, 0.281, thickness + 0.228, band)
      b.box(center, top, -thickness / 2, wing + 0.163, 0.123, thickness + 0.205, silver)
      b.box(center, top + 0.51, -5.74, 4.6, 1.065, 4.16, band)
      b.box(center, top + 1.068, -5.74, 4.8, 0.148, 4.382, dark)
      roofName(b, s, top, s < 0 ? '常山县图书馆' : '档案局')
      // Narrow upper reading-room windows, paired with wide lower ribbon glazing.
      for (let j = 0; j < levels; j++) {
        const cy = j === 0 ? 2.274 : 4.5 + 3.72 * (j - 0.5)
        if (j > 0)
          b.box(center, cy - 1.72, -thickness / 2, wing + 0.091, 0.372, thickness + 0.087, band)
        if (j > 0) {
          for (const u of j <= 2 ? [4.13, 15.66, 18.65] : [4.13, 7.28, 10.43, 13.58, 16.73, 19.86]) {
            if (s > 0 && u > 19) continue
            frame(
              b,
              u * s,
              cy,
              0.006,
              j <= 2 ? 1.82 : 1.031,
              j <= 2 ? 2.14 : 2.735,
              j <= 2 ? 2 : 1,
              ((u + j) | 0) % 5,
            )
          }
          if (j <= 2) frame(b, s * 9.94, cy, 0.008, 6.761, 2.122, 6, j)
        } else {
          for (let i = 0; i < 4; i++) {
            const x = s * (7.33 + i * 4.19)
            frame(b, x, cy, 0.046, 3.64, 3.29, 3, i)
            if (i === 0 || i === 1) b.panel(x, 1.96, 0.194, 3.55, 2.21, stacks)
          }
        }
        for (let k = 0; k < 5; k++)
          frame(b, s * (2.62 + 4.5 * k), cy, -thickness - 0.215, 2.462, 2.119, 2, (k + j) % 5)
      }
      const parent = b.parent.clone()
      // The returns are visible behind the recessed front wings.
      b.parent.multiply(new T.Matrix4().makeRotationY((s * Math.PI) / 2).setPosition(s * wing, 0, 0))
      for (let j = 0; j < levels; j++) {
        const cy = j === 0 ? 2.274 : 4.5 + 3.72 * (j - 0.5)
        const u = s * (s < 0 ? 2.52 : 1.378)
        if (s < 0 || j < 3)
          frame(b, u, cy, 0.064, s < 0 ? 2.806 : 1.644, s < 0 ? 3.18 : 1.574, 3, j % 4)
        frame(b, s * 7.484, cy, 0.064, 1.577, j < 3 ? 2.075 : 1.217, 2, (j + 1) % 5)
      }
      if (s > 0) {
        b.box(4.677, top * 0.525, 0.456, 2.477, top + 1.424, 0.977, '#587076')
        for (let k = 0; k < 13; k++) b.box(4.677, k * 1.77, 0.966, 2.5, 0.071, 0.064, dark)
        for (let k = 0; k < 3; k++)
          b.box(3.51 + 1.178 * k, top * 0.535, 0.96, 0.069, top + 1.364, 0.057, dark)
      }
      b.parent.copy(parent)
      if (s < 0) {
        b.box(-21.68, top - 6.63, 0.46, 4.341, 3.416, 1.186, wall)
        frame(b, -21.68, top - 6.22, 1.064, 2.213, 1.202, 4, 3)
        b.box(-21.68, top - 8.318, 0.55, 4.522, 0.154, 1.157, shade)
        b.box(-22.711, top - 2.184, 0.155, 0.772, 5.62, 0.46, wall)
        b.box(-22.711, top + 0.583, 0.155, 0.94, 0.17, 0.611, band)
      } else {
        b.box(21.57, top - 5.46, 0.087, 3.631, 10.247, 0.294, '#7c9698')
        for (let i = 0; i < 7; i++)
          b.box(21.57, top - 0.38 - i * 1.68, 0.241, 3.62, 0.053, 0.056, shade)
        for (const u of [19.78, 21.58, 23.37]) b.box(u, top - 5.447, 0.242, 0.043, 10.253, 0.061, shade)
      }
      b.parent.copy(base)
    }
    // Shallow stone porte-cochere, glass doors, reading-room shelves and return box.
    b.box(0, 2.34, -3.08, 8.68, 4.665, 4.06, shade)
    for (let j = -3; j <= 3; j++) {
      b.box(j * 1.136, 2.137, -0.985, 1.081, 3.76, 0.103, glass[Math.abs(j)])
      b.box(j * 1.136, 1.548, -0.911, 1.093, 0.122, 0.025, '#7b9c92')
      b.box(j * 1.136, 3.178, -0.891, 1.143, 0.085, 0.067, rim)
    }
    for (const s of [-1, 1]) {
      b.box(3.9 * s, 2.23, 2.66, 0.56, 4.39, 0.56, wall)
      b.box(s * 0.39, 1.556, -0.818, 0.048, 0.781, 0.061, rim)
      b.box(s * 1.82, 4.03, 1.17, 2.46, 0.042, 0.16, light)
      b.pole(s * 4.55, 0.537, 5.33, 0.728, 0.788, '#9c5539')
      b.pole(s * 4.55, 0.891, 5.33, 0.84, 0.126, '#b07452')
      b.sphere(s * 4.55, 1.143, 5.33, 1.101, 0.883, 1.099, '#4e7035')
    }
    b.box(0, 4.483, 0.06, 11.22, 0.687, 6.383, band)
    b.box(0, 4.91, 0.06, 11.52, 0.201, 6.48, dark)
    b.panel(0, 4.456, 3.263, 8.71, 0.621, sign('书 香 常 山　　 全 民 阅 读', '#a73222', '#ffe49d', 14))
    b.box(-2.937, 0.871, 0.286, 1.165, 1.478, 0.745, '#466365')
    b.box(-2.937, 1.231, 0.674, 0.759, 0.133, 0.043, dark)
    b.panel(-2.937, 0.838, 0.683, 0.868, 0.335, sign('还书箱', '#e3dbbf', '#273c37', 2.5))
    for (const s of [-1, 1]) {
      tree(b, s * 19.3, 12.6, 8.86, 998 + s)
      tree(b, s * 11.73, 12.89, 4.45, 1256 + s)
      b.box(s * 19.3, 0.17, 12.6, 1.62, 0.126, 1.62, '#645645')
      b.box(s * 10.29, 0.388, 12.88, 10.3, 0.504, 2.89, '#a89982')
      b.ao(s * 10.29, 12.88, 14.33, 5, 0.143)
      for (let j = 0; j < 83; j++) {
        const x = s * 10.29 + (r() - 0.5) * 9.27
        b.sphere(
          x,
          0.858,
          12.88 + (r() - 0.5) * 2.21,
          0.89,
          0.58 + r() * 0.63,
          1.001,
          j % 3 ? '#688141' : '#97453b',
        )
      }
      // Low notice boards face the road with a roof against rain.
      if (s === 1) {
        for (const q of [-1, 1]) b.pole(8.014 + q * 1.426, 1.29, 12.031, 0.093, 2.28, silver)
        b.box(8.014, 2.01, 12.031, 3.152, 1.271, 0.141, '#365566')
        b.box(8.014, 2.689, 12.031, 3.382, 0.101, 0.514, '#294656', 0.15)
        b.panel(
          8.014,
          2.042,
          12.108,
          3.005,
          1.077,
          sign('南 孔 书 屋', '#2b5167', '#efe7d3', 2.8, 'bold', '阅读     ·     分享     ·     交流'),
        )
      }
      b.pole(s * 5.971, 4.36, 12.875, 0.137, 8.487, '#edece7')
      b.pole(s * 5.971, 1.13, 12.875, 0.186, 2.05, '#254372')
      rail(b, [s * 5.97, 7.16, 12.875], [s * 5.97, 8.247, 14.781], 0.081, silver)
      b.box(s * 5.97, 8.258, 14.836, 0.461, 0.147, 1.183, '#244a6f')
      b.box(s * 5.97, 8.175, 14.836, 0.366, 0.039, 1.164, light)
    }
  },
}
