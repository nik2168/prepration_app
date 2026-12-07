// Interview questions: cards (answer hidden until you have tried), spaced review, AI grading, and the Questions tab with filters.
// Stubs (question, topic, kind, how often listed, companies) come with index.json; full answers load per subject from iv/q/<subject>.json when a card opens.
const KIND={concept:'Concept',scenario:'Scenario','design-hld':'System design','design-lld':'Object design',coding:'Coding',debug:'Debugging',behavioural:'Behavioural'};
// spaced review: box 0-5; Again comes back in 10 minutes, Hard at about half the box's gap, Good moves up a box, Easy two
const IVI=[0,1,3,7,16,35],ivDue=()=>IV?IV.q.filter(q=>(IS.srs[q.id]?.d||Infinity)<=Date.now()):[];
function ivRate(id,g){const r=IS.srs[id]||{b:0,n:0},now=Date.now(),b=g===0?1:g===1?Math.max(1,r.b):Math.min(5,r.b+(g===3?2:1)),d=g===0?now+6e5:now+IVI[b]*864e5*(g===1?.5:1);
 IS.srs[id]={b,d,t:now,n:(r.n||0)+1};ivToday();ivSave()}
const ivFull=async q=>{const s=IX.get(q.t).s.id,L=await ivGet('iv/q/'+s+'.json',1);return L.find(x=>x.id===q.id)};
const ivSources=S=>S?.length?`<ul class="src ivsrc">${S.map(s=>`<li>${s.reported&&s.company?ivTag('Asked at '+esc(s.company)+(s.year?' · '+s.year:''),'g')+' ':''}<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.label||new URL(s.url).hostname)}</a></li>`).join('')}</ul>`:'<p class="sm mut">Added to cover the topic; not from a public list.</p>';
function ivQCard(q,inTopic){const r=IS.srs[q.id],due=r&&r.d<=Date.now();
 return `<details class="card ivq" data-q="${q.id}"><summary><span class="grow stack" style="gap:6px"><span class="ivqq">${esc(q.q)}</span><span class="row ivqt">${ivTag(KIND[q.k]||esc(q.k))}${q.f>1?ivTag('Listed on '+q.f+' sites','o'):''}${(q.co||[]).map(c=>ivTag('Asked at '+esc(c),'g')).join('')}${due?ivTag('Due for review','b'):r?ivTag(r.b>=4?'Mastered':'Reviewing'):''}${inTopic?'':`<span class="sm mut">${esc(IX.get(q.t).n.title)}</span>`}</span></span>${icon('dn')}</summary><div class="body ivqb"></div></details>`}
// open card: first "try it" actions; Show answer reveals the model answer and the rating row
async function ivQOpen(d){const b=d.querySelector('.ivqb'),q=IV.q.find(x=>x.id===d.dataset.q);if(!q||b.dataset.ok)return;b.dataset.ok=1;
 b.innerHTML=`<p class="sm mut">Say your answer out loud first (or type it to get it graded), then open the model answer.</p><div class="row">${btn(icon('eye')+'Show answer','ivshow',q.id,'p s')}${btn(icon('mic')+'Practise aloud','ivlive','q:'+q.id,'l s')}${btn(icon('spark')+'Grade my answer','ivgrade',q.id,'l s')}${ivStar('q:'+q.id)}</div><div class="ivans"></div>`}
async function ivShow(id){const d=document.querySelector(`.ivq[data-q="${id}"]`),q=IV.q.find(x=>x.id===id),o=d?.querySelector('.ivans');if(!o)return;o.innerHTML='<p class="mut">Loading the answer…</p>';d.querySelector('[data-act=ivshow]')?.remove();
 let f;try{f=await ivFull(q)}catch(e){o.innerHTML=`<p class="mut">Could not load the answer. ${btn('Try again','ivshow',id,'l s')}</p>`;return}if(!f||!o.isConnected)return;
 o.innerHTML=`<div class="key ivsay"><b>Say this first</b> ${esc(f.short)}</div><div class="ivlong">${f.long}</div>
${f.followups?.length?`<h4>Follow-ups to expect</h4><ul>${f.followups.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${f.mistakes?.length?`<h4>Common mistakes</h4><ul>${f.mistakes.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
<h4>Where this is asked</h4>${ivSources(f.sources)}
<div class="ivrate"><p class="sm"><b>How did you do?</b> Your rating decides when this question comes back.</p><div class="row">${[['Again','Missed it'],['Hard','Partly'],['Good','Got it'],['Easy','Easily']].map(([l,s],g)=>`<button type="button" class="btn ${g===2?'p':'l'} s grow" data-act="ivrate" data-v="${id}:${g}">${l}<small>${s}</small></button>`).join('')}</div></div>`;
 mountDiagrams(o);wrapNoteTables(o);o.querySelectorAll('pre').forEach(p=>p.classList.add('ivcode'))}
document.addEventListener('toggle',e=>{if(e.target.classList?.contains('ivq')&&e.target.open)ivQOpen(e.target)},true);

Object.assign(act,{
 ivshow:ivShow,
 ivrate(v){const[id,g]=v.split(':');ivRate(id,+g);const d=document.querySelector(`.ivq[data-q="${id}"] .ivrate`);if(d)d.innerHTML=`<p class="sm">${['Back in 10 minutes.','Back sooner than usual.','Moved up: back in '+IVI[IS.srs[id].b]+' day'+(IVI[IS.srs[id].b]===1?'':'s')+'.','Well done: back in '+IVI[IS.srs[id].b]+' days.'][+g]}</p>`},
 ivgrade(id){const q=IV.q.find(x=>x.id===id),o=document.querySelector(`.ivq[data-q="${id}"] .ivans`);if(!o)return;
  if(!aiOn()){o.innerHTML=aiOff();return}
  o.innerHTML=`<form class="stack ivgf" data-ivgrade="${id}"><label class="fld">Your answer<textarea class="inp" rows="5" maxlength="3000" placeholder="Write what you would say in the interview."></textarea></label><div>${btn('Grade it','ivgradego',id,'p s')}</div></form>`;o.querySelector('textarea').focus()},
 async ivgradego(id){const q=IV.q.find(x=>x.id===id),f=document.querySelector(`[data-ivgrade="${id}"]`),a=f?.querySelector('textarea').value.trim();if(!a)return;
  const o=f.parentElement;let full=null;try{full=await ivFull(q)}catch(e){}o.innerHTML='<p class="mut">Grading…</p>';
  try{const x=await ivCall('iv-grade',q.t,`Question: ${q.q}\n${full?'Reference answer (for you, the grader): '+full.short+'\n'+ivText(Object.assign(document.createElement('div'),{innerHTML:full.long})).slice(0,2500)+'\n':''}Candidate's answer:\n${a}`),g=JSON.parse(x),sc=Math.max(1,Math.min(5,Math.round(+g.score||1)));
   ivRate(id,sc<=2?0:sc===3?1:sc===4?2:3);
   o.innerHTML=`<div class="ivgrade"><div class="row"><span class="ivscore num">${sc}</span><div class="grow"><b>${['','Not there yet','Partly right','Fair','Good','Excellent'][sc]}</b><p class="sm mut">Rated for spaced review automatically.</p></div></div>
${g.covered?.length?`<h4>You covered</h4><ul>${g.covered.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${g.missing?.length?`<h4>Missing or wrong</h4><ul>${g.missing.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
${g.better?`<h4>A stronger answer</h4><div class="ai-txt">${ivmd(String(g.better))}</div>`:''}<div class="row">${btn(icon('eye')+'Model answer','ivshow',id,'l s')}${btn('Try again','ivgrade',id,'l s')}</div></div>`;mountDiagrams(o)}
  catch(e){o.innerHTML=`<p class="mut">Could not grade: ${esc(e.message)}</p><div>${btn('Try again','ivgrade',id,'l s')}</div>`}}
});

// ---- Questions tab. arg: a scope (subject, "subject:section" or topic) or "due". Filters live for the visit.
const IVF={s:'',k:'',m:'',t:'',n:30};
// search text: the question plus its topic and subject titles, so "kafka" finds every Kafka question
const ivqHay=q=>q._h||(q._h=(q.q+' '+(IX.get(q.t)?.t?.title||'')+' '+(IX.get(q.t)?.s?.title||'')+' '+(q.co||'')).toLowerCase());
function ivqList(){const sc=arg&&arg!=='due'&&IX.get(arg),T=sc?new Set(sc.topics.map(t=>t.id)):null,S=!sc&&IVF.s?new Set(IX.get(IVF.s).topics.map(t=>t.id)):null,now=Date.now(),w=IVF.t.toLowerCase().split(/\s+/).filter(Boolean),m=arg==='due'?'due':IVF.m;
 let L=IV.q.filter(q=>(!T||T.has(q.t))&&(!S||S.has(q.t))&&(!IVF.k||q.k===IVF.k)&&w.every(x=>ivqHay(q).includes(x))&&
  (m==='due'?(IS.srs[q.id]?.d||Infinity)<=now:m==='co'?!!q.co:m==='top'?q.f>1:m==='star'?ivStarred('q:'+q.id):m==='new'?!IS.srs[q.id]:true));
 return m==='due'?L.sort((a,b)=>IS.srs[a.id].d-IS.srs[b.id].d):L.sort((a,b)=>(b.f||0)-(a.f||0)||(b.co?.length||0)-(a.co?.length||0))}
V.ivq=()=>{if(!ivLoad())return ivWait();const L=ivqList(),sc=arg&&arg!=='due'&&IX.get(arg),due=ivDue().length;
 return `<div class="stack">${ivHead('Questions',`${IV.q.length} interview questions with model answers. Answer out loud first, open the answer, then rate yourself: weak ones come back sooner.`)}
${sc?`<div class="row">${ivTag(esc(sc.n.title),'b')}${btn(icon('x')+'All questions','ivgo','ivq','l s')}${ivActions(arg).replace('class="row tools"','class="row"')}</div>`:''}
${pick('chips','ivqm',[['','All'],['due',`Due (${due})`],['top','Most listed'],['co','Asked at companies'],['new','Not tried'],['star','Starred']],arg==='due'?'due':IVF.m,'Show')}
<div class="g2">${sc?'':select('ivqs','Subject',[['','All subjects'],...IV.subjects.map(s=>[s.id,s.title])],IVF.s)}${select('ivqk','Type',[['','All types'],...Object.entries(KIND)],IVF.k)}</div>
<label class="fld">Search<input class="inp" type="search" id="ivqt" placeholder="For example: partitions, idempotency, HNSW" value="${esc(IVF.t)}" autocomplete="off"></label>
<p class="sm mut" id="ivqn" role="status">${L.length} question${L.length===1?'':'s'}</p><div class="stack" id="ivql">${L.slice(0,IVF.n).map(q=>ivQCard(q)).join('')||ivEmpty(arg==='due'||IVF.m==='due'?'Nothing is due. Rated questions come back here on their day.':'No questions match these filters.')}</div>
<div id="ivqmore">${ivqMore(L)}</div></div>`};
const ivqMore=L=>L.length>IVF.n?btn(`Show ${Math.min(30,L.length-IVF.n)} more`,'ivqmore','','l'):'';
A.ivq=()=>{const t=$('#ivqt');if(t)t.oninput=()=>{IVF.t=t.value;IVF.n=30;const L=ivqList();$('#ivqn').textContent=L.length+' question'+(L.length===1?'':'s');$('#ivql').innerHTML=L.slice(0,IVF.n).map(q=>ivQCard(q)).join('')||ivEmpty('No questions match.');$('#ivqmore').innerHTML=ivqMore(L)}};
SEL.ivqs=v=>{IVF.s=v;IVF.n=30;render()};SEL.ivqk=v=>{IVF.k=v;IVF.n=30;render()};
Object.assign(act,{ivqm(v){IVF.m=v;IVF.n=30;if(arg==='due')go('ivq');else render()},ivqmore(){IVF.n+=30;render()}});
