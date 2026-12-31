import type { State } from '../save/game'
export function sound(s: State) {
  let ctx: AudioContext | undefined, master: GainNode, engine: OscillatorNode, motor: GainNode
  function arm() {
    if (!window.AudioContext) return
    if (!ctx) {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.connect(ctx.destination)
      engine = ctx.createOscillator()
      motor = ctx.createGain()
      engine.type = 'triangle'
      motor.gain.value = 0
      engine.connect(motor).connect(master)
      engine.start()
    }
    void ctx.resume().catch(() => {})
    master.gain.value = s.mute ? 0 : s.volume
  }
  function note(freq: number, seconds: number, vol: number, delay = 0, end = freq) {
    if (!ctx) return
    const t = ctx.currentTime + delay,
      g = ctx.createGain(),
      o = ctx.createOscillator()
    o.frequency.setValueAtTime(freq, t)
    o.frequency.exponentialRampToValueAtTime(end, t + seconds)
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds)
    o.connect(g).connect(master)
    o.start(t)
    o.stop(t + seconds)
  }
  function hiss(seconds: number, vol: number) {
    if (!ctx) return
    const n = Math.floor(ctx.sampleRate * seconds),
      b = ctx.createBuffer(1, n, ctx.sampleRate),
      data = b.getChannelData(0)
    for (let i = 0; i < n; i++) data[i] = (Math.random() - 0.5) * vol * (1 - i / n)
    let a = ctx.createBufferSource()
    a.buffer = b
    a.connect(master)
    a.start()
  }
  let step = 0,
    bird = 3
  function update(t: number, meters: number, speed: number) {
    if (!ctx) return
    motor.gain.setTargetAtTime(s.mode === 'car' ? 0.062 : 0, ctx.currentTime, 0.08)
    engine.frequency.value = 44 + Math.abs(speed) * 5
    if (Math.abs(meters - step) > 0.72) {
      step = meters
      if (s.mode === 'walk') hiss(0.15, 0.085)
    }
    if (t > bird) {
      bird = t + 6 + Math.random() * 10
      note(2350, 0.21, 0.033, 0, 4180)
      note(3130, 0.17, 0.016, 0.26, 2080)
    }
  }
  return {
    arm,
    update,
    note,
    hiss,
    bell() {
      note(1420, 0.88, 0.12)
      note(2843, 0.49, 0.05)
      note(1420, 0.82, 0.06, 0.16)
    },
    quiet() {
      void ctx?.suspend()
    },
  }
}
