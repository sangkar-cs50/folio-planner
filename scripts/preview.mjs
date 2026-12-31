// Runs Folio on your own computer with made-up data. No Google account needed.
// Usage: node scripts/preview.mjs   then open http://localhost:8123
import http from 'node:http'
import {readFileSync} from 'node:fs'
import {decode,changes,YEAR} from '../app/model.mjs'
const db=JSON.parse(readFileSync(new URL('../template/sample-data.json',import.meta.url)))
const html=readFileSync(new URL('../app/index.html',import.meta.url),'utf8').replaceAll('__YEAR__',YEAR).replaceAll('__BOOK__','preview')
const apply=({range,values})=>{
const [,tab,col,row]=/^'(.+)'!([A-Z])(\d+)/.exec(range)
while(db[tab].length<+row)db[tab].push([])
values[0].forEach((v,i)=>db[tab][row-1][col.charCodeAt(0)-65+i]=v)
}
const server=http.createServer(async(req,res)=>{
const send=(n,x)=>{res.writeHead(n,{'Content-Type':'application/json'});res.end(JSON.stringify(x))}
if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html;charset=UTF-8'});return res.end(html)}
if(req.url!=='/api/folio')return send(404,{})
if(req.method==='GET')return send(200,decode(db).state)
let body='';for await(const c of req)body+=c
const b=JSON.parse(body)
if(b.rev!==decode(db).state.rev)return send(409,decode(db).state)
changes(db,b).forEach(apply);send(200,decode(db).state)
})
server.listen(process.env.PORT||8123,'127.0.0.1',()=>console.log('Open http://localhost:'+server.address().port))
