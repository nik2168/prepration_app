// Interview lesson widgets: the pure logic in interview/widgets.js. Run: node --test test/widgets.test.js
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const ctx={VIZ:{},vbtn:()=>''};vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+'/../interview/widgets.js','utf8')+';this.IVZ=IVZ',ctx);
const {rl}=ctx.IVZ,run=(...a)=>a.reduce((s,x)=>rl.step(s,x),rl.init());
test('token bucket: burst up to capacity, refill at the rate, never above capacity',()=>{
 let s=run('burst');assert.equal(s.last.tb,4);assert.equal(s.tok,0);
 s=rl.step(s,'wait');assert.equal(s.tok,2);s=run('wait','wait','wait');assert.equal(s.tok,4);
});
test('fixed window: resets only at the window boundary, so Wait-Burst-Wait-Burst lets 8 through in one second',()=>{
 const s=run('wait','burst','wait','burst');
 const lastSecond=s.log.filter(x=>x[2]>=s.t-1);
 assert.equal(lastSecond.filter(x=>x[1]).length,8);assert.equal(lastSecond.filter(x=>x[0]).length,6);
 assert.equal(run('burst','wait','burst').last.fw,0,'same window, no room');
});
test('the log keeps the last 20 requests',()=>{const s=run('burst','burst','burst','burst','burst');assert.equal(s.log.length,20)});
test('kafka: same key, same partition, order kept; offsets survive a rebalance; extra consumers idle',()=>{
 const{kafka}=ctx.IVZ;let s=kafka.init();for(let i=0;i<8;i++)s=kafka.step(s,'produce');
 for(const L of s.parts)for(const k of'ABCD'){const n=L.filter(m=>m[0]===k).map(m=>+m.slice(1));assert.deepEqual([...n],[...n].sort((a,b)=>a-b))}
 assert.ok(new Set(['A','B','C','D'].map(k=>kafka.part(k))).size>=2,'keys spread over partitions');
 s=kafka.step(s,'consume');const off=[...s.off];s=kafka.step(s,'add');assert.deepEqual([...s.off],off);
 s=kafka.step(s,'add');assert.equal(s.n,4);assert.equal(kafka.owners(4)[3].length,0);assert.equal(kafka.step(s,'add').last.same,1);
});
test('consistent hashing moves fewer keys than hash % N, and spreads 12 keys evenly',()=>{
 const{ring}=ctx.IVZ,a=ring.map(['A','B','C'],false),c={};for(const k in a)c[a[k]]=(c[a[k]]||0)+1;
 assert.deepEqual(Object.values(c).sort(),[4,4,4]);
 for(const v of[false,true]){const x=ring.map(['A','B','C'],v);
  assert.ok(ring.moved(x,ring.map(['A','B','C','D'],v))<ring.moved(ring.mod(['A','B','C']),ring.mod(['A','B','C','D'])));
  assert.ok(ring.moved(x,ring.map(['A','B'],v))<ring.moved(ring.mod(['A','B','C']),ring.mod(['A','B'])))}
});
test('rag and index scan steps',()=>{
 const{rag,idx}=ctx.IVZ;assert.equal(rag.steps(2).length,6);assert.deepEqual([...rag.steps(1)[3].top],['HR-1']);assert.deepEqual([...rag.steps(2)[3].top],['HR-1','HR-2']);
 assert.equal(idx.steps('seq','Pune').slice(-1)[0].reads,16);const p=idx.steps('idx','Pune').slice(-1)[0];assert.equal(p.found.length,2);assert.ok(p.reads<16);
 assert.match(idx.steps('idx','Delhi').slice(-1)[0].msg,/sequential scan/);
});
test('lru evicts the least recently used key',()=>{
 const{lru}=ctx.IVZ;let s=['A','B','C'].reduce((s,k)=>lru.step(s,'put',k),lru.init());s=lru.step(s,'get','A');s=lru.step(s,'put','D');
 assert.equal(s.last.ev,'B');assert.deepEqual([...s.L],['D','A','C']);assert.equal(lru.step(s,'get','B').last.miss,1);
});
test('event loop programs end with the right output',()=>{
 const{loop}=ctx.IVZ;assert.equal(loop.P[0].s.at(-1)[4],'1 5 3 4 2');assert.equal(loop.P[1].s.at(-1)[4],'C A D B');
});
test('rolling update keeps the limits and stalls on a failing probe',()=>{
 const{k8s}=ctx.IVZ;for(const[sg,un]of[[1,0],[0,1]]){const S=k8s.steps(sg,un,false);assert.match(S.at(-1).msg,/^Done/);
  for(const st of S){assert.ok(st.pods.length<=4+sg,'surge');assert.ok(st.pods.filter(p=>p.st==='Ready').length>=4-un-0,'ready floor '+st.msg)}}
 const F=k8s.steps(1,0,true);assert.match(F.at(-1).msg,/never passes/);assert.equal(F.at(-1).pods.filter(p=>p.v===1&&p.st==='Ready').length,4);
});
