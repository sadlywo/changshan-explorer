import * as T from 'three'
import { Batch, type V } from './geometry'

const cloth = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.78 })
const palette = [0x276c70, 0xad4435, 0x63869f, 0x736192, 0xd5a34d, 0x243654]
// The pivot is the palm. No detached prop when the shoulder rises or turns.
export function umbrella(root: T.Group, seed: number) {
  const b = new Batch(),
    metal = 0x453d3a,
    color = palette[seed % palette.length]
  b.rod(metal, [0, -0.068, 0], [0, 1.001, 0], 0.008)
  b.rod(0x634533, [0, -0.139, 0], [0, 0.077, 0], 0.018)
  const top: V = [0, 0.971, 0]
  const point = (a: number, r: number, y: number): V => [Math.sin(a) * r, y, Math.cos(a) * r]
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4,
      lo = point(a, 0.644, 0.68),
      mid = point(a, 0.347, 0.912)
    b.rod(metal, [0, 0.72, 0], mid, 0.0045)
    b.rod(metal, top, mid, 0.004)
    b.rod(metal, mid, lo, 0.004)
    b.oval(metal, lo, [0.009, 0.016, 0.009], undefined, 6)
    for (let i = 0; i < 4; i++) {
      const segment = (k: number) => {
        const angle = a + (k * Math.PI) / 16,
          f = Math.sin((Math.PI * k) / 4)
        return [
          point(angle, 0.347 - 0.009 * f, 0.916 + 0.012 * f),
          point(angle, 0.644 - 0.032 * f, 0.685 + 0.038 * f),
        ]
      }
      const [p, q] = segment(i),
        [u, v] = segment(i + 1)
      const c = j % 2 || seed % 3 !== 0 ? color : 0xd3c9b3
      b.panel(c, top, p, u)
      b.panel(c, p, q, v, u)
      b.rod(0xe1d6b5, q, v, 0.004, 0.004, 4)
    }
  }
  const mesh = b.mesh(root, cloth, '折骨伞')
  mesh.rotation.set(0.17, seed, 0.155, 'ZXY')
  return mesh
}
