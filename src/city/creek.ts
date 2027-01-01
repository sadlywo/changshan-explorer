import * as T from 'three'
import { Batch, block } from '../world/batch'
import { rng, leaves, light, sign } from '../world/materials'
import { tree } from './landmarkGreen'
import type { Pose } from '../save/game'
import { local } from './network'

// Only the fictional map has this straight reach and these two planted banks.
export function creekBanks(town: T.Group, p: Pose) {
  const g = new T.Group(),
    b = new Batch(g),
    r = rng(15860)
  b.place(p.x, 0, p.z, p.a)
  const rock = ['#797268', '#776255', '#998273', '#5d5d51', '#866351']
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) {
      const u = e * 4.95,
        v = 32 * s
      const q = local(p.x, p.z, p.a, u, v)
      block(q.x, q.z, 0.55, 0.55, 3.2, p.a)
      b.box(u, 0.18, v, 0.69, 0.36, 0.69, rock[0])
      b.pole(u, 1.48, v, 0.14, 2.57, '#513a2c')
      b.box(u, 2.744, v, 0.49, 0.12, 0.49, '#3e3932')
      b.box(u, 2.99, v, 0.36, 0.44, 0.36, light)
      for (const i of [-1, 1])
        for (const j of [-1, 1])
          b.box(u + i * 0.174, 2.98, v + j * 0.174, 0.036, 0.431, 0.036, '#564133')
      b.box(u, 3.26, v, 0.58, 0.116, 0.58, '#403c33')
      b.box(u, 3.36, v, 0.386, 0.089, 0.386, '#504035')
      for (let i = 0; i < 12; i++) {
        const x = e * (8 + r() * 30),
          z = s * (30 + r() * 23)
        const q = local(p.x, p.z, p.a, x, z)
        tree(b, x, z, 6.25 + r() * 6.7, 712 * i + 17 * s + e)
        block(q.x, q.z, 0.368, 0.368, 4, p.a)
      }
    }
    // Broken rock at the waterline with vines growing out of the upper joints.
    for (let i = 0; i < 122; i++) {
      const x = -61 + i * 0.83
      if (Math.abs(x) < 4.26) continue
      for (let j = 0; j < 4; j++) {
        const z = 23.54 - r() * (3.54 - j * 0.78)
        b.sphere(
          x + r() * 0.51,
          -6.73 + j * 0.486,
          s * z,
          1 + r() * 1.72,
          0.666 + r() * 1.196,
          1.12 + r() * 2.15,
          rock[Math.floor(r() * 5)],
        )
        const tint = j % 3 ? '#445e32' : '#708345'
        b.panel(
          x + r() * 0.7,
          -r() * 1.56,
          s * (23.25 + r() * 0.34),
          1.16 + r() * 0.86,
          1.85 + r() * 1.27,
          leaves,
          s > 0 ? Math.PI : 0,
          0.053,
          tint,
        )
        b.panel(
          x + r() * 0.7,
          0.32,
          s * (24.2 + r() * 0.76),
          1.38,
          0.72,
          leaves,
          r() * 3.142,
          -0.603,
          tint,
        )
      }
      b.box(x, -0.127, 23.78 * s, 0.809, 0.51, 0.53, rock[2])
      b.sphere(x, 0.154, 25.22 * s, 1.3, 0.739 + r() * 0.72, 1.27, '#4f6f3b')
    }
  }
  b.box(-4.34, 0.789, 34, 1.486, 1.446, 0.446, '#74685b')
  b.box(-4.34, 1.565, 34, 1.551, 0.13, 0.5, '#817360')
  b.panel(
    -4.34,
    0.89,
    34.232,
    1.281,
    0.905,
    sign('傥溪桥', '#4e4a42', '#ebdcc2', 1.4, 'bold', '明 川 桥'),
  )
  const q = local(p.x, p.z, p.a, -4.34, 34)
  block(q.x, q.z, 1.55, 0.5, 1.65, p.a)
  b.finish()
  town.add(g)
}
