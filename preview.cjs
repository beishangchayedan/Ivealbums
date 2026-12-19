// 本机预览。只提供 docs 目录里已知类型的静态资源，不读取账号或接收听歌记录。
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const http = require('node:http')
const zlib = require('node:zlib')
const root = path.join(__dirname,'docs')
const port = Number(process.argv[2] || 43281)
const types = {html:'text/html; charset=utf-8', js:'text/javascript; charset=utf-8', css:'text/css; charset=utf-8',
 jpg:'image/jpeg',webp:'image/webp',png:'image/png',woff2:'font/woff2',svg:'image/svg+xml',txt:'text/plain; charset=utf-8'}
const files = new Map()
function collect(dir) {
 for(const item of fs.readdirSync(dir,{withFileTypes:true})) {
  const file = path.join(dir,item.name)
  if (item.isSymbolicLink() || item.name.startsWith('.')) continue
  if (item.isDirectory()) {collect(file); continue}
  const ext=path.extname(file).slice(1).toLowerCase()
  if (!item.isFile() || !Object.hasOwn(types,ext)) continue
  const uri='/'+path.relative(root,file).split(path.sep).join('/')
  files.set(uri,{file,ext})
 }
}
collect(root)
const server=http.createServer((req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return}
 const requested=req.url.split('?')[0]
 const entry=files.get(requested==='/'?'/index.html':requested)
 if(!entry){res.writeHead(404);res.end();return}
 const {file,ext}=entry
 const compress=['html','js','css','svg','txt'].includes(ext)
 const acceptsGzip=compress && /\bgzip\b/i.test(req.headers['accept-encoding']||'')
 const deliver=(err,raw)=>{
  if(err){res.writeHead(404);res.end();return}
  let data=raw
  if(compress){
   res.setHeader('Vary','Accept-Encoding')
   if(acceptsGzip){
    res.setHeader('Content-Encoding','gzip')
    if(!entry.gz)entry.gz=zlib.gzipSync(raw,{level:6})
    data=entry.gz
   }
  }
  res.writeHead(200,{'Content-Type':types[ext],'Content-Length':data.length,
   'X-Content-Type-Options':'nosniff','Cache-Control':compress?'no-cache':'private, max-age=3600'})
  res.end(req.method==='HEAD'?undefined:data)
 }
 if(!compress){fs.readFile(file,deliver);return}
 fs.stat(file,(err,stat)=>{
  if(err){deliver(err);return}
  const stamp=stat.mtimeMs+'-'+stat.size
  const etag='W/"'+stamp+'"'
  res.setHeader('ETag',etag)
  res.setHeader('Cache-Control','no-cache')
  res.setHeader('Vary','Accept-Encoding')
  if(req.headers['if-none-match']===etag){res.writeHead(304);res.end();return}
  if(entry.raw && entry.stamp===stamp){deliver(null,entry.raw);return}
  fs.readFile(file,(fault,data)=>{
   if(!fault){entry.stamp=stamp;entry.raw=data;entry.gz=null}
   deliver(fault,data)
  })
 })
})
server.on('error',err=>{console.error(err.code==='EADDRINUSE'?'端口已使用，请指定其他端口。':err.code);process.exitCode=1})
server.listen(port,'127.0.0.1',511,()=>console.log('Ivealbums  http://127.0.0.1:'+server.address().port+'/'))

