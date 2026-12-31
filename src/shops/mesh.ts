import * as T from 'three'

export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const tau = Math.PI * 2
const up = v(0, 1)
const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78 })
const steel = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.39 })
const warm = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
const cube = new T.BoxGeometry()
const ball = new T.SphereGeometry(1, 10, 7)
const detail = new T.SphereGeometry(1, 20, 14)
const segment = new T.CylinderGeometry(1, 1, 1, 8)

// Bake each rigid assembly once. Colour, normals and indices share a single draw.
export class Draft {
  private xyz: number[] = []
  private rgb: number[] = []
  private norm: number[] = []
  private triangles: number[] = []
  add(g: T.BufferGeometry, c: string, pos: T.Vector3, scale = v(1, 1, 1), q = new T.Quaternion()) {
    const shift = this.xyz.length / 3
    const col = new T.Color(c)
    const p = g.getAttribute('position'),
      n = g.getAttribute('normal')
    const a = v(),
      b = v()
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i).multiply(scale).applyQuaternion(q).add(pos)
      b.fromBufferAttribute(n, i).divide(scale).normalize().applyQuaternion(q)
      this.xyz.push(a.x, a.y, a.z)
      this.norm.push(b.x, b.y, b.z)
      // Slight bounce from above and contact darkening under ledges.
      const s = 0.91 + b.y * 0.09
      this.rgb.push(col.r * s, col.g * s, col.b * s)
    }
    const index = g.getIndex()
    if (index) for (let i = 0; i < index.count; i++) this.triangles.push(shift + index.getX(i))
    else for (let i = 0; i < p.count; i++) this.triangles.push(shift + i)
  }
  box(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ax = 0,
    ay = 0,
    az = 0,
  ) {
    this.add(cube, c, v(x, y, z), v(w, h, d), new T.Quaternion().setFromEuler(new T.Euler(ax, ay, az)))
  }
  oval(c: string, x: number, y: number, z: number, rx: number, ry = rx, rz = rx, fine = false) {
    this.add(fine ? detail : ball, c, v(x, y, z), v(rx, ry, rz))
  }
  tube(
    c: string,
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    top = r,
    zScale = 1,
    steps = 24,
  ) {
    this.add(new T.CylinderGeometry(top, r, h, steps), c, v(x, y, z), v(1, 1, zScale))
  }
  ring(c: string, x: number, y: number, z: number, r: number, t: number, ax = Math.PI / 2) {
    this.add(
      new T.TorusGeometry(r, t, 6, 28),
      c,
      v(x, y, z),
      undefined,
      new T.Quaternion().setFromAxisAngle(v(1), ax),
    )
  }
  rod(c: string, a: T.Vector3, b: T.Vector3, r: number) {
    const axis = b.clone().sub(a)
    this.add(
      segment,
      c,
      a.clone().lerp(b, 0.5),
      v(r, axis.length(), r),
      new T.Quaternion().setFromUnitVectors(up, axis.normalize()),
    )
  }
  mount(parent: T.Object3D, name: string, surface: 'matte' | 'steel' | 'lit' = 'matte') {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.norm, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3))
    g.setIndex(this.triangles)
    const mesh = new T.Mesh(g, surface === 'steel' ? steel : surface === 'lit' ? warm : mat)
    mesh.name = name
    mesh.castShadow = mesh.receiveShadow = surface !== 'lit'
    parent.add(mesh)
    return mesh
  }
}

export function placard(parent: T.Group, bun: boolean) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 512
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#fff4d6'
  ctx.fillRect(0, 0, 512, 512)
  ctx.lineWidth = 6
  ctx.strokeStyle = '#b33b25'
  ctx.strokeRect(13, 13, 486, 486)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = '#992a1b'
  ctx.font = 'bold 114px "STKaiti", "KaiTi", serif'
  ctx.fillText(bun ? '辣包子' : '夹  饼', 256, 121)
  ctx.fillStyle = '#372f28'
  ctx.font = 'bold 63px "Microsoft YaHei",sans-serif'
  ctx.fillText(bun ? '鲜肉包  同价' : '油炸粿·臭豆腐', 256, 237)
  ctx.font = 'bold 132px "STKaiti","KaiTi",serif'
  ctx.fillStyle = '#a92e19'
  ctx.fillText(bun ? '2 元' : '6 元', 256, 388)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  const sign = new T.Mesh(new T.PlaneGeometry(0.47, 0.47), new T.MeshStandardMaterial({ map }))
  sign.position.set(1.125, 1.211, 0.409)
  sign.rotation.x = -0.14
  sign.name = 'priceCard'
  parent.add(sign)
}
