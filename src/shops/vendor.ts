import * as T from 'three'
import { Batch } from '../vehicles/geometry'
import { blink, eyes, portrait } from '../vehicles/portrait'
import { Draft, v } from './mesh'

export function vendor(root: T.Group, bun: boolean) {
  const skin = bun ? '#e4af88' : '#c99067',
    coat = bun ? '#f1e4ca' : '#45505a'
  const apron = bun ? '#416c61' : '#953928',
    band = bun ? '#284b3e' : '#732616'
  const stand = new Draft(),
    torso = new Draft(),
    face = new Batch()
  const z = -0.735,
    h = bun ? 1.39 : 1.45
  for (const i of [-1, 1]) {
    stand.tube('#3b3834', i * 0.112, 0.445, z, 0.072, 0.77, 0.092)
    stand.oval('#292424', i * 0.112, 0.07, z + 0.035, 0.074, 0.064, 0.152)
  }
  stand.mount(root, 'vendorFeet')
  // Chest pivot at the waist. Everything above it follows the lean.
  const body = new T.Group()
  body.name = 'vendor'
  body.position.set(0, h - 0.52, z)
  root.add(body)
  torso.tube(coat, 0, 0.23, 0, 0.174, 0.53, bun ? 0.19 : 0.209, 0.68)
  torso.oval(coat, 0, 0.485, 0, bun ? 0.207 : 0.228, 0.081, 0.123, true)
  torso.tube(skin, 0, 0.55, 0, 0.059, 0.16, 0.048, 0.9)
  torso.ring(band, 0, 0.556, 0, 0.065, 0.012)
  torso.tube(apron, 0, 0.015, 0, 0.204, 0.395, 0.18, 0.76)
  torso.tube(band, 0, 0.178, 0, 0.187, 0.041, 0.184, 0.775)
  torso.box(apron, 0, 0.318, 0.145, 0.281, 0.285, 0.024)
  torso.box(band, 0, 0.452, 0.14, 0.282, 0.012, 0.009)
  torso.box(band, 0.012, 0.076, 0.146, 0.218, 0.124, 0.016)
  torso.box(apron, 0.012, 0.067, 0.155, 0.205, 0.113, 0.008)
  for (const i of [-1, 1]) {
    torso.rod(apron, v(i * 0.114, 0.416, 0.142), v(i * 0.109, 0.495, 0.116), 0.018)
    torso.rod(apron, v(i * 0.109, 0.495, 0.116), v(i * 0.088, 0.559, 0.051), 0.018)
    torso.oval('#c49d5f', 0.114 * i, 0.427, 0.159, 0.008)
  }
  torso.mount(body, 'apron')
  const head = new T.Group()
  head.name = 'head'
  head.position.set(0, 0.636, 0.012)
  body.add(head)
  const seed = bun ? 43 : 60
  portrait(face, seed, bun ? 'steamer' : 'baker', bun ? 0xe4af88 : 0xc99067)
  const skull = face.mesh(head, undefined, 'portrait')
  skull.rotation.y = Math.PI
  skull.position.y = -0.028
  const gaze = new Batch()
  eyes(gaze, seed)
  const lids = gaze.mesh(skull, undefined, 'eyes')
  lids.position.y = 0.072
  for (const i of [-1, 1]) {
    const tag = new Draft()
    tag.rod('#cfa67b', v(0.094 * i, 0.088, 0.161), v(0.065 * i, 0.134, 0.161), 0.003)
    tag.rod('#e9d9b5', v(0.095 * i, 0.087, 0.161), v(0.034 * i, 0.086, 0.161), 0.002)
    tag.mount(body, 'stitch')
  }
  const limbs = [-1, 1].map((i) => {
    const a = new Draft(),
      b = new Draft()
    a.tube(coat, 0, 0.5, 0, 0.068, 0.99, 0.053, 1, 12)
    a.oval(coat, 0, 0, 0, 0.068, 0.19, 0.067)
    a.tube(bun ? '#d4c8ad' : '#303c45', 0, 0.907, 0, 0.061, 0.146, 0.06, 1, 12)
    b.tube(skin, 0, 0.5, 0, 0.044, 1, 0.03, 1, 12)
    b.oval(skin, 0, 0, 0, 0.044, 0.119, 0.044)
    b.oval(skin, 0, 0.99, 0, 0.037, 0.109, 0.042, true)
    for (let finger = 0; finger < 4; finger++)
      b.oval(skin, i * 0.006, 1.084, (finger - 1.5) * 0.014, 0.024, 0.067 - finger * 0.004, 0.01, true)
    b.oval(skin, -i * 0.031, 0.98, 0.019, 0.018, 0.084, 0.019)
    const upper = a.mount(root, 'sleeve'),
      lower = b.mount(root, i < 0 ? 'tongsHand' : 'bagHand')
    const joint = v(),
      delta = v(),
      axis = v(),
      up = v(0, 1)
    const pose = (node: T.Mesh, start: T.Vector3, end: T.Vector3) => {
      node.position.copy(start)
      axis.subVectors(end, start)
      node.scale.y = axis.length()
      node.quaternion.setFromUnitVectors(up, axis.normalize())
    }
    return (target: T.Vector3) => {
      const shoulder = v(i * 0.177, 0.49, 0.014)
        .applyQuaternion(body.quaternion)
        .add(body.position)
      delta.subVectors(target, shoulder)
      const d = delta.length()
      delta.normalize()
      joint.set(i * 0.56, -1, -0.35)
      joint
        .addScaledVector(delta, -joint.dot(delta))
        .normalize()
        .multiplyScalar(Math.sqrt(Math.max(0, 0.332 ** 2 - (d * 0.5) ** 2)))
        .add(shoulder)
        .addScaledVector(delta, d * 0.5)
      pose(upper, shoulder, joint)
      pose(lower, joint, target)
    }
  })
  return (t: number, busy: boolean, a: T.Vector3, b: T.Vector3) => {
    const reach = Math.max(a.z, b.z)
    body.position.z = z + T.MathUtils.clamp((reach + 0.25) * 0.35, 0, 0.175)
    body.rotation.x = busy
      ? T.MathUtils.clamp((reach + 0.48) * 0.75, 0.15, 0.66)
      : 0.164 + 0.014 * Math.sin(t * 2)
    body.rotation.z = busy ? -0.17 * (a.x + b.x) : 0.026 * Math.sin(t)
    head.rotation.x = busy ? 0.28 - body.rotation.x * 0.74 : 0.09 + 0.047 * Math.sin(t * 2.6)
    head.rotation.y = busy ? a.x * 0.7 : 0.25 * Math.sin(t * 0.64)
    lids.scale.y = blink(t, seed)
    limbs[0](a)
    limbs[1](b)
  }
}
