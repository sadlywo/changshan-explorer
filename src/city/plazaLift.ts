import * as T from 'three'
import type { Network } from './network'
import { liftCard, lobbyY, suiteY } from './plazaFloor'
import { finish } from './plazaSurfaces'
import type { State } from '../save/game'
import type { makeDrive } from '../player/move'

export function plazaLift(
  net: Network,
  group: T.Group,
  s: State,
  drive: Awaited<ReturnType<typeof makeDrive>>,
  save: () => void,
  bell: () => void,
) {
  const site = net.sites.mall
  if (!site) return
  const root = new T.Group(),
    doors: T.Mesh[] = []
  root.position.set(site.x, 0, site.z)
  root.rotation.y = site.a
  root.visible = false
  group.add(root)
  const geometry = new T.BoxGeometry(0.788, 2.182, 0.062)
  const lamp = new T.MeshBasicMaterial({ color: 0xffcc85 })
  for (const d of [-1, 1]) {
    const door = new T.Mesh(geometry, finish('brass'))
    doors.push(door)
    const trim = new T.Mesh(new T.BoxGeometry(0.021, 2.157, 0.071), lamp)
    trim.position.x = -d * 0.365
    door.add(trim)
    root.add(door)
  }
  const indicator = document.createElement('div')
  indicator.id = 'liftDisplay'
  indicator.style.cssText =
    'position:fixed;z-index:15;left:50%;top:17%;transform:translateX(-50%);padding:10px 24px;background:#231d18ee;color:#ffe5ad;border:1px solid #ab875b;border-radius:5px;font:600 18px system-ui;letter-spacing:3px;pointer-events:none'
  indicator.hidden = true
  document.body.appendChild(indicator)
  let elapsed = 0,
    up = false,
    active = false,
    changed = false
  const { hotel } = net
  const stop = () => {
    active = false
    indicator.hidden = true
    root.visible = false
  }
  return {
    get busy() {
      return active
    },
    start() {
      if (active || s.mode !== 'walk' || hotel.card(s.person.x, s.person.z) !== liftCard) return
      up = hotel.level === 1
      active = true
      elapsed = 0
      changed = false
      drive.stop()
      drive.state.first = true
      drive.state.pitch = drive.state.look = 0
      // Center the passenger clear of both door leaves as they start closing.
      s.person.x = site.x + 6 * Math.cos(site.a) - 3.52 * Math.sin(site.a)
      s.person.z = site.z - 6 * Math.sin(site.a) - 3.52 * Math.cos(site.a)
      s.person.a = site.a + Math.PI
      this.tick(0)
    },
    tick(dt: number) {
      if (!active) return
      elapsed += dt
      if (elapsed >= 4.9 || hotel.card(s.person.x, s.person.z) !== liftCard) {
        stop()
        return
      }
      if (elapsed >= 2.4 && !changed) {
        hotel.level = up ? 18 : 1
        changed = true
        save()
      }
      const fraction = T.MathUtils.smoothstep(elapsed, 0.78, 4.03)
      if (elapsed >= 4.08 && indicator.hidden === false) {
        bell()
        indicator.hidden = true
      }
      if (elapsed < 4.08) {
        indicator.hidden = false
        indicator.textContent =
          (up ? '▲　' : '▼　') + Math.round(up ? 1 + 17 * fraction : 18 - 17 * fraction) + ' F'
      }
      const travel = T.MathUtils.smoothstep(Math.min(elapsed, 4.9 - elapsed), 0, 0.776)
      root.visible = true
      for (let j = 0; j < 2; j++)
        doors[j].position.set(
          6 + (2 * j - 1) * (0.393 + (1 - travel) * 0.765),
          (hotel.level === 1 ? lobbyY : suiteY) + 1.065,
          -2.28,
        )
    },
  }
}
