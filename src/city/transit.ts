import { local, type Network } from './network'
import { onboard } from './busPassengers'
import { arrival, service, nextStop, type Coach, closest } from './busService'
import { distance, type Platform, type Route } from './busRoute'
import type { makeDrive } from '../player/move'
import type { State, Pose } from '../save/game'
import type { follow } from '../player/camera'
import './transit.css'
type Drive = Awaited<ReturnType<typeof makeDrive>>
type Camera = ReturnType<typeof follow>
type UI = {
  panel: (id: string, body: string) => void
  close: () => void
  toast: (text: string) => void
  save: () => void
  time: () => number
  arrive: () => void
  ding: () => void
}
const seconds = (n: number) =>
  n > 239
    ? '稍后'
    : n >= 60
      ? Math.floor(n / 60) + ' 分 ' + Math.floor(n % 60) + ' 秒'
      : Math.ceil(n) + ' 秒'
const touch = matchMedia('(pointer:coarse)').matches
const el = (id: string) => document.getElementById(id)!
export function publicTransport(
  net: Network,
  clear: (x: number, z: number, r: number) => boolean,
  s: State,
  drive: Drive,
  cam: Camera,
  ui: UI,
) {
  const sim = service(net, clear),
    v = drive.state
  let ride: Coach | undefined, requested: Platform | undefined, waiting: Platform | undefined
  let rate = 1,
    eta = 0,
    check = -1,
    seen: Platform | undefined,
    wasHere: Platform | undefined
  function reset() {
    document.body.classList.remove('on-bus')
    el('skyCity').textContent = '鸟瞰'
    rate = 1
    ride = undefined
    waiting = undefined
    requested = undefined
    wasHere = undefined
    check = -1
  }
  function walk(stop: Platform) {
    const { x, z, a } = stop.pos
    for (const dynamic of [true, false])
      for (const offset of [0, -0.7, 0.6, -1.3, -1.9, -2.6]) {
        const q = local(x, z, a, offset, 0.14)
        q.a = a + 0.04
        if (!clear(q.x, q.z, 0.37) || !drive.clear(q, 'walk', dynamic)) continue
        drive.stop()
        s.mode = 'walk'
        s.person = q
        v.first = true
        cam.reset()
        reset()
        ui.arrive()
        ui.save()
        return true
      }
    ui.toast('站台拥挤，请稍后再试')
    return false
  }
  function leave() {
    if (!ride) return
    const stop = ride.stop
    if (stop) {
      if (walk(stop)) {
        ui.ding()
        ui.toast(stop.name + ' · 已下车')
      }
    } else {
      requested = requested ? undefined : nextStop(ride)
      ui.toast(requested ? '已预约在' + requested.name + '下车' : '已取消下车预约')
    }
  }
  function board(bus: Coach) {
    if (!bus.stop || bus.remain < 0.55) {
      ui.toast('车门已关闭，请候下一班')
      return
    }
    reset()
    drive.stop()
    cam.reset()
    ride = bus
    wasHere = bus.stop
    // Persist the safe boarding point even when the player boarded from
    // the far edge of the interaction radius, before the first autosave.
    s.person = { ...bus.stop.pos }
    document.body.classList.add('on-bus')
    el('skyCity').textContent = '镜头'
    v.first = true
    v.pitch = -0.055
    v.look = -0.06
    ui.arrive()
    ui.save()
    ui.ding()
    ui.toast(touch ? '已上车 · 点公交选择下车站' : '已上车 · C 切换视角 · J 选下车站')
  }
  function interact() {
    if (ride) return leave()
    const here = sim.platform(s.person)
    if (!here) return
    const bus = sim.approaching(here.route, here.stop)
    if (bus.stop === here.stop && bus.remain > 0.55) return board(bus)
    if (waiting) {
      waiting = undefined
      rate = 1
    } else {
      if (!walk(here.stop)) return
      waiting = here.stop
      rate = 16
      ui.toast(touch ? '加速候车 · 再点一次取消' : '加速候车 · 走开或再按 E 取消')
    }
  }
  function toggleRate() {
    if (!ride) return
    rate = rate === 1 ? 6 : rate === 6 ? 24 : 1
    ui.toast(rate === 1 ? '正常速度' : '行车 ×' + rate + ' · 到站自动减速')
  }
  function etaLabel(route: Route, stop: Platform) {
    const b = sim.approaching(route, stop)
    if (b.stop === stop) return b.remain > 0.55 ? '停靠中' : '即将发车'
    return '约 ' + seconds(arrival(b, stop, ui.time()))
  }
  function open(tab?: Route) {
    if (s.mode !== 'walk') {
      ui.toast('请先停车下车，再搭乘公交')
      return
    }
    const here = sim.platform(s.person, Infinity)!
    const r = ride?.route || tab || here.route
    const near = closest(r, s.person)
    const station = (st: Platform, i: number) => {
      const here = ride ? ride.stop === st : st === near && distance(st.pos, s.person) < 4.7
      const info = ride
        ? here
          ? '已到站'
          : requested === st
            ? '已预约'
            : nextStop(ride) === st
              ? '下一站'
              : ''
        : etaLabel(r, st)
      const label = ride
        ? here
          ? '下车'
          : requested === st
            ? '取消预约'
            : '到站下车'
        : here
          ? '候车 / 上车'
          : '到站台'
      return (
        '<button class="trStop" data-stop="' +
        i +
        '" ' +
        (here ? 'aria-current="true"' : '') +
        '><span>' +
        String(i + 1).padStart(2, '0') +
        '</span><strong>' +
        st.name +
        (st.id === 'park' ? '<small>换乘</small>' : '') +
        '</strong><time>' +
        info +
        '</time><b>' +
        label +
        '</b></button>'
      )
    }
    ui.panel(
      'transit',
      '<section style="--line:' +
        r.color +
        '"><header><h2>常山公交</h2><button id="close">关闭</button></header><nav>' +
        sim.routes
          .map(
            (l, i) =>
              '<button data-line="' +
              i +
              '" ' +
              (l === r ? 'class="active"' : ride ? 'disabled' : '') +
              '>' +
              l.no +
              '　' +
              l.name +
              '</button>',
          )
          .join('') +
        '</nav><p>' +
        (ride
          ? '选择下车站，抵达时自动下车。'
          : touch
            ? '到站台后点下方按钮加速候车，开门后再点一次上车。'
            : '车辆按站序循环。到站台后按 E 加速候车，车门开启后再按 E 上车。') +
        '</p><main>' +
        r.stops.map(station).join('') +
        '</main><footer>游戏示意线路　·　免费乘车　·　' +
        (r.length / 1000).toFixed(1) +
        ' km / 圈</footer></section>',
    )
    document
      .querySelectorAll<HTMLButtonElement>('[data-line]')
      .forEach((o, i) => (o.onclick = () => open(sim.routes[i])))
    document.querySelectorAll<HTMLButtonElement>('[data-stop]').forEach(
      (o, i) =>
        (o.onclick = () => {
          ui.close()
          const st = r.stops[i]
          if (ride) {
            if (ride.stop === st) return leave()
            requested = requested === st ? undefined : st
            ui.toast(requested ? st.name + ' · 已预约下车' : '已取消预约')
            return
          }
          if (distance(s.person, st.pos) < 4.7) interact()
          else if (walk(st))
            ui.toast(r.no + '  ' + st.name + (touch ? ' · 点下方按钮候车或上车' : ' · 按 E 候车或上车'))
        }),
    )
  }
  function tick(t: number, dt: number) {
    if (waiting && distance(s.person, waiting.pos) > 4.7) {
      rate = 1
      waiting = undefined
    }
    const actor = drive.pos()
    const blockers = ride
      ? []
      : [{ ...actor, r: s.mode === 'walk' ? 0.34 : s.mode === 'bike' ? 0.7 : 1.6 }]
    let spent = 0
    for (let i = 0; i < rate; i++) {
      sim.tick(t + spent, dt, blockers)
      spent += dt
      if (waiting && sim.fleet.some((b) => b.stop === waiting && b.remain > 0.55)) {
        rate = 1
        waiting = undefined
        ui.ding()
        ui.toast(touch ? '车辆到站 · 点下方按钮上车' : '车辆到站 · 按 E 上车')
        break
      }
      if (ride) {
        if (ride.stop && ride.stop !== wasHere) {
          wasHere = ride.stop
          rate = 1
          ui.ding()
          if (requested === ride.stop) leave()
          else {
            ui.toast(ride.stop.name + ' 到了 · 按 E 下车')
            s.person = { ...ride.stop.pos }
            ui.save()
          }
          break
        }
        if (!ride.stop) wasHere = undefined
      }
    }
    return spent
  }
  function hud() {
    const b = ride
    if (b) {
      const st = b.stop ?? nextStop(b)
      el('loc').innerText =
        b.route.no +
        ' · ' +
        (b.stop ? '到站 ' : '下一站 ') +
        st.name +
        '　' +
        (b.stop ? seconds(b.remain) : Math.round(b.speed * 3.6) + ' km/h') +
        '　乘客 ' +
        (onboard(b) + 1) +
        ' 人'
      el('prompt').textContent =
        'E　' +
        (b.stop
          ? '在' + st.name + '下车'
          : requested
            ? '取消预约 · ' + requested.name
            : '预约下一站下车')
      el('prompt').hidden = false
      el('nav').innerText = touch ? '切换倍速　×' + rate : '倍速 ×' + rate + '　·　G 切换　 J 选站'
      return
    }
    if (s.mode !== 'walk') return
    const here = sim.platform(s.person)
    if (!here) return
    const { route, stop } = here,
      bus = sim.approaching(route, stop)
    if (stop !== seen || check < ui.time() || check > ui.time() + 2) {
      eta = ui.time() + arrival(bus, stop, ui.time())
      check = ui.time() + 1.3
      seen = stop
    }
    el('prompt').textContent =
      'E　' +
      route.no +
      '　' +
      (bus.stop === stop && bus.remain > 0.55
        ? '上车 · ' + seconds(bus.remain)
        : waiting
          ? '取消加速候车'
          : '加速候车 · ' + seconds(Math.max(0.1, eta - ui.time())))
    el('prompt').hidden = false
  }
  function camera() {
    const b = ride!
    const a = b.a + v.look,
      dx = Math.cos(a),
      dz = -Math.sin(a)
    if (v.first) {
      const seat = local(b.x, b.z, b.a, 0.41, 0.336)
      cam.set([seat.x, 2.112, seat.z], [seat.x + dx, 2.112 + Math.tan(v.pitch), seat.z + dz], 78)
    } else
      cam.set(
        [b.x - 10 * dx, 4.38 - 3 * v.pitch, b.z - 10 * dz],
        [b.x + Math.cos(b.a), 1.51, b.z - Math.sin(b.a)],
        61,
      )
  }
  return {
    sim,
    open,
    hud,
    interact,
    tick,
    reset,
    toggleRate,
    camera,
    get ride() {
      return ride
    },
    get rate() {
      return rate
    },
    get requested() {
      return requested
    },
  }
}
