import * as T from 'three'
import { rig } from '../vehicles/person'
import { contact } from '../vehicles/geometry'
import type { Batch } from '../world/batch'

let sweep: ((t: number) => void) | undefined
export function updateLanding(t: number) {
  sweep?.(t)
}

// One imagined caretaker on the service stage, below the promenade. No new
// ground obstacles or inaccessible interactions are added to the playable path.
export function caretaker(town: T.Group, b: Batch, stage: number) {
  const group = new T.Group()
  group.applyMatrix4(b.parent)
  const worker = rig(18, 'cleaner')
  worker.root.position.set(2.19, stage + 0.061, 4.148)
  worker.root.rotation.y = 1.3
  group.add(worker.root)
  contact(worker.root, 0, -0.027, 0.366, 0.282)
  town.add(group)
  const action = (t: number) => {
    const pass = Math.sin(2.03 * t) * Math.sin(t * 0.48)
    const x = 0.192 + pass * 0.178
    worker.pose(
      [pass * 0.046, 0.855, 0],
      0.178 + 0.021 * pass,
      -0.69 * pass,
      (i) => [[0.159 * i, 0.08, 0.064 * i], i > 0 ? [x, 0.812, -0.502] : [-0.24, 0.887, -0.166], 0],
      t,
      -0.089 * pass,
    )
  }
  action(0)
  sweep = action
}
