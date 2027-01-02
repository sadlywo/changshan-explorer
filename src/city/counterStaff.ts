import * as T from 'three'
import { diners } from './diningLife'
import { rig } from '../vehicles/person'
import { contact } from '../vehicles/geometry'
import { local, type Network } from './network'

const hatShape = new T.CylinderGeometry(0.104, 0.101, 0.124, 24)
const vermilion = new T.MeshStandardMaterial({ color: '#b52412', roughness: 0.91 })
const bill = new T.SphereGeometry(1, 20, 8)
const cotton = new T.MeshStandardMaterial({ color: '#f4eee0', roughness: 0.98 })
// Standing characters have fixed foot contacts. Only their attention, hands and
// upper bodies follow the player, so the solid footprint stays behind the desk.
export function counterStaff(town: T.Group, net: Network) {
  function station(
    id: 'citrus' | 'library' | 'aifei' | 'kitchen' | 'market',
    u: number,
    v: number,
    turn: number,
    seed: number,
    site = net.sites[id],
  ) {
    if (!site) return () => {}
    const p = local(site.x, site.z, site.a, u, v),
      yaw = p.a + turn
    const c = Math.cos(yaw),
      s = Math.sin(yaw)
    const seated = site === net.sites.ximen && u > -2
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
        person = rig(
          seed,
          site === net.sites.mall && v > 0
            ? 'commuter'
            : seated
              ? 'commuter'
              : site === net.sites.longmen
                ? 'resident'
                : fruit || id === 'aifei' || id === 'kitchen'
                  ? 'clerk'
                  : 'resident',
        )
        if (id === 'kitchen' && site === net.eateries.find((e) => e.key === 'dazhong')) {
          const cap = new T.Mesh(hatShape, cotton)
          cap.scale.z = 1.17
          cap.position.set(0, 0.191, 0.012)
          person.root.getObjectByName('head')?.add(cap)
        }
        if (seated) {
          const brim = new T.Mesh(bill, vermilion),
            cap = new T.Mesh(bill, vermilion)
          cap.scale.set(0.114, 0.081, 0.13)
          cap.position.set(0, 0.129, 0.007)
          brim.scale.set(0.103, 0.012, 0.103)
          brim.position.set(0, 0.107, -0.098)
          person.root.getObjectByName('head')?.add(cap, brim)
        }
        person.root.position.set(
          p.x,
          site === net.sites.mall ? (v > 0 ? 0.234 : 9.18) : net.y(p.x, p.z),
          p.z,
        )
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
        [0, (seated ? 0.598 : 0.875) + 0.003 * Math.sin(t * 2.126), 0],
        0.054 - 0.039 * wave,
        focus,
        (i) => {
          const raise = i === 1 ? wave : 0
          const y = (seated ? 0.959 : 1.041) + 0.058 * motion + 0.371 * raise
          return [
            [i * 0.104, 0.08, (seated ? -0.415 : 0) + i * 0.029],
            [i * (0.167 + 0.03 * motion + 0.072 * raise), y, -0.369 - 0.051 * motion + 0.153 * raise],
            0,
          ]
        },
        t,
        0.122 * focus,
      )
    }
  }
  const tables = diners(town, net)
  const buyers = [
    station('kitchen', -0.881, 2.316, Math.PI + 0.412, 175, net.sites.ximen),
    station('kitchen', -5.55, -2.466, Math.PI, 143, net.sites.ximen),
    station('kitchen', -0.413, -2.927, Math.PI, 218, net.sites.longmen),
    station('kitchen', -2.52, 1.253, Math.PI, 97, net.sites.mall),
    station('kitchen', 2.39, 1.253, Math.PI, 206, net.sites.mall),
    station('kitchen', 19.51, -6.759, 0, 217, net.sites.mall),
    station('kitchen', 0, -1.902, Math.PI, 168, net.sites.steam),
    station('market', 0, -3.596, Math.PI, 182, net.sites.riverPot),
    station('kitchen', 0, -1.902, Math.PI, 155, net.sites.laneSnack),
    station('kitchen', 1.016, -3.561, Math.PI, 231, net.sites.eastBites),
    station('market', 0.198, 1.611, Math.PI, 236, net.sites.eastStay),
    station('market', -2.924, 4.48, Math.PI / 2, 85, net.sites.youxiang),
    station('market', 2.924, 9.018, -Math.PI / 2, 116, net.sites.youxiang),
    station('market', -2.989, 3.24, Math.PI / 2 + 0.28, 72, net.sites.youxiang),
    station('market', 3.043, 8.216, -Math.PI / 2 - 0.45, 47, net.sites.youxiang),
  ]
  const cooks = net.eateries.map((e, i) => station('kitchen', -0.1, -3.21, Math.PI, 123 + i * 7, e))
  const desk = station('aifei', 9.833, 1.996, Math.PI / 2, 87)
  const fruit = station('citrus', -1.034, -5.582, Math.PI, 43)
  const books = station('library', 3.296, -7.041, Math.PI / 2, 55)
  return (t: number, dt: number, p: { x: number; z: number }) => {
    fruit(t, dt, p)
    books(t, dt, p)
    desk(t, dt, p)
    for (const cook of cooks) cook(t, dt, p)
    for (const buyer of buyers) buyer(t, dt, p)
    tables(t, p.x, p.z)
  }
}
