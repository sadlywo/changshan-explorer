import { models } from './model-list.mjs'
import { chromium } from 'playwright'
import fs from 'node:fs'
import { createServer } from 'vite'
const server = await createServer({
  server: { port: 5193, host: '127.0.0.1', strictPort: true, hmr: false },
})
await server.listen()
const b = await chromium.launch({ channel: process.env.PW_BROWSER || 'msedge' })
try {
  const page = await b.newPage()
  // The dev server deliberately does not serve output/. Supply only the files
  // being tested, within this temporary Playwright page.
  for (const name of models) {
    await page.route('http://127.0.0.1:5193/output/models/' + name + '.glb', (route) =>
      route.fulfill({ path: 'output/models/' + name + '.glb', contentType: 'model/gltf-binary' }),
    )
  }
  await page.goto('http://127.0.0.1:5193/index.html')
  await page.waitForSelector('#start:enabled')
  const result = []
  for (const name of models) {
    const a = await page.evaluate(
      async (name) => (await import('/tools/inspect-models.ts')).inspect(name),
      name,
    )
    if (a.preview) {
      fs.mkdirSync('output/playwright/model-check', { recursive: true })
      fs.writeFileSync(
        'output/playwright/model-check/' + name + '.jpg',
        Buffer.from(a.preview.split(',')[1], 'base64'),
      )
      delete a.preview
    }
    result.push(a)
    console.log(a)
  }
  fs.mkdirSync('docs/test', { recursive: true })
  fs.writeFileSync(
    process.argv.includes('--landmarks') ? 'docs/test/landmarks.json' : 'docs/test/models.json',
    JSON.stringify(result, null, 2),
  )
} finally {
  await b.close()
  await server.close()
}
