import * as T from 'three'
import { Batch } from '../vehicles/geometry'
import { blink, eyes, portrait } from '../vehicles/portrait'
import { Draft, v } from './mesh'
import { drape, finishCharacter, handModel, neck, sleeve } from '../vehicles/tailoring'
import { mm, patch, sweep } from '../vehicles/sculpt'

export function vendor(root: T.Group, bun: boolean) {
  const skin = bun ? 0xe4af88 : 0xc99067,
    coat = bun ? 0xf1e4ca : 0x45505a
  const apron = bun ? 0x416c61 : 0x953928,
    band = bun ? 0x284b3e : 0x732616
  const stand = new Draft(),
    torso = new Batch(),
    face = new Batch()
  const z = -0.735,
    h = bun ? 1.39 : 1.45
  for (const i of [-1, 1]) {
    stand.tube('#3b3834', i * 0.112, 0.445, z, 0.072, 0.77, 0.092)
    stand.oval('#292424', i * 0.112, 0.07, z + 0.035, 0.074, 0.064, 0.152)
  }
  const legs = stand.mount(root, 'vendorFeet')
  // Chest pivot at the waist. Everything above it follows the lean.
  const body = new T.Group()
  body.name = 'vendor'
  body.position.set(0, h - 0.52, z)
  root.add(body)
  drape(
    torso,
    coat,
    [
      [-0.075, 0.184, 0.106],
      [0.018, 0.171, 0.115, 0, 0.004],
      [0.074, 0.177, 0.12, 0, 0.004],
      [0.134, 0.176, 0.12, 0, 0.005],
      [0.196, 0.169, 0.117, 0, 0.004],
      [0.231, 0.168, 0.117, 0, 0.005],
      [0.276, 0.176, 0.121, 0, 0.004],
      [0.32, 0.187, 0.127, 0, 0.0025],
      [0.384, 0.196, 0.132, 0, 0.002],
      [0.448, 0.205, 0.126, 0, 0.002],
      [0.481, 0.211, 0.11],
      [0.505, 0.202, 0.096],
      [0.525, 0.169, 0.093],
      [0.554, 0.091, 0.076],
      [0.562, 0.056, 0.055],
    ],
    32,
  )
  neck(torso, skin)
  torso.ring(band, mm(0, 556, 0), 0.066, 0.009, [Math.PI / 2, 0, 0])
  drape(torso, apron, [
    [-0.204, 0.207, 0.164, 0, 0.005],
    [-0.195, 0.209, 0.165, 0, 0.005],
    [-0.16, 0.206, 0.163, 0, 0.005],
    [-0.08, 0.204, 0.153, 0, 0.006],
    [-0.025, 0.195, 0.151, 0, 0.006],
    [0.031, 0.19, 0.145, 0, 0.005],
    [0.125, 0.185, 0.138, 0, 0.004],
    [0.176, 0.184, 0.136, 0, 0.001],
    [0.2, 0.176, 0.131],
    [0.203, 0.152, 0.11],
  ])
  drape(torso, band, [
    [0.158, 0.182, 0.143],
    [0.163, 0.188, 0.151],
    [0.194, 0.185, 0.149],
    [0.197, 0.178, 0.142],
  ])
  // Curved bib, folded top hem, edge binding and straps follow the chest.
  const bib = (u: number, t: number) => {
    const x = u * 2 - 1
    const y = 0.19 + t * 0.252
    const z =
      0.148 -
      0.034 * x * x +
      0.003 * Math.sin(12 * x + 2 * t) -
      0.004 * Math.cos(8 * t) -
      0.011 * (1 - t) ** 5
    return mm(x * (123 + 21 * (1 - t)), 1000 * y + 4 * x * x, 1000 * z)
  }
  patch(torso, 24, 8, false, bib, apron)
  sweep(
    torso,
    band,
    Array.from({ length: 25 }, (_, j) => bib(j / 24, 1)),
    Array(25).fill(4.7),
  )
  const pocket = (u: number, t: number) => {
    const x = 2 * u - 1
    return mm(104 * x, 16 + 115 * t, 157 - 25 * x * x + 3 * Math.sin(9 * x + t))
  }
  patch(torso, 14, 4, false, pocket, apron)
  sweep(
    torso,
    band,
    Array.from({ length: 15 }, (_, j) => pocket(j / 14, 1)),
    Array(15).fill(4),
  )
  for (const i of [-1, 1]) {
    const x = i * 0.106
    sweep(
      torso,
      apron,
      [
        [x, 0.418, 0.128],
        [x, 0.482, 0.109],
        [i * 0.102, 0.525, 0.083],
        [i * 0.085, 0.557, 0.038],
        [i * 0.083, 0.561, -0.042],
        [i * 0.092, 0.492, -0.118],
        [i * 0.125, 0.366, -0.081],
      ],
      [15, 15, 15, 15, 15, 15, 15],
      8,
      0.42,
    )
    torso.oval(0xc49d5f, mm(106 * i, 423, 133), mm(6.5, 6.5, 3.1), undefined, 8)
    for (let j = 0; j < 7; j++) {
      const p = bib(0.5 + (i * (16 + 10 * j)) / 246, 0.973),
        q = bib(0.5 + (i * (21 + 10 * j)) / 246, 0.973)
      p[2] += 0.001
      q[2] += 0.001
      torso.rod(0xe5d4a8, p, q, 0.0008, 0.0008, 4)
    }
  }
  // Embroidered steam above a bowl on the chest.
  const thread = bun ? 0xeadcad : 0xf6c17d
  for (const i of [-1, 0, 1]) {
    const x = -60 + i * 11
    sweep(
      torso,
      thread,
      [mm(x, 366, 148), mm(x + 3, 374, 148), mm(x - 2, 382, 148), mm(x, 389, 148)],
      [1.6, 2.4, 1.9, 0.5],
    )
  }
  sweep(
    torso,
    thread,
    [
      mm(-88, 359, 146),
      mm(-80, 347, 147),
      mm(-68, 341, 148),
      mm(-52, 341, 149),
      mm(-40, 347, 150),
      mm(-32, 359, 150),
    ],
    [1.5, 2.5, 3, 3, 2.5, 1.5],
  )
  torso.rod(thread, mm(-87, 359, 146), mm(-33, 359, 150), 0.002)
  finishCharacter(torso.mesh(body, undefined, 'apron'))
  const head = new T.Group()
  head.name = 'head'
  head.position.set(0, 0.636, 0.012)
  body.add(head)
  const seed = bun ? 43 : 60
  portrait(face, seed, bun ? 'steamer' : 'baker', skin)
  const skull = finishCharacter(face.mesh(head, undefined, 'portrait'), true)
  skull.rotation.y = Math.PI
  skull.position.y = -0.003
  const gaze = new Batch()
  eyes(gaze, seed, bun ? 'steamer' : 'baker')
  const lids = gaze.mesh(skull, undefined, 'eyes')
  lids.position.y = 0.072
  // One hand holds the steamer lid while the other crosses toward the bag.
  // Turn the shoulders back toward the counter and stagger the elbows.
  let crossing = 0
  const limbs = [-1, 1].map((i) => {
    const a = new Batch(),
      b = new Batch(),
      hand = new Batch()
    sleeve(a, coat, 0.31, 0.066, 0.049, i)
    drape(
      a,
      bun ? 0xd4c8ad : 0x303c45,
      [
        [0.252, 0.057, 0.057],
        [0.258, 0.059, 0.059],
        [0.278, 0.057, 0.057, 0, 0.002],
        [0.293, 0.058, 0.058, 0, 0.001],
        [0.304, 0.059, 0.059],
        [0.309, 0.055, 0.055],
        [0.31, 0.041, 0.041],
      ],
      16,
    )
    drape(
      b,
      skin,
      [
        [-0.037, 0.005, 0.005],
        [-0.025, 0.032, 0.032],
        [0, 0.043, 0.044],
        [0.057, 0.047, 0.047],
        [0.111, 0.044, 0.045],
        [0.157, 0.037, 0.038],
        [0.232, 0.029, 0.03],
        [0.283, 0.026, 0.028],
      ],
      16,
    )
    handModel(hand, skin, i, true)
    const upper = finishCharacter(a.mesh(root, undefined, i < 0 ? 'tongsSleeve' : 'bagSleeve'))
    const lower = finishCharacter(b.mesh(root, undefined, i < 0 ? 'tongsForearm' : 'bagForearm'), true)
    const palm = finishCharacter(hand.mesh(root, undefined, i < 0 ? 'tongsHand' : 'bagHand'), true)
    const wrist = v()
    const joint = v(),
      delta = v(),
      axis = v(),
      up = v(0, 1)
    const pose = (node: T.Mesh, start: T.Vector3, end: T.Vector3, length: number) => {
      node.position.copy(start)
      axis.subVectors(end, start)
      node.scale.y = axis.length() / length
      node.quaternion.setFromUnitVectors(up, axis.normalize())
    }
    return (target: T.Vector3) => {
      const shoulder = v(i * 0.176, 0.467, 0.009)
        .applyQuaternion(body.quaternion)
        .add(body.position)
      palm.position.copy(target)
      if (bun && i > 0) {
        const curve = T.MathUtils.smoothstep(-target.x, -0.19, 0.28)
        palm.position.y += 0.075 * Math.sin(Math.PI * curve)
      }
      palm.rotation.set(i < 0 ? -1.97 : -1.08, 0, -0.038 * i)
      wrist.set(0, 0.058, 0).applyQuaternion(palm.quaternion).add(palm.position)
      delta.subVectors(wrist, shoulder)
      const d = delta.length()
      delta.normalize()
      // When reaching across the chest, lead with the elbow in front of
      // the apron. Pulling straight back would bury the sleeve in the torso.
      const across = T.MathUtils.smoothstep(-target.x * i, -0.14, 0.14)
      joint.set(i * 0.56, -1 + across * 0.4, -0.35 + 2.2 * across)
      if (bun && i > 0) {
        const reach = T.MathUtils.smoothstep(-target.x, 0.01, 0.235)
        joint.y += reach * 0.28
        joint.z -= reach * 0.49
      }
      joint
        .addScaledVector(delta, -joint.dot(delta))
        .normalize()
        .multiplyScalar(Math.sqrt(Math.max(0, 0.297 ** 2 - (d * 0.5) ** 2)))
        .add(shoulder)
        .addScaledVector(delta, d * 0.5)
      if (bun && i < 0) {
        joint.y -= 0.141 * crossing
        joint.z += 0.141 * crossing
      }
      if (bun && i > 0) {
        const lid = target.x < 0.082 && root.getObjectByName('steamerLid')
        if (lid) {
          const near = T.MathUtils.smoothstep(-target.x, -0.082, 0.211)
          const normal = up.clone().applyQuaternion(lid.quaternion)
          const dist = normal.dot(joint.clone().sub(lid.position))
          // The top of the lid is 58 mm above its pivot. Leave room for
          // the sleeve radius as well as the forearm before closing on it.
          if (dist < 0.133) joint.addScaledVector(normal, (0.133 - dist) * near)
        }
      }
      if (bun && i > 0) joint.y += 0.114 * crossing
      pose(upper, shoulder, joint, 0.31)
      pose(lower, joint, wrist, 0.283)
    }
  })
  return (t: number, busy: boolean, a: T.Vector3, b: T.Vector3) => {
    const reach = Math.max(a.z, b.z)
    const lid = bun && busy ? T.MathUtils.smoothstep(-b.x, -0.125, 0.335) : 0
    crossing = lid * T.MathUtils.smoothstep(a.x, -0.04, 0.23)
    body.position.x = -0.088 * lid + 0.095 * crossing
    body.position.z =
      z + T.MathUtils.clamp((reach + 0.25) * 0.35, 0, 0.175) - 0.175 * lid + 0.08 * crossing
    legs.position.set(body.position.x * 0.78, 0, (body.position.z - z) * 0.78)
    body.rotation.y = -0.635 * lid + 0.86 * crossing
    body.rotation.x = busy
      ? T.MathUtils.clamp((reach + 0.48) * 0.75, 0.15, 0.66) - 0.08 * lid
      : 0.164 + 0.014 * Math.sin(t * 2)
    body.rotation.z = busy ? -0.17 * (a.x + b.x) : 0.026 * Math.sin(t)
    head.rotation.x = busy ? 0.28 - body.rotation.x * 0.74 : 0.09 + 0.047 * Math.sin(t * 2.6)
    head.rotation.y = busy ? a.x * 0.7 + 0.16 * lid : 0.25 * Math.sin(t * 0.64)
    lids.scale.y = blink(t, seed)
    limbs[0](a)
    limbs[1](b)
  }
}
