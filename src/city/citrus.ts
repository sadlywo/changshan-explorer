import * as T from 'three'
import { Batch } from '../world/batch'
import { surface, glass, sign, tile, light, rng, night, canvas } from '../world/materials'
import type { Landmark, LocalBox } from './landmarkShapes'
import { tree } from './landmarkGreen'
import { frame, lettering } from './library'

const stone = '#ccb19a',
  red = '#a3472f',
  jade = '#296657',
  iron = '#545046',
  white = '#e6e3da'
function board() {
  const map = canvas(2048, 84, (g) => {
    g.fillStyle = '#52191c'
    g.fillRect(0, 0, 2048, 84)
    g.font = 'bold 53px "Microsoft YaHei",sans-serif'
    g.fillStyle = '#ffb75b'
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.fillText(
      '常 山 胡 柚　　·　　金 秋 开 市　　产 地 直 供　　·　　小 城 大 柚　　欢 迎 您',
      1024,
      43,
    )
    g.fillStyle = '#f5772e'
    for (let x = 0; x < 2048; x += 7) for (const y of [1, 78]) g.fillRect(x, y, 5, 4)
    g.fillStyle = '#2b0a1033'
    for (let i = 0; i < 84; i += 4) g.fillRect(0, i, 2048, 1)
  })
  const mat = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#ffca81',
    emissiveIntensity: 0.61,
  })
  night.push(mat)
  return mat
}
// Cylindrical fascia with continuous UVs. The yellow wall, two cornices and the
// dot matrix strip all turn the corner without seams between their panels.
function sector(
  b: Batch,
  r: number,
  h: number,
  y: number,
  arc: number,
  mat: string | T.Material,
  center = -4,
) {
  const face = new T.CylinderGeometry(r, r, h, 56, 1, true, -arc, arc * 2)
  b.add(face, 0, y, center, 1, 1, 1, mat)
}
function outdoorUnit(b: Batch, x: number, y: number, z: number) {
  b.box(x, y, z, 0.947, 0.59, 0.421, '#b8b2a6')
  b.pole(x - 0.162, y, z + 0.212, 0.461, 0.038, iron, Math.PI / 2)
  for (let i = -3; i <= 3; i++) b.box(x - 0.162, y + i * 0.061, z + 0.241, 0.402, 0.012, 0.018, white)
  b.box(x + 0.297, y + 0.056, z + 0.216, 0.128, 0.074, 0.026, '#927856')
  b.box(x, y - 0.315, z, 0.979, 0.056, 0.528, '#746a5f')
}

const blocks: LocalBox[] = [
  [0, -3.83, 21.6, 14.44, 25],
  [0, 6.06, 5.53, 5.51, 24],
]
const rotated: [number, number, number, number, number, number][] = []
for (let i = -5; i <= 5; i++) {
  const a = i * 0.162
  rotated.push([10.882 * Math.sin(a), 10.882 * Math.cos(a) - 4, 1.81, 3.94, 8.5, a])
}
for (const s of [-1, 1])
  blocks.push(
    [s * 12.61, 8.6, 2.17, 2.17, 5.92],
    [s * 4.11, 13.6, 1.744, 0.588, 1.05],
    [s * 11.89, 1.956, 3.96, 5.268, 9.2],
    [s * 7.99, 10.93, 3.09, 1.338, 1.212],
  )
export const citrus: Landmark = {
  w: 29,
  d: 27,
  h: 27,
  boxes: blocks,
  rotated,
  build(b) {
    const base = b.parent.clone(),
      random = rng(5091),
      wall = surface('#dedad2', 'tile', 25),
      lower = surface('#c79e75', 'wall')
    function face(x: number, y: number, z: number, a: number) {
      b.parent.copy(base).multiply(new T.Matrix4().makeRotationY(a).setPosition(x, y, z))
    }
    b.ground(0, 0.128, 1.5, 26, 26.5, tile, 6)
    b.ao(0, 6.7, 27, 14.3, 0.134)
    b.box(0, 12.32, -3.83, 21.6, 24.64, 14.44, wall)
    b.box(0, 24.79, -3.81, 21.92, 0.26, 14.74, white)
    b.box(1.37, 25.712, -4.618, 7.399, 1.716, 5.821, wall)
    b.box(1.37, 26.628, -4.618, 7.654, 0.181, 6.054, iron)
    // Cream tiled tower, curved bay windows, blinds, AC racks and green sun hoods.
    for (const s of [-1, 1]) {
      b.box(s * 5.58, 16.3, 3.874, 3.276, 16.61, 2.369, wall)
      b.box(s * 5.58, 24.609, 3.874, 3.367, 0.201, 2.543, white)
      b.box(s * 7.03, 16.49, 4.916, 0.609, 16.321, 0.682, white)
      b.box(s * 9.74, 17.143, 3.521, 0.722, 15.544, 0.306, '#bdb8aa')
      b.box(s * 11.91, 5.678, 1.804, 3.947, 11.256, 5.148, wall)
      b.box(s * 11.91, 11.35, 1.804, 4.098, 0.155, 5.379, iron)
      for (let k = 0; k < 3; k++) {
        frame(b, s * 11.922, 2.022 + k * 3.56, 4.397, 3.24, 2.18, 4, k)
        for (let j = -5; j <= 5; j++)
          b.box(
            s * 11.922 + j * 0.28,
            2.022 + k * 3.56,
            4.578,
            0.026,
            2.264,
            0.046,
            s === -1 ? '#838d84' : iron,
          )
      }
      face(s * 10.8, 0, -3.84, (s * Math.PI) / 2)
      for (let j = 0; j < 6; j++)
        for (let k = -1; k <= 1; k++) {
          const x = k * 4.328,
            y = 2.69 + j * 3.77
          frame(b, x, y, 0.052, 2.71, 2.169, 3, j + k + 1)
          b.box(x, y + 1.259, 0.458, 2.974, 0.115, 1.06, j % 2 ? jade : '#60877b', 0.217)
          if (j > 1 && k !== 0) outdoorUnit(b, x + 0.83, y - 1.447, 0.256)
        }
      b.parent.copy(base)
    }
    for (let j = 0; j < 6; j++)
      for (let k = -2; k <= 2; k++) {
        face(k * 3.935, 2.538 + j * 3.77, -11.06, Math.PI)
        frame(b, 0, 0, 0, 2.69, 2.125, 3, (j + 3 + k) % 5)
      }
    b.parent.copy(base)
    sector(b, 6.031, 15.765, 16.781, 0.877, wall, 1.419)
    sector(b, 6.182, 0.174, 24.698, 0.877, iron, 1.419)
    for (let j = 0; j < 4; j++) {
      const y = 11.32 + 3.642 * j
      sector(b, 6.078, 1.723, y, 0.835, glass[j === 3 ? 3 : 1], 1.419)
      sector(b, 6.255, 0.137, y + 0.961, 0.84, iron, 1.419)
      for (let k = -6; k <= 6; k++) {
        const a = k * 0.138
        b.box(6.114 * Math.sin(a), y, 1.419 + 6.114 * Math.cos(a), 0.065, 1.736, 0.064, white, 0, a)
      }
      for (const s of [-1, 1]) {
        const x = s * 8.419
        frame(b, x, y, 3.473, 1.987, 1.78, 2, 2)
        b.box(x, y + 1.151, 4.07, 2.388, 0.171, 1.483, j < 3 ? jade : '#787571', 0.285)
        outdoorUnit(b, s * 5.329, y - 0.711, 5.323)
        if (s < 0) outdoorUnit(b, s * 4.125, y - 1.049, 6.107)
      }
    }
    // Recessed shop doors and individual bays below the overhanging circular band.
    const theta = 0.921
    const bright = lettering('中国常山胡柚交易中心', '#f6f2e5', true)
    sector(b, 12.38, 7.716, 4.062, theta, lower)
    sector(b, 13.61, 2.381, 8.272, theta, lower)
    sector(b, 13.684, 0.142, 9.519, theta, '#947655')
    sector(b, 13.701, 0.652, 7.302, theta, board())
    sector(b, 13.725, 0.066, 6.947, theta, iron)
    sector(b, 13.68, 0.093, 7.668, theta, red)
    sector(b, 13.69, 1.592, 8.536, 0.846, bright)
    for (let i = 0; i < 32; i++) {
      const a = theta * ((i + 0.5) / 16 - 1)
      b.box(12.88 * Math.sin(a), 6.884, 12.88 * Math.cos(a) - 4, 0.805, 0.158, 1.503, stone, 0, a)
    }
    for (let j = -5; j <= 5; j++) {
      const a = j * 0.164
      face(12.591 * Math.sin(a), 0, 12.591 * Math.cos(a) - 4, a)
      if (Math.abs(j) > 0) frame(b, 0, 5.838, 0, 1.945, 1.868, 2, (j + 6) % 4)
      b.box(-1.02, 3.538, 0.072, 0.099, 6.695, 0.264, stone)
      if (Math.abs(j) < 1) {
        b.box(0, 5.068, 0.093, 2.026, 3.892, 0.369, lower)
        b.panel(
          0,
          4.393,
          0.288,
          1.93,
          1.219,
          sign('胡柚交易中心', '#ab855f', '#ffe6b4', 1.61, 'bold', '常 山 · 浙 江'),
        )
        b.sphere(0, 5.959, 0.471, 0.97, 0.855, 0.486, '#e7a332')
        b.sphere(0.32, 6.355, 0.449, 0.633, 0.214, 0.209, jade)
      }
      const center = Math.abs(j) < 1
      b.box(0, 1.722, 0.043, 2.051, 3.185, 0.222, center ? '#2c2821' : glass[Math.abs(j) % 5])
      for (const s of [-1, 1]) {
        b.box(s * 0.932, 1.698, 0.192, 0.084, 3.151, 0.134, s < 0 ? iron : '#9ca097')
        b.box(s * 0.107, 1.487, 0.252, 0.039, 0.635, 0.049, '#c59c64')
      }
      if (!center) {
        b.box(0, 3.962, 0.138, 2.102, 1.04, 0.389, j < 0 ? jade : red)
        b.box(0, 3.17, 0.62, 2.141, 0.147, 1.179, j < 0 ? '#36584f' : '#914636', 0.245)
        b.box(0, 3.01, 0.978, 0.934, 0.045, 0.092, light)
        if (Math.abs(j) === 3)
          b.panel(
            0,
            3.977,
            0.343,
            1.98,
            0.908,
            sign(j < 0 ? '胡柚鲜果' : '山茶油坊', j < 0 ? jade : red, '#ffe1ab', 2.18),
          )
        if (Math.abs(j) % 2 === 0) {
          b.box(0, 1.161, 0.37, 1.792, 1.685, 0.21, '#673f29')
          for (let k = 0; k < 3; k++) {
            b.box(0, 0.492 + 0.55 * k, 0.592, 1.875, 0.075, 0.521, '#a06c42')
            for (let i = -3; i <= 3; i++) {
              if (j < 0)
                b.sphere(
                  i * 0.234,
                  0.644 + 0.55 * k,
                  0.602,
                  0.228,
                  0.211,
                  0.214,
                  k === 2 ? '#e8a82e' : '#d4be41',
                )
              else {
                b.pole(i * 0.227, 0.69 + 0.55 * k, 0.589, 0.178, 0.36, '#bd8131')
                b.pole(i * 0.227, 0.725 + 0.55 * k, 0.589, 0.185, 0.163, '#f4d6a1')
                b.pole(i * 0.227, 0.909 + 0.55 * k, 0.589, 0.101, 0.088, '#742e28')
              }
            }
          }
        }
      } else {
        for (let i = 0; i < 11; i++) b.box(0, 0.397 + i * 0.248, 0.204, 1.741, 0.022, 0.044, '#867369')
      }
    }
    b.parent.copy(base)
    for (const s of [-1, 1]) {
      tree(b, s * 12.61, 8.6, 7.1, 101 + s)
      b.box(s * 12.61, 0.271, 8.6, 2.17, 0.348, 2.17, '#857764')
      b.box(s * 12.61, 0.461, 8.6, 1.94, 0.052, 1.94, '#464c29')
      // Stacked ventilated fruit crates at the edge of the unloading bay.
      for (let i = 0; i < 2; i++)
        for (let j = 0; j < 2 - i; j++) {
          const u = s * 4.11 + (i - 0.5) * 0.765,
            y = 0.363 + j * 0.454
          b.box(u, y, 13.6, 0.713, 0.407, 0.552, '#a84925')
          for (let k = 0; k < 6; k++)
            b.box(u + (k - 2.5) * 0.093, y, 13.882, 0.047, 0.231, 0.018, '#48241c')
          for (const e of [-1, 1]) b.box(u, y + 0.178 * e, 13.6, 0.749, 0.055, 0.592, '#ce693c')
          for (let k = 0; k < 13; k++)
            b.sphere(
              u + (random() - 0.5) * 0.601,
              y + 0.228,
              13.6 + (random() - 0.5) * 0.422,
              0.163,
              0.182,
              0.181,
              k % 2 ? '#d4a124' : '#daba4c',
            )
        }
      b.ao(s * 4.11, 13.6, 2.67, 1.1, 0.139)
      b.box(s * 7.99, 0.376, 10.93, 3.042, 0.49, 1.234, '#795032')
      b.ao(s * 7.99, 10.93, 4.996, 2.09, 0.14)
      for (let i = -1; i <= 1; i++) {
        const x = s * 7.99 + i * 0.995,
          z = 10.93
        b.box(x, 0.669, z, 0.974, 0.174, 1.146, '#c78c53')
        for (let j = 0; j < 29; j++) {
          const u = x + (random() - 0.5) * 0.755,
            v = z + (random() - 0.5) * 0.91
          b.sphere(
            u,
            0.738 + random() * 0.229,
            v,
            0.24,
            0.23,
            0.238,
            ['#e9b32a', '#de9a26', '#e9c451', '#acca45'][j % 4],
          )
        }
        for (const e of [-1, 1]) {
          b.box(x, 0.807, z + e * 0.561, 0.972, 0.234, 0.061, '#c99966')
          b.box(x + e * 0.464, 0.807, z, 0.053, 0.223, 1.154, '#b48055')
        }
      }
      b.panel(s * 7.99, 0.438, 11.556, 1.456, 0.407, sign('常山胡柚', '#c89c66', '#612c20', 3.46))
    }
  },
}
