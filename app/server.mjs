import http from 'node:http'
import {OAuth2Client} from 'google-auth-library'
const client=new OAuth2Client()
let keys,validUntil=0
async function authorised(req){
const token=req.headers['x-goog-iap-jwt-assertion']
if(!token||!process.env.AUDIENCE)return false
if(!keys||validUntil<Date.now()){
 keys=(await client.getIapPublicKeys()).pubkeys
 validUntil=Date.now()+1800000
}
try{
 const ticket=await client.verifySignedJwtWithCertsAsync(token,keys,process.env.AUDIENCE,['https://cloud.google.com/iap'])
 return ticket.getPayload()?.email===OWNER
}catch{return false}
}
import {readFileSync} from 'node:fs'
import {columns,decode,changes,YEAR} from './model.mjs'
const {BOOK,WRITER,OWNER,PORT=8080}=process.env
if(!BOOK||!WRITER||!OWNER)throw Error('Missing configuration')
if(!/^[\w-]+$/.test(BOOK))throw Error('BOOK must be the spreadsheet ID')
const html=readFileSync('index.html','utf8').replaceAll('__YEAR__',YEAR).replaceAll('__BOOK__',BOOK)
let auth,expires=0
async function json(url,options){
const r=await fetch(url,{...options,signal:AbortSignal.timeout(9000)})
if(!r.ok)throw Error('Upstream '+r.status)
return r.json()
}
async function token(){
if(Date.now()<expires)return auth
let md=await json('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',{headers:{'Metadata-Flavor':'Google'}})
let t=await json('https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/'+WRITER+':generateAccessToken',{method:'POST',headers:{Authorization:'Bearer '+md.access_token,'Content-Type':'application/json'},body:JSON.stringify({scope:['https://www.googleapis.com/auth/spreadsheets'],lifetime:'1800s'})})
auth=t.accessToken;expires=Date.now()+1500000;return auth
}
async function api(path,body){
return json('https://sheets.googleapis.com/v4/spreadsheets/'+BOOK+'/values:'+path,{headers:{Authorization:'Bearer '+await token(),'Content-Type':'application/json'},...(body?{method:'POST',body:JSON.stringify(body)}:{})})
}
async function read(){
const params=new URLSearchParams({valueRenderOption:'UNFORMATTED_VALUE'})
for(let [n,c] of Object.entries(columns))params.append('ranges',"'"+n+"'!A1:"+c+(n==='Entries'?5000:501))
let r=await api('batchGet?'+params)
return Object.fromEntries(Object.keys(columns).map((n,i)=>[n,r.valueRanges[i].values]))
}
let tail=Promise.resolve()
http.createServer(async(req,res)=>{
res.setHeader('Cache-Control','private, no-store')
res.setHeader('X-Frame-Options','DENY')
res.setHeader('Referrer-Policy','no-referrer')
function send(n,x){res.writeHead(n,{'Content-Type':'application/json'});res.end(JSON.stringify(x))}
try{
// Cloud Run must require IAP and IAM, granting invocation only to the IAP service agent.
if(!await authorised(req))return send(403,{})
if(req.method==='GET'&&req.url==='/'){res.writeHead(200,{'Content-Type':'text/html;charset=UTF-8'});return res.end(html)}
if(req.url!=='/api/folio')return send(404,{})
if(req.method==='GET')return send(200,decode(await read()).state)
if(req.method!=='POST'||req.headers.origin!=='https://'+req.headers.host||!req.headers['content-type']?.startsWith('application/json'))return send(403,{})
let chunks=[],size=0
for await(let chunk of req){size+=chunk.length;if(size>900000)return send(413,{});chunks.push(chunk)}
let b=JSON.parse(Buffer.concat(chunks))
const op=tail.then(async()=>{
let db=await read(),{state}=decode(db)
if(state.rev!==b.rev)return send(409,state)
let data=changes(db,b)
if(data.length)await api('batchUpdate',{valueInputOption:'RAW',data})
send(200,decode(await read()).state)
})
tail=op.catch(()=>{});await op
}catch{send(503,{error:'Check access and sheet format'})}
}).listen(PORT)
