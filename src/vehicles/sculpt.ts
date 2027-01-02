import * as T from 'three'
import { Batch, type V } from './geometry'

/** Millimetres make it possible to work on small anatomical features. */
export const mm = (x: number, y: number, z: number): V => [x * 0.001, y * 0.001, z * 0.001]
export function patch(
  b: Batch,
  around: number,
  rows: number,
  closed: boolean,
  sample: (u: number, v: number, tint: T.Color) => V,
  base = 0xffffff,
  atlas?: (u: number, v: number, p: V) => [number, number],
) {
  const uv = atlas ? new Float32Array((around + (closed ? 0 : 1)) * (rows + 1) * 2) : null
  const xyz: number[] = [],
    color: number[] = [],
    faces: number[] = []
  const n = around + (closed ? 0 : 1),
    tint = new T.Color()
  for (let j = 0; j <= rows; j++)
    for (let k = 0; k < n; k++) {
      const p = sample(k / around, j / rows, tint.setRGB(1, 1, 1))
      if (uv && atlas) uv.set(atlas(k / around, j / rows, p), 2 * (j * n + k))
      xyz.push(...p)
      color.push(tint.r, tint.g, tint.b)
      if (j && k < around) {
        const a = (j - 1) * n + k,
          c = (j - 1) * n + ((k + 1) % n)
        faces.push(a, a + n, c, c, a + n, c + n)
      }
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  if (uv) g.setAttribute('portraitUV', new T.BufferAttribute(uv, 2))
  g.setIndex(faces)
  g.computeVertexNormals()
  b.surface(g, base)
}

/** Tapered sweep. Build the cross sections in a transported frame so a bend
 * in a lock of hair or finger doesn't cause a discontinuity in its normals. */
export function sweep(b: Batch, c: number, points: V[], widths: number[], n = 5, depth = 1) {
  const pts = points.map((p) => new T.Vector3(...p))
  const section = new T.Vector3(),
    binormal = new T.Vector3(),
    tangent = new T.Vector3()
  const up =
    Math.abs(pts[0].x - pts[1].x) < Math.abs(pts[0].y - pts[1].y)
      ? new T.Vector3(1, 0, 0)
      : new T.Vector3(0, 1, 0)
  patch(
    b,
    n,
    pts.length - 1,
    true,
    (u, v, color) => {
      const j = Math.round(v * (pts.length - 1))
      if (u === 0) {
        tangent.subVectors(pts[Math.min(pts.length - 1, j + 1)], pts[Math.max(0, j - 1)]).normalize()
        section.crossVectors(tangent, up).normalize()
        binormal.crossVectors(section, tangent).normalize()
        up.copy(binormal)
      }
      const a = u * Math.PI * 2,
        r = widths[j] * 0.001
      color.multiplyScalar(0.92 + 0.08 * Math.sin(a))
      return pts[j]
        .clone()
        .addScaledVector(section, Math.cos(a) * r * depth)
        .addScaledVector(binormal, Math.sin(a) * r)
        .toArray()
    },
    c,
  )
}
