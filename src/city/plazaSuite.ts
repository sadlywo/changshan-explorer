import * as T from 'three'
import type { Batch } from '../world/batch'
import { light, sign, canvas } from '../world/materials'
import { surface } from './landmarkShapes'
import { finish } from './plazaSurfaces'
import { suiteY } from './plazaFloor'
const white = '#f8f6ed',
  oak = '#bd936d',
  black = '#302929',
  brass = '#c9a36d',
  half = Math.PI / 2
function dressing(b: Batch) {
  const marble = finish('marble')
  b.ground(11, 0.023, 3.12, 3.07, 3.05, marble, 1.67)
  b.box(10.971, 1.18, 1.6, 3.25, 2.34, 0.121, finish('ivory'))
  b.box(12.51, 1.18, 1.821, 0.14, 2.36, 0.613, oak)
  b.box(12.51, 1.18, 4.102, 0.15, 2.36, 1.369, finish('linen'))
  b.box(12.53, 2.215, 2.782, 0.182, 0.179, 1.41, oak)
  b.box(9.946, 0.625, 3.167, 0.677, 0.519, 2.492, oak)
  b.box(9.959, 0.895, 3.167, 0.694, 0.084, 2.497, marble)
  b.box(9.618, 1.566, 3.156, 0.149, 1.15, 2.464, '#827c70')
  b.box(9.704, 1.566, 3.156, 0.047, 1.12, 2.397, '#98a6a1')
  for (const z of [2.138, 4.174]) b.box(9.735, 1.56, z, 0.031, 1.033, 0.047, light)
  b.sphere(10.041, 0.931, 3.13, 0.412, 0.057, 0.759, '#bba993')
  b.box(9.846, 1.034, 3.13, 0.058, 0.21, 0.065, brass)
  b.box(9.935, 1.127, 3.13, 0.178, 0.047, 0.051, brass)
  for (let j = 0; j < 4; j++)
    b.pole(10.065, 1.009, 3.68 + j * 0.132, 0.096, 0.155, j % 2 ? white : black)
  b.box(11.841, 0.282, 4.381, 0.444, 0.472, 0.476, white)
  b.sphere(11.841, 0.472, 4.255, 0.471, 0.098, 0.693, white)
  b.box(11.3, 1.541, 1.717, 0.64, 0.043, 0.069, brass)
  b.box(11.29, 1.265, 1.756, 0.413, 0.56, 0.051, white)
}
// Rounded seams keep the corners square while the ticking swells between stitches.
const fabric = new T.MeshStandardMaterial({ roughness: 0.91, side: T.DoubleSide })
function cushion(
  b: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  tilt = 0,
  angle = 0,
  twist = 0,
  firm = false,
) {
  const p = firm ? 0.29 : 0.56
  const pow = (v: number) => Math.sign(v) * Math.pow(Math.abs(v), p)
  const mesh = surface('suite-quilt-' + p, 40, 22, (u, v) => {
    const a = u * Math.PI * 2,
      t = (v - 0.5) * Math.PI
    const span = pow(Math.cos(t)),
      l = pow(Math.cos(a)) * span,
      f = pow(Math.sin(a)) * span
    const curl = 0.052 * Math.sin(4 * a + 0.35) * Math.pow(span, 4)
    const crease = Math.cos(a * 18 + v * 3.75) * Math.exp(-4 * Math.abs(t))
    return [
      0.5 * l * (1 + 0.014 * crease),
      0.5 * pow(Math.sin(t)) + curl + 0.026 * crease,
      0.5 * f * (1 + 0.023 * crease),
    ]
  })
  b.add(mesh, x, y, z, w, h, d, fabric, tilt, angle, twist, new T.Color(color))
}
function linen(b: Batch, x: number) {
  const shape = (u: number, t: number) => {
    const edge = (u - 0.5) * 2
    const ox = 1.024 * Math.sin(edge * Math.PI * 0.5)
    const fold = 0.008 * Math.sin(t * 26 + u * 18) + 0.004 * Math.sin(t * 71 - u * 43)
    const top = 0.704 + fold + 0.015 * Math.sin(u * 6.4 + t * 2.3)
    const sag = Math.pow(edge, 12) * 0.285
    return [ox, top - sag, 1.59 * t - 0.795] as [number, number, number]
  }
  const cover = surface('suite-duvet', 64, 32, shape)
  b.add(cover, x, 0.0, 3.125, 1.043, 1, 1, fabric, 0, 0, 0, new T.Color('#fdfbf8'))
  for (const d of [-1, 1]) {
    const end = surface('suite-turn-' + d, 64, 6, (u, v) => {
      const [a, h, z] = shape(u, d === 1 ? 1 : 0)
      return [a * (1 - 0.018 * v), h - (h - 0.441) * v, z + d * 0.021 * Math.sin(v * Math.PI)]
    })
    b.add(end, x, 0, 3.125, 1.043, 1, 1, fabric, 0, 0, 0, new T.Color(white))
  }
  const stripe = surface('suite-copper', 64, 24, (u, t) => {
    const [a, h, z] = shape(u, 0.142 + t * 0.403)
    return [a * 1.009, h + 0.015 - 0.081 * Math.pow(2 * u - 1, 16), z]
  })
  b.add(stripe, x, 0, 3.125, 1.043, 1, 1, fabric, 0, 0, 0, new T.Color('#eb9860'))
  for (const d of [-1, 1]) {
    cushion(b, x + d * 0.492, 0.805, 4.101, 0.963, 0.31, 0.623, '#fdfcf6', -0.3, 0, d * 0.025)
    cushion(b, x + d * 0.479, 0.845, 3.834, 0.769, 0.257, 0.463, '#fbf6f2', -0.23, 0, 0.035 * d)
    cushion(
      b,
      x + d * 0.491,
      0.947,
      3.644,
      0.503,
      0.221,
      0.485,
      '#e7935c',
      -1.143,
      0.053 * d,
      0.041 * d,
    )
  }
}
function bed(b: Batch) {
  const x = 16.27
  b.panel(x, 1.752, 4.633, 5.566, 1.259, finish('mist'), Math.PI)
  b.box(x, 0.812, 4.562, 5.58, 0.934, 0.108, '#ac8670')
  b.box(x, 1.248, 4.49, 5.584, 0.031, 0.063, light)
  b.ao(x, 3.287, 3.301, 3.74, 0.019)
  b.box(x, 0.19, 3.481, 1.94, 0.317, 2.118, black)
  b.box(x, 0.431, 3.457, 2.046, 0.283, 2.159, white)
  linen(b, x)
  for (const d of [-1, 1]) {
    b.box(x + d * 1.458, 0.346, 4.157, 0.681, 0.596, 0.588, '#645042')
    b.box(x + d * 1.458, 0.641, 4.157, 0.675, 0.041, 0.591, finish('marble'))
    b.box(x + d * 1.458, 0.405, 3.848, 0.61, 0.249, 0.025, oak)
    b.box(x + d * 1.458, 0.941, 4.485, 0.331, 0.126, 0.081, brass)
    b.box(x + d * 1.458, 0.944, 4.421, 0.275, 0.092, 0.066, light)
    b.box(x + d * 1.458, 0.761, 4.497, 0.274, 0.092, 0.015, black)
  }
  cushion(b, x, 0.355, 2.103, 1.39, 0.198, 0.479, '#dbc6ac', 0, 0, 0, true)
  b.ao(x, 2.12, 2.45, 0.981, 0.019)
  for (let i = 0; i < 25; i++) b.box(x - 2.644 + i * 0.22, 0.887, 4.504, 0.012, 0.699, 0.012, '#826452')
  for (const d of [-1, 1])
    b.box(x + d * 0.542, 0.176, 2.103, 0.041, 0.37, 0.387, brass, 0.0, 0.0, d * 0.46)
  for (const x of [12.82, 14.08]) b.box(x, 0.376, 4.39, 0.08, 0.767, 0.616, black)
  b.box(13.45, 0.739, 4.39, 1.48, 0.085, 0.681, oak)
  b.box(13.45, 1.993, 4.41, 1.48, 0.082, 0.66, oak)
  b.box(13.45, 1.513, 4.378, 1.39, 0.055, 0.053, brass)
  for (let j = 0; j < 4; j++)
    for (const d of [-1, 1])
      b.box(13.217 + j * 0.168, 1.412, 4.378 + d * 0.104, 0.026, 0.026, 0.254, brass, -d * 0.55)
}
function windowSeat(b: Batch) {
  for (const end of [-1, 1]) {
    const z = 2.302 + end * 2.02
    for (let j = 0; j < 9; j++) {
      const fold = z + j * 0.069 * -end
      b.pole(20.133 + Math.sin(j * 2) * 0.062, 1.22, fold, 0.119, 2.383, j % 2 ? '#a48c79' : '#dfccbc')
    }
  }
  b.box(20.412, 0.161, 2.34, 0.479, 0.318, 4.615, oak)
  b.box(20.38, 0.36, 2.34, 0.56, 0.081, 4.691, finish('marble'))
  for (let i = 0; i < 5; i++) b.box(20.582, 1.34, 0.182 + i * 1.111, 0.094, 2.171, 0.064, black)
  for (const y of [0.438, 0.866, 2.1]) b.box(20.582, y, 2.34, 0.081, 0.054, 4.616, black)
  cushion(b, 19.466, 0.421, 3.931, 1.154, 0.32, 0.898, '#a3adaf', 0, 0, 0, true)
  cushion(b, 19.466, 0.786, 4.298, 1.149, 0.273, 0.627, '#a3adaf', -1.36)
  cushion(b, 19.328, 0.755, 4.049, 0.459, 0.157, 0.398, '#d6b57a', -1.17, 0.32, -0.21)
  for (const d of [-1, 1]) {
    b.box(19.466 + d * 0.558, 0.554, 3.986, 0.136, 0.511, 0.96, '#ad8e65')
    b.box(19.466 + d * 0.489, 0.18, 3.655, 0.074, 0.359, 0.054, black)
  }
  b.ao(19.41, 3.917, 2.329, 1.724, 0.017)
  b.pole(19.56, 0.32, 2.79, 0.083, 0.549, black)
  b.pole(19.56, 0.069, 2.79, 0.407, 0.088, black)
  b.pole(19.56, 0.571, 2.79, 0.632, 0.052, white)
  b.pole(19.511, 0.692, 2.79, 0.171, 0.187, finish('linen'))
  for (let j = 0; j < 11; j++)
    b.sphere(
      19.511 + Math.sin(j) * 0.1,
      0.813 + (j % 4) * 0.03,
      2.79 + Math.cos(j) * 0.087,
      0.09,
      0.162,
      0.096,
      j % 2 ? '#447948' : '#496736',
    )
  b.box(16.046, 1.421, 0.186, 1.627, 0.892, 0.091, black)
  const screen = canvas(512, 267, (g) => {
    g.fillStyle = '#263938'
    g.fillRect(0, 0, 512, 267)
    g.textAlign = 'center'
    g.fillStyle = '#ecd4af'
    g.font = '64px KaiTi'
    g.fillText('慢游常山', 256, 132)
    g.font = '21px Georgia'
    g.fillText('C H A N G S H A N   /   1 8 0 6', 256, 189)
  })
  b.panel(16.046, 1.421, 0.24, 1.547, 0.82, new T.MeshBasicMaterial({ map: screen }))
  b.box(15.926, 0.753, 0.42, 3.275, 0.071, 0.565, finish('ash'))
  b.box(16.78, 0.376, 0.377, 1.434, 0.71, 0.496, oak)
  for (let i = 0; i < 4; i++) b.box(16.239 + i * 0.346, 0.38, 0.644, 0.028, 0.597, 0.031, black)
  b.box(14.396, 0.377, 0.412, 0.06, 0.709, 0.482, black)
  b.box(14.913, 0.444, 0.704, 0.62, 0.092, 0.504, '#d4b593')
  b.box(14.913, 0.717, 0.958, 0.62, 0.53, 0.137, finish('linen'))
  for (const x of [14.691, 15.135])
    for (const z of [0.513, 0.931]) b.box(x, 0.211, z, 0.045, 0.423, 0.043, black)
}
export function guestSuite(b: Batch) {
  const old = b.parent.clone()
  b.parent.multiply(new T.Matrix4().makeTranslation(0, suiteY, 0))
  const plaster = finish('ivory'),
    stone = finish('marble')
  b.box(12.575, -0.051, 0.095, 16.47, 0.103, 9.774, oak)
  b.ground(12.575, 0.009, 0.095, 16.47, 9.774, finish('carpet'), 3.43)
  b.ground(6.267, 0.012, -1.1, 3.91, 2.33, stone, 1.67)
  b.box(12.575, 2.452, 0.095, 16.47, 0.109, 9.774, plaster)
  b.box(4.395, 1.209, -1.757, 0.165, 2.42, 4.316, stone)
  b.box(12.935, 1.209, -2.224, 11.83, 2.42, 0.161, plaster)
  b.box(18.78, 1.209, -0.978, 0.165, 2.42, 2.462, plaster)
  b.box(4.692, 1.208, -2.116, 0.583, 2.42, 0.2, stone)
  b.box(7.064, 1.209, 0.056, 5.299, 2.42, 0.142, plaster)
  b.box(15.797, 1.209, 0.055, 9.735, 2.42, 0.141, plaster)
  b.box(9.454, 1.209, 2.433, 0.119, 2.42, 4.731, plaster)
  b.box(15.152, 1.209, 4.791, 11.695, 2.42, 0.147, plaster)
  b.box(10.311, 2.282, 0.055, 1.494, 0.271, 0.152, oak)
  b.box(9.661, 1.084, 0.055, 0.086, 2.194, 0.241, oak)
  b.box(10.986, 1.084, 0.055, 0.086, 2.194, 0.241, oak)
  b.box(9.758, 1.061, 0.683, 0.1, 2.119, 1.245, finish('ash'))
  b.panel(11.367, 1.527, -0.033, 0.437, 0.241, sign('1806', '#382b27', '#efd5ac', 1.81), Math.PI)
  b.panel(6, 1.594, -0.032, 1.55, 0.35, sign('←　1806', '#433629', '#fff6dd', 4.43), Math.PI)
  b.panel(8.154, 1.587, -2.129, 1.549, 0.383, sign('←　客梯', '#433629', '#fff6dd', 4))
  for (const x of [12.94, 15.714, 17.771]) {
    b.box(x, 1.106, -2.11, 1.087, 2.213, 0.102, oak)
    b.box(x, 1.061, -2.04, 0.962, 2.122, 0.044, finish('ash'))
    b.box(x + 0.318, 1.016, -1.979, 0.119, 0.231, 0.074, black)
    b.panel(
      x - 0.711,
      1.477,
      -2.135,
      0.365,
      0.224,
      sign(String(1807 + Math.round(x - 12.94)), black, white, 1.57),
    )
  }
  for (const x of [6, 8, 10, 12, 14, 16, 18]) b.pole(x, 2.366, -1.096, 0.084, 0.068, light)
  for (let i = 0; i < 20; i++) {
    const u = 9.6 + i * 0.561
    b.box(u, 1.195, 4.674, 0.009, 2.327, 0.019, '#90785b')
  }
  for (const x of [6, 8, 10, 12, 14, 16, 18]) b.box(x, 0.125, -2.124, 1.996, 0.246, 0.055, '#95744c')
  for (const z of [1.25, 3.67]) b.box(16.588, 2.342, z, 7.823, 0.074, 0.061, light)
  b.ao(15.857, 0.37, 7.81, 1.493, 0.024)
  dressing(b)
  bed(b)
  windowSeat(b)
  b.parent.copy(old)
}
