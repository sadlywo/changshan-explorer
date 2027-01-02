import type { Platform, Route } from './busRoute'
import type { Coach } from './busService'
import { departureIn } from './busService'
import { segment } from './busJourney'

// Both the displays and the voice use the actual route order, including the
// return to the first stop. Stops with the same id share an interchange.
export function interchanges(routes: Route[], route: Route, at: Platform) {
  return routes.filter((r) => r !== route && r.stops.some((s) => s.id === at.id)).map((r) => r.no)
}
export function notice(bus: Coach) {
  const leg = segment(bus)
  const { stops, wrap } = bus.route
  const index = stops.indexOf(leg.to)
  const following = stops[(index + 1) % stops.length]
  const departure = departureIn(bus)
  const approach = Math.min(86, 0.4 * wrap(leg.to.at - leg.from.at))
  const stage = bus.stop
    ? departure <= 0.55
      ? 'closing'
      : 'arrived'
    : leg.left <= approach
      ? 'approach'
      : 'next'
  return { ...leg, stage, departure, following, index } as const
}
export function spokenRoute(no: string) {
  return no.replace(/[0-9]/g, (n) => '零一二三四五六七八九'[Number(n)]) + '路'
}
