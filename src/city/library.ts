import * as T from 'three'
import { rightWing, rightBoxes } from './libraryStair'
import { libraryRooms, angled, walls } from './libraryRooms'
import { wingLength as wing, wingDepth as thickness, wingAxis as axis } from './libraryFloor'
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
  const x = s * (s < 0 ? 10.26 : 12.86)
  for (let i = 0; i < label.length; i++) {
    const a = x + (i - (label.length - 1) / 2) * 2.52
    for (const side of [-1, 1]) {
      b.box(a + side * 0.85, top + 1.15, -0.243, 0.051, 2.32, 0.061, shade)
      rail(b, [a + side * 0.85, top + 0.04, -1.59], [a + side * 0.85, top + 2.22, -0.24], 0.053, shade)
    }
    for (let j = 0; j <= 10; j++) b.box(a, top + 0.39 + j * 0.19, -0.246, 1.801, 0.034, 0.047, shade)
    rail(b, [a - 0.85, top + 0.58, -0.288], [a + 0.85, top + 2.22, -0.288], 0.028, shade)
  }
  b.panel(x, top + 1.38, -0.173, span, 2.136, lettering(label, '#941f1d', true))
}
const pillars: LocalBox[] = [
  ...walls,
  [3.296, -7.041, 0.45, 0.54, 1.92],
  [-3.9, 2.66, 0.582, 0.582, 4.6],
  [3.9, 2.66, 0.582, 0.582, 4.6],
]
const rotated = [...angled, ...rightBoxes]
for (const s of [-1, 1]) {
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
      wall = surface('#c6c5c3', 'tile', 17),
      band = '#a9a39b',
      r = rng(256)
    b.ground(0, 0.128, 4, 53.8, 40, tile, 5.7)
    b.ao(0, 0, 39, 28, 0.139)
    libraryRooms(b, wall)
    b.box(0, 14.21, -10.87, 11.75, 19.58, 12.18, wall)
    b.box(0, 24.14, -10.87, 11.95, 0.18, 12.28, band)
    // Two perpendicular wings, six and five storeys, with a common recessed lobby.
    for (const s of [-1, 1]) {
      const levels = s === -1 ? 6 : 5
      const top = 4.5 + 3.72 * (levels - 1) + 0.839
      const center = (s * wing) / 2
      b.parent
        .copy(base)
        .multiply(new T.Matrix4().makeRotationY((-s * Math.PI) / 4).setPosition(0, 0, axis))
      const underside = s > 0 ? 8.143 : 4.41
      b.box(center, (top + underside) / 2, -thickness / 2, wing, top - underside, thickness, wall)
      if (s > 0) {
        rightWing(b, wall)
        frame(b, 4.13, 6.36, 0.01, 1.82, 2.134, 2, 3)
        b.box((wing + 6.136) / 2, 0.454, 0.017, wing - 6.026, 0.64, 0.074, brick)
      }
      b.box(center, top - 0.677, -thickness / 2, wing + 0.228, 0.281, thickness + 0.228, band)
      b.box(center, top, -thickness / 2, wing + 0.163, 0.123, thickness + 0.205, silver)
      b.box(center, top + 0.51, -5.74, 4.6, 1.065, 4.16, band)
      b.box(center, top + 1.068, -5.74, 4.8, 0.148, 4.382, dark)
      if (s < 0) roofName(b, s, top, '常山县图书馆')
      else {
        const roofBase = b.parent.clone()
        b.parent.multiply(new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(wing, 0.065, 10.638))
        roofName(b, s, top, '档案')
        b.parent.copy(roofBase)
      }
      // Narrow upper reading-room windows, paired with wide lower ribbon glazing.
      for (let j = 0; j < levels; j++) {
        const cy = j === 0 ? 2.274 : 4.5 + 3.72 * (j - 0.5)
        if (s > 0 && j < 2) continue
        if (j > 0)
          b.box(center, cy - 1.72, -thickness / 2, wing + 0.091, 0.372, thickness + 0.087, band)
        if (j > 0) {
          for (const u of j <= 2 ? [4.13, 15.66, 18.65] : [4.13, 7.28, 10.43, 13.58, 16.73, 19.86]) {
            if ((s > 0 && u > 19) || (s < 0 && j >= 3 && u > 18)) continue
            frame(
              b,
              u * s,
              cy,
              0.006,
              j <= 2 || (s < 0 && u === 16.73) ? 1.82 : 0.974,
              j <= 2 ? 2.14 : 2.813,
              j <= 2 || (s < 0 && u === 16.73) ? 2 : 1,
              ((u + j) | 0) % 5,
            )
          }
          if (j <= 2) frame(b, s * 9.94, cy, 0.008, 6.761, 2.122, 6, j)
        }
        for (let k = 0; k < 5; k++)
          if (j > 0 || k >= 1)
            frame(b, s * (2.62 + 4.5 * k), cy, -thickness - 0.215, 2.462, 2.119, 2, (k + j) % 5)
      }
      const parent = b.parent.clone()
      // The returns are visible behind the recessed front wings.
      b.parent.multiply(new T.Matrix4().makeRotationY((s * Math.PI) / 2).setPosition(s * wing, 0, 0))
      for (let j = 0; j < levels; j++) {
        const cy = j === 0 ? 2.274 : 4.5 + 3.72 * (j - 0.5)
        if (s > 0 && j < 2) continue
        const u = s * (s < 0 ? 2.52 : 1.378)
        if (s < 0 || j < 3)
          frame(b, u, cy, 0.064, s < 0 ? 2.806 : 1.644, s < 0 ? 3.18 : 1.574, 3, j % 4)
        if (s < 0) frame(b, s * 7.484, cy, 0.064, 1.577, j < 3 ? 2.075 : 1.217, 2, (j + 1) % 5)
        else
          for (const dx of [-1, 0, 1])
            for (const dy of [-1, 1])
              frame(b, 7.698 + dx * 0.931, cy + dy * 0.501, 0.058, 0.518, 0.479, 1, (j + dx + 1) % 5)
      }
      if (s > 0) {
        // Glass projection flanked by the pair of raised mullions and
        // horizontal ventilation grilles visible in the side view.
        for (const cy of [2.297, 6.36, 10.08]) {
          for (const x of [1.258, 1.683]) b.box(x, cy, 0.257, 0.131, 2.153, 0.203, shade)
        }
        for (const cy of [13.59, 17.413]) {
          b.box(1.479, cy, 0.048, 0.847, 0.31, 0.083, rim)
          for (let k = -2; k <= 2; k++) b.box(1.479, cy + 0.049 * k, 0.104, 0.732, 0.028, 0.041, shade)
        }
        b.pole(0.227, 10.388, 0.114, 0.099, 20.321, silver)
        for (let i = 0; i < 8; i++) b.pole(0.227, 1.413 + i * 2.59, 0.114, 0.14, 0.094, shade)
        b.box(4.677, (top + 1.395 + 8.143) * 0.5, 0.456, 2.477, top + 1.395 - 8.143, 0.977, '#48606b')
        for (let k = 5; k < 13; k++) b.box(4.677, k * 1.77, 0.966, 2.5, 0.071, 0.064, dark)
        for (let k = 0; k < 3; k++)
          b.box(3.51 + 1.178 * k, top * 0.535, 0.96, 0.069, top + 1.364, 0.057, dark)
      }
      b.parent.copy(parent)
      if (s < 0) {
        // The 2017 front view shows a yellow blind in the top left bay,
        // a stacked strip of end windows and pipework crossing the panels.
        const blindY = top - 2.732
        b.box(-18.608, blindY, 0.098, 1.989, 2.614, 0.182, shade)
        b.box(-18.608, blindY, 0.201, 1.821, 2.445, 0.037, '#ba8934')
        for (let k = -6; k <= 6; k++)
          b.box(-18.608, blindY + k * 0.17, 0.229, 1.833, 0.023, 0.039, '#946a28')
        for (const j of [0, 1, 2, 3, 5]) {
          const y = j === 0 ? 2.19 : 4.5 + 3.72 * (j - 0.5)
          frame(b, -21.639, y, 0.139, 2.087, 2.911, 3, 2)
          b.box(-21.639, y - 0.739, 0.296, 2.051, 0.057, 0.051, rim)
        }
        for (const x of [-17.697, -2.184]) {
          const sill = x > -6 ? 4.47 : 0.36
          b.pole(x, (top * 0.98 + sill) / 2, 0.359, 0.118, top * 0.98 - sill, rim)
          for (let i = x > -6 ? 2 : 0; i < 8; i++)
            b.pole(x, 1.331 + i * 2.836, 0.359, 0.147, 0.085, shade)
        }
        b.box(-21.68, top - 6.63, 0.46, 4.341, 3.416, 1.186, wall)
        for (const j of [-1, 1])
          b.box(-21.68 + 0.191 * j, top - 6.274, 1.249, 0.124, 1.823, 0.223, shade)
        frame(b, -21.68, top - 6.22, 1.064, 2.213, 1.202, 4, 3)
        b.box(-21.68, top - 8.318, 0.55, 4.522, 0.154, 1.157, shade)
        b.box(-22.711, top - 2.184, 0.155, 0.772, 5.62, 0.46, wall)
        b.box(-22.711, top + 0.583, 0.155, 0.94, 0.17, 0.611, band)
      } else {
        b.box(21.57, top - 5.46, 0.087, 3.631, 10.247, 0.294, '#536d78')
        const reflection = canvas(256, 768, (g) => {
          const grad = g.createLinearGradient(0, 0, 0, 768)
          grad.addColorStop(0, '#5d7790')
          grad.addColorStop(0.55, '#708d99')
          grad.addColorStop(1, '#506773')
          g.fillStyle = grad
          g.fillRect(0, 0, 256, 768)
          g.fillStyle = '#a7bcc121'
          for (let i = 0; i < 4; i++) g.fillRect(i * 67, 0, 2, 768)
          g.fillStyle = '#6171707a'
          g.fillRect(0, 592, 86, 180)
          g.fillRect(72, 559, 144, 225)
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 5; j++) {
              g.fillStyle = '#44586b51'
              g.fillRect(82 + i * 31, 581 + j * 41, 21, 22)
            }
        })
        b.panel(
          21.57,
          top - 5.46,
          0.239,
          3.625,
          10.24,
          new T.MeshStandardMaterial({ map: reflection, roughness: 0.29 }),
        )
        b.box(11.324, top + 0.13, -0.254, 16.719, 0.127, 0.117, silver)
        for (let i = 0; i < 11; i++) {
          const x = 4.092 + i * 1.448
          b.box(x, top + 0.118, -0.433, 1.102, 0.248, 0.378, rim)
          b.box(x, top + 0.168, -0.227, 0.914, 0.092, 0.033, shade)
        }
        b.pole(5.691, 12.583, 0.211, 0.102, 15.516, rim)
        for (let i = 0; i < 6; i++) b.pole(5.691, 5.74 + i * 2.574, 0.211, 0.134, 0.081, shade)
        for (let i = 0; i < 7; i++)
          b.box(21.57, top - 0.38 - i * 1.68, 0.256, 3.62, 0.053, 0.056, shade)
        for (const u of [19.78, 21.58, 23.37]) b.box(u, top - 5.447, 0.242, 0.043, 10.253, 0.061, shade)
      }
      b.parent.copy(base)
    }
    // Shallow stone porte-cochere, glass doors, reading-room shelves and return box.
    b.box(0, 3.614, -1.017, 8.686, 1.107, 0.204, shade)
    for (let j = -3; j <= 3; j++) {
      if (Math.abs(j) < 2) {
        b.box(j * 1.136, 3.608, -0.982, 1.076, 0.812, 0.117, glass[2])
        continue
      }
      b.box(j * 1.136, 2.137, -0.985, 1.081, 3.76, 0.103, glass[Math.abs(j)])
      b.box(j * 1.136, 1.548, -0.911, 1.093, 0.122, 0.025, '#7b9c92')
      b.box(j * 1.136, 3.178, -0.891, 1.143, 0.085, 0.067, rim)
    }
    for (const s of [-1, 1]) {
      b.box(3.9 * s, 2.23, 2.66, 0.56, 4.39, 0.56, wall)
      b.box(s * 1.648, 1.632, -1.037, 0.135, 3.139, 0.179, rim)
      b.box(s * 1.565, 1.589, -1.614, 0.071, 2.876, 1.232, glass[2])
      b.box(s * 1.484, 1.426, -1.991, 0.051, 0.685, 0.058, rim)
      b.box(s * 1.564, 1.523, -1.609, 0.103, 0.114, 1.216, '#64867e')
      b.box(s * 1.82, 4.03, 1.17, 2.46, 0.042, 0.16, light)
      b.pole(s * 4.55, 0.537, 5.33, 0.728, 0.788, '#9c5539')
      b.pole(s * 4.55, 0.891, 5.33, 0.84, 0.126, '#b07452')
      b.sphere(s * 4.55, 1.143, 5.33, 1.101, 0.883, 1.099, '#4e7035')
    }
    b.box(0, 4.483, 0.06, 11.22, 0.687, 6.383, band)
    b.box(-1.317, 3.943, 3.823, 7.006, 0.109, 1.624, '#a02f29', 0.23)
    b.box(-1.317, 3.669, 4.588, 7.006, 0.285, 0.078, '#832a21')
    for (const i of [-1, 0, 1])
      rail(b, [-1.317 + i * 3.387, 4.576, 3.167], [-1.317 + i * 3.387, 3.799, 4.536], 0.052, silver)
    b.box(0, 4.91, 0.06, 11.52, 0.201, 6.48, shade)
    b.panel(
      -1.317,
      3.669,
      4.633,
      6.79,
      0.269,
      sign('书 香 常 山             全 民 阅 读', '#ab2d24', '#ffeacf', 17),
    )
    b.panel(0, 3.613, -0.903, 4.115, 0.684, sign('常山县图书馆', '#38564d', '#ffefc0', 5.97))
    for (const s of [-1, 1]) {
      b.box(3.9 * s, 2.196, 2.965, 0.428, 2.582, 0.087, '#c9b891')
      const plaque = s < 0 ? '常山县图书馆' : '公共阅读空间'
      for (let i = 0; i < plaque.length; i++)
        b.panel(3.9 * s, 3.186 - i * 0.393, 3.017, 0.274, 0.318, lettering(plaque[i], '#32241a'))
    }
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
