// Saved results. The key and shape must stay as they are so earlier attempts keep loading.
// X: what this page is about (names, paper size, marking, storage keys); each exam's build.py writes it. HTET and Haryana Police are separate pages built from this code.
// Interface choices are kept per exam; the sync key, theme and launch choice are shared (they live with HTET's).
const X=D.exam,UISH=['key','theme','workspace'],lsJ=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')||{}}catch(e){return{}}};
let U=Object.assign({theme:'auto'},lsJ(X.store+'-ui'));{const g=lsJ('htetmock-ui');for(const k of UISH)if(g[k]!==undefined)U[k]=g[k]}
const SK=X.store,Qm=Object.fromEntries(D.qs.map(q=>[q.i,q]));
let S={attempts:[],cur:null,pass:X.pass0,cleared:0,done:{},fc:{},star:{}},warned=false;
try{S=Object.assign(S,JSON.parse(localStorage.getItem(SK)||'{}'))}catch(e){}
if(!Array.isArray(S.attempts))S.attempts=[];for(const k of['done','fc','star'])if(!S[k]||typeof S[k]!=='object'||Array.isArray(S[k]))S[k]={};
// results or an unfinished mock that use a removed paper (CS 2018, 2019) cannot be shown, so they are dropped
S.attempts=S.attempts.filter(t=>t.ids.every(i=>Qm[i]));if(S.cur&&!S.cur.ids.every(i=>Qm[i]))S.cur=null;
function save(){try{localStorage.setItem(SK,JSON.stringify(S))}catch(e){if(!warned){warned=true;ask('This browser is not saving your progress. Export a backup before closing.',[['OK','p']])}}}
// Cloud sync (api/sync.js). Does nothing without a key or when opened as a local file; a failure leaves local results as they are.
let syncMsg='';
async function sync(){if(!U.key||!location.protocol.startsWith('http'))return;
 const sent=new Map(S.attempts.map(t=>[t.id,t.at])),was=JSON.stringify([S.attempts,S.done,S.fc,S.star]);
 try{const r=await fetch('/api/sync',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+U.key},body:JSON.stringify({ws:X.ws,attempts:S.attempts,cleared:S.cleared,done:S.done,fc:S.fc,star:S.star})}),o=await r.json().catch(()=>({}));
  if(!r.ok||!Array.isArray(o.attempts))throw Error(o.error||'Server error '+r.status);
  S.cleared=Math.max(S.cleared,o.cleared);S.done=mergeDone(S.done,o.done||{});S.fc=mergeFc(S.fc,o.fc||{});S.star=mergeDone(S.star,o.star||{});
  // keep anything finished, or answered in Learn (newer at), while the request was in flight
  const mine=S.attempts.filter(t=>!sent.has(t.id)||sent.get(t.id)!==t.at),mid=new Set(mine.map(t=>t.id));
  S.attempts=[...o.attempts.filter(t=>!mid.has(t.id)),...mine].filter(t=>(t.at||t.date)>S.cleared&&t.ids.every(i=>Qm[i])).sort((a,b)=>a.date-b.date);
  save();syncMsg='Last synced '+new Date().toLocaleTimeString()}
 catch(e){syncMsg='Not synced: '+e.message}
 if(!isInterviewView()&&(view==='data'||(view!=='mock'&&view!=='view'&&was!==JSON.stringify([S.attempts,S.done,S.fc,S.star]))))render()}
// also sync on returning to an open app or reconnecting; focus and visibilitychange often fire together
let autoAt=0,soon=0;
// answers in Learn come one after another: sync once they pause, or when the page is hidden
function syncSoon(){clearTimeout(soon);soon=setTimeout(()=>{soon=0;sync()},2500)}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&soon){clearTimeout(soon);soon=0;sync()}});
function autoSync(){if(document.visibilityState==='visible'&&Date.now()-autoAt>5000){autoAt=Date.now();isInterviewView()?ivSync():sync()}}
addEventListener('focus',autoSync);addEventListener('online',autoSync);document.addEventListener('visibilitychange',autoSync);
// newest tick or untick per topic wins (same rule as api/sync.js)
function mergeDone(a,b){const o={...a};for(const k in b)if(Math.abs(b[k])>Math.abs(o[k]||0))o[k]=b[k];return o}
// flashcard grades [time,box,due]: newest time wins (same rule as api/sync.js)
function mergeFc(a,b){const o={...a};for(const k in b)if(b[k][0]>(o[k]?.[0]||0))o[k]=b[k];return o}
// setup link #setup=<sync key>: saves the key on this device, so syncing starts by itself
const fromSyncSetup=location.hash.startsWith('#setup=');
if(fromSyncSetup){try{U.key=decodeURIComponent(location.hash.slice(7)).trim();saveUI()}catch(e){}history.replaceState(null,'',location.pathname+location.search)}
function saveUI(){try{localStorage.setItem(X.store+'-ui',JSON.stringify(U));if(X.store!=='htetmock'){const g=lsJ('htetmock-ui');for(const k of UISH)g[k]=U[k];localStorage.setItem('htetmock-ui',JSON.stringify(g))}}catch(e){}}
const sub=q=>q.t.split('.')[0],tn=t=>D.top[t][0],sn=s=>D.subj[s].replace(D.mp||'',''),isCS=s=>!!D.mp&&D.subj[s].startsWith(D.mp),ys=D.papers.map(p=>p[0]);
// a paper: D.papers row [key, code, key status, full name, short name, note]; key is a year for old HTET papers, else a string. Order in D.papers is oldest first.
const PM=new Map(D.papers.map(p=>[p[0],p])),yl=y=>PM.get(y)?.[3]??''+y,yt=y=>PM.get(y)?.[4]??''+y,yi=y=>ys.indexOf(y),yk=v=>ys.find(y=>''+y===''+v),AB='ABCDE',
// booklet sets: D.sets[paper][set] = {o: this booklet's questions as base question numbers, in order}; questions are the same in every set, so answers are saved against the base question
setsOf=y=>D.sets?.[y]?Object.keys(D.sets[y]):[],setOf=y=>{const l=setsOf(y),s=U.sets?.[y];return l.includes(s)?s:l[0]},qno=(q,s)=>{const o=s&&D.sets?.[q.y]?.[s]?.o;return o?o.indexOf(q.n)+1:q.n};
const pc=x=>x==null?'–':Math.round(x)+'%',pool=f=>D.qs.filter(f),qsOf=ids=>ids.map(i=>Qm[i]),res=t=>{const r=C.score(qsOf(t.ids),t.ans,t.neg||0);r.m*=X.mark;r.max=r.n*X.mark;r.pts=!!t.neg||X.mark!==1;return r},mk=x=>+x.toFixed(2),full=()=>S.attempts.filter(t=>t.kind==='full');
const secF=v=>q=>v==='all'?true:v==='cs'?isCS(sub(q)):v==='noncs'?!isCS(sub(q)):sub(q)===v;
const passMark=(n=X.n)=>n===X.n?X.pass[S.pass]:Math.round(S.pass/100*n*X.mark);
// per-topic counts for the chosen papers
function stats(P){const m={},at=C.acc(D.qs,C.latest(S.attempts),q=>q.t);for(const q of D.qs)((m[q.t]=m[q.t]||{})[q.y]=(m[q.t][q.y]||0)+1);
 return Object.entries(m).map(([t,y])=>{const s=t.split('.')[0],A=ys,L=A.slice(-3),p=P.filter(v=>A.includes(v)),sum=a=>a.reduce((n,v)=>n+(y[v]||0),0);return{t,s,y,P:p,tot:sum(p),avg:p.length?sum(p)/p.length:0,seen:p.filter(v=>y[v]).length,last:sum(L)/L.length,acc:at[t]}})}
