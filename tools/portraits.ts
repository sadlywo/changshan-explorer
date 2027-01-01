import * as T from 'three'
import { makePerson, makeVehicle } from '../src/vehicles'
import { vendor } from '../src/shops/vendor'
const r = new T.WebGLRenderer({ antialias: true })
r.setSize(1440, 900)
const camera = new T.PerspectiveCamera(30, 1.6, 0.01, 65)
export function photo(key: string) {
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
  return { contacts, maxSkate }
}
