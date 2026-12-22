// Interview Prep workspace. It shares the shell, router, theme, app key and AI panel with HTET (htet/src); its study data has its own storage.
// Views: iv (Today), ivl (Learn: a subject id, "subject:section" or a topic id), ivq (Questions: same scopes), ivp (Projects), ivg (Progress), ivs (Settings),
// ivlive (Live interview, live.js) and chooser (pick a workspace on launch). Learn and projects are in learn.js, questions in questions.js.
// Content is fetched, not inlined (interview/build.py writes public/iv/): index.json on first use, a topic's notes or a subject's answers when opened.
const IVTABS=[['iv','Today','sun'],['ivl','Learn','book'],['ivq','Questions','mock'],['ivp','Projects','grid'],['ivg','Progress','prog']];
const ROLES=[['ai','AI / GenAI'],['be','Backend'],['fs','Full-stack'],['cl','Cloud / DevOps']],LEVELS=[['junior','Junior'],['mid','Mid (2–5 yrs)'],['senior','Senior']];
WS.iv={id:'iv',letter:'I',name:'Interview Prep',tabs:IVTABS,of:{ivlive:'ivl'},you:'ivs',home:'iv',search:['ivfind','Search topics and questions'],crumb:()=>ivCrumb(),
 focus:v=>v==='ivlive'&&!!activeInterview,wide:v=>v==='ivl'&&IX.get(arg)?.k==='topic'||v==='ivp'&&!!arg,
 bad:()=>!!IV&&((view==='ivl'||view==='ivq')&&arg!=null&&!IX.has(arg)||view==='ivp'&&arg!=null&&!IX.has('proj:'+arg))};

// ---- content
let IV=null,ivErr='';const IX=new Map(),IVTOP=[],IVQS=new Map();
// scopes: subject id, "subject:section", topic id, "proj:<id>"; each {k,n,s,x?,t?,topics}
function ivIndex(j){IV=j;IX.clear();IVTOP.length=0;IVQS.clear();
 for(const s of j.subjects){const T=s.sections.flatMap(x=>x.topics);IX.set(s.id,{k:'subject',n:s,s,topics:T});
  for(const x of s.sections){IX.set(s.id+':'+x.id,{k:'section',n:x,s,x,topics:x.topics});for(const t of x.topics){IX.set(t.id,{k:'topic',n:t,s,x,t,topics:[t]});IVTOP.push(t)}}}
 for(const p of j.projects)IX.set('proj:'+p.id,{k:'project',n:p,topics:p.related.map(id=>IX.get(id)?.t).filter(Boolean)});
 for(const q of j.q)(IVQS.get(q.t)??IVQS.set(q.t,[]).get(q.t)).push(q)}
const ivFetch=(url,json)=>fetch(url).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return json?r.json():r.text()});
const IVC=new Map(); // url -> promise, so a page or answer file is fetched once
const ivGet=(url,json)=>IVC.get(url)||(IVC.set(url,ivFetch(url,json).catch(e=>{IVC.delete(url);throw e})),IVC.get(url));
function ivLoad(){if(IV)return true;if(!ivLoad.p){ivErr='';ivLoad.p=ivFetch('iv/index.json',1).then(j=>{ivIndex(j);ivSync();if(isInterviewView())render()})
 .catch(()=>{ivErr=location.protocol==='file:'?'Interview Prep reads its lessons from the hosted app. Open the app online, or serve this folder over http.':'Could not load the interview lessons. Check your connection and try again.';ivLoad.p=null;if(isInterviewView())render()})}return false}
const ivWait=()=>ivErr?`<div class="card stack"><h2>Interview Prep</h2><p>${esc(ivErr)}</p><div>${btn('Try again','ivretry','','p')}</div></div>`:`<div class="stack" aria-busy="true"><h1>Interview Prep</h1><p class="mut">Loading lessons…</p></div>`;
const ivTopics=s=>(IX.get(s)?.topics)||IVTOP,ivQs=s=>ivTopics(s).flatMap(t=>IVQS.get(t.id)||[]);
const ivName=s=>s?.startsWith('role:')?'Mixed '+(ROLES.find(r=>'role:'+r[0]===s)?.[1]||'')+' round':IX.get(s)?.n.title||'';
const ivReal=t=>t.page&&!t.page.draft; // a full page (not Codex's short draft)

// ---- progress, on this device (synced as its own document when the app key is in)
// done[id] and star[key]: +time on, -time off (newest wins when syncing, like HTET); srs[qid]: {b: box 0-5, d: due time, t: last rated, n: times rated}
// mocks: finished live or typed interviews with their debrief; days[date]: activity count for the streak; last: continue reading
const IVK='ivprep',IS=(()=>{let o={};try{o=JSON.parse(localStorage.getItem(IVK))||{}}catch(e){}
 for(const k of['done','star','srs','days','del'])if(!o[k]||typeof o[k]!=='object'||Array.isArray(o[k]))o[k]={};if(!Array.isArray(o.mocks))o.mocks=[];if(!Number.isFinite(o.cleared))o.cleared=0;
 try{const c=JSON.parse(localStorage.getItem('interview-prep-v1')||'{}');if(Array.isArray(c.studied))for(const id of c.studied)o.done[id]??=Date.now()}catch(e){} // Codex draft's key
 return o})();
let ivSaveFail=false;
function ivSave(){try{localStorage.setItem(IVK,JSON.stringify(IS));ivSaveFail=false}catch(e){ivSaveFail=true}if(typeof ivSyncSoon==='function')ivSyncSoon()}
// cloud sync (api/sync.js, document 'iv'): the same key as HTET; rules in merge.js; transcripts stay on this device
let ivSyncT=0,ivSyncing=false,ivSyncMsg='';
function ivSyncSoon(){clearTimeout(ivSyncT);ivSyncT=setTimeout(ivSync,2500)}
async function ivSync(){if(!U.key||!location.protocol.startsWith('http')||ivSyncing)return;ivSyncing=true;const was=JSON.stringify([IS.done,IS.star,IS.srs,IS.mocks.map(m=>m.id)]);
 try{const r=await fetch('/api/sync',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+U.key},
   body:JSON.stringify({ws:'iv',cleared:IS.cleared,done:IS.done,star:IS.star,del:IS.del,srs:IS.srs,days:IS.days,mocks:IS.mocks.map(({transcript,...m})=>m)})}),o=await r.json().catch(()=>({}));
  if(!r.ok||!Array.isArray(o.mocks))throw Error(o.error||'Server error '+r.status);
  Object.assign(IS,ivMergeRules.merge(IS,o)); // the device's copy first: keeps changes made while this was in flight, and its transcripts
  try{localStorage.setItem(IVK,JSON.stringify(IS))}catch(e){}ivSyncMsg='Last synced '+new Date().toLocaleTimeString()}
 catch(e){ivSyncMsg='Not synced: '+e.message}
 ivSyncing=false;if(isInterviewView()&&view!=='ivlive'&&was!==JSON.stringify([IS.done,IS.star,IS.srs,IS.mocks.map(m=>m.id)]))render()}
const ivDone=id=>(IS.done[id]||0)>0,ivStarred=k=>(IS.star[k]||0)>0;
const ivToday=()=>{const d=new Date().toDateString();IS.days[d]=(IS.days[d]||0)+1};
const ivStreak=()=>C.streak(new Set(Object.keys(IS.days)),Date.now());
const ivTick=(id,l)=>`<button type="button" class="tick" data-act="ivdone" data-v="${esc(id)}" aria-pressed="${ivDone(id)}" aria-label="${ivDone(id)?'Studied':'Mark studied'}: ${esc(l)}">${ivDone(id)?'✓':''}</button>`;
const ivStar=k=>`<button type="button" class="ib star" data-act="ivstar" data-v="${esc(k)}" aria-pressed="${ivStarred(k)}" aria-label="Star" title="Star">${icon('star')}</button>`;
// Explain-with-AI and Live-interview icon buttons for any scope (subject, section, topic, "topic#section", question, project)
const ivIcons=(scope,label='')=>`<button type="button" class="ib" data-act="ivai" data-v="${esc(scope)}" aria-label="Explain with AI${label?': '+esc(label):''}" title="Explain with AI">${icon('spark')}</button><button type="button" class="ib" data-act="ivlive" data-v="${esc(scope)}" aria-label="Live interview${label?' on '+esc(label):''}" title="Live AI interview">${icon('mic')}</button>`;
const ivActions=(scope,more='')=>`<div class="row tools">${btn(icon('spark')+'Explain with AI','ivai',scope,'l s')}${btn(icon('mic')+'Live AI interview','ivlive',scope,'p s')}${more}</div>`;
const ivTag=(t,c='')=>`<span class="tag ${c}">${t}</span>`;
const ivEmpty=(t,b='')=>`<div class="card stack ivempty"><p class="mut">${t}</p>${b?`<div>${b}</div>`:''}</div>`;
const ivHead=(t,sub='',back='')=>`<div class="stack ivhead">${back}<div><h1 tabindex="-1">${esc(t)}</h1>${sub?`<p class="mut">${sub}</p>`:''}</div></div>`;
// header title and the page above (see crumb_ in htet/src/app.js)
const ivCrumb=()=>{const T=['Today','iv'],x=IV&&arg!=null&&IX.get(view==='ivp'?'proj:'+arg:arg);
 if(view==='iv')return{t:'Interview Prep'};
 if(view==='ivlive'){const s=String(arg||'role:mix'),q=IV&&s.startsWith('q:')&&IV.q.find(q=>q.id===s.slice(2)),y=IV&&IX.get(q?q.t:s);return{t:'Live interview',b:!y?T:y.k==='project'?[y.n.title,'ivp',s.slice(5)]:[y.n.title,'ivl',q?q.t:s]}}
 if(x&&view==='ivl')return{t:x.k==='topic'?x.t.title:x.s.title,b:x.k==='topic'?[x.s.title,'ivl',x.s.id]:['Learn','ivl']};
 if(x&&view==='ivp')return{t:x.n.title,b:['My projects','ivp']};
 return{t:{ivl:'Learn',ivq:'Questions',ivp:'My projects',ivg:'Progress',ivs:'Settings'}[view]||'Interview Prep',b:view==='ivq'&&arg!=null?['Questions','ivq']:T}};

// ---- launch: HTET, Interview, or ask once per app launch (sessionStorage lasts while the tab or installed app stays open)
const startupOptions=[['htet','HTET'],['interview','Interview Prep'],['ask','Ask every time']];
function startWorkspace(){
 if(view==='interview'){const[p,id]=String(arg||'').split('/');view={learn:'ivl',questions:'ivq',projects:'ivp',progress:'ivg',settings:'ivs',live:'ivlive'}[p]||'iv';arg=id||null} // Codex's links
 if(!location.hash){const w=U.workspace,seen=sessionStorage.getItem('ws');arg=null;
  view=w==='interview'?'iv':w==='ask'?(seen==='iv'?'iv':seen==='htet'?'today':'chooser'):'today'}
 if(isInterviewView())ivLoad();render();if(fromSyncSetup||!isInterviewView())sync()}
addEventListener('hashchange',()=>{if(location.hash.startsWith('#setup=')){location.reload();return}
 closeSide();leaveInterview();clearInterval(tick);tick=null;readAppRoute();startWorkspace();scrollTo(0,0)});
function switchWorkspace(w,remember){if($('#dlg').open)$('#dlg').close();sessionStorage.setItem('ws',w==='interview'?'iv':'htet');
 if(remember){U.workspace=w;saveUI()}
 if(w==='interview'){ivLoad();go('iv')}else{go('today');sync()}$('#app h1')?.focus({preventScroll:true})}
function startupSettings(){const c=startupOptions.some(([id])=>id===U.workspace)?U.workspace:'htet';
 return `<section class="card stack"><h2>Study workspace</h2>${select('workspace','Open on launch',startupOptions,c)}<p class="sm mut">Tap the ${isInterviewView()?'I':'H'} logo at any time to switch.</p>
 <div class="row">${btn('Open HTET','wsgo','htet','l')}${btn('Open Interview Prep','wsgo','interview','l')}</div></section>`}
SEL.workspace=c=>{if(startupOptions.some(([id])=>id===c)){U.workspace=c;saveUI();render()}};
const wsCards=()=>`<div class="wsgrid"><button type="button" class="card wscard" data-act="wspick" data-v="htet"><span class="logo">H</span><span class="stack" style="gap:4px"><b>HTET Prep</b><span class="sm mut">PGT Computer Science: mocks, notes and past papers.</span></span>${icon('go')}</button>
<button type="button" class="card wscard iv" data-act="wspick" data-v="interview"><span class="logo">I</span><span class="stack" style="gap:4px"><b>Interview Prep</b><span class="sm mut">AI, backend, full-stack and cloud interviews: lessons, questions, live mocks.</span></span>${icon('go')}</button></div>`;
V.chooser=()=>`<main class="chooser stack"><div><p class="eyebrow">Welcome back</p><h1 tabindex="-1">What are you studying today?</h1></div>${wsCards()}
<label class="row chk"><input type="checkbox" id="wsrem"> Remember my choice <span class="sm mut">(change it later in Settings)</span></label></main>`;

// ---- Today
V.iv=()=>{if(!ivLoad())return ivWait();const role=U.ivrole||'',T=IVTOP.filter(t=>!role||t.roles.includes(role)),done=T.filter(t=>ivDone(t.id)).length,due=ivDue().length,st=ivStreak(),
 next=T.find(t=>ivReal(t)&&!ivDone(t.id))||T.find(t=>!ivDone(t.id)),M=IS.mocks.slice(-12);
 return `<div class="today"><p class="eyebrow rise">Interview Prep · ${esc(LEVELS.find(l=>l[0]===(U.ivlevel||'mid'))[1])}${role?' · '+esc(ROLES.find(r=>r[0]===role)[1]):''}</p>
<div class="kpis rise" style="--i:1">${kpi('fire','Streak',st+' day'+(st===1?'':'s'))}${kpi('ok','Topics studied',done+' of '+T.length)}${kpi('mock','Due reviews',due)}${kpi('mic','Mock interviews',IS.mocks.length)}</div>
${pick('chips','ivrole',[['','All roles'],...ROLES],role,'Target role')}
${ivCont()}
${due?`<button type="button" class="next rise" style="--i:2" data-act="ivgo" data-v="ivq/due"><div><p class="sm mut">Spaced review</p><h3>${due} question${due===1?'':'s'} due today</h3><p class="sm mut">Answer out loud, then rate yourself. Weak ones come back sooner.</p></div><span class="go">${icon('go')}</span></button>`:''}
${next?`<button type="button" class="next rise" style="--i:3" data-act="ivgo" data-v="ivl/${next.id}"><div><p class="sm mut">Up next, ${esc(IX.get(next.id).s.title)}</p><h3>${esc(next.title)}</h3><p class="sm mut">${esc(next.intro)}</p></div><span class="go">${icon('go')}</span></button>`:''}
<section class="card ivmock rise" style="--i:4"><div class="grow"><h3>Live mock interview</h3><p class="sm mut">A ${role?esc(ROLES.find(r=>r[0]===role)[1])+' ':''}round with Gemini by voice: questions across your topics, follow-ups, then a scored debrief.</p></div><div class="row">${btn(icon('mic')+'Start a mock','ivlive',role?'role:'+role:'role:mix','p')}${btn('Text mock','ivlivetext',role?'role:'+role:'role:mix','l')}</div></section>
${M.length>1?`<section class="card stack"><h2>Mock scores</h2><figure class="ch" data-type="line" data-y="Score (out of 5)" data-x="Mock"><pre>x: ${M.map((m,i)=>i+1).join(', ')}\nOverall: ${M.map(m=>m.score??'').join(', ')}</pre><figcaption>Your last ${M.length} mocks.</figcaption></figure></section>`:''}
${aiOn()?`<section class="card row"><div class="grow"><h3>Today's plan</h3><p class="sm mut">AI plans an hour from your weak topics, due reviews and target role.</p></div>${btn("Make today's plan",'ivplan','','p')}</section>`:''}</div>`};
A.iv=()=>{const a=$('#app main');if(a&&typeof mountCharts==='function')mountCharts(a)};
IC.fire=IC.fire||'<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1.2-3.6 2.5-4.6.2 1.6 1 2.6 2 3.1C11 9 11.5 6 12 3z"/>';
const ivCont=()=>{const l=IS.last,t=l&&IX.get(l.t);return t?`<button type="button" class="next cont rise" style="--i:2" data-act="ivcont"><div><p class="sm mut">Continue reading, ${esc(t.s?.title||'Projects')}</p><h3>${esc(t.n.title)}</h3><p class="sm mut">${l.h?`Section ${two(l.s)}: ${esc(l.h)}`:'Pick up where you left off.'}</p></div><span class="go">${icon('go')}</span></button>`:''};

// ---- Progress
V.ivg=()=>{if(!ivLoad())return ivWait();const now=Date.now(),R=Object.values(IS.srs),bk=[0,0,0,0];
 for(const q of IV.q){const r=IS.srs[q.id];bk[!r?0:r.b<=1?1:r.b<=3?2:3]++}
 const W=ivWeak();
 return `<div class="stack">${ivHead('Progress','Saved on this device'+(U.key?' and synced with your app key.':'.'))}
<div class="kpis">${kpi('ok','Topics studied',IVTOP.filter(t=>ivDone(t.id)).length+' of '+IVTOP.length)}${kpi('mock','Questions rated',R.length)}${kpi('star','Mastered',bk[3])}${kpi('mic','Mocks',IS.mocks.length)}</div>
<section class="card stack"><h2>Question confidence</h2><div class="ivstack" role="img" aria-label="${bk[0]} new, ${bk[1]} learning, ${bk[2]} reviewing, ${bk[3]} mastered">${bk.map((n,i)=>n?`<i class="ivb${i}" style="flex:${n}"></i>`:'').join('')}</div>
<div class="row sm">${['New','Learning','Reviewing','Mastered'].map((l,i)=>`<span class="row" style="gap:6px"><i class="dot ivb${i}"></i>${l} <b class="num">${bk[i]}</b></span>`).join('')}</div></section>
<section class="card stack"><h2>By subject</h2>${IV.subjects.map(s=>{const T=IX.get(s.id).topics,d=T.filter(t=>ivDone(t.id)).length;return `<div class="ivsrow"><button type="button" class="lnk" data-act="ivgo" data-v="ivl/${s.id}">${esc(s.title)}</button>${bar(100*d/T.length)}<span class="sm mut num">${d}/${T.length}</span></div>`}).join('')}</section>
${W.length?`<section class="card stack"><h2>Weakest in mocks</h2>${W.map(([id,sc])=>`<div class="li"><span class="grow"><button type="button" class="lnk" data-act="ivgo" data-v="ivl/${id}">${esc(IX.get(id).n.title)}</button><span class="sm mut"> · average ${sc.toFixed(1)} of 5</span></span>${ivIcons(id,IX.get(id).n.title)}</div>`).join('')}</section>`:''}
<section class="stack"><h2>Mock interviews</h2>${IS.mocks.length?[...IS.mocks].reverse().map(ivMockCard).join(''):ivEmpty('Finished mock interviews and their debriefs appear here.',btn(icon('mic')+'Start a mock','ivlive','role:'+(U.ivrole||'mix'),'p'))}</section></div>`};
// average question score per topic across mocks, weakest first (at most 5, at least 2 answers each)
function ivWeak(){const m={};for(const k of IS.mocks)for(const it of k.items||[])if(it.topic&&IX.has(it.topic)&&it.score)(m[it.topic]??=[]).push(it.score);
 return Object.entries(m).filter(([,v])=>v.length>=2).map(([k,v])=>[k,v.reduce((a,b)=>a+b,0)/v.length]).filter(x=>x[1]<3.5).sort((a,b)=>a[1]-b[1]).slice(0,5)}
const ivMockCard=m=>`<details class="card ivmk"><summary><span class="grow"><b>${esc(ivName(m.scope)||'Mock interview')}</b><span class="sm mut"> · ${esc(new Date(m.date).toLocaleDateString(undefined,{day:'numeric',month:'short'}))} · ${esc(m.round||'')}${m.mins?' · '+m.mins+' min':''}</span></span>${m.score!=null?`<span class="ivscore num">${(+m.score).toFixed(1)}</span>`:''}</summary><div class="body stack">${ivDebrief(m)}<div>${btn('Delete','ivmockdel',m.id,'l s')}</div></div></details>`;

// ---- Settings
V.ivs=()=>`<div class="stack">${ivHead('Settings')}${startupSettings()}
<section class="card stack"><h2>Your target</h2>${select('ivrole','Role',[['','All roles'],...ROLES],U.ivrole||'')}${select('ivlevel','Level for questions and mocks',LEVELS,U.ivlevel||'mid')}${select('ivvoice','Interviewer voice',IVVOICES.map(v=>[v,v]),U.ivvoice||'Zephyr')}</section>
<section class="card stack"><h2>Appearance</h2>${select('theme','Theme',[['auto','Same as this device'],['light','Light'],['dark','Dark']],U.theme)}</section>
<section class="card stack"><h2>App key</h2><p class="sm mut">The same key as HTET. It turns on Gemini (explanations, grading, live mocks) and syncs interview progress. Typed text and live microphone audio go to Google.</p>
<label class="fld">App key<input type="password" autocomplete="off" class="inp" id="ivkey" value="${esc(U.key||'')}"></label><div>${btn('Save app key','ivkey','','p')}</div><p class="sm mut" id="ivkeyst" role="status"></p></section>
<section class="card stack"><h2>Offline</h2><p class="sm mut">Pages you open are kept for offline use. Download everything now (about ${IV?Math.max(1,Math.round(IVTOP.reduce((s,t)=>s+(t.page?.kb||0),0)/1024*10)/10):'a few'} MB) to study without a connection.</p><div>${btn('Download all lessons','ivoffline','','l')}</div><p class="sm mut" id="ivoff" role="status"></p></section>
<section class="card stack"><h2>Your data</h2><p class="sm mut">${Object.keys(IS.srs).length} rated questions, ${IS.mocks.length} mocks, ${IVTOP.filter(t=>ivDone(t.id)).length} studied topics.${ivSaveFail?' This browser could not save the last change.':''}</p>${U.key?`<p class="sm mut" role="status">${esc(ivSyncMsg||'Synced across your devices with your app key.')}</p>`:''}<div>${btn('Clear interview progress','ivclear','','l')}</div></section></div>`;
SEL.ivrole=v=>{U.ivrole=v;saveUI();render()};SEL.ivlevel=v=>{U.ivlevel=v;saveUI()};SEL.ivvoice=v=>{U.ivvoice=v;saveUI()};

Object.assign(act,{
 ivgo(p){const[v,...a]=p.split('/');go(v,a.length?a.join('/'):null);$('#app h1')?.focus({preventScroll:true})},
 ivretry(){ivErr='';ivLoad();render()},
 ivrole(v){U.ivrole=v;saveUI();render()},
 wsgo(w){switchWorkspace(w)},
 wspick(w){switchWorkspace(w,!!$('#wsrem')?.checked)},
 // logo: switch workspace sheet
 wsmenu(){sheet(`<h2 style="margin-bottom:6px">Switch workspace</h2><p class="sm mut" style="margin-bottom:16px">You are in ${isInterviewView()?'Interview Prep':'HTET Prep'}.</p>${wsCards()}<div style="margin-top:16px">${select('workspace','Open on launch',startupOptions,startupOptions.some(([id])=>id===U.workspace)?U.workspace:'htet')}</div>`)},
 ivdone(id){IS.done[id]=ivDone(id)?-Date.now():Date.now();if(ivDone(id))ivToday();ivSave();document.querySelectorAll(`[data-act=ivdone][data-v="${id}"]`).forEach(b=>{b.setAttribute('aria-pressed',ivDone(id));b.textContent=ivDone(id)?'✓':''})},
 ivstar(k){IS.star[k]=ivStarred(k)?-Date.now():Date.now();ivSave();document.querySelectorAll(`[data-act=ivstar][data-v="${k}"]`).forEach(b=>b.setAttribute('aria-pressed',ivStarred(k)))},
 ivcont(){ivJump=IS.last.s;const id=IS.last.t;id.startsWith('proj:')?go('ivp',id.slice(5)):go('ivl',id)},
 ivkey(){U.key=$('#ivkey').value.trim();saveUI();$('#ivkeyst').textContent=U.key?'App key saved on this device.':'App key cleared.';if(U.key)ivSyncSoon()},
 async ivoffline(){const o=$('#ivoff'),L=[...IVTOP.filter(t=>t.page).map(t=>'iv/notes/'+t.id+'.html'),...IV.subjects.map(s=>'iv/q/'+s.id+'.json'),...IV.projects.filter(p=>p.page).map(p=>'iv/projects/'+p.id+'.html')];let n=0,bad=0;
  for(const u of L){try{await ivGet(u,u.endsWith('.json'))}catch(e){bad++}n++;if(o)o.textContent=`Downloaded ${n} of ${L.length}${bad?`, ${bad} failed`:''}…`}
  if(o)o.textContent=bad?`${bad} of ${L.length} files failed. Try again when online.`:`All ${L.length} lessons and answer files are on this device.`},
 async ivclear(){if(await ask('Clear all interview progress? With an app key saved, your other devices are cleared too.',[['Clear','p'],['Cancel']])!==0)return;
  for(const k of['done','star','srs','days'])IS[k]={};IS.mocks=[];IS.cleared=Date.now();delete IS.last;ivSave();render()},
 async ivmockdel(id){if(await ask('Delete this mock interview and its debrief?',[['Delete','p'],['Cancel']])!==0)return;IS.mocks=IS.mocks.filter(m=>m.id!==id);IS.del[id]=Date.now();ivSave();render()},
 ivplan(){const role=U.ivrole,T=IVTOP.filter(t=>!role||t.roles.includes(role));
  const ctx=`Target: ${role?ROLES.find(r=>r[0]===role)[1]:'AI, backend, full-stack and cloud'} roles, ${U.ivlevel||'mid'} level.\nStudied: ${T.filter(t=>ivDone(t.id)).map(t=>t.title).slice(0,40).join('; ')||'nothing yet'}.\nNot studied (full pages first): ${T.filter(t=>!ivDone(t.id)).sort((a,b)=>ivReal(b)-ivReal(a)).map(t=>t.title).slice(0,30).join('; ')}.\nDue reviews: ${ivDue().length}.\nWeak in mocks: ${ivWeak().map(([id,s])=>IX.get(id).n.title+' '+s.toFixed(1)).join('; ')||'no mocks yet'}.`;
  ivPanel('Today\'s plan','','role:'+(role||'mix'));ivAsk('iv-plan','role:'+(role||'mix'),ctx,'Plan my next hour')}
});
