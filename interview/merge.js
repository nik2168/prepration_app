// Interview progress sync rules, shared by the page (inlined by htet/build.py) and api/sync.js (document _id 'iv').
// done/star/del {key: +time on, -time off}: the newest wins. srs {qid: {b,d,t,n}}: the newest rating (t) wins. days {date: count}: the larger count.
// mocks: union by id (the first copy wins, so the device's own copy keeps its transcript), minus deleted ids (del), newest 200.
// cleared: the latest "clear all"; anything older stays cleared on every device.
const ivMergeRules=(()=>{
 const num=Number.isFinite,obj=d=>!!d&&typeof d==='object'&&!Array.isArray(d),MAX=5000;
 const newest=(a={},b={})=>{const o={...a};for(const k in b)if(Math.abs(b[k])>Math.abs(o[k]||0))o[k]=b[k];return o};
 const marks=d=>obj(d)&&Object.keys(d).length<=MAX&&Object.entries(d).every(([k,v])=>k.length<=64&&num(v));
 function good(b){return obj(b)&&num(b.cleared)&&marks(b.done)&&marks(b.star)&&marks(b.del)&&
  obj(b.srs)&&Object.keys(b.srs).length<=MAX&&Object.entries(b.srs).every(([k,v])=>k.length<=64&&obj(v)&&['b','d','t','n'].every(x=>num(v[x])))&&
  obj(b.days)&&Object.keys(b.days).length<=3000&&Object.entries(b.days).every(([k,v])=>k.length<=32&&num(v))&&
  Array.isArray(b.mocks)&&b.mocks.length<=200&&b.mocks.every(m=>obj(m)&&typeof m.id==='string'&&m.id.length<=32&&num(m.date)&&JSON.stringify(m).length<=16000)}
 function merge(a,b){const cleared=Math.max(a.cleared||0,b.cleared||0),after=v=>Math.abs(v)>cleared,keep=o=>Object.fromEntries(Object.entries(o).filter(([,v])=>after(v)));
  const del=Object.fromEntries(Object.entries(newest(a.del,b.del)).sort((x,y)=>y[1]-x[1]).slice(0,500));
  const srs={...a.srs};for(const k in b.srs||{})if(b.srs[k].t>(srs[k]?.t||0))srs[k]=b.srs[k];
  const days={...a.days};for(const k in b.days||{})days[k]=Math.max(days[k]||0,b.days[k]);
  const m=new Map();for(const x of[...(a.mocks||[]),...(b.mocks||[])])if(x.date>cleared&&!(del[x.id]>0)&&!m.has(x.id))m.set(x.id,x);
  return{cleared,done:keep(newest(a.done,b.done)),star:keep(newest(a.star,b.star)),del,
   srs:Object.fromEntries(Object.entries(srs).filter(([,v])=>v.t>cleared)),
   days:Object.fromEntries(Object.entries(days).filter(([k])=>!cleared||!(Date.parse(k)+864e5<=cleared))),
   mocks:[...m.values()].sort((x,y)=>x.date-y.date).slice(-200)}}
 return{good,merge}})();
if(typeof module!=='undefined')module.exports=ivMergeRules;
