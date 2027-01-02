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
      // No street-level register accompanies these footprints. Use each
      // curated profile at most once before reusing it, putting a low hall
      // on the shortest lot rather than replacing a tall block with a shed.
      // Zero and eight still identify the two navigation landmarks. A
      // negative slot means an explicit tenant, not an illustrated facade.
      const order = [5, 26, 20, 24, 2, 25, 28, 7, 6, 3, 4, 21, 27, 1, 22, 23]
      const others = shops
        .filter((l) => l !== studio && (l !== corner || l[3] < 9))
        .sort((a, b) => a[5] - b[5])
      for (const l of shops) {
        if (l === studio) fronts.set(l, 0)
        else if (l === corner && l[3] >= 9) fronts.set(l, 8)
        else fronts.set(l, -order[others.indexOf(l) % order.length])
      }
    }
  }
  return fronts
}
