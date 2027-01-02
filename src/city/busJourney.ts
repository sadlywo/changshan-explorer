import { nextStop, type Coach, type Service, departureIn } from './busService'
import type { Platform, Route } from './busRoute'

export function duration(seconds: number) {
  if (!Number.isFinite(seconds)) return '待定'
  const whole = Math.ceil(seconds)
  if (whole < 60) return whole + '秒'
  const remainder = whole % 60
  return Math.floor(whole / 60) + '分' + (remainder ? remainder + '秒' : '')
}
export const metres = (d: number) => (d >= 1000 ? (d / 1000).toFixed(1) + '公里' : Math.ceil(d) + '米')

export function segment(b: Coach) {
  const { stops, wrap } = b.route
  const to = b.stop ?? nextStop(b)
  const index = stops.indexOf(to)
  const from = stops[(index + stops.length - 1) % stops.length]
  const length = wrap(to.at - from.at)
  const left = b.stop ? 0 : wrap(to.at - b.m)
  return { from, to, left, progress: Math.max(0, Math.min(1, 1 - left / length)) }
}

export function stopsTo(b: Coach, destination: Platform) {
  if (b.stop === destination) return 0
  const stops = b.route.stops
  return ((stops.indexOf(destination) - stops.indexOf(nextStop(b)) + stops.length) % stops.length) + 1
}

export function atStop(sim: Service, route: Route, stop: Platform) {
  const first = sim.approaching(route, stop)
  const present = first.stop === stop
  const remaining = present ? 0 : route.wrap(stop.at - first.m)
  const status = present
    ? first.remain <= 0.55
      ? '即将发车'
      : duration(departureIn(first)) + '后发车'
    : remaining < 25
      ? '即将到站'
      : '约 ' + duration(sim.estimate(first, stop))
  return { first, present, remaining, status }
}

export type Transfer = {
  via: Platform
  line: Route
  platform: Platform
  end: Platform
}
export function connections(sim: Service, b: Coach) {
  return sim.routes
    .filter((r) => r !== b.route)
    .flatMap((line) =>
      b.route.stops.flatMap((via) => {
        const platform = line.stops.find((s) => s.id === via.id)
        if (!platform) return []
        const i = line.stops.indexOf(platform)
        const targets = line.stops.slice(i + 1).concat(line.stops.slice(0, i))
        return [{ via, line, platform, targets }]
      }),
    )
}
