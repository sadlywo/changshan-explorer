import * as T from 'three'
import { gait } from './gait'
import { stairWalk } from './stairWalk'
import type { Stairway } from '../city/stairFloor'
import { umbrella } from './umbrella'
import { portrait, eyes, blink } from './portrait'
import { faceAnimation, lookAround } from './expression'
import { jacket, footwear } from './wardrobe'
import { skinTone } from './fabric'
import { Batch, contact, matte, type V } from './geometry'
import { finishCharacter, handModel, fabricLimb, type Piece } from './tailoring'

const coats = [
  0x2f5863, 0x747674, 0xc67e52, 0x9daec1, 0xa54539, 0x496391, 0xf3d89f, 0x45505b, 0x84465c, 0xefdacc,
]
const shoes = [0x373333, 0x5e473d, 0xe8dbc7, 0x374152]
const roles: Record<string, number> = {
  elder: 0x73695d,
  cleaner: 0xe36d21,
  courier: 0xefa833,
  commuter: 0x40516c,
  clerk: 0x9c4e39,
}

/** Shared articulated rig for walkers, cyclists and drivers. Local negative Z is forward.
 * Two-segment limbs use a pole target to keep elbows back and knees forward. */
export function rig(seed: number, role: string, riding = false) {
  const s = Math.abs(Math.floor(seed)) % 4093,
    elder = role === 'elder',
    worker = role === 'cleaner' || role === 'courier'
  const coat =
    (role === 'driver' && s === 94
      ? roles.commuter
      : role === 'commuter' && s !== 94
        ? s % 2
          ? 0x6e7153
          : 0x3a585d
        : roles[role]) ?? coats[(s * 7) % coats.length]
  const skin = skinTone(s, role),
    trouser = [0x334158, 0x494648, 0x282d31, 0x786a5c][s % 4]
  const shoe = shoes[(s * 7) % 4]
  const b = new Batch(),
    root = new T.Group()
  root.name = role
  const torso = b.bone('spine')
  jacket(b, s, role, coat, trouser, skin, riding)
  const head = b.bone('head')
  const span = portrait(b, s, role, skin, riding)
  const gaze = b.bone('eyelids')
  const pupils = eyes(b, s, role)
  function segment(name: Piece, side: number, c: number) {
    const bone = b.bone(name + side)
    fabricLimb(b, name, c, side, s, worker)
    return bone
  }
  const sides = [-1, 1].map((i) => {
    const thigh = segment('thigh', i, trouser)
    const shin = segment('shin', i, trouser)
    const foot = b.bone('shoe' + i)
    footwear(b, shoe, i)
    const arm = segment('upperArm', i, coat)
    const forearm = segment('forearm', i, coat)
    const hand = b.bone('hand' + i)
    const bag = i > 0 && (role === 'customer' || (role === 'resident' && s % 3 === 0))
    const broom = i > 0 && role === 'cleaner'
    const fixed = bag || broom || riding || role === 'driver'
    const setGrip = fixed
      ? undefined
      : b.poseVariant((target, grip) => handModel(target, skin, i, grip, i > 0 ? 21 : elder ? 14 : 18))
    if (fixed) handModel(b, skin, i, true, riding ? 21 : bag ? 11 : 16)
    if (broom) {
      // The broom is built in the same wrist frame as the fingers.
      for (let j = -5; j <= 5; j++)
        b.rod(0x957143, [j * 0.03, -0.38, 0.751], [j * 0.033, -0.393, 0.811], 0.014, 0.016, 5)
      b.rod(0x946137, [0, -0.365, 0.749], [0, 0.25, -0.695], 0.016)
      b.box(0x574733, [0, -0.384, 0.751], [0.358, 0.108, 0.087], [0.34 - Math.PI / 2, 0, 0])
    }
    if (bag) {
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
    return { i, thigh, shin, foot, arm, forearm, hand, setGrip, bag, broom }
  })
  const mesh = finishCharacter(b.mesh(root, matte, role + '·骨架'))
  const express = faceAnimation(mesh, pupils, s, span)
  const a = new T.Vector3(),
    d = new T.Vector3(),
    pole = new T.Vector3(),
    joint = new T.Vector3(),
    wristEnd = new T.Vector3(),
    basis = new T.Matrix4(),
    across = new T.Vector3(),
    normal = new T.Vector3()
  // A stable lateral axis prevents the wristwatch and seams from flipping
  // around the arm when it passes through vertical during a stride.
  function orient(bone: T.Bone, length: number) {
    bone.scale.y = a.length() / length
    a.normalize()
    across.set(1, 0, 0)
    if (Math.abs(a.x) > 0.98) across.set(0, 0, 1)
    normal.crossVectors(across, a).normalize()
    across.crossVectors(a, normal)
    bone.quaternion.setFromRotationMatrix(basis.makeBasis(across, a, normal))
  }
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
    orient(base, l1)
    a.subVectors(end, joint)
    orient(tip, l2)
  }
  function pose(
    hips: V,
    lean: number,
    yaw: number,
    motion: (side: number) => [V, V, number, T.Quaternion?, number?],
    clock = 0,
    twist = 0,
    pitch = 0,
    roll = 0,
    bank = 0,
  ) {
    torso.position.set(...hips)
    torso.rotation.set(-lean, twist, bank - twist * 0.18)
    head.position.set(0, 0.644, -0.014).applyQuaternion(torso.quaternion).add(torso.position)
    head.rotation.set(pitch - lean * 0.18, yaw + twist * 0.2, roll - twist * 0.066)
    // A smile raises the lower lid, a blink drops the upper one. Keep the
    // two pivots distinct so the iris can stay fixed behind both margins.
    const opening = blink(clock, s)
    const smile = Math.max(0, lookAround(clock, s) * (s % 2 ? -1 : 1))
    const offset = -1.96 * (1 - opening) + 0.56 * smile * opening
    gaze.scale.y = opening * (1 - 0.061 * Math.abs(yaw) - 0.134 * smile)
    // On closure the curved lash shadow on the skin replaces the last
    // sliver of iris. Move the narrow aperture just behind the eyelid.
    const occlusion = 1 - T.MathUtils.smoothstep(gaze.scale.y, 0.077, 0.193)
    gaze.position
      .set(0, 0.072 + 0.001 * offset, 0.008 * occlusion)
      .applyQuaternion(head.quaternion)
      .add(head.position)
    gaze.quaternion.copy(head.quaternion)
    express(clock, gaze.scale.y, offset)
    for (const { i, thigh, shin, foot, arm, forearm, hand, setGrip, bag, broom } of sides) {
      const [ankle, palm, angle, grip, footYaw = 0] = motion(i)
      thigh.position.set(0.087 * i, 0, 0).add(torso.position)
      foot.position.set(...ankle)
      foot.rotation.set(angle, footYaw, 0, 'YXZ')
      limb(thigh, shin, foot.position, 0.414, 0.408, -1)
      arm.position
        .set(0.157 * i, 0.451, 0.004)
        .applyQuaternion(torso.quaternion)
        .add(torso.position)
      hand.position.set(...palm)
      const fan = elder && hips[1] < 0.65 && i < 0
      setGrip?.(mesh, !!grip || fan)
      if (grip) hand.quaternion.copy(grip)
      else if (broom || fan) hand.rotation.set(Math.PI / 2, 0, 0)
      else if (bag) hand.rotation.set(0, 0, 0)
      else {
        const dy = arm.position.y - hand.position.y,
          dz = arm.position.z - hand.position.z
        hand.rotation.set(Math.atan2(dz, Math.max(0.14, dy)) * 0.79 + 0.19, -0.13 * i, 0.093 * i)
      }
      wristEnd.set(0, 0.054, 0).applyQuaternion(hand.quaternion).add(hand.position)
      limb(arm, forearm, wristEnd, 0.295, 0.276, 1)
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
  const shadow = contact(root, 0, 0, 0.37, 0.34)
  const stride = gait(root, seed, elder)
  const onSteps = stairWalk(root, shadow)
  let cover: T.Mesh | undefined
  const upright = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2 + 0.17, 0, 0.155, 'ZXY'))
  const onGrip = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, Math.PI / 2, 0))
  function update(t: number, speed: number, push = false, rain = false, stairs?: Stairway) {
    const carryingRain = rain && !push
    if (carryingRain && !cover) cover = umbrella(root, seed)
    if (cover) cover.visible = carryingRain
    const body = onSteps(stride(t, speed), stairs, t)
    const { walk, run, swing: sway } = body
    const idle = 1 - walk
    const y = body.y + idle * 0.004 * Math.sin(t * 2.1 + seed)
    // Slowly settle over one foot at rest, keeping both contacts planted.
    // Tool poses keep their own wrist targets and do not inherit this shift.
    const shift = push || carryingRain || cleaning ? 0 : idle * Math.sin(0.68 * t + seed * 1.12)
    const turn = lookAround(t, seed)
    const nod = 0.084 * body.turn + 0.019 * Math.sin(t * 1.26 + seed) + turn * (0.031 + 0.236 * idle)
    // Settle the chin after a glance. During walking let the head counter
    // the shoulders while the feet and hand targets stay in world space.
    const attention = lookAround(t - 0.154, seed)
    const pitch =
      idle *
        (0.016 * Math.sin(t * 1.93 + seed) - 0.052 * Math.abs(turn - attention) - 0.021 * attention) -
      walk * 0.013 * (1 - 2 * body.weight ** 2)
    const roll =
      idle * (0.031 * attention + 0.014 * Math.sin(t * 1.28 + seed)) +
      0.011 * body.weight +
      0.28 * body.roll
    pose(
      [0.026 * body.weight + 0.012 * shift, y, 0],
      (elder ? 0.156 : 0.022) + 0.068 * body.lean + 0.006 * idle * Math.sin(t * 2.1 + seed),
      nod,
      (i) => {
        const step = sway * i
        const foot = body.feet[+(i > 0)]
        const carrying = i > 0 && (role === 'customer' || (role === 'resident' && seed % 3 === 0))
        const wrist: V =
          carryingRain && i < 0
            ? [-0.177, y + 0.266, -0.314]
            : push && i > 0
              ? [0.315, 1.055, -0.313]
              : cleaning && i > 0
                ? [0.278 + Math.sin(t * 3) * 0.119, 0.814, -0.26]
                : [
                    i * (carrying ? 0.284 : 0.239 + 0.015 * walk) + 0.007 * shift + 0.015 * body.weight,
                    y -
                      0.115 +
                      (0.087 + 0.079 * run) * step ** 2 +
                      0.031 * walk +
                      run * 0.135 +
                      0.009 * shift * i,
                    -0.092 -
                      step * (carrying ? 0.09 : 0.235 + 0.091 * run) -
                      0.089 * run -
                      0.018 * walk +
                      0.038 * i * shift,
                  ]
        if (push && i > 0) for (let j = 0; j < 3; j++) wrist[j] /= scale
        if (i < 0 && cover) cover.position.set(...wrist)
        return [
          foot.ankle,
          wrist,
          foot.pitch,
          i < 0 && carryingRain ? upright : i > 0 && push ? onGrip : undefined,
          foot.yaw,
        ]
      },
      t,
      (0.114 + 0.043 * run) * sway + 0.017 * idle * Math.sin(seed + t * 1.18) + 0.027 * shift,
      pitch - ('dip' in body ? body.dip : 0),
      roll,
      body.roll - 0.028 * body.weight,
    )
  }
  update(0, 0)
  return { root, update }
}
