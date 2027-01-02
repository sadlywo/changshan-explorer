import * as T from 'three'
import type { Pose } from '../save/game'
import { rig } from '../vehicles/person'
import { faceX, faceZ, counterDistance } from './postalFloor'
import { galleryY } from './mallFloor'

type Update = (t: number) => void

// All characters are fictional. Their poses use the same articulated bones as
// street walkers. Seat coordinates refer to the hip projection onto the floor.
function seated(
  parent: T.Group,
  x: number,
  y: number,
  z: number,
  a: number,
  seed: number,
  look: number,
  tea = false,
): Update {
  // Commuters normally carry backpacks. Use a plain jacket on the seats
  // to keep the pack clear of the backrest, and place luggage on the floor.
  const passenger = rig(seed, 'passenger')
  passenger.root.rotation.y = a
  passenger.root.position.set(x, y, z)
  parent.add(passenger.root)
  return (t) => {
    const shift = Math.sin(t * 0.73 + seed)
    const hip = tea ? 0.541 : 0.577
    passenger.pose(
      [0, hip, 0],
      0.072 + 0.034 * shift,
      look + 0.122 * Math.sin(t * 1.063 + seed),
      (i) => [
        [i * 0.117, 0.079, -0.427 + i * 0.037],
        [i * 0.105, tea ? 0.924 + 0.019 * shift : hip + 0.158 + 0.018 * shift, tea ? -0.405 : -0.287],
        0,
      ],
      t + seed * 0.9,
      0.024 * shift,
    )
  }
}

function attendant(
  parent: T.Group,
  x: number,
  y: number,
  z: number,
  a: number,
  seed: number,
  behindCounter = true,
): Update {
  const worker = rig(seed, behindCounter ? 'reception' : 'driver')
  worker.root.rotation.y = a
  worker.root.position.set(x, y, z)
  parent.add(worker.root)
  return (t) => {
    const phase = Math.sin(0.679 * t + seed)
    const gesture = Math.max(0, Math.sin(t * 0.81 + seed)) ** 4
    worker.pose(
      [0, 0.888 + 0.005 * phase, 0],
      0.054 + 0.021 * phase,
      0.26 * Math.sin(t * 0.941 + seed),
      (i) => [
        [i * 0.113, 0.078, i * 0.069],
        behindCounter
          ? [i * 0.154, 1.137 + 0.022 * phase, -0.363 - 0.059 * i * phase]
          : [
              i * 0.218,
              0.807 + (i < 0 ? gesture * 0.387 : 0.056),
              -0.098 - (i < 0 ? 0.407 * gesture : 0.011),
            ],
        0,
      ],
      t,
      0.035 * phase,
    )
  }
}

function stationPeople(group: T.Group) {
  const people: Update[] = []
  for (const [row, bank, chair, side, seed, look] of [
    [3.253, -10.23, 2.5, 1, 22, 0.29],
    [3.253, -10.23, 3.5, 1, 17, -0.3],
    [0.472, 10.23, -3.5, 1, 38, 0.21],
    [-3.204, -10.23, 4.5, -1, 53, -0.1],
    [-6.9, 10.23, 0.5, -1, 91, 0.296],
    [0.472, -19.439, -1.5, 1, 44, -0.52],
  ]) {
    people.push(
      seated(
        group,
        bank + chair * 0.617,
        1.615,
        row + side * 0.316,
        side === 1 ? Math.PI : 0,
        seed,
        look,
      ),
    )
  }
  people.push(attendant(group, -2.967, 1.615, -9.574, Math.PI - 0.33, 94, false))
  return people
}

function postPeople(group: T.Group) {
  return [attendant(group, faceX - 1.519, 0.44, faceZ - counterDistance - 0.566, Math.PI, 20)]
}

function mallPeople(group: T.Group) {
  return [
    attendant(group, -11.057, 0.16, 4.626, Math.PI / 2, 35),
    seated(group, 9.2 - 0.813, galleryY, 0.73, -Math.PI / 2, 56, 0.04, true),
    seated(group, 9.2 + 0.813, galleryY, 0.73, Math.PI / 2, 61, -0.1, true),
  ]
}

export function hallStaff(town: T.Group, sites: Record<string, Pose>) {
  const layers: Update[] = []
  let px = Infinity,
    pz = Infinity
  for (const [id, make] of Object.entries({
    station: stationPeople,
    post: postPeople,
    mall: mallPeople,
  })) {
    const origin = sites[id]
    if (!origin) continue
    const group = new T.Group()
    group.name = '室内人物 · ' + id
    group.userData.liveActor = true
    group.position.set(origin.x, 0, origin.z)
    group.rotation.y = origin.a
    town.add(group)
    let actors: Update[] | undefined
    layers.push((t) => {
      group.visible = (px - origin.x) ** 2 + (pz - origin.z) ** 2 < (id === 'post' ? 34 : 62) ** 2
      if (!group.visible) return
      actors ??= make(group)
      for (const animate of actors) animate(t)
    })
  }
  return (t: number, x: number, z: number) => {
    px = x
    pz = z
    for (const layer of layers) layer(t)
  }
}
