import * as T from 'three'
import { Batch } from '../world/batch'
import { canvas, rng } from '../world/materials'
import { rail, surface, type P } from './landmarkShapes'

export function rotateFace(b: Batch, draw: (face: number) => void) {
  const base = b.parent.clone()
  for (let i = 0; i < 4; i++) {
    b.parent.copy(base).multiply(new T.Matrix4().makeRotationY((i * Math.PI) / 2))
    draw(i)
  }
  b.parent.copy(base)
}

let glazed: T.MeshStandardMaterial
function tiles() {
  if (glazed) return glazed
  const random = rng(325)
  const map = canvas(512, 512, (g) => {
    for (let i = 0; i < 8; i++) {
      const x = i * 64
      const grad = g.createLinearGradient(x, 0, x + 64, 0)
      ;['#313237', '#656a70', '#3b434c', '#222932', '#363d43', '#2b3036'].forEach((c, j) =>
        grad.addColorStop([0, 0.12, 0.26, 0.36, 0.75, 1][j], c),
      )
      g.fillStyle = grad
      g.fillRect(x, 0, 64, 512)
      for (let row = -1; row < 9; row++) {
        const y = row * 64 + (i % 2) * 32
        g.fillStyle = random() < 0.5 ? '#e5dec510' : '#12182324'
        g.fillRect(x, y, 64, 64)
        g.fillStyle = '#90918c'
        g.fillRect(x, y, 64, 1.6)
        g.fillStyle = '#181c21'
        g.fillRect(x, y + 2, 64, 4)
      }
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  return (glazed = new T.MeshStandardMaterial({
    map,
    side: T.DoubleSide,
    bumpMap: map,
    bumpScale: 0.038,
    roughness: 0.69,
  }))
}

const ash = '#333439',
  ridge = '#595b5f',
  trim = '#725043'
const bell = new T.LatheGeometry(
  [
    [0.01, 0],
    [0.168, 0],
    [0.164, 0.036],
    [0.13, 0.061],
    [0.107, 0.225],
    [0.075, 0.255],
    [0.014, 0.265],
  ].map(([x, y]) => new T.Vector2(x, y)),
  12,
)
const bronze = new T.MeshStandardMaterial({
  color: '#a78851',
  roughness: 0.56,
  metalness: 0.27,
  side: T.DoubleSide,
})

// The horizontal coordinate of each tile stays constant all the way down the slope.
// Pull up the hips and the eave towards the corners, including the fascia below.
export function canopy(
  b: Batch,
  base: number,
  radius: number,
  throat: number,
  height: number,
  lift: number,
  detail: boolean,
) {
  const id = 'wc-' + [radius, throat, height, lift].join('/')
  const point = (u: number, t: number): P => {
    const k = 2 * u - 1,
      r = throat + (radius - throat) * t
    return [k * r, height * (1 - t) ** 1.85 + lift * t ** 2.4 * k ** 6, r]
  }
  const plane = surface(id, 32, 8, point)
  const uv = plane.getAttribute('uv')
  for (let j = 0; j <= 8; j++)
    for (let i = 0; i <= 32; i++) {
      const [x, , z] = point(i / 32, j / 8)
      uv.setXY(j * 33 + i, x / 1.88, z / 2.4)
    }
  const lip = surface(id + '-lip', 32, 1, (u, t) => {
    const [x, y, z] = point(u, 1)
    return [x, y - t * 0.255, z]
  })
  const bottom = surface(id + '-ceil', 20, 3, (u, t) => {
    const [x, y, z] = point(u, t)
    return [x, y - 0.242, z]
  })
  const p = (u: number, t: number, h = 0): P => {
    const [x, y, z] = point(u, t)
    return [x, base + y + h, z]
  }
  const inside = detail ? 20 : 10
  rotateFace(b, () => {
    b.add(plane, 0, base, 0, 1, 1, 1, tiles())
    b.add(lip, 0, base, 0, 1, 1, 1, tiles())
    b.add(bottom, 0, base, 0, 1, 1, 1, tiles(), 0, 0, 0, new T.Color('#957369'))
    for (let i = 0; i < 8; i++) {
      const t = i / 8,
        k = (i + 1) / 8
      rail(b, p(1, t, 0.058), p(1, k, 0.058), 0.29, ridge, 0.205)
      if (detail) rail(b, p(1, t, 0.164), p(1, k, 0.164), 0.132, '#85827a', 0.093)
    }
    for (let i = 0; i < inside; i++) {
      const u = i / inside,
        k = (i + 1) / inside
      rail(b, p(u, 1, -0.199), p(k, 1, -0.199), 0.115, ash, 0.144)
      if (detail) rail(b, p(u, 0.975, -0.26), p(k, 0.975, -0.26), 0.095, trim, 0.074)
    }
    if (!detail) return
    const n = Math.round(radius / 0.1175)
    for (let i = 1; i < n; i++) {
      const u = i / n,
        [x, y, z] = p(u, 1)
      b.pole(x, y - 0.036, z + 0.019, 0.126, 0.087, '#58595a', Math.PI / 2)
      if (i % 2 === 0) {
        const d = Math.max(0.012, 1 - 0.64 / (radius - throat))
        const inner = p(0.5 + ((u - 0.5) * radius) / (throat + (radius - throat) * d), d, -0.285)
        if (Math.abs(inner[0]) < inner[2]) rail(b, inner, [x, y - 0.28, z - 0.068], 0.101, trim, 0.088)
      }
    }
    const [x, y, z] = p(1, 1)
    rail(b, [x - 0.38, y - 0.115, z - 0.38], [x + 0.163, y + 0.338, z + 0.163], 0.189, ridge, 0.174)
    b.sphere(x + 0.148, y + 0.34, z + 0.148, 0.205, 0.192, 0.205, '#777467')
    const a = x - 0.52,
      h = y - 0.66
    b.pole(a, h - 0.08, a, 0.022, 0.72, ash)
    b.add(bell, a, h - 0.533, a, 1, 1, 1, bronze)
    b.sphere(a, h - 0.554, a, 0.071, 0.152, 0.071, bronze)
    b.box(a, h - 0.727, a, 0.087, 0.19, 0.022, '#816645', 0, 0.71)
  })
}
