import { setback } from './sedanFloor.ts'
import type { CityData, Lot, Feature } from './types.ts'

export const cornerRadius = 3.72
export const floristDoor = 2.32
export function floristLot([x, z, a, w, d]: Lot): Lot {
  return [x - cornerRadius / 2, z, a, w - cornerRadius, d, 3.29, 'shop', '大街', 0]
}

export type DajieProfile = {
  floors: number
  roof: 'flat' | 'pitched'
  tint: string
  trim: string
  bays: string
  shop: number
  round: boolean
}

// L05 existing conditions, sheets 12 and 13. The diagrams distinguish roof
// type and floor bands, not individual tenants. Use the lower limit of 6+.
// Bay rhythm, paint, signs and materials are fictional, as are the game lots.
const rows: [number, DajieProfile['roof'], string, string, string, number][] = [
  [2, 'flat', '#ded1bb', '#82705b', '---+', 20],
  [6, 'flat', '#d4c3b0', '#835249', '+-+-+', 14],
  [2, 'flat', '#e0dbcb', '#576965', '---', 12],
  [6, 'flat', '#d6d2c9', '#58706b', '-+', 19],
  [3, 'pitched', '#e3d7c4', '#744c38', '---', 28],
  [4, 'flat', '#c6bbac', '#88766a', '+-', 9],
  [5, 'flat', '#dbcfbb', '#875f47', '-++-', 15],
  [6, 'flat', '#c7cdca', '#4f635a', '+--', 3],
  [4, 'flat', '#e1d8c7', '#977764', '-+-', 22],
  [5, 'flat', '#cebfae', '#89685c', '--', 11],
  [4, 'pitched', '#dcd2bf', '#6c594c', '-+-', 25],
  [6, 'flat', '#e5dcc9', '#375450', '---', 21],
]

export function dajieBlock(data: CityData) {
  const profiles = new Map<Lot, DajieProfile>()
  if (data.edition !== 'illustration') return { data, profiles }
  // Select only existing lots on the north frontage west of the gate.
  // Never overwrite a surveyed lot, hand-modelled shop or the shared input.
  const sites = data.buildings
    .filter(
      ([x, z, a, , , , , street, type]) =>
        street === '大街' && !type && a === 0 && x > -970 && x < -785 && z < 0 && z > -20,
    )
    .sort((a, b) => a[0] - b[0])
  if (sites.length !== rows.length) return { data, profiles }
  const replacements = new Map<Lot, Lot>()
  sites.forEach((site, i) => {
    const [floors, roof, tint, trim, bays, shop] = rows[i]
    const l: Lot = [...site]
    // Leave a walkable entrance between D10 and D11 to the second row.
    if (i === 9) l[0] = -814.73
    const rise = roof === 'pitched' ? l[4] * 0.199 : 1.319
    l[5] = 3.62 + (floors - 1) * (3.02 + (i % 3) * 0.08) + rise
    l[6] = roof === 'pitched' ? 'house' : 'shop'
    replacements.set(site, l)
    profiles.set(l, { floors, roof, tint, trim, bays, shop, round: i === rows.length - 1 })
  })
  const buildings = data.buildings.map((l) => replacements.get(l) ?? l)
  const group: Feature = ['sedan', -802, -31 - setback, 0, 36.7, 12.6]
  const places = data.places.some(([key]) => key === group[0]) ? data.places : [...data.places, group]
  return { data: { ...data, buildings, places }, profiles }
}
