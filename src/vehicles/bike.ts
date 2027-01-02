import * as T from 'three'
import { Batch, node, contact, enamel, matte, type V } from './geometry'
import { rig } from './person'

const ivory = 0xf9df9a,
  metal = 0x98a2a4,
  steel = 0x424949,
  rubber = 0x222529,
  leather = 0x764331
const radius = 0.345,
  wheelbase = 1.14

function wheel(parent: T.Group, z: number, name: string) {
  const group = node(parent, name, [0, radius, z]),
    b = new Batch()
  b.ring(rubber, [0, 0, 0], 0.32, 0.025, undefined, 44, 8)
  b.ring(metal, [0, 0, 0], 0.298, 0.01, undefined, 44)
  for (const s of [-1, 1]) {
    b.ring(0xbfb69f, [0.018 * s, 0, 0], 0.306, 0.003, undefined, 44, 4)
    for (let k = 0; k < 12; k++) {
      const a = ((k + (s > 0 ? 0.5 : 0)) * Math.PI) / 6
      b.rod(metal, [s * 0.033, 0, 0], [0, Math.cos(a) * 0.297, Math.sin(a) * 0.297], 0.0018, 0.0018, 4)
    }
  }
  b.rod(metal, [-0.068, 0, 0], [0.068, 0, 0], 0.023)
  b.rod(0xffb334, [0, 0.183, 0], [0, 0.256, 0], 0.014)
  b.mesh(group, matte, '铝圈与辐条')
  return group
}
function mudguard(b: Batch, z: number, front: boolean) {
  const a0 = front ? -0.83 : -1.48,
    a1 = front ? 1.63 : 1.3
  const point = (s: number, a: number): V => [
    s * 0.034,
    radius + 0.363 * Math.cos(a),
    z + 0.363 * Math.sin(a),
  ]
  for (let i = 0; i < 20; i++) {
    const t = a0 + ((a1 - a0) * i) / 20,
      t2 = a0 + ((a1 - a0) * (i + 1)) / 20
    b.panel(ivory, point(-1, t), point(1, t), point(1, t2), point(-1, t2))
    for (const s of [-1, 1]) b.rod(metal, point(s, t), point(s, t2), 0.003, 0.003, 4)
  }
}
export function makeBike(variant = 0) {
  const root = new T.Group()
  root.name = '白马 · 通勤车'
  const lean = node(root, 'frame')
  const rear = wheel(lean, wheelbase / 2, 'wheelRear'),
    steerAxis = node(lean, 'steer', [0, 0, -wheelbase / 2])
  const front = wheel(steerAxis, 0, 'wheelFront')
  const frame = new Batch(),
    fork = new Batch()
  const crank: V = [0, 0.31, -0.01],
    seat: V = [0, 0.822, 0.148],
    stem: V = [0, 0.813, -0.475]
  frame.rod(ivory, crank, seat, 0.025)
  frame.rod(metal, seat, [0, 0.915, 0.175], 0.017)
  frame.rod(ivory, [0, 0.705, -0.511], stem, 0.029)
  frame.chain(ivory, [crank, [0, 0.395, -0.253], [0, 0.712, -0.511]], 0.026)
  frame.chain(
    ivory,
    [
      [0, 0.524, 0.058],
      [0, 0.517, -0.183],
      [0, 0.783, -0.484],
    ],
    0.019,
  )
  frame.rod(steel, [-0.123, 0.31, -0.01], [0.123, 0.31, -0.01], 0.029)
  frame.oval(leather, [0, 0.923, 0.197], [0.096, 0.036, 0.105])
  frame.oval(leather, [0, 0.921, 0.106], [0.046, 0.026, 0.094])
  node(lean, 'seat', [0, 0.946, 0.172])
  for (const s of [-1, 1]) {
    const hub: V = [s * 0.063, radius, 0.57]
    frame.rod(ivory, hub, seat, 0.012)
    frame.rod(ivory, hub, crank, 0.013)
    frame.chain(
      steel,
      [hub, [s * 0.085, 0.749, 0.697], [s * 0.085, 0.749, 0.239], [0, 0.785, 0.13]],
      0.009,
    )
    frame.rod(steel, hub, [s * 0.085, 0.749, 0.451], 0.008)
    frame.rod(steel, hub, [s * 0.04, 0.507, 0.89], 0.004)
    fork.chain(
      ivory,
      [
        [s * 0.049, radius, 0],
        [s * 0.044, 0.514, 0.032],
        [0, 0.736, 0.064],
      ],
      0.015,
    )
    fork.rod(steel, [s * 0.055, radius, 0], [s * 0.043, 0.39, 0.355], 0.004)
  }
  frame.box(steel, [0, 0.752, 0.509], [0.177, 0.019, 0.403], undefined, 0.09)
  frame.box(0xe4422e, [0, 0.731, 0.718], [0.093, 0.034, 0.024])
  frame.rod(steel, [0.073, 0.31, -0.01], [0.103, 0.31, -0.01], 0.089, 0.089, 20)
  frame.ring(metal, [0.1, 0.31, -0.01], 0.087, 0.006)
  frame.rod(steel, [0.06, 0.345, 0.57], [0.083, 0.345, 0.57], 0.037, 0.037, 16)
  frame.rod(steel, [0.081, 0.397, -0.01], [0.081, 0.381, 0.57], 0.005)
  frame.rod(steel, [0.081, 0.223, -0.01], [0.081, 0.308, 0.57], 0.005)
  mudguard(frame, 0.57, false)
  mudguard(fork, 0, true)
  frame.mesh(lean, enamel, '钢架 · 货架 · 传动')
  const stand = node(lean, 'stand', [-0.026, 0.31, 0.154])
  const leg = new Batch()
  leg.rod(steel, [0, 0, 0], [-0.145, -0.285, 0.071], 0.011)
  leg.mesh(stand)
  fork.rod(metal, [0, 0.812, 0.095], [0, 1.017, 0.144], 0.017)
  for (const s of [-1, 1]) {
    fork.chain(
      metal,
      [
        [0, 1.015, 0.144],
        [0.115 * s, 1.021, 0.16],
        [s * 0.211, 1.055, 0.224],
        [s * 0.3, 1.055, 0.221],
      ],
      0.013,
    )
    const handle = (x: number): V => [s * x, 1.055, 0.222]
    fork.rod(leather, handle(0.199), handle(0.311), 0.021, 0.021, 16)
    fork.rod(steel, handle(0.195), handle(0.205), 0.022, 0.023, 12)
    fork.rod(steel, handle(0.308), handle(0.315), 0.022, 0.022, 12)
    fork.rod(metal, handle(0.315), handle(0.316), 0.015, 0.014, 12)
    fork.rod(rubber, handle(0.316), handle(0.317), 0.009, 0.009, 10)
    fork.chain(
      steel,
      [
        [s * 0.184, 1.049, 0.207],
        [s * 0.199, 1.042, 0.175],
        [s * 0.272, 1.035, 0.171],
        [s * 0.286, 1.033, 0.175],
      ],
      0.0055,
      6,
    )
    fork.chain(
      rubber,
      [
        [s * 0.184, 1.049, 0.207],
        [s * 0.178, 0.916, 0.077],
        [s * 0.057, 0.835, 0.045],
        [0, 0.565, 0.033],
      ],
      0.004,
    )
    node(steerAxis, s < 0 ? 'leftGrip' : 'rightGrip', [s * 0.255, 1.055, 0.222])
    fork.rod(steel, [s * 0.053, 0.345, 0], [s * 0.089, 0.753, -0.129], 0.008)
  }
  fork.oval(metal, [-0.149, 1.054, 0.185], [0.031, 0.027, 0.031])
  // Tapered open wire basket, carried with the fork.
  for (let j = 0; j < 6; j++) {
    const y = 0.759 + j * 0.04,
      x = 0.149 + j * 0.008,
      z = 0.115 + j * 0.005
    fork.chain(
      steel,
      [
        [-x, y, -0.129 - z],
        [x, y, -0.129 - z],
        [x, y, -0.129 + z],
        [-x, y, -0.129 + z],
        [-x, y, -0.129 - z],
      ],
      j === 5 ? 0.006 : 0.0025,
      5,
    )
  }
  for (let j = -5; j <= 5; j++) {
    for (const s of [-1, 1]) {
      fork.rod(
        steel,
        [j * 0.0298, 0.759, -0.129 + s * 0.115],
        [j * 0.0378, 0.959, -0.129 + s * 0.14],
        0.0025,
        0.0025,
        4,
      )
      fork.rod(
        steel,
        [s * 0.149, 0.759, -0.129 + j * 0.023],
        [s * 0.189, 0.959, -0.129 + j * 0.028],
        0.0025,
        0.0025,
        4,
      )
    }
  }
  fork.box(steel, [0, 0.759, -0.129], [0.298, 0.009, 0.23])
  fork.rod(metal, [0, 0.719, -0.242], [0, 0.719, -0.179], 0.038)
  fork.rod(0xfff7d9, [0, 0.719, -0.25], [0, 0.719, -0.242], 0.033)
  fork.mesh(steerAxis, enamel, '车把与前篮')
  const rider = rig(variant ? 2 + variant : 94, variant === 1 ? 'courier' : 'commuter', true)
  lean.add(rider.root)
  const grips = [-1, 1].map((i) =>
    new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, (i * Math.PI) / 2, 0)),
  )
  const hands = grips.map((q) => q.clone())
  const pedals = [-1, 1].map((s) => {
    const group = node(lean, s < 0 ? 'pedalLeft' : 'pedalRight', crank)
    const b = new Batch()
    b.rod(metal, [s * 0.109, 0, 0], [s * 0.109, 0.154, 0], 0.012)
    b.box(rubber, [s * 0.151, 0.154, 0], [0.102, 0.025, 0.064])
    b.mesh(group)
    return group
  })
  contact(root, 0, 0, 0.42, 1.24)
  let phase = 0,
    previous = 0
  function update(
    distance: number,
    speed: number,
    steer: number,
    _braking: boolean,
    occupied: boolean,
    firstPerson: boolean,
    _dusk: boolean,
  ) {
    const d = distance - previous
    previous = distance
    if (occupied && !_braking) phase -= d * 1.65
    const moving = Math.min(Math.abs(speed) / 0.72, 1)
    stand.visible = !occupied
    lean.rotation.z = occupied ? T.MathUtils.clamp((steer * speed * speed) / 15, -0.31, 0.31) : 0.118
    steerAxis.rotation.y = steer
    rear.rotation.x = front.rotation.x = -distance / radius
    pedals[0].rotation.x = phase + Math.PI
    pedals[1].rotation.x = phase
    rider.root.visible = occupied && !firstPerson
    if (!rider.root.visible) return
    rider.pose(
      [-0.063 * (1 - moving), 0.979 - 0.103 * (1 - moving), 0.167 - 0.159 * (1 - moving)],
      0.461,
      steer * 0.41,
      (i) => {
        const a = phase + (i < 0 ? Math.PI : 0)
        const hand: V = [
          i * 0.255 * Math.cos(steer) + 0.222 * Math.sin(steer),
          1.055,
          -0.57 + 0.222 * Math.cos(steer) - i * 0.255 * Math.sin(steer),
        ]
        const ankle: V = [i * 0.151, 0.401 + 0.154 * Math.cos(a), 0.049 + 0.154 * Math.sin(a)]
        if (i < 0) {
          ankle[0] -= 0.105 * (1 - moving)
          ankle[1] = 0.079 + (ankle[1] - 0.079) * moving
          ankle[2] *= moving
        }
        const side = i < 0 ? 0 : 1
        return [ankle, hand, 0, hands[side].multiplyQuaternions(steerAxis.quaternion, grips[side])]
      },
      performance.now() * 0.001,
    )
  }
  update(0, 0, 0, false, false, false, false)
  return { root, update }
}
