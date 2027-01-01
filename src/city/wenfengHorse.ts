import * as T from 'three'
import type { Batch } from '../world/batch'
import { canvas, night, rng } from '../world/materials'
import { tau } from './landmarkShapes'

// Local x/y/z and the two radii of a cross-section. Each stroke is a closed
// volume, tapered and bent in space, so the sculpture also reads in profile.
type Section = [number, number, number, number, number?]
// A baked upward light contribution keeps the raised edges legible at dusk
// without introducing dynamic spot lights or an extra render pass.
const bronze = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.36,
  metalness: 0.41,
  emissive: '#cc7436',
  emissiveIntensity: 0.048,
  emissiveMap: canvas(64, 2, (g) => {
    const gradient = g.createLinearGradient(0, 0, 64, 0)
    gradient.addColorStop(0, '#0f0f0f')
    gradient.addColorStop(1, '#989898')
    g.fillStyle = gradient
    g.fillRect(0, 0, 64, 2)
  }),
})
night.push(bronze)
let sculpture: T.BufferGeometry
function tianma() {
  if (sculpture) return sculpture
  const xyz: number[] = [],
    rgb: number[] = [],
    indices: number[] = []
  const r = rng(121)
  const body = '#56483c',
    ridge = '#826443',
    shade = '#453935',
    patina = '#45605a'
  function cast(path: Section[], colour = body, sides = 10) {
    const offset = xyz.length / 3,
      steps = (path.length - 1) * 4
    const spine = new T.CatmullRomCurve3(path.map(([x, y, z]) => new T.Vector3(x, y, z)))
    const radius = new T.CatmullRomCurve3(
      path.map(([, , , a, b]) => new T.Vector3(a, b ?? a, 0)),
      false,
      'catmullrom',
    )
    const base = new T.Color(colour),
      oxidised = new T.Color(patina)
    for (let j = 0; j <= steps; j++) {
      const t = j / steps,
        p = spine.getPoint(t),
        v = spine.getTangent(t),
        radii = radius.getPoint(t)
      const n = new T.Vector3(-v.y, v.x, 0).normalize(),
        k = v.clone().cross(n)
      // A narrow polished edge on each ridge, and traces of verdigris in the recesses.
      for (let i = 0; i < sides; i++) {
        const a = (tau * i) / sides
        const c = Math.cos(a),
          s = Math.sin(a)
        const q = p
          .clone()
          .addScaledVector(n, Math.max(0.001, radii.x) * c)
          .addScaledVector(k, Math.max(0.001, radii.y) * s)
        xyz.push(q.x, q.y, q.z)
        const weather = Math.sin(8.4 * q.x + 0.6 * q.y + q.z * 7) * Math.cos(1.9 * q.y)
        const tint = base
          .clone()
          .lerp(oxidised, Math.max(0, weather * 0.54 - 0.1))
          .multiplyScalar(0.91 + r() * 0.15 + Math.max(0, c * n.y) * 0.22)
        rgb.push(tint.r, tint.g, tint.b)
        const a0 = offset + j * sides + i,
          a1 = offset + j * sides + ((i + 1) % sides)
        if (j) indices.push(a0 - sides, a1 - sides, a1, a0 - sides, a1, a0)
        if (i > 0 && i < sides - 1) {
          if (!j) indices.push(offset, a1, a0)
          if (j === steps) indices.push(offset + j * sides, a0, a1)
        }
      }
    }
  }

  // Rising, openwork waves tie the airborne animal into the stone plinth.
  cast(
    [
      [0.61, 0.51, 0, 0.87, 0.76],
      [0.99, 1.36, 0, 0.65, 0.59],
      [0.77, 2.4, 0, 0.48, 0.55],
      [0.16, 3.27, 0, 0.38, 0.42],
      [-0.93, 3.89, 0, 0.24, 0.34],
      [-1.99, 4.49, -0.14, 0.13, 0.16],
      [-2.36, 5.12, -0.26, 0.066],
    ],
    body,
    18,
  )
  for (const s of [-1, 1]) {
    const d = s * 0.34
    cast(
      [
        [-1.38, 0.57, d, 0.21],
        [-1.16, 1.22, d, 0.14],
        [-0.43, 1.45, d, 0.13],
        [0.71, 1.53, d, 0.28],
        [1.55, 2.35, d, 0.14],
        [1.21, 3.55, d, 0.17],
        [1.147, 4.43, d, 0.244],
        [0.56, 5.95, d, 0.127],
      ],
      shade,
    )
    cast(
      [
        [1.35, 0.61, s * 0.49, 0.29],
        [1.2, 1.21, s * 0.71, 0.27],
        [0.74, 1.94, s * 0.79, 0.18],
        [-0.22, 2.54, s * 0.62, 0.11],
        [-1.44, 2.65, d, 0.12],
        [-1.88, 2.96, d, 0.001],
      ],
      ridge,
    )
    cast(
      [
        [0.12, 0.66, s * 0.51, 0.28],
        [0.53, 1.56, s * 0.62, 0.26],
        [0.45, 2.74, s * 0.4, 0.3],
        [-0.25, 3.55, d, 0.29],
        [-1.47, 4.16, d, 0.128],
        [s > 0 ? -2.06 : -2.29, s > 0 ? 4.762 : 5.19, d, 0.042],
      ],
      body,
    )
    cast(
      [
        [-1.69, 4.29, d, 0.018],
        [-0.64, 4.2, d, 0.082],
        [0.88, 4.66, d, 0.16],
        [1.44, 5.03, d, 0.17],
        [1.17, 5.48, d, 0.015],
      ],
      ridge,
    )
    cast(
      [
        [1.71, 2.27, d, 0.015],
        [1.49, 2.86, d, 0.1],
        [0.52, 3.23, d, 0.22],
        [-0.53, 3.23, d, 0.126],
        [-1.24, 3.44, d, 0.012],
      ],
      body,
    )
  }
  // Rib cage, croup, withers, arched neck, cheek and tapering muzzle.
  cast(
    [
      [-1.47, 6.9, 0, 0.04],
      [-1.18, 6.93, 0, 0.55, 0.49],
      [-0.71, 6.86, 0, 0.75, 0.594],
      [0.18, 6.44, 0, 0.67, 0.548],
      [0.84, 6.14, 0, 0.54, 0.47],
      [1.29, 6.06, 0, 0.678, 0.6],
      [1.73, 6.01, 0, 0.48, 0.426],
      [1.94, 5.89, 0, 0.016],
    ],
    body,
    22,
  )
  cast(
    [
      [-0.59, 6.64, 0, 0.4],
      [-0.99, 7.19, 0, 0.638, 0.491],
      [-1.22, 7.96, 0, 0.5, 0.371],
      [-1.55, 8.52, 0, 0.4, 0.32],
      [-1.97, 8.65, 0, 0.3, 0.26],
      [-2.25, 8.48, 0, 0.025],
    ],
    body,
    18,
  )
  cast(
    [
      [-1.59, 8.55, 0, 0.08],
      [-1.93, 8.58, 0, 0.434, 0.355],
      [-2.2, 8.45, 0, 0.364, 0.311],
      [-2.42, 8.18, 0, 0.249, 0.236],
      [-2.687, 7.95, 0, 0.232, 0.238],
      [-2.826, 7.82, 0, 0.035],
    ],
    body,
    16,
  )
  cast(
    [
      [-2.14, 8.28, 0, 0.115],
      [-2.39, 7.96, 0, 0.16, 0.18],
      [-2.58, 7.755, 0, 0.112, 0.169],
      [-2.682, 7.72, 0, 0.022],
    ],
    shade,
  )
  for (const s of [-1, 1]) {
    const d = s * 0.375
    cast(
      [
        [-1.904, 8.79, s * 0.16, 0.101],
        [-1.929, 9.09, s * 0.197, 0.091],
        [-2, 9.362, s * 0.273, 0.01],
      ],
      ridge,
    )
    cast(
      [
        [-1.75, 8.39, 0.188 * s, 0.087],
        [-2.06, 8.365, 0.23 * s, 0.236, 0.138],
        [-2.35, 8.12, 0.178 * s, 0.039],
      ],
      body,
    )
    cast(
      [
        [-2.095, 8.61, s * 0.3, 0.016],
        [-2.219, 8.59, s * 0.311, 0.067],
        [-2.302, 8.51, s * 0.26, 0.014],
      ],
      shade,
    )
    cast(
      [
        [-2.563, 8.04, s * 0.188, 0.006],
        [-2.686, 7.971, s * 0.226, 0.06, 0.026],
        [-2.7, 7.876, s * 0.202, 0.004],
      ],
      shade,
    )
    cast(
      [
        [-2.045, 8.72, s * 0.282, 0.009],
        [-2.218, 8.676, s * 0.296, 0.041],
        [-2.465, 8.32, s * 0.202, 0.018],
      ],
      ridge,
    )
    cast(
      [
        [-1.861, 8.481, 0.268 * s, 0.019],
        [-1.438, 7.79, 0.346 * s, 0.095],
        [-1.044, 7.041, d, 0.148],
        [-0.63, 6.62, d, 0.02],
      ],
      ridge,
    )
    const knee = s > 0 ? 6.61 : 6.21,
      front = s > 0 ? -2.73 : -2.29
    cast([
      [-0.79, 7.31, d, 0.039],
      [-0.962, 6.883, d, 0.429, 0.245],
      [-1.319, 6.565, d, 0.241, 0.203],
      [-1.78, knee, d, 0.133],
      [front + 0.22, knee + 0.243, d, 0.149],
      [front, knee + 0.104, d, 0.149],
      [front + 0.006, knee - 0.398, d, 0.079],
      [front + 0.113, knee - 0.743, d, 0.106],
      [front + 0.03, knee - 0.994, d, 0.119],
    ])
    cast(
      [
        [front + 0.075, knee - 0.9, d, 0.103],
        [front, knee - 1.07, d, 0.164],
        [front - 0.143, knee - 1.135, d, 0.108],
      ],
      shade,
    )
    // Hind legs form a long diagonal in contrast to the raised forelegs.
    const dx = s > 0 ? 0 : -0.52,
      dy = s > 0 ? 0 : -0.45
    cast([
      [1.32, 6.47, d, 0.012],
      [1.255, 6.082, d, 0.407, 0.313],
      [1.023, 5.67, d, 0.329, 0.229],
      [1.291 + dx * 0.57, 5.386 + dy * 0.47, d, 0.204],
      [1.998 + dx, 5.055 + dy, d, 0.134],
      [2.39 + dx, 4.649 + dy, d, 0.085],
      [2.66 + dx, 4.406 + dy, d, 0.111],
      [2.739 + dx, 4.246 + dy, d, 0.092],
    ])
    cast(
      [
        [2.675 + dx, 4.311 + dy, d, 0.09],
        [2.747 + dx, 4.175 + dy, d, 0.162],
        [2.68 + dx, 4.039 + dy, d, 0.11],
      ],
      shade,
    )
    // Two fans of individual flight feathers, staggered in depth.
    for (let i = 0; i < 8; i++) {
      const u = i / 7
      cast(
        [
          [-0.857, 6.982, d, 0.084],
          [-0.341, 7.126 + u * 0.184, 0.746 * s, 0.207, 0.173],
          [0.4, 7.117 + 0.548 * u, (0.825 + 0.236 * u) * s, 0.151, 0.105],
          [1.14 + 0.561 * u, 7.01 + u * 0.696, (0.92 + 0.581 * u) * s, 0.126, 0.082],
          [1.81 + 0.72 * u, 7.02 + 1.374 * u, (0.906 + 0.792 * u) * s, 0.004],
        ],
        i % 3 === 1 ? '#876447' : body,
        8,
      )
    }
    cast(
      [
        [-0.982, 6.6, d, 0.049],
        [-0.72, 7.04, s * 0.647, 0.242, 0.131],
        [-0.178, 7.535, s * 0.937, 0.152, 0.12],
        [0.916, 7.775, 1.445 * s, 0.063],
        [1.91, 8.055, s * 1.652, 0.003],
      ],
      ridge,
    )
  }
  for (let i = 0; i < 8; i++) {
    const u = i / 7,
      d = 0.125 * Math.sin(i * 2.416)
    cast(
      [
        [-1.908 + 0.813 * u, 8.776 - 0.977 * u, d, 0.134],
        [-1.249 + 0.753 * u, 8.915 - 0.799 * u, d, 0.163, 0.118],
        [-0.625 + 0.55 * u, 8.726 - 0.851 * u, -d, 0.091],
        [-0.029 + 0.417 * u, 8.811 - 0.972 * u, d, 0.005],
      ],
      i % 2 ? body : ridge,
      8,
    )
    cast(
      [
        [1.639, 6.344 - 0.234 * u, d, 0.116],
        [2.223, 6.152 - 0.549 * u, d * 2, 0.126],
        [2.965, 6.382 - 0.693 * u, -d, 0.116],
        [3.748 - u * 0.437, 6.16 - 0.716 * u + 0.181 * Math.sin(i * 5), d, 0.003],
      ],
      i % 3 === 1 ? ridge : body,
      8,
    )
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  const normal = geo.getAttribute('normal')
  const uv = new Float32Array(normal.count * 2)
  for (let i = 0; i < normal.count; i++) {
    const light = Math.max(0, -normal.getY(i) + 0.35 * Math.abs(normal.getZ(i)))
    uv[2 * i] = Math.min(1, (light + 0.18) / (1 + 0.093 * xyz[3 * i + 1]))
    uv[2 * i + 1] = 0.5
  }
  geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
  return (sculpture = geo)
}

export function horse(b: Batch, z: number) {
  b.add(tianma(), 0, 0, z, 1, 1, 1, bronze)
}
