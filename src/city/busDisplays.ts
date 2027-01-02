import * as T from 'three'
import { canvas } from '../world/materials'
import { atStop, duration, metres } from './busJourney'
import { interchanges, notice } from './busNotice'
import type { Coach, Service } from './busService'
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

// The strip is repeated above the windows, where riders in the first row
// can see it even when the main display is behind their shoulder.
export function cabinDisplay(route: Route, routes: Route[] = [route]) {
  const { material, draw, text, box } = display(1152, 224, route.no + ' · 车内报站屏')
  const strip = display(1536, 140, route.no + ' · 车内线路图')
  const changes = route.stops.map((s) => interchanges(routes, route, s))
  const names = route.stops.map((s) => s.name)
  const sequence = names.join(' → ')
  function update(bus: Coach) {
    const leg = notice(bus)
    const progress = Math.round(leg.progress * 100)
    const label = bus.stop ? '到站' : leg.stage === 'approach' ? '即将到站' : '下一站'
    const right = bus.stop
      ? leg.stage === 'closing'
        ? '即将发车'
        : duration(leg.departure) + '发车'
      : metres(leg.left)
    const lines = changes[leg.index]
    const cue =
      leg.stage === 'closing'
        ? '车门关闭'
        : bus.stop
          ? '请从后门下车'
          : leg.stage === 'approach'
            ? '请准备下车'
            : '请坐稳扶好'
    const info = lines.length ? '可换乘 ' + lines.join(' / ') : cue
    const tail = bus.stop ? '下一站  ' + leg.following.name : lines.length ? cue : route.name
    const accent = bus.stop ? '#92f0bc' : '#ffcd72'
    draw(
      label + ' ' + leg.to.name + ' · ' + right + ' · ' + info + ' · ' + tail + ' · ' + progress + '%',
      () => {
        box(19, 18, 141, 113, route.color)
        text(route.no, 89, 76, 80, '#ffffff', 121, 'center')
        text(label, 267, 74, 54, '#b2e8da', 176, 'center')
        text(leg.to.name, 380, 71, 89, accent, 487)
        text(right, 1128, 75, 57, '#ffeac7', 242, 'right')
        box(19, 143, 1114, 6, '#3c5758')
        box(19, 143, 11.14 * progress, 6, '#79d5ae')
        box(16 + 11.14 * progress, 139, 9, 14, '#ffd887')
        text(info, 178, 186, 48, lines.length ? '#a8e9ff' : '#c9e7df', 464)
        text(tail, 1128, 186, 46, '#c9e7df', 526, 'right')
      },
    )
    strip.draw(
      label + ' ' + leg.to.name + ' · ' + sequence + (lines.length ? ' · 换 ' + lines.join(' / ') : ''),
      () => {
        const w = 1536 / names.length
        const x = w * (leg.index + 0.5)
        strip.box(0, 72, 1536, 6, '#65807e')
        if (!bus.stop) {
          strip.box(x - w, 72, w, 6, accent)
          if (leg.index === 0) strip.box(1536 - w / 2, 72, w / 2, 6, accent)
        }
        names.forEach((name, i) => {
          const current = i === leg.index,
            center = w * (i + 0.5)
          strip.box(center - 12, 63, 24, 24, current ? accent : '#b4ccc5')
          if (!current) strip.box(center - 6, 69, 12, 12, '#101f22')
          strip.text(name, center, 29, 42, current ? accent : '#edf6f2', w - 17, 'center')
          const change = changes[i].length ? '换 ' + changes[i].join(' / ') : ''
          const note = [current ? label : '', change].filter(Boolean).join(' · ')
          if (note) strip.text(note, center, 113, 34, current ? accent : '#a8e9ff', w - 12, 'center')
        })
      },
    )
  }
  return { material, strip: strip.material, update }
}
