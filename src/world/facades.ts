import { Batch, block } from './batch'
import { rand, wall, winLight, light, glass, sign } from './materials'
const colors = ['#d7cfbb', '#b2afa3', '#e1d7bf', '#c2977b', '#c6c2b3', '#dbc7ae', '#dddcd3', '#dac9ac']
const shops = [
  ['东街五金', '#205278'],
  ['林记鲜果', '#435f36'],
  ['小城照相馆', '#414347'],
  ['双柚茶坊', '#783e31'],
  ['阿满包子铺', '#993022', '手 工 现 包    ·    鲜 肉    辣 包'],
  ['老街理发', '#1b514a'],
  ['杨家贡面', '#84442d'],
  ['文具书屋', '#346691'],
  ['巷口夹饼', '#9e3122', '油 炸 粿    ·    臭 豆 腐'],
  ['南门布庄', '#494546'],
  ['晨光小食', '#bc6433'],
  ['胡柚鲜果', '#326848'],
  ['荣昌百货', '#35506c'],
  ['修车行', '#8d352e'],
  ['小巷花坊', '#485f54'],
  ['青瓦饭馆', '#8f2d24'],
  ['天马茶庄', '#4f5336'],
  ['一碗鲜', '#9a4829'],
  ['平安药房', '#207369'],
  ['云上客栈', '#624636'],
  ['新桥超市', '#a43121'],
  ['馄饨面馆', '#946831'],
  ['青石裁缝店', '#323f50'],
  ['饼铺', '#8d3e2f'],
]
const edge = '#a79e8d',
  frame = '#c5c5bb',
  dark = '#2c3030',
  pipe = '#a49c8a'
export const units: { x: number; z: number; w: number; angle: number; name: string; floors: number }[] =
  []
function unit(b: Batch, x: number, z: number, w: number, angle: number, idx: number, level = 1) {
  let [name, bg, sub] = shops[idx % shops.length]
  const front = idx === 4 || idx === 8
  const floors = [5, 4, 6, 5, 5, 4, 6, 4, 5, 6, 4, 5][idx % 12],
    h = 3.6 + (floors - 1) * 3,
    cols = Math.max(2, Math.round(w / 3.15)),
    span = w / cols
  const face = colors[idx % 8],
    rx = Math.sin(angle),
    rz = Math.cos(angle)
  b.place(x, 0, z, angle)
  units.push({ x, z, w, angle, name, floors })
  block(x - rx * 5, z - rz * 5, w, 10, h, angle)
  b.box(0, (h + 3.42) * 0.5, -5, w, h - 3.42, 10, wall, 0, 0, 0, face)
  b.box(0, 1.74, -5.76, w, 3.48, 8.48, '#656058')
  b.box(0, h + 0.1, -5, w + 0.21, 0.26, 10.6, edge)
  b.box(0, h + 0.38, -0.05, w, 0.52, 0.23, face)
  b.box(0, h + 0.66, -0.05, w + 0.1, 0.07, 0.33, '#83796b')
  if (idx % 4 === 1) {
    for (const s of [-1, 1]) b.box(0, h + 1, -5 + 2.55 * s, w + 0.2, 0.19, 5.55, '#4a4d4d', s * 0.34)
  } else {
    b.box(-w * 0.18, h + 1.1, -6, 3, 2.1, 3, face)
    b.box(-w * 0.18, h + 2.21, -6, 3.24, 0.14, 3.2, edge)
    for (let k = 0; k < 2; k++) {
      b.pole(w * 0.23, h + 0.73, -1.9 - 2 * k, 1.18, 1.29, '#757a77')
      b.pole(w * 0.23, h + 1.41, -1.9 - 2 * k, 1.26, 0.12, '#555b5b')
    }
  }
  for (let i = 1; i < floors; i++) {
    const y = i * 3 + 2.06
    if (idx % 3 !== 1) b.box(0, y - 1.4, 0.055, w, 0.14, 0.17, idx % 4 === 3 ? '#af654a' : edge)
    for (let c = 0; c < cols; c++) {
      let a = span * (c + 0.5) - w * 0.5,
        balcony = idx % 3 !== 0 && (c === 1 || (c === cols - 1 && idx % 2 === 0)),
        u = balcony ? span - 0.28 : span * 0.56
      const depth = balcony ? 0.71 : 0.08
      if (balcony) {
        b.box(a, y - 1, 0.31, span - 0.12, 0.95, 0.78, wall, 0, 0, 0, i % 2 === 0 ? face : '#bbb8ac')
        b.box(a, y + 1.24, 0.35, span, 0.22, 0.9, edge)
        for (const s of [-1, 1]) b.box(a + (s * (span - 0.21)) / 2, y, 0.31, 0.13, 2.6, 0.8, face)
      }
      b.box(a, y, depth - 0.03, u + 0.16, 1.84, 0.12, '#514f48')
      b.box(
        a,
        y,
        depth + 0.035,
        u,
        1.68,
        0.028,
        rand() > 0.937 ? winLight : glass[Math.floor(rand() * 5)],
      )
      b.box(a, y - 0.91, depth + 0.018, u + 0.3, 0.12, 0.32, frame)
      for (let k = 0; k <= (balcony ? 4 : 2); k++)
        b.box(a + u * (k / (balcony ? 4 : 2) - 0.5), y, depth + 0.066, 0.048, 1.7, 0.065, frame)
      b.box(a, y + 0.45, depth + 0.062, u, 0.046, 0.056, frame)
      if (!level) continue
      if (rand() < 0.44) b.box(a - u * 0.36, y, depth + 0.052, u * 0.24, 1.64, 0.01, '#a69d88')
      if (rand() < 0.38 && !balcony) {
        const px = a + u * 0.41
        b.box(px, y - 1.21, 0.26, 0.79, 0.48, 0.42, '#c8c6b9')
        b.pole(px - 0.1, y - 1.21, 0.48, 0.39, 0.026, '#535754', Math.PI / 2)
        for (let n = 0; n < 7; n++) b.box(px - 0.1, y - 1.37 + n * 0.05, 0.5, 0.39, 0.019, 0.019, frame)
        for (let s of [-1, 1]) b.box(px + s * 0.3, y - 1.49, 0.24, 0.045, 0.055, 0.62, dark)
      }
      for (let q = 0; q < 4; q++) {
        const l = 0.04 + rand() * 0.55
        b.box(
          a + (rand() - 0.5) * u,
          y - 0.99 - l * 0.5,
          0.011,
          rand() * 0.065 + 0.015,
          l,
          0.02,
          idx % 4 === 3 ? '#a8816c' : '#aaa294',
        )
      }
      if (i === 1 && rand() > 0.4)
        for (let n = 0; n < 7; n++)
          b.box(a, y - 0.76 + n * 0.13, depth + 0.18, u + 0.07, 0.025, 0.045, '#687070')
    }
  }
  for (const s of [-1, 1]) {
    b.box((w - 0.42) * s * 0.5, 1.77, -0.68, 0.45, 3.55, 1.6, edge)
    b.box((w - 0.42) * s * 0.5, 0.52, 0.136, 0.45, 0.96, 0.082, '#746c62')
    b.pole((w - 0.21) * s * 0.5, h / 2, 0.19, 0.088, h, pipe)
  }
  b.box(0, 0.14, -0.32, w, 0.185, 1.42, '#827e79')
  b.box(0, 1.55, -1.455, w - 0.55, 2.9, 0.1, '#242c2c')
  for (let i = 0; i < cols; i++) {
    let a = (i + 0.5) * span - w * 0.5
    if (!front && idx % 3 === 2 && i === 1) {
      b.box(a, 1.44, -0.03, span - 0.32, 2.03, 0.078, '#47595a')
      b.box(a, 1.47, 0.049, 0.065, 2.06, 0.085, frame)
      b.box(a, 1.13, 0.118, 0.22, 0.041, 0.102, '#d5ccc1')
    }
    b.box(a, 2.63, -0.85, span * 0.52, 0.06, 0.17, light)
    if (!front) {
      if ((idx % 6 === 1 && i === 0) || (idx % 4 === 2 && i === cols - 1)) {
        b.box(a, 1.42, 0, span - 0.4, 2.6, 0.05, '#848482')
        for (let j = 0; j < 25; j++)
          b.box(a, 0.19 + j * 0.101, 0.032, span - 0.4, 0.022, 0.03, '#575c5c')
      } else {
        for (let j = 0; j < 4; j++) {
          b.box(a, 0.35 + j * 0.42, -1.24, span * 0.9, 0.057, 0.41, '#704c34')
          for (let k = 0; k < (level ? 6 : 2); k++)
            b.box(
              a - span * 0.34 + k * 0.13 * span,
              0.55 + j * 0.42,
              -1.12,
              0.27,
              0.2 + rand() * 0.16,
              0.2,
              ['#a55132', '#d1b889', '#a48754', '#6c8661'][Math.floor(rand() * 4)],
            )
        }
        b.box(a - span * 0.45, 1.45, -0.08, 0.105, 2.72, 0.15, dark)
        b.box(a, 2.31, -0.071, span, 0.077, 0.12, frame)
        if (i !== 1) b.box(a, 0.62, -0.14, span - 0.35, 0.8, 0.24, '#544339')
      }
    }
  }
  b.box(0, 3.17, 0.16, w - 0.26, 1.09, 0.33, bg)
  b.panel(
    0,
    3.17,
    0.334,
    w - 0.45,
    1.03,
    sign(name, bg, '#fff2d1', Math.max(w - 0.5, 5), 'bold', sub || ''),
  )
  b.box(0, 3.8, 0.1, w + 0.02, 0.15, 0.72, '#8b877b')
  if (!front && idx % 3 !== 0) {
    const cloth = idx % 2 ? '#9e4535' : '#385b57'
    b.box(0, 2.54, 0.81, w - 0.58, 0.062, 1.43, cloth, 0.19)
    b.box(0, 2.29, 1.5, w - 0.56, 0.29, 0.065, cloth)
    for (let k = 0; k < Math.floor(w * 2) - 2; k++) {
      b.box(-w * 0.5 + 0.67 + k * 0.5, 2.577, 0.81, 0.11, 0.012, 1.43, '#e3c99c', 0.19)
      b.box(-w * 0.5 + 0.67 + k * 0.5, 2.29, 1.541, 0.11, 0.29, 0.01, '#e3c99c')
    }
  }
  if (level && idx % 2) {
    for (let floor = 1; floor < floors; floor++) {
      for (let c = 0; c < cols; c++)
        if ((floor * 7 + c + idx) % 4 === 1) {
          const wx = (c + 0.5) * span - w * 0.5
          b.box(wx, floor * 3 + 2.98, 0.43, span * 0.79, 0.072, 0.84, '#747b75', 0.19)
        }
    }
    b.box(-w * 0.5 + 0.8, 2.03, 0.14, 0.57, 0.6, 0.05, '#1d5481')
    b.panel(-w * 0.5 + 0.8, 2.03, 0.171, 0.53, 0.51, sign(String(6 + idx * 2), '#275685', '#eef8ff', 1))
    for (let i = 0; i < 4; i++)
      b.box(w * 0.5 - 0.9, 1.78 + i * 0.15, 0.18, 0.45, 0.1, 0.025, i % 2 ? '#bf4a38' : '#ded6c4')
  }
  if (level && idx % 3 === 0) {
    for (let s of [-1, 1]) {
      let a = s * (w / 2 - 0.9)
      b.pole(a, 2.41, 0.91, 0.033, 0.62, dark)
      b.sphere(a, 2.04, 0.91, 0.46, 0.49, 0.46, '#be331b')
      b.pole(a, 1.74, 0.91, 0.075, 0.24, '#d7a040')
    }
  }
  if ((idx === 16 && angle === Math.PI) || idx === 7 || idx === 9 || idx === 0) {
    const side = idx === 9 || idx === 0 ? -1 : 1
    const flip = (side * Math.PI) / 2
    const end = side * w * 0.5
    for (let i = 1; i < floors; i++) {
      const y = i * 3 + 2.06
      for (let z of [-1.75, -4.81, -7.96]) {
        b.box(end, y, z, 0.093, 1.86, 1.84, '#787770')
        b.box(end + side * 0.067, y, z, 0.054, 1.67, 1.67, glass[(i + Math.round(-z)) % 4])
        b.box(end + side * 0.115, y, z, 0.063, 1.7, 0.072, frame)
        b.box(end + side * 0.12, y + 0.41, z, 0.056, 0.059, 1.68, frame)
        b.box(end + side * 0.1, y - 0.95, z, 0.36, 0.13, 2.15, '#a09888')
        if (i % 2) {
          b.box(end + side * 0.25, y - 1.24, z + 0.6, 0.51, 0.48, 0.82, '#b4b1a7')
          b.pole(end + side * 0.51, y - 1.24, z + 0.68, 0.38, 0.03, '#656760', 0, Math.PI / 2)
        }
      }
    }
    const corner = idx === 16
    const band = corner ? '#4278a8' : bg
    b.box(end, 3.18, -4.9, 0.54, 1.2, 10.54, band)
    b.panel(
      end + side * 0.28,
      3.18,
      -4.9,
      9.6,
      1.15,
      sign(corner ? '江 畔 酒 店' : name, band, corner ? '#ff583d' : '#ffefd2', 7.6),
      flip,
    )
    b.box(end, 1.33, -5, 0.19, 2.57, 9.98, corner ? '#814235' : '#6a645c')
    for (const z of [-2, -5, -8]) {
      b.box(end + side * 0.12, 1.44, z, 0.12, 2.25, 2.24, '#2d383a')
      b.box(end + side * 0.2, 1.44, z, 0.07, 2.35, 0.06, frame)
      b.box(end + side * 0.21, 2.16, z, 0.07, 0.07, 2.24, frame)
      for (let i = 0; i < 2; i++)
        b.box(
          end + side * (0.33 + i * 0.26),
          0.209 - i * 0.045,
          z,
          0.41,
          0.2 - i * 0.07,
          2.65,
          '#a39c93',
        )
    }
  }
  b.ao(0, 0.18, w * 1.75, 1.85)
}
export function street(b: Batch) {
  let x = -99
  const widths = [10, 11, 10, 13, 12, 9, 10, 12]
  widths.forEach((w, i) => {
    unit(b, x + w / 2, -11.8 - [0.1, 0.6, 0.2, 0.5, 0, 0.24, 0.5, 0.18][i], w, 0, i)
    x += w
  })
  // First west row is independent of generated background housing.
  x = 12
  ;[9, 12, 11, 13, 9, 10, 13, 10].forEach((w, i) => {
    unit(b, x + w / 2, -11.8 - (i % 3 === 2 ? 0.68 : 0), w, 0, [9, 8, 10, 11, 12, 13, 14, 15][i])
    x += w
  })
  x = 14
  ;[12, 10, 10, 14, 11, 12, 11].forEach((w, i) => {
    unit(b, x + w / 2, 12 + (i % 2) * 0.72, w, Math.PI, 16 + i)
    x += w
  })
  for (const side of [-1, 1])
    for (let j = 0; j < 4; j++)
      unit(
        b,
        side * 12,
        -19 - 12 * j,
        12,
        (-side * Math.PI) / 2,
        12 + ((j + (side > 0 ? 5 : 0)) % 12),
        0,
      )
  b.place(0, 0, 0)
}
