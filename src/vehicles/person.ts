import * as T from 'three'
import { Batch, axis, contact, matte, type V } from './geometry'

const coats = [
  0x2f5863, 0x747674, 0xc67e52, 0x9daec1, 0xa54539, 0x496391, 0xf3d89f, 0x45505b, 0x84465c, 0xefdacc,
]
const shoes = [0x373333, 0x5e473d, 0xe8dbc7, 0x374152]
const blue = 0x1b344d,
  white = 0xf5f0dd
const roles: Record<string, number> = {
  elder: 0x73695d,
  cleaner: 0xe36d21,
  courier: 0xefa833,
  commuter: 0x40516c,
  clerk: 0x9c4e39,
  driver: 0x356662,
}

/** Shared articulated rig for walkers, cyclists and drivers. Local negative Z is forward.
 * Two-segment limbs use a pole target to keep elbows back and knees forward. */
export function rig(seed: number, role: string, riding = false) {
  const s = Math.abs(Math.floor(seed)) % 4093,
    elder = role === 'elder',
    worker = role === 'cleaner' || role === 'courier'
  const coat = roles[role] ?? coats[(s * 7) % coats.length],
    hair = elder ? 0xb2a79a : 0x272323
  const skin = [0xd19a71, 0xe9b388, 0xdea780][s % 3],
    trouser = [0x334158, 0x494648, 0x282d31, 0x786a5c][s % 4]
  const shoe = shoes[(s * 7) % 4]
  const b = new Batch(),
    root = new T.Group()
  root.name = role
  const torso = b.bone('spine')
  b.oval(trouser, [0, 0.022, 0], [0.161, 0.112, 0.114])
  b.oval(coat, [0, 0.3, 0], [0.185, 0.305, 0.127])
  b.box(coat, [0, 0.225, 0], [0.337, 0.407, 0.218], undefined, 0.18)
  b.oval(coat, [0, 0.475, 0], [0.218, 0.103, 0.125])
  b.rod(skin, [0, 0.525, 0], [0, 0.65, 0], 0.06, 0.055)
  b.oval(worker ? blue : coat, [0, 0.562, 0], [0.105, 0.032, 0.102])
  b.box(worker ? blue : 0x3d3933, [0, 0.295, -0.122], [0.008, 0.46, 0.012])
  b.box(white, [-0.083, 0.41, -0.117], [0.052, 0.024, 0.013])
  if (worker) {
    for (const y of [0.15, 0.32]) b.box(white, [0, y, 0], [0.343, 0.037, 0.252], undefined, 0.08)
  }
  if (role === 'commuter' || role === 'courier') {
    const delivery = role === 'courier'
    for (const i of [-1, 1])
      b.chain(
        0x302d2b,
        [
          [0.096 * i, 0.255, -0.112],
          [0.12 * i, 0.51, -0.077],
          [0.115 * i, 0.565, 0],
          [0.115 * i, 0.48, 0.145],
        ],
        0.019,
      )
    b.box(delivery ? coat : 0x4b403a, [0, 0.328, 0.174], [0.297, 0.392, 0.167], undefined, 0.14)
    b.box(0x2a2928, [0, 0.245, 0.255], [0.24, 0.134, 0.044], undefined, 0.12)
  }
  if (role === 'clerk') {
    b.box(0x26403e, [0, 0.155, -0.119], [0.292, 0.565, 0.023])
    b.box(0xd4c1a8, [0, 0.106, -0.134], [0.205, 0.119, 0.008])
  }
  const head = b.bone('head')
  b.oval(skin, [0, 0.089, -0.01], [0.1, 0.137, 0.108], undefined, 14)
  b.oval(skin, [0, 0.035, -0.026], [0.081, 0.082, 0.088])
  b.oval(hair, [0, 0.154, 0.006], [0.114, 0.095, 0.12], [-0.28, 0, 0], 14)
  b.oval(hair, [0, 0.097, 0.051], [0.101, 0.1, 0.081])
  if (!worker && !elder && s % 3 === 1) {
    b.oval(hair, [0, 0.081, 0.133], [0.057, 0.055, 0.061])
    b.oval(hair, [0, -0.002, 0.151], [0.044, 0.106, 0.05], [-0.22, 0, 0])
  }
  if (worker || riding) {
    const helmet = worker ? coat : 0xf6eadd
    b.oval(helmet, [0, 0.17, 0], [0.127, 0.108, 0.139], undefined, 14)
    b.oval(helmet, [0, 0.154, -0.086], [0.112, 0.012, 0.108])
    for (const i of [-1, 1]) b.rod(blue, [i * 0.111, 0.148, -0.007], [i * 0.05, -0.039, -0.022], 0.009)
  }
  for (const i of [-1, 1]) {
    b.oval(skin, [i * 0.095, 0.079, 0], [0.018, 0.032, 0.021], undefined, 6)
    b.oval(0x362c27, [i * 0.039, 0.088, -0.111], [0.009, 0.006, 0.005], undefined, 6)
    b.rod(hair, [i * 0.022, 0.109, -0.115], [i * 0.057, 0.111, -0.1], 0.004)
    if (elder || role === 'commuter')
      b.ring(0x413831, [i * 0.04, 0.088, -0.114], 0.03, 0.003, [0, 0.2 * i, 0], 10, 4)
  }
  b.oval(skin, [0, 0.063, -0.115], [0.016, 0.024, 0.017], undefined, 6)
  b.rod(0x914337, [-0.023, 0.022, -0.113], [0.023, 0.022, -0.113], 0.0035)
  function segment(name: string, c: number, length: number, r: number, r2: number) {
    const bone = b.bone(name)
    b.rod(c, [0, 0, 0], [0, length, 0], r, r2, 9)
    b.oval(c, [0, 0, 0], [r, r, r], undefined, 8)
    return bone
  }
  const sides = [-1, 1].map((i) => {
    const thigh = segment('thigh' + i, trouser, 0.414, 0.085, 0.065)
    const shin = segment('shin' + i, trouser, 0.408, 0.066, 0.048)
    const foot = b.bone('shoe' + i)
    b.box(shoe, [0, -0.022, -0.042], [0.106, 0.085, 0.232], undefined, 0.2)
    b.box(white, [0, -0.068, -0.042], [0.108, 0.021, 0.236], undefined, 0.13)
    const arm = segment('upperArm' + i, coat, 0.295, 0.066, 0.05)
    const forearm = segment('forearm' + i, coat, 0.276, 0.051, 0.035)
    b.rod(worker ? white : coat, [0, 0.178, 0], [0, 0.216, 0], 0.046)
    const hand = b.bone('hand' + i)
    b.oval(skin, [0, -0.014, 0], [0.04, 0.063, 0.04], undefined, 8)
    if (i > 0 && role === 'cleaner') {
      b.rod(0x946137, [0, -0.69, -0.365], [0, 0.695, 0.25], 0.016)
      b.box(0x574733, [0, -0.735, -0.384], [0.358, 0.108, 0.087], [0.34, 0, 0])
    }
    if (i > 0 && (role === 'customer' || (role === 'resident' && s % 3 === 0))) {
      b.ring(0xb99164, [0, -0.079, 0], 0.087, 0.009)
      b.box(0xcf9f67, [0, -0.246, 0], [0.135, 0.239, 0.263], undefined, 0.13)
      for (let k = 0; k < 3; k++)
        b.oval(
          k === 1 ? 0x78a04f : 0x367544,
          [0, -0.096, (k - 1) * 0.075],
          [0.045, 0.072, 0.034],
          [0.38 * k - 0.29, 0, 0],
          6,
        )
    }
    return { i, thigh, shin, foot, arm, forearm, hand }
  })
  const mesh = b.mesh(root, matte, role + '·骨架')
  const a = new T.Vector3(),
    d = new T.Vector3(),
    pole = new T.Vector3(),
    joint = new T.Vector3()
  function limb(base: T.Bone, tip: T.Bone, end: T.Vector3, l1: number, l2: number, dir: number) {
    d.subVectors(end, base.position)
    const len = Math.max(0.01, d.length())
    d.normalize()
    const h = (l1 * l1 - l2 * l2 + len * len) / (2 * len)
    pole.set(0, -0.32, dir).addScaledVector(d, -d.dot(pole)).normalize()
    joint
      .copy(base.position)
      .addScaledVector(d, h)
      .addScaledVector(pole, Math.sqrt(Math.max(0, l1 * l1 - h * h)))
    tip.position.copy(joint)
    a.subVectors(joint, base.position)
    base.scale.y = a.length() / l1
    base.quaternion.setFromUnitVectors(axis, a.normalize())
    a.subVectors(end, joint)
    tip.scale.y = a.length() / l2
    tip.quaternion.setFromUnitVectors(axis, a.normalize())
  }
  function pose(hips: V, lean: number, yaw: number, motion: (side: number) => [V, V, number]) {
    torso.position.set(...hips)
    torso.rotation.set(-lean, 0, 0)
    head.position.set(0, 0.606, -0.019).applyQuaternion(torso.quaternion).add(torso.position)
    head.rotation.set(-lean * 0.18, yaw, 0)
    for (const { i, thigh, shin, foot, arm, forearm, hand } of sides) {
      const [ankle, wrist, angle] = motion(i)
      thigh.position.set(0.087 * i, 0, 0).add(torso.position)
      foot.position.set(...ankle)
      foot.rotation.x = angle
      limb(thigh, shin, foot.position, 0.414, 0.408, -1)
      arm.position
        .set(0.19 * i, 0.478, 0)
        .applyQuaternion(torso.quaternion)
        .add(torso.position)
      hand.position.set(...wrist)
      limb(arm, forearm, hand.position, 0.295, 0.276, 1)
    }
  }
  return { root, mesh, pose }
}

export function makePerson(seed: number, role = 'resident') {
  const { root, pose } = rig(seed, role),
    elder = role === 'elder',
    cleaning = role === 'cleaner'
  const scale = elder ? 0.916 : 0.944 + (Math.abs(seed * 137) % 13) * 0.008
  root.scale.setScalar(scale)
  contact(root, 0, 0, 0.37, 0.34)
  let last = -1,
    phase = seed * 1.27
  function update(t: number, speed: number, push = false) {
    const walk = Math.min(1, Math.abs(speed) / 0.93)
    if (last >= 0)
      phase += (Math.max(0, Math.min(0.18, t - last)) * speed * (elder ? 6.14 : 4.83)) / scale
    last = t
    const idle = 1 - walk,
      sway = Math.sin(phase),
      y = 0.873 - walk * 0.026 * sway * sway + idle * 0.003 * Math.sin(t * 2.1 + seed)
    const nod = Math.sin(t * 0.98 + seed) * 0.26 * idle
    pose([0, y, 0], (elder ? 0.19 : 0.028) + 0.052 * walk, nod, (i) => {
      const step = sway * walk * i
      const lift = Math.max(0, i * Math.cos(phase)) * walk
      const z = step * (elder ? 0.219 : 0.317) + 0.034 * i * idle
      const wrist: V =
        push && i > 0
          ? [0.315, 1.067, -0.313]
          : cleaning && i > 0
            ? [0.26 + Math.sin(t * 3) * 0.119, 0.78, -0.26]
            : [i * 0.242, y - 0.067 + 0.067 * Math.abs(step), -0.098 - step * 0.232]
      return [[i * 0.089, 0.079 + lift * 0.1, z], wrist, -lift * 0.16]
    })
  }
  update(0, 0)
  return { root, update }
}
