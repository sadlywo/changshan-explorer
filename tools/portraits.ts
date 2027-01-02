import * as T from 'three'
import { makePerson, makeVehicle } from '../src/vehicles'
import { vendor } from '../src/shops/vendor'
import { createStall } from '../src/shops'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { standingPerson } from './person-export'
const r = new T.WebGLRenderer({ antialias: true })
r.setSize(1440, 900)
const camera = new T.PerspectiveCamera(30, 1.6, 0.01, 65)
export function photo(key: string) {
  camera.fov = 30
  camera.updateProjectionMatrix()
  const scene = new T.Scene(),
    sun = new T.DirectionalLight(0xffebd6, 2.06)
  sun.position.set(-3, 5, -3)
  const rim = new T.DirectionalLight(0xffefd7, 2.3)
  rim.position.set(2, 3, 3)
  scene.background = new T.Color('#d4dfdb')
  const floor = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshLambertMaterial({ color: 0xaaa698 }))
  floor.rotation.x = -Math.PI / 2
  scene.add(sun, rim, new T.HemisphereLight(0xedf4ff, 0xe0b89f, 1.79), floor)
  const at = (x: number, y: number, z: number, h: number) => {
    camera.position.set(x, y, z)
    camera.lookAt(0, h, 0)
  }
  function walker(id: number, role: string, x = 0, yaw = -0.32, speed = 0, t = 0.42) {
    const f = makePerson(id, role)
    f.root.position.x = x
    f.root.rotation.y = yaw
    for (let i = 1; i <= 30; i++) f.update((t * i) / 30, speed)
    scene.add(f.root)
  }
  if (key === 'street' || key === 'market' || key === 'chores') {
    const jobs = [
      'customer',
      'resident',
      'elder',
      'commuter',
      'clerk',
      'courier',
      'customer',
      'cleaner',
      'commuter',
      'elder',
      'resident',
      'customer',
    ]
    const start = key === 'street' ? 0 : key === 'market' ? 4 : 8
    for (let i = 0; i < 4; i++)
      walker(start + i + 19, jobs[start + i], (i - 1.5) * 0.805, 0.28 - 0.22 * i, 0.87)
    at(0, 1.25, -4.46, 0.9)
  } else if (key === 'liftLid' || key === 'serveBun') {
    const stall = createStall('bun')
    stall.update(1.4, key === 'liftLid' ? 0.17 : 0.69, true, 8, true, 1)
    scene.add(stall.root)
    camera.position.set(0.62, 1.51, 1.38)
    camera.lookAt(0, 1.335, -0.34)
    camera.fov = 43
    camera.updateProjectionMatrix()
  } else if (key === 'shop') {
    for (const s of [-1, 1]) {
      const group = new T.Group()
      group.position.x = 0.287 * s
      group.rotation.y = Math.PI
      scene.add(group)
      vendor(group, s > 0)(
        1.63,
        false,
        new T.Vector3(-0.25, 1.16, -0.46),
        new T.Vector3(0.25, 1.16, -0.46),
      )
    }
    at(0, 1.58, -0.81, 1.49)
  } else if (key === 'cycle' || key === 'delivery') {
    const cycle = makeVehicle('bike', key === 'cycle' ? 0 : 1)
    scene.add(cycle.root)
    cycle.update(1.1, 3, 0.04, false, true, false, false)
    at(key === 'cycle' ? 3.8 : -3.35, 1.43, key === 'cycle' ? -1.16 : 2.61, 0.87)
  } else if (key === 'rain') {
    const f = makePerson(94, 'commuter')
    f.root.rotation.y = 0.65
    f.update(0.54, 1.2, false, true)
    scene.add(f.root)
    at(-0.12, 1.34, -1.46, 1.27)
  } else if (key === 'grip') {
    const cycle = makeVehicle('bike')
    cycle.update(1.1, 2.1, 0.18, false, true, false, false)
    scene.add(cycle.root)
    camera.position.set(0.72, 1.27, -0.76)
    camera.lookAt(0.236, 1.084, -0.362)
  } else if (key === 'turn') {
    const car = makeVehicle('car')
    car.update(0.8, 2, 0.13, false, true, false, false)
    scene.add(car.root)
    camera.position.set(0.19, 1.3, 0.164)
    camera.lookAt(-0.325, 0.929, -0.284)
  } else if (key === 'walk') {
    for (let i = 0; i < 4; i++)
      walker(94, 'commuter', (i - 1.5) * 0.9, Math.PI / 2, 1.38, 0.24 + i * 0.184)
    at(0, 1.1, -4.6, 0.88)
  } else {
    walker(
      key === 'elder' ? 21 : key === 'driver' ? 20 : 94,
      key === 'driver' ? 'resident' : key,
      0,
      key === 'elder' ? 0.55 : -0.26,
    )
    at(0, 1.59, -1.08, key === 'elder' ? 1.36 : 1.48)
  }
  r.render(scene, camera)
  return r.domElement.toDataURL('image/jpeg', 0.96)
}
export function check() {
  const f = makePerson(94, 'commuter'),
    shoe = f.root.getObjectByName('shoe1')!
  let contacts = 0,
    maxSkate = 0
  const speed = 1.28
  for (let i = 1; i <= 360; i++) {
    const z = shoe.position.z,
      y = shoe.position.y
    f.update(i / 120, speed)
    if (i > 1 && shoe.position.y < 0.08001 && y < 0.08001) {
      maxSkate = Math.max(maxSkate, Math.abs((shoe.position.z - z) * f.root.scale.x - speed / 120))
      contacts++
    }
  }
  let maxGap = 0
  const p = new T.Vector3(),
    q = new T.Vector3()
  for (const kind of ['bike', 'car'] as const) {
    const ride = makeVehicle(kind)
    for (let frame = 0; frame <= 60; frame++) {
      ride.update(
        frame * 0.022,
        frame * 0.07,
        Math.sin(frame * 0.162) * 0.38,
        false,
        true,
        false,
        false,
      )
      ride.root.updateMatrixWorld(true)
      for (const i of [-1, 1]) {
        const hand = ride.root.getObjectByName('hand' + i)!
        hand.getWorldPosition(p)
        if (kind === 'car') {
          const wheel = ride.root.getObjectByName('steeringWheel')!
          wheel.localToWorld(q.set(i * 0.171, 0, 0))
        } else ride.root.getObjectByName(i < 0 ? 'leftGrip' : 'rightGrip')!.getWorldPosition(q)
        maxGap = Math.max(maxGap, p.distanceTo(q))
      }
    }
  }
  const skin = f.root.getObjectByProperty('isSkinnedMesh', true) as T.SkinnedMesh
  const position = skin.geometry.attributes.position
  const rest = position.array.slice()
  const changed = () => rest.some((x, i) => x !== position.array[i])
  f.update(4, 1, false, true)
  const cover = f.root.getObjectByName('折骨伞')!
  const grasped =
    changed() &&
    cover.visible &&
    cover.position.distanceTo(f.root.getObjectByName('hand-1')!.position) < 1e-6
  f.update(4.1, 1, true, false)
  const pushing = changed() && !cover.visible
  f.update(4.2, 1, false, false)
  const stall = createStall('bun')
  const lid = stall.root.getObjectByName('steamerLid')!
  const arm = ['bagSleeve', 'bagForearm'].map((k) => stall.root.getObjectByName(k) as T.Mesh)
  const local = new T.Matrix4()
  let minClearance = Infinity,
    minFrame = 0,
    minPart = ''
  for (const qty of [1, 2, 5])
    for (let j = 0; j <= 240; j++) {
      stall.update(j / 60, j / 240, false, 8, true, qty)
      stall.root.updateMatrixWorld(true)
      for (const piece of arm) {
        local.copy(lid.matrixWorld).invert().multiply(piece.matrixWorld)
        const points = piece.geometry.attributes.position
        for (let k = 0; k < points.count; k++) {
          p.fromBufferAttribute(points, k).applyMatrix4(local)
          if (p.x * p.x + p.z * p.z < 0.291 ** 2 && p.y - 0.058 < minClearance) {
            minClearance = p.y - 0.058
            minFrame = j
            minPart = piece.name
          }
        }
      }
    }
  return {
    contacts,
    maxSkate,
    maxGap,
    grasped,
    pushing,
    released: !changed(),
    minClearance,
    minFrame,
    minPart,
  }
}

// Exercise the same standing bind pose conversion as the public model export,
// without writing into the exported model directory.
export async function checkGLB() {
  const stats = []
  for (const name of ['walker', 'elder'] as const) {
    const data = (await new GLTFExporter().parseAsync(standingPerson(name), {
      binary: true,
    })) as ArrayBuffer
    const { scene } = await new GLTFLoader().parseAsync(data, '')
    scene.updateMatrixWorld(true)
    const mesh = scene.getObjectByProperty('isSkinnedMesh', true) as T.SkinnedMesh
    const { position, normal, color } = mesh.geometry.attributes
    const p = new T.Vector3(),
      q = new T.Vector3()
    let error = 0
    for (let i = 0; i < position.count; i++) {
      mesh.getVertexPosition(i, p)
      q.fromBufferAttribute(position, i)
      error = Math.max(error, p.distanceTo(q))
    }
    const bounds = new T.Box3().setFromObject(scene)
    stats.push({
      name,
      error,
      finite: [position, color, normal].every((attr) => attr.array.every(Number.isFinite)),
      material:
        mesh.material instanceof T.MeshStandardMaterial &&
        !!mesh.material.map &&
        mesh.material.vertexColors,
      bones: mesh.skeleton.bones.length,
      triangles: mesh.geometry.index!.count / 3,
      bytes: data.byteLength,
      floor: bounds.min.y,
      height: bounds.max.y - bounds.min.y,
    })
  }
  return stats
}
