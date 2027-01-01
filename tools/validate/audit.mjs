import { illustration } from './illustration.mjs'
import { createHash } from 'node:crypto'
import { lstat, readdir, readFile, mkdir, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Add an exact reviewed path and its SHA-256 only after checking the source and rights.
// New exports are private by default, even when they happen to be valid JSON.
const world = new Map()
const hashedAsset = /^assets\/[a-zA-Z0-9_.-]+-[a-zA-Z0-9_-]{8,}\.(?:js|css|wasm)$/
const sha256 = data => createHash('sha256').update(data).digest('hex')
const utf8 = path => readFile(path,'utf8')
const file = (base,path) => resolve(base,'dist',path)
const privateData = /references-private|\.osm\.pbf\b|(?:\/|\\)Users(?:\/|\\)|-----BEGIN [A-Z ]*PRIVATE KEY-----|github_pat_[\w]{20,}|gh[pousr]_[a-zA-Z0-9]{36,}|sourceMappingURL\s*=/i

async function list(root,path='') {
  const entry = file(root,path)
  const info = await lstat(entry)
  if(info.isSymbolicLink()) throw new Error('不允许符号链接')
  if(info.isDirectory()) {
    if(!['','assets','world'].includes(path))throw new Error('发现不在白名单的目录')
    const result=[]
    for(const name of (await readdir(entry)).sort()) {
      const child=path ? path+'/'+name : name
      result.push(...await list(root,child))
    }
    return result
  }
  if(!info.isFile() || info.nlink!==1)throw new Error('发现特殊文件或硬链接')
  if(path!=='index.html' && !hashedAsset.test(path) && !world.has(path))throw new Error('发现未经审查的文件')
  if(!info.size || info.size>1_000_000_000)throw new Error('文件为空或超过站点上限')
  return [path]
}

async function withNotices(root,html) {
  const notices = await utf8(resolve(root,'THIRD_PARTY_NOTICES.md'))
  const escaped = notices.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  const marker = '<template id="third-party-notices"><pre>'+escaped+'</pre></template>'
  html=html.replace(/<template id="third-party-notices">[\s\S]*?<\/template>/g,'')
  if(!html.includes('</body>'))throw new Error('缺少 HTML 正文')
  return html.replace('</body>',()=>marker+'</body>')
}

export async function audit(root) {
  const names=await list(root)
  if(!names.includes('index.html')||!names.some(x=>x.endsWith('.js')))throw new Error('缺少 HTML 或 JS 入口')
  const html=await withNotices(root,await utf8(file(root,'index.html')))
  const city = [...html.matchAll(/<script type="application\/json" id="urban-data">([\s\S]*?)<\/script>/g)]
  if(city.length!==1 || city[0][1]!==illustration(root)) throw new Error('仅允许经复核的原创城区布局')
  let scripts=0
  const base=process.env.SITE_BASE || './'
  for(const [,url] of html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)=["']([^"']+)["']/gi)) {
    if(url.startsWith('data:')) continue
    if(!url.startsWith(base)||!names.includes(url.slice(base.length)))throw new Error('入口指向站点以外或资源路径不符，请检查 SITE_BASE')
    if(url.endsWith('.js'))scripts++
  }
  if(!scripts)throw new Error('缺少脚本引用')
  const files=[]
  for(const path of names){
    const data=path==='index.html'?Buffer.from(html):await readFile(file(root,path))
    const digest=sha256(data)
    if(privateData.test(data.toString('utf8')))throw new Error('发现私有路径、敏感内容或源码映射标记')
    if(path.startsWith('world/')) {
      if(!/^world\/[a-z0-9_-]+\.json$/.test(path)||world.get(path)!==digest)throw new Error('街区数据与复核版本不同')
      JSON.parse(data.toString('utf8'))
    }
    files.push({path,bytes:data.length,gzip:gzipSync(data).length,sha256:digest})
  }
  const totalBytes=files.reduce((n,f)=>n+f.bytes,0)
  if(totalBytes>1_000_000_000)throw new Error('超过 GitHub Pages 站点上限')
  const gzipBytes=files.reduce((n,f)=>n+f.gzip,0)
  const report={base,files,totalBytes,gzipBytes,estimatedColdVisitsAt100GB:Math.floor(100_000_000_000/totalBytes)}
  await mkdir(resolve(root,'output'),{recursive:true})
  await writeFile(file(root,'index.html'),html)
  await writeFile(resolve(root,'output/public-audit.json'),JSON.stringify(report,null,2)+'\n')
  return report
}

if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const result=await audit(process.cwd())
  console.log('静态制品已核验',result.files.length,'个文件，共',result.totalBytes,'字节。清单见 output/public-audit.json')
}
