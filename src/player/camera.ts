import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import { local, net } from '../city/network'
import { clamp, offset } from './move'
import type { Pose, State } from '../save/game'
import { groundHeight, shops } from '../world/layout'
import type { makeDrive } from './move'
const aim = new T.Vector3(),
  target = new T.Vector3()
export function follow(
  camera: T.PerspectiveCamera,
  s: State,
  drive: Awaited<ReturnType<typeof makeDrive>>,
) {
  const { state: v } = drive
  const set = (eye: number[], center: number[], fov = 58) => {
    camera.position.fromArray(eye)
    camera.lookAt(target.fromArray(center))
    if (camera.fov != fov) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
  }
  let prior = ''
  return {
    set,
    reset() {
      prior = ''
    },
    update(dt: number, stall?: keyof typeof shops) {
      const p: Pose = drive.pos()
      if (stall) {
        let q = shops[stall]
        const eye = local(q.x, q.z, net?.sites[stall].a || 0, 0.36, 2.12)
        set([eye.x, 1.74, eye.z], [q.x, 1.36, q.z], 53)
        prior = stall
        return
      }
      const walk = s.mode === 'walk',
        car = s.mode === 'car',
        y = groundHeight(p.x, p.z),
        a = p.a + v.look
      const guest = walk && net?.hotel.card(p.x, p.z)
      const mode = s.mode + v.first + (guest ? net?.hotel.level : '')
      const lerp = mode === prior ? 1 - Math.exp(-dt * 12) : 1
      prior = mode
      let fov = car && v.first ? 68 : 62
      if (v.first) {
        const q = offset(p, car ? -0.35 : 0, car ? -0.05 : walk ? 0 : 0.2)
        const bob = walk && !s.smooth && v.speed > 0.1 ? Math.sin(v.distance * 9) * 0.022 : 0
        camera.position.set(q.x, y + (car ? 1.235 : walk ? 1.65 + bob : 1.58), q.z)
        camera.rotation.set(v.pitch - (car ? 0.13 : walk ? 0 : 0.18), a, 0, 'YXZ')
      } else {
        const d = car ? 6.65 : walk ? 3.35 : 4.14,
          h = car ? 2.86 : 2.24
        const back = offset({ ...p, a }, 0, -d * Math.cos(v.pitch))
        target.set(back.x, y + h - d * Math.sin(v.pitch), back.z)
        aim.set(p.x, y + 1.19, p.z)
        const dir = target.clone().sub(aim).normalize()
        const span = aim.distanceTo(target)
        const room = guest ? net?.hotel.camera(p.x, p.z, dir.x, dir.z, span) : undefined
        if (room !== undefined) {
          target.copy(aim).addScaledVector(dir, room)
          target.y = Math.min(target.y, y + (net?.hotel.level === 18 ? 2.29 : 3.49))
        } else {
          const hit = drive.world.castRay(new R.Ray(aim, dir), span, true)
          if (hit) target.copy(aim).addScaledVector(dir, Math.max(0.23, hit.timeOfImpact - 0.28))
        }
        target.y = Math.max(0.5, target.y, groundHeight(target.x, target.z) + 0.36)
        camera.position.lerp(target, lerp)
        const ahead = offset({ ...p, a }, 0, 1.67)
        camera.lookAt(ahead.x, y + 1.08, ahead.z)
      }
      if (camera.fov !== fov) {
        camera.fov = fov
        camera.updateProjectionMatrix()
      }
    },
  }
}
