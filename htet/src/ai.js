// Explain panel (right side): checked offline explanation (htet/explain/*.json), links to Revise and practice, and AI (api/ai.js) when on.
// AI needs the sync key and the hosted page; answers are shown, not saved.
const aiOn=()=>!!U.key&&location.protocol.startsWith('http');
const md=s=>C.mth(esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/^\s*[*-] /gm,'• ').replace(/^#{1,3} (.+)$/gm,'<b class="h">$1</b>'));
let aiCtx='',aiQid='',QZ=[];
function panel(title,body){const p=$('#side');p.innerHTML=`<div class="stack"><div class="row bet" style="flex-wrap:nowrap;align-items:flex-start"><h2 class="grow">${esc(title)}</h2><button type="button" class="btn s" data-act="sclose">Close</button></div>${body}<div id="aiout" class="ai-out" role="status" aria-live="polite"></div></div>`;p.hidden=false;document.body.classList.add('side-open');p.scrollTop=0;p.querySelector('[data-act=sclose]').focus({preventScroll:true})}
async function aiCall(q,mode){const r=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+U.key},body:JSON.stringify({q,mode})}),j=await r.json().catch(()=>({}));
 if(!r.ok||!j.text)throw Error(j.error||'Server error '+r.status);return j.text}
// shows the answer in the open panel (unless another panel replaced it) and returns the text
async function askAI(q,mode){const o=$('#aiout');if(!o)return;o.innerHTML='<p class="mut">Thinking…</p>';o.scrollIntoView({block:'nearest'});
 try{const x=await aiCall(q,mode);if($('#aiout')===o)o.innerHTML=`<div class="ai-txt">${md(x)}</div>`;return x}
 catch(e){if($('#aiout')===o)o.innerHTML=`<p class="mut">Not answered: ${esc(e.message)}</p>`}}
const aiQ=q=>`HTET ${yl(q.y)} Q${q.n} (${sn(sub(q))}: ${tn(q.t)})\n${q.x}\n${q.o.map((o,k)=>'ABCD'[k]+') '+o).join('\n')}\n`+(q.a==='*'?'Official key: mark given to everyone (question was faulty).':'Official answer: '+q.a.map(k=>'ABCD'[k-1]).join(' or '))+(q.note?`\nNote: ${q.note}`:'')+(D.ex[q.i]?`\nChecked explanation (build on it): ${D.ex[q.i]}`:'');
const aiBox=ph=>`<form class="row ai-ask" data-aiform style="flex-wrap:nowrap"><input class="inp grow" id="aiq" placeholder="${esc(ph)}" autocomplete="off" enterkeyhint="send" maxlength="500">${btn('Ask','aiask','','p')}</form>`;
Object.assign(act,{
 ai(v){const q=Qm[v];if(view==='view'&&!vshow(q))act.veye(v);const t=TT[q.t],n=pool(x=>x.t===q.t).length;aiCtx=aiQ(q);aiQid=q.i;
  panel(yl(q.y)+' Q'+q.n,`<p class="sm mut">${esc(sn(sub(q)))}: ${esc(tn(q.t))}</p><div class="ai-txt ex">${D.ex[q.i]?md(D.ex[q.i]):`Explanation for this question is coming. Answer: ${q.a==='*'?'mark given to everyone':q.a.map(k=>'ABCD'[k-1]).join(' or ')}.`}</div>
<div class="row">${t?btn('Revise: '+esc(TM[t].name),'topen',t,'l s'):''}${btn(`Practise similar (${n})`,'topic',q.t,'l s')}</div>
${aiOn()?`<div class="stack" style="gap:10px"><div>${btn('Explain in detail with AI','aiex','','p')}</div><p class="sm mut">Full solution, the fast exam method and why the other options are wrong.</p>${aiBox('Ask a follow-up')}</div>`:`<p class="sm mut">${location.protocol.startsWith('http')?'AI explanations turn on once the sync key is in (Settings).':'AI works on the online version of this page.'}</p>`}`)},
 async aiex(){const i=aiQid,x=await askAI(aiCtx,'explain'),m=x&&x.match(/Doubtful key:\s*([^\n]+)/i);if(m){U.doubt={...U.doubt,[i]:m[1].replace(/\*\*/g,'').slice(0,300)};saveUI()}},
 aitopic(v){const t=TM[v];aiCtx=`Topic from the HTET PGT syllabus: ${t.m.name} > ${t.name}. Official syllabus text: ${t.syl}\n`;panel('AI: '+t.name,aiBox('For example: difference between TCP and UDP'));$('#aiq').focus()},
 aiask(){const v=$('#aiq').value.trim();if(!v)return;$('#aiq').value='';$('#aiq').blur();askAI(aiCtx+'\nStudent asks: '+v)},
 sclose(){closeSide()}});
document.addEventListener('submit',e=>{if(e.target.matches('[data-aiform]')){e.preventDefault();act.aiask()}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#side').hidden&&!$('#dlg').open)closeSide()});

// AI study tools. Topic links are worked out here, so they are right even when the AI is not.
const daysLeft=()=>D.date?Math.ceil((new Date(...D.date)-Date.now())/864e5):0;
const lostBy=qs=>{const m={};for(const q of qs)(m[q.t]=m[q.t]||[]).push(q);return Object.entries(m).sort((a,b)=>b[1].length-a[1].length)};
const reviseRow=tags=>{const ids=[...new Set(tags.map(g=>TT[g]).filter(Boolean))].slice(0,8);return ids.length?`<div class="stack" style="gap:8px"><p class="sm mut">Revise these topics</p><div class="row">${ids.map(id=>btn(esc(TM[id].name),'topen',id,'l s')).join('')}</div></div>`:''};
const accLines=L=>{const a=C.acc(D.qs,L,sub);return Object.entries(a).sort((x,y)=>x[1].pct-y[1].pct).map(([s,v])=>`${sn(s)}: ${Math.round(v.pct)}% of ${v.n}`).join('; ')};
// doubtful keys: notes in the checked explanations, notes on the paper, and AI flags from "Explain in detail"
const doubts=()=>D.qs.map(q=>{const m=(D.ex[q.i]||'').match(/\*\*(?:Note|टिप्पणी):\*\*\s*([^\n]+)/),a=(U.doubt||{})[q.i],w=[m&&m[1],q.note,a&&'AI: '+a].filter(Boolean);return w.length?{q,w}:null}).filter(Boolean);
let kf='all';
V.keys=()=>{const all=doubts(),L=all.filter(x=>kf==='all'||(kf==='ai'?(U.doubt||{})[x.q.i]:sub(x.q)===kf)),subs=[...new Set(all.map(x=>sub(x.q)))];
return `<div class="stack"><div>${btn('Progress','prog','','l s')}</div><div><h1>Doubtful keys</h1><p class="mut" style="margin-top:4px">${all.length} questions where the checked explanation, the answer source or the AI thinks the key may be wrong. Past papers were marked by the official key, so learn why it was chosen and what is actually right.</p></div>
${pick('chips','kf',[['all','All'],...(Object.keys(U.doubt||{}).length?[['ai','Flagged by AI']]:[]),...subs.map(s=>[s,sn(s)])],kf,'Show')}
<div class="card">${L.map(({q,w})=>`<div class="li"><div class="grow stack" style="gap:4px"><p class="sm mut">${yl(q.y)} Q${q.n} · ${esc(sn(sub(q)))}: ${esc(tn(q.t))} · key ${q.a==='*'?'mark to all':q.a.map(k=>'ABCD'[k-1]).join(' or ')}</p><p>${fm(q.x.length>160?q.x.slice(0,160)+'…':q.x)}</p>${w.map(x=>`<p class="sm">${md(x)}</p>`).join('')}</div>${btn('Explain','ai',q.i,'l s')}</div>`).join('')||'<p class="mut">Nothing here.</p>'}</div></div>`};
Object.assign(act,{keys(){kf='all';go('keys')},kf(v){kf=v;render()},
 // after a mock
 aiwhy(v){const t=S.attempts.find(x=>x.id===+v),r=res(t),Q=qsOf(t.ids),lost=Q.filter(q=>q.a!=='*'&&!C.ok(q,t.ans[q.i])),by=lostBy(lost),
  ctx=`Mock: ${t.label}. Score ${t.neg?mk(r.m):r.c} of ${r.n}; pass mark ${passMark(t.ids.length)}; ${r.w} wrong, ${r.s} skipped; time ${fmt(t.time)}. Days to the exam: ${daysLeft()}.\nMarks lost by topic (wrong + skipped):\n`+
  by.map(([g,l])=>`- ${sn(sub(l[0]))}: ${tn(g)}: ${l.length} (${l.filter(q=>!t.ans[q.i]).length} skipped)`).join('\n')+'\nWrong answers:\n'+
  lost.filter(q=>t.ans[q.i]).slice(0,30).map(q=>`- ${tn(q.t)}: ${q.x.slice(0,110).replace(/\s+/g,' ')} | chose ${'ABCD'[t.ans[q.i]-1]}, answer ${q.a.map(k=>'ABCD'[k-1]).join('/')}`).join('\n');
  panel('Why I lost marks',`<p class="sm mut">${esc(t.label)}: ${lost.length} marks lost in ${by.length} topics.</p>${reviseRow(by.map(x=>x[0]))}`);askAI(ctx.slice(0,7900),'review')},
 // Revise topic
 async aiquiz(v){const t=TM[v],ex=shuf(tq(t)).slice(0,3).map(q=>`${q.x.slice(0,300)} | ${q.o.join(' | ')}`).join('\n');
  panel('Quiz: '+t.name,`<p class="sm mut">5 new questions in HTET style, written by AI. If one looks wrong, check it against the notes.</p>`);const o=$('#aiout');o.innerHTML='<p class="mut">Writing questions…</p>';
  try{const L=JSON.parse(await aiCall(`Language: ${t.m.id==='hin'?'Hindi':'English'}. Syllabus topic: ${t.m.name} > ${t.name}. Official syllabus text: ${t.syl}\n${ex?'Sample past HTET questions on it:\n'+ex:''}`,'quiz'));
   QZ=(Array.isArray(L)?L:[]).filter(x=>x&&typeof x.q==='string'&&Array.isArray(x.o)&&x.o.length===4&&x.o.every(y=>typeof y==='string')&&[1,2,3,4].includes(+x.a)).slice(0,5);
   if(!QZ.length)throw Error('the AI sent no usable questions');if($('#aiout')===o)o.innerHTML=QZ.map((x,i)=>qzCard(x,i)).join('')+`<div>${btn('5 more questions','aiquiz',v,'l s')}</div>`}
  catch(e){if($('#aiout')===o)o.innerHTML=`<p class="mut">Not made: ${esc(e.message)}</p>`}},
 qz(v){const[i,k]=v.split(':').map(Number);$('#qz'+i).outerHTML=qzCard(QZ[i],i,k)},
 // home
 aiplan(){const today=new Date().toDateString(),L=C.latest(S.attempts),w=C.weak(C.acc(D.qs,L,q=>q.t),3),f=full().slice(-3).map(t=>mk(res(t).m)),
  undone=D.mods.map(m=>{const T=mtop(m),n=T.filter(t=>!isDone(t.id));return `${m.name} (${m.marks} marks): ${T.length-n.length} of ${T.length} topics revised${n.length?'; not yet: '+n.slice(0,6).map(t=>t.name).join(', '):''}`}).join('\n'),
  ctx=`Date: ${today}. Days to the exam: ${daysLeft()}. Pass mark ${passMark()} of 150.\nLast full mocks: ${f.join(', ')||'none yet'}.\nAccuracy by subject (latest answers): ${accLines(L)||'no answers yet'}.\nWeak topics (under 60%): ${w.map(tn).join(', ')||'none yet'}.\nRevise progress:\n${undone}`;
  panel("Today's plan",`<p class="sm mut">${daysLeft()} days to go. Made from your mock answers and the topics you've ticked in Revise.</p>${reviseRow(w)}<div class="row">${w.length?btn('Practise weak topics','weak','','l s'):''}${btn('Make a new plan','aiplan2','','l s')}</div>`);
  if(U.plan?.d===today){$('#aiout').innerHTML=`<div class="ai-txt">${md(U.plan.x)}</div>`;return}
  askAI(ctx,'plan').then(x=>{if(x){U.plan={d:today,x};saveUI()}})},
 aiplan2(){delete U.plan;saveUI();act.aiplan()}});
const qzCard=(x,i,p)=>`<div class="card flat stack" id="qz${i}" style="gap:10px"><p><b>${i+1}.</b> ${esc(x.q)}</p><div class="opts t">${x.o.map((o,k)=>`<button type="button" data-act="qz" data-v="${i}:${k+1}" class="${p?(k+1===+x.a?'ok':k+1===p?'bad':''):''}" ${p?'disabled':''}><span class="omr">${p&&k+1===+x.a?'✓':p&&k+1===p?'✗':'ABCD'[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>${p?`<p class="sm">${p===+x.a?'<b>Correct.</b>':`<b>Answer: ${'ABCD'[x.a-1]}.</b>`} ${esc(x.why||'')}</p>`:''}</div>`;
