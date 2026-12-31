import {createHash} from 'node:crypto'
export const columns={Quarter:'E',Entries:'G',Calendar:'F','Day modes':'C',Routines:'C',Schedule:'B',Proposals:'I','Change log':'D'}
export const YEAR=+(process.env.YEAR||2027)
const levels=['Main focus','Steady','Light'],types=['Task','Event','Holiday','Deadline'],modes=['Usual','Late home','Hard day','Travel','Restart']
const day=x=>/^20\d\d-\d\d-\d\d$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x).toISOString().startsWith(x)
const hour=x=>x==null||x===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(x)
function check(x){if(!x)throw Error('Check sheet format')}
const ident=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(id)&&!(id in Object.prototype)
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function entry(id,a){
check(ident(id)&&a&&typeof a.t==='string'&&a.t.trim()&&hour(a.h)&&Number.isInteger(a.rolls??0))
check((day(a.k)&&types.includes(a.type))||(!a.type&&(/^(P|W)/.test(a.k)&&day(a.k.slice(1))||new RegExp('^'+YEAR+'( Q[1-4])?$').test(a.k))))
return [a.k,a.h||'',a.type||'Priority',a.t,!!a.done,a.rolls||0,id]
}
const whenCols={Entries:[[0],[1]],Calendar:[[0,1],[]],'Day modes':[[0],[]],Schedule:[[],[0]],Proposals:[[0],[1]]}
// Sheets may store a typed date or time as a number. Read either form.
function tidy(name,v){
let [ds,hs]=whenCols[name]||[[],[]];v=[...v]
for(let i of ds){if(v[i]===YEAR)v[i]=''+YEAR;else if(typeof v[i]==='number'&&v[i]>=40000&&v[i]<80000)v[i]=new Date(Date.UTC(1899,11,30)+Math.floor(v[i])*864e5).toISOString().slice(0,10)}
for(let i of hs){if(typeof v[i]==='number'&&v[i]>=0&&v[i]<1){let m=Math.round(v[i]*1440)%1440;v[i]=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')}else if(/^\d:[0-5]\d$/.test(v[i]))v[i]='0'+v[i]}
return v
}
const limit=name=>name==='Entries'?5000:500
const movesOk=t=>typeof t==='string'&&t.length<900&&t.split('; ').every(x=>/^([01]\d|2[0-3]):[0-5]\d(>([01]\d|2[0-3]):[0-5]\d)?( (done|skipped))?$/.test(x))
export function decode(db){
const records={},dates=[],bank={},areas=[],drafts={},prefs={},moves={},rows={},pos={},skipped=[]
const safe=(tab,n,f)=>{try{f()}catch{skipped.push(tab+' row '+n)}}
for(let name of Object.keys(columns)){
check(db[name]?.length&&db[name].length<=limit(name))
rows[name]=db[name].slice(1).map((v,i)=>[tidy(name,v),i+2]).filter(([v])=>v.some(x=>x!==''&&x!=null&&x!==false&&x!=='FALSE'))
pos[name]=rows[name].at(-1)?.[1]||1
}
for(let [[q,area,l,t,id],n] of rows.Quarter){
check(/^goal-[0-5]-[0-3]$/.test(id)&&!records[id]&&levels.includes(l)&&t)
let i=+id[5],j=+id[7];check(q==='Q'+(j+1)&&area&&(!areas[i]||areas[i]===area))
areas[i]=area;records[id]={cell:i+'-'+j,k:YEAR+' '+q,t,level:levels.indexOf(l)};pos[id]=n
}
check(rows.Quarter.length===24)
for(let [[k,h,type,t,done,rolls,id],n] of rows.Entries)safe('Entries',n,()=>{
check(!records[id]&&!(id in pos))
let a={k,h:h||'',type:type==='Priority'?undefined:type,t,done:done===true||done==='TRUE',rolls:Number(rolls||0),uid:id}
entry(id,a);records[id]=a;pos[id]=n
})
for(let [[b,e,t,s,c,id],n] of rows.Calendar)safe('Calendar',n,()=>{
check(day(b)&&day(e||b)&&t)
if(id?.startsWith('bank-')&&s==='Confirmed')bank[b]=t
else dates.push([b,e||b,t,s,c])
})
for(let [[k,m,r],n] of rows['Day modes'])safe('Day modes',n,()=>{check(day(k)&&(!m||modes.includes(m))&&!(k in pos)&&(!r||movesOk(r)));if(m)prefs[k]=m;if(r)moves[k]=r;pos[k]=n})
for(let [[date,h,type,title,reason,status,source,id,existing],n] of rows.Proposals)safe('Proposals',n,()=>{
if(status!=='Pending')return
check(day(date)&&hour(h)&&types.includes(type)&&title&&ident(id)&&!drafts[id])
let item={date,hour:h||'',title,type}
if(existing){let old=records[existing];check(old?.type==='Task'&&type==='Task');item.existing_id=existing;item.original=JSON.stringify(old)}
drafts[id]={reason:reason||source||'Review',items:[item]};pos['draft:'+id]=n
})
let menu=rows.Routines.map(([v])=>v),schedule=rows.Schedule.map(([v])=>v)
check(menu.length===7&&schedule.length>0&&schedule.every(([h,t])=>/^([01]\d|2[0-3]):[0-5]\d$/.test(h)&&t))
menu=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map(d=>menu.find(v=>v[0]===d));check(menu.every(Boolean))
return {pos,state:{rev:createHash('sha256').update(JSON.stringify(db)).digest('hex'),records,modes:prefs,moves,menu,schedule,areas,bank,dates,drafts,skipped}}
}
export function changes(db,b){
let {pos,state:s}=decode(db),data=[]
check(s.rev===b.rev&&b.records&&b.modes&&Array.isArray(b.dismiss))
function put(name,n,values,first='A',last=columns[name]){
if(!n)n=++pos[name]
check(Number.isInteger(n)&&n>=2&&n<=limit(name))
data.push({range:"'"+name+"'!"+first+n+':'+last+n,values:[values]})
}
for(let id of new Set([...Object.keys(s.records),...Object.keys(b.records)])){
let a=s.records[id],x=b.records[id]
if(a?.cell){check(x?.cell===a.cell&&levels[x.level]&&typeof x.t==='string'&&x.t.trim());if(x.level!==a.level||x.t!==a.t)put('Quarter',pos[id],[levels[x.level],x.t],'C','D');continue}
if(!x)put('Entries',pos[id],Array(7).fill(''))
else if(!a||!same(entry(id,a),entry(id,x))){check(a||!(id in pos));put('Entries',pos[id],entry(id,x))}
}
let mv=b.moves||s.moves
for(let k of new Set([...Object.keys(s.modes),...Object.keys(b.modes),...Object.keys(s.moves),...Object.keys(mv)])){
let m=b.modes[k]||s.modes[k]||'',r=mv[k]||'';check(day(k)&&(!m||modes.includes(m))&&(!r||movesOk(r)))
if(m!==(s.modes[k]||'')||r!==(s.moves[k]||''))put('Day modes',pos[k],[k,m,r])}
for(let {id,apply} of b.dismiss){check(s.drafts[id]);put('Proposals',pos['draft:'+id],[apply?'Applied':'Rejected'],'F','F')}
if(data.length&&pos['Change log']<500)put('Change log',null,[new Date().toISOString(),'Folio',data.length+' row update(s)',s.rev.slice(0,12)])
return data
}
