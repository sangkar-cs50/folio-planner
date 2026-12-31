import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'
import {decode,changes} from './model.mjs'
const db=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2])):{Quarter:Array.from({length:25},(_,i)=>i===0?[]:['Q'+Math.ceil(i/6),'Area '+((i-1)%6),'Steady','Test','goal-'+(i-1)%6+'-'+Math.floor((i-1)/6)]),Entries:[[],['2027-01-02','','Task','Example',false,0,'Alpha']],Calendar:[[],['2027-01-02','','Trip','Idea','Trip or visit','t']], 'Day modes':[[]],Routines:[[],...['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map(d=>[d,'Meal','Activity'])],Schedule:[[],['08:00','Breakfast']],Proposals:[[]],'Change log':[[]]}
db.Proposals.push(['2027-01-14','11:00','Task','Test new item','Example','Pending','Demo','demo'])
const {state}=decode(db)
let edits=structuredClone({...state,dismiss:[]})
assert.equal(changes(db,edits).length,0)
edits.records['goal-0-0'].t='Updated'
edits.modes['2027-01-04']='Travel'
edits.records.abc={k:'2027-01-09',t:'Painting',type:'Task'}
assert.equal(changes(db,edits).length,4)
assert.throws(()=>changes(db,{...edits,rev:'stale'}))
let captured,els={},mock=async(url,opts={})=>{
 if(opts.body)captured=JSON.parse(opts.body)
 return Response.json(state)
}
const ctx=vm.createContext({fetch:mock,localStorage:{},document:{querySelector:s=>els[s]??={checked:true,close(){this.open=false},showModal(){this.open=true}},addEventListener(){}},crypto,window:{addEventListener(){}},setInterval(){},setTimeout,AbortSignal,scrollTo(){},alert(x){throw Error(x)}})
let run=s=>vm.runInContext(s,ctx)
run(fs.readFileSync('index.html','utf8').replaceAll('__YEAR__','2027').replaceAll('__BOOK__','test').split('<script>')[1].split('</script>')[0])
await new Promise(r=>setTimeout(r,20))
assert.match(run('statusText'),/Synced/)
run('for(let i=0;i<365;i++){let d=plus(date(2027,0,1),i);go(3,d);if(i%7===0)go(2,d);if(d.getDate()===1)go(1,d)}go(0)')
assert.equal(run('monthItems(date(2027,0,2)).some(x=>x.t==="Trip")'),false)
run('inbox();decide(0,true)')
await new Promise(r=>setTimeout(r,30))
let writes=changes(db,captured)
assert.equal(writes.length,3)
assert.equal(writes[1].values[0][0],'Applied')
assert.equal(writes[0].values[0][3],'Test new item')
{const d2=structuredClone(db);while(d2.Entries.length<500)d2.Entries.push(['','','','',false])
d2.Entries[2]=['2027-01-09','9.30am','Task','Bad time',false,0,'bad'];d2.Entries[3]=['2027-01-09','09:30','Task','Half hour',false,0,'half']
const s2=decode(d2).state;assert.deepEqual(s2.skipped,['Entries row 3']);assert.equal(s2.records.half.h,'09:30')
const e2=structuredClone({...s2,dismiss:[]});e2.records.fresh={k:'2027-01-09',h:'20:30',t:'New task',type:'Task'}
assert.equal(changes(d2,e2).find(x=>x.values[0][6]==='fresh').range,"'Entries'!A5:G5")}
{const d3=structuredClone(db);d3.Entries[2]=[46388,0.42708333333333331,'Task','Concert',false,0,'num'];d3.Entries[3]=[2027,'','Priority','Leave',false,0,'yr'];d3.Entries[4]=['2027-01-02','9:05','Task','Short',false,0,'short'];d3.Calendar[2]=[46388,46390,'Trip two','Idea','Trip or visit','t2']
const s3=decode(d3).state;assert.deepEqual(s3.skipped,[]);assert.equal(s3.records.num.k+' '+s3.records.num.h,'2027-01-01 10:15');assert.equal(s3.records.yr.k,'2027');assert.equal(s3.records.short.h,'09:05')
assert.deepEqual(s3.dates.at(-1).slice(0,2),['2027-01-01','2027-01-03'])
assert.equal(changes(d3,{...structuredClone(s3),dismiss:[]}).length,0)
const e3=structuredClone({...s3,dismiss:[]});e3.records.num.h='11:00';assert.deepEqual(changes(d3,e3)[0].values[0].slice(0,2),['2027-01-01','11:00'])}
{const d4=structuredClone(db);d4['Day modes']=[[],['2027-01-05','Travel']];const s4=decode(d4).state,e4=structuredClone({...s4,dismiss:[]})
assert.equal(changes(d4,e4).length,0);e4.moves={'2027-01-05':'06:30>07:15 done','2027-01-06':'06:50 skipped'}
let w4=changes(d4,e4);assert.deepEqual(w4.slice(0,2).map(x=>x.values[0]),[['2027-01-05','Travel','06:30>07:15 done'],['2027-01-06','','06:50 skipped']])
d4['Day modes'][1]=w4[0].values[0];d4['Day modes'][2]=w4[1].values[0];const s5=decode(d4).state;assert.deepEqual(s5.moves,e4.moves);assert.deepEqual(s5.modes,{'2027-01-05':'Travel'})
const old=structuredClone({...s5,dismiss:[]});delete old.moves;assert.equal(changes(d4,old).length,0)
const back=structuredClone({...s5,moves:{},dismiss:[]});assert.deepEqual(changes(d4,back)[0].values[0],['2027-01-05','Travel',''])
assert.throws(()=>changes(d4,{...structuredClone(s5),moves:{'2027-01-05':'junk'},dismiss:[]}))
const d6=structuredClone(db);while(d6.Entries.length<700)d6.Entries.push(['2027-02-01','','Task','x',false,0,'n'+d6.Entries.length]);assert.equal(decode(d6).state.skipped.length,0)}
console.log('Planner checks passed')
