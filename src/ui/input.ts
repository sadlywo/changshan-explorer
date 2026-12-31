import type { State } from '../save/game'
export function controls(
  view: HTMLCanvasElement,
  s: State,
  action: (code: string) => void,
  look: (dx: number, dy: number) => void,
) {
  const keys = new Set<string>()
  let joyX = 0,
    joyY = 0
  function clear() {
    keys.clear()
    joyX = joyY = 0
  }
  const code = (key: string) => s.keys[key] || key
  let capture = ''
  window.addEventListener('keydown', (e) => {
    if (capture) {
      e.preventDefault()
      if (e.code !== 'Escape' && e.code && e.code !== 'Process') {
        const other = code(e.code)
        const last = Object.keys(s.keys).find((k) => s.keys[k] === capture) || capture
        s.keys[last] = other
        s.keys[e.code] = capture
      }
      capture = ''
      action('Rebind')
      return
    }
    const c = code(e.code)
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault()
    if (!e.repeat) {
      keys.add(c)
      action(c)
    }
  })
  window.addEventListener('keyup', (e) => keys.delete(code(e.code)))
  let pointer = -1,
    px = 0,
    py = 0
  view.onpointerdown = (e) => {
    pointer = e.pointerId
    px = e.clientX
    py = e.clientY
    view.setPointerCapture(pointer)
  }
  view.onpointermove = (e) => {
    if (document.pointerLockElement === view) look(e.movementX, e.movementY)
    else if (pointer === e.pointerId) {
      look(e.clientX - px, e.clientY - py)
      px = e.clientX
      py = e.clientY
    }
  }
  view.onpointerup = view.onpointercancel = () => (pointer = -1)
  view.ondblclick = () => {
    if (matchMedia('(pointer:fine)').matches)
      try {
        view.requestPointerLock()?.catch(() => {})
      } catch {}
  }
  for (let b of document.querySelectorAll<HTMLButtonElement>('[data-key]')) {
    const c = b.dataset.key!
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId)
      keys.add(c)
      action(c)
    }
    b.onpointerup = b.onpointercancel = () => keys.delete(c)
  }
  const joy = document.getElementById('stick')!,
    knob = joy.firstElementChild as HTMLElement
  joy.onpointerdown = (e) => joy.setPointerCapture(e.pointerId)
  joy.onpointermove = (e) => {
    if (!joy.hasPointerCapture(e.pointerId)) return
    let r = joy.getBoundingClientRect(),
      x = e.clientX - r.left - r.width / 2,
      y = e.clientY - r.top - r.height / 2
    let l = Math.max(38, Math.hypot(x, y))
    joyX = x / l
    joyY = -y / l
    knob.style.transform = 'translate(' + joyX * 38 + 'px,' + -joyY * 38 + 'px)'
  }
  joy.onpointerup = joy.onpointercancel = () => {
    knob.style.transform = ''
    joyX = joyY = 0
  }
  const down = (...names: string[]) => (names.some((n) => keys.has(n)) ? 1 : 0)
  return {
    clear,
    bind(key: string) {
      capture = key
    },
    down,
    axes: () => [
      joyY || down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'),
      joyX || down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'),
    ],
  }
}
