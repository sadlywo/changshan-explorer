import './roaster.css'
import { buyMeal, kitchen, type State } from '../save/game'
import { rng } from '../world/materials'

export function roast(
  s: State,
  panel: (key: string, body: string) => void,
  close: () => void,
  toast: (t: string) => void,
  persist: () => void,
) {
  const [name, cost] = kitchen.grill[0],
    order = s.served
  panel(
    'roaster',
    `<header><h2>炭香烤肉</h2><span>三楼　·　余额 ¥${s.money}</span></header>
 <canvas id="grillView" width="840" height="428" aria-label="桌面烤盘，左边牛肉，右边烤肠"></canvas>
 <p id="grillStatus" aria-live="polite">点两份食材下锅，金色时翻面，再烤另一面。</p>
 <div><button id="beef">牛肉下锅</button><button id="sausage">烤肠下锅</button></div>
 <div><button id="close">离桌</button><button id="serveGrill" class="primary" disabled>打包${name} · ¥${cost}</button></div>`,
  )
  const canvas = document.getElementById('grillView') as HTMLCanvasElement,
    g = canvas.getContext('2d')!,
    msg = document.getElementById('grillStatus')!,
    pay = document.getElementById('serveGrill') as HTMLButtonElement
  const hot = [
    { id: 'beef', text: '牛肉', x: 305, state: 0, h: 0 },
    { id: 'sausage', text: '烤肠', x: 537, state: 0, h: 0 },
  ]
  const done = () => hot.every((t) => t.state === 3)
  const button = (id: string) => document.getElementById(id) as HTMLButtonElement
  function advance(i: number) {
    const t = hot[i]
    if (t.state === 3) return
    if (!t.state || t.state === 4) t.state = 1
    else if (t.h < 1) {
      msg.innerText = '再等一会儿，进度到金色区域再动筷。'
      return
    } else t.state++
    t.h = 0
    if (done()) {
      msg.innerText = '两份都烤好了，打包后在背包里享用。'
      pay.disabled = s.money < cost
      if (pay.disabled) pay.innerText = '余额不足'
    } else msg.innerText = '等进度到金色区域，点盘子或下方按钮。'
    refresh()
  }
  function refresh() {
    for (const t of hot) {
      const b = button(t.id)
      b.disabled = t.state === 3
      b.innerText = t.text + ['下锅', '翻面', '装盘', '已装盘', '重烤'][t.state]
      b.dataset.ready = String(t.h >= 1)
    }
  }
  hot.forEach((t, i) => (button(t.id).onclick = () => advance(i)))
  canvas.onclick = (e) => advance(e.offsetX < canvas.clientWidth / 2 ? 0 : 1)
  pay.onclick = () => {
    if (!done()) return
    const error = buyMeal(s, 'grill', 0, order)
    if (error) {
      msg.innerText = error
      return
    }
    pay.disabled = true
    persist()
    close()
    toast(name + ' 已放入背包')
  }
  function ellipse(x: number, y: number, w: number, h: number, c: string) {
    g.fillStyle = c
    g.beginPath()
    g.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    g.fill()
  }
  function paint(time: number) {
    const r = rng(142)
    g.fillStyle = '#77422b'
    g.fillRect(0, 0, 840, 428)
    for (let i = 0; i < 743; i++) {
      g.fillStyle = i % 2 ? '#4d211529' : '#f6bd9221'
      g.fillRect(840 * r(), 428 * r(), r() * 267, 1.72 * r())
    }
    for (const [w, h, color] of [
      [317, 211, '#422419'],
      [311, 208, '#d5b78e'],
      [295, 196, '#644936'],
      [286, 190, '#261b19'],
      [265, 179, '#3a3029'],
    ] as const)
      ellipse(420, 214, w, h, color)
    for (let i = -17; i <= 17; i++) {
      const x = i * 14.95,
        y = 171 * Math.sqrt(1 - (x / 263) ** 2)
      g.fillStyle = '#0f0d0b'
      g.fillRect(417 + x, 214 - y, 9, 2 * y)
      g.fillStyle = '#5f5040'
      g.fillRect(416 + x, 214 - y, 3, 2 * y)
    }
    for (const [i, t] of hot.entries()) {
      const raw = t.state === 0,
        plated = t.state === 3,
        burn = t.state === 4
      const x = raw || plated ? (i ? 747 : 93) : t.x
      if (raw || plated) {
        ellipse(x, 215, 86, 138, '#d8cab1')
        ellipse(x, 209, 81, 134, '#f4ecdc')
        ellipse(x, 209, 72, 113, '#e1d4bc')
      }
      const level = plated ? 1 : burn ? 2 : raw ? 0 : t.state === 1 ? t.h * 0.66 : 1
      for (let j = 0; j < 3; j++) {
        const y = 143 + j * 66
        g.save()
        g.translate(x, y)
        g.rotate((j % 2 ? 1 : -1) * 0.16)
        ellipse(0, 7, 68, 26, '#301f1680')
        g.beginPath()
        g.roundRect(-65, -24, 130, 49, i ? 23 : 11)
        const color = g.createLinearGradient(0, -26, 0, 24)
        color.addColorStop(
          0,
          level > 1.3 ? '#633620' : level > 0.64 ? '#c25720' : i ? '#b7331a' : '#a22020',
        )
        color.addColorStop(
          0.33,
          level > 1.3 ? '#361709' : level > 0.64 ? '#ffad43' : i ? '#eb7543' : '#e66455',
        )
        color.addColorStop(
          1,
          level > 1.3 ? '#45200e' : level > 0.64 ? '#913614' : i ? '#922d0a' : '#8f1915',
        )
        g.fillStyle = color
        g.fill()
        g.lineCap = 'round'
        for (let k = -2; k < 3; k++) {
          g.beginPath()
          g.moveTo(k * 21 - 7, 16)
          g.quadraticCurveTo(k * 21 + 2, 0, k * 21 + 6, -16)
          g.lineWidth = i ? 4 : 2 + r() * 2
          g.strokeStyle = level > 0.62 ? '#602818ba' : i ? '#ffbc8d' : '#f7b99b'
          g.stroke()
        }
        for (let k = 0; k < 44; k++)
          ellipse(-54 + r() * 107, -15 + r() * 29, 1.4, 1, r() > 0.64 ? '#2d1e17' : '#ecc59e')
        g.restore()
      }
      if (t.state === 1 || t.state === 2) {
        for (let n = 0; n < 9; n++) {
          const f = (time * 0.00053 + n * 0.116) % 1
          ellipse(
            x + 40 * Math.cos(n * 2.4 + f),
            214 - 142 * f,
            14 + 17 * f,
            14 + 25 * f,
            'rgba(239,221,196,' + 0.104 * (1 - f) + ')',
          )
        }
        g.fillStyle = '#512916'
        g.fillRect(x - 88, 331, 176, 17)
        g.fillStyle = '#e9ad44'
        g.fillRect(x, 332, 87, 15)
        g.fillStyle = '#cff0e2'
        g.fillRect(x - 87, 331, 87 * t.h, 17)
        g.fillStyle = '#261613'
        g.fillRect(x - 1, 327, 3, 25)
      }
      g.textAlign = 'center'
      g.font = 'bold 23px sans-serif'
      g.fillStyle = '#241710d6'
      g.fillRect(t.x - 88, 62, 176, 35)
      g.fillStyle = '#ffefce'
      g.fillText(t.text + ' · ' + ['待烤', '正面', '反面', '装盘', '烤焦了'][t.state], t.x, 88)
    }
  }
  let then = performance.now()
  function loop(now: number) {
    if (!canvas.isConnected) return
    const dt = document.hidden ? 0 : Math.min(0.15, (now - then) / 1000)
    then = now
    for (const [i, t] of hot.entries())
      if (t.state === 1 || t.state === 2) {
        const prev = t.h
        t.h += dt / (i ? 3.9 : 3.1)
        if (prev < 1 && t.h >= 1) refresh()
        if (t.h >= 2) {
          t.h = 0
          t.state = 4
          msg.innerText = t.text + '烤焦了，点重烤。完成后才会扣款。'
          refresh()
        }
      }
    paint(now)
    if (!done()) requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
}
