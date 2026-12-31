import * as T from 'three'
import { paint, shade } from './materials'
const cube = new T.BoxGeometry(),
  round = new T.CylinderGeometry(0.5, 0.5, 1, 12),
  quad = new T.PlaneGeometry(),
  ball = new T.IcosahedronGeometry(0.5, 1)
type Mat = T.Material | string
type Row = [T.Matrix4, T.Color]
const temp = new T.Object3D(),
  white = new T.Color(1, 1, 1),
  flat = paint('white')
export class Batch {
  bins = new Map<string, { geo: T.BufferGeometry; mat: T.Material; rows: Row[]; shadow: boolean }>()
  parent = new T.Matrix4()
  constructor(public group: T.Group) {}
  place(x: number, y: number, z: number, a = 0) {
    this.parent.makeRotationY(a).setPosition(x, y, z)
  }
  add(
    geo: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: Mat,
    rx = 0,
    ry = 0,
    rz = 0,
    c?: T.Color,
    shadow = true,
  ) {
    temp.position.set(x, y, z)
    temp.rotation.set(rx, ry, rz, 'YXZ')
    temp.scale.set(w, h, d)
    temp.updateMatrix()
    const matrix = temp.matrix.clone().premultiply(this.parent)
    const mat = typeof m === 'string' ? flat : m
    const id =
      geo.id +
      '/' +
      mat.id +
      '/' +
      shadow +
      '/' +
      Math.floor((matrix.elements[12] + 64) / 128) +
      '/' +
      Math.floor((matrix.elements[14] + 64) / 128)
    if (!this.bins.has(id)) this.bins.set(id, { geo, mat, rows: [], shadow })
    this.bins.get(id)!.rows.push([matrix, c || (typeof m === 'string' ? new T.Color(m) : white)])
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: Mat,
    rx = 0,
    ry = 0,
    rz = 0,
    tint?: string,
  ) {
    this.add(cube, x, y, z, w, h, d, m, rx, ry, rz, tint ? new T.Color(tint) : undefined)
  }
  pole(x: number, y: number, z: number, w: number, h: number, m: Mat, rx = 0, rz = 0) {
    this.add(round, x, y, z, w, h, w, m, rx, 0, rz)
  }
  sphere(x: number, y: number, z: number, w: number, h: number, d: number, m: Mat) {
    this.add(ball, x, y, z, w, h, d, m)
  }
  panel(x: number, y: number, z: number, w: number, h: number, m: Mat, a = 0, rx = 0, tint?: string) {
    this.add(quad, x, y, z, w, h, 1, m, rx, a, 0, tint ? new T.Color(tint) : undefined, false)
  }
  ground(x: number, y: number, z: number, w: number, d: number, m: Mat, tile = 0, ry = 0) {
    if (!tile) {
      this.panel(x, y, z, w, d, m, ry, -Math.PI / 2)
      return
    }
    const geo = new T.PlaneGeometry(w, d),
      uv = geo.getAttribute('uv')
    for (let i = 0; i < 4; i++) uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * d) / tile)
    this.add(geo, x, y, z, 1, 1, 1, m, -Math.PI / 2, ry, 0, undefined, false)
  }
  ao(x: number, z: number, w: number, d: number, y = 0.121) {
    this.ground(x, y, z, w, d, shade)
  }
  finish() {
    for (const { geo, mat, rows, shadow } of this.bins.values()) {
      let obj = new T.InstancedMesh(geo, mat, rows.length)
      rows.forEach(([mat, c], i) => {
        obj.setMatrixAt(i, mat)
        obj.setColorAt(i, c)
      })
      obj.castShadow = shadow
      obj.receiveShadow = mat !== shade
      obj.computeBoundingSphere()
      this.group.add(obj)
    }
    this.bins.clear()
  }
}
export type Barrier = { x: number; z: number; w: number; d: number; h: number; angle: number }
export const barriers: Barrier[] = []
export function block(x: number, z: number, w: number, d: number, h = 3, angle = 0) {
  barriers.push({ x, z, w, d, h, angle })
}
