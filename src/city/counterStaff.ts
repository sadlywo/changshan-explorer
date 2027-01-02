import * as T from 'three'
import { rig } from '../vehicles/person'
import { contact } from '../vehicles/geometry'
import { local, type Network } from './network'

// Standing characters have fixed foot contacts. Only their attention, hands and
// upper bodies follow the player, so the solid footprint stays behind the desk.
export function counterStaff(town: T.Group, net: Network) {
  function station(
    id: 'citrus' | 'library' | 'aifei',
    u: number,
    v: number,
    turn: number,
    seed: number,
  ) {
    const site = net.sites[id]
    if (!site) return () => {}
    const p = local(site.x, site.z, site.a, u, v),
      yaw = p.a + turn
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const fruit = id === 'citrus'
    let person: ReturnType<typeof rig> | undefined
    let focus = 0,
      near = false,
      greeted = -100
    return (t: number, dt: number, player: { x: number; z: number }) => {
      const x = player.x - p.x,
        z = player.z - p.z,
        dist = Math.hypot(x, z)
      if (dist > 36) {
        if (person) person.root.visible = false
        near = false
        return
      }
      if (!person) {
        person = rig(seed, fruit || id === 'aifei' ? 'clerk' : 'resident')
        person.root.position.set(p.x, net.y(p.x, p.z), p.z)
        person.root.rotation.y = yaw
        contact(person.root, 0, 0, 0.38, 0.34)
        town.add(person.root)
      }
      person.root.visible = true
      const depth = -x * s - z * c
      const target =
        depth > 0.25 && dist < 6 ? Math.atan2(z * s - x * c, depth) : 0.131 * Math.sin(0.623 * t + seed)
      focus = T.MathUtils.damp(focus, T.MathUtils.clamp(target, -0.58, 0.58), 5.9, dt)
      if (!near && depth > 0.5 && dist < 3.1) {
        if (t - greeted > 4.3) greeted = t
        near = true
      }
      if (dist > 3.84) near = false
      const wave = Math.sin(Math.PI * T.MathUtils.clamp((t - greeted) / 1.45, 0, 1)) ** 2
      const motion = 0.5 + 0.5 * Math.sin(t * 1.744 + seed)
      person.pose(
        [0, 0.875 + 0.003 * Math.sin(t * 2.126), 0],
        0.054 - 0.039 * wave,
        focus,
        (i) => {
          const raise = i === 1 ? wave : 0
          const y = 1.041 + 0.058 * motion + 0.371 * raise
          return [
            [i * 0.104, 0.08, i * 0.029],
            [i * (0.167 + 0.03 * motion + 0.072 * raise), y, -0.369 - 0.051 * motion + 0.153 * raise],
            0,
          ]
        },
        t,
        0.122 * focus,
      )
    }
  }
  const desk = station('aifei', 9.833, 1.996, Math.PI / 2, 87)
  const fruit = station('citrus', -1.034, -5.582, Math.PI, 43)
  const books = station('library', 3.296, -7.041, Math.PI / 2, 55)
  return (t: number, dt: number, p: { x: number; z: number }) => {
    fruit(t, dt, p)
    books(t, dt, p)
    desk(t, dt, p)
  }
}
