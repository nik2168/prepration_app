// Interview widgets for lessons: <div class="viz" data-viz="NAME"></div>, mounted by mountViz (htet/src/viz.js). Tokens only; nothing moves unless the reader acts.
// Each widget's logic is a pure function on IVZ (tested in test/widgets.test.js); the VIZ entry only draws it.
const IVZ={
 // rate limiting: a token bucket (rate 2/s, capacity 4) and a fixed window (4 per 2 s) fed the same requests on a simulated clock
 rl:{R:2,CAP:4,W:2,L:4,
  init(){return{t:0,tok:4,used:0,log:[],last:null}},
  step(s,a){const{R,CAP,W,L}=IVZ.rl;s={...s,log:[...s.log]};
   if(a==='wait'){const t=s.t+1;return{...s,t,tok:Math.min(CAP,s.tok+R),used:Math.floor(t/W)!==Math.floor(s.t/W)?0:s.used,last:{wait:1}}}
   const n=a==='burst'?5:1;let tb=0,fw=0;
   for(let i=0;i<n;i++){const x=s.tok>=1,y=s.used<L;if(x){s.tok--;tb++}if(y){s.used++;fw++}s.log.push([x,y,s.t])}
   s.log=s.log.slice(-20);s.last={n,tb,fw};return s}},
 // Kafka: 3 partitions, keyed messages (same key -> same partition), a consumer group that splits partitions; offsets survive a rebalance
 kafka:{P:3,KEYS:['A','B','C','D'],
  init(){return{parts:[[],[],[]],n:2,off:[0,0,0],cnt:{},k:0,got:[[],[],[],[]],last:null}},
  part(key){let h=7;for(const c of key)h=(h*31+c.charCodeAt(0))%101;return h%IVZ.kafka.P},
  owners(n){const a=Array.from({length:n},()=>[]);for(let p=0;p<IVZ.kafka.P;p++)a[p%n].push(p);return a},
  step(s,act){const M=IVZ.kafka;s={...s,parts:s.parts.map(x=>[...x]),off:[...s.off],cnt:{...s.cnt},got:s.got.map(x=>[...x])};
   if(act==='produce'){const key=M.KEYS[s.k%M.KEYS.length],p=M.part(key);s.k++;s.cnt[key]=(s.cnt[key]||0)+1;const m=key+s.cnt[key];s.parts[p].push(m);s.last={act,m,p,off:s.parts[p].length-1};return s}
   if(act==='add'||act==='remove'){const n=Math.max(1,Math.min(4,s.n+(act==='add'?1:-1)));if(n===s.n){s.last={act,same:1};return s}s.n=n;s.last={act,n};return s}
   if(act==='consume'){const read=[];M.owners(s.n).forEach((ps,c)=>ps.forEach(p=>{if(s.off[p]<s.parts[p].length){const m=s.parts[p][s.off[p]];s.got[c].push(m);read.push([c,p,m]);s.off[p]++}}));s.got=s.got.map(x=>x.slice(-8));s.last={act,read};return s}
   return s}},
 // consistent hashing: keys and servers sit on a 0-359 ring; a key belongs to the next server clockwise. Compared with hash % N on add or remove.
 // Positions stand in for hash values and are fixed so the demo is the same every time (12 random keys would spread too unevenly to teach).
 ring:{NODES:['A','B','C','D'],ONE:{A:20,B:140,C:250,D:320},V:{A:[20,150,270],B:[60,190,310],C:[100,230,350],D:[15,125,250]},
  K:[8,35,67,95,118,146,170,203,228,262,291,333],
  get KEYS(){return IVZ.ring.K.map((_,i)=>'user:'+(i+1))},
  h(k){return IVZ.ring.K[+k.split(':')[1]-1]},
  points(nodes,v){const R=IVZ.ring;return nodes.flatMap(n=>(v?R.V[n]:[R.ONE[n]]).map(a=>({n,a}))).sort((p,q)=>p.a-q.a)},
  owner(a,pts){return(pts.find(p=>p.a>=a)||pts[0]).n},
  map(nodes,v){const R=IVZ.ring,pts=R.points(nodes,v);return Object.fromEntries(R.KEYS.map(k=>[k,R.owner(R.h(k),pts)]))},
  mod(nodes){const R=IVZ.ring;return Object.fromEntries(R.KEYS.map(k=>[k,nodes[R.h(k)%nodes.length]]))},
  moved(a,b){return Object.keys(a).filter(k=>a[k]!==b[k]).length}},
 // RAG step-through on a tiny leave-policy corpus (similarity scores are illustrative)
 rag:{Q:'How many casual leaves do I get in a year?',
  C:[['HR-1','Employees get 12 casual leaves per calendar year.',.86],['HR-2','Casual leave cannot be carried forward to next year.',.71],['HR-3','Sick leave needs a doctor\'s note after 2 days.',.42],
   ['IT-1','Reset your VPN password from the IT portal.',.08],['HR-4','Earned leave builds up at 1.5 days per month.',.38],['FIN-1','Travel claims are paid within 10 working days.',.05]],
  steps(k){const R=IVZ.rag,ranked=[...R.C].sort((a,b)=>b[2]-a[2]),top=ranked.slice(0,k).map(c=>c[0]);return[
   {i:0,msg:'Indexing (done once): documents are split into chunks, each chunk is embedded into a vector and stored in a vector database.'},
   {i:1,msg:'The question arrives and is embedded with the same embedding model, so it lands in the same vector space.'},
   {i:2,score:1,msg:'Retrieve: compare the question vector with every chunk (cosine similarity). Higher means closer in meaning.'},
   {i:3,score:1,top,msg:`Keep the top ${k} chunk${k>1?'s':''}. ${k===1?'Only one chunk: the answer misses that unused leave lapses.':k>=4?'Extra chunks add weakly related text (sick and earned leave) that can distract the model and cost tokens.':'Enough context to answer fully, nothing irrelevant.'}`},
   {i:4,score:1,top,prompt:1,msg:'Augment: the chosen chunks go into the prompt with an instruction to answer only from them and cite them.'},
   {i:5,score:1,top,prompt:1,answer:1,msg:'Generate: the LLM answers from the retrieved text and cites its sources, so the answer can be checked.'}]}},
 // index scan vs sequential scan on a 16-row table
 idx:{ROWS:[['Delhi',420],['Pune',180],['Delhi',95],['Mumbai',310],['Delhi',60],['Jaipur',240],['Delhi',150],['Mumbai',75],['Delhi',500],['Pune',210],['Delhi',130],['Chennai',90],['Delhi',360],['Mumbai',45],['Delhi',275],['Kochi',115]],
  steps(mode,city){const R=IVZ.idx.ROWS,S=[];let reads=0,found=[];
   if(mode==='seq'){R.forEach((r,i)=>{reads++;if(r[0]===city)found=[...found,i];S.push({row:i,reads,found,msg:`Read row ${i+1} of ${R.length}: ${r[0]}${r[0]===city?' (match)':''}`})});
    S.push({reads,found,done:1,msg:`Sequential scan: read all ${R.length} rows, in order, to find ${found.length}.`});return S}
   const ent=R.map((r,i)=>[r[0],i]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:a[1]-b[1]),lo=ent.findIndex(e=>e[0]===city),hits=ent.filter(e=>e[0]===city);
   S.push({ent,probe:Math.floor(ent.length/2),reads:1,found:[],msg:'Index scan: start at the root of the B-tree on city and compare.'});
   S.push({ent,probe:lo,reads:2,found:[],msg:`Walk down to the leaf where ${city} starts (about log₂ of the entries).`});reads=2;
   hits.forEach((e,j)=>{reads++;found=[...found,e[1]];S.push({ent,probe:lo+j,row:e[1],reads,found,msg:`Entry ${city} → row ${e[1]+1}: jump to that row in the table (a random read).`})});
   S.push({ent,reads,found,done:1,msg:hits.length>R.length/3?`${hits.length} of ${R.length} rows match: that many random reads cost more than one sequential pass, so Postgres would likely choose a sequential scan here.`:`Only ${reads} reads instead of ${R.length}: the index pays off when few rows match.`});return S}}
,
 // LRU cache, capacity 3: a hash map for O(1) lookup plus a recency list; a put into a full cache evicts the least recently used key
 lru:{CAP:3,init(){return{L:[],hit:0,miss:0,last:null}},
  step(s,op,k){s={...s,L:[...s.L]};const i=s.L.indexOf(k);
   if(op==='get'){if(i<0){s.miss++;s.last={op,k,miss:1};return s}s.L.splice(i,1);s.L.unshift(k);s.hit++;s.last={op,k,hit:1};return s}
   let ev=null;if(i>=0)s.L.splice(i,1);else if(s.L.length>=IVZ.lru.CAP)ev=s.L.pop();s.L.unshift(k);s.last={op,k,ev,upd:i>=0};return s}},
 // JavaScript event loop: two fixed programs stepped through stack, microtasks, macrotasks and output
 loop:{P:[{n:'Timers vs promises',code:["console.log('1');","setTimeout(() => console.log('2'), 0);","Promise.resolve().then(() => console.log('3'));","queueMicrotask(() => console.log('4'));","console.log('5');"],
   s:[[0,['main','log(1)'],[],[],'1','Synchronous code runs first, on the call stack.'],[1,['main','setTimeout'],[],['cb → log(2)'],'1','setTimeout hands the callback to the timer; when the timer ends it joins the task (macrotask) queue.'],
    [2,['main','then'],['cb → log(3)'],['cb → log(2)'],'1','The promise is already resolved, so its .then callback goes to the microtask queue.'],[3,['main','queueMicrotask'],['cb → log(3)','cb → log(4)'],['cb → log(2)'],'1','queueMicrotask adds another microtask, behind the first.'],
    [4,['main','log(5)'],['cb → log(3)','cb → log(4)'],['cb → log(2)'],'1 5','The last synchronous line runs. Now the stack is empty.'],[-1,['cb → log(3)'],['cb → log(4)'],['cb → log(2)'],'1 5 3','Stack empty: the loop drains ALL microtasks first.'],
    [-1,['cb → log(4)'],[],['cb → log(2)'],'1 5 3 4','Still microtasks: run the next one.'],[-1,['cb → log(2)'],[],[],'1 5 3 4 2','Microtasks done: the loop takes ONE macrotask from the task queue.'],[-1,[],[],[],'1 5 3 4 2','Done. Output: 1 5 3 4 2.']]},
  {n:'async and await',code:["async function f() {","  console.log('A');","  await null;","  console.log('B');","}","console.log('C');","f();","console.log('D');"],
   s:[[5,['main','log(C)'],[],[],'C','Defining f runs nothing. The first statement logs C.'],[6,['main','f()'],[],[],'C','Calling an async function runs its body synchronously until the first await.'],[1,['main','f()','log(A)'],[],[],'C A','A is logged inside f, still synchronously.'],
    [2,['main','f()'],['rest of f'],[],'C A','await pauses f; the rest of f is queued as a microtask, and f returns a pending promise.'],[7,['main','log(D)'],['rest of f'],[],'C A D','Back in main: D is logged.'],
    [3,['rest of f','log(B)'],[],[],'C A D B','Stack empty: the microtask resumes f after the await, and B is logged.'],[-1,[],[],[],'C A D B','Done. Output: C A D B.']]}]},
 // Kubernetes rolling update of 4 replicas from v1 to v2
 k8s:{steps(surge,unavail,fail){const N=4,S=[];let pods=Array.from({length:N},(_,i)=>({id:'a'+i,v:1,st:'Ready'})),k=0,snap=m=>S.push({pods:pods.map(p=>({...p})),msg:m});
   snap(`4 pods run v1. Rolling update to v2 with maxSurge ${surge} and maxUnavailable ${unavail}: at most ${N+surge} pods at once, at least ${N-unavail} ready. ${surge?'Start a new pod before stopping an old one.':'Stop an old pod first, then start its replacement.'}`);
   for(let guard=0;guard<20;guard++){const ready=pods.filter(p=>p.st==='Ready').length,old=pods.filter(p=>p.v===1&&p.st!=='Terminating'),nw=pods.filter(p=>p.v===2);
    if(!old.length&&nw.every(p=>p.st==='Ready')){snap('Done: all 4 pods run v2 and none were down below the limit.');break}
    const pending=nw.filter(p=>p.st==='Starting');
    if(pending.length){if(fail){snap(`The new pod never passes its readiness probe, so the rollout stops here. The ${old.length} old pods keep serving; fix it or run kubectl rollout undo.`);break}
     pending.forEach(p=>p.st='Ready');snap(`v2 pod${pending.length>1?'s pass':' passes'} the readiness probe and starts getting traffic.`);continue}
    const term=pods.filter(p=>p.st==='Terminating');if(term.length){pods=pods.filter(p=>p.st!=='Terminating');snap('The old pod finishes its in-flight requests and is removed.');continue}
    const canAdd=Math.min(N+surge-pods.length,N-nw.length),canKill=Math.min(ready-(N-unavail),old.length);
    if(canKill>0&&(nw.length>=N||canAdd<=0||unavail>0)){old.slice(0,canKill).forEach(p=>p.st='Terminating');snap(`${canKill} v1 pod${canKill>1?'s are':' is'} told to stop (it leaves the Service first).`);if(canAdd<=0)continue}
    if(canAdd>0){for(let i=0;i<canAdd;i++)pods.push({id:'b'+k++,v:2,st:'Starting'});snap(`${canAdd} v2 pod${canAdd>1?'s start':' starts'}; not ready yet, so no traffic.`)}}
   return S}}
};
VIZ.ratelimit=el=>{const M=IVZ.rl;let s=M.init(),hist=[];
 el.innerHTML=`<div class="vh"><b>Try it: token bucket vs fixed window</b><span class="sm mut" data-r="t"></span></div>
<p class="sm mut">Both allow about 2 requests a second. Bucket: refills 2 tokens a second, holds at most 4. Window: 4 requests per 2-second window.</p>
<div class="rlw"><section class="rlp"><b>Token bucket</b><div class="rltk" data-r="tk" role="img"></div><p class="sm" data-r="tbm"></p></section>
<section class="rlp"><b>Fixed window</b><div class="rlbar" data-r="bar" role="img"><i></i></div><p class="sm" data-r="fwm"></p></section></div>
<div class="rllog" data-r="log" aria-label="Recent requests"></div>
<p class="vmsg" role="status"></p>
<div class="row">${vbtn('Send 1','one','p s')}${vbtn('Send a burst of 5','burst')}${vbtn('Wait 1 second','wait')}${vbtn('Undo','back')}${vbtn('Reset','rst')}</div>`;
 const $r=k=>el.querySelector(`[data-r="${k}"]`),win=t=>Math.floor(t/M.W)*M.W;
 const draw=msg=>{$r('t').textContent=`Time ${s.t} s`;
  const tk=$r('tk');tk.innerHTML=Array.from({length:M.CAP},(_,i)=>`<i class="${i<s.tok?'on':''}"></i>`).join('');tk.setAttribute('aria-label',`${s.tok} of ${M.CAP} tokens`);
  $r('tbm').textContent=`${s.tok} of ${M.CAP} tokens`;
  const b=$r('bar');b.firstChild.style.width=(s.used/M.L*100)+'%';b.setAttribute('aria-label',`${s.used} of ${M.L} used`);
  $r('fwm').textContent=`${s.used} of ${M.L} used in window ${win(s.t)}–${win(s.t)+M.W} s`;
  $r('log').innerHTML=s.log.length?`<span class="sm mut">Last ${s.log.length} requests</span><div><span class="sm">Bucket</span>${s.log.map(x=>`<i class="${x[0]?'y':'n'}" title="t=${x[2]} s">${x[0]?'✓':'✕'}</i>`).join('')}</div><div><span class="sm">Window</span>${s.log.map(x=>`<i class="${x[1]?'y':'n'}" title="t=${x[2]} s">${x[1]?'✓':'✕'}</i>`).join('')}</div>`:'';
  el.querySelector('.vmsg').textContent=msg};
 const say=()=>{const l=s.last;if(!l)return'Send requests, then wait and see how each one refills. Try: Wait, Burst, Wait, Burst.';
  if(l.wait)return`One second passes. The bucket gains ${M.R} tokens (up to ${M.CAP}).${s.t%M.W===0?' A new window starts, so its count resets to 0.':' Still the same window.'}`;
  const tail=hist.length>=2&&s.t-1>=0?burstNote():'';
  return`${l.n===1?'1 request':'A burst of 5'}: the bucket allowed ${l.tb}, the window allowed ${l.fw}.${l.fw>l.tb?' The window still had room in this period even though requests just went through.':l.tb>l.fw?' The bucket had saved tokens; the window was used up until it resets.':''}${tail}`};
 const burstNote=()=>{const recent=s.log.filter(x=>x[2]>=s.t-1),a=recent.filter(x=>x[1]).length,b=recent.filter(x=>x[0]).length;
  return a>M.L?` In the last second the window let ${a} through, more than its limit of ${M.L} per ${M.W} s: that is the boundary burst. The bucket let ${b}.`:''};
 el.addEventListener('click',e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(!k)return;
  if(k==='rst'){s=M.init();hist=[];return draw(say())}
  if(k==='back'){if(hist.length)s=hist.pop();return draw(hist.length?'Undone.':say())}
  hist.push(s);s=M.step(s,k);draw(say())});
 draw(say())};

VIZ.kafka=el=>{const M=IVZ.kafka;let s=M.init(),hist=[];
 el.innerHTML=`<div class="vh"><b>Try it: partitions and a consumer group</b></div><p class="sm mut">A topic with 3 partitions. Messages with the same key always go to the same partition, so their order is kept. Each partition is read by one consumer in the group.</p>
<div class="kfw" data-r="parts"></div><div class="kfc" data-r="cons"></div><p class="vmsg" role="status"></p>
<div class="row">${vbtn('Produce a message','produce','p s')}${vbtn('Consume','consume')}${vbtn('Add consumer','add')}${vbtn('Remove consumer','remove')}${vbtn('Undo','back')}${vbtn('Reset','rst')}</div>`;
 const $r=k=>el.querySelector(`[data-r="${k}"]`),own=()=>M.owners(s.n);
 const draw=()=>{const o=own(),who=p=>o.findIndex(ps=>ps.includes(p));
  $r('parts').innerHTML=s.parts.map((L,p)=>`<div class="kfp"><span class="sm"><b>P${p}</b> → C${who(p)+1}</span><div class="kfl">${L.map((m,i)=>`<i class="${i<s.off[p]?'rd':''}${s.last?.act==='produce'&&s.last.p===p&&i===L.length-1?' nw':''}" title="offset ${i}">${m}</i>`).join('')||'<span class="sm mut">empty</span>'}</div><span class="sm mut">next offset ${s.off[p]}</span></div>`).join('');
  $r('cons').innerHTML=Array.from({length:s.n},(_,c)=>`<div class="kfk"><b>C${c+1}</b><span class="sm mut">${o[c].length?'reads P'+o[c].join(', P'):'idle'}</span><span class="sm">${s.got[c].join(' ')||'–'}</span></div>`).join('');
  const l=s.last;el.querySelector('.vmsg').textContent=!l?'Produce a few messages, then consume. Then add consumers and watch the partitions move.':
   l.act==='produce'?`${l.m}: key ${l.m[0]} hashes to partition ${l.p}, appended at offset ${l.off}.`:
   l.act==='consume'?(l.read.length?`Each consumer read the next message from its partitions: ${l.read.map(r=>'C'+(r[0]+1)+' got '+r[2]).join(', ')}. Offsets moved on (committed).`:'Nothing new to read: every consumer is at the end of its partitions.'):
   l.same?(s.n===4?'Four consumers is the most this demo allows.':'At least one consumer stays in the group.'):
   `Rebalance: ${s.n} consumer${s.n>1?'s':''} now share 3 partitions. Each partition keeps its committed offset, so the new owner continues where the old one stopped.${s.n>3?' C4 is idle: a group cannot use more consumers than partitions.':''}`};
 el.addEventListener('click',e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(!k)return;if(k==='rst'){s=M.init();hist=[]}else if(k==='back'){if(hist.length)s=hist.pop()}else{hist.push(s);s=M.step(s,k)}draw()});draw()};
VIZ.hashring=el=>{const M=IVZ.ring;let nodes=['A','B','C'],v=false,prev=null,msg='';
 el.innerHTML=`<div class="vh"><b>Try it: consistent hashing</b><label class="chk sm"><input type="checkbox" data-r="v"> Virtual nodes (3 each)</label></div><p class="sm mut">Keys and servers are hashed onto the same ring (positions fixed for this demo). A key belongs to the first server clockwise from it. Add or remove a server and count how many keys move.</p>
<div class="hrw"><svg class="hr" viewBox="0 0 240 240" role="img" data-r="svg"></svg><div data-r="tab"></div></div><p class="vmsg" role="status"></p>
<div class="row">${vbtn('Add server','add','p s')}${vbtn('Remove server','rm')}${vbtn('Reset','rst')}</div>`;
 const $r=k=>el.querySelector(`[data-r="${k}"]`),xy=(a,r)=>[120+r*Math.sin(a*Math.PI/180),120-r*Math.cos(a*Math.PI/180)];
 const draw=()=>{const pts=M.points(nodes,v),map=M.map(nodes,v),col=n=>'s'+(M.NODES.indexOf(n)+1);
  $r('svg').innerHTML=`<circle cx="120" cy="120" r="92" class="ln"/>`+pts.map(p=>{const[x,y]=xy(p.a,92),[tx,ty]=xy(p.a,112);return`<rect x="${x-7}" y="${y-7}" width="14" height="14" rx="3" class="hrn ${col(p.n)}"/><text x="${tx}" y="${ty+4}" text-anchor="middle" class="sm b">${p.n}</text>`}).join('')+
   M.KEYS.map(k=>{const[x,y]=xy(M.h(k),74);return`<circle cx="${x}" cy="${y}" r="5" class="hrk ${col(map[k])}"><title>${k} → ${map[k]}</title></circle>`}).join('');
  const c={};for(const k in map)c[map[k]]=(c[map[k]]||0)+1;
  $r('tab').innerHTML=`<table class="hrt"><thead><tr><th>Server</th><th>Keys</th></tr></thead><tbody>${nodes.map(n=>`<tr><td><i class="ch-kb ${col(n)}"></i> ${n}</td><td>${c[n]||0}</td></tr>`).join('')}</tbody></table>`;
  el.querySelector('.vmsg').textContent=msg||'12 keys on 3 servers. Try adding a server.'};
 const change=f=>{const before=nodes.slice(),a=M.map(before,v),m=M.mod(before);f();if(nodes.join()===before.join())return draw();
  const b=M.map(nodes,v),mb=M.mod(nodes);msg=`Consistent hashing moved ${M.moved(a,b)} of 12 keys. Plain hash % N would have moved ${M.moved(m,mb)}.`;draw()};
 el.addEventListener('click',e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(!k)return;
  if(k==='add')change(()=>{const n=M.NODES.find(x=>!nodes.includes(x));if(n)nodes=[...nodes,n];else msg='Four servers is the most in this demo.'});
  if(k==='rm')change(()=>{if(nodes.length>2)nodes=nodes.slice(0,-1);else msg='Keep at least two servers.'});
  if(k==='rst'){nodes=['A','B','C'];msg='';draw()}});
 $r('v').onchange=e=>{v=e.target.checked;msg=v?'Each server now sits at 3 points on the ring, so the keys spread more evenly and a change moves smaller slices.':'One point per server: the arcs, and so the load, can be uneven.';draw()};draw()};
VIZ.rag=el=>{const M=IVZ.rag;let k=2;
 el.innerHTML=`<div class="vh"><b>Try it: one RAG request, step by step</b><div class="seg" role="group" aria-label="Chunks kept">${[1,2,4].map(n=>`<button type="button" data-n="${n}" aria-pressed="${n===k}">top ${n}</button>`).join('')}</div></div>
<p class="sm"><b>Question:</b> ${M.Q}</p><ol class="rgc" data-r="c"></ol><div data-r="p"></div><p class="vmsg" role="status"></p><div class="row">${vbtn('Back','back')}${vbtn('Step','step','p s')}${vbtn('Play','play')}</div>`;
 const $r=x=>el.querySelector(`[data-r="${x}"]`);
 const pl=player(el,M.steps(k),(st,i)=>{const ord=st.score?[...M.C].sort((a,b)=>b[2]-a[2]):M.C;
  $r('c').innerHTML=ord.map(c=>`<li class="${st.top?.includes(c[0])?'on':st.top?'off':''}"><span class="sm mut">${c[0]}</span> ${c[1]}${st.i>=0?`<span class="sm rgv">${st.score?'score '+c[2].toFixed(2):'[0.'+((c[1].length*37)%90+10)+', …]'}</span>`:''}</li>`).join('');
  $r('p').innerHTML=st.prompt?`<div class="rgp"><span class="sm mut">Prompt to the LLM</span><p class="sm">Answer only from the context and cite it.<br>Context: ${st.top.map(t=>`[${t}]`).join(' ')}<br>Question: ${M.Q}</p>${st.answer?`<p class="sm"><b>Answer:</b> ${st.top.includes('HR-1')?'You get 12 casual leaves per calendar year [HR-1]'+(st.top.includes('HR-2')?'; unused ones do not carry forward [HR-2].':'.'):'I could not find this in the context.'}</p>`:''}</div>`:st.i===1?`<div class="rgp"><span class="sm mut">Question vector</span><p class="sm">[0.41, -0.12, 0.77, …]</p></div>`:'';
  el.querySelector('.vmsg').textContent=`Step ${i+1} of 6: ${st.msg}`});
 el.addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(!b)return;k=+b.dataset.n;el.querySelectorAll('[data-n]').forEach(x=>x.setAttribute('aria-pressed',x===b));pl.set(M.steps(k))})};
VIZ.idxscan=el=>{const M=IVZ.idx;let mode='seq',city='Pune';
 el.innerHTML=`<div class="vh"><b>Try it: index scan vs sequential scan</b></div><div class="row"><div class="seg" role="group" aria-label="Plan">${[['seq','Sequential scan'],['idx','Index scan']].map(([v,l])=>`<button type="button" data-m="${v}" aria-pressed="${v===mode}">${l}</button>`).join('')}</div>
<div class="seg" role="group" aria-label="Query">${['Pune','Delhi'].map(c=>`<button type="button" data-c="${c}" aria-pressed="${c===city}">city = '${c}'</button>`).join('')}</div></div>
<p class="sm"><code data-r="q"></code></p><div class="ixw"><div><span class="sm mut">Table orders (heap)</span><ol class="ixt" data-r="t"></ol></div><div data-r="ix"></div></div><p class="sm"><b data-r="n"></b></p><p class="vmsg" role="status"></p>
<div class="row">${vbtn('Back','back')}${vbtn('Step','step','p s')}${vbtn('Play','play')}</div>`;
 const $r=x=>el.querySelector(`[data-r="${x}"]`);
 const pl=player(el,M.steps(mode,city),(st,i)=>{$r('q').textContent=`SELECT * FROM orders WHERE city = '${city}';`;
  $r('t').innerHTML=M.ROWS.map((r,j)=>`<li class="${st.row===j?'cur':''}${st.found.includes(j)?' hit':''}"><span class="ixn">${j+1}</span>${r[0]}<span class="sm mut">₹${r[1]}</span></li>`).join('');
  $r('ix').innerHTML=st.ent?`<span class="sm mut">Index on city (sorted)</span><ol class="ixt ixe">${st.ent.map((e,j)=>`<li class="${st.probe===j?'cur':''}${e[0]===city&&st.found.includes(e[1])?' hit':''}">${e[0]}<span class="sm mut">→ ${e[1]+1}</span></li>`).join('')}</ol>`:'';
  $r('n').textContent=`Reads so far: ${st.reads}`;el.querySelector('.vmsg').textContent=st.msg});
 el.addEventListener('click',e=>{const m=e.target.closest('[data-m]'),c=e.target.closest('[data-c]');if(!m&&!c)return;if(m){mode=m.dataset.m;el.querySelectorAll('[data-m]').forEach(x=>x.setAttribute('aria-pressed',x===m))}if(c){city=c.dataset.c;el.querySelectorAll('[data-c]').forEach(x=>x.setAttribute('aria-pressed',x===c))}pl.set(M.steps(mode,city))})};

VIZ.lru=el=>{const M=IVZ.lru;let s=M.init(),hist=[];
 el.innerHTML=`<div class="vh"><b>Try it: LRU cache (capacity 3)</b><span class="sm mut" data-r="hm"></span></div><p class="sm mut">A hash map finds a key in O(1); a doubly linked list keeps keys from most to least recently used, so the one to evict is always at the tail.</p>
<div class="lrh sm mut"><span>Most recent</span><span>Least recent (evicted first)</span></div><div class="lrw" data-r="L"></div><p class="vmsg" role="status"></p>
<div class="row"><span class="sm lrk">put</span>${['A','B','C','D'].map(k=>`<button type="button" class="btn l s" data-p="${k}">${k}</button>`).join('')}</div><div class="row"><span class="sm lrk">get</span>${['A','B','C','D'].map(k=>`<button type="button" class="btn l s" data-g="${k}">${k}</button>`).join('')}</div><div class="row">${vbtn('Undo','back')}${vbtn('Reset','rst')}</div>`;
 const $r=x=>el.querySelector(`[data-r="${x}"]`);
 const draw=()=>{$r('L').innerHTML=s.L.map(k=>`<i class="${s.last?.k===k?'nw':''}">${k}</i>`).join('<span class="sm mut" aria-hidden="true">⇄</span>')||'<span class="sm mut">empty</span>';
  $r('hm').textContent=`Hits ${s.hit} · misses ${s.miss}`;const l=s.last;
  el.querySelector('.vmsg').textContent=!l?'Put A, B and C, get A, then put D: which key is evicted?':l.op==='get'?(l.hit?`get ${l.k}: hit. ${l.k} moves to the front (most recent).`:`get ${l.k}: miss. It is not in the cache (or was evicted).`):l.upd?`put ${l.k}: already cached, so its value is updated and it moves to the front.`:l.ev?`put ${l.k}: the cache is full, so ${l.ev}, the least recently used key, is evicted from the tail.`:`put ${l.k}: added at the front.`};
 el.addEventListener('click',e=>{const b=e.target.closest('[data-p],[data-g],[data-k]');if(!b)return;const k=b.dataset.k;
  if(k==='rst'){s=M.init();hist=[]}else if(k==='back'){if(hist.length)s=hist.pop()}else{hist.push(s);s=b.dataset.p?M.step(s,'put',b.dataset.p):M.step(s,'get',b.dataset.g)}draw()});draw()};
VIZ.eventloop=el=>{const M=IVZ.loop;let pi=0;
 el.innerHTML=`<div class="vh"><b>Try it: the event loop</b><div class="seg" role="group" aria-label="Program">${M.P.map((p,i)=>`<button type="button" data-i="${i}" aria-pressed="${i===pi}">${p.n}</button>`).join('')}</div></div>
<pre class="elc" data-r="code"></pre><div class="elw"><div><span class="sm mut">Call stack</span><ol data-r="st"></ol></div><div><span class="sm mut">Microtasks</span><ol data-r="mi"></ol></div><div><span class="sm mut">Task queue</span><ol data-r="ma"></ol></div></div>
<p class="sm">Output: <b data-r="out"></b></p><p class="vmsg" role="status"></p><div class="row">${vbtn('Back','back')}${vbtn('Step','step','p s')}${vbtn('Play','play')}</div>`;
 const $r=x=>el.querySelector(`[data-r="${x}"]`),li=a=>a.map(x=>`<li>${esc(x)}</li>`).join('')||'<li class="mut">empty</li>';
 const pl=player(el,M.P[pi].s,(st,i)=>{$r('code').innerHTML=M.P[pi].code.map((l,j)=>`<span class="${j===st[0]?'cur':''}">${esc(l)}</span>`).join('\n');
  $r('st').innerHTML=li([...st[1]].reverse());$r('mi').innerHTML=li(st[2]);$r('ma').innerHTML=li(st[3]);$r('out').textContent=st[4]||'–';el.querySelector('.vmsg').textContent=`Step ${i+1} of ${M.P[pi].s.length}: ${st[5]}`});
 el.addEventListener('click',e=>{const b=e.target.closest('[data-i]');if(!b)return;pi=+b.dataset.i;el.querySelectorAll('[data-i]').forEach(x=>x.setAttribute('aria-pressed',x===b));pl.set(M.P[pi].s)})};
VIZ.k8sroll=el=>{const M=IVZ.k8s;let o={surge:1,unavail:0,fail:false};
 el.innerHTML=`<div class="vh"><b>Try it: a rolling update</b></div><div class="row"><div class="seg" role="group" aria-label="Strategy">${[[1,0,'maxSurge 1'],[0,1,'maxUnavailable 1']].map(([a,b,l],i)=>`<button type="button" data-s="${a},${b}" aria-pressed="${i===0}">${l}</button>`).join('')}</div><label class="chk sm"><input type="checkbox" data-r="f"> v2 fails its readiness probe</label></div>
<div class="k8w" data-r="pods"></div><p class="sm" data-r="cnt"></p><p class="vmsg" role="status"></p><div class="row">${vbtn('Back','back')}${vbtn('Step','step','p s')}${vbtn('Play','play')}</div>`;
 const $r=x=>el.querySelector(`[data-r="${x}"]`);
 const pl=player(el,M.steps(o.surge,o.unavail,o.fail),(st,i)=>{$r('pods').innerHTML=st.pods.map(p=>`<div class="k8p v${p.v} ${p.st.toLowerCase()}"><b>v${p.v}</b><span class="sm">${p.st}</span></div>`).join('');
  $r('cnt').textContent=`Pods ${st.pods.length} · ready ${st.pods.filter(p=>p.st==='Ready').length} (serving traffic)`;el.querySelector('.vmsg').textContent=st.msg});
 const set=()=>pl.set(M.steps(o.surge,o.unavail,o.fail));
 el.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;[o.surge,o.unavail]=b.dataset.s.split(',').map(Number);el.querySelectorAll('[data-s]').forEach(x=>x.setAttribute('aria-pressed',x===b));set()});
 $r('f').onchange=e=>{o.fail=e.target.checked;set()}};
