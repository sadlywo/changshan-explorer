import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {audit} from './validate/audit.mjs'
const report=await audit(process.cwd())
const read=name=>fs.readFileSync('dist/'+name,'utf8')
const extract=ext=>{
 const matches=report.files.filter(f=>f.path.endsWith(ext))
 assert.equal(matches.length,1)
 return read(matches[0].path)
}
const html=read('index.html')
 .replace(/<script type="module"[^>]+src="[^"]+"[^>]*><\/script>/,()=>'<script type="module">'+extract('.js').replaceAll('</script','<\\/script')+'</script>')
 .replace(/<link rel="stylesheet"[^>]+>/,()=>'<style>'+extract('.css')+'</style>')
assert.ok(html.includes('<style>')&&html.includes('<script type="module">'))
const file='output/常山漫游_离线试玩.html'
fs.writeFileSync(file,html)
const b=await chromium.launch({channel:process.env.PW_BROWSER||'msedge'})
try{
 const page=await b.newPage({offline:true,viewport:{width:1366,height:768}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
 await page.goto(pathToFileURL(file).href)
 await page.click('#start:enabled',{timeout:20000})
 await page.keyboard.down('w')
 await page.waitForSelector('#prompt:not([hidden])',{timeout:6500})
 await page.keyboard.up('w')
 await page.keyboard.press('e')
 await page.click('#buy')
 await page.waitForFunction(()=>document.querySelector('#bag').innerText.includes('34'),null,{timeout:9000})
 await page.reload()
 await page.click('#start:enabled')
 await page.waitForFunction(()=>document.querySelector('#bag').innerText.includes('34'))
 assert.deepEqual(errors,[])
 console.log('本机离线启动、移动、购买和刷新通过',file,fs.statSync(file).size)
}finally{await b.close()}
