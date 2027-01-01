import * as T from 'three'
import type { Batch } from '../world/batch'
import { rng } from '../world/materials'
import type { Landmark, P } from './landmarkShapes'
import { masonry, nameStone, paving, sandstone } from './tangxiStone'

const span = 12.8,
  radius = span / 2,
  spring = -7.43,
  ring = 0.567
const edge = 3.666,
  crown = -0.174,
  base = -8.5,
  half = 28.5
const inscription = nameStone('明川桥'),
  modern = nameStone('傥溪桥')

// Use quads on individual stone faces so the mortar joints and the radiating
// voussoirs survive both instancing and the stand-alone landmark export.
type UV = [number, number]
class Faces {
  private points: number[] = []
  private texture: number[] = []
  private indices: number[] = []
  face(
    a: P,
    b: P,
    c: P,
    d: P,
    uv: UV[] = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  ) {
    const k = this.points.length / 3
    this.points.push(...a, ...b, ...c, ...d)
    for (const t of uv) this.texture.push(...t)
    this.indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  build() {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.points, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(this.texture, 2))
    geometry.setIndex(this.indices)
    geometry.computeVertexNormals()
    return geometry
  }
}

function wallUV(y: number, z: number): UV {
  return [z / 16 + 0.5, (y - base) / -base]
}

// True curved openings. Fill above the arch follows the inner radius, with
// a projecting ring of 35 separate tapered blocks laid on each face.
const count = 35
function arc(x: number, r: number, i: number): P {
  const theta = Math.PI * (i / count - 0.5)
  return [x, spring + r * Math.cos(theta), r * Math.sin(theta)]
}
function bodyGeometry() {
  const outer = new Faces(),
    inner = new Faces()
  for (const side of [-1, 1]) {
    const x = edge * side
    function strip(a: P, b: P) {
      const c: P = [x, crown, b[2]],
        d: P = [x, crown, a[2]]
      outer.face(
        a,
        b,
        c,
        d,
        [a, b, c, d].map((p) => wallUV(p[1], p[2])),
      )
    }
    for (let i = 0; i < count; i++) strip(arc(x, radius, i), arc(x, radius, i + 1))
    for (const j of [-1, 1]) {
      const z = j * radius
      strip([x, spring, z], [x, spring, j * 8])
      outer.face(
        [x, base, z],
        [x, base, j * 8],
        [x, spring, j * 8],
        [x, spring, z],
        [wallUV(base, z), wallUV(base, j * 8), wallUV(spring, j * 8), wallUV(spring, z)],
      )
    }
    inner.face(
      [edge, base, side * radius],
      [-edge, base, side * radius],
      [-edge, spring, side * radius],
      [edge, spring, side * radius],
    )
  }
  for (let i = 0; i < count; i++) {
    const l = arc(-edge, radius, i),
      r = arc(edge, radius, i),
      k = arc(edge, radius, i + 1),
      p = arc(-edge, radius, i + 1)
    const v = i / 28,
      w = (i + 1) / 28
    inner.face(l, r, k, p, [
      [0, v],
      [0.48, v],
      [0.48, w],
      [0, w],
    ])
  }
  return [outer.build(), inner.build()]
}
const [fascia, barrel] = bodyGeometry()
function keyGeometry() {
  const mesh = new Faces()
  const end = (x: number) => [
    arc(x, radius - 0.012, count / 2 - 0.485),
    arc(x, radius - 0.012, count / 2 + 0.485),
    arc(x, radius + ring, count / 2 + 0.485),
    arc(x, radius + ring, count / 2 - 0.485),
  ]
  const a = end(0),
    b = end(1)
  mesh.face(a[0], a[1], a[2], a[3])
  mesh.face(b[0], b[1], b[2], b[3])
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    mesh.face(a[i], b[i], b[j], a[j])
  }
  // Each instance rotates around the spring line, in ring-local space.
  return mesh.build().translate(0, -spring, 0)
}
const voussoir = keyGeometry()
function arches(b: Batch) {
  const r = rng(810)
  const colours = ['#ab9997', '#c4b4ae', '#a19898', '#b5a298', '#bda7a4', '#c9b7aa']
  for (const centre of [-16, 0, 16]) {
    b.add(fascia, 0, 0, centre, 1, 1, 1, masonry)
    b.add(barrel, 0, 0, centre, 1, 1, 1, masonry, 0, 0, 0, new T.Color('#9f9390'))
    for (const s of [-1, 1]) {
      for (let i = 0; i < count; i++) {
        const angle = Math.PI * ((i + 0.5) / count - 0.5)
        b.add(
          voussoir,
          s > 0 ? edge - 0.009 : -edge - 0.093,
          spring,
          centre,
          0.1 + 0.012 * r(),
          1,
          1,
          sandstone,
          angle,
          0,
          0,
          new T.Color(colours[Math.floor(r() * colours.length)]),
        )
      }
    }
  }
  for (const s of [-1, 1]) {
    const z = s * 26.25
    b.box(0, (base + crown) / 2, z, 2 * edge, crown - base, 4.5, '#544545')
    for (const side of [-1, 1]) {
      b.add(abutment, side * (edge + 0.003), 0, z, 1, 1, 1, masonry)
      for (let i = 0; i < 19; i++)
        b.box(
          side * 3.67,
          -0.415 - i * 0.43,
          s * 27.957,
          0.253,
          0.421,
          1.085,
          sandstone,
          0,
          0,
          0,
          i > 13 ? '#80765c' : '#b8aaa3',
        )
    }
    b.box(s * 3.718, -0.59, 0, 0.154, 0.447, 1.283, '#776258')
    b.panel(s * 3.799, -0.585, 0, 1.231, 0.411, inscription, (s * Math.PI) / 2)
  }
}
const abutment = (() => {
  const f = new Faces()
  f.face(
    [0, base, -2.25],
    [0, base, 2.25],
    [0, crown, 2.25],
    [0, crown, -2.25],
    [wallUV(base, 8), wallUV(base, 12.5), wallUV(crown, 12.5), wallUV(crown, 8)],
  )
  return f.build()
})()

// The long upstream pointed cutwaters and the low, grassy caps are visible
// even when viewed close to the waterline. The opposite faces stay flush.
const summit = -2.212
const plan: [number, number][] = [
  [-edge + 0.065, -1.581],
  [-4.325, -1.54],
  [-6.81, -0.089],
  [-6.81, 0.089],
  [-4.325, 1.54],
  [-edge + 0.065, 1.581],
]
function pier() {
  const f = new Faces()
  let u = 0
  for (let i = 0; i < plan.length - 1; i++) {
    const [x, z] = plan[i],
      [a, c] = plan[i + 1]
    const v = u + Math.hypot(a - x, c - z)
    f.face(
      [x, base, z],
      [a, base, c],
      [a, summit, c],
      [x, summit, z],
      [wallUV(base, u), wallUV(base, v), wallUV(summit, v), wallUV(summit, u)],
    )
    u = v
  }
  return f.build()
}
const breakwater = pier()
const cap = (() => {
  const f = new Faces()
  for (let i = 0; i < 2; i++) {
    const a = plan[i],
      c = plan[i + 1],
      d = plan[4 - i],
      e = plan[5 - i]
    const p = ([x, z]: [number, number], h: number): P => [x, h, z]
    f.face(p(a, 0.055), p(c, 0.055), p(d, 0.055), p(e, 0.055))
    for (const [v, w] of [
      [a, c],
      [d, e],
    ])
      f.face(p(v, -0.123), p(w, -0.123), p(w, 0.055), p(v, 0.055))
  }
  f.face([-6.81, -0.123, -0.089], [-6.81, 0.055, -0.089], [-6.81, 0.055, 0.089], [-6.81, -0.123, 0.089])
  return f.build()
})()
function cutwaters(b: Batch) {
  const r = rng(92342)
  for (const centre of [-8, 8]) {
    b.add(breakwater, 0, 0, centre, 1, 1, 1, masonry)
    b.add(cap, 0, summit, centre, 1.004, 1, 1.012, sandstone, 0, 0, 0, new T.Color('#a79979'))
    for (let j = 0; j < 39; j++) {
      const t = r(),
        x = -4.027 - 2.48 * t,
        z = centre + (r() * 2 - 1) * (1.28 - t * 1.177)
      b.sphere(
        x,
        summit + 0.042,
        z,
        0.31 + 0.57 * r(),
        0.063 + 0.204 * r(),
        0.14 + (1 - t) * r() * 0.55,
        r() < 0.42 ? '#827a4c' : '#707245',
      )
      if (j % 3 === 0)
        for (const s of [-1, 1])
          b.box(
            x,
            summit + 0.138,
            z,
            0.017,
            0.117 + 0.215 * r(),
            0.017,
            '#76713e',
            s * 0.52,
            0.11,
            0.17,
          )
    }
  }
}

function deck(b: Batch) {
  const r = rng(399)
  const wear = rng(9096)
  b.box(0, -0.046, 0, 7.58, 0.339, 57, '#716359')
  const surface = new T.PlaneGeometry(7.6, 57),
    uv = surface.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * 8)
  b.add(surface, 0, 0.13, 0, 1, 1, 1, paving, -Math.PI / 2, 0, 0, undefined, false)
  for (const s of [-1, 1]) {
    const x = 3.571 * s
    // Continuous foot kerb below the irregular surviving blocks of parapet.
    for (let j = 0; j < 45; j++) {
      b.box(
        x,
        -0.041,
        -half + ((j + 0.5) * 57) / 45,
        0.458,
        0.339,
        57 / 45 - 0.009,
        sandstone,
        0,
        0,
        0,
        '#c9bbb0',
      )
      b.box(
        x,
        0.194,
        -half + ((j + 0.5) * 57) / 45,
        0.363,
        0.129,
        57 / 45 - 0.018,
        sandstone,
        0,
        0,
        0,
        r() < 0.46 ? '#989086' : '#b2a49e',
      )
    }
    const groups =
      s < 0 ? [-12, -9, -6, -1, 0, 1, 5, 7, 8, 9, 12] : [-12, -11, -7, -4, -3, 0, 1, 3, 6, 8, 11, 12]
    for (let i = -12; i <= 12; i++) {
      const z = i * 2.221
      const h = groups.includes(i) ? 0.416 : 0.063 + 0.152 * r()
      const tint = r() < 0.35 ? '#aea298' : '#918784'
      b.box(x, 0.25 + h / 2, z, 0.361, h, 0.409, sandstone, 0, 0, 0, tint)
      if (groups.includes(i) && groups.includes(i + 1))
        b.box(x, 0.741, z + 1.111, 0.372, 0.223, 2.202, sandstone, 0, 0, 0, tint)
      else if (groups.includes(i)) b.box(x, 0.719, z, 0.373, 0.173, 0.41, sandstone, 0, 0, 0, tint)
      if (wear() < 0.62) {
        const offset = z + 0.34 + wear() * 0.63
        b.sphere(s * 3.329, 0.132, offset, 0.195, 0.038, 0.76, '#756749')
        for (let n = 0; n < 8; n++) {
          const a = wear() - 0.5
          b.box(
            s * (3.29 + wear() * 0.09),
            0.158,
            offset + a * 0.564,
            0.014,
            0.086 + 0.118 * wear(),
            0.021,
            n % 2 ? '#756939' : '#8c8455',
            a * 1.86,
            0.52,
            s * 0.49,
          )
        }
      }
    }
    for (const k of [-1, 1]) {
      const z = k * 27.86
      b.box(x, 0.531, z, 0.436, 0.811, 0.939, sandstone, 0, 0, 0, '#b7a796')
      b.box(x, 0.995, z, 0.449, 0.135, 0.988, sandstone, 0, 0, 0, '#c6bcb2')
      b.panel(x - s * 0.221, 0.672, z, 0.865, 0.313, modern, (-s * Math.PI) / 2)
    }
  }
}

export const tangxi: Landmark = {
  w: 7.6,
  d: 57,
  h: 1.1,
  boxes: [
    [-3.57, 0, 0.46, 57, 1.07],
    [3.57, 0, 0.46, 57, 1.07],
  ],
  build(b) {
    arches(b)
    cutwaters(b)
    deck(b)
  },
}
