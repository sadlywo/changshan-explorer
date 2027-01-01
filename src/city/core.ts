import type { CityData, Lot } from './types'

// The illustrated layout has explicit facade IDs. The local survey has no such field.
// Dress just a single short run of appropriately sized shop fronts by the intersection.
export function coreFronts(data: CityData) {
  const fronts = new Map<Lot, number>()
  if (data.edition === 'illustration') {
    for (const l of data.buildings) if (l[8] >= 10 && l[8] <= 18) fronts.set(l, l[8] - 10)
  } else {
    const street = data.roads.find((r) => r.n === '红旗街')
    if (street) {
      const [[x, z], [u, v]] = street.p
      const heading = -Math.atan2(v - z, u - x)
      const distance = (l: Lot) => Math.hypot(l[0] - x, l[1] - z)
      const shops = data.buildings
        .filter(
          (l) =>
            l[7] === street.n &&
            distance(l) < 108 &&
            l[3] >= 7 &&
            l[3] <= 16 &&
            l[4] >= 7 &&
            l[4] <= 14 &&
            l[5] >= 5.6 &&
            l[5] <= 21,
        )
        .sort((a, b) => distance(a) - distance(b))
      const face = shops.filter((l) => Math.cos(l[2] - heading) > 0.98)
      const reverse = shops.filter((l) => Math.cos(l[2] - heading) < -0.98)
      const studio = face.find((l) => l[5] < 10 && l[3] > 9) || face[0]
      const corner = reverse[0]
      for (const [i, l] of shops.entries())
        fronts.set(l, l === studio ? 0 : l === corner && l[3] >= 9 ? 8 : 1 + ((i * 3) % 7))
    }
  }
  return fronts
}
