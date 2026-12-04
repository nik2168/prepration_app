const fs=require('fs'),assert=require('assert');eval(fs.readFileSync(__dirname+'/src/core.js','utf8').replace('const C=','globalThis.C='));
const qs=[{i:'a',a:[1]},{i:'b',a:[2,4]},{i:'c',a:'*'},{i:'d',a:[3]}];
assert.deepStrictEqual((({n,c,w,s})=>[n,c,w,s])(C.score(qs,{a:1,b:4,d:1})),[4,3,1,0]);
assert.deepStrictEqual((({n,c,w,s})=>[n,c,w,s])(C.score(qs,{a:2})),[4,1,1,2]);
assert.strictEqual(C.avg([40,60]),50);assert.strictEqual(C.avg([]),null);
assert.deepStrictEqual(C.latest([{date:2,ans:{a:1}},{date:1,ans:{a:3,b:2}}]),{a:1,b:2});
const ac=C.acc(qs,{a:2,b:2,c:1},q=>'t');assert.deepStrictEqual(ac.t,{n:2,c:1,pct:50});
assert.deepStrictEqual(C.weak({x:{n:4,pct:0},y:{n:5,pct:40},z:{n:9,pct:80}}),['y']);
assert.strictEqual(C.focus(4,undefined),2);console.log('core ok');
assert.strictEqual(C.score(qs,{a:1,b:4,d:1},0.25).m,2.75);
assert.strictEqual(C.score(qs,{a:1,b:4,d:1}).m,3);
assert.strictEqual(C.score(qs,{a:2},1).m,0);
// maths rendering: the root bar covers exactly the radicand
const R=x=>`<span class="rt">√<span>${x}</span></span>`;
assert.strictEqual(C.mth('sqrt(2) = 1.414'),R('2')+' = 1.414');
assert.strictEqual(C.mth('√3/2'),R('3')+'/2');
assert.strictEqual(C.mth('a/sqrt2'),'a/'+R('2'));
assert.strictEqual(C.mth('√(2√(2√2))'),R('2'+R('2'+R('2'))));
assert.strictEqual(C.mth('sqrt(3 + 2 sqrt(2))'),R('3 + 2 '+R('2')));
assert.strictEqual(C.mth('2^(31/32) and a^½ and x^2'),'2<sup>31/32</sup> and a<sup>½</sup> and x<sup>2</sup>');
assert.strictEqual(C.mth('<td title="sqrt(2)">√a.</td>'),'<td title="sqrt(2)">'+R('a')+'.</td>');
assert.strictEqual(C.mth('<svg><text>√3</text></svg> squarely'),'<svg><text>√3</text></svg> squarely');
assert.strictEqual(C.mth('√(1 + <b>x</b>)'),'√(1 + <b>x</b>)');
console.log('mth ok');
{const D=864e5,ok=(i,a)=>a===1,r=C.srs([{date:0,ans:{x:2,y:1}}],ok);assert.deepStrictEqual(r,{x:{b:1,due:D}});
 const r2=C.srs([{date:0,ans:{x:2}},{date:D,ans:{x:1}},{date:2*D,ans:{x:1}}],ok);assert.deepStrictEqual(r2.x,{b:3,due:9*D});
 assert.deepStrictEqual(C.srs([{date:0,ans:{x:2}},{date:D,ans:{x:1}},{date:2*D,ans:{x:1}},{date:9*D,ans:{x:1}}],ok),{});
 assert.deepStrictEqual(C.srs([{date:0,ans:{x:2}},{date:D,ans:{x:1}},{date:2*D,ans:{x:3}}],ok).x,{b:1,due:3*D});
 const day=x=>new Date(2026,11,x).toDateString();assert.strictEqual(C.streak(new Set([day(2),day(3),day(4)]),new Date(2026,11,4)),3);
 assert.strictEqual(C.streak(new Set([day(2),day(3)]),new Date(2026,11,4)),2);assert.strictEqual(C.streak(new Set([day(1)]),new Date(2026,11,4)),0);console.log('srs ok')}

{const {merge}=require('../api/sync.js'),o=merge({attempts:[],fc:{a:[5,2,9]},star:{x:3}},{attempts:[],fc:{a:[4,1,1],b:[1,1,1]},star:{x:-4}});
 assert.deepStrictEqual(o.fc,{a:[5,2,9],b:[1,1,1]});assert.deepStrictEqual(o.star,{x:-4});console.log('sync merge ok')}

{const src=fs.readFileSync(__dirname+'/src/viz.js','utf8');const VZ=new Function('$',src.slice(0,src.indexOf('const PYT='))+';return VZ')();
 for(const a of['bubble','selection','insertion','quick'])for(let r=0;r<30;r++){const x=Array.from({length:8},()=>Math.random()*90|0),s=VZ.sort(a,x);assert.deepStrictEqual(s[s.length-1].a,[...x].sort((p,q)=>p-q),a)}
 for(const b of[2,8,10,16])for(const n of[0,1,45,255,4095])assert.strictEqual(VZ.parse(n.toString(b),b),n);assert.strictEqual(VZ.parse('19',8),null);
 assert.deepStrictEqual(VZ.comp(-45),{one:'11010010',two:'11010011'});assert.strictEqual(VZ.gate.NAND(1,1),0);console.log('viz ok')}
