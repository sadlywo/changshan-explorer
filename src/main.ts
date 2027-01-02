import * as T from 'three'
import './ui/style.css'
import { prepareNetwork, local } from './city/network'
import { citySave, type Mode } from './save/game'
import { showers } from './city/showers'
import { buildWorld } from './city/world'
import { cityCrowd } from './city/life'
import { atlas } from './city/atlas'
import { counterStaff } from './city/counterStaff'
import { scaleFace } from './city/fruitHall'
import { northReading } from './city/northFloor'
import { liftCard, skyRoom, reception, corridor } from './city/plazaFloor'
import { plazaLift } from './city/plazaLift'
import { mallGrill } from './city/mallFloor'
import { stairAt, stairInput } from './city/stairFloor'
import { roast } from './city/roaster'
import { eastGuest } from './city/eastFloor'
import { playPass } from './city/eastRace'
import { baimaGuest } from './city/baimaFloor'
import { reading, upperReading } from './city/libraryFloor'
import { dine } from './city/diningMenu'
import { desk, booklet, weigh } from './city/workshop'
import { expose, develop, visitorSeed } from './city/studioPrint'
import { nearbyCard, postcard } from './city/postcard'
import { scenicViews } from './city/vistas'
import { arrive, decorate } from './city/roam'
import './city/roam.css'
import { publicTransport } from './city/transit'
import { transitScene } from './city/busModel'
import { district } from './world/district'
import { makeTower } from './world/tower'
import { environment } from './world/sky'
import { createStall } from './shops'
import { makeVehicle, makePerson } from './vehicles'
import { createCrowd } from './npc'
import { guestRoom } from './city/dechuanFloor'
import { shops, timeSeat, groundHeight } from './world/layout'
import {
  decode,
  deliver,
  fresh,
  load,
  open,
  price,
  save,
  slot,
  validate,
  wait,
  choices,
  type Kind,
  type Order,
} from './save/game'
import { clamp, dist, makeDrive, offset } from './player/move'
import { controls } from './ui/input'
import { follow } from './player/camera'
import { sound } from './ui/audio'

const el = (id: string) => document.getElementById(id)!
const view = el('view') as HTMLCanvasElement,
  start = el('start') as HTMLButtonElement,
  dialog = el('dialog')
const show = (id: string, on: boolean) => (el(id).hidden = !on)
const svg = (d: string) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
  d +
  '</svg>'
const icons = [
  svg(
    '<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4"/>',
  ),
  svg('<path d="M21 13A9 9 0 1 1 11 3c-4 9 4 14 10 10Z"/>'),
  ...['M15 9q3 3 0 6M18 6q6 6 0 12', 'M16 9l6 6m0-6-6 6'].map((d) =>
    svg('<path d="M3 9h4l5-4v14l-5-4H3z' + d + '"/>'),
  ),
]
const qs = new URLSearchParams(location.search)
const session = qs.has('qa')
async function run() {
  const net = prepareNetwork()
  if (net) {
    const demo = net.data.edition === 'illustration'
    decorate(demo)
    citySave(net.spawn, (x, z) => net.inside(x, z), demo)
    const bench = net.sites.park
    Object.assign(timeSeat, local(bench.x, bench.z, bench.a, -5.144, -6.476))
    for (const k of ['bun', 'pie'] as const) Object.assign(shops[k], net.sites[k])
  }
  const s = load(),
    snd = sound(s)
  net?.hotel.restore(s.person, s.hotelLevel)
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(58, 1, net ? 0.105 : 0.045, net ? 1840 : 760)
  const renderer = new T.WebGLRenderer({
    canvas: view,
    antialias: true,
    powerPreference: 'high-performance',
  })
  const lighting = environment(scene, renderer, !!net)
  const city = net ? buildWorld(net) : null
  const weather = net ? showers(net, scene) : null
  const town = city?.town || district(),
    skyline = makeTower()
  scene.add(town, skyline.root)
  const towerFloor = new T.Mesh(
    new T.PlaneGeometry(490, 490),
    new T.MeshStandardMaterial({ color: '#b9b5a9' }),
  )
  towerFloor.rotation.x = -Math.PI / 2
  towerFloor.receiveShadow = true
  skyline.root.add(towerFloor)
  skyline.root.visible = false
  const crowd = net && city ? cityCrowd(town, net.data.roads, city.allowed) : createCrowd(town)
  const staff = net ? counterStaff(town, net) : undefined
  const stores = { bun: createStall('bun'), pie: createStall('pie') }
  const taskLights = {
    bun: new T.PointLight(0xffdb9f, 1, 4.5, 2),
    pie: new T.PointLight(0xffdcaa, 1, 4.5, 2),
  }
  const kinds = ['bun', 'pie'] as const
  kinds.forEach((k) => {
    let q = shops[k]
    taskLights[k].position.set(-0.24, 2.18, 0.48)
    stores[k].root.add(taskLights[k])
    if (net) stores[k].root.rotation.y = net.sites[k].a
    stores[k].root.position.set(q.x, 0.123, q.z)
    town.add(stores[k].root)
  })
  const vehicles = { car: makeVehicle('car'), bike: makeVehicle('bike') },
    person = makePerson(visitorSeed, 'commuter')
  town.add(vehicles.car.root, vehicles.bike.root, person.root)
  const drive = await makeDrive(s, crowd.obstacles),
    v = drive.state,
    cam = follow(camera, s, drive)
  const hotelLift = net ? plazaLift(net, town, s, drive, persist, () => snd.bell()) : undefined
  const dusk = () => s.hour >= 16
  let intro = true,
    paused = false,
    preview = false,
    hidden = false,
    guide = s.mode === 'car' ? 3 : s.mode === 'bike' ? 2 : 0,
    angle = 0,
    board = '',
    hudTimer = 0,
    toastTimer = 0
  let order: Order | undefined,
    progress = -1,
    t = 0,
    clock = 0,
    frame = 0,
    total = 0
  let fixedCam: number[][] | undefined
  const now = () =>
    String(Math.floor(s.hour)).padStart(2, '0') +
    ':' +
    String(Math.floor(s.hour * 60) % 60).padStart(2, '0')
  const vistas = net ? scenicViews(net) : []
  const requested = vistas.findIndex((v) => v.key === qs.get('spot'))
  let bird = false,
    mapOpen = false,
    vista = Math.max(0, requested),
    selectedView = requested >= 0
  const bus =
    net && city
      ? publicTransport(net, city.allowed, s, drive, cam, {
          panel,
          close,
          toast,
          save: persist,
          time: () => t,
          arrive() {
            bird = false
            fixedCam = undefined
            guide = 7
            refresh()
          },
          ding() {
            snd.bell()
          },
        })
      : undefined
  const drawTransit =
    net && bus ? transitScene(net, town, bus.sim, crowd.obstacles, bus.traveller) : undefined
  if (bus && 'attachTransit' in crowd) crowd.attachTransit(bus.sim, () => bus.ride)
  function labelView() {
    if (!net) return
    const title = vistas[vista].view[3]
    const note =
      vistas[vista].key === 'post' ? ' · 形制待核' : vistas[vista].key === 'wugu' ? ' · 形制示意' : ''
    el('vistaCity').textContent = String(vista + 1).padStart(2, '0') + '　' + title + note + '　→'
    start.querySelector('span')!.textContent = selectedView ? '从' + title + '出发' : '进入常山'
  }
  function enter() {
    if (!intro) return
    if (selectedView && net) jump(vistas[vista].stop, 'walk')
    else startGame()
  }
  function dismissMap() {
    tour?.hide()
    paused = false
    mapOpen = false
    input.clear()
    refresh()
    view.focus()
  }
  function jump(index: number, mode: Mode) {
    if (!city || !net) return false
    abort()
    if (!arrive(net, city, s, drive, index, mode)) {
      toast('这里太挤，试试附近的街口')
      return false
    }
    if (net) net.hotel.level = 0
    bus?.reset()
    if (intro) startGame()
    bird = false
    fixedCam = undefined
    cam.reset()
    if (mode === 'walk')
      v.pitch =
        net.pitch.get(index) ??
        [
          0.02, 0.09, 0.01, 0.18, 0.255, 0.33, 0.105, 0.185, 0.06, 0.13, 0.39, 0.155, 0.03, 0.06, 0.05,
          0.06, 0.06, 0.18, 0.423, 0.16, 0.393, 0.253,
        ][index] ??
        0
    guide = index === 0 ? 0 : 7
    dismissMap()
    toast(net.stops[index].name + '　·　' + net.stops[index].note)
    refresh()
    persist()
    return true
  }
  const tour = net ? atlas(net.data, net.stops, jump, dismissMap) : null
  function toggleMap() {
    if (!tour || preview || board || order) return
    if (bus?.ride) {
      bus.open()
      return
    }
    if (mapOpen) {
      dismissMap()
      return
    }
    tour.update(drive.pos(), s.mode, false)
    document.exitPointerLock?.()
    input.clear()
    mapOpen = paused = true
    snd.quiet()
    tour.open()
  }
  function frameView() {
    if (
      intro &&
      net &&
      !preview &&
      innerWidth / innerHeight > 1.2 &&
      !['station', 'bridge', 'baima', 'gym', 'mall'].includes(vistas[vista].key)
    ) {
      const wide = ['library', 'lize', 'expo', 'tangxi'].includes(vistas[vista].key)
      const shift = wide
        ? Math.min(0.126, Math.max(0.04, (innerWidth / innerHeight - 1.27) * 0.28))
        : 0.155
      camera.setViewOffset(innerWidth, innerHeight, -innerWidth * shift, 0, innerWidth, innerHeight)
    } else if (camera.view?.enabled) camera.clearViewOffset()
  }
  function resize() {
    frameView()
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      s.quality === 'high' ? Math.min(1.5, devicePixelRatio) : Math.min(1, 1280 / innerWidth),
    )
    renderer.setSize(innerWidth, innerHeight, false)
    renderer.shadowMap.enabled = s.quality === 'high'
  }
  window.addEventListener('resize', resize)
  resize()
  function refresh() {
    bus?.syncAudio(!intro && !board && !paused && !preview && !mapOpen)
    frameView()
    lighting.set(dusk(), s.hour, s.rain)
    el('sun').innerHTML = icons[+dusk()]
    el('audio').innerHTML = icons[2 + Number(s.mute)]
    skyline.root.visible = preview
    town.visible = !preview
    if (net) {
      show('skyCity', !preview)
      show('mapCity', !preview)
      show('busCity', !preview && !intro)
      el('skyCity').textContent = bus?.ride ? '镜头' : bird ? '回街面' : '鸟瞰'
      show('sourceCity', !hidden && !preview)
      tour?.update(drive.pos(), s.mode, !intro && !preview && !hidden && !board)
    }
    show('tour', preview)
    show('intro', intro && !preview)
    show('pause', !intro && !preview)
    show('bar', !hidden && !board)
    show('hud', !intro && !hidden && !board && !preview)
    show('touch', !intro && !board && !preview && !hidden)
    show('dialog', !!board)
    if (board || preview) {
      document.exitPointerLock?.()
      input.clear()
    }
    if (hidden || board) show('toast', false)
    hudTimer = 0
  }
  function toast(text: string, duration = 2.5) {
    toastTimer = duration
    el('toast').textContent = text
    show('toast', !hidden && !board)
  }
  function persist() {
    s.hotelLevel = s.mode === 'walk' && net?.hotel.card(s.person.x, s.person.z) ? net.hotel.level : 0
    if (!save(s)) toast('本机存储不可用，本次进度只保留在内存中')
  }
  function time() {
    if (order || board) return
    wait(s)
    refresh()
    persist()
    if (!intro && !preview) toast(dusk() ? '傍晚了，去巷口看看夹饼摊' : '早上好，包子刚出笼')
  }
  function showTower(on: boolean) {
    preview = on
    fixedCam = undefined
    board = ''
    paused = false
    angle = 0
    refresh()
  }
  function startGame() {
    if (!intro) return
    intro = false
    snd.arm()
    snd.bell()
    refresh()
    view.focus()
  }
  function nearest() {
    const p = drive.pos()
    if (bus?.ride || (s.mode === 'walk' && bus?.sim.platform(p))) return 'bus'
    if (s.mode !== 'walk') return 'ride'
    if (net?.hotel.card(p.x, p.z)) return 'record'
    if (dist(p, s.bike) < 2.7 || dist(p, s.car) < 3.55) return 'ride'
    for (let k of kinds)
      if (
        dist(p, shops[k]) < 3.22 &&
        (net
          ? (p.x - shops[k].x) * Math.sin(net.sites[k].a) +
              (p.z - shops[k].z) * Math.cos(net.sites[k].a) >
            0.35
          : p.z > shops[k].z)
      )
        return k
    if (
      dist(p, timeSeat) < 2.7 ||
      (net && town.userData.benches?.some((q: { x: number; z: number }) => dist(p, q) < 2.2))
    )
      return 'seat'
    if (nearbyCard(net, p)) return 'postcard'
    if (net?.recordAt(p.x, p.z)) return 'record'
    if (crowd.customers.some((q) => dist(p, q) < 2.3)) return 'chat'
    return ''
  }
  function hud() {
    const p = bus?.ride ?? drive.pos(),
      km = Math.abs(v.speed * 3.6)
    tour?.update(p, s.mode, true)
    const place = net
      ? net.title(p.x, p.z)
      : p.z < -115
        ? '滨水步道'
        : p.x < -12 && p.x > -100 && p.z > 9 && p.z < 62
          ? '白马公园'
          : Math.abs(p.x) < 7
            ? '大桥路'
            : Math.abs(p.z) < 14
              ? '白马路'
              : '街巷'
    el('loc').innerText =
      place +
      '　' +
      now() +
      '　' +
      (s.mode === 'walk'
        ? '步行'
        : (s.mode === 'bike' ? (v.push ? '推行 ' : '骑行 ') : '驾车 ') + km.toFixed(0) + ' km/h')
    el('bag').innerText = '背包 ' + s.bag.reduce((n, i) => i.count + n, 0) + '　·　¥ ' + s.money
    const n = nearest()
    const record = n === 'record' ? net?.recordAt(p.x, p.z) : undefined
    const activity = record ? net?.workshopAt(p.x, p.z)?.activity : undefined
    const kitchen = record ? net?.diningKey(p.x, p.z) : undefined
    const str =
      record === liftCard
        ? net?.hotel.level === 1
          ? '乘客梯 · 上十八楼'
          : '乘客梯 · 回大堂'
        : record === reception
          ? '前台 · 右侧客梯上楼'
          : record === corridor
            ? '十八层 · 找到 1806'
            : record === skyRoom
              ? '窗边休息 · 实景依据'
              : kitchen
                ? '看菜点单 · 实景依据'
                : n === 'record'
                  ? activity === 'brush'
                    ? '画室试笔 · 实景依据'
                    : activity === 'fruit'
                      ? '称重买胡柚 · 实景依据'
                      : record === mallGrill
                        ? '桌边烤肉 · 实景依据'
                        : record === eastGuest
                          ? '开电脑 · 休息 · 实景依据'
                          : record === baimaGuest || record === guestRoom
                            ? '休息 · 实景依据'
                            : record === reading || record === upperReading || record === northReading
                              ? '翻阅街角手记 · 实景依据'
                              : '看这栋楼的实景依据'
                  : n === 'postcard'
                    ? '制作纪念明信片'
                    : n === 'chat'
                      ? '和等位的街坊聊聊'
                      : n === 'ride'
                        ? s.mode === 'walk'
                          ? dist(p, s.bike) < 2.7
                            ? '骑自行车'
                            : '驾驶汽车'
                          : '停车下车'
                        : n === 'seat'
                          ? '坐下等到' + (dusk() ? '清晨' : '傍晚')
                          : n === 'bun'
                            ? '阿满包子铺'
                            : n === 'pie'
                              ? '巷口夹饼'
                              : ''
    show('prompt', !!str && !order && !hotelLift?.busy)
    el('prompt').textContent = (n === 'ride' ? 'F' : 'E') + '　' + str
    const routes = [
      ['包子铺', shops.bun],
      ['自行车', s.bike],
      ['小汽车', s.car],
      ['夹饼摊', shops.pie],
      ['公园长椅', timeSeat],
      ['滨水步道', net?.stops[3] || { x: 0, z: -123 }],
      [net ? '北门老街' : '后街小巷', net?.stops[4] || { x: 18, z: 43 }],
    ] as const
    if (guide < routes.length) {
      const [name, q] = routes[guide],
        a = Math.atan2(q.x - p.x, p.z - q.z) + p.a + v.look
      el('nav').innerHTML =
        '<span style="display:inline-block;transform:rotate(' +
        a +
        'rad)">↑</span>　' +
        name +
        '　' +
        Math.round(dist(p, q)) +
        ' m　 ·　G 换目标'
    } else el('nav').innerText = net ? 'M 全城地图　·　G 找车 / 早餐' : 'G 选择去处'
    if (!order) bus?.hud()
  }
  const click = (id: string, fn: () => void) => (el(id).onclick = fn)
  function close() {
    if (board === 'weigh') scaleFace(1)
    board = ''
    paused = false
    dialog.innerHTML = ''
    refresh()
    view.focus()
    snd.arm()
  }
  function panel(key: string, inside: string) {
    board = key
    paused = key !== 'order'
    dialog.className = key
    dialog.innerHTML = '<article>' + inside + '</article>'
    refresh()
    if (el('close')) click('close', close)
  }
  function portraitSession() {
    const place = net?.shopAt(s.person.x, s.person.z)
    if (place?.id !== 0) return
    const card = document.createElement('canvas')
    let mono = true,
      pose = 0
    const moment = now()
    const shoot = () => expose(place.lot, renderer, scene, person.root, pose)
    let image = shoot()
    panel(
      'postcard',
      '<div id="paper"></div><div><button id="close">离开</button><button id="retake">换姿势</button><button id="film">转彩色</button><button class="primary" id="saveCard">保存照片</button></div>',
    )
    dialog.classList.add('studio-print')
    el('paper').append(card)
    const print = () => {
      develop(card, image, mono, moment)
      el('film').textContent = mono ? '转彩色' : '转黑白'
    }
    print()
    click('film', () => {
      mono = !mono
      print()
    })
    click('retake', () => {
      pose = (pose + 1) % 3
      image = shoot()
      print()
    })
    click('saveCard', () => savePrint(card, '红旗街-' + (mono ? '黑白' : '彩色') + '纪念照'))
  }
  function savePrint(card: HTMLCanvasElement, title: string) {
    const file = document.createElement('a')
    file.href = card.toDataURL('image/jpeg', 0.96)
    file.download = '常山漫游-' + title + '.jpg'
    file.click()
  }
  function souvenir(room?: string) {
    if (!net) return
    const item: Parameters<typeof postcard>[0] | undefined = room
      ? {
          title: room,
          site: 'oldtown',
          subtitle: '老城漫步 · 店内留影',
          eye: [0, 0, 0],
          look: [0, 0, 0],
          area: [0, 0, 0],
          fov: camera.fov,
        }
      : nearbyCard(net, drive.pos())
    if (!item) return
    const card = postcard(item, net, renderer, scene, now(), room ? camera : undefined)
    const inStudio = net.shopAt(s.person.x, s.person.z)?.id === 0
    panel(
      'postcard',
      '<div id="paper"></div><div><button id="close">继续漫游</button>' +
        (inStudio ? '<button id="studioPrint">拍张人像</button>' : '') +
        '<button class="primary" id="saveCard">保存明信片</button></div>',
    )
    el('paper').append(card)
    if (inStudio) click('studioPrint', portraitSession)
    click('saveCard', () => savePrint(card, item.title))
  }
  function shop(k: Kind, choice = 0, qty = 1) {
    const o = { kind: k, choice, qty, ticket: s.served },
      err = validate(s, o),
      bun = k === 'bun'
    panel(
      'order',
      '<h2>' +
        (bun ? '辣包子刚出笼，要几个？' : '夹饼要不要辣？') +
        '</h2><p>' +
        (bun ? '阿满包子铺　05:00 – 12:00' : '巷口夹饼　07:00 – 21:00') +
        '　余 ' +
        s.stock[k] +
        ' 份</p><div>' +
        choices[k]
          .map(
            (text, i) =>
              '<button id="ch' +
              i +
              '" class="' +
              (choice === i ? 'active' : '') +
              '">' +
              text +
              '</button>',
          )
          .join('') +
        (bun ? '<button id="minus">−</button> ' + qty + ' <button id="plus">＋</button>' : '') +
        '</div><div><button id="close">取消</button>' +
        (err
          ? '<em>' + err + '</em>' + (err === '零钱不足' ? '' : '<button id="rest">等到明早</button>')
          : '<button class="primary" id="buy">确认购买　¥ ' + price(k, qty) + '</button>') +
        '</div>',
    )
    choices[k].forEach((_, i) => click('ch' + i, () => shop(k, i, qty)))
    if (bun) {
      click('plus', () => shop(k, choice, Math.min(5, qty + 1)))
      click('minus', () => shop(k, choice, Math.max(1, qty - 1)))
    }
    if (err) {
      if (el('rest'))
        click('rest', () => {
          close()
          if (s.hour < 12) wait(s)
          time()
        })
    } else
      click('buy', () => {
        if (order || validate(s, o)) return
        order = o
        progress = 0
        close()
        snd.hiss(bun ? 1.8 : 4.1, 0.18)
        snd.note(bun ? 315 : 720, 0.24, 0.1)
        toast(bun ? '揭开蒸笼 · 正在装袋' : '沥油 · 夹入油炸粿和臭豆腐', 2.8)
      })
  }
  function bag() {
    panel(
      'bag',
      '<h2>随身背包　¥ ' +
        s.money +
        '</h2>' +
        (s.bag.length
          ? s.bag
              .map(
                (i, j) =>
                  '<div>' +
                  i.name +
                  ' × ' +
                  i.count +
                  '<button id="eat' +
                  j +
                  '">吃一份</button></div>',
              )
              .join('')
          : '<p>还没买吃的。走近摊位后按 E 点单。</p>') +
        '<div><button id="close" class="primary">继续漫游</button></div>',
    )
    s.bag.forEach((it, j) =>
      click('eat' + j, () => {
        if (!--it.count) s.bag.splice(j, 1)
        persist()
        snd.hiss(0.42, 0.17)
        bag()
      }),
    )
  }
  function pause() {
    if (board) {
      close()
      return
    }
    hidden = false
    snd.quiet()
    persist()
    panel(
      'pause',
      '<h2>歇一会儿</h2><p>WASD 移动或转向，Shift 加速，空格刹车。<br>鼠标拖动观察，双击锁定。E 点单，F 换乘，P 停稳推车。<br>C 切视角，R 复位，B 背包，G 导览。<br>T 切换时段，H 隐藏界面，Esc 暂停。' +
        (net ? '<br>J 公交选站，E 乘车，车上按 G 切换倍速。' : '') +
        '</p><div><button id="quality">画质 · ' +
        (s.quality === 'high' ? '高' : '低') +
        '</button><button id="smooth">' +
        (s.smooth ? '恢复' : '减少') +
        '晃动</button><button id="remap">改键</button></div>' +
        (net && !order
          ? '<div><button id="midday">正午</button><button id="afterdark">入夜</button><button id="rain">' +
            (s.rain ? '转晴' : '下雨') +
            '</button></div>'
          : '') +
        '<div>音量 <input id="vol" type="range" value="' +
        s.volume +
        '" min="0" max="1" step=".05"><button id="recover">找回两辆车</button></div><div><button id="clear">清除进度</button><button id="clock">钟楼预览</button><button id="close" class="primary">继续</button></div>',
    )
    if (net && !order) {
      function chooseHour(h: number) {
        if (s.hour > h + 0.1) {
          s.day++
          s.stock = { ...fresh().stock }
        }
        s.hour = h
        persist()
        close()
        toast(now() + '　' + (h === 12.5 ? '正午 · 包子铺已收摊' : '夜游 · 夹饼摊营业至 21:00'))
      }
      click('midday', () => chooseHour(12.5))
      click('afterdark', () => chooseHour(20))
      click('rain', () => {
        s.rain = !s.rain
        persist()
        close()
        toast(s.rain ? '下雨了 · 路面湿滑' : '天放晴了')
      })
    }
    click('recover', () => {
      abort()
      bus?.reset()
      drive.reset(true)
      close()
      guide = 1
      persist()
    })
    click('clock', () => {
      if (!order) showTower(true)
      else {
        close()
        toast('出餐后再查看模型')
      }
    })
    click('quality', () => {
      s.quality = s.quality === 'high' ? 'low' : 'high'
      resize()
      persist()
      close()
    })
    click('smooth', () => {
      s.smooth = !s.smooth
      persist()
      close()
    })
    click('clear', () => {
      if (confirm('清除本机漫游进度并重新开始？')) {
        localStorage.removeItem(slot)
        location.reload()
      }
    })
    el('vol').oninput = (e) => {
      s.volume = Number((e.target as HTMLInputElement).value)
      s.mute = !s.volume
      bus?.syncAudio(false)
      persist()
    }
    click('remap', remap)
  }
  function remap() {
    const names = [
      'KeyW',
      'KeyS',
      'KeyA',
      'KeyD',
      'ShiftLeft',
      'Space',
      'KeyE',
      'KeyF',
      'KeyC',
      'KeyR',
      'KeyB',
      'KeyG',
      ...(net ? ['KeyJ'] : []),
      'KeyH',
      'KeyT',
    ]
    panel(
      'keys',
      '<h2>点选后按新键</h2><div>' +
        names
          .map(
            (k, i) =>
              '<button id="' +
              k +
              '">' +
              '前 后 左 右 加速 刹车 互动 换乘 视角 复位 背包 导览 界面 时段'.split(' ')[i] +
              ' ' +
              (Object.keys(s.keys).find((a) => s.keys[a] === k) || k).replace('Key', '') +
              '</button>',
          )
          .join('') +
        '</div><div><button id="default">恢复默认</button><button class="primary" id="close">完成</button></div>',
    )
    names.forEach((k) =>
      click(k, () => {
        input.bind(k)
        el(k).innerText = '按下新键'
      }),
    )
    click('default', () => {
      s.keys = {}
      persist()
      remap()
    })
  }
  function abort() {
    if (order) {
      order = undefined
      progress = -1
      toast('已取消，未扣款')
    }
  }
  function action(key: string) {
    if (hotelLift?.busy) return
    if (key === 'Rebind') {
      persist()
      remap()
      return
    }
    if (board === 'transit' && (key === 'KeyJ' || key === 'KeyM')) {
      close()
      return
    }
    if (net && mapOpen) {
      if (key === 'KeyM' || key === 'Escape') dismissMap()
      return
    }
    if (net && !board && !preview && !order) {
      if (key === 'KeyJ' && bus && !intro) {
        bus.open()
        return
      }
      if (key === 'KeyM') {
        toggleMap()
        return
      }
      if (key === 'KeyV') {
        if (intro) startGame()
        if (bus?.ride) {
          action('KeyC')
          return
        }
        bird = !bird
        cam.reset()
        refresh()
        return
      }
    }
    if (preview) {
      if (key === 'Escape') showTower(false)
      return
    }
    if (intro) {
      if (key === 'Enter') enter()
      return
    }
    if (key === 'Escape') {
      pause()
      return
    }
    if (board) return
    if (key === 'KeyH') {
      hidden = !hidden
      refresh()
    }
    if (key === 'KeyR') {
      bird = false
      cam.reset()
      refresh()
      abort()
      bus?.reset()
      drive.reset()
      persist()
      toast('已回到包子铺附近')
      return
    }
    if (order) return
    if (bus?.ride) {
      if (key === 'KeyX' || key === 'Space') return bus.cabin(key)
      if (key === 'KeyG') {
        bus.toggleRate()
        return
      }
      if (key === 'KeyF' || key === 'KeyE') {
        bus.interact()
        return
      }
    }
    if (key === 'KeyT') time()
    if (key === 'KeyP' && s.mode === 'bike') {
      if (Math.abs(v.speed) > 0.4) return toast('先停稳再切换推行')
      v.push = !v.push
      if (v.push && !drive.clear(s.bike, 'bike')) {
        v.push = false
        return toast('请到宽敞处推车')
      }
      v.first = false
      toast(v.push ? '步行推车 · 再按 P 骑行' : '重新骑行')
    }
    if (key === 'KeyC') {
      bird = false
      refresh()
      v.first = !v.first
      v.pitch = v.look = 0
    }
    if (key === 'KeyB') bag()
    if (key === 'KeyG') guide = (guide + 1) % 8
    if (key === 'KeyF') {
      bus?.reset()
      toast(drive.ride())
      if (s.mode === 'bike') {
        guide = 2
        snd.bell()
      } else if (s.mode === 'car') {
        guide = 3
        snd.note(76, 0.52, 0.19, 0, 152)
      }
      persist()
    }
    if (key === 'KeyE') {
      let n = nearest()
      if (n === 'bus') bus?.interact()
      else if (n === 'bun' || n === 'pie') shop(n)
      else if (n === 'record' && net) {
        const q = net.recordAt(s.person.x, s.person.z)
        if (!q) return
        const activity = net.workshopAt(s.person.x, s.person.z)?.activity
        const dining = net.diningKey(s.person.x, s.person.z)
        const studio = net.shopAt(s.person.x, s.person.z)?.id === 0
        panel(
          'record',
          '<h2>' +
            q.name +
            '</h2><strong>' +
            q.confidence +
            '</strong><p>' +
            q.detail +
            '</p><p>参考　' +
            q.source +
            '</p><div>' +
            (activity === 'brush'
              ? '<button id="draw">铺纸试笔</button>'
              : activity === 'fruit'
                ? '<button id="pick">过秤买胡柚</button>'
                : q === reading || q === upperReading || q === northReading
                  ? '<button id="read">翻阅《常山街角手记》</button>'
                  : '') +
            (dining ? '<button id="seeMenu">看菜点单</button>' : '') +
            (studio ? '<button id="studioPrint">拍张人像</button>' : '') +
            (q === liftCard
              ? '<button id="takeLift">' +
                (net.hotel.level === 1 ? '18F　客房' : '1F　大堂') +
                '</button>'
              : '') +
            (q === mallGrill ? '<button id="hotplate">桌边烤肉</button>' : '') +
            (q === eastGuest ? '<button id="openPC">开电脑</button>' : '') +
            (q === skyRoom || q === eastGuest || q === guestRoom || q === baimaGuest
              ? '<button id="innRest">歇到' + (dusk() ? '清晨' : '傍晚') + '</button>'
              : '') +
            '<button id="roomCard">按当前视角留影</button><button id="close" class="primary">继续逛街</button></div>',
        )
        if (activity === 'brush') click('draw', () => desk(panel, close, toast))
        if (activity === 'fruit') click('pick', () => weigh(panel, close, toast, s, persist))
        if (q === reading || q === upperReading || q === northReading)
          click('read', () => booklet(panel))
        if (dining)
          click('seeMenu', () => dine(dining, q.name, renderer, s, panel, close, toast, persist))
        if (studio) click('studioPrint', portraitSession)
        if (q === mallGrill) click('hotplate', () => roast(s, panel, close, toast, persist))
        if (q === eastGuest) click('openPC', () => playPass(panel, close))
        if (q === liftCard)
          click('takeLift', () => {
            close()
            input.clear()
            bird = false
            fixedCam = undefined
            hotelLift?.start()
            cam.reset()
          })
        if (q === skyRoom || q === eastGuest || q === guestRoom || q === baimaGuest)
          click('innRest', () => {
            close()
            time()
          })
        click('roomCard', () => souvenir(q.name))
      } else if (n === 'postcard') souvenir()
      else if (n === 'seat') time()
      else if (n === 'chat')
        toast(dusk() ? '「夹饼加块臭豆腐，记得趁热吃。」' : '「刚出笼的辣包子，前头就有。」')
      else if (n === 'ride') action('KeyF')
      else toast('走近摊位、长椅或车辆后互动')
    }
    hudTimer = 0
  }
  const input = controls(view, s, action, (x, y) => {
    if (board || intro || preview || order || mapOpen) return
    if (hotelLift?.busy) return
    if (s.mode === 'walk' && !bus?.ride) s.person.a -= x * 0.0033
    else v.look = clamp(v.look - x * 0.0033, -2.3, 2.3)
    v.pitch = clamp(v.pitch - y * 0.0032, -1.12, v.first ? 1.08 : 0.24)
  })
  if (net) {
    click('vistaCity', () => {
      vista = (vista + 1) % vistas.length
      selectedView = true
      labelView()
      frameView()
    })
    click('chooseCity', toggleMap)
    click('mapCity', toggleMap)
    click('busCity', () => action('KeyJ'))
    click('skyCity', () => action('KeyV'))
    document.addEventListener('citymap', toggleMap)
    document.addEventListener('cityguide', () => {
      if (intro) startGame()
    })
  }
  click('start', enter)
  click('pause', pause)
  click('sun', time)
  click('bag', () => action('KeyB'))
  click('prompt', () => action('KeyE'))
  el('nav').style.pointerEvents = 'auto'
  el('nav').onclick = () => action('KeyG')
  click('audio', () => {
    s.mute = !s.mute
    snd.arm()
    persist()
    refresh()
  })
  click('preview', () => showTower(true))
  click('angle', () => (angle = (angle + 1) % 4))
  click('back', () => {
    showTower(false)
    if (!intro) snd.arm()
  })
  window.addEventListener('blur', () => {
    input.clear()
    if (!intro && !board && !preview && !mapOpen) pause()
  })
  window.addEventListener('pagehide', persist)
  function progressOrder(dt: number) {
    if (!order) return
    if (dist(drive.pos(), shops[order.kind]) > 3.45) {
      abort()
      return
    }
    let old = progress
    progress += dt / 4.8
    if (old < 0.54 && progress >= 0.54) {
      snd.note(583, 0.16, 0.11)
      toast(
        order.kind === 'bun'
          ? '夹好包子，准备递给你'
          : order.choice
            ? '加上辣酱，装袋'
            : '不加辣酱，直接装袋',
        1.8,
      )
    }
    if (progress >= 1) {
      let o = order
      order = undefined
      progress = -1
      const err = deliver(s, o)
      if (!err) {
        snd.hiss(0.31, 0.2)
        snd.note(1140, 0.31, 0.09)
        guide = o.kind === 'bun' ? 1 : 4
        persist()
      }
      toast(
        err ||
          '已收到 ' + o.qty + ' 份　−¥ ' + price(o.kind, o.qty) + '　余额 ¥ ' + s.money + '　B 查看',
      )
    }
  }
  function update(dt: number) {
    const spent = bus && !intro && !board && !preview ? bus.tick(t, dt) : dt
    t += spent
    if (!intro && !board && !preview) {
      hotelLift?.tick(dt)
      const [forward, right] = hotelLift?.busy ? [0, 0] : input.axes()
      if (bus?.ride) bus.move(dt, forward, right)
      if (order && (right || forward)) abort()
      const turn = hotelLift?.busy ? 0 : input.down('KeyQ') - input.down('KeyZ')
      if (bus?.ride) v.look = clamp(v.look + turn * dt * 1.82, -2.8, 2.8)
      else if (s.mode === 'walk') s.person.a += turn * dt * 1.82
      if (s.mode !== 'walk' && Math.abs(v.speed) > 0.5) v.look *= Math.exp(-dt * 2.1)
      if (!bus?.ride) {
        const running = !!input.down('ShiftLeft', 'ShiftRight')
        const p = s.person
        const stairs = s.mode === 'walk' && stairAt(net, p.x, p.z)
        const [f, r] = stairs ? stairInput(stairs, p, forward, right, running) : [forward, right]
        drive.tick(dt, f, r, running, !!input.down('Space'))
      }
      if (!order) {
        const was = s.hour
        s.hour = Math.min(21.99, s.hour + spent / 900)
        if ([10.5, 16, 19.5].some((h) => was < h && s.hour >= h)) lighting.set(dusk(), s.hour, s.rain)
      }
      progressOrder(dt)
      snd.update(t, v.distance, v.speed)
      if (clock > 1) {
        persist()
        clock = 0
      }
      clock += dt
    }
    return spent
  }
  function render(dt: number) {
    let p = bus?.ride ?? drive.pos()
    if (preview) {
      const shots = [
        [[30, 11, 49], [0, 13.5, 0], 43],
        [[6, 22.5, 18], [3.9, 24.2, 9.2], 43],
        [[1.4, 1.68, 17], [2.9, 2.9, 7], 58],
        [[-36, 3, 87], [0, 13, 0], 34],
      ]
      let [a, b, f] = shots[angle]
      cam.set(a as number[], b as number[], f as number)
      skyline.update(s.hour)
      lighting.move(new T.Vector3(0, 0, 0))
    } else {
      for (let k of kinds) {
        taskLights[k].intensity = open(k, s.hour) ? (dusk() ? 3.8 : 1.5) : 0
        stores[k].update(
          t,
          order?.kind === k ? progress : -1,
          !!order?.choice,
          s.stock[k],
          open(k, s.hour),
          order?.qty || 1,
        )
      }
      let parked = []
      for (let k of ['bike', 'car'] as const) {
        const { x, z, a } = s[k],
          o = vehicles[k],
          use = !intro && s.mode === k
        o.root.position.set(x, groundHeight(x, z) + 0.006, z)
        o.root.rotation.y = a
        o.update(
          use ? v.distance : 0,
          use ? v.speed : 0,
          use ? v.steer : 0,
          use && (v.brake || v.push),
          use,
          use && (v.first || v.push),
          dusk(),
        )
        if (!use) {
          for (let n of k === 'car' ? [-1, 0, 1] : [-0.5, 0.5])
            parked.push({ ...offset(s[k], 0, n), r: k === 'car' ? 0.9 : 0.35 })
        }
      }
      person.root.visible =
        !intro && !bus?.ride && !bus?.exiting && (s.mode === 'walk' || v.push) && !v.first && !order
      const walker = v.push ? offset(p, -0.57, -0.035) : p
      person.root.position.set(walker.x, groundHeight(walker.x, walker.z), walker.z)
      person.root.rotation.y = p.a
      if (person.root.visible)
        person.update(
          t,
          v.speed,
          v.push,
          s.rain && !net?.indoors(walker.x, walker.z),
          stairAt(net, walker.x, walker.z),
        )
      const actor = {
        ...p,
        r: s.mode === 'walk' ? 0.36 : s.mode === 'bike' ? 0.88 : 1.86,
        parked,
        hour: s.hour,
        rain: s.rain,
      }
      if (intro && net) {
        const [eye, focus] = vistas[vista].view
        actor.x = vistas[vista].key === 'bridge' ? focus[0] : eye[0]
        actor.z = vistas[vista].key === 'bridge' ? focus[2] : eye[2]
      }
      drawTransit?.(actor)
      crowd.update(t, dt, dusk(), actor, s.served)
      staff?.(t, dt, p)
      if (city) city.animate(t, dusk(), s.hour, s.rain)
      if (fixedCam) cam.set(fixedCam[0], fixedCam[1], fixedCam[2][0])
      else if (intro && net) {
        const [eye, dest, fov] = vistas[vista].view
        cam.set(eye, dest, fov)
      } else if (bus?.ride || bus?.exiting) bus.camera()
      else if (bird && !order && board !== 'order') {
        const tilt = p.a + v.look
        const boom = offset({ ...p, a: tilt }, 0, -105)
        const focus = offset({ ...p, a: tilt }, 0, 77)
        cam.set([boom.x, 159, boom.z], [focus.x, 3, focus.z], 58)
      } else if (intro) cam.set([-57.8, 1.91, 2.87], [-38.7, 4.55, -7.05], 61)
      else
        cam.update(
          dt,
          order?.kind ||
            (board === 'order' ? (dist(s.person, shops.bun) < 4 ? 'bun' : 'pie') : undefined),
        )
      if (city) city.sync(camera.position.x, camera.position.z, camera.position.y > 68)
      lighting.move(camera.position)
      weather?.(
        renderer,
        camera,
        t,
        s.rain,
        s.quality === 'high',
        s.hour >= 19.5,
        !!((bus?.ride && v.first) || net?.indoors(camera.position.x, camera.position.z)),
      )
    }
    if (!intro && !preview && !board && !hidden && (hudTimer -= dt) <= 0) {
      hudTimer = 0.1
      hud()
    }
    if (toastTimer > 0 && (toastTimer -= dt) <= 0) show('toast', false)
    renderer.render(scene, camera)
    frame++
  }
  refresh()
  if (qs.has('tower')) showTower(true)
  const samples: number[][] = []
  const gl = renderer.getContext(),
    ext = gl.getExtension('WEBGL_debug_renderer_info')
  if (session)
    Object.assign(window, {
      qa: {
        s,
        v,
        drive,
        net,
        city,
        bus,
        tour,
        jump,
        action,
        decode,
        fresh,
        cam: (eye: number[], to: number[], fov = 58) => (fixedCam = eye ? [eye, to, [fov]] : undefined),
        samples,
        step: () => update(1 / 60),
        stats: () => ({
          frame,
          t,
          total,
          board,
          progress,
          info: renderer.info.render,
          mem: renderer.info.memory,
          renderer: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown',
          near: nearest(),
          p: drive.pos(),
          width: view.width,
          height: view.height,
        }),
        sync() {
          refresh()
          persist()
        },
      },
    })
  render(0)
  start.disabled = false
  start.querySelector('span')!.textContent = '进入常山'
  labelView()
  let last = performance.now(),
    debt = 0
  function loop(n: number) {
    requestAnimationFrame(loop)
    const ms = Math.max(0, n - last)
    last = Math.max(last, n)
    if (paused || document.hidden) return
    const dt = Math.min(0.115, ms / 1000)
    debt += dt
    total += dt
    while (debt >= 1 / 60) {
      update(1 / 60)
      debt -= 1 / 60
    }
    render(dt)
    if (session)
      samples.push([
        ms,
        renderer.info.render.calls,
        renderer.info.render.triangles,
        renderer.info.memory.geometries,
        renderer.info.memory.textures,
      ])
  }
  requestAnimationFrame(loop)
}
run().catch((err) => {
  console.error(err)
  start.textContent = '加载失败 · 点此重试'
  start.disabled = false
  start.onclick = () => location.reload()
  el('toast').textContent = '请检查 WebGL 2 和本地服务'
  show('toast', true)
})
