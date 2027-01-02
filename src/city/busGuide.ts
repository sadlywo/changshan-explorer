import { nextStop, type Coach, type Service } from './busService'
import { distance, type Platform } from './busRoute'
import { duration, metres, segment, stopsTo, type Transfer } from './busJourney'
import { interchanges } from './busNotice'
import type { Pose } from '../save/game'

export function busGuide(sim: Service, open: () => void, cross: () => void, cancel: () => void) {
  const card = document.createElement('aside')
  card.id = 'rideGuide'
  card.hidden = true
  card.innerHTML =
    '<div><section><b></b><i><u></u></i><b></b></section><small></small></div><button type="button" data-plan></button><button type="button" data-cancel aria-label="取消换乘">×</button>'
  document.getElementById('hud')!.append(card)
  const [start, end] = card.querySelectorAll('b')
  const meter = card.querySelector('i')!,
    fill = card.querySelector('u')!
  const info = card.querySelector('small')!
  const [action, close] = card.querySelectorAll('button')
  close.onclick = cancel
  function hide() {
    card.hidden = true
    document.body.classList.remove('bus-change')
  }
  function show(
    b: Coach | undefined,
    request: Platform | undefined,
    transfer: Transfer | undefined,
    player: Pose,
    waiting: Platform | undefined,
  ) {
    if (!b && !transfer) return hide()
    card.hidden = false
    document.body.classList.toggle('bus-change', !b)
    close.hidden = !!b
    meter.hidden = !b
    if (b) {
      const leg = segment(b)
      const next = nextStop(b),
        target = request ?? next
      start.textContent = (b.stop ?? leg.from).name
      end.textContent = next.name
      fill.style.width = (b.stop ? 0 : Math.round(leg.progress * 100)) + '%'
      const eta = duration(sim.estimate(b, target))
      const where = transfer ? transfer.via.name + '换 ' + transfer.line.no : target.name
      const lines = interchanges(sim.routes, b.route, b.stop ?? next)
      const text = request
        ? where + ' · 还有 ' + stopsTo(b, target) + ' 站'
        : metres(b.route.wrap(next.at - b.m))
      const cue =
        !request && lines.length ? (b.stop ? '本站' : '下站') + '可换 ' + lines.join('/') + ' · ' : ''
      info.textContent = cue + text + ' · 约 ' + eta
      action.textContent = transfer ? '修改' : '换乘'
      action.onclick = open
    } else if (transfer) {
      const { line, platform, end: destination } = transfer
      const gap = distance(player, platform.pos)
      const near = sim.platform(player)?.stop === platform
      const next = near ? sim.approaching(line, platform) : undefined
      const ready = next?.stop === platform && next.remain > 0.55
      start.textContent = line.no + ' · ' + destination.name
      end.textContent = ''
      info.textContent = near ? '上车后自动预约下车' : '换乘站台 · ' + metres(gap)
      action.textContent = near ? (ready ? '上车' : waiting ? '取消候车' : '候车') : '到站台'
      action.onclick = cross
    }
  }
  return { show, hide }
}
