import * as T from 'three'
import { canvas, rng } from '../world/materials'
import type { Network } from './network'

// Local emitters stay attached to the pot, including upstairs and across editions.
// Use one mesh for all the wisps currently in view.
export function steamVents(town: T.Group, net: Network) {
  const fog = canvas(128, 128, (g) => {
    const r = rng(917)
    for (let j = 0; j < 29; j++) {
      const x = 43 + r() * 43,
        y = 31 + r() * 66,
        w = 12 + 17 * r()
      const falloff = g.createRadialGradient(x, y, 0, x, y, w)
      falloff.addColorStop(0, '#fff8e720')
      falloff.addColorStop(1, '#fff8e700')
      g.fillStyle = falloff
      g.fillRect(0, 0, 128, 128)
    }
  })
  const mat = new T.MeshBasicMaterial({
    map: fog,
    transparent: true,
    depthWrite: false,
    opacity: 0.39,
    side: T.DoubleSide,
  })
  const vents: { x: number; y: number; z: number; scale: number }[] = []
  function attach(key: string, u: number, y: number, v: number, scale: number) {
    const p = net.sites[key]
    if (!p) return
    const c = Math.cos(p.a),
      s = Math.sin(p.a)
    vents.push({ x: p.x + u * c + v * s, y, z: p.z - u * s + v * c, scale })
  }
  attach('steam', -2.262, 1.527, 2.731, 1)
  attach('steam', -1.546, 1.272, -0.638, 0.623)
  for (const x of [-3.413, 3.413])
    for (const z of [2.931, -0.277]) attach('riverPot', x, 1.249, z, 0.534)
  for (const z of [2.067, 3.352]) attach('laneSnack', -2.664, 1.246, z, 0.653)
  attach('ximen', -0.83, 1.144, 4.335, 0.439)
  attach('longmen', 1.111, 1.188, -1.721, 0.494)
  for (const v of [-3.493, 0.139, 3.799]) attach('mall', 20.13, 10.042, v, 0.373)
  const cloud = new T.InstancedMesh(new T.PlaneGeometry(1, 1), mat, vents.length * 12)
  cloud.frustumCulled = false
  cloud.renderOrder = 3
  town.add(cloud)
  const obj = new T.Object3D()
  return (t: number, px: number, pz: number) => {
    let n = 0
    for (const v of vents) {
      const dx = px - v.x,
        dz = pz - v.z
      if (dx * dx + dz * dz > 27 ** 2) continue
      for (let j = 0; j < 12; j++) {
        const f = (t * 0.533 + j * 0.381966) % 1.0,
          a = j * 2.4 + t * 0.73
        const w = Math.sin(Math.PI * f) * (0.38 + 0.79 * f) * v.scale
        obj.scale.set(w, w * 1.39, 1)
        obj.position.set(
          v.x + (0.095 * Math.sin(a) + 0.176 * f * f) * v.scale,
          v.y + v.scale * (0.048 + 0.854 * f),
          v.z + 0.129 * Math.cos(a) * v.scale,
        )
        obj.rotation.set(0, j * 1.952, 0.29 * Math.sin(a + f))
        obj.updateMatrix()
        cloud.setMatrixAt(n++, obj.matrix)
      }
    }
    cloud.visible = n > 0
    cloud.count = n
    if (n) cloud.instanceMatrix.needsUpdate = true
  }
}
