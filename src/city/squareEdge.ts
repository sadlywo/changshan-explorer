import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, light, night, rng } from '../world/materials'
import { panel, plaster, runoff } from './facadeAtlas'

// P03, viewed across the plaza. Only the silhouettes, large colour fields and
// spacing of the bays are visible. All lettering and advertising is invented.
const cream = '#f1eadc',
  stone = '#cbb499',
  iron = '#494b4b'
let posters: T.MeshStandardMaterial | undefined
// Unit gable, centred on its base. Close both ends of the roof even when
// approaching from the side streets instead of looking across the square.
const gable = new T.CircleGeometry(1, 3, Math.PI / 2)
  .scale(1 / Math.sqrt(3), 2 / 3, 1)
  .translate(0, 1 / 3, 0)

// One strip behind four masonry piers. No external images or font requests.
function posterStrip() {
  if (posters) return posters
  const r = rng(42913)
  const map = canvas(1536, 272, (g) => {
    function rect(x: number, y: number, w: number, h: number, c: string) {
      g.fillStyle = c
      g.fillRect(x, y, w, h)
    }
    function oval(x: number, y: number, a: number, b: number, c: string, angle = 0) {
      g.beginPath()
      g.ellipse(x, y, a, b, angle, 0, 2 * Math.PI)
      g.fillStyle = c
      g.fill()
    }
    function label(txt: string, x: number, y: number, size: number, c: string, width = 306) {
      g.fillStyle = c
      g.font = 'bold ' + size + 'px "KaiTi","STKaiti","Microsoft YaHei",serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(txt, x, y, width)
    }
    // A sliced local pomelo on orange block print with two sprigs.
    rect(0, 0, 384, 272, '#de6238')
    oval(251, 157, 120, 105, '#af442b')
    for (const [x, y, a] of [
      [178, 82, 0.6],
      [288, 55, -0.5],
      [116, 218, -0.6],
      [296, 207, 0.64],
    ]) {
      oval(x, y, 75, 22, '#305449', a)
      oval(x, y, 64, 2, '#a8ac64', a)
    }
    oval(195, 149, 82, 76, '#f2a324')
    oval(245, 161, 89, 86, '#f5bf54')
    oval(245, 161, 83, 81, '#fff2bf')
    for (let k = 0; k < 11; k++) {
      const a = (2 * Math.PI * k) / 11
      g.beginPath()
      g.moveTo(245 + 10 * Math.cos(a), 161 + 10 * Math.sin(a))
      g.arc(245, 161, 68, a - 0.255, a + 0.255)
      g.fillStyle = k % 3 === 0 ? '#ef8444' : '#f59f46'
      g.fill()
      for (let j = 0; j < 35; j++) {
        const d = 16 + r() * 47,
          t = a + (r() - 0.5) * 0.39
        oval(245 + d * Math.cos(t), 161 + d * Math.sin(t), 4, 1, '#fff5c177', t)
      }
    }
    label('常山', 89, 64, 49, '#ffebaa', 94)
    label('胡', 79, 130, 80, '#ffeeaf')
    label('柚', 79, 212, 80, '#ffeeaf')
    g.translate(384, 0)
    rect(0, 0, 384, 272, '#f6cd6d')
    for (const y of [21, 247]) rect(35, y, 314, 4, '#ab4d29')
    label('二 楼', 192, 64, 33, '#3e654e')
    label('钟表专柜', 192, 135, 75, '#aa3429')
    label('选 购    ·    维 修', 192, 208, 27, '#703326')
    g.translate(384, 0)
    rect(0, 0, 384, 272, '#f4c763')
    g.save()
    g.translate(145, 137)
    g.rotate(0.37)
    rect(-45, -180, 90, 360, '#7b4131')
    for (const s of [-1, 1]) {
      rect(s * 37 - 1, -160, 2, 320, '#c07e52')
      rect(-54, s * 95 - 9, 108, 18, '#c9873b')
    }
    for (const [radius, c] of [
      [103, '#853c22'],
      [99, '#fff4ba'],
      [95, '#d07b36'],
      [88, '#153d45'],
    ] as const)
      oval(0, 0, radius, radius, c)
    for (let j = 0; j < 60; j++) {
      rect(-1.5, -81, 3, j % 5 === 0 ? 12 : 4, '#f2dfa0')
      g.rotate(Math.PI / 30)
    }
    g.rotate(-1.02)
    rect(-4, -51, 8, 55, '#fff3d6')
    g.rotate(2.1)
    rect(-3, -65, 6, 67, '#fff3d6')
    oval(0, 0, 7, 7, '#d89535')
    g.restore()
    ;[...'分秒相伴'].forEach((char, j) => label(char, 304, 48 + 57 * j, 49, '#a43822'))
    g.translate(384, 0)
    rect(0, 0, 384, 272, '#f9d484')
    oval(286, 83, 41, 41, '#dc6442')
    for (let i = 0; i < 3; i++) {
      const c = ['#939759', '#577661', '#315548'][i]
      for (let x = 0; x < 384; x++) {
        const y =
          159 + 36 * i + Math.sin(0.024 * x + i * 2) * 27 + Math.sin(0.04 * x + 1) * 10 + r() * 6
        rect(x, y, 1, 272 - y, c)
      }
    }
    label('春茶上市', 130, 67, 52, '#753925', 203)
    label('高 山 云 雾', 128, 111, 24, '#534526')
    for (let j = 0; j < 9800; j++)
      rect(r() * 1536 - 1152, r() * 272, 1 + r() * 4, r() * 3, r() > 0.5 ? '#542b1321' : '#ffefba30')
  })
  posters = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#d99c64',
    emissiveIntensity: 0.049,
    roughness: 0.75,
  })
  posters.name = '文峰广场 · 手绘商场招贴'
  night.push(posters)
  return posters
}

function shops(b: Batch, w: number, d: number, h: number) {
  const z = d / 2,
    bay = (w - 0.74) / 4
  // Recess the entire ground floor to give the glazed vestibule depth.
  b.box(0, 2, -0.59, w, 4, d - 1.18, iron)
  b.box(0, (h + 4) / 2, 0, w, h - 4, d, plaster(), 0, 0, 0, '#d1b293')
  b.box(0, h - 0.12, 0, w + 0.39, 0.24, d + 0.41, cream)
  b.box(0, h - 0.4, z, w, 0.25, 0.39, '#ab8463')
  b.panel(0, h - 4.25, z + 0.044, bay * 4, 5.38, posterStrip())
  for (const y of [h - 7.05, h - 1.45, 4.05, 9.43]) {
    b.box(0, y, z + 0.09, w, 0.17, 0.42, '#ead7b8')
    runoff(b, 0, y - 0.1, z + 0.072, w, 0.54)
  }
  for (let j = 0; j <= 4; j++) {
    const x = (j - 2) * bay
    b.box(x, h / 2, z - 0.28, 0.8, h + 0.2, 1.78, plaster(), 0, 0, 0, '#e0c9a8')
    b.box(x, 0.58, z - 0.25, 0.96, 1.16, 1.9, '#95745a')
    b.box(x, h + 0.12, z + 0.09, 0.96, 0.17, 1.27, cream)
    b.box(x, h * 0.61, z + 0.63, 0.45, h * 0.74, 0.065, '#ecd5b7')
    if (j === 4) continue
    const cx = x + bay / 2
    panel(b, 44 + (j % 2), cx, 6.85, z + 0.052, bay - 0.89, 3.41, 0, 0, 4)
    b.box(cx, 5.04, z + 0.106, bay - 0.79, 0.12, 0.35, stone)
    // Corner bays have merchandise behind a pair of bronze display frames.
    const display = j === 0 || j === 3
    panel(b, display ? 61 + (j % 2) : 45, cx, 1.93, z - 1.137, bay - 0.76, 3.36, 0, 0, display ? 2 : 4)
    b.box(cx, 3.55, z - 0.58, bay - 0.77, 0.09, 0.19, light)
    for (const k of [-1, 0, 1]) {
      const pos = cx + (k * (bay - 0.8)) / 4
      b.box(pos, 1.94, z - (display ? 0.54 : 1.037), 0.078, 3.44, 0.15, '#8a7153')
      if (!display && !k)
        for (const s of [-1, 1]) b.box(pos + s * 0.139, 1.45, z - 0.907, 0.041, 0.92, 0.09, '#f2ca74')
    }
    b.box(cx, 0.18, z - 0.31, bay - 0.74, 0.36, 1.87, display ? '#796450' : '#bba68f')
    b.box(cx, 2.99, z - (display ? 0.54 : 1.03), bay - 0.78, 0.102, 0.17, '#9a856b')
  }
  const span = 2 * bay + 0.86
  b.box(0, 3.99, z + 0.92, span, 0.26, 2.34, '#7d8b84')
  b.box(0, 3.94, z + 2.09, span, 0.27, 0.12, '#ad6035')
  b.box(0, 3.84, z + 1.85, span - 0.25, 0.054, 0.154, light)
  for (let j = -4; j <= 4; j++) b.box((j * bay) / 4, 4.14, z + 1.23, 0.08, 0.09, 1.82, '#adb6aa')
  b.box(0, 0.078, z + 0.817, span, 0.156, 1.04, '#938574')
  for (const s of [-1, 1]) {
    for (const y of [6.85, h - 4.25])
      panel(b, 44, s * (w / 2 + 0.036), y, 0, d * 0.72, 3.23, (s * Math.PI) / 2, 0, 5)
    b.box(s * (w / 2 - 0.24), 2, z - 0.52, 0.47, 4, 1.55, stone)
  }
  panel(b, 46, 0, 6.85, -z - 0.04, w - 2, 3.25, Math.PI, 0, 14)
  panel(b, 44, 0, h - 4.25, -z - 0.04, w - 2, 3.25, Math.PI, 0, 14)
  for (const s of [-1, 1]) b.box(s * w * 0.31, h + 0.69, -1, 4.6, 1.38, 3.5, stone)
}

function apartments(b: Batch, w: number, d: number, h: number) {
  const z = d / 2,
    bay = w / 12,
    eave = h - 2.12,
    rise = (eave - 4) / 5
  const r = rng(201511)
  b.box(0, eave / 2, 0, w, eave, d, plaster(), 0, 0, 0, '#ece5d8')
  // Four-storey aprons of salmon brick alternate with recessed loggias.
  for (let j = 0; j < 12; j++) {
    const x = (j - 5.5) * bay
    const loggia = j % 4 === 1 || j % 4 === 2
    if (!loggia)
      b.box(x, 4 + 2 * rise, z + 0.134, bay - 0.012, 4 * rise, 0.35, plaster(), 0, 0, 0, '#ce8268')
    for (let k = 0; k < 5; k++) {
      const y = 4 + (k + 0.53) * rise
      const front = z + (k === 4 || loggia ? 0 : 0.31)
      const width = bay * (loggia ? 0.908 : 0.607)
      const kind = loggia ? 44 + ((j + 3 * k) % 4) : 32 + ((j + k * 7) % 12)
      panel(b, kind, x, y, front + 0.038, width, loggia ? 1.93 : 1.62, 0, 0, loggia ? 2 : 1)
      b.box(x, y - 0.88, front + 0.113, width + 0.18, 0.126, 0.335, cream)
      if (loggia && k < 4) {
        b.box(x, y - 1.197, z + 0.24, bay - 0.036, 0.544, 0.54, k === 2 ? '#e8decc' : '#c58870')
        b.box(x, y - 0.913, z + 0.37, bay, 0.076, 0.35, cream)
        if (r() > 0.6) b.box(x, y + 0.984, z + 0.239, bay - 0.084, 0.077, 0.783, '#488878', 0.21)
      } else if (r() > 0.56) {
        b.box(x + 0.56, y - 1.218, front + 0.2, 0.758, 0.46, 0.46, '#b2b1a7')
        panel(b, 51, x + 0.56, y - 1.218, front + 0.45, 0.748, 0.459)
      }
    }
    if (j % 4 === 0) b.pole(x - bay * 0.421, 4 + rise * 2, z + 0.394, 0.091, rise * 4.05, '#d8c8b2')
    if (j % 2 === 0) {
      const cx = x + bay / 2
      const sign = [11, 21, 14, 20, 16, 19][j / 2]
      panel(b, sign, cx, 3.27, z + 0.36, 2 * bay - 0.12, 1.08)
      b.box(cx, 3.27, z + 0.14, 2 * bay - 0.063, 1.161, 0.37, iron)
      panel(b, 45, cx - 0.95, 1.442, z + 0.061, 3.31, 2.41, 0, 0, 2)
      panel(b, j === 4 || j === 6 ? 62 : 44, cx + 1.674, 1.442, z + 0.068, 1.795, 2.41)
      b.box(cx, 0.14, z + 0.21, 2 * bay, 0.28, 0.75, '#9b9388')
      b.box(cx - bay + 0.084, 1.46, z + 0.122, 0.32, 2.92, 0.36, stone)
      b.box(cx, 2.693, z + 0.352, 2 * bay - 0.2, 0.122, 0.92, j % 4 ? '#763930' : '#425951', 0.21)
    }
  }
  for (const y of [4, eave - rise, eave]) b.box(0, y, z + 0.186, w + 0.16, 0.16, 0.85, cream)
  runoff(b, 0, eave - 0.08, z + 0.061, w, 0.53)
  for (let k = 0; k < 5; k++) {
    const y = 4 + (k + 0.51) * rise
    panel(b, 33 + (k % 4), 0, y, -z - 0.045, w - 1, 1.69, Math.PI, 0, 14)
    for (const s of [-1, 1])
      for (const a of [-1, 1])
        panel(b, 35 + (k % 3), s * (w / 2 + 0.035), y, a * 2.4, 1.72, 1.69, (s * Math.PI) / 2)
  }
  const pitch = Math.atan((h - eave) / z)
  for (const s of [-1, 1]) {
    b.box(
      0,
      (h + eave) / 2,
      (s * z) / 2,
      w + 0.4,
      0.177,
      z / Math.cos(pitch) + 0.42,
      '#4b4c50',
      pitch * s,
    )
    b.add(gable, s * w * 0.5, eave, 0, d, h - eave, 1, cream, 0, (s * Math.PI) / 2)
  }
  b.box(0, h, 0, w + 0.525, 0.225, 0.251, '#616265')
  for (let j = 0; j < 6; j++) {
    const x = (j - 2.5) * bay * 2
    b.box(x, eave + 0.654, z - 1.97, 3.66, 1.41, 3.54, cream)
    panel(b, 44, x, eave + 0.713, z - 0.177, 3.411, 1.001, 0, 0, 3)
    b.box(x, eave + 1.373, z - 1.97, 3.99, 0.117, 4.12, '#5f6468')
    b.box(x - 1.21, h - 0.14, -1.43, 0.82, 1.15, 0.93, '#b5ab9b')
    b.box(x - 1.21, h + 0.45, -1.43, 0.97, 0.11, 1.094, cream)
  }
}

export function squareEdge(b: Batch, w: number, d: number, h: number, residential: boolean) {
  if (residential) apartments(b, w, d, h)
  else shops(b, w, d, h)
}
