import { local, type Network } from './network'
import { onboard } from './busPassengers'
import { service, nextStop, type Coach, closest, departureIn } from './busService'
import { atStop, connections, duration, metres, stopsTo, type Transfer } from './busJourney'
import { busGuide } from './busGuide'
import { busVoice } from './busVoice'
import { interchanges, notice } from './busNotice'
import { busTraveller } from './busTraveller'
import { cabinControls } from './busCabinUi'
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
  const traveller = busTraveller(net, sim, s, v)
  const voice = busVoice(sim.routes, s)
  let ride: Coach | undefined, requested: Platform | undefined, waiting: Platform | undefined
  let transfer: Transfer | undefined
  const guide = busGuide(sim, () => plan(), cross, cancel)
  let rate = 1,
    wasHere: Platform | undefined
  const cabin = traveller.cabin
  function select(id: number) {
    if (!ride || !traveller.ready()) return
    traveller.advance()
    if (cabin.yielding) return ui.toast('到站先让乘客通过，稍后可换座')
    if (!cabin.select(id, sim.elapsed)) return
    rate = 1
    if (!id) ui.toast(touch ? '摇杆前后移动 · 左右选侧' : 'W / S 前后移动 · A / D 选侧 · 空格就坐')
  }
  const controls = cabinControls(traveller, ui, select, touch)
  function move(dt: number, forward: number, right: number) {
    if (!ride || !traveller.ready() || cabin.moving) return
    if (Math.abs(forward) + Math.abs(right) > 0.15) {
      if (cabin.seat) {
        if (!cabin.yielding) select(0)
        return
      }
      rate = 1
    }
    cabin.move(dt, forward, right)
  }
  function reset(alighting = false) {
    if (!alighting) voice.reset()
    document.body.classList.remove('on-bus')
    el('skyCity').textContent = '鸟瞰'
    rate = 1
    ride = undefined
    transfer = undefined
    waiting = undefined
    requested = undefined
    wasHere = undefined
    traveller.reset()
    controls.show()
    guide.hide()
  }
  function walk(stop: Platform, keep?: Transfer, alighting = false) {
    const { x, z, a } = stop.pos
    const offsets = alighting
      ? [-2.94, -2.6, -1.9, -1.3, -0.7, 0, 0.6]
      : [0, -0.7, -1.3, -1.9, -2.6, 0.6]
    for (const dynamic of [true, false])
      for (const offset of offsets) {
        const q = local(x, z, a, offset, 0.14)
        q.a = a + 0.04
        if (!clear(q.x, q.z, 0.37) || !drive.clear(q, 'walk', dynamic)) continue
        drive.stop()
        s.mode = 'walk'
        s.person = q
        v.first = true
        cam.reset()
        reset(alighting)
        transfer = keep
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
      const change = transfer?.via === stop ? transfer : undefined
      const seated = ride,
        first = v.first,
        look = v.look,
        pitch = v.pitch
      const queued = traveller.beforeSteps
      // A request made on the front steps must not teleport the player
      // to the rear door or let the bus pull away before the return trip.
      if (!queued && traveller.boarding) {
        requested = requested === stop ? undefined : stop
        if (requested) traveller.holdUntilSeated()
        ui.toast(requested ? '已预约本站下车 · 先通过前门再走向后门' : '已取消本站下车')
        return
      }
      const origin = traveller.departure()
      const waitForAisle = origin && cabin.yielding
      if (walk(stop, change, !queued)) {
        v.first = first
        if (!queued) traveller.leave(seated, s.person, look, pitch, origin)
        ui.ding()
        ui.toast(
          change
            ? change.via.name + ' · 换乘 ' + change.line.no + ' 前往' + change.end.name
            : stop.name +
                (queued
                  ? ' · 已取消上车'
                  : waitForAisle
                    ? ' · 等乘客通过后从后门下车'
                    : ' · 请从后门下车'),
        )
      }
    } else {
      transfer = undefined
      requested = requested ? undefined : nextStop(ride)
      ui.toast(requested ? '已预约在' + requested.name + '下车' : '已取消下车预约')
    }
  }
  function board(bus: Coach) {
    if (!bus.stop || bus.remain < 0.55) {
      ui.toast('车门已关闭，请候下一班')
      return
    }
    const onward =
      transfer?.line === bus.route && transfer.platform === bus.stop ? transfer.end : undefined
    const origin = { ...s.person },
      first = v.first,
      pitch = v.pitch
    reset()
    drive.stop()
    cam.reset()
    ride = bus
    requested = onward
    wasHere = bus.stop
    // Persist the safe boarding point even when the player boarded from
    // the far edge of the interaction radius, before the first autosave.
    s.person = { ...bus.stop.pos }
    document.body.classList.add('on-bus')
    el('skyCity').textContent = '镜头'
    v.first = first
    v.pitch = -0.055
    v.look = 0
    traveller.enter(bus, origin, pitch)
    voice.board(bus)
    ui.arrive()
    ui.save()
    ui.ding()
    ui.toast(
      onward
        ? '换乘成功 · 已预约在' + onward.name + '下车'
        : touch
          ? '前门上车 · 点公交选择下车站'
          : '前门上车 · C 切换视角 · J 选下车站',
    )
  }
  function cancel() {
    transfer = undefined
    requested = undefined
    waiting = undefined
    rate = 1
    guide.hide()
    ui.toast('换乘预约已取消')
  }
  function cross(): void {
    if (!transfer || ride) return
    if (sim.platform(s.person)?.stop === transfer.platform) return interact()
    if (walk(transfer.platform, transfer))
      ui.toast(transfer.line.no + ' · ' + (touch ? '点下方按钮候车或上车' : '按 E 候车或上车'))
  }
  function interact(): void {
    if (ride) return leave()
    const here = sim.platform(s.person)
    if (!here) return
    if (transfer && here.stop === transfer.via) return cross()
    const bus = sim.approaching(here.route, here.stop)
    if (bus.stop === here.stop && bus.remain > 0.55) return board(bus)
    if (waiting) {
      waiting = undefined
      rate = 1
    } else {
      const first = v.first
      if (!walk(here.stop, transfer?.platform === here.stop ? transfer : undefined)) return
      v.first = first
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
    return atStop(sim, route, stop).status
  }
  function plan(index?: number) {
    if (!ride) return
    const options = connections(sim, ride)
    const change =
      options[index ?? options.findIndex((o) => o.via === transfer?.via && o.line === transfer.line)] ??
      options[0]
    if (!change) return
    const { via, line, platform, targets } = change
    const selected = (stop: Platform) => stop === transfer?.end && via === transfer.via
    const count = stopsTo(ride, via)
    const timing = count
      ? '还有 ' + count + ' 站 · 约 ' + duration(sim.estimate(ride, via))
      : '本站下车'
    const distanceText = metres(distance(via.pos, platform.pos))
    ui.panel(
      'transit',
      '<section class="connection" style="--line:' +
        line.color +
        '">' +
        '<header><h2>预约换乘</h2><button id="close">关闭</button></header><nav aria-label="换乘线路和站点">' +
        options
          .map(
            (o) =>
              '<button data-to="' +
              o.line.no +
              '" data-via="' +
              o.via.id +
              '" style="--line:' +
              o.line.color +
              '" aria-pressed="' +
              (o === change) +
              '">' +
              o.line.no +
              '<span>' +
              o.via.name +
              '</span></button>',
          )
          .join('') +
        '</nav>' +
        '<section class="connectionLeg"><b style="background:' +
        ride.route.color +
        '">' +
        ride.route.no +
        '</b><strong>' +
        via.name +
        '</strong><time>' +
        timing +
        '</time></section>' +
        '<p class="connectionWalk">步行换乘 · 站台相距 ' +
        distanceText +
        '</p>' +
        '<section class="connectionLeg"><b>' +
        line.no +
        '</b><strong>' +
        line.name +
        '</strong><time>选择目的地</time></section>' +
        '<main>' +
        targets
          .map(
            (stop, i) =>
              '<button data-connect="' +
              i +
              '" class="trStop" aria-pressed="' +
              selected(stop) +
              '"><span>' +
              (i + 1) +
              '</span><strong>' +
              stop.name +
              '</strong><time>乘 ' +
              (i + 1) +
              ' 站</time><b>' +
              (selected(stop) ? '取消预约' : '预约换乘') +
              '</b></button>',
          )
          .join('') +
        '</main>' +
        '<footer>两段都自动下车，换乘时由你选择步行或直接到站台。</footer>' +
        '<button id="backToLine">返回 ' +
        ride.route.no +
        ' 站表</button></section>',
    )
    el('backToLine').onclick = () => open()
    document.querySelectorAll<HTMLButtonElement>('[data-via]').forEach((button, i) => {
      button.onclick = () => plan(i)
    })
    document.querySelectorAll<HTMLButtonElement>('[data-connect]').forEach((button, i) => {
      button.onclick = () => {
        ui.close()
        const end = targets[i]
        if (selected(end)) return cancel()
        transfer = { via, line, platform, end }
        requested = via
        if (ride?.stop === via) return leave()
        ui.toast(via.name + '换 ' + line.no + ' · 前往' + end.name)
      }
    })
  }
  function open(tab?: Route) {
    if (s.mode !== 'walk') {
      ui.toast('请先停车下车，再搭乘公交')
      return
    }
    const here = sim.platform(s.person, Infinity)!
    const r = ride?.route || tab || here.route
    const near = closest(r, s.person)
    if (ride) sim.estimate(ride, nextStop(ride), true)
    const station = (st: Platform, i: number) => {
      const here = ride ? ride.stop === st : st === near && distance(st.pos, s.person) < 4.7
      const changes = interchanges(sim.routes, r, st)
      const info = ride ? (here ? '已到站' : '约 ' + duration(sim.estimate(ride, st))) : etaLabel(r, st)
      const note =
        ride && !here
          ? requested === st
            ? transfer
              ? '换乘'
              : '已预约'
            : nextStop(ride) === st
              ? '下一站'
              : ''
          : changes.length
            ? '换 ' + changes.join('/')
            : ''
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
        (note ? '<small>' + note + '</small>' : '') +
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
        '"><header><h2>常山公交</h2><button type="button" id="busVoice" aria-live="polite" aria-pressed="false">语音报站 · 关</button><button id="close">关闭</button></header><nav>' +
        sim.routes
          .map(
            (l, i) =>
              '<button data-line="' +
              i +
              '" ' +
              (l === r ? 'class="active"' : ride ? 'disabled' : '') +
              '>' +
              l.no +
              '<span>' +
              l.name +
              '</span></button>',
          )
          .join('') +
        '</nav>' +
        (ride
          ? '<button id="planChange">' +
            (transfer
              ? transfer.via.name + '换 ' + transfer.line.no + ' 至' + transfer.end.name + ' · 修改'
              : '预约换乘 · 选线路和站点') +
            ' →</button>'
          : transfer
            ? '<button id="cancelChange">取消换乘 · ' +
              transfer.line.no +
              ' 至' +
              transfer.end.name +
              '</button>'
            : '') +
        '<p>' +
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
    voice.mount()
    if (ride) el('planChange').onclick = () => plan()
    else if (transfer)
      el('cancelChange').onclick = () => {
        ui.close()
        cancel()
      }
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
            transfer = undefined
            requested = requested === st ? undefined : st
            ui.toast(requested ? st.name + ' · 已预约下车' : '已取消预约')
            return
          }
          if (distance(s.person, st.pos) < 4.7) interact()
          else if (walk(st, transfer?.platform === st ? transfer : undefined))
            ui.toast(r.no + '  ' + st.name + (touch ? ' · 点下方按钮候车或上车' : ' · 按 E 候车或上车'))
        }),
    )
  }
  function tick(t: number, dt: number) {
    if (!ride && transfer && distance(s.person, transfer.platform.pos) > 55) cancel()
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
        traveller.advance()
        if (ride.stop && ride.stop === wasHere && requested === ride.stop && traveller.ready()) {
          requested = undefined
          leave()
          break
        }
        if (ride.stop && ride.stop !== wasHere) {
          wasHere = ride.stop
          rate = 1
          voice.step(ride, rate, transfer?.via === ride.stop ? transfer.line.no : undefined)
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
    voice.step(ride, rate)
    return spent
  }
  function hud() {
    const b = ride
    controls.show()
    guide.show(b, requested, transfer, s.person, waiting)
    if (b) {
      const { to: st, stage } = notice(b)
      el('loc').innerText =
        b.route.no +
        ' · ' +
        (b.stop
          ? traveller.waiting
            ? '排队 '
            : traveller.boarding
              ? '上车 '
              : '到站 '
          : stage === 'approach'
            ? '即将到站 '
            : '下一站 ') +
        st.name +
        '　' +
        (b.stop ? duration(departureIn(b)) : Math.round(b.speed * 3.6) + ' km/h') +
        '　乘客 ' +
        (onboard(b) + 1) +
        ' 人'
      el('prompt').textContent =
        'E　' +
        (b.stop
          ? requested === b.stop
            ? '取消本站下车'
            : traveller.beforeSteps
              ? '取消上车'
              : '在' + st.name + '下车'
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
    const { route, stop } = here
    if (traveller.exiting) el('loc').innerText = route.no + ' · 后门下车　' + stop.name
    if (transfer && stop === transfer.via) {
      el('prompt').textContent = 'E　到 ' + transfer.line.no + ' 换乘站台'
      el('prompt').hidden = false
      return
    }
    const { first: bus, status } = atStop(sim, route, stop)
    el('prompt').textContent =
      'E　' +
      route.no +
      '　' +
      (bus.stop === stop && bus.remain > 0.55
        ? '上车 · ' + duration(departureIn(bus))
        : waiting
          ? '取消加速候车'
          : '加速候车 · ' + status)
    el('prompt').hidden = false
  }
  function camera() {
    if (traveller.camera(cam)) return
    const b = ride
    if (!b) return
    const a = b.a + v.look,
      dx = Math.cos(a),
      dz = -Math.sin(a)
    cam.set(
      [b.x - 10 * dx, 4.38 - 3 * v.pitch, b.z - 10 * dz],
      [b.x + Math.cos(b.a), 1.51, b.z - Math.sin(b.a)],
      61,
    )
  }
  return {
    traveller,
    syncAudio: voice.sync,
    cabin: controls.action,
    move,
    get exiting() {
      return traveller.exiting
    },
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
    get transfer() {
      return transfer
    },
  }
}
