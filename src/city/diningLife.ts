import * as T from 'three'
import { rig } from '../vehicles/person'
import { local, type Network } from './network'

// Diners stay within the occupied chair footprints. Their hands lift from the
// edge of the table, leaving the aisle clear. No character copies a photographed person.
export function diners(town: T.Group, net: Network) {
  const seats = net.eateries.flatMap((e, index) => {
    if (e.key === 'duoyuan') return []
    const table = e.key === 'tiantian' || e.key === 'chungeng' ? 0.14 : 3.07
    return [-1, 1].map((side) => {
      const p = local(e.x, e.z, e.a, -3.504, table + side * 0.708)
      const seed = 205 + index * 5 + side
      let human: ReturnType<typeof rig> | undefined
      return (t: number, x: number, z: number) => {
        if ((x - p.x) ** 2 + (z - p.z) ** 2 > 20 ** 2) {
          if (human) human.root.visible = false
          return
        }
        if (!human) {
          human = rig(seed, seed % 4 === 0 ? 'elder' : seed % 3 === 0 ? 'commuter' : 'resident')
          human.root.position.set(p.x, 0.174, p.z)
          human.root.rotation.y = p.a + (side < 0 ? Math.PI : 0)
          town.add(human.root)
        }
        human.root.visible = true
        const phase = t * 1.171 + seed,
          gesture = Math.max(0, Math.sin(phase)) ** 3
        human.pose(
          [0, 0.565, 0],
          0.126 + 0.041 * Math.sin(phase * 0.87),
          0.163 * Math.cos(phase * 0.6),
          (s) => [
            [0.109 * s, 0.084, -0.376 + 0.032 * s],
            [
              s * (0.171 - 0.075 * gesture),
              0.889 + (s < 0 ? 0.164 * gesture : 0.016),
              -0.362 + 0.096 * gesture,
            ],
            0,
          ],
          t,
        )
      }
    })
  })
  return (t: number, x: number, z: number) => {
    for (const person of seats) person(t, x, z)
  }
}
