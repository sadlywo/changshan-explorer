import type { State } from '../save/game'
import type { Route } from './busRoute'
import type { Coach } from './busService'
import { interchanges, notice, spokenRoute } from './busNotice'

// Speech is opt-in for this page only. Do not probe or start the platform
// synthesizer until the player has pressed the control.
export function busVoice(routes: Route[], settings: Pick<State, 'volume' | 'mute'>) {
  let synth: SpeechSynthesis | undefined
  let voice: SpeechSynthesisVoice | undefined
  let active: SpeechSynthesisUtterance | undefined
  let pending: { text: string; until: number } | undefined
  let playing = false
  let status: 'off' | 'loading' | 'ready' | 'missing' | 'unsupported' | 'failed' = 'off'
  let timer: number | undefined
  let last = ''
  const muted = () => settings.mute || settings.volume <= 0
  const allowed = () => !!voice && playing && !document.hidden && !muted()
  function label() {
    const button = document.querySelector<HTMLButtonElement>('#busVoice')
    if (!button) return
    const text = {
      off: '关',
      loading: '读取中',
      ready: muted() ? '已静音' : '开',
      missing: '无本机中文音色',
      unsupported: '不支持',
      failed: '播放失败',
    }[status]
    button.textContent = '语音报站 · ' + text
    button.setAttribute('aria-pressed', String(status === 'ready' || status === 'loading'))
  }
  function stop() {
    pending = undefined
    if (!active) return
    // Only cancel our own playback. A late error from the interrupted
    // utterance must not switch off a later journey or a different voice.
    active = undefined
    try {
      synth?.cancel()
    } catch {
      /* no usable synthesizer */
    }
  }
  function sync(inGame: boolean) {
    playing = inGame
    if (!allowed()) stop()
    label()
  }
  function detach() {
    window.clearTimeout(timer)
    synth?.removeEventListener?.('voiceschanged', load)
  }
  function disable(why: typeof status) {
    detach()
    stop()
    voice = undefined
    status = why
    label()
  }
  function load() {
    if (status !== 'loading' || !synth) return
    try {
      const local = synth.getVoices().filter((v) => v.localService && /^(zh|cmn)(-|_|$)/i.test(v.lang))
      voice = local.find((v) => /^(zh|cmn)[-_](cn|hans)([-_]|$)/i.test(v.lang)) ?? local[0]
      if (!voice) return
      detach()
      status = 'ready'
      label()
    } catch {
      disable('unsupported')
    }
  }
  function toggle() {
    if (status === 'ready' || status === 'loading') return disable('off')
    try {
      synth = window.speechSynthesis
      if (!synth || typeof window.SpeechSynthesisUtterance !== 'function') return disable('unsupported')
      status = 'loading'
      label()
      synth.addEventListener?.('voiceschanged', load)
      timer = window.setTimeout(() => {
        if (status === 'loading') disable('missing')
      }, 1800)
      load()
    } catch {
      disable('unsupported')
    }
  }
  function mount() {
    document.getElementById('busVoice')!.onclick = toggle
    label()
  }
  // Keep at most one current announcement outside the browser queue. If
  // acceleration skips an entire phase, discard its now obsolete prompt.
  function flush() {
    if (!pending || !allowed() || active || !synth || !voice) return
    if (pending.until < performance.now()) {
      pending = undefined
      return
    }
    try {
      if (synth.speaking || synth.pending || synth.paused) return
      const utterance = new SpeechSynthesisUtterance(pending.text)
      pending = undefined
      utterance.voice = voice
      utterance.lang = voice.lang
      utterance.volume = Math.min(1, settings.volume)
      utterance.rate = 1
      utterance.onend = () => {
        if (active === utterance) active = undefined
      }
      utterance.onerror = () => {
        if (active !== utterance) return
        active = undefined
        disable('failed')
      }
      active = utterance
      synth.speak(utterance)
    } catch {
      disable('failed')
    }
  }
  function queue(text: string) {
    pending = { text, until: performance.now() + 5000 }
    flush()
  }
  function board(bus: Coach) {
    last = ''
    if (!bus.stop) return
    last = bus.stop.id + '-arrived'
    if (allowed() && bus.remain >= 6)
      queue('欢迎乘坐' + spokenRoute(bus.route.no) + bus.route.name + '。')
  }
  function step(bus: Coach | undefined, rate: number, change?: string) {
    if (!allowed()) {
      if (active || pending) stop()
      return
    }
    if (bus) {
      const { stage, to, left } = notice(bus)
      const key = to.id + '-' + stage
      if (key !== last) {
        last = key
        pending = undefined
        if (stage === 'arrived') {
          const lines = interchanges(routes, bus.route, to)
          const transfer = change
            ? '请在本站换乘' + spokenRoute(change) + '。'
            : lines.length
              ? '可换乘' + lines.map(spokenRoute).join('、') + '。'
              : '请从后门下车。'
          queue(to.name + '，到了。' + transfer)
        } else if (stage === 'approach' && rate === 1) {
          queue('即将到达，' + to.name + '。请提前做好下车准备。')
        } else if (stage === 'next' && left > rate * 62) {
          queue('下一站，' + to.name + '。')
        }
      }
    }
    flush()
  }
  window.addEventListener('pagehide', stop)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop()
  })
  return {
    sync,
    mount,
    board,
    step,
    reset() {
      last = ''
      stop()
    },
  }
}
