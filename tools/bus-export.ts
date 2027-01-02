import * as T from 'three'
import { Network } from '../src/city/network'
import city from '../src/city/illustration.json?raw'
import { busModel } from '../src/city/busModel'
import { service } from '../src/city/busService'
import { shade } from '../src/world/materials'
import { bake } from './landmark-export'
import { bindCharacter } from './person-export'

// Use the first in-game B1, including the same route display and seating seed.
// Mesh baking is local to each assembly. A world-space merge would destroy
// the wheel pivots and the four independent sliding doors.
export function standaloneBus() {
  const { fleet } = service(new Network(JSON.parse(city)), () => true)
  const coach = fleet.find((b) => b.route.no === 'B1')
  if (!coach) throw Error('缺少老城环线')
  const { root, update } = busModel(coach.route, 0)
  const stop = coach.route.stops[0]
  const sample = (remain: number, travel = 0) =>
    update(
      {
        ...coach,
        x: 0,
        z: 0,
        a: 0,
        speed: 0,
        stop,
        remain,
        travel,
        brake: true,
        m: stop.at,
      },
      0,
      0,
    )
  const find = (name: string) => {
    const part = root.getObjectByName(name)
    if (!part) throw Error('公交模型缺少 ' + name)
    return part
  }
  const doors = ['前门前扇', '前门后扇', '后门前扇', '后门后扇'].map(find)
  const wheels = ['左前轮', '右前轮', '左后轮', '右后轮'].map(find)
  // Sample the runtime kinematics, including the short outward travel before
  // the leaves clear the body. Head signs and the body stay in model space.
  const dwell = 12
  const times = [0, 1 / 9, 5 / 9, dwell - 5 / 9, dwell - 1 / 9, dwell]
  const doorFrames = times.map((t) => {
    sample(dwell - t)
    return doors.map((d) => d.position.toArray())
  })
  const doorTracks = doors.map(
    (d, i) =>
      new T.VectorKeyframeTrack(
        d.name + '.position',
        times,
        doorFrames.flatMap((f) => f[i]),
      ),
  )
  sample(0, 1)
  const circumference = (2 * Math.PI) / Math.abs(wheels[0].rotation.z)
  const fractions = [0, 0.25, 0.5, 0.75, 1]
  const roll = fractions.map((f) => {
    sample(0, circumference * f)
    return wheels.map((w) => w.quaternion.toArray())
  })
  const wheelTracks = wheels.map(
    (w, i) =>
      new T.QuaternionKeyframeTrack(
        w.name + '.quaternion',
        fractions,
        roll.flatMap((f) => f[i]),
      ),
  )
  root.animations.push(
    new T.AnimationClip('双门开合', dwell, doorTracks),
    new T.AnimationClip('车轮滚动', 1, wheelTracks),
  )
  sample(dwell)
  root.userData.route = coach.route.no + ' · ' + coach.route.name
  root.userData.stop = stop.name
  const cabin = find('内饰及乘客')
  for (const actor of [...cabin.children]) {
    if (!(actor instanceof T.Group) || !actor.children.some((c) => c instanceof T.SkinnedMesh)) continue
    cabin.remove(actor)
    const pos = actor.position.clone(),
      q = actor.quaternion.clone()
    actor.position.setScalar(0)
    actor.quaternion.identity()
    const seated = bindCharacter(actor)
    seated.position.copy(pos)
    seated.quaternion.copy(q)
    seated.name = actor.name
    cabin.add(seated)
  }
  const batches: T.InstancedMesh[] = []
  root.traverse((o) => {
    if (o instanceof T.InstancedMesh) batches.push(o)
  })
  for (const src of batches) {
    const parent = src.parent!
    parent.remove(src)
    if (src.material === shade) continue
    const mesh = bake(src)
    mesh.position.copy(src.position)
    mesh.quaternion.copy(src.quaternion)
    mesh.scale.copy(src.scale)
    mesh.name = src.name
    parent.add(mesh)
  }
  return root
}
