import assert from 'node:assert/strict'
import fs from 'node:fs'
import { boot, dir, issues } from './edge.mjs'

const mobile = process.env.MOBILE === '1'
const { browser, page, snap } = await boot(mobile)
const click = (s) => (mobile ? page.tap(s) : page.click(s))
const shot = async (name) => {
  if (!process.env.NO_SCREENSHOTS) await snap(name)
  else
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
}
const trace = []
async function checkpoint(name) {
  const result = await page.evaluate(() => {
    const screens = []
    qa.city.town.traverseVisible((o) => {
      if (o.material?.name?.includes('车内') && o.material?.userData?.message)
        screens.push([o.material.name, o.material.userData.message])
    })
    const { s, bus } = qa
    return {
      station: bus.sim.platform(s.person)?.stop.id,
      ride: bus.ride?.route.no,
      docked: bus.ride?.stop?.name,
      screens,
      playing: probe.current?.text,
      events: probe.events.slice(),
      muted: s.mute,
      enabled: document.getElementById('busVoice')?.getAttribute('aria-pressed'),
    }
  })
  trace.push({ name, ...result })
  console.log(name, result.ride, result.station, result.playing)
  return result
}
const advance = async (goal) => {
  const reached = await page.evaluate((goal) => {
    let elapsed = 0
    while (elapsed < 1800) {
      const { bus, s } = qa,
        b = bus.ride
      if (goal === 'wait') {
        const st = bus.sim.platform(s.person)
        const approaching = bus.sim.approaching(st.route, st.stop)
        if (approaching.stop === st.stop && approaching.remain > 1 && bus.rate === 1) return true
      } else if (goal === 'exit' && !b) return true
      else if (goal === 'moving' && b && !b.stop && b.speed > 1) return true
      else if (goal === 'approach' && b && !b.stop) {
        const gap = Math.min(...b.route.stops.map((s) => b.route.wrap(s.at - b.m)))
        if (gap <= 40) return true
      }
      const dt = qa.step()
      if (!dt) throw Error('clock not advancing')
      elapsed += dt
    }
    return false
  }, goal)
  assert.ok(reached, goal)
}
const board = async () => {
  await click('#prompt')
  if (!(await page.evaluate(() => !!qa.bus.ride))) {
    await advance('wait')
    await click('#prompt')
  }
  assert.ok(await page.evaluate(() => !!qa.bus.ride))
}
const end = () =>
  page.evaluate(() => {
    probe.finish()
    qa.step()
  })
const menu = () => click('#busCity')
const voice = () => click('#busVoice')
const voiceText = () => page.locator('#busVoice').textContent()
try {
  // Install only a double for the platform speech API. No voice or sound
  // file is required, and no real speech is produced by this test.
  await page.evaluate(() => {
    const synth = new EventTarget()
    const local = { lang: 'zh-CN', name: '本机中文', localService: true }
    const tracker = (window.probe = {
      reads: 0,
      events: [],
      synth,
      voices: [
        { lang: 'zh-CN', name: '云端中文', localService: false },
        { lang: 'en-US', name: '本机英文', localService: true },
      ],
      load() {
        this.voices.push(local)
        synth.dispatchEvent(new Event('voiceschanged'))
      },
      finish(error = false) {
        const current = this.current
        this.current = undefined
        if (error) current?.onerror?.({ error: 'voice-unavailable' })
        else current?.onend?.()
      },
    })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      value: class {
        constructor(text) {
          this.text = text
        }
      },
    })
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      get() {
        tracker.reads++
        return tracker.unsupported ? undefined : synth
      },
    })
    Object.defineProperty(synth, 'speaking', {
      get() {
        return !!tracker.current
      },
    })
    synth.getVoices = () => tracker.voices
    synth.speak = (u) => {
      tracker.events.push({
        type: 'speak',
        text: u.text,
        voice: u.voice?.name,
        lang: u.lang,
        volume: u.volume,
        overlap: !!tracker.current,
        muted: qa.s.mute,
      })
      tracker.current = u
    }
    synth.cancel = () => {
      tracker.events.push({ type: 'cancel', text: tracker.current?.text })
      tracker.cancelled = tracker.current
      tracker.current = undefined
    }
  })
  await click('#start')
  await menu()
  await click('[data-line="0"]')
  assert.equal((await checkpoint('default')).enabled, 'false')
  assert.equal(await page.evaluate(() => probe.reads), 0)
  await page.evaluate(() => (probe.unsupported = true))
  await voice()
  assert.match(await voiceText(), /不支持/)
  await page.evaluate(() => (probe.unsupported = false))
  await voice()
  await page.waitForFunction(() =>
    document.getElementById('busVoice').innerText.includes('无本机中文音色'),
  )
  assert.equal((await checkpoint('fallback')).events.length, 0)
  await shot('01-fallback')
  await voice()
  await page.evaluate(() => probe.load())
  assert.match(await voiceText(), /开$/)
  if (mobile) await page.setViewportSize({ width: 375, height: 812 })
  await shot('02-enabled')
  const fits = await page.locator('.transit header').evaluate((h) => h.scrollWidth <= h.clientWidth + 1)
  assert.ok(fits)
  if (mobile) await page.setViewportSize({ width: 844, height: 390 })
  await click('[data-stop="1"]')
  await board()
  assert.match((await checkpoint('board')).playing, /欢迎乘坐B一路/)
  await click('#audio')
  const muted = await checkpoint('mute')
  assert.equal(muted.playing, undefined)
  assert.equal(muted.events.at(-1).type, 'cancel')
  await click('#audio')
  await advance('moving')
  await shot('03-next')
  const next = await checkpoint('depart')
  assert.equal(next.playing, '下一站，北门老街。')
  assert.ok(
    next.screens.some(
      ([n, v]) => n.includes('B1') && v.includes('下一站 北门老街') && v.includes('可换乘 B3'),
    ),
  )
  assert.ok(next.screens.some(([n, v]) => n.includes('线路图') && v.includes('红旗街 → 北门老街')))
  await page.evaluate(() => probe.cancelled?.onerror?.({ error: 'interrupted' }))
  await menu()
  assert.equal((await checkpoint('pause')).playing, undefined)
  assert.match(await voiceText(), /开$/)
  await click('#planChange')
  await click('[data-to="B3"][data-via="beimen"]')
  await page.evaluate(() => (probe.synth.pending = true))
  await page.locator('[data-connect]').filter({ hasText: '西门大街' }).click()
  await advance('approach')
  assert.equal(await page.evaluate(() => probe.current?.text), undefined)
  await page.evaluate(() => {
    probe.synth.pending = false
    qa.step()
  })
  await shot('04-approach')
  const approach = await checkpoint('approach')
  assert.match(approach.playing, /即将到达，北门老街/)
  assert.ok(
    approach.screens.some(
      ([n, v]) => n.includes('B1') && v.includes('即将到站 北门老街') && v.includes('B3'),
    ),
  )
  await advance('exit')
  await end()
  const landed = await checkpoint('arrival')
  assert.match(landed.playing, /北门老街，到了。请在本站换乘B三路/)
  await end()
  await page.waitForFunction(() => document.body.classList.contains('bus-change'))
  await click('#rideGuide [data-plan]')
  await board()
  assert.match((await checkpoint('transfer')).playing, /欢迎乘坐B三路/)
  await end()
  const camera = async (side) => {
    await page.evaluate((side) => {
      const { x, z, a } = qa.bus.ride
      const at = (u, y, v) => [
        x + u * Math.cos(a) + v * Math.sin(a),
        y,
        z - u * Math.sin(a) + v * Math.cos(a),
      ]
      qa.cam(
        ...(side
          ? [at(-0.28, 2.58, 0.887), at(-0.28, 2.736, -1.11), 52]
          : [at(0.74, 2.62, 0), at(2.46, 2.722, 0), 45]),
      )
    }, side)
  }
  await camera(false)
  await shot('05-door-led')
  const docked = await checkpoint('doors')
  assert.ok(
    docked.screens.some(
      ([n, v]) =>
        n.includes('B3') &&
        v.includes('到站 北门老街') &&
        v.includes('可换乘 B1') &&
        v.includes('下一站  西门大街'),
    ),
  )
  await camera(true)
  await shot('06-map')
  assert.ok(
    docked.screens.some(
      ([n, v]) => n === 'B3 · 车内线路图' && v.includes('到站 北门老街') && v.endsWith('换 B1'),
    ),
  )
  await page.evaluate(() => qa.cam(null))
  await click('#nav')
  await click('#nav')
  await advance('exit')
  const exit = await checkpoint('fast')
  assert.equal(exit.station, 'ximen')
  assert.match(exit.playing, /西门大街，到了/)
  await page.evaluate(() => probe.finish(true))
  await menu()
  assert.match(await voiceText(), /播放失败/)
  await voice()
  await voice()
  const off = await checkpoint('off')
  assert.equal(off.enabled, 'false')
  const spoken = off.events.filter((e) => e.type === 'speak')
  assert.ok(
    spoken.every(
      (e) => e.voice === '本机中文' && e.lang === 'zh-CN' && !e.muted && !e.overlap && e.volume === 0.6,
    ),
  )
  assert.equal(spoken.length, 6)
  assert.deepEqual(issues, [])
} catch (error) {
  await checkpoint('failure').catch(() => {})
  await shot('failure').catch(() => {})
  throw error
} finally {
  fs.writeFileSync(dir + 'voice.json', JSON.stringify({ trace, issues }, null, 2))
  await browser.close()
}
