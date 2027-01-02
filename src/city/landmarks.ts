import type { Landmark } from './landmarkShapes'
import { beimen, pavilion } from './landmarkOldTown'
import { museum } from './landmarkPublic'
import { gym } from './gym'
import { mall } from './mall'
import { station } from './station'
import { huayan } from './huayan'
import { sedan } from './sedan'
import { cheng } from './cheng'
import { wugu } from './wugu'
import { wenchang } from './wenchang'
import { heritage } from './heritage'
import { tangxi } from './tangxi'
import { lize } from './lize'
import { academy } from './academy'
import { expo } from './expo'
import { library } from './library'
import { steam, riverPot, laneSnack } from './shengli'
import { ximen, longmen } from './west'
import { eastBites, eastStay } from './east'
import { dazhong, donglu, youxiang } from './dining'
import { aifei } from './baimaInn'
import { citrus } from './citrus'
import { huoran, tashanGate } from './tashan'
import { dechuan } from './dechuan'
import { park, wenfeng } from './landmarkGreen'

/** Local lots only. Position, orientation and collision registration belong to the district. */
export const landmarks: Record<string, Landmark> = {
  huayan,
  cheng,
  sedan,
  wugu,
  tangxi,
  lize,
  academy,
  expo,
  library,
  citrus,
  aifei,
  dazhong,
  donglu,
  eastBites,
  eastStay,
  ximen,
  longmen,
  steam,
  riverPot,
  laneSnack,
  youxiang,
  huoran,
  tashanGate,
  dechuan,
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
