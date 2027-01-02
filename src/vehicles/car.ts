import * as T from 'three'
import { Batch, node, contact, enamel, matte, type V } from './geometry'
import { rig } from './person'

const finishes = [0x78b7af, 0xa54835, 0xebe7da, 0x4a5a69, 0x8d9da8]
const trim = 0x232e33,
  chrome = 0xbfc9c7,
  rubber = 0x1c1e21
const radius = 0.302,
  axle = 1.22
const glass = new T.MeshStandardMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  roughness: 0.18,
  metalness: 0.09,
  opacity: 0.26,
  transparent: true,
  depthWrite: false,
})
glass.forceSinglePass = true
function tire(parent: T.Group, x: number, z: number) {
  const pivot = node(parent, (z < 0 ? 'front' : 'rear') + (x < 0 ? 'Left' : 'Right'), [x, radius, z])
  const wheel = node(pivot, 'tire'),
    b = new Batch(),
    sg = Math.sign(x)
  const p = (u: number, y = 0, d = 0): V => [sg * u, y, d]
  b.rod(rubber, p(-0.078), p(0.078), radius, radius, 32)
  for (const sign of [-1, 1]) b.ring(rubber, p(sign * 0.071), 0.278, 0.024, undefined, 32)
  b.rod(0x33373a, p(0.077), p(0.095), 0.255, 0.23, 32)
  b.rod(trim, p(0.099), p(0.105), 0.216, 0.216, 32)
  b.ring(chrome, p(0.108), 0.213, 0.009)
  b.ring(0x606667, p(0.11), 0.136, 0.021)
  for (let j = 0; j < 5; j++) {
    const a = (j * 2 * Math.PI) / 5
    const point = (r: number, theta: number, d = 0.119) =>
      p(d, r * Math.cos(a + theta), r * Math.sin(a + theta))
    for (const i of [-1, 1])
      b.panel(
        chrome,
        point(0.05, 0),
        point(0.108, i * 0.025),
        point(0.208, i * 0.24),
        point(0.208, i * 0.41),
        point(0.079, i * 0.32),
      )
    b.rod(trim, point(0.047, 0, 0.122), point(0.047, 0, 0.128), 0.009)
  }
  b.rod(chrome, p(0.1), p(0.122), 0.073, 0.073, 20)
  b.rod(trim, p(0.122), p(0.128), 0.029, 0.029, 16)
  b.mesh(wheel, enamel, '五辐轮毂')
  return { pivot, wheel }
}
// Each transverse section controls half width, sill height and shoulder line.
// Wheel openings cut through the shell; tires rotate in the recessed wells.
function body(b: Batch, windows: Batch, paint: number, top: number) {
  const stations: [number, number, number, number][] = [
    [-1.877, 0.578, 0.244, 0.683],
    [-1.85, 0.681, 0.206, 0.724],
    [-1.772, 0.759, 0.19, 0.772],
    [-1.643, 0.807, 0.185, 0.824],
  ]
  for (const center of [-axle, axle]) {
    if (center > 0)
      stations.push(
        [-0.61, 0.833, 0.186, 0.926],
        [0.275, 0.831, 0.184, 0.961],
        [0.726, 0.835, 0.184, 0.979],
      )
    for (let i = 0; i <= 12; i++) {
      const a = (i * Math.PI) / 12
      const z = center - 0.344 * Math.cos(a)
      const y = i === 0 || i === 12 ? 0.18 : radius + 0.336 * Math.sin(a)
      const h = center < 0 ? 0.835 + (z + 1.565) * 0.12 : 0.982 + (z - 0.876) * 0.028
      stations.push([z, 0.836 + Math.sin(a) * 0.004, y, h])
    }
  }
  stations.push(
    [1.71, 0.812, 0.185, 1.007],
    [1.806, 0.765, 0.193, 0.994],
    [1.858, 0.701, 0.201, 0.966],
    [1.87, 0.619, 0.23, 0.931],
  )
  const rows = stations.map(
    ([z, x, y, h]) =>
      [
        [x - 0.019, y, z],
        [x, y + 0.041, z],
        [x, h - 0.144, z],
        [x - 0.005, h - 0.071, z],
        [x - 0.024, h - 0.016, z],
        [x - 0.062, h, z],
      ] as V[],
  )
  for (const i of [-1, 1]) {
    const mirror = ([x, y, z]: V): V => [i * x, y, z]
    for (let k = 1; k < rows.length; k++) {
      const p = rows[k - 1].map(mirror),
        q = rows[k].map(mirror)
      for (let j = 1; j < p.length; j++) b.panel(j === 1 ? trim : paint, p[j - 1], q[j - 1], q[j], p[j])
      const cavity = (a: V): V => [0.577 * i, a[1], a[2]]
      b.panel(trim, p[0], q[0], cavity(q[0]), cavity(p[0]))
    }
    for (const center of [-axle, axle])
      b.ring(trim, [i * 0.83, radius, center], 0.339, 0.014, [0, Math.PI / 2, 0], 22, 5, Math.PI)
    b.box(trim, [i * 0.804, 0.181, 0], [0.064, 0.063, 1.735], undefined, 0.12)
    b.box(chrome, [i * 0.838, 0.24, 0], [0.008, 0.018, 1.713])
    // Door shut lines and recessed pull handles.
    for (const z of [-0.8, 0.292, 1.282]) {
      const y = z > 1 ? 0.69 : 0.239
      b.chain(
        0x396464,
        [
          [i * 0.836, y, z > 1 ? 0.975 : z],
          [i * 0.838, 0.688, z > 1 ? 1.126 : z],
          [i * 0.836, 0.817, z],
          [i * 0.808, z > 0 ? 0.946 : 0.901, z],
        ],
        0.004,
      )
    }
    for (const z of [0.093, 1.045]) {
      const y = z > 1 ? 0.822 : 0.784
      b.oval(0x42736e, [i * 0.834, y, z], [0.009, 0.036, 0.115])
      b.box(chrome, [i * 0.852, y, z], [0.036, 0.031, 0.166], undefined, 0.19)
    }
    const a: V = [i * 0.775, 0.914, -0.937],
      c: V = [i * 0.751, 0.99, 1.749]
    const ra: V = [i * 0.619, 1.455, -0.366],
      rc: V = [i * 0.637, 1.448, 1.238]
    const point = (z: number): V => [i * 0.764, 0.948 + z * 0.035, z]
    const roof = (z: number): V => [i * 0.642, 1.467, z]
    windows.panel(0x628e99, a, ra, roof(0.309), point(0.309))
    windows.panel(0x365568, point(0.309), roof(0.309), rc, c)
    b.rod(trim, a, ra, 0.041)
    b.rod(top, [i * 0.646, 1.456, -0.366], [i * 0.793, 0.888, -0.937], 0.03, 0.034)
    b.panel(trim, point(0.235), roof(0.229), roof(0.382), point(0.387))
    b.panel(trim, point(1.057), roof(1.014), roof(1.057), point(1.11))
    b.panel(top, point(1.421), [i * 0.653, 1.459, 1.119], rc, c)
    b.rod(top, c, rc, 0.068, 0.054)
    b.panel(trim, a, [i * 0.814, 0.85, -0.937], [i * 0.815, 0.945, 1.714], c)
    b.rod(trim, [i * 0.738, 0.995, 1.756], [i * 0.648, 1.439, 1.236], 0.029)
    b.chain(trim, [a, point(0.309), point(1.057), c], 0.023)
    b.rod(chrome, [i * 0.781, 0.918, -0.898], [i * 0.784, 1.012, 1.621], 0.007)
    b.chain(trim, [ra, roof(0.18), roof(0.97), rc], 0.031)
    b.rod(top, ra, rc, 0.042)
    b.rod(trim, [i * 0.754, 0.96, -0.681], [i * 0.879, 1.016, -0.649], 0.022)
    b.oval(trim, [i * 0.889, 1.053, -0.653], [0.104, 0.064, 0.073])
    b.oval(paint, [i * 0.888, 1.068, -0.67], [0.103, 0.052, 0.072])
    b.oval(0xadbfc6, [i * 0.895, 1.052, -0.585], [0.079, 0.047, 0.021])
  }
  function closure(index: number) {
    const last = rows[index],
      opp = last.map(([x, y, z]): V => [-x, y, z])
    for (let k = 1; k < last.length; k++)
      b.panel(k === 1 ? trim : paint, last[k - 1], opp[k - 1], opp[k], last[k])
  }
  closure(0)
  closure(rows.length - 1)
  for (let k = 1; k < rows.length; k++) {
    const a = rows[k - 1][5],
      d = rows[k][5]
    if (d[2] < -0.85 || a[2] > 1.69) b.panel(paint, a, d, [-d[0], d[1], d[2]], [-a[0], a[1], a[2]])
  }
  b.box(trim, [0, 0.225, 0], [1.22, 0.111, 3.454], undefined, 0.04)
  b.box(paint, [0, 0.868, -0.941], [1.542, 0.088, 0.198])
  b.box(paint, [0, 0.934, 1.718], [1.529, 0.145, 0.125])
  windows.panel(
    0x8fbcc7,
    [-0.775, 0.914, -0.937],
    [0.775, 0.914, -0.937],
    [0.619, 1.455, -0.366],
    [-0.619, 1.455, -0.366],
  )
  windows.panel(
    0x385365,
    [-0.751, 0.99, 1.749],
    [0.751, 0.99, 1.749],
    [0.637, 1.448, 1.238],
    [-0.637, 1.448, 1.238],
  )
  b.box(top, [0, 1.464, 0.458], [1.287, 0.063, 1.703], undefined, 0.108)
  const cap: V[] = [
    [-0.638, 1.46, -0.379],
    [-0.531, 1.502, -0.312],
    [0, 1.538, -0.305],
    [0.531, 1.502, -0.312],
    [0.638, 1.46, -0.379],
  ]
  const rear = (p: V): V => [p[0], p[1], 1.334]
  const hem = (p: V): V => [p[0], 1.455, -0.375]
  for (let j = 1; j < cap.length; j++) {
    const start = cap[j - 1],
      end = cap[j]
    b.panel(top, start, rear(start), rear(end), end)
    b.panel(top, hem(start), start, end, hem(end))
    b.panel(top, rear(start), rear(hem(start)), rear(hem(end)), rear(end))
  }
  b.box(top, [0, 1.472, 1.326], [1.322, 0.062, 0.257], [0.044, 0, 0], 0.115)
  b.rod(trim, [0, 1.53, 0.927], [0, 1.593, 1.117], 0.012, 0.005)
  b.rod(trim, [-0.31, 1.056, 1.724], [0.34, 1.061, 1.717], 0.011)
  b.rod(trim, [0.36, 1.021, 1.754], [0.189, 1.06, 1.724], 0.016)
  for (const i of [-1, 1]) {
    b.rod(trim, [-0.296 + i * 0.313, 0.943, -0.913], [0.26 + i * 0.313, 0.953, -0.897], 0.009)
  }
}
function interior(b: Batch, root: T.Group) {
  const seat = 0x564e47,
    fabric = 0x8b7e6e
  for (const i of [-1, 1]) {
    node(root, i < 0 ? 'driverSeat' : 'passengerSeat', [i * 0.353, 0.55, 0.153])
    node(root, i < 0 ? 'leftDoor' : 'rightDoor', [i * 0.873, 0.41, 0.079])
    b.box(seat, [i * 0.355, 0.457, 0.115], [0.541, 0.19, 0.582], undefined, 0.145)
    b.box(seat, [i * 0.355, 0.753, 0.382], [0.535, 0.631, 0.149], [0.173, 0, 0], 0.145)
    b.box(fabric, [i * 0.355, 0.761, 0.314], [0.329, 0.484, 0.053], [0.173, 0, 0], 0.11)
    b.rod(steel, [i * 0.355, 1.038, 0.431], [i * 0.355, 1.2, 0.454], 0.015)
    b.box(seat, [i * 0.355, 1.161, 0.46], [0.281, 0.189, 0.135], undefined, 0.193)
    b.box(seat, [i * 0.419, 1.121, 1.273], [0.265, 0.177, 0.139], undefined, 0.164)
    b.box(trim, [i * 0.727, 0.654, 0.036], [0.073, 0.524, 1.796])
    b.box(seat, [i * 0.68, 0.726, 0.109], [0.093, 0.079, 0.636], undefined, 0.074)
    b.box(0x393c3f, [i * 0.681, 0.81, -0.165], [0.032, 0.062, 0.176], undefined, 0.16)
    b.box(chrome, [i * 0.654, 0.816, -0.165], [0.025, 0.017, 0.115])
  }
  b.box(seat, [0, 0.786, 1.281], [1.211, 0.582, 0.174], [0.088, 0, 0], 0.088)
  b.box(seat, [0, 0.488, 1.045], [1.201, 0.155, 0.581], undefined, 0.069)
  b.box(trim, [0, 0.76, -0.72], [1.493, 0.272, 0.435], undefined, 0.081)
  b.box(0x394649, [0, 0.781, -0.494], [1.393, 0.163, 0.021], undefined, 0.097)
  b.box(chrome, [0, 0.836, -0.471], [1.391, 0.011, 0.021])
  b.box(trim, [0, 0.854, -0.483], [0.321, 0.217, 0.031], [-0.081, 0, 0], 0.051)
  b.box(0x36505b, [0, 0.868, -0.459], [0.287, 0.148, 0.008], [-0.081, 0, 0])
  for (let i = 0; i < 3; i++)
    b.box(0xa8d2d8, [-0.065, 0.894 - i * 0.024, -0.448], [0.116 - i * 0.019, 0.008, 0.008])
  for (const x of [-0.44, -0.281, 0.567, -0.619]) {
    b.rod(0x101d22, [x, 0.839, -0.481], [x, 0.839, -0.442], 0.068, 0.068, 22)
    b.ring(chrome, [x, 0.839, -0.441], 0.068, 0.005, [0, 0, 0], 24, 5)
    if (x < -0.5 || x > 0) {
      for (let j = -1; j <= 1; j++) b.box(steel, [x, 0.839 + j * 0.023, -0.438], [0.096, 0.007, 0.008])
    } else {
      for (let j = -4; j <= 4; j++) {
        const a = j * 0.544
        b.box(
          white,
          [x + 0.051 * Math.sin(a), 0.839 + 0.051 * Math.cos(a), -0.44],
          [0.003, 0.009, 0.003],
          [0, 0, -a],
        )
      }
      b.rod(0xf3764b, [x, 0.839, -0.433], [x - 0.036, 0.849, -0.433], 0.004)
    }
  }
  b.box(trim, [0, 0.485, -0.052], [0.156, 0.226, 0.869], undefined, 0.052)
  b.rod(chrome, [0, 0.581, -0.13], [0, 0.683, -0.13], 0.013)
  b.oval(trim, [0, 0.689, -0.13], [0.037, 0.037, 0.047])
  b.rod(trim, [0, 1.37, -0.43], [0, 1.44, -0.409], 0.013)
  b.box(trim, [0, 1.372, -0.424], [0.266, 0.084, 0.034], undefined, 0.126)
  b.box(0x8eaaaf, [0, 1.372, -0.405], [0.245, 0.068, 0.006], undefined, 0.101)
  const axis = node(root, 'steeringColumn', [-0.351, 0.879, -0.296])
  axis.rotation.x = -0.394
  const steering = node(axis, 'steeringWheel'),
    w = new Batch()
  w.ring(trim, [0, 0, 0], 0.171, 0.017, [0, 0, 0], 36)
  w.box(trim, [0, 0, 0], [0.139, 0.111, 0.067], undefined, 0.17)
  w.box(chrome, [0, 0, 0.036], [0.041, 0.011, 0.005])
  for (const i of [-1, 1]) w.rod(trim, [0, 0, 0], [0.167 * i, 0, 0], 0.019)
  w.rod(trim, [0, -0.02, 0], [0, -0.171, 0], 0.019)
  w.mesh(steering)
  return steering
}
const steel = 0x596663,
  white = 0xf4f4e9
export function makeCar(variant = 0) {
  const root = new T.Group()
  root.name = '青瓷 · 两厢车'
  const shell = new Batch(),
    windows = new Batch(),
    cabin = new Batch(),
    brake = new Batch(),
    reverse = new Batch(),
    head = new Batch()
  const color = finishes[Math.abs(Math.floor(variant)) % finishes.length]
  body(shell, windows, color, variant === 0 ? 0xf6f2e7 : color)
  const wheels: ReturnType<typeof tire>[] = []
  for (const i of [-1, 1]) {
    for (const z of [-axle, axle]) wheels.push(tire(root, i * 0.733, z))
    // Recessed lamp assemblies and unmarked number plates.
    shell.box(trim, [i * 0.559, 0.598, -1.846], [0.335, 0.126, 0.096], [0, i * -0.229, 0], 0.166)
    head.box(white, [i * 0.558, 0.611, -1.892], [0.279, 0.067, 0.034], [0, i * -0.229, 0], 0.211)
    shell.box(0xffaa41, [i * 0.689, 0.609, -1.87], [0.031, 0.066, 0.024])
    shell.box(trim, [i * 0.558, 0.819, 1.852], [0.326, 0.128, 0.085], [0, i * 0.256, 0], 0.144)
    brake.box(white, [i * 0.572, 0.84, 1.895], [0.312, 0.061, 0.031], [0, i * 0.256, 0], 0.134)
    brake.box(white, [i * 0.742, 0.822, 1.805], [0.062, 0.096, 0.168], [0, i * 0.432, 0], 0.109)
    reverse.box(white, [i * 0.521, 0.792, 1.901], [0.132, 0.021, 0.027], [0, i * 0.256, 0])
    shell.box(0xef9a39, [i * 0.642, 0.792, 1.872], [0.09, 0.023, 0.023], [0, i * 0.256, 0])
    shell.box(0x971c23, [i * 0.591, 0.366, 1.879], [0.138, 0.028, 0.021])
  }
  shell.box(trim, [0, 0.395, -1.881], [1.032, 0.216, 0.041], undefined, 0.092)
  for (let i = 0; i < 4; i++) shell.box(steel, [0, 0.321 + i * 0.046, -1.905], [0.923, 0.008, 0.009])
  shell.box(trim, [0, 0.607, -1.883], [0.94, 0.067, 0.027])
  shell.box(chrome, [0, 0.623, -1.898], [0.889, 0.011, 0.007])
  shell.box(chrome, [0, 0.846, 1.882], [0.854, 0.016, 0.022])
  shell.box(trim, [0, 0.729, 1.879], [0.171, 0.026, 0.011])
  shell.box(trim, [0, 0.554, 1.876], [0.556, 0.185, 0.022], undefined, 0.067)
  shell.box(0x386184, [0, 0.554, 1.891], [0.439, 0.129, 0.016])
  shell.box(0x386184, [0, 0.424, -1.918], [0.439, 0.129, 0.016])
  brake.box(white, [0, 1.459, 1.46], [0.369, 0.026, 0.018])
  const steering = interior(cabin, root)
  shell.mesh(root, enamel, '车身与外饰')
  cabin.mesh(root, matte, '内饰与仪表')
  windows.mesh(root, glass, '玻璃').castShadow = false
  const stop = new T.MeshStandardMaterial(),
    back = new T.MeshStandardMaterial(),
    lamps = new T.MeshStandardMaterial()
  brake.mesh(root, stop, '制动灯')
  reverse.mesh(root, back, '倒车灯')
  head.mesh(root, lamps, '近光灯')
  const driver = rig(variant ? 2 + variant : 94, 'driver')
  root.add(driver.root)
  const belt = new Batch()
  const webbing: V[] = [
    [-0.621, 1.139, 0.283],
    [-0.509, 1.064, 0.101],
    [-0.47, 1.003, 0.09],
    [-0.342, 0.865, 0.054],
    [-0.224, 0.701, 0.087],
    [-0.156, 0.586, 0.119],
  ]
  for (let k = 1; k < webbing.length; k++) {
    const a = webbing[k - 1],
      b = webbing[k]
    const edge = (p: V): V => [p[0] - 0.036, p[1] - 0.024, p[2] + 0.001]
    belt.panel(0x272829, a, edge(a), edge(b), b)
  }
  belt.box(0x484849, [-0.157, 0.585, 0.126], [0.056, 0.066, 0.04], [0, 0, 0.34], 0.13)
  belt.box(0xb32a25, [-0.155, 0.611, 0.104], [0.041, 0.017, 0.007], [0, 0, 0.34])
  belt.mesh(driver.root, matte, '驾驶座安全带')
  const pivot = steering.parent!
  const wheelRotation = new T.Quaternion(),
    wheelPoint = new T.Vector3()
  const palm = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0))
  const grip = new T.Quaternion()
  const poseDriver = (turn: number) => {
    // Sample opposite points on the wheel in the tilted steering column's
    // local frame. Both hands rotate tangentially with the rim.
    wheelRotation.multiplyQuaternions(pivot.quaternion, steering.quaternion)
    grip.multiplyQuaternions(wheelRotation, palm)
    driver.pose(
      [-0.354, 0.539, 0.178],
      -0.056,
      0.42 * turn,
      (i) => [
        [-0.35 + i * 0.091, 0.293, -0.379],
        wheelPoint
          .set(i * 0.171, 0, 0)
          .applyQuaternion(wheelRotation)
          .add(pivot.position)
          .toArray(),
        0.21,
        grip,
      ],
      performance.now() * 0.001,
    )
  }
  poseDriver(0)
  contact(root, 0, 0, 1.313, 2.41)
  function update(
    distance: number,
    speed: number,
    steer: number,
    braking: boolean,
    occupied: boolean,
    firstPerson: boolean,
    dusk: boolean,
  ) {
    for (const { pivot, wheel } of wheels) {
      if (pivot.position.z < 0) pivot.rotation.y = steer
      wheel.rotation.x = -distance / radius
    }
    steering.rotation.z = steer * 3.8
    driver.root.visible = occupied && !firstPerson
    if (driver.root.visible) poseDriver(steer)
    stop.color.setHex(0x952128)
    stop.emissive.setHex(braking ? 0xff2615 : dusk ? 0xb21b15 : 0x3e0706)
    stop.emissiveIntensity = braking ? 2.1 : 0.86
    back.color.setHex(0xc2beb5)
    back.emissive.setHex(speed < -0.08 ? 0xfff4d9 : 0)
    lamps.color.setHex(0xd7e1db)
    lamps.emissive.setHex(dusk && occupied ? 0xffedbe : 0)
    lamps.emissiveIntensity = 1.7
  }
  update(0, 0, 0, false, false, false, false)
  return { root, update }
}
