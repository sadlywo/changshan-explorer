import { chromium } from 'playwright'
import fs from 'node:fs'
import { createServer } from 'vite'
const server = await createServer({
  server: { port: 5191, host: '127.0.0.1', strictPort: true, hmr: false },
})
await server.listen()
const b = await chromium.launch({ channel: process.env.PW_BROWSER || 'msedge' })
try {
  const page = await b.newPage()
  page.on('pageerror', console.error)
  await page.goto('http://127.0.0.1:5191/index.html')
  await page.waitForSelector('#start:enabled')
  fs.mkdirSync('output/models', { recursive: true })
  for (const name of ['bike', 'car', 'bun', 'pie', 'tower-preview', 'district']) {
    const [file] = await Promise.all([
      page.waitForEvent('download', { timeout: 75000 }),
      page.evaluate(async (name) => (await import('/tools/export.ts')).exportModel(name), name),
    ])
    const path = 'output/models/' + name + '.glb'
    await file.saveAs(path)
    const data = fs.readFileSync(path)
    if (data.toString('ascii', 0, 4) !== 'glTF' || data.readUInt32LE(8) !== data.length)
      throw Error('Invalid GLB ' + name)
    const obj = JSON.parse(data.toString('utf8', 20, 20 + data.readUInt32LE(12)))
    if (!obj.meshes?.length) throw Error('No mesh ' + name)
    console.log(name, data.length, obj.meshes.length + ' meshes', obj.extensionsUsed)
  }
} finally {
  await b.close()
  await server.close()
}
