const assert=require('assert'),{handler,merge}=require('../api/sync.js');
const t=(id,date,x)=>({id,date,time:1,label:'m',ids:[],ans:{},...x});
const ids=r=>r.attempts.map(a=>a.id);
assert.deepStrictEqual(ids(merge({attempts:[t(1,10),t(2,20)]},{attempts:[t(2,20),t(3,15)],cleared:0})),[1,3,2]);
assert.deepStrictEqual(ids(merge({attempts:[t(1,10),t(2,30)]},{attempts:[],cleared:20})),[2]);           // delete all sticks
assert.deepStrictEqual(ids(merge({attempts:[],cleared:20},{attempts:[t(1,10,{at:25})],cleared:0})),[1]); // import after delete survives
assert.deepStrictEqual(merge({attempts:[],done:{a:5,b:9}},{attempts:[],cleared:0,done:{a:-7,b:3,c:1}}).done,{a:-7,b:9,c:1}); // newest tick/untick wins
assert.deepStrictEqual(merge({attempts:[]},{attempts:[],cleared:0}).done,{});                                          // old clients send no done
// a Learn attempt grows as questions are answered: the copy with the newer `at` wins, whichever side it is on
{const old=t(1,10,{at:10,ans:{a:1}}),now=t(1,20,{at:20,ans:{a:1,b:2}});
 assert.deepStrictEqual(merge({attempts:[old]},{attempts:[now],cleared:0}).attempts,[now]);assert.deepStrictEqual(merge({attempts:[now]},{attempts:[old],cleared:0}).attempts,[now])}
(async()=>{
 process.env.SYNC_KEY='k';process.env.MONGOURL='x';
 const db={},col={findOne:async q=>db[q._id],replaceOne:async(q,d)=>{db[q._id]=d}};
 const call=async(body,key='k',open=async()=>col,method='POST')=>{let code,out;await handler(open)({method,headers:{authorization:'Bearer '+key},body},{status(c){code=c;return this},json(o){out=o}});return{code,out}};
 const body={attempts:[t(1,10)],cleared:0};
 assert.strictEqual((await call(body,'k',undefined,'GET')).code,405);
 assert.strictEqual((await call(body,'no')).code,401);
 assert.strictEqual((await call({...body,cleared:'x'})).code,400);
 assert.strictEqual((await call({...body,attempts:[{}]})).code,400);
 assert.strictEqual((await call({...body,done:{a:'x'}})).code,400);
 assert.deepStrictEqual(ids((await call(body)).out),[1]);
 assert.deepStrictEqual(ids((await call({...body,attempts:[t(2,20)]})).out),[1,2]);
 // Haryana Police: its own document; HTET's is untouched, with or without ws
 assert.deepStrictEqual(ids((await call({...body,ws:'hp',attempts:[t(7,70)]})).out),[7]);assert.deepStrictEqual(db.hp.attempts.map(a=>a.id),[7]);
 assert.deepStrictEqual(ids((await call({...body,ws:'htet',attempts:[]})).out),[1,2]);assert.deepStrictEqual(db.cs.attempts.map(a=>a.id),[1,2]);
 console.error=()=>{};assert.strictEqual((await call(body,'k',async()=>{throw Error('down')})).code,500);
 // Interview Prep: document 'iv'
 const iv=(x={})=>({ws:'iv',cleared:0,done:{},star:{},del:{},srs:{},days:{},mocks:[],...x}),mk=(id,date,x)=>({id,date,scope:'kafka',...x});
 assert.strictEqual((await call(iv({srs:{a:{b:1}}}))).code,400);
 assert.strictEqual((await call(iv({mocks:[mk('a',1,{big:'x'.repeat(20000)})]}))).code,400);
 assert.strictEqual((await call(iv({mocks:[{date:1}]}))).code,400);
 let o=(await call(iv({done:{kafka:5},srs:{q1:{b:2,d:9,t:5,n:1}},days:{'Mon Dec 07 2026':2},mocks:[mk('m1',10),mk('m2',20)]}))).out;
 assert.deepStrictEqual(o.mocks.map(m=>m.id),['m1','m2']);assert.ok(db.iv&&db.cs,'two documents');assert.strictEqual(db.iv.ws,undefined);
 o=(await call(iv({done:{kafka:-7},srs:{q1:{b:1,d:3,t:4,n:1}},days:{'Mon Dec 07 2026':1},del:{m1:30},mocks:[mk('m3',25)]}))).out;
 assert.deepStrictEqual(o.done,{kafka:-7});                                   // newest untick wins
 assert.strictEqual(o.srs.q1.t,5);                                             // older rating loses
 assert.strictEqual(o.days['Mon Dec 07 2026'],2);
 assert.deepStrictEqual(o.mocks.map(m=>m.id),['m2','m3']);                     // deleted mock stays deleted
 o=(await call(iv({cleared:Date.parse('Tue Dec 08 2026')+1000}))).out;
 assert.deepStrictEqual([o.mocks.length,Object.keys(o.srs).length,Object.keys(o.done).length,Object.keys(o.days).length],[0,0,0,0]); // clear sticks
 const M=require('../interview/merge.js');
 const local=M.merge({mocks:[mk('m9',50,{transcript:'kept'})]},{mocks:[mk('m9',50)],cleared:0});assert.strictEqual(local.mocks[0].transcript,'kept'); // device copy wins
 assert.strictEqual(M.merge({},{mocks:Array.from({length:210},(_,i)=>mk('x'+i,i+1))}).mocks.length,200);
 console.log('sync ok');
})().catch(e=>{process.exitCode=1;process.stdout.write(String(e.stack))});
