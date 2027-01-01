import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, rng, sign, tile } from '../world/materials'
import { rail, surface, type Landmark, type P } from './landmarkShapes'

// A comparative reconstruction. No names, dates or imperial edicts are inferred.
function weathered(inscribed = false) {
  const r = rng(48102)
  const map = canvas(768, 384, (g) => {
    g.fillStyle = '#bfb7a5'
    g.fillRect(0, 0, 768, 384)
    for (let i = 0; i < 5430; i++) {
      g.fillStyle = r() < 0.55 ? '#1e241918' : '#fffcec21'
      g.fillRect(r() * 768, r() * 384, 3 + r() * 25, r() * 16)
    }
    const stain = g.createLinearGradient(0, 0, 0, 384)
    stain.addColorStop(0, '#55453360')
    stain.addColorStop(0.28, '#55473800')
    stain.addColorStop(0.82, '#35352409')
    stain.addColorStop(1, '#37362564')
    g.fillStyle = stain
    g.fillRect(0, 0, 768, 384)
    for (let i = 0; i < 314; i++) {
      const x = r() * 768,
        y = r() ** 2 * 384
      g.fillStyle = r() < 0.43 ? '#47512626' : '#33322719'
      g.fillRect(x, y, r() * 4, r() * 89)
    }
    if (inscribed) {
      g.strokeStyle = '#625746'
      g.lineWidth = 5
      for (const k of [10, 25]) g.strokeRect(k, k, 768 - 2 * k, 384 - 2 * k)
      g.font = 'bold 232px "KaiTi","STKaiti",serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      Array.from('節孝坊').forEach((v, i) => {
        g.fillStyle = '#e6d2b2'
        g.fillText(v, 158 + i * 230, 216)
        g.fillStyle = '#513f36'
        g.fillText(v, 154 + i * 230, 210)
      })
    }
    const data = g.getImageData(0, 0, 768, 384)
    for (let i = 0; i < data.data.length; i += 4) {
      const n = (r() + r() - 1) * 65
      for (let j = 0; j < 3; j++) data.data[i + j] += n
    }
    g.putImageData(data, 0, 0)
  })
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.058,
    roughness: 0.96,
    side: T.DoubleSide,
  })
}
const rock = weathered(),
  tablet = weathered(true)
const dark = '#686359',
  ridge = '#766e63',
  trim = '#a19687'
const torus = new T.TorusGeometry(0.186, 0.022, 6, 22)
const bud = new T.LatheGeometry(
  [
    [0, 0],
    [0.177, 0.019],
    [0.143, 0.075],
    [0.1, 0.112],
    [0.15, 0.195],
    [0.123, 0.289],
    [0.047, 0.34],
    [0.032, 0.431],
    [0, 0.47],
  ].map(([x, y]) => new T.Vector2(x, y)),
  12,
)
function stone(
  b: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c = '#d2c9bf',
) {
  b.box(x, y, z, w, h, d, rock, 0, 0, 0, c)
}
function medallion(b: Batch, x: number, y: number, s: number, z = 0.288) {
  b.pole(x, y, s * z, 0.426, 0.092, dark, Math.PI / 2)
  b.add(torus, x, y, s * (z + 0.054), 1, 1, 1, trim)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    b.sphere(
      x + Math.cos(a) * 0.097,
      y + Math.sin(a) * 0.097,
      s * (z + 0.055),
      0.112,
      0.096,
      0.079,
      trim,
    )
  }
  b.sphere(x, y, s * (z + 0.071), 0.134, 0.134, 0.092, ridge)
}
function foot(b: Batch, x: number, h: number) {
  stone(b, x, 0.245, 0, 1.039, 0.239, 2.454, '#aaa795')
  stone(b, x, 0.44, 0, 0.91, 0.172, 2.204, '#c5beaf')
  stone(b, x, 0.652, 0, 0.764, 0.287, 1.713)
  stone(b, x, 0.836, 0, 0.828, 0.117, 1.801)
  stone(b, x, (h + 0.82) / 2, 0, 0.534, h - 0.82, 0.527)
  for (const s of [-1, 1]) {
    b.box(x, h * 0.48 + 0.48, s * 0.271, 0.397, h * 0.79 - 0.55, 0.024, dark)
    stone(b, x, h * 0.48 + 0.48, s * 0.287, 0.347, h * 0.79 - 0.63, 0.035, '#dfd8c9')
    // Carved scroll feet in front and behind each post.
    stone(b, x, 1.059, s * 0.616, 0.405, 0.385, 0.731)
    b.pole(x, 1.257, s * 0.702, 0.565, 0.434, rock, 0, Math.PI / 2)
    b.box(x, 1.436, s * 0.435, 0.381, 0.328, 0.811, rock, s * 0.826)
    for (const u of [-1, 1]) {
      b.pole(x + 0.228 * u, 1.257, s * 0.702, 0.425, 0.047, dark, 0, Math.PI / 2)
      b.add(torus, x + 0.258 * u, 1.257, s * 0.702, 1, 1, 1, trim, 0, Math.PI / 2)
      b.sphere(x + 0.249 * u, 1.257, s * 0.702, 0.105, 0.196, 0.196, trim)
    }
    b.box(x, 1.867, s * 0.31, 0.391, 0.091, 0.303, dark)
  }
  for (const k of [0, 0.262]) stone(b, x, h - k, 0, 0.68, 0.135, 0.64)
}

function lintel(b: Batch, x: number, y: number, w: number) {
  stone(b, x, y, 0, w, 0.467, 0.478, '#c3bcae')
  for (const j of [-1, 1]) {
    stone(b, x, y + 0.234 * j, 0, w + 0.167, 0.082, 0.581)
    const side = x + j * (w / 2 - 0.496)
    for (let i = 0; i < 3; i++)
      stone(b, side - j * (0.27 - i * 0.065), y - 0.322 - i * 0.135, 0, 0.777 - 0.181 * i, 0.146, 0.398)
    b.pole(side - 0.451 * j, y - 0.409, 0, 0.324, 0.441, rock, Math.PI / 2)
  }
  const n = Math.floor(w / 0.582)
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1]) {
      const u = x + ((i - (n - 1) / 2) * (w - 0.343)) / n
      if (i % 2 === 0) medallion(b, u, y, s, 0.236)
      else
        for (const k of [-1, 1])
          for (const t of [-1, 1])
            b.box(
              u + 0.071 * k,
              y + 0.071 * t,
              s * 0.265,
              0.214,
              0.04,
              0.067,
              trim,
              0,
              0,
              (-k * t * Math.PI) / 4,
            )
    }
}
function eaves(b: Batch, x: number, y: number, w: number, d: number) {
  const profile = (u: number, v: number): P => {
    const h = u * 2 - 1
    return [h * (w / 2 - v * 0.36), 0.504 * v + 0.213 * h ** 6 * (1 - v), d * (1 - v)]
  }
  const cover = surface('wugu' + w, 24, 5, profile)
  for (const s of [-1, 1]) {
    b.add(cover, x, y, 0, 1, 1, 1, rock, 0, s < 0 ? Math.PI : 0, 0, new T.Color('#888779'))
    const n = Math.round(w / 0.135)
    for (let i = 0; i < n; i++) {
      const a = profile(i / n, 0),
        c = profile((i + 1) / n, 0),
        v = profile((i + 0.5) / n, 1)
      const end: P = [x + (a[0] + c[0]) * 0.5, y + (a[1] + c[1]) * 0.5, s * d]
      rail(
        b,
        [x + a[0], y + a[1] - 0.051, s * d],
        [x + c[0], y + c[1] - 0.051, s * d],
        0.137,
        ridge,
        0.136,
      )
      rail(b, end, [x + v[0], y + v[1], 0], 0.068, dark, 0.057)
      b.pole(end[0], end[1] - 0.019, end[2], 0.101, 0.133, trim, Math.PI / 2)
    }
    b.add(bud, x + s * (w / 2 - 0.394), y + 0.552, 0, 0.779, 0.819, 0.779, rock)
    for (let i = -2; i <= 2; i++) {
      const u = x + (i * (w - 0.945)) / 5
      stone(b, u, y - 0.393, s * 0.136, 0.201, 0.263, 0.43)
      stone(b, u, y - 0.213, s * 0.231, 0.413, 0.116, 0.516)
      stone(b, u, y - 0.094, s * 0.293, 0.274, 0.116, 0.464)
    }
  }
  stone(b, x, y + 0.552, 0, w - 0.519, 0.172, 0.197)
  stone(b, x, y - 0.091, 0, w - 0.496, 0.136, d * 1.827, '#aea497')
}
export const wugu: Landmark = {
  w: 11,
  d: 5,
  h: 8.38,
  boxes: [-4, -1.85, 1.85, 4].map((x) => [x, 0, 1.044, 2.457, 6.56]),
  build(b) {
    b.ground(0, 0.132, 0, 10.76, 4.98, tile, 3)
    for (const s of [-1, 1]) {
      foot(b, s * 1.85, 6.022)
      foot(b, s * 4, 4.842)
      lintel(b, s * 2.925, 3.227, 2.361)
      lintel(b, s * 2.925, 4.157, 2.451)
      for (const face of [-1, 1]) medallion(b, s * 2.925, 3.692, face, 0.147)
      stone(b, s * 2.925, 3.69, 0, 1.643, 0.461, 0.269)
      eaves(b, s * 3.201, 4.894, 3.202, 0.733)
      for (const j of [-1, 1]) {
        stone(b, s * 1.723, 5.314, j * 0.159, 0.589, 0.839, 0.241)
        medallion(b, s * 1.723, 5.291, j)
      }
    }
    lintel(b, 0, 4.086, 4.473)
    stone(b, 0, 5.149, 0, 3.498, 1.435, 0.452, '#b5a999')
    lintel(b, 0, 6.194, 4.507)
    for (const s of [-1, 1]) {
      stone(b, 0, 5.147, s * 0.263, 2.889, 1.222, 0.121)
      b.panel(0, 5.147, s * 0.329, 2.79, 1.152, tablet, s > 0 ? 0 : Math.PI)
      for (const j of [-1, 1]) {
        stone(b, 1.506 * j, 6.788, s * 0.116, 0.288, 0.709, 0.207)
        medallion(b, 1.041 * j, 6.806, s, 0.203)
      }
    }
    stone(b, 0, 6.817, 0, 2.918, 0.792, 0.357)
    eaves(b, 0, 7.271, 5.339, 0.989)
    b.add(bud, 0, 7.913, 0, 1.131, 1, 1.131, rock)
    stone(b, 3.998, 0.733, 1.146, 0.992, 0.737, 0.158)
    b.panel(
      3.998,
      0.731,
      1.23,
      0.939,
      0.652,
      sign('五谷殿节孝坊', '#716755', '#f4ebd8', 1.44, '600', '形制示意'),
    )
  },
}
