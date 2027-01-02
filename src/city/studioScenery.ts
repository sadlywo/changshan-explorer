import * as T from 'three'
import { canvas, night, rng } from '../world/materials'

// The studio camera sees roughly 110 × 130 units out of this 512 × 256
// landscape. Keep the pagoda, sampan and sunset in the visible side margins.
export function studioScenery() {
  const map = canvas(2560, 1280, (g) => {
    const r = rng(51284)
    g.scale(5, 5)
    g.lineCap = 'round'
    g.lineJoin = 'round'
    function wash(y: number, end: number, ...tones: string[]) {
      const brush = g.createLinearGradient(0, y, 0, end)
      tones.forEach((tone, i) => brush.addColorStop(i / (tones.length - 1), tone))
      return brush
    }
    function ink(color: string, width: number, path: string) {
      g.lineWidth = width
      g.strokeStyle = color
      g.stroke(new Path2D(path))
    }
    function shape(color: string | CanvasGradient, path: string) {
      g.fillStyle = color
      g.fill(new Path2D(path))
    }
    function dab(x: number, y: number, w: number, h: number, color: string, angle = 0) {
      g.fillStyle = color
      g.beginPath()
      g.ellipse(x, y, w, h, angle, 0, 2 * Math.PI)
      g.fill()
    }
    g.fillStyle = wash(25, 151, '#8db1b0', '#f0d8b8', '#fff1cb')
    g.fillRect(0, 0, 512, 256)
    const halo = g.createRadialGradient(291, 110, 3, 291, 110, 28)
    halo.addColorStop(0, '#ffba7380')
    halo.addColorStop(1, '#ffbb7800')
    g.fillStyle = halo
    g.fillRect(261, 71, 60, 60)
    dab(291, 110, 3.69, 3.36, '#d87949')
    for (let k = 0; k < 90; k++) {
      const x = r() * 512,
        y = 52 + r() * 71
      for (let j = 0; j < 7; j++)
        dab(x + r() * 16, y + r() * 2.8, 4 + r() * 14, 0.16 + r() * 0.74, '#fff7e62c', -0.035)
    }
    const peak = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2))
    function trees(x: number, y: number, h: number, color: string, glaze: string) {
      ink(color, h * 0.054, 'M' + x + ' ' + y + 'l-.2 ' + -h * 0.9)
      for (let j = 0; j < 12; j++) {
        const v = r()
        const u = x + (r() - 0.5) * h * (0.32 + 0.55 * v)
        const t = y - h * (1 - 0.98 * v)
        dab(u, t, h * (0.056 + 0.14 * r()), h * (0.08 + r() * 0.13), color, -0.47)
        dab(u - 0.49, t - 0.47, h * 0.093, h * 0.074, glaze, -0.34)
      }
    }
    const layers = [
      ['#abb3a3', '#e9e1c5'],
      ['#819d99', '#d9d7bd'],
      ['#517f7c', '#d1d3b6'],
      ['#365f5d', '#92a98d'],
    ]
    for (let j = 0; j < 4; j++) {
      const contour = (x: number) =>
        120 +
        j * 10 +
        6 * Math.sin(x * 0.052 + 2 * j) +
        2.6 * Math.sin(x * 0.184 + j) +
        0.72 * Math.sin(0.616 * x) +
        0.42 * Math.cos(0.93 * x) -
        (j === 0
          ? 12 * peak(x, 267, 14)
          : j === 1
            ? 16 * peak(x, 275, 11)
            : j === 2
              ? 11 * peak(x, 304, 18)
              : 22 * peak(x, 351, 21))
      const [dark, pale] = layers[j]
      g.fillStyle = wash(98 + j * 10, 132 + j * 9, dark, pale)
      g.beginPath()
      g.moveTo(0, 169)
      for (let x = 0; x <= 512; x += 0.25) g.lineTo(x, contour(x) + r() * 0.69)
      g.lineTo(512, 169)
      g.fill()
      for (let k = 0; k < 465; k++) {
        const x = 512 * r(),
          y = contour(x)
        const h = 2 + r() * 6
        dab(x + 1.3, y + h * 0.48, 0.3 + r() * 0.9, h * 0.58, dark + '35', -0.32)
        if (j > 1 && k % 3 === 0) trees(x, y + 2.8, h * 0.64, dark, pale + '60')
      }
      for (let k = 0; k < 102; k++) {
        const x = r() * 512,
          y = contour(x) + 6 + r() * 6
        dab(x, y, 5 + r() * 18, 0.18 + r() * 0.53, pale + '53', -0.025)
      }
    }

    // Red timber and golden plaster on the sunlit west face. Draw the
    // overhanging eaves from the bottom up so each balcony catches a shadow.
    g.save()
    g.translate(352, 106)
    g.scale(0.804, 0.706)
    ink('#473c33', 0.38, 'M0 0V9')
    for (let i = 1; i <= 5; i++) dab(0, 0.7 + i * 0.63, 0.17 + i * 0.061, 0.23, '#674128')
    for (let j = 6; j >= 0; j--) {
      const y = 6 + 4.18 * j,
        w = 2.49 + 0.39 * j
      g.save()
      g.translate(0, y)
      g.fillStyle = '#9f5837'
      g.fillRect(-w, 0, w * 2, 5.2)
      g.fillStyle = '#e7b572'
      g.fillRect(-w, 0.32, w * 0.72, 4.45)
      g.fillStyle = '#643d31'
      g.fillRect(w * 0.39, 0.23, w * 0.61, 4.65)
      for (const s of [-1, 0, 1]) {
        const x = s * w * 0.68
        shape('#3d3530', 'M' + (x - 0.43) + ' 3.13v-1.24a.44 .55 0 0 1 .88 0v1.24Z')
        ink('#fae0a6', 0.17, 'M' + (x - w * 0.28) + ' 1v2.25')
      }
      g.fillStyle = '#54382b'
      g.fillRect(-w - 0.46, 3.28, w * 2 + 0.92, 0.54)
      ink('#ffdfa4', 0.22, 'M' + (-w - 0.5) + ' 3.35h' + (w * 2 + 1))
      const edge = w + 1.73
      shape(
        '#273f41',
        `M${-edge} -1.08 Q${-w} -.44 ${-w * 0.66} -1.03 L0 ${j === 0 ? -2.71 : -1.27} L${w * 0.66} -1.03 Q${w} -.44 ${edge} -1.08 Q${w} .68 0 .73 Q${-w} .68 ${-edge} -1.08`,
      )
      ink('#e3b56c', 0.17, `M${-edge} -1.13 Q0 .79 ${edge} -1.13`)
      g.restore()
    }
    g.restore()
    shape(
      wash(126, 162, '#4a6b54', '#214746'),
      'M299 160Q325 153 338 138Q351 121 373 134Q395 139 412 127L512 140V167H299Z',
    )
    for (let k = 0; k < 146; k++) {
      const x = 319 + r() * 100
      const y = 157 - 22 * peak(x, 352, 21) - 19 * peak(x, 407, 22) + r() * 8
      trees(x, y, 2 + r() * 6, '#345647', '#8b9a64a8')
    }
    const water = rng(9061)
    for (let k = 0; k < 68; k++) {
      const x = 337 + 55 * water()
      trees(x, 143 + 14 * water(), 1.3 + 2.5 * water(), '#214742', '#63875d93')
    }
    g.fillStyle = wash(157, 256, '#c4cab0', '#92b1a4', '#537e78')
    g.fillRect(0, 157, 512, 99)
    // Broken reflections leave thin strips of sky between brush strokes.
    for (let k = 0; k < 320; k++) {
      const d = water() ** 2
      const x = 332 + 83 * water()
      dab(
        x,
        157.23 + 27 * d,
        1.2 + 4.1 * water(),
        0.09 + 0.27 * water(),
        d < 0.28 ? '#2149445c' : '#426a6323',
      )
    }
    for (let k = 0; k < 1750; k++) {
      const x = r() * 512,
        y = 157 + r() * 100
      dab(x, y, 0.5 + r() * 7, 0.052 + r() * 0.14, k % 3 ? '#f9e9bb69' : '#44696352')
    }
    for (let k = 0; k < 67; k++)
      dab(291 + (r() - 0.5) * 16, 157 + 46 * r(), 0.4 + 3 * r(), 0.14, '#ffd79092')
    shape('#365854', 'M0 117Q118 101 204 131Q247 127 268 143Q276 155 306 159Q259 165 0 172Z')
    for (let k = 0; k < 205; k++) {
      const x = r() * 271
      trees(x, 139 + x / 13 + r() * 3, 5 + r() * 12, '#264d48', '#87935f9d')
    }
    for (let k = 0; k < 8; k++) {
      const x = 253 + k * 4.4,
        y = 156 + k * 0.34
      g.fillStyle = '#efe2bb'
      g.fillRect(x, y - 4, 4.4, 4)
      g.fillStyle = '#534635'
      g.fillRect(x + 1, y - 2, 1, 2)
      g.fillStyle = '#bda378'
      g.fillRect(x + 3.54, y - 4, 0.86, 4)
      g.fillStyle = '#52392d'
      g.fillRect(x + 2.52, y - 2.86, 0.83, 1)
      shape('#2f4545', `M${x - 1} ${y - 4}l2.2 -1.8h3l1.2 1.8Z`)
    }
    g.save()
    g.translate(279, 164.5)
    g.scale(0.575, 0.568)
    shape('#3a3931', 'M-7 -1.8Q-3 -.65 7 -1.4L5 .1H-4Z')
    shape('#835333', 'M-3 -1.1Q-3 -4 -1 -4H1Q3 -4 3 -1.1Z')
    ink('#edc27d', 0.39, 'M-1.3 -4Q.4 -3.8 .4 -1.3')
    ink('#42362f', 0.31, 'M3.8 -1.2l.4 -3.2M3 -4l5 5.4')
    dab(4.24, -4.63, 0.54, 0.67, '#272f29')
    dab(0.84, 0.86, 5.95, 0.24, '#375854a7')
    g.restore()
    for (let j = 0; j < 6; j++) {
      g.save()
      g.translate(302 + j * 2.76 + 0.4 * Math.sin(j), 110 - j * 0.91 + 2 * r())
      const size = 0.91 + 0.17 * Math.sin(3.52 * j)
      g.scale(size, size)
      g.rotate(0.11 * Math.cos(4.21 * j))
      ink('#455756', 0.24, 'M-1 -.31Q-.44 -.52 0 .32Q.52 -.61 1.19 -.62')
      g.restore()
    }
    for (let k = 0; k < 378; k++) {
      const x = 512 * r()
      trees(
        x,
        239 + 15 * r() - 59 * peak(x, 406, 47) - 39 * peak(x, 238, 38),
        5 + r() * 17,
        '#193d3a',
        '#73905980',
      )
    }
    // Fine warp threads and softly modelled folds retain the fabric surface.
    for (let x = 0; x < 512; x += 0.6) {
      g.fillStyle = r() > 0.5 ? '#60422d0c' : '#fcf5db13'
      g.fillRect(x, 0, 0.09, 256)
    }
    for (let i = 0; i < 27; i++) {
      const x = i * 20 + r() * 8
      const fold = g.createLinearGradient(x, 0, x + 12, 0)
      fold.addColorStop(0, '#49342100')
      fold.addColorStop(0.34, '#49342111')
      fold.addColorStop(0.68, '#fffbdc0c')
      fold.addColorStop(1, '#fffbdc00')
      g.fillStyle = fold
      g.fillRect(x, 0, 12, 256)
    }
  })
  const cloth = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: '#ffd6ad',
    emissiveIntensity: 0.15,
    roughness: 0.98,
  })
  cloth.name = '天马照相馆 · 江上归帆'
  night.push(cloth)
  return cloth
}
