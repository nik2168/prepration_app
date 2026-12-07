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
