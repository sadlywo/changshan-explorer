import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export type V = [number, number, number]
export const v = (p: V) => new T.Vector3(...p)
export const axis = new T.Vector3(0, 1, 0)
const cached = new Map<string, T.BufferGeometry>()
function shape(key: string, produce: () => T.BufferGeometry) {
  let s = cached.get(key)
  if (!s) {
    s = produce()
    cached.set(key, s)
  }
  return s
}
export const matte = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.76,
  side: T.DoubleSide,
})
export const enamel = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.38,
  metalness: 0.14,
  side: T.DoubleSide,
})

export function node(parent: T.Object3D, name: string, at: V = [0, 0, 0]) {
  const g = new T.Group()
  g.name = name
  g.position.set(...at)
  parent.add(g)
  return g
}

// Bake transforms and vertex paint into a single indexed batch per moving assembly.
export class Batch {
  private points: number[] = []
  private normals: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private joints: number[] = []
  private weights: number[] = []
  // Only character surfaces opt in to atlas coordinates. Primitive UVs on
  // wheels and trim should not be copied into a character's texture.
  private mapped: { start: number; source: T.BufferAttribute }[] = []
  // A face patch records offsets before this batch is merged into its final mesh.
  get vertexCount() {
    return this.points.length / 3
  }
  afterMesh?: (mesh: T.Mesh) => void
  bones: T.Bone[] = []
  private id = -1
  bone(name: string) {
    this.id = this.bones.length
    const bone = new T.Bone()
    bone.name = name
    this.bones.push(bone)
    return bone
  }
  // Swap only the vertices in the affected joint. A whole-body morph target
  // would duplicate every face and garment even when only a fist closes.
  poseVariant(draw: (target: Batch, alternate: boolean) => void) {
    const start = this.points.length
    draw(this, false)
    const end = this.points.length
    const original = [this.points.slice(start, end), this.normals.slice(start, end)]
    let alternate: number[][] | undefined
    let active = false
    return (mesh: T.Mesh, next: boolean) => {
      if (active === next) return
      if (!alternate) {
        const temp = new Batch()
        draw(temp, true)
        if (temp.points.length !== end - start) throw Error('Joint topology mismatch')
        alternate = [temp.points, temp.normals]
      }
      const attrs = mesh.geometry.attributes
      const src = next ? alternate : original
      for (const [i, attr] of [attrs.position, attrs.normal].entries()) {
        if (!(attr instanceof T.BufferAttribute)) continue
        attr.set(src[i], start)
        attr.addUpdateRange(start, end - start)
        attr.needsUpdate = true
      }
      active = next
    }
  }
  private vertex(p: T.Vector3, n: T.Vector3, c: T.Color) {
    this.points.push(p.x, p.y, p.z)
    this.normals.push(n.x, n.y, n.z)
    this.colors.push(c.r, c.g, c.b)
    if (this.id >= 0) {
      this.joints.push(this.id, 0, 0, 0)
      this.weights.push(1, 0, 0, 0)
    }
  }
  private add(g: T.BufferGeometry, c: number, p: V, s: V, rot?: V | T.Quaternion) {
    const q =
      rot instanceof T.Quaternion
        ? rot
        : new T.Quaternion().setFromEuler(new T.Euler(...(rot ?? [0, 0, 0])))
    const m = new T.Matrix4().compose(v(p), q, v(s))
    const nm = new T.Matrix3().getNormalMatrix(m)
    const color = new T.Color(c),
      base = this.points.length / 3
    const texture = g.getAttribute('portraitUV')
    if (texture instanceof T.BufferAttribute) this.mapped.push({ start: base * 2, source: texture })
    const pt = new T.Vector3(),
      norm = new T.Vector3()
    const pos = g.getAttribute('position'),
      normal = g.getAttribute('normal'),
      shade = g.getAttribute('color'),
      tint = shade && new T.Color()
    for (let i = 0; i < pos.count; i++)
      this.vertex(
        pt.fromBufferAttribute(pos, i).applyMatrix4(m),
        norm.fromBufferAttribute(normal, i).applyNormalMatrix(nm),
        tint ? tint.fromBufferAttribute(shade, i).multiply(color) : color,
      )
    const ix = g.getIndex()
    if (ix) for (let i = 0; i < ix.count; i++) this.indices.push(base + ix.getX(i))
    else for (let i = 0; i < pos.count; i++) this.indices.push(base + i)
  }
  surface(g: T.BufferGeometry, c: number) {
    this.add(g, c, [0, 0, 0], [1, 1, 1])
  }
  box(c: number, p: V, s: V, rot?: V, r = 0) {
    const g = r
      ? shape('round' + r, () => new RoundedBoxGeometry(1, 1, 1, 1, r))
      : shape('box', () => new T.BoxGeometry())
    this.add(g, c, p, s, rot)
  }
  oval(c: number, p: V, s: V, rot?: V, quality = 10) {
    this.add(
      shape('s' + quality, () => new T.SphereGeometry(1, quality, Math.max(4, quality / 2))),
      c,
      p,
      s,
      rot,
    )
  }
  rod(c: number, a: V, b: V, r: number, r2 = r, n = 8) {
    const start = v(a),
      end = v(b),
      d = end.clone().sub(start)
    const len = d.length()
    if (len < 1e-6) return
    const q = new T.Quaternion().setFromUnitVectors(axis, d.normalize())
    const g = shape('c' + n + '|' + r2 / r, () => new T.CylinderGeometry(r2 / r, 1, 1, n))
    this.add(g, c, start.lerp(end, 0.5).toArray(), [r, len, r], q)
  }
  chain(c: number, p: V[], r: number, n = 8) {
    for (let i = 1; i < p.length; i++) this.rod(c, p[i - 1], p[i], r, r, n)
  }
  ring(
    c: number,
    p: V,
    r: number,
    t: number,
    rot: V = [0, Math.PI / 2, 0],
    n = 32,
    m = 6,
    arc = Math.PI * 2,
  ) {
    const key = ['t', r, t, n, m, arc].join(':')
    this.add(
      shape(key, () => new T.TorusGeometry(r, t, m, n, arc)),
      c,
      p,
      [1, 1, 1],
      rot,
    )
  }
  panel(c: number, ...points: V[]) {
    const base = this.points.length / 3,
      a = v(points[0])
    const normal = v(points[1]).sub(a).cross(v(points[2]).sub(a)).normalize()
    for (const p of points) this.vertex(v(p), normal, new T.Color(c))
    for (let i = 2; i < points.length; i++) this.indices.push(base, base + i - 1, base + i)
  }
  mesh(parent: T.Object3D, material: T.Material = matte, name = '细节') {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.points, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3))
    if (this.mapped.length) {
      const uv = new Float32Array((this.points.length * 2) / 3)
      for (const { start, source } of this.mapped) uv.set(source.array, start)
      g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    }
    g.setIndex(this.indices)
    let mesh: T.Mesh
    if (this.bones.length) {
      g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.joints, 4))
      g.setAttribute('skinWeight', new T.Float32BufferAttribute(this.weights, 4))
      const obj = new T.SkinnedMesh(g, material)
      for (const b of this.bones) obj.add(b)
      obj.bind(new T.Skeleton(this.bones))
      obj.boundingSphere = new T.Sphere(new T.Vector3(0, 0.86, 0), 1.52)
      mesh = obj
    } else mesh = new T.Mesh(g, material)
    mesh.name = name
    mesh.receiveShadow = true
    mesh.castShadow = true
    parent.add(mesh)
    this.afterMesh?.(mesh)
    return mesh
  }
}
export function contact(root: T.Group, x: number, z: number, rx: number, rz: number) {
  const g = new T.CircleGeometry(1, 24)
  const colors = []
  for (let i = 0; i < g.getAttribute('position').count; i++)
    colors.push(0.01, 0.015, 0.018, i === 0 ? 0.56 : 0)
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
  const shadow = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(x, 0.012, z)
  shadow.scale.set(rx, rz, 1)
  root.add(shadow)
  return shadow
}
