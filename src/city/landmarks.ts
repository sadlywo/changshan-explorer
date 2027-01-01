import type { Landmark } from './landmarkShapes'
import { beimen, pavilion } from './landmarkOldTown'
import { gym, mall, museum, station } from './landmarkPublic'
import { wenchang } from './wenchang'
import { heritage } from './heritage'
import { park, wenfeng } from './landmarkGreen'

/** Local lots only. Position, orientation and collision registration belong to the district. */
export const landmarks: Record<string, Landmark> = {
  beimen,
  heritage,
  wenchang,
  wenfeng,
  mall,
  museum,
  station,
  pavilion,
  park,
  gym,
}
