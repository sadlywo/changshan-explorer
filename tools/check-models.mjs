import {chromium} from 'playwright'
import fs from 'node:fs'
import {createServer} from 'vite'
const server=await createServer({server:{port:5193,host:'127.0.0.1',strictPort:true,hmr:false}})
await server.listen()
const b=await chromium.launch({channel:process.env.PW_BROWSER||'msedge'})
try {
 const page=await b.newPage()
 await page.goto('http://127.0.0.1:5193/index.html')
 await page.waitForSelector('#start:enabled')
 const result=[]
 for(const name of ['bike','car','bun','pie','tower-preview','district']){
  const a=await page.evaluate(async name=>(await import('/tools/inspect-models.ts')).inspect(name),name)
  result.push(a)
  console.log(a)
 }
 fs.mkdirSync('docs/test',{recursive:true})
 fs.writeFileSync('docs/test/models.json',JSON.stringify(result,null,2))
}finally{await b.close();await server.close()}
