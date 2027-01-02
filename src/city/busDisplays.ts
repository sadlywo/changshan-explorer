import * as T from 'three'
import { canvas } from '../world/materials'
import { atStop, duration, metres, segment } from './busJourney'
import { departureIn, type Coach, type Service } from './busService'
import type { Platform, Route } from './busRoute'

// One mutable texture per sign. Distance and time are unbounded, so the
// ordinary material cache for static lettering must not hold these frames.
function display(width: number, height: number, name: string) {
  const map = canvas(width, height, () => {})
  const g = (map.image as HTMLCanvasElement).getContext('2d')!
  const material = new T.MeshBasicMaterial({ map, toneMapped: false })
  material.name = name
  const text = (
    s: string,
    x: number,
    y: number,
    size: number,
    color: string,
    max: number,
    align: CanvasTextAlign = 'left',
  ) => {
    g.textAlign = align
    g.textBaseline = 'middle'
    g.font = 'bold ' + size + 'px "Microsoft YaHei", sans-serif'
    g.fillStyle = color
    g.fillText(s, x, y, max)
  }
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  function draw(key: string, paint: () => void) {
    if (key === material.userData.message) return
    box(0, 0, width, height, '#101f22')
    paint()
    material.userData.message = key
    map.needsUpdate = true
  }
  return { material, text, box, draw }
}

export function platformDisplay(sim: Service, route: Route, stop: Platform) {
  const { material, draw, text, box } = display(512, 166, route.no + ' · ' + stop.name + ' · 电子站牌')
  let last = -Infinity
  return {
    material,
    update() {
      if (sim.elapsed - last < 0.32) return
      last = sim.elapsed
      const { first, present, remaining, status } = atStop(sim, route, stop)
      const following = sim.approaching(route, stop, first)
      const later = duration(sim.estimate(following, stop))
      const left = present ? '停靠中' : metres(remaining)
      draw(status + ' · ' + left + ' · 下一班约' + later, () => {
        box(17, 17, 7, 62, present ? '#7ee7b6' : '#ffb253')
        text(status, 43, 52, 50, present ? '#7ee7b6' : '#ffc462', 291)
        text(left, 493, 54, 35, '#ffdf99', 149, 'right')
        box(18, 93, 476, 2, '#4e625e')
        text('下一班', 23, 128, 34, '#bad6ce', 184)
        text('约 ' + later, 489, 128, 39, '#95edcf', 280, 'right')
      })
    },
  }
}

export function cabinDisplay(route: Route) {
  const { material, draw, text, box } = display(928, 168, route.no + ' · 车内报站屏')
  function update(bus: Coach) {
    const leg = segment(bus)
    const progress = Math.round(leg.progress * 100)
    const label = bus.stop ? '到站' : '下一站'
    const right = bus.stop ? duration(departureIn(bus)) + '发车' : metres(leg.left)
    draw(label + ' ' + leg.to.name + ' · ' + right + ' · ' + progress + '%', () => {
      box(17, 24, 122, 85, route.color)
      text(route.no, 78, 68, 64, '#ffffff', 104, 'center')
      text(label, 163, 65, 45, '#a8e3d7', 147)
      text(leg.to.name, 319, 65, 68, '#ffca6a', 356)
      text(right, 905, 67, 49, '#ffe8bc', 208, 'right')
      box(20, 133, 886, 9, '#425c5b')
      box(20, 133, 8.86 * progress, 9, '#81e6b7')
      box(17 + 8.86 * progress, 127, 14, 21, '#ffd887')
    })
  }
  return { material, update }
}
