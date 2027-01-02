import * as T from 'three'
import { Batch } from './batch'
import { canvas, sign, night, light, rng } from './materials'

// The face remains readable from across the road. The minute indices, hands and rims
// are solids, the porcelain and its painted numerals use their own transparent layer.
export function dialPrint(radius: number) {
  const map = canvas(1024, 1024, (g) => {
    g.translate(512, 512)
    const patina = g.createRadialGradient(0, 0, 236, 0, 0, 512)
    patina.addColorStop(0, '#cb995608')
    patina.addColorStop(0.8, '#89704a09')
    patina.addColorStop(0.97, '#48361928')
    patina.addColorStop(1, '#38270b91')
    g.fillStyle = patina
    g.fillRect(-512, -512, 1024, 1024)
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.strokeStyle = '#916939'
    for (let i = 0; i < 60; i++) {
      g.rotate(Math.PI / 30)
      g.fillStyle = i % 5 ? '#91693991' : '#73502e'
      g.fillRect(-1.4, -282, 2.8, i % 5 ? 6 : 15)
    }
    for (const r of [285, 291, 500]) {
      g.lineWidth = r === 291 ? 2 : 4
      g.beginPath()
      g.arc(0, 0, r, 0, Math.PI * 2)
      g.stroke()
    }
    g.fillStyle = '#102f30'
    g.font = '700 119px Georgia,serif'
    for (let i = 1; i <= 12; i++) {
      const a = (i * Math.PI) / 6
      g.fillText(String(i), Math.sin(a) * 362, -Math.cos(a) * 362 + 5)
    }
    g.fillStyle = '#755738'
    g.font = 'bold 42px "STKaiti","KaiTi",serif'
    g.fillText('常 山', 0, -186)
    g.font = 'bold 21px Georgia,serif'
    g.fillText('C H A N G S H A N', 0, 190)
  })
  const layer = new T.Mesh(
    new T.CircleGeometry(radius, 96),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  layer.position.z = 0.329
  return layer
}

function lettering(lines: string[], bg: string, fg: string, w: number, h: number) {
  const map = canvas(w, h, (g) => {
    g.fillStyle = bg
    g.fillRect(0, 0, w, h)
    const vertical = h > w
    g.fillStyle = '#d7ad5f'
    if (!vertical) {
      g.fillRect(0, h * 0.055, w, h * 0.018)
      g.fillRect(0, h * 0.926, w, h * 0.018)
      for (const x of [w * 0.055, w * 0.945]) {
        g.strokeStyle = '#ebd296'
        g.lineWidth = h * 0.023
        g.beginPath()
        g.arc(x, h / 2, h * 0.208, 0, Math.PI * 2)
        g.stroke()
        g.fillStyle = '#f5de9c'
        g.font = 'bold ' + h * 0.28 + 'px serif'
        g.textBaseline = 'middle'
        g.textAlign = 'center'
        g.fillText('✧', x, h * 0.51)
      }
    }
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (let i = 0; i < lines.length; i++) {
      const size = vertical ? w * 0.76 : i === 0 ? h * 0.52 : h * 0.14
      const y = vertical ? ((i + 0.5) * h) / lines.length : i === 0 ? h * 0.415 : h * 0.775
      g.font = 'bold ' + size + 'px "STKaiti","KaiTi","Microsoft YaHei",serif'
      g.fillStyle = '#11312c'
      g.fillText(lines[i], w * 0.5 + size * 0.032, y + size * 0.06, w * 0.76)
      g.fillStyle = i && !vertical ? '#f6d994' : fg
      g.fillText(lines[i], w * 0.5, y, w * 0.76)
    }
  })
  const mat = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#ffedbc',
    emissiveIntensity: 0.15,
  })
  night.push(mat)
  return mat
}

const deep = '#104538',
  jade = '#096447',
  gold = '#d4ad67',
  steel = '#b3bcb8',
  ink = '#243837',
  ivory = '#f7edce'
export function postFascia(
  b: Batch,
  f: Batch,
  bay: number,
  left: number,
  right: number,
  depth: number,
) {
  const w = left * bay,
    x = -w / 2
  b.place(0, 0, depth / 2)
  f.place(0, 0, depth / 2)
  // West savings counter, display window and a separate double-leaf glass door.
  b.box(x, 3.68, 0.35, w - 0.08, 1.16, 0.45, deep)
  b.panel(
    x,
    3.68,
    0.58,
    w - 0.16,
    1.1,
    lettering(['邮 政 储 蓄', 'P O S T A L    S A V I N G S'], jade, ivory, 2048, 160),
  )
  b.box(x, 4.285, 0.37, w, 0.09, 0.66, gold)
  b.box(x, 3.085, 0.34, w, 0.105, 0.62, steel)
  b.box(x, 2.89, 0.82, 4.1, 0.15, 1.74, ink)
  f.box(x, 2.806, 0.96, 2.75, 0.038, 0.14, light)
  b.box(x, 1.51, 0.13, 3.76, 2.87, 0.34, deep)
  for (const side of [-1, 1]) {
    const u = x + 0.764 * side
    b.box(u, 1.46, 0.321, 1.48, 2.56, 0.053, '#476262')
    for (const v of [-0.73, 0.73]) f.box(u + v, 1.46, 0.394, 0.068, 2.62, 0.075, steel)
    f.box(u, 1.26, 0.395, 1.39, 0.132, 0.025, jade)
    f.box(x + side * 0.178, 1.31, 0.487, 0.05, 0.61, 0.079, gold)
    f.box(u, 0.23, 0.36, 1.47, 0.14, 0.08, steel)
    for (let j = 0; j < 2; j++) f.box(u, 1.74 + j * 0.83, 0.36, 1.49, 0.035, 0.021, '#9ebcbb')
  }
  b.box(x, 0.168, 0.607, 4.12, 0.112, 1.3, '#827e70')
  const atm = -w + 1.43
  b.box(atm, 1.52, 0.19, 1.9, 2.83, 0.75, steel)
  b.box(atm, 1.64, 0.595, 1.72, 2.5, 0.11, deep)
  b.panel(atm, 2.62, 0.66, 1.67, 0.49, sign('24h · 自助', jade, ivory, 3.4))
  f.box(atm, 1.36, 0.728, 1.14, 1.9, 0.32, steel)
  f.box(atm, 1.56, 0.91, 0.77, 0.56, 0.084, ink)
  f.box(atm, 1.56, 0.96, 0.59, 0.41, 0.031, '#6facae')
  f.panel(atm, 1.56, 0.979, 0.584, 0.397, sign('自助服务', '#145048', ivory, 1.46, 'bold', '欢迎光临'))
  for (let s of [-1, 1]) {
    for (let k = -1; k <= 1; k++)
      f.box(atm + s * 0.345, 1.564 + k * 0.111, 0.967, 0.05, 0.046, 0.038, steel)
  }
  for (let row = 0; row < 3; row++)
    for (let column = 0; column < 4; column++)
      f.box(
        atm + (column - 1.5) * 0.061,
        1.18,
        0.968 + row * 0.057,
        0.052,
        0.017,
        0.045,
        column < 3 ? steel : '#ffa653',
      )
  f.box(atm, 1.128, 0.96, 0.94, 0.09, 0.34, deep)
  f.box(atm, 0.89, 0.9, 0.57, 0.095, 0.054, ink)
  f.box(atm, 2.21, 0.89, 1.35, 0.092, 0.53, steel)
  f.box(atm, 2.14, 1.01, 0.87, 0.028, 0.079, light)
  // East parcel windows, metal locker doors, brass pulls and individual labels.
  const rx = right * bay + right * bay * 0.5
  b.box(rx, 3.68, 0.29, right * bay, 1.05, 0.38, deep)
  b.panel(
    rx,
    3.68,
    0.492,
    right * bay - 0.12,
    1,
    sign('集 邮　·　函 件', jade, ivory, 7.6, '700', 'PHILATELY    /    LETTERS'),
  )
  const lockers = rx + 1.66
  b.box(lockers, 1.21, 0.188, 3.27, 2.18, 0.47, ink)
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 6; j++) {
      const u = lockers + (i - 2.5) * 0.532,
        y = 0.35 + 0.344 * j
      f.box(u, y, 0.439, 0.504, 0.319, 0.054, (i + j) % 5 ? '#36705e' : '#488171')
      f.box(u, y + 0.049, 0.476, 0.235, 0.035, 0.025, ink)
      f.box(u, y - 0.057, 0.477, 0.127, 0.05, 0.013, ivory)
      f.box(u + 0.168, y - 0.057, 0.488, 0.033, 0.033, 0.038, gold)
    }
  b.box(lockers, 2.425, 0.275, 3.4, 0.3, 0.71, jade)
  f.panel(lockers, 2.426, 0.638, 1.92, 0.276, sign('信 报 箱', jade, ivory, 6))
}
export function postBlade(b: Batch, panelWidth: number) {
  // Enamel lettering is separated from the glass by a shallow projecting frame.
  b.box(0, 12.17, 0.168, 1.76, 12.74, 0.38, deep)
  b.box(0, 12.17, 0.374, 1.61, 12.55, 0.082, jade)
  b.panel(0, 12.17, 0.422, 1.55, 10.84, lettering(Array.from('常山邮政'), jade, '#ffe5a0', 256, 1792))
  for (const s of [-1, 1]) {
    b.box(s * 0.836, 12.17, 0.403, 0.048, 12.62, 0.046, gold)
    for (let i = 0; i < 3; i++)
      b.box(s * 1.6, 17.91 - i * 0.22, 0.216, panelWidth * 0.236 - i * 0.19, 0.062, 0.057, gold)
    for (let i = 0; i < 2; i++)
      b.box(0, 12.17 + s * (5.67 + i * 0.23), 0.426, 1.21 - i * 0.32, 0.058, 0.032, gold)
  }
}
export function pillarBox(f: Batch, x: number, y: number, z: number) {
  // Cast metal body, stepped cap, raised hood, aperture and collection card.
  f.pole(x, y + 0.61, z, 0.505, 1.16, jade)
  for (const [h, width, tint, thick] of [
    [0.052, 0.61, deep, 0.104],
    [0.129, 0.56, jade, 0.07],
    [0.171, 0.54, gold, 0.02],
    [0.912, 0.536, deep, 0.038],
    [1.163, 0.545, gold, 0.024],
    [1.225, 0.62, deep, 0.092],
    [1.283, 0.573, jade, 0.055],
    [1.337, 0.446, jade, 0.062],
    [1.386, 0.25, deep, 0.044],
  ] as const)
    f.pole(x, y + h, z, width, thick, tint)
  f.sphere(x, y + 1.417, z, 0.093, 0.112, 0.093, gold)
  f.box(x, y + 1.046, z + 0.236, 0.38, 0.207, 0.083, deep)
  f.box(x, y + 1.04, z + 0.283, 0.32, 0.081, 0.015, '#131e1c')
  f.box(x, y + 1.16, z + 0.283, 0.426, 0.031, 0.173, jade, 0.25)
  f.panel(x, y + 0.794, z + 0.254, 0.325, 0.133, sign('邮 政', jade, '#ffdd83', 2.6))
  f.box(x, y + 0.549, z + 0.244, 0.266, 0.267, 0.034, deep)
  f.panel(x, y + 0.552, z + 0.265, 0.231, 0.228, sign('信 件', ivory, deep, 1, 'bold', '每日开箱'))
  f.box(x + 0.16, y + 0.426, z + 0.218, 0.028, 0.228, 0.044, gold)
}

// Original counter furnishings, visible through the glass at the landing.
// Dimensions are for this fictional lobby, not a survey of the postal branch.
export function sortingHall(f: Batch, width: number) {
  const wood = '#82674b',
    paper = '#ede3c9',
    random = rng(8843)
  const parcel = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    f.box(x, y + h / 2, z, w, h, d, random() > 0.4 ? '#b88f61' : '#cdad80')
    f.box(x - 0.08 * w, y + h / 2, z, w * 0.13, h + 0.003, d + 0.006, '#95714c')
    f.box(x + w * 0.22, y + 0.63 * h, z + d / 2 + 0.003, w * 0.28, h * 0.39, 0.005, paper)
  }
  f.box(0, 1.413, -4.882, width, 1.94, 0.2, '#695748')
  // Sorting cubbies, with the service gap opening onto larger parcels.
  for (let i = 0; i <= 10; i++) {
    const x = (i - 5) * 0.543
    f.box(x, 1.395, -4.573, 0.042, 1.889, 0.46, wood)
    if (i === 10) continue
    for (let j = 0; j < 5; j++) {
      if (random() < 0.21) continue
      const w = 0.2 + random() * 0.237
      parcel(x + 0.269, 0.51 + j * 0.37, -4.526, w, 0.1 + random() * 0.207, 0.39)
    }
  }
  for (let j = 0; j < 6; j++) f.box(0, 0.49 + j * 0.37, -4.57, 5.51, 0.039, 0.48, '#b59a72')
  f.box(0, 2.64, -4.77, 5.6, 0.498, 0.25, '#cebf9e')
  f.panel(0, 2.649, -4.62, 2.82, 0.444, sign('常 山  ·  邮 政', deep, ivory, 6.3))
  const label = sign('推', jade, ivory, 1)
  for (const s of [-1, 1]) {
    for (const x of [0.9, 2.29]) f.pole(x * s, 2.832, -2.62, 0.026, 0.36, steel)
    for (let j = 0; j < 12; j++) f.box(s * (0.727 + 0.182 * j), 0.912, -2.26, 0.056, 0.737, 0.034, jade)
    f.box(s * 1.72, 0.515, -2.26, 2.206, 0.118, 0.052, ink)
    f.box(s * 1.72, 1.24, -2.26, 2.206, 0.023, 0.044, gold)
    f.panel(s * 0.236, 1.683, 0.145, 0.121, 0.121, label)
    f.panel(
      s * 3.5,
      1.83,
      0.391,
      0.253,
      1.166,
      lettering(Array.from(s > 0 ? '邮政业务' : '集邮服务'), gold, ink, 128, 576),
    )
    for (const h of [1.31, 2.35]) f.pole(s * 3.5, h, 0.393, 0.024, 0.01, deep, Math.PI / 2)
    // Anti-collision decals remain clear of the door pulls.
    for (let i = 0; i < 6; i++) f.box(s * (0.35 + i * 0.435), 1.444, 0.189, 0.23, 0.017, 0.008, ivory)
  }
  parcel(1.177, 1.375, -2.5, 0.578, 0.274, 0.364)
  parcel(1.11, 1.651, -2.479, 0.379, 0.207, 0.286)
  f.box(-1.22, 1.47, -2.641, 0.574, 0.18, 0.166, wood)
  for (let j = 0; j < 4; j++)
    f.box(-1.42 + j * 0.132, 1.568, -2.637, 0.114, 0.187, 0.036, [jade, paper, '#bc6040', gold][j])
  // Anti-slip mat, inset at the original 45 cm door threshold.
  f.box(0, 0.457, 1.019, 2.013, 0.013, 1.412, '#66382d')
  for (let i = -14; i <= 14; i++) f.box(0, 0.467, 1.019 + i * 0.047, 1.965, 0.007, 0.03, '#994833')
  for (const side of [-1, 1]) f.box(side * 0.931, 0.472, 1.019, 0.015, 0.004, 1.34, '#c58658')
}
