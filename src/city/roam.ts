import { local, type Network } from './network'
import type { Mode, Pose, State } from '../save/game'
import { dist, offset, type makeDrive } from '../player/move'
import type { buildWorld } from './world'
export function arrive(
  net: Network,
  city: ReturnType<typeof buildWorld>,
  s: State,
  drive: Awaited<ReturnType<typeof makeDrive>>,
  id: number,
  mode: Mode,
) {
  const target = net.stops[id]
  if (!target) return false
  const saved = { person: s.person, car: s.car, bike: s.bike, mode: s.mode }
  const restore = () => {
    Object.assign(s, saved)
    return false
  }
  const parkAway = () => ({ x: -6000, z: -6000, a: 0 })
  s.bike = parkAway()
  s.car = parkAway()
  drive.stop()
  function nearWalk() {
    for (const r of [0, 1.6, 3, 5, 8, 11, 15, 21, 28])
      for (let i = 0; i < 20; i++) {
        const t = (2 * Math.PI * i) / 20
        const p = local(target.x, target.z, target.a, r * Math.sin(t), r * Math.cos(t))
        if (city.allowed(p.x, p.z, 0.48) && drive.clear(p, 'walk', false)) return p
      }
  }
  function motor(k: 'bike' | 'car', start: Pose, bias: number) {
    const near = net.nearest(start.x, start.z, true, true)
    if (!near) return
    const { seg, x, z } = near
    let a = seg.a - Math.PI / 2
    if (seg.r.n === '大桥路' && target.z < 0 && Math.cos(a) < 0) a += Math.PI
    const w = seg.r.w
    for (const move of [0, 3, -3, 6, -6, 9, -9, 12, -12])
      for (const lateral of seg.r.b
        ? [-0.51, w * 0.47, -w * 0.47]
        : mode === 'walk' && w > 3.15
          ? [
              w - (k === 'bike' ? 0.56 : 1.12),
              -w + (k === 'bike' ? 0.56 : 1.12),
              w * 0.47,
              -w * 0.47,
              0,
            ]
          : [w * 0.47, -w * 0.47, 0, w * 0.696, -w * 0.696]) {
        const p = offset({ x, z, a }, lateral, move + bias)
        if (dist(p, s.person) < 2.65) continue
        if (drive.clear(p, k, false)) return p
      }
  }
  const spot = nearWalk()
  if (!spot) return restore()
  s.person = spot
  if (id === 0) {
    s.bike = { ...net.spawn.bike }
    s.car = { ...net.spawn.car }
  } else {
    const auto = motor(
      'car',
      spot,
      mode === 'car' ? 0 : target.name === '红旗街' ? 19 : target.name === '方文彬故居' ? 14 : 5,
    )
    if (!auto) return restore()
    s.car = auto
    const bike = motor('bike', spot, mode === 'bike' ? 0 : -4) || motor('bike', auto, -6)
    if (!bike) return restore()
    s.bike = bike
  }
  s.mode = mode
  drive.state.first = mode === 'walk'
  return true
}
export function decorate(demo: boolean) {
  document.title = demo ? '常山漫游 · 城区试玩版' : '常山漫游 · 常山县城'
  document.body.classList.add('urban')
  const element = (q: string) => document.querySelector<HTMLElement>(q)!
  element('h1 small').innerHTML = '城<br>区'
  const intro = element('.eyebrow')
  intro.innerHTML = intro.querySelector('svg')!.outerHTML + '浙江 · 衢州 <i></i> 常山县城'
  element('#intro .desktop').innerHTML =
    '<kbd>WASD</kbd> 移动　<kbd>F</kbd> 换乘　<kbd>M</kbd> 全城地图　<kbd>V</kbd> 鸟瞰'
  element('footer').firstChild!.textContent = demo
    ? '原创示意城区 · 街道布局虚构　'
    : '道路据公开数据 · 建筑为推估　'
  element('#intro').insertAdjacentHTML(
    'beforeend',
    '<button id="vistaCity" title="切换实机街景">01　文昌阁　→</button>',
  )
  element('#intro section').insertAdjacentHTML(
    'beforeend',
    '<button id="chooseCity">选择出发地 <b>↗</b></button>',
  )
  element('#bar').insertAdjacentHTML(
    'afterbegin',
    '<button id="mapCity" title="地图与目的地 M">地图</button><button id="busCity" title="公交线路 J">公交</button><button id="skyCity" title="切换鸟瞰 V">鸟瞰</button>',
  )
  document.body.insertAdjacentHTML(
    'beforeend',
    demo
      ? '<div id="sourceCity">常山漫游　·　城区试玩版</div>'
      : '<div id="sourceCity">© <a target="_blank" rel="noreferrer" href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> · <a href="https://docs.overturemaps.org/attribution/" target="_blank" rel="noreferrer">Overture Maps Foundation</a> · <a href="https://doi.org/10.5281/zenodo.8174931" target="_blank" rel="noreferrer">Qian Shi et al.</a> · Copernicus DEM GLO-30 · Contains modified Copernicus Sentinel data (2026)</div>',
  )
}
