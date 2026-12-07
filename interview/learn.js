// Interview Learn: subjects, a subject's sections and topics, topic lessons, project write-ups, search and the AI panel.
// Lessons are interview/notes/<id>.html (spec: interview/spec.md); they mount like HTET notes (noteSecs, diagrams, charts, widgets, tables).
const IVOPEN={};let ivJump=null;
V.ivl=()=>{if(!ivLoad())return ivWait();const x=arg!=null&&IX.get(arg);return !x?ivLearnHome():x.k==='topic'?ivTopic(x):ivSubject(x)};
const ivRole=t=>!U.ivrole||t.roles.includes(U.ivrole);
function ivLearnHome(){const S=IV.subjects.filter(s=>IX.get(s.id).topics.some(ivRole)),full=IVTOP.filter(ivReal).length;
 return `<div class="stack">${ivHead('Learn',`${IV.subjects.length} subjects and ${IVTOP.length} topics for AI, backend, full-stack and cloud roles. ${full} full lessons so far; the rest open as short drafts with questions and AI.`)}
${pick('chips','ivrole',[['','All roles'],...ROLES],U.ivrole||'','Target role')}${ivCont()}
<div class="mods">${S.map(s=>{const T=IX.get(s.id).topics.filter(ivRole),d=T.filter(t=>ivDone(t.id)).length,f=T.filter(ivReal).length,nq=T.reduce((n,t)=>n+(IVQS.get(t.id)?.length||0),0);
 return `<button type="button" class="mod" data-act="ivgo" data-v="ivl/${s.id}"><span class="ph">${icon(IC[s.icon]?s.icon:'book')}</span><span class="mb"><b>${esc(s.title)}</b><span class="sm mut">${T.length} topics, ${nq} questions${f<T.length?`, ${f} full lessons`:''}</span>${bar(100*d/T.length)}<span class="sm mut num">${d} of ${T.length} studied</span></span></button>`}).join('')}</div>
<div class="grid"><button type="button" class="card paper tint" data-act="ivgo" data-v="ivp"><b>My projects</b><span class="sm">Your real projects as interview stories: pitch, design, numbers and follow-ups.</span></button><button type="button" class="card paper tint" data-act="ivgo" data-v="ivl/system-design"><b>The design interview</b><span class="sm">A 45-minute plan for any HLD round, then 12 worked cases.</span></button><button type="button" class="card paper tint" data-act="ivgo" data-v="ivq"><b>Question bank</b><span class="sm">${IV.q.length} questions with model answers and spaced review.</span></button></div></div>`}
const ivRow=t=>{const n=IVQS.get(t.id)?.length||0;return `<div class="trow"><span class="th">${icon(ivReal(t)?'book':'info')}</span><div class="grow"><button type="button" class="lnk" data-act="ivgo" data-v="ivl/${t.id}">${esc(t.title)}</button><p class="sm mut">${esc(t.intro)}</p><p class="sm mut num">${n} question${n===1?'':'s'}${t.page?`, ${t.page.min} min`:''}${ivReal(t)?'':t.page?', short draft':', lesson coming'}</p></div>${ivTick(t.id,t.title)}</div>`};
function ivSubject(x){const s=x.s,T=x.topics,d=T.filter(t=>ivDone(t.id)).length,nq=T.reduce((n,t)=>n+(IVQS.get(t.id)?.length||0),0),open=x.k==='section'?x.x.id:null;
 return `<div class="topic">${ivBack('Learn','ivl')}<h1 tabindex="-1">${esc(s.title)}</h1><p class="mut">${esc(s.intro)}</p>
<div class="kpis">${kpi('grid','Topics',T.length)}${kpi('ok','Studied',d+' of '+T.length)}${kpi('mock','Questions',nq)}</div>
${ivActions(s.id,btn('Questions','ivgo','ivq/'+s.id,'l s'))}<hr class="dash">
<div class="secs">${s.sections.map((y,i)=>`<details class="sec" id="s${i}" ${open==null||open===y.id?'open':''}><summary>${icon('dn')}<span class="no">${two(i)}</span><h2 class="grow">${esc(y.title)}</h2><span class="sm mut num">${y.topics.filter(t=>ivDone(t.id)).length}/${y.topics.length}</span><span class="sa">${ivIcons(s.id+':'+y.id,y.title)}</span></summary><div class="body">${y.topics.map(ivRow).join('')}</div></details>`).join('')}</div></div>`}
function ivTopic(x){const t=x.t,Q=IVQS.get(t.id)||[],p=t.page,i=IVTOP.indexOf(t),next=IVTOP[i+1],P=IV.projects.filter(r=>r.related.includes(t.id));
 return `<div class="topic">${ivBack(x.s.title,'ivl',x.s.id)}
<div class="row bet" style="flex-wrap:nowrap;align-items:flex-start"><h1 class="grow" tabindex="-1">${esc(t.title)}</h1>${ivTick(t.id,t.title)}</div><p class="mut">${esc(t.intro)}</p>
<div class="kpis">${kpi('mock','Questions',Q.length)}${p?kpi('grid','Sections',p.secs.length)+kpi('clock','Read time',p.min+' min'):''}</div>
${p&&p.draft?`<p class="sm ivnote">${icon('info')}<span>A short draft lesson. The full lesson (diagrams, code, design and trade-offs) is being written. Questions, Explain with AI and live interviews already work.</span></p>`:''}
<hr class="dash">${ivActions(t.id,btn(icon('copy')+'Copy','ivcopy',t.id,'l s'))}
${p?`<div class="row bet"><span class="sm mut">Tap a section to open it</span>${btn('Expand all','ivsecall','','l s')}</div>`:''}
<article class="notes">${p?'<p class="mut" aria-busy="true">Loading the lesson…</p>':'<p class="mut">This lesson is coming. Practise its questions and ask AI meanwhile.</p>'}</article>
${Q.length?`<section class="stack ivqs" id="ivqs"><div class="row bet"><h2>Interview questions <span class="mut num">${Q.length}</span></h2>${btn(icon('mic')+'Practise aloud','ivlive',t.id,'l s')}</div>${Q.map(q=>ivQCard(q,1)).join('')}</section>`:''}
${P.length?`<section class="card stack"><h2>In my projects</h2>${P.map(r=>`<div class="li"><span class="grow"><button type="button" class="lnk" data-act="ivgo" data-v="ivp/${r.id}">${esc(r.title)}</button><span class="sm mut"> · ${esc(r.org)}</span></span></div>`).join('')}</section>`:''}
<div class="row">${next?btn('Next: '+esc(next.title),'ivgo','ivl/'+next.id,'p'):''}${btn(icon('back')+esc(x.s.title),'ivgo','ivl/'+x.s.id,'l')}</div></div>`}
A.ivl=()=>{const x=IV&&IX.get(arg);
 // subject page: the section icon buttons must not open or close their section
 document.querySelectorAll('.secs .sa').forEach(s=>s.onclick=e=>e.preventDefault());
 if(x?.k==='section')$('#s'+x.s.sections.indexOf(x.x))?.scrollIntoView({block:'start'});
 if(x?.k==='topic'&&x.t.page)ivLesson('iv/notes/'+x.t.id+'.html',x.t.id)};
// fetch a lesson or project page into .notes and lay it out; key: topic id or "proj:<id>"
async function ivLesson(url,key){const a=$('.notes');let h;try{h=await ivGet(url)}catch(e){if(a?.isConnected)a.innerHTML=`<p class="mut">Could not load this lesson. ${btn('Try again','ivreload','','l s')}</p>`;return}
 if(!a?.isConnected||ivKey()!==key)return;a.innerHTML=h;ivMount(a,key)}
const ivKey=()=>view==='ivp'?'proj:'+arg:arg;
const IVLANG={py:'Python',js:'JavaScript',ts:'TypeScript',sql:'SQL',sh:'Shell',yaml:'YAML',json:'JSON',go:'Go',java:'Java',lua:'Lua',txt:'Text'};
function ivMount(a,key){const o=IVOPEN[key]||=new Set([0]),j=ivJump;ivJump=null;if(j!=null)o.add(j);
 if(IS.last?.t!==key){IS.last={t:key,s:0,h:a.querySelector('h2')?.textContent||''};ivSave()}
 a.querySelectorAll('a[data-topic],a[data-proj]').forEach(l=>{l.href='#'+(l.dataset.topic?'ivl/'+l.dataset.topic:'ivp/'+l.dataset.proj);l.classList.add('lnk')});
 a.querySelectorAll('a[href^="http"]').forEach(l=>{l.target='_blank';l.rel='noopener noreferrer'});
 // code: a bar above the block with its language and a copy button, so the button never covers code
 a.querySelectorAll('pre>code').forEach(c=>{const p=c.parentElement;if(p.closest('figure,.ivcb'))return;const lang=IVLANG[(c.className.match(/\b(?:language-)?(\w+)/)||[])[1]]||'Code',w=document.createElement('div');w.className='ivcb';p.before(w);
  w.innerHTML=`<div class="ivch"><span>${lang}</span><button type="button" class="ib ivcp" aria-label="Copy ${lang} code" title="Copy">${icon('copy')}</button></div>`;w.append(p);p.classList.add('ivcode');
  const b=w.querySelector('.ivcp');b.onclick=()=>{copy(c.textContent);b.classList.add('on');setTimeout(()=>b.classList.remove('on'),1200)}});
 mountDiagrams(a);if(typeof mountCharts==='function')mountCharts(a);mountViz(a);wrapNoteTables(a);
 const hs=a.querySelectorAll(':scope>h2');if(hs.length<2)return;
 noteSecs(a,{open:o,toggled:ivSecLbl,read:(i,h)=>{IS.last={t:key,s:i,h:h.textContent};ivSave()},tools:(i,h)=>ivStar('s:'+key+':'+i)+ivIcons(key+'#'+i,h.textContent)});
 a.querySelectorAll('.sec').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)mountDiagrams(d)})); // diagrams in a closed section measure 0 wide: redraw on open
 ivSecLbl();if(j!=null)setTimeout(()=>$('#s'+j)?.scrollIntoView({block:'start'}))}
const ivSecLbl=()=>{const b=$('[data-act=ivsecall]');if(b)b.textContent=[...document.querySelectorAll('.notes .sec')].every(d=>d.open)?'Collapse all':'Expand all'};

// ---- projects
V.ivp=()=>{if(!ivLoad())return ivWait();const p=arg&&IV.projects.find(r=>r.id===arg);
 if(!p)return `<div class="stack">${ivHead('My projects','Your own work, told the way interviewers want it: a 60-second pitch, the design, the numbers, the trade-offs and the follow-ups. Practise each with a live project deep-dive.')}
<div class="ivprojs">${IV.projects.map(r=>`<div class="card ivproj"><div class="grow"><p class="sm mut">${esc(r.org)}</p><h3><button type="button" class="lnk" data-act="ivgo" data-v="ivp/${r.id}">${esc(r.title)}</button></h3><div class="row ivqt">${r.related.slice(0,5).map(id=>ivTag(esc(IX.get(id).n.title))).join('')}</div></div><div class="row">${btn('Read','ivgo','ivp/'+r.id,'l s')}${btn(icon('mic')+'Deep-dive','ivlive','proj:'+r.id,'p s')}</div></div>`).join('')}</div></div>`;
 return `<div class="topic">${ivBack('My projects','ivp')}<p class="sm mut">${esc(p.org)}</p><h1 tabindex="-1">${esc(p.title)}</h1>
${p.page?`<div class="kpis">${kpi('grid','Sections',p.page.secs.length)}${kpi('clock','Read time',p.page.min+' min')}</div>`:''}
<hr class="dash">${ivActions('proj:'+p.id)}${p.page?`<div class="row bet"><span class="sm mut">Tap a section to open it</span>${btn('Expand all','ivsecall','','l s')}</div>`:''}
<article class="notes">${p.page?'<p class="mut" aria-busy="true">Loading…</p>':'<p class="mut">The write-up for this project is coming. You can already run a live deep-dive on it.</p>'}</article>
<section class="card stack"><h2>Topics this project shows</h2><div class="row">${p.related.map(id=>btn(esc(IX.get(id).n.title),'ivgo','ivl/'+id,'l s')).join('')}</div></section></div>`};
A.ivp=()=>{const p=IV&&arg&&IV.projects.find(r=>r.id===arg);if(p?.page)ivLesson('iv/projects/'+p.id+'.html','proj:'+p.id)};

// ---- search: topic titles, intros and section headings, then questions
act.ivfind=()=>{if(!IV)return;sheet(`<div class="row" style="flex-wrap:nowrap"><input class="inp grow" id="ivfq" type="search" placeholder="Search topics and questions" autocomplete="off" enterkeyhint="search"><button type="button" class="ib" data-close aria-label="Close">${icon('x')}</button></div><div id="ivfr" class="stack" style="margin-top:14px"><p class="sm mut">Try “idempotency”, “HNSW”, “barge-in” or “rate limit”.</p></div>`);
 const q=$('#ivfq');q.focus();q.oninput=()=>{const w=q.value.toLowerCase().trim().split(/\s+/).filter(Boolean),hit=s=>w.every(x=>s.toLowerCase().includes(x));
  if(!w.length)return;const T=IVTOP.filter(t=>hit([t.title,t.intro,...(IV.heads[t.id]||[])].join(' '))).slice(0,12),Q=IV.q.filter(x=>hit(x.q)).slice(0,20);
  $('#ivfr').innerHTML=(T.length?`<h3>Topics</h3>${T.map(t=>`<button type="button" class="li lnk" data-act="ivfgo" data-v="ivl/${t.id}">${esc(t.title)}<span class="sm mut"> · ${esc(IX.get(t.id).s.title)}</span></button>`).join('')}`:'')+(Q.length?`<h3>Questions</h3>${Q.map(x=>`<button type="button" class="li lnk" data-act="ivfgo" data-v="ivl/${x.t}">${esc(x.q)}<span class="sm mut"> · ${esc(IX.get(x.t).n.title)}</span></button>`).join('')}`:'')||'<p class="sm mut">Nothing found.</p>'}};
act.ivfgo=v=>{$('#dlg').close();act.ivgo(v);if(v.startsWith('ivl/'))setTimeout(()=>$('#ivqs')?.scrollIntoView({block:'start'}),400)};
addEventListener('keydown',e=>{if(isInterviewView()&&IV&&(((e.metaKey||e.ctrlKey)&&e.key==='k')||(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)))&&!$('#dlg').open){e.preventDefault();act.ivfind()}});

// ---- AI: Explain with AI on any scope. "topic#i" is one section of an open lesson (its text goes along); "q:<id>" is one question.
let ivAiScope='',ivAiCtx='';
const ivText=e=>e?e.innerText.replace(/\n{3,}/g,'\n\n').trim():'';
const IVMODES=[['iv-explain','Explain simply'],['iv-deeper','Go deeper'],['iv-diagram','Draw it'],['iv-answer','How to answer it'],['iv-quiz','Quiz me']];
function ivPanel(title,sub,scope){panel(title,`${sub?`<p class="sm mut">${esc(sub)}</p>`:''}${aiOn()?`<div class="row ivaiq">${IVMODES.map(([m,l])=>btn(l,'ivaim',m,'l s')).join('')}</div>`:aiOff()}`,'Ask a follow-up');ivAiScope=scope}
async function ivCall(mode,scope,q){const r=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+U.key},body:JSON.stringify({mode,scope,q:q.slice(0,7800),level:U.ivlevel||'mid',role:U.ivrole||''})}),j=await r.json().catch(()=>({}));
 if(!r.ok||!j.text)throw Error(j.error||'Server error '+r.status);return j.text}
// markdown answer, with ```flow / seq / arch ... blocks drawn as diagrams
function ivmd(s){const F=[];s=s.replace(/```(flow|seq|arch|layers|tree|timeline|class)\s*\n([\s\S]*?)```/g,(_,k,src)=>`\n@@DG${F.push([k,src])-1}@@\n`);
 return md(s,1).replace(/(?:<p>)?@@DG(\d+)@@(?:<\/p>)?/g,(_,i)=>`<figure class="dg" data-type="${F[i][0]}"><pre>${esc(F[i][1])}</pre></figure>`)}
async function ivAsk(mode,scope,ctx,label){const o=$('#aiout');if(!o)return;const b=document.createElement('div');b.className='turn';b.innerHTML=(label?`<p class="ai-q">${esc(label)}</p>`:'')+'<p class="mut">Thinking…</p>';o.append(b);b.scrollIntoView({block:'nearest'});
 try{const x=await ivCall(mode,scope,ctx);if(!b.isConnected)return x;
  if(mode==='iv-quiz'){let Q=[];try{Q=JSON.parse(x)}catch(e){}b.lastChild.outerHTML=Array.isArray(Q)&&Q.length?`<div class="stack ivquiz">${Q.map((q,i)=>`<details class="quiz"><summary>${i+1}. ${esc(q.q)}</summary><div class="ai-txt">${ivmd(String(q.a||''))}</div></details>`).join('')}</div>`:`<div class="ai-txt">${ivmd(x)}</div>`}
  else b.lastChild.outerHTML=`<div class="ai-txt">${ivmd(x)}</div>`;mountDiagrams(b);aiHist.push([label||'',x]);return x}
 catch(e){if(b.isConnected)b.lastChild.outerHTML=`<p class="mut">Not answered: ${esc(e.message)}</p>`}}
function interviewAiFollowup(){const v=$('#aiq').value.trim();if(!v)return;$('#aiq').value='';const h=aiHist.slice(-2).map(([q,a])=>`${q?'Q: '+q+'\n':''}A: ${a.slice(0,1400)}`).join('\n');
 ivAsk('iv-explain',ivAiScope,ivAiCtx.slice(0,4200)+(h?'\nEarlier in this chat:\n'+h:'')+'\nThe learner asks: '+v,v)}
const ivCurScope=()=>view==='ivl'&&arg?arg:view==='ivp'&&arg?'proj:'+arg:'role:'+(U.ivrole||'mix');
Object.assign(act,{
 ivai(v){let scope=v,title,sub='',ctx='';
  if(v.includes('#')){const[id,i]=v.split('#'),d=$('#s'+i);scope=id;title=d?.querySelector('h2')?.textContent||'Section';sub=ivName(id);ctx='Section "'+title+'" of the lesson:\n'+ivText(d?.querySelector('.body')).slice(0,5200)}
  else if(v.startsWith('q:')){const q=IV.q.find(x=>x.id===v.slice(2));if(!q)return;scope=q.t;title='Interview question';sub=q.q;ctx='Interview question: '+q.q}
  else if(v.startsWith('role:')){title='Ask AI';sub='Interview coach for '+(ROLES.find(r=>'role:'+r[0]===v)?.[1]||'AI, backend, full-stack and cloud')+' roles'}
  else{const x=IX.get(v);if(!x)return;title=x.n.title;sub=x.k==='topic'?x.s.title:x.k==='section'?x.s.title:x.k==='project'?x.n.org:'Subject';
   if((x.k==='topic'||x.k==='project')&&ivKey()===v)ctx='The lesson, shortened:\n'+ivText($('.notes')).slice(0,5200)}
  ivAiCtx=ctx;ivPanel(title,sub,scope);if(aiOn()&&!v.startsWith('role:'))ivAsk('iv-explain',scope,ctx||'Explain this.','Explain simply');else $('#aiq')?.focus()},
 ivaim(m){const l=IVMODES.find(x=>x[0]===m)[1];ivAsk(m,ivAiScope,ivAiCtx||'This scope.',l)},
 ivcopy(id){const x=IX.get(id);copy(`Teach me "${x.n.title}" for a ${U.ivlevel||'mid'}-level ${ROLES.find(r=>r[0]===U.ivrole)?.[1]||'software engineering'} interview: plain explanation, a diagram in words, real-world use, trade-offs, common follow-up questions with model answers.\n\n`+ivText($('.notes')).slice(0,12000))},
 ivsecall(){const ds=[...document.querySelectorAll('.notes .sec')],o=ds.some(d=>!d.open);ds.forEach(d=>d.open=o)},
 ivreload(){IVC.clear();render()}
});
