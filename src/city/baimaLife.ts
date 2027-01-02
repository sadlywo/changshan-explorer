import * as T from 'three'
import type { Batch } from '../world/batch'
import { Batch as Detail } from '../vehicles/geometry'
import { rig } from '../vehicles/person'

// Local +Z faces the square. The people and their possessions are fictional.
// The stop at the park remains free, as does the path behind the occupied bench.
let animate: ((t: number, visible?: boolean) => void) | undefined
export function updateBaima(t: number, visible: boolean) {
  animate?.(t, visible)
}

function palmFan(parent: T.Group) {
  const d = new Detail()
  d.rod(0x9f6c34, [0, -0.109, 0], [0, 0.136, 0], 0.007, 0.004)
  d.oval(0xb57f45, [0, 0.198, 0], [0.126, 0.133, 0.005], undefined, 24)
  d.oval(0xe0be78, [0, 0.198, 0], [0.119, 0.127, 0.007], undefined, 24)
  for (let k = -8; k <= 8; k++) {
    const a = k * 0.27
    d.rod(
      k % 2 ? 0xad7938 : 0xf7d99b,
      [0, 0.072, -0.006],
      [Math.sin(a) * 0.117, 0.198 + Math.cos(a) * 0.124, -0.007],
      0.0024,
      0.001,
      4,
    )
  }
  return d.mesh(parent, undefined, '蒲扇')
}

export function shadeBench(b: Batch, x: number, z: number) {
  const group = new T.Group()
  group.userData.liveActor = true
  group.applyMatrix4(b.parent)
  b.group.add(group)
  for (const u of [-0.386, 0.369]) b.ao(x + u * 0.698, z + 0.579, 0.63, 0.54, 0.157)
  const local = new T.Group()
  local.position.set(x, 0.146, z)
  group.add(local)
  const uncle = rig(41, 'elder'),
    aunt = rig(22, 'resident')
  local.add(aunt.root, uncle.root)
  uncle.root.position.set(0.388, 0, 0.015)
  aunt.root.position.set(-0.426, 0, 0.024)
  // Use the same rig as the walkers, with a silver streak in the resident's hair.
  const colors = aunt.mesh.geometry.getAttribute('color'),
    wool = new T.Color(0x2d211f),
    dye = new T.Color(0x675754)
  const hair = new T.Color(0x382926),
    streaks = new T.Color(0xafa6a0)
  for (let i = 0; i < colors.count; i++)
    if (
      Math.abs(colors.getX(i) - wool.r) +
        Math.abs(colors.getY(i) - wool.g) +
        Math.abs(colors.getZ(i) - wool.b) <
      0.0001
    )
      colors.setXYZ(i, dye.r, dye.g, dye.b)
    else if (
      Math.abs(colors.getX(i) - hair.r) +
        Math.abs(colors.getY(i) - hair.g) +
        Math.abs(colors.getZ(i) - hair.b) <
      0.0001
    )
      colors.setXYZ(i, streaks.r, streaks.g, streaks.b)
  uncle.root.rotation.y = Math.PI - 0.264
  aunt.root.rotation.y = Math.PI + 0.296
  const fan = palmFan(uncle.root)
  const animateNow = (t: number, visible = true) => {
    group.visible = visible
    if (!visible) return
    const conversation = Math.sin(t * 0.84)
    const wave = Math.sin(t * 4.53) * (0.75 + 0.25 * Math.cos(t * 0.91))
    const x = -0.202 + 0.012 * wave,
      y = 0.804 + wave * 0.042,
      z = -0.404 + wave * 0.044
    uncle.pose(
      [0, 0.528, 0],
      0.126 + conversation * 0.024,
      -0.484 + conversation * 0.181,
      (i) => [[i * 0.144, 0.08, -0.413 - 0.046 * i], i < 0 ? [x, y, z] : [0.129, 0.669, -0.312], 0],
      t,
    )
    fan.position.set(x, y - 0.012, z)
    fan.rotation.set(0.112 + wave * 0.636, 0.252, -0.041 + wave * 0.129)
    aunt.pose(
      [0, 0.526, 0],
      0.112 + Math.sin(t * 2.91) * 0.026,
      0.496 + 0.124 * Math.cos(t * 1.15),
      (i) => [
        [i * 0.087, 0.08, -0.403 + 0.04 * i],
        i < 0 ? [-0.082, 0.739 + 0.062 * conversation, -0.391] : [0.108, 0.662, -0.336],
        0,
      ],
      t,
    )
  }
  animateNow(0)
  animate = animateNow

  const d = new Detail()
  // Lidded tea flask, a basket with pomelos, and two looped handles.
  d.rod(0x34484b, [0, 0.448, 0], [0, 0.69, 0], 0.051)
  d.rod(0xb7bcb4, [0, 0.63, 0], [0, 0.644, 0], 0.052)
  d.rod(0x67726a, [0, 0.662, 0], [0, 0.72, 0], 0.051, 0.048)
  d.rod(0xb07b40, [-0.832, 0.449, 0], [-0.832, 0.667, 0], 0.12, 0.16, 20)
  for (let k = 0; k < 8; k++)
    d.ring(
      k === 7 ? 0xaa6032 : 0xc59458,
      [-0.832, 0.466 + 0.028 * k, 0],
      0.123 + 0.0054 * k,
      k === 7 ? 0.009 : 0.004,
      [Math.PI / 2, 0, 0],
      20,
    )
  for (const s of [-1, 1]) {
    d.ring(0xa36d36, [-0.832, 0.66, s * 0.067], 0.143, 0.009, [0, 0, 0], 20, 6, Math.PI)
    d.oval(s < 0 ? 0xced045 : 0xe9b542, [-0.832 + s * 0.075, 0.657, 0], [0.077, 0.084, 0.075])
    d.oval(0x48632b, [-0.832 + s * 0.05, 0.734, 0.024], [0.039, 0.009, 0.017], [0.11, -0.74 * s, 0.24])
  }
  d.mesh(local, undefined, '胡柚与茶杯')
}
