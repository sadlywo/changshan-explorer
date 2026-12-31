import * as T from 'three'
import { Draft, v } from './mesh'

export function vendor(root: T.Group, bun: boolean) {
  const skin = bun ? '#e4af88' : '#c99067',
    hair = '#28201c',
    coat = bun ? '#f1e4ca' : '#45505a'
  const apron = bun ? '#416c61' : '#953928',
    band = bun ? '#284b3e' : '#732616'
  const stand = new Draft(),
    torso = new Draft(),
    face = new Draft()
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
  torso.box(apron, 0, 0.318, 0.129, 0.281, 0.285, 0.02)
  torso.box(band, 0, 0.452, 0.14, 0.282, 0.012, 0.009)
  torso.box(band, 0.012, 0.076, 0.146, 0.218, 0.124, 0.016)
  torso.box(apron, 0.012, 0.067, 0.155, 0.205, 0.113, 0.008)
  for (const i of [-1, 1]) {
    torso.rod(apron, v(0.114 * i, 0.43, 0.129), v(0.091 * i, 0.547, 0.046), 0.018)
    torso.oval('#c49d5f', 0.114 * i, 0.427, 0.142, 0.008)
  }
  torso.mount(body, 'apron')
  const head = new T.Group()
  head.name = 'head'
  head.position.set(0, 0.636, 0.012)
  body.add(head)
  face.oval(skin, 0, 0.051, 0.012, 0.092, 0.122, 0.099, true)
  face.oval(skin, 0, 0.009, 0.026, 0.081, 0.085, 0.084, true)
  face.oval(hair, 0, 0.086, -0.006, 0.102, 0.107, 0.11, true)
  face.oval(hair, 0, 0.119, 0.064, 0.077, 0.032, 0.042)
  face.oval(skin, 0, 0.032, 0.108, 0.012, 0.024, 0.014)
  face.oval(skin, 0, 0.018, 0.114, 0.016, 0.012, 0.014)
  for (const i of [-1, 1]) {
    face.oval(skin, i * 0.09, 0.032, 0, 0.014, 0.027, 0.016)
    face.oval(hair, i * 0.081, 0.083, 0.045, 0.013, 0.048, 0.021)
    face.oval('#593a2e', i * 0.035, 0.068, 0.103, 0.021, 0.004, 0.004)
    face.oval('#382725', i * 0.034, 0.048, 0.105, 0.012, 0.005, 0.005)
    face.oval('#ffe9d2', i * 0.034 + 0.002, 0.05, 0.109, 0.0018)
    face.rod('#9a5144', v(0, -0.012, 0.108), v(i * 0.02, -0.008, 0.106), 0.003)
  }
  if (bun) {
    face.oval(hair, 0, 0.129, -0.106, 0.068, 0.064, 0.066, true)
    face.tube('#ece4cc', 0, 0.119, 0, 0.112, 0.03, 0.106, 1.07)
    face.oval('#ece4cc', 0, 0.118, 0.109, 0.109, 0.009, 0.076)
  } else {
    face.oval('#292f33', 0, 0.144, 0, 0.109, 0.068, 0.116, true)
    face.tube('#262930', 0, 0.115, 0, 0.11, 0.04, 0.108, 1.05)
    face.oval('#333c41', 0, 0.105, 0.111, 0.098, 0.009, 0.078)
  }
  face.mount(head, 'portrait')
  const limbs = [-1, 1].map((i) => {
    const a = new Draft(),
      b = new Draft()
    a.tube(coat, 0, 0.5, 0, 0.068, 0.99, 0.053, 1, 12)
    a.oval(coat, 0, 0, 0, 0.068, 0.19, 0.067)
    a.tube(bun ? '#d4c8ad' : '#303c45', 0, 0.907, 0, 0.061, 0.146, 0.06, 1, 12)
    b.tube(skin, 0, 0.5, 0, 0.044, 1, 0.03, 1, 12)
    b.oval(skin, 0, 0, 0, 0.044, 0.119, 0.044)
    b.oval(skin, 0, 1, 0, 0.041, 0.126, 0.044)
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
    limbs[0](a)
    limbs[1](b)
  }
}
