import * as T from 'three'
import { rig } from '../vehicles/person'
import { block } from '../world/batch'
import { departmentLayout } from './departmentFloor'
import { trader } from './oldRecord'
import { local, type Network } from './network'
type Activity = 'tea' | 'repair' | 'client' | 'cut' | 'serve' | 'browse'
type Spot = [number, number, number, Activity]
const half = Math.PI / 2
// Coordinates match the installed furniture. Aisles and entrance photography
// positions stay clear of standing people. The stools have their own colliders.
function places(shop: number, w: number, d: number, h: number): Spot[] {
  switch (shop) {
    case 0:
      return [[w / 2 - 0.81, -0.53, half, 'client']]
    case 7:
    case 26:
    case 28:
      return [[-w * 0.225, -2.13, Math.PI, 'repair']]
    case 1:
    case 20:
    case 25:
      return [[-w * 0.259, -1.08, Math.PI, 'tea']]
    case 3:
      return [
        [w * 0.236, -d / 2 + 1.667, 0, 'client'],
        [w * 0.236 - 0.779, -d / 2 + 1.737, -half, 'cut'],
      ]
    case 22:
      return [
        [-w / 2 + 1.89, -0.9 - d * 0.175, half, 'client'],
        [-w / 2 + 2.28, -0.133 - d * 0.175, 0.498, 'cut'],
      ]
    case 4:
    case 23:
      return [[w * 0.22, -d / 2 + 1.25, 0, 'browse']]
    case 8:
      if (departmentLayout(w, d, h)) return [[w * 0.214, -1.48, Math.PI, 'serve']]
      return [[w * 0.214, -d * 0.243 - 0.775, Math.PI, 'serve']]
    case 2:
      return [[-w * 0.271, -1.915, Math.PI, 'serve']]
    case 21:
      return [[w * 0.27 + 0.814, -0.33, half, 'serve']]
    case 5:
      return [[w * 0.256 - 0.809, 0, -half, 'serve']]
    case 29:
      return [[0.95, -3.05, Math.PI, 'serve']]
    case 24:
      return [[w * 0.256, -1.82, Math.PI, 'serve']]
    default:
      return [[w * 0.22, -1.198, Math.PI, 'serve']]
  }
}
function person(activity: Activity, seed: number) {
  const sitting = ['tea', 'client', 'repair'].includes(activity)
  const worker = rig(seed, activity === 'serve' ? 'clerk' : seed % 5 === 2 ? 'elder' : 'visitor')
  function pose(t: number) {
    const slow = Math.sin(0.624 * t + seed),
      phase = Math.sin(1.45 * t + seed)
    const sip = Math.max(0, Math.sin(t * 0.82 + seed)) ** 2
    const cut = activity === 'cut',
      reading = activity === 'browse',
      repair = activity === 'repair'
    const lean = (repair ? 0.19 : cut ? 0.098 : 0.032) + 0.018 * slow
    worker.pose(
      [0, sitting ? (activity === 'client' ? 0.717 : 0.583) : 0.891, 0],
      lean,
      0.161 * slow,
      (i) => {
        const foot = sitting ? -0.391 : -0.041 * i
        let y = 1.105 + 0.017 * phase,
          reach = 0.371 + i * 0.04 * slow
        if (cut) {
          y = 1.438 + 0.038 * Math.sin(6 * t + i)
          reach = 0.588 + 0.047 * phase
        }
        if (repair) {
          y = 0.966 + 0.014 * Math.sin(t * 5 + i)
          reach = 0.531 - 0.031 * i * phase
        }
        if (activity === 'client') {
          y = 0.817
          reach = 0.242
        }
        if (activity === 'tea') {
          y = 0.936 + (i === 1 ? 0.237 * sip : 0)
          reach = 0.426 - (i === 1 ? 0.208 * sip : 0)
        }
        if (reading) {
          y = i < 0 ? 0.812 : 1.31 + 0.162 * phase
          reach = i < 0 ? 0.111 : 0.546
        }
        return [[i * 0.109, 0.086, foot], [i * (cut ? 0.106 : 0.155), y, -reach], 0]
      },
      t + seed,
      0.022 * phase,
    )
  }
  return { root: worker.root, pose }
}
export function shopLife(town: T.Group, net: Network) {
  const jobs: ((x: number, z: number, t: number) => void)[] = []
  let index = 0
  for (const [lot, slot] of net.shopRooms) {
    const [x, z, a, w, d, h, , street] = lot,
      shop = trader(slot, w, street)
    for (const [u, v, heading, activity] of places(shop, w, d, h)) {
      const p = local(x, z, a, u, v),
        seed = 49 + index++ * 13
      if (['serve', 'cut', 'browse'].includes(activity)) block(p.x, p.z, 0.459, 0.42, 1.71, a + heading)
      let role: ReturnType<typeof person> | undefined,
        last = -1
      jobs.push((eyeX, eyeZ, t) => {
        const range = (eyeX - p.x) ** 2 + (eyeZ - p.z) ** 2
        if (range > 31 * 31) {
          if (role) role.root.visible = false
          return
        }
        if (!role) {
          role = person(activity, seed)
          role.root.position.set(p.x, 0.143, p.z)
          role.root.rotation.y = a + heading
          role.root.userData.liveActor = true
          town.add(role.root)
        }
        role.root.visible = true
        if (t - last > (range < 144 ? 0.02 : 0.12)) {
          role.pose(t)
          last = t
        }
      })
    }
  }
  return (x: number, z: number, t: number) => {
    for (const job of jobs) job(x, z, t)
  }
}
