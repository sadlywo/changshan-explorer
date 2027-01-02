import { build } from 'vite'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

export async function checkPortraits(run) {
  // Bundle the actual game and exporter imports in memory. No dependencies on
  // a running city instance, previously exported models or its Vite cache.
  const result = await build({
    configFile: false,
    logLevel: 'error',
    plugins: [
      {
        name: 'portrait-test',
        resolveId(id) {
          if (id.endsWith('portrait-test')) return '\0portrait-test'
        },
        load(id) {
          if (id === '\0portrait-test')
            return `
        export * as T from 'three'
        export { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
        export { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
        export {makeBike} from '/src/vehicles/bike.ts'
        export { rig, makePerson } from '/src/vehicles/person.ts'
        export { standingPerson } from '/tools/person-export.ts'
      `
        },
      },
    ],
    build: { write: false, lib: { entry: 'portrait-test', name: 'cast', formats: ['iife'] } },
  })
  const code = [result].flat()[0].output.find((o) => o.type === 'chunk').code
  const browser = await chromium.launch({ channel: process.env.PW_BROWSER || 'msedge' })
  try {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setContent('<body></body>')
    await page.addScriptTag({ content: code })
    await run(page)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
