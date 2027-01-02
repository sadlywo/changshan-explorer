import type { Traveller } from './busTraveller'
import { cabinSeats } from './busSeats'

type CabinUi = {
  panel: (id: string, body: string) => void
  close: () => void
  toast: (message: string) => void
}

export function cabinControls(
  traveller: Traveller,
  ui: CabinUi,
  select: (id: number) => void,
  touch: boolean,
) {
  const cabin = traveller.cabin
  const dock = document.createElement('aside')
  dock.id = 'cabinTools'
  dock.hidden = true
  dock.innerHTML = '<button id="cabinPlan"></button><button id="cabinStand"></button>'
  const [plan, stand] = dock.querySelectorAll('button')
  document.getElementById('hud')!.append(dock)
  function open() {
    if (!traveller.ready()) return ui.toast('上车后可选座或起身')
    if (cabin.moving) return ui.toast('请先走到位')
    const row = (side: number) =>
      cabinSeats
        .filter((seat) => seat.z * side > 0)
        .map((seat) => {
          const current = cabin.seat === seat
          return (
            '<button data-seat="' +
            seat.id +
            '" aria-label="' +
            seat.label +
            (current ? ' 当前座位' : seat.free ? ' 空座' : ' 乘客座位') +
            '" aria-pressed="' +
            current +
            '" style="grid-column:' +
            Math.ceil(seat.id / 2) +
            '"' +
            (!seat.free || current || cabin.yielding ? ' disabled' : '') +
            '>' +
            seat.label +
            '</button>'
          )
        })
        .join('')
    const message = cabin.yielding
      ? '到站先让乘客通过，稍后可换座。'
      : touch
        ? '点空座换座，起身后用摇杆沿过道移动。'
        : '点空座换座。起身后 W / S 移动，A / D 选侧，空格就坐。'
    ui.panel(
      'cabin',
      '<header><h2>车厢选座</h2><button id="close">关闭</button></header>' +
        '<p>' +
        message +
        '</p>' +
        '<section class="cabinMap"><div>' +
        row(-1) +
        '</div>' +
        '<div class="cabinAisle"><span>车尾</span><b>过　道</b><span>车头 →</span></div>' +
        '<div>' +
        row(1) +
        '<small>后门</small></div></section>' +
        '<section class="cabinKey"><span>空座</span><span>乘客</span><span>我的座位</span></section>' +
        '<button class="primary" id="aisleStand" ' +
        (cabin.yielding || !cabin.seat ? 'disabled' : '') +
        '>' +
        (cabin.seat ? '起身站立' : '正在站立') +
        '</button>',
    )
    const choose = (id: number) => {
      ui.close()
      select(id)
    }
    document.querySelectorAll<HTMLButtonElement>('[data-seat]').forEach((button) => {
      button.onclick = () => choose(Number(button.dataset.seat))
    })
    document.getElementById('aisleStand')!.onclick = () => choose(0)
  }
  function action(key: 'KeyX' | 'Space') {
    if (key === 'KeyX') return open()
    if (!traveller.ready()) return ui.toast('上车后可起身')
    if (cabin.moving) return
    select(cabin.seat ? 0 : cabin.nearest().id)
  }
  plan.onclick = open
  stand.onclick = () => action('Space')
  function show() {
    const active = traveller.ready()
    document.body.classList.toggle('cabin-ready', active)
    dock.hidden = !active
    if (!active) return
    plan.textContent =
      (touch ? '' : 'X　') + (cabin.seat && !cabin.moving ? cabin.seat.label + ' · ' : '') + '选座'
    stand.disabled = cabin.moving || cabin.yielding
    stand.textContent = cabin.moving
      ? cabin.target
        ? '前往 ' + cabin.target.label
        : '起身中'
      : cabin.yielding
        ? cabin.seat
          ? '上下客中'
          : '让出过道'
        : (touch ? '' : '空格　') + (cabin.seat ? '起身' : '坐 ' + cabin.nearest().label)
  }
  return { show, action }
}
