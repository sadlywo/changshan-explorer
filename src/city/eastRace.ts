import './eastRace.css'

// A short time trial on the room PC. World simulation stays paused until exit.
export function playPass(panel: (key: string, body: string) => void, close: () => void) {
  panel(
    'arcade',
    `<header>栖光机房　·　山路计时赛</header>
 <canvas id="trial" width="768" height="360" aria-label="三车道山路，左右移动避开红白锥桶"></canvas>
 <small>方向键或 A / D 换道，避开锥桶。碰撞加 2 秒。</small>
 <div><button id="trialLeft">向左</button><button class="primary" id="trialRun">发车</button><button id="trialRight">向右</button><button id="close">关机</button></div>`,
  )
  const canvas = document.getElementById('trial') as HTMLCanvasElement,
    g = canvas.getContext('2d')!,
    run = document.getElementById('trialRun') as HTMLButtonElement
  let x = 0,
    lane = 0,
    time = 0,
    penalty = 0,
    hit = -1,
    previous = 0,
    best = Infinity,
    active = false,
    index = 0
  const cones = [0, -1, 1, 0, 1, 0, -1, 1, 0, -1, 1, 0, -1],
    finish = 840
  function start() {
    if (active) return
    x = lane = time = penalty = index = 0
    hit = -1
    active = true
    run.disabled = true
    run.textContent = '计时中'
  }
  function shift(sign: number) {
    if (active) lane = Math.max(-1, Math.min(1, lane + sign))
  }
  document.getElementById('trialLeft')!.onclick = () => shift(-1)
  document.getElementById('trialRight')!.onclick = () => shift(1)
  run.onclick = start
  const cancel = new AbortController()
  function control(e: KeyboardEvent) {
    if (!canvas.isConnected) return
    if (e.code === 'Escape') {
      close()
      return
    }
    const sign = ['ArrowLeft', 'KeyA'].includes(e.code)
      ? -1
      : ['ArrowRight', 'KeyD'].includes(e.code)
        ? 1
        : 0
    if (!sign && e.code !== 'Space') return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (!e.repeat) {
      if (sign) shift(sign)
      else start()
    }
  }
  window.addEventListener('keydown', control, { capture: true, signal: cancel.signal })
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    g.fillStyle = color
    g.fillRect(x, y, w, h)
  }
  const label = (s: string, x: number, y: number, size = 19) => {
    g.fillStyle = '#fffbd9'
    g.font = 'bold ' + size + 'px sans-serif'
    g.fillText(s, x, y)
  }
  const sky = g.createLinearGradient(0, 0, 0, 143)
  sky.addColorStop(0, '#549ba7')
  sky.addColorStop(1, '#f9e4a7')
  function draw(t: number) {
    if (!canvas.isConnected) {
      cancel.abort()
      return
    }
    const dt = Math.min(0.12, (t - previous) / 1000)
    previous = t
    if (active) {
      time = Math.min(finish / 35, time + dt)
      x += (lane - x) * Math.min(1, dt * 14)
      if (index < cones.length && 35 * time >= 88 + index * 57) {
        if (Math.abs(x - cones[index]) < 0.53) {
          hit = time
          penalty += 2
        }
        index++
      }
      if (time >= finish / 35) {
        active = false
        best = Math.min(best, time + penalty)
        run.disabled = false
        run.textContent = '再跑一次'
      }
    }
    const dist = time * 35,
      bend = Math.sin(dist * 0.019) * 128
    g.fillStyle = sky
    g.fillRect(0, 0, 768, 144)
    g.beginPath()
    g.arc(584, 72, 27, 0, Math.PI * 2)
    g.fillStyle = '#fff0b3'
    g.fill()
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 768; i += 3) {
        const u = i + bend * 0.26 + j * 173,
          y = 82 + 24 * j + 19 * Math.sin(u * 0.016) + 7 * Math.cos(u * 0.057) + 2 * Math.sin(u * 0.135)
        rect(i, y, 3, 176 - y, ['#79938c', '#437269', '#2b514e'][j])
      }
    const mid = (p: number) => 384 + bend * (1 - p) ** 2
    for (let y = 0; y < 218; y++) {
      const p = (y + 1) / 173,
        w = 246 * p,
        c = mid(p),
        d = dist + 12 / p - 12,
        h = Math.floor(d / 6) % 2
      rect(0, y + 142, 768, 1, h ? '#749052' : '#829f60')
      rect(c - w * 1.07, y + 142, w * 2.14, 1, h ? '#c75d3c' : '#ffe9be')
      rect(c - w, y + 142, 2 * w, 1, h ? '#47515c' : '#46505a')
      if (!h) for (const k of [-1, 1]) rect(c + (k * w) / 3 - p * 2, y + 142, p * 4, 1, '#faf1cd')
      if (d >= finish && d < finish + 3)
        for (let i = 0; i < 20; i++)
          rect(c - w + (w * i) / 10, y + 142, w / 10, 1, (Math.floor(d) + i) % 2 ? '#242730' : 'white')
    }
    for (let i = cones.length - 1; i >= index; i--) {
      const p = 12 / (100 + 57 * i - dist),
        u = mid(p) + cones[i] * 164 * p,
        y = 142 + p * 173
      rect(u - 23 * p, y - 4 * p, 46 * p, p * 6, '#562d25')
      for (let j = 0; j < 10; j++)
        rect(
          u - p * (18 - j * 1.5),
          y - (j + 1) * 5 * p,
          2 * p * (18 - j * 1.5),
          5.2 * p,
          j === 4 || j === 5 ? '#fff6d4' : '#ff542a',
        )
    }
    const a = 384 + x * 164
    rect(a - 58, 304, 116, 14, '#202528')
    rect(a - 37, 262, 74, 37, '#ffd280')
    rect(a - 32, 266, 64, 18, '#273d4a')
    rect(a - 51, 283, 102, 26, hit > time - 0.4 ? '#fb4225' : '#e9953b')
    for (const k of [-1, 1]) {
      rect(a + k * 38 - 9, 291, 18, 8, '#bd2820')
      rect(a + k * 36 - 10, 305, 20, 15, '#161f23')
    }
    rect(a - 12, 296, 24, 8, '#fffbe6')
    rect(0, 0, 768, 38, '#102832cc')
    label(Math.floor(dist) + ' / ' + finish + ' 米', 16, 26)
    label('用时 ' + (time + penalty).toFixed(1) + ' 秒', 297, 26)
    label('罚时 +' + penalty + ' 秒', 625, 26)
    if (!active) {
      rect(167, 124, 434, 74, '#112732ed')
      g.textAlign = 'center'
      label(
        time ? '完赛 ' + (time + penalty) + ' 秒　最佳 ' + best + ' 秒' : '山路计时赛　·　空格发车',
        384,
        170,
        26,
      )
      g.textAlign = 'start'
    }
    requestAnimationFrame(draw)
  }
  draw(performance.now())
}
