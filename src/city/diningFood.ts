import * as T from 'three'
import { Batch } from '../world/batch'
import { rng } from '../world/materials'
import { rail } from './landmarkShapes'
import { mealNames } from '../save/game'

import { prepared } from './shengliFood'
import { streetDish } from './westFood'
type Dish = (typeof mealNames)[number]
function ceramic(profile: number[][]) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    48,
  )
}
const plate = ceramic([
  [0, 0],
  [0.063, 0],
  [0.069, 0.003],
  [0.134, 0.031],
  [0.145, 0.031],
  [0.144, 0.035],
  [0.125, 0.036],
  [0.087, 0.017],
  [0.05, 0.01],
  [0, 0.01],
])
const bowl = ceramic([
  [0, 0],
  [0.052, 0],
  [0.056, 0.009],
  [0.077, 0.019],
  [0.093, 0.041],
  [0.109, 0.094],
  [0.106, 0.098],
  [0.101, 0.093],
  [0.091, 0.056],
  [0, 0.056],
])
const glaze = new T.MeshStandardMaterial({ roughness: 0.17 })
const oil = new T.MeshStandardMaterial({ roughness: 0.2, metalness: 0.05 })
const disk = new T.CylinderGeometry(0.5, 0.5, 1, 40)
const morsel = new T.IcosahedronGeometry(0.5, 1)
const rim = new T.TorusGeometry(0.5, 0.006, 6, 48)
const slice = new T.TorusGeometry(0.5, 0.175, 6, 14, 5.67)
const mint = '#338438',
  tomato = '#dd3316'
// The dish in the picker and the one on the table use the same metre-scale model.
export function serve(b: Batch, name: Dish) {
  const r = rng(98 + mealNames.indexOf(name) * 32),
    noodles = name === '黑鱼面' || name === '常山贡面' || name === '清汤馄饨',
    fish = name === '剁椒蒸海鲈鱼'
  b.add(
    noodles ? bowl : plate,
    0,
    0,
    0,
    fish ? 1.39 : 1,
    1,
    1,
    glaze,
    0,
    0,
    0,
    new T.Color(noodles && name === '黑鱼面' ? '#c29451' : '#fff9ec'),
  )
  const m = noodles ? 0.213 : 0.272
  b.add(
    rim,
    0,
    noodles ? 0.097 : 0.036,
    0,
    m * (fish ? 1.39 : 1),
    m,
    m,
    glaze,
    -Math.PI / 2,
    0,
    0,
    new T.Color(noodles ? '#5b3920' : '#20538a'),
  )
  if (prepared(b, name) || streetDish(b, name)) return
  b.add(
    disk,
    0,
    noodles ? 0.077 : 0.019,
    0,
    fish ? 0.292 : 0.197,
    0.014,
    0.196,
    oil,
    0,
    0,
    0,
    new T.Color(noodles ? '#b06f37' : '#853315'),
  )
  const piece = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    a = 0,
    tilt = 0,
  ) => b.add(morsel, x, y, z, w, h, d, oil, tilt, a, 0, new T.Color(c))
  if (noodles) {
    for (let i = 0; i < 13; i++) {
      const u = (i - 6) * 0.012,
        span = Math.sqrt(0.008 - u * u)
      let z = -span,
        x = u,
        y = 0.084
      for (let j = 1; j <= 13; j++) {
        let v = (j / 6.5 - 1) * span,
          ox = u + 0.011 * Math.sin(j * 1.3 + i),
          oy = 0.085 + r() * 0.013
        rail(b, [x, y, z], [ox, oy, v], 0.008, i % 3 ? '#ffde95' : '#fff1b8', 0.003)
        x = ox
        y = oy
        z = v
      }
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 1.045
      piece(
        0.054 * Math.sin(a),
        0.101,
        0.05 * Math.cos(a),
        0.04,
        0.016,
        0.068,
        '#ffdfaf',
        a + 0.24,
        (r() - 0.5) * 0.48,
      )
    }
    b.sphere(-0.058, 0.108, -0.046, 0.046, 0.019, 0.065, '#f6ead2')
    rail(b, [-0.068, 0.11, -0.057], [-0.128, 0.156, -0.114], 0.019, '#ffeed7', 0.008)
  } else if (name === '梅干菜扣肉') {
    for (let i = 0; i < 100; i++) {
      const a = r() * 6.28
      piece(
        0.091 * Math.sin(a),
        0.033 + 0.012 * r(),
        0.088 * Math.cos(a),
        0.028,
        0.02,
        0.025,
        i % 2 ? '#482215' : '#713413',
        a,
      )
    }
    for (let i = -3; i <= 3; i++) {
      let y = 0.048 - i * i * 0.0015,
        x = i * 0.024,
        d = 0.153 - i * i * 0.006
      b.box(x, y, 0, 0.023, 0.042, d, '#8b361a', 0, 0, -0.035 * i)
      b.box(x, y + 0.02, 0, 0.023, 0.013, d, '#e39e62')
      piece(x, y + 0.028, 0, 0.026, 0.018, d + 0.012, '#a44114')
    }
  } else if (fish) {
    piece(-0.022, 0.047, 0, 0.257, 0.052, 0.112, '#efdab1')
    piece(0.058, 0.045, -0.003, 0.166, 0.038, 0.053, '#af9d70')
    piece(-0.118, 0.047, 0.003, 0.077, 0.051, 0.069, '#b9ae7f', 0.22)
    piece(-0.133, 0.069, 0.009, 0.018, 0.006, 0.018, '#fce7c6')
    piece(-0.133, 0.073, 0.009, 0.011, 0.004, 0.011, '#51362e')
    for (let i = -10; i <= 10; i++) {
      const k = i / 10,
        shade = i % 2 ? '#8e7149' : '#b99a66'
      rail(b, [0.105, 0.047, -0.002], [0.142 + 0.021 * k * k, 0.042, 0.044 * k], 0.0046, shade, 0.005)
      piece(0.011 * k - 0.015, 0.047, -0.049, 0.027, 0.009, 0.028, shade, -0.53)
    }
    for (let j = -3; j <= 3; j++) {
      piece(j * 0.026 - 0.022, 0.056, 0.03, 0.023, 0.016, 0.051, '#ffedd1', -0.66)
      piece(j * 0.026 - 0.018, 0.064, 0.018, 0.004, 0.006, 0.046, '#b98456', -0.66)
    }
    for (let i = 0; i < 258; i++) {
      const x = (r() - 0.5) * 0.218,
        z = (r() - 0.5) * (0.09 - 0.21 * Math.abs(x))
      const y = 0.078 + r() * 0.012 - 0.26 * Math.abs(z) - 0.13 * Math.abs(x)
      b.box(
        x,
        y,
        z,
        0.005 + r() * 0.008,
        0.009,
        0.012,
        i % 7 === 0 ? '#feda85' : i % 3 ? '#c52a13' : '#e4521e',
        r() * 0.74,
        r() * 3,
        r() * 0.7,
      )
    }
  } else if (name === '蒸臭豆腐') {
    for (let x = -1; x <= 1; x++)
      for (let z = -1; z <= 1; z++) {
        b.box(x * 0.056, 0.043, z * 0.055, 0.05, 0.037, 0.048, '#e8bf8c', 0, 0.17 * r())
        for (let i = 0; i < 13; i++)
          piece(
            x * 0.056 + r() * 0.042 - 0.02,
            0.062,
            z * 0.055 + r() * 0.042 - 0.021,
            0.012,
            0.009,
            0.011,
            i % 4 ? '#a56840' : '#e8cf89',
          )
      }
  } else {
    const stir = name === '辣椒炒肉',
      duck = name === '啤酒鸭'
    for (let i = 0; i < 45; i++) {
      const a = r() * 6.28,
        d = 0.082 * Math.sqrt(r()),
        x = d * Math.sin(a),
        z = d * Math.cos(a),
        y = 0.042 + 0.019 * r() - 0.2 * d
      if (name === '炒脆肠')
        b.add(slice, x, y, z, 0.026, 0.026, 0.025, oil, 1.57 + r(), a, r(), new T.Color('#e09e71'))
      else if (stir) piece(x, y, z, 0.052, 0.012, 0.029, i % 4 ? '#b2592f' : '#edb981', a, r() - 0.5)
      else {
        piece(x, y, z, 0.049, 0.042, 0.04, duck ? '#99451c' : '#e0a06a', a)
        piece(x, y + 0.014, z, 0.044, 0.019, 0.034, name === '口水鸡' ? '#f5b234' : '#ae541d', a)
      }
    }
  }
  const stir = name === '辣椒炒肉' || name === '炒脆肠' || name === '生炒鸡'
  for (let i = 0; i < (stir ? 48 : 38); i++) {
    const a = r() * 6.28,
      d = (stir ? 0.102 : 0.059) * Math.sqrt(r()),
      x = d * Math.sin(a),
      z = d * Math.cos(a)
    const y =
      (noodles ? 0.111 : fish ? 0.084 : name === '梅干菜扣肉' ? 0.086 : 0.07) +
      (r() - 0.5) * 0.009 -
      d * 0.088
    const c =
      name === '梅干菜扣肉' || fish
        ? i % 3
          ? mint
          : '#9acd44'
        : name === '口水鸡' || r() > 0.59
          ? tomato
          : mint
    if (stir) {
      // Bend each strip independently across the pile, away from its radial axis.
      const turn = r() * Math.PI * 2,
        span = 0.014 + r() * 0.014
      const height = y - 0.019 * r() + 0.008 - 0.17 * d
      for (let k = -1; k <= 1; k++)
        piece(
          x + k * span * 0.62 * Math.cos(turn),
          height - 0.003 * k * k,
          z - k * span * 0.62 * Math.sin(turn),
          span,
          0.008,
          0.011,
          i % 7 === 0 ? '#e6ca75' : c,
          turn + k * 0.39,
          0.28,
        )
      if (i % 2 === 0)
        piece(
          x * 0.89,
          height + 0.004,
          z * 0.91,
          0.026,
          0.013,
          0.021,
          i % 4 ? '#c28546' : '#e5b075',
          r() * 3,
          0.15,
        )
    } else b.add(slice, x, y, z, 0.008, 0.008, 0.009, oil, r() * 1.5, a, r(), new T.Color(c))
  }
}

export function dishView(
  renderer: T.WebGLRenderer,
  canvas: HTMLCanvasElement,
  dish: Dish,
  angle: number,
) {
  const w = 640,
    h = 388
  const scene = new T.Scene(),
    group = new T.Group(),
    batch = new Batch(group)
  serve(batch, dish)
  batch.finish()
  group.rotation.y = angle
  const sun = new T.DirectionalLight('#ffe5c4', 2.56)
  sun.position.set(-0.45, 0.56, -0.14)
  scene.add(group, sun, new T.HemisphereLight('#fff8ee', '#c07a44', 1.68))
  const lens = new T.PerspectiveCamera(25, w / h, 0.01, 3)
  lens.position.set(0.066, 0.493, 0.437)
  lens.lookAt(0, 0.044, 0)
  const target = new T.WebGLRenderTarget(w, h, {
    samples: Math.min(4, renderer.capabilities.maxSamples),
  })
  target.texture.colorSpace = T.SRGBColorSpace
  const old = renderer.getRenderTarget(),
    pixels = new Uint8Array(w * h * 4)
  const clear = renderer.getClearColor(new T.Color()),
    alpha = renderer.getClearAlpha()
  try {
    renderer.setClearColor(0, 0)
    renderer.setRenderTarget(target)
    renderer.render(scene, lens)
    renderer.readRenderTargetPixels(target, 0, 0, w, h, pixels)
  } finally {
    renderer.setRenderTarget(old)
    renderer.setClearColor(clear, alpha)
    target.dispose()
    for (const m of group.children) if (m instanceof T.InstancedMesh) m.dispose()
  }
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!,
    im = ctx.createImageData(w, h)
  for (let i = 0; i < h; i++)
    im.data.set(pixels.subarray(i * w * 4, (i + 1) * w * 4), (h - i - 1) * w * 4)
  ctx.putImageData(im, 0, 0)
}
