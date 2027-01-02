import * as T from 'three'
import { umbrella } from './umbrella'
import { loft, portrait, eyes, blink } from './portrait'
import { jacket, footwear } from './wardrobe'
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
  driver: 0x40516c,
}

/** Shared articulated rig for walkers, cyclists and drivers. Local negative Z is forward.
 * Two-segment limbs use a pole target to keep elbows back and knees forward. */
export function rig(seed: number, role: string, riding = false) {
  const s = Math.abs(Math.floor(seed)) % 4093,
    elder = role === 'elder',
    worker = role === 'cleaner' || role === 'courier'
  const coat =
    (role === 'commuter' && s !== 94 ? (s % 2 ? 0x6e7153 : 0x3a585d) : roles[role]) ??
    coats[(s * 7) % coats.length]
  const skin = [0xd19a71, 0xe9b388, 0xdea780][s % 3],
    trouser = [0x334158, 0x494648, 0x282d31, 0x786a5c][s % 4]
  const shoe = shoes[(s * 7) % 4]
  const b = new Batch(),
    root = new T.Group()
  root.name = role
  const torso = b.bone('spine')
  jacket(b, s, role, coat, trouser, skin, riding)
  const head = b.bone('head')
  portrait(b, s, role, skin, riding)
  const gaze = b.bone('eyelids')
  eyes(b, s)
  function segment(name: string, c: number, length: number, r: number, r2: number) {
    const bone = b.bone(name)
    loft(
      b,
      c,
      [
        [0, r * 0.982, r],
        [length * 0.21, r * 1.035, r * 1.055],
        [length * 0.57, r * 0.81 + r2 * 0.19, r * 0.83 + r2 * 0.17],
        [length * 0.84, r2 * 1.05, r2 * 1.05],
        [length * 0.891, r2 * 1.12, r2 * 1.11],
        [length, r2, r2],
      ],
      10,
    )
    b.oval(c, [0, 0, 0], [r, r, r], undefined, 8)
    return bone
  }
  const sides = [-1, 1].map((i) => {
    const thigh = segment('thigh' + i, trouser, 0.414, 0.085, 0.065)
    const shin = segment('shin' + i, trouser, 0.408, 0.066, 0.048)
    const foot = b.bone('shoe' + i)
    footwear(b, shoe, i)
    const arm = segment('upperArm' + i, coat, 0.295, 0.066, 0.05)
    const forearm = segment('forearm' + i, coat, 0.276, 0.051, 0.035)
    b.rod(worker ? white : coat, [0, 0.178, 0], [0, 0.216, 0], 0.046)
    b.rod(worker ? blue : coat, [0, 0.246, 0], [0, 0.28, 0], 0.041, 0.037, 10)
    if (!worker && i < 0) {
      b.rod(0x292e34, [0, 0.229, 0], [0, 0.253, 0], 0.044, 0.042, 10)
      b.oval(0x373b3e, [i * 0.041, 0.24, 0], [0.009, 0.019, 0.019])
    }
    const hand = b.bone('hand' + i)
    b.oval(skin, [0, -0.014, 0], [0.035, 0.054, 0.039])
    b.oval(skin, [-i * 0.027, -0.022, -0.027], [0.013, 0.037, 0.014], [-0.22, 0, -i * 0.24], 8)
    for (let f = 0; f < 4; f++)
      b.oval(
        skin,
        [0, -0.05, (f - 1.5) * 0.014],
        [0.022, 0.035 - 0.003 * Math.abs(f - 1), 0.009],
        undefined,
        6,
      )
    if (i > 0 && role === 'cleaner') {
      for (let j = -5; j <= 5; j++)
        b.rod(0x957143, [j * 0.03, -0.751, -0.38], [j * 0.033, -0.811, -0.393], 0.014, 0.016, 5)
      b.rod(0x946137, [0, -0.749, -0.365], [0, 0.695, 0.25], 0.016)
      b.box(0x574733, [0, -0.751, -0.384], [0.358, 0.108, 0.087], [0.34, 0, 0])
    }
    if (i > 0 && (role === 'customer' || (role === 'resident' && s % 3 === 0))) {
      b.ring(0xb99164, [0, -0.079, 0], 0.087, 0.009)
      for (const s of [-1, 1]) b.box(0x976e4c, [s * 0.068, -0.247, 0], [0.006, 0.236, 0.076])
      b.box(0x97704e, [0, -0.145, 0], [0.144, 0.023, 0.268])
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
  function pose(
    hips: V,
    lean: number,
    yaw: number,
    motion: (side: number) => [V, V, number],
    clock = 0,
    twist = 0,
  ) {
    torso.position.set(...hips)
    torso.rotation.set(-lean, twist, -twist * 0.18)
    head.position.set(0, 0.606, -0.019).applyQuaternion(torso.quaternion).add(torso.position)
    head.rotation.set(-lean * 0.18, yaw + twist * 0.2, -twist * 0.066)
    gaze.position.set(0, 0.072, 0).applyQuaternion(head.quaternion).add(head.position)
    gaze.quaternion.copy(head.quaternion)
    gaze.scale.y = blink(clock, s)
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
  let cover: T.Mesh | undefined
  function update(t: number, speed: number, push = false, rain = false) {
    const carryingRain = rain && !push
    if (carryingRain && !cover) cover = umbrella(root, seed)
    if (cover) cover.visible = carryingRain
    const walk = Math.min(1, Math.abs(speed) / 0.93)
    const run = T.MathUtils.smoothstep(Math.abs(speed), 1.95, 3.8)
    const length = (elder ? 0.238 : 0.302) + 0.119 * run
    // Advance stance by travelled distance rather than letting the planted foot skate.
    if (last >= 0)
      phase += (Math.min(0.18, Math.max(0, t - last)) * speed * Math.PI) / (2 * length * scale)
    last = t
    const idle = 1 - walk,
      sway = Math.sin(phase),
      y = 0.878 - walk * (0.043 + 0.052 * run) * sway * sway + idle * 0.004 * Math.sin(t * 2.1 + seed)
    const nod = Math.sin(t * 0.98 + seed) * (0.032 + 0.22 * idle)
    pose(
      [0.018 * Math.cos(phase) * walk, y, 0],
      (elder ? 0.156 : 0.022) + (0.055 + 0.124 * run) * walk,
      nod,
      (i) => {
        const step = sway * walk * i
        const lift = Math.max(0, -i * Math.cos(phase)) * walk
        const z =
          ((Math.asin(Math.max(-1, Math.min(1, sway))) * 2) / Math.PI) * walk * i * length +
          0.038 * i * idle
        const carrying = i > 0 && (role === 'customer' || (role === 'resident' && seed % 3 === 0))
        const wrist: V =
          carryingRain && i < 0
            ? [-0.177, y + 0.266, -0.314]
            : push && i > 0
              ? [0.315, 1.067, -0.313]
              : cleaning && i > 0
                ? [0.278 + Math.sin(t * 3) * 0.119, 0.814, -0.26]
                : [
                    i * (carrying ? 0.284 : 0.239),
                    y - 0.071 + 0.079 * Math.abs(step) + run * 0.165,
                    -0.092 - step * (carrying ? 0.094 : 0.231) - 0.144 * run,
                  ]
        if (i < 0 && cover) cover.position.set(...wrist)
        return [
          [i * 0.092, 0.08 + lift * (0.105 + 0.056 * run), z],
          wrist,
          -lift * (0.32 + 0.22 * run) * sway * i,
        ]
      },
      t,
      0.107 * walk * sway,
    )
  }
  update(0, 0)
  return { root, update }
}
