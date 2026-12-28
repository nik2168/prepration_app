// Revise: one module per subject from the official syllabus (htet/syllabus.json), a notes page per topic (htet/revise/<id>.html).
// S.done[id]: +time = marked done, -time = unmarked; the newer one wins when syncing.
const TM={};for(const m of D.mods)for(const u of m.units)for(const t of u.topics)TM[t.id]={...t,m};
const TT={};for(const id in TM)for(const g of TM[id].tags)TT[g]=id; // tag -> syllabus topic
const isDone=id=>(S.done[id]||0)>0,tq=t=>pool(q=>t.tags.includes(q.t)),mtop=m=>m.units.flatMap(u=>u.topics);
const tick_=(id,l)=>`<button type="button" class="tick" data-act="tdone" data-v="${id}" aria-pressed="${isDone(id)}" aria-label="${isDone(id)?'Done':'Mark done'}: ${esc(l)}">${isDone(id)?'✓':''}</button>`;
// Course-outline layout: cover image, stat tiles, numbered collapsible sections. Notes start with an optional <figure class="cover">.
const two=i=>String(i+1).padStart(2,'0'),splitCover=h=>{const m=(h||'').match(/^\s*(<figure class="cover">[\s\S]*?<\/figure>)?([\s\S]*)$/);return [m[1]||'',m[2]]};
const thumb=id=>(D.notes[id]||'').match(/^\s*<figure class="cover">\s*<img[^>]*?src="([^"]+)"/)?.[1];
const kpi=(ic,l,v)=>`<div class="kpi"><span class="ico">${icon(ic)}</span><span><small>${l}</small><b class="num">${v}</b></span></div>`;
const mcover=m=>m.img?`<figure class="cover"><img src="${m.img}" alt="" loading="lazy">${m.credit?`<figcaption>${m.credit}</figcaption>`:''}</figure>`:'';
V.rev=()=>`<div class="stack"><div><h1>Learn</h1><p class="mut" style="margin-top:4px">${esc(D.sylsrc)}</p></div>${contCard()}
<div class="mods">${D.mods.map(m=>{const L=mtop(m),d=L.filter(t=>isDone(t.id)).length;return `<button type="button" class="mod" data-act="mod" data-v="${m.id}">${m.img?`<img src="${m.img}" alt="" loading="lazy">`:`<span class="ph">${icon('book')}</span>`}<span class="mb"><b>${esc(m.name)}</b><span class="sm mut">${m.marks} marks, ${L.length} topics</span>${bar(100*d/L.length)}<span class="sm mut num">${d} of ${L.length} done</span></span></button>`}).join('')}</div>
<div class="grid"><button type="button" class="card paper tint" data-act="glance" data-v="${D.mods[0].id}"><b>Quick glance</b><span class="sm">Most asked topics with answers, plus formulas and key facts.</span></button><button type="button" class="card paper tint" data-go="guide"><b>Exam guide</b><span class="sm">${esc(X.guide)}</span></button><button type="button" class="card paper tint" data-go="rep"><b>What repeats</b><span class="sm">Which topics gave the most marks in past papers.</span></button></div></div>`;
// heat level of a share of past questions: chips and bars in Learn and Quick glance
// level is against the average share, so a 32-topic subject still shows its hot topics
const heat=(n,avg)=>n>=2*avg?3:n>=1.2*avg?2:n?1:0,hchip=(p,n,avg)=>`<span class="heat h${heat(n,avg)} num" title="${n} past question${n===1?'':'s'}, ${Math.round(p)}%">${Math.round(p)}% · ${n}Q</span>`;
V.revs=()=>{QA=lastAns();const m=D.mods.find(x=>x.id===arg),L=mtop(m),d=L.filter(t=>isDone(t.id)).length,nq=L.reduce((s,t)=>s+tq(t).length,0),mx=Math.max(1,...L.map(t=>tq(t).length)),most=U.rsort==='most';
 const row=t=>{const n=tq(t).length,[tr]=tried(tq(t)),im=thumb(t.id);return `<div class="trow">${im?`<img class="th" src="${im}" alt="" loading="lazy">`:`<span class="th">${icon('book')}</span>`}<div class="grow"><button type="button" class="lnk" data-act="topen" data-v="${t.id}">${esc(t.name)}</button><p class="sm mut">${n?`${hchip(nq?100*n/nq:0,n,nq/L.length)} of this subject${tr?`, ${tr} of ${n} tried`:''}`:'Not asked yet'}${D.notes[t.id]?'':', notes coming'}</p>${n?bar(100*n/mx):''}</div>${tick_(t.id,t.name)}</div>`};
return `<div class="topic">${mcover(m)}<h1>${esc(m.name)}</h1>
<div class="kpis">${kpi('grid','Topics',L.length)}${kpi('ok','Done',d+' of '+L.length)}${kpi('prog','Marks',m.marks)}${kpi('mock','Past questions',nq)}</div>
<div class="row bet tools">${pick('seg','rsort',[['syl','Syllabus order'],['most','Most asked']],most?'most':'syl','Order')}<div class="row">${btn(icon('grid')+'Quick glance','glance',m.id,'l s')}${btn('Flashcards','cards',m.id,'l s')}</div></div><hr class="dash">
${most?`<div class="card body">${[...L].sort((a,b)=>tq(b).length-tq(a).length).map(row).join('')}</div>`:`<div class="secs">${m.units.map((u,i)=>`<details class="sec" open><summary>${icon('dn')}<span class="no">${two(i)}</span><h2 class="grow">${esc(u.name)}</h2><span class="sm mut num">${u.topics.filter(t=>isDone(t.id)).length}/${u.topics.length}</span></summary><div class="body">${u.topics.map(row).join('')}</div></details>`).join('')}</div>`}</div>`};
V.revt=()=>{const t=TM[arg],Q=tq(t),G=D.rep.map((g,i)=>[g,i]).filter(([g])=>t.tags.includes(Qm[g[0]].t)),has=!!D.notes[t.id],[cov,n]=splitCover(C.mth(D.notes[t.id]||'')),
 secs=(n.match(/<h2[\s>]/g)||[]).length,min=Math.max(1,Math.round(n.replace(/<[^>]+>/g,' ').split(/\s+/).filter(Boolean).length/180));
return `<div class="topic">${cov}
<div class="row bet" style="flex-wrap:nowrap;align-items:flex-start"><h1 class="grow">${esc(t.name)}</h1>${tick_(t.id,t.name)}</div>
<div class="kpis">${kpi('mock','Past questions',Q.length)}${has?kpi('grid','Sections',secs)+kpi('clock','Read time',min+' min'):''}${kpi('prog','Subject marks',t.m.marks)}</div>
<p class="sm syl"><b>Syllabus:</b> ${esc(t.syl)}</p><hr class="dash">
<div class="row tools">${btn(icon('spark')+'Explain simply with AI','tai','','p s')}${cardsOf(t.id).length?btn(icon('grid')+`Flashcards (${cardsOf(t.id).length})`,'cards',t.id,'l s'):''}${btn(icon('copy')+'Copy topic','tcopy','','l s')}</div>
${has?`<div class="row bet"><span class="sm mut">Tap a section to open it</span>${btn('Expand all','secall','','l s')}</div>`:''}
<article class="notes">${has?n:'<p class="mut">Notes for this topic are coming. Practise its past questions meanwhile.</p>'}</article>
<p class="sm mut" id="unc" hidden></p>
<div class="row">${btn(`Practise ${Q.length} past question${Q.length===1?'':'s'}`,'tprac',t.id,'p',!Q.length)}${btn(icon('back')+'Back to '+esc(t.m.name),'mod',t.m.id,'l')}</div>
${G.length?`<section class="card"><h2>Asked again</h2>${G.map(([g,i])=>`<div class="li"><span class="b y" style="width:40px;height:40px">${g.length}×</span><p class="grow sm num">${g.map(x=>yt(Qm[x].y)+' Q'+Qm[x].n).join(', ')}</p>${btn('Try','grp',i,'s')}</div>`).join('')}</section>`:''}</div>`};
// wrap each top-level h2 and what follows it in a numbered <details>; open ones are remembered per topic, since ticking done re-renders
const OPEN={},secLbl=()=>{const b=$('[data-act=secall]');if(b)b.textContent=[...document.querySelectorAll('.notes .sec')].every(d=>d.open)?'Collapse all':'Expand all'};
function wrapNoteTables(root){
 for(const table of root.querySelectorAll('table')){
  if(table.parentElement.classList.contains('note-table'))continue;
  const scroll=document.createElement('div');
  scroll.className='note-table';
  scroll.tabIndex=0;
  scroll.setAttribute('role','region');
  scroll.setAttribute('aria-label',table.caption?.textContent.trim()||'Study table');
  table.before(scroll);
  scroll.append(table);
 }
}
// Past questions. Notes label them in several ways (<div class="ex"><b>HTET 2020 Q74, <h3>HTET 2020 Q41</h3> + text, <p><b>..., .nq, .def); every one becomes the same card:
// question, options to tap, and the note's own solution. A tap is saved as a practice attempt (learnAns), so it syncs and counts in Progress.
const PQH=/(HTET|HP) (past )?questions|HTET के प्रश्न|past questions/i,PLAB=Object.fromEntries(D.papers.flatMap(p=>[[''+p[0],p[0]],[p[4],p[0]]])),QLAB=new RegExp(`^\\s*${X.short} (${Object.keys(PLAB).sort((a,b)=>b.length-a.length).join('|')}) Q(\\d+)(?!\\d)`),qlab=x=>{const m=/^(H3|P|DIV)$/.test(x.tagName)&&x.textContent.match(QLAB);return m&&Qm[PLAB[m[1]]+'_'+m[2]]};
const pqHead=a=>[...a.querySelectorAll(':scope>h2')].find(h=>PQH.test(h.textContent));
// the topic's past-questions section: group each label with what follows it, up to the next label or heading, into one .ex block for exq; questions the note leaves out get their checked explanation
function pastQs(a,t){const h=pqHead(a),Q=tq(t);if(!h||!Q.length)return;const have=new Set();let x=h.nextElementSibling,last=h,g=null;
 while(x&&x.tagName!=='H2'){const n=x.nextElementSibling,q=qlab(x);
  if(q&&!have.has(q.i)){have.add(q.i);g=document.createElement('div');g.className='ex';x.before(g);g.innerHTML=`<b>${X.short} ${q.y} Q${q.n}</b> `;last=g}
  else if(q||/^H[34]$/.test(x.tagName))g=null;
  if(g){if(x.tagName==='H3'){x.innerHTML=x.innerHTML.replace(QLAB,'').trim();if(x.textContent.replace(/[\s.:()]/g,''))g.insertAdjacentHTML('beforeend',`<p>${x.innerHTML}</p>`)}
    else if(x.classList.contains('nq')){x.querySelector('.q')?.remove();const d=x.querySelector('dl');if(d&&/^Options/.test(d.textContent.trim()))d.remove();g.append(...x.childNodes)}
    else if(q){const b=x.querySelector('b');if(b&&QLAB.test(b.textContent)){b.innerHTML=b.innerHTML.replace(QLAB,'').replace(/^[\s.:,]*(\(key [A-D]\)[\s.:,]*)?/i,'');if(!b.textContent.trim())b.remove()}x.classList.contains('trap')?g.append(...x.childNodes):g.insertAdjacentHTML('beforeend',x.tagName==='P'?`<p>${x.innerHTML}</p>`:x.innerHTML)}
    else if(/\b(ex|def)\b/.test(x.className))g.insertAdjacentHTML('beforeend',x.innerHTML);
    else g.append(x);
   if(x.parentElement!==g)x.remove()}
  else last=x;
  x=n}
 for(const q of Q.filter(q=>!have.has(q.i)).sort((x,y)=>yi(x.y)-yi(y.y)||x.n-y.n)){const e=document.createElement('div');last.after(e);last=e;
  pqcard(e,q,exSol(q))}
 h.insertAdjacentHTML('afterend','<div class="qprog"></div>')}
// the checked explanation (htet/explain), without its answer line: the card already ticks the key
const exSol=q=>md((D.ex[q.i]||'').replace(/^\*\*(Answer|उत्तर): [A-E][^\n]*\*\*\n?/,''));
const WQ=x=>x.replace(/<[^>]+>/g,' ').toLowerCase().match(/[\p{L}\p{M}\p{N}]{3,}/gu)||[];
function exq(e){const f=e.firstElementChild,b=f?.tagName==='P'?f.firstElementChild:f,m=b?.tagName==='B'&&b.textContent.match(QLAB),q=m&&Qm[PLAB[m[1]]+'_'+m[2]];if(!q)return;
 let s=e.innerHTML,k=s.indexOf(b.outerHTML);s=s.slice(k+b.outerHTML.length).replace(/<p>([^]*?)<\/p>/g,'<br>$1<br>');
 const QW=new Set(WQ(q.x+' '+q.o.join(' ')));
 // drop the restated question and key line: everything up to the bold key ("<b>Key: C</b>", "Key: <b>B ...</b>", "<b>C, ...</b>")
 // but only while that part says nothing new: with more than a few words that are not in the question, it is explanation and stays
 const blk=/<((div|ul|ol|dl|table|pre|figure)\b|p )/,old=x=>{const w=WQ(x),n=w.filter(y=>!QW.has(y)).length;return !blk.test(x)&&(n<=6||n/w.length<.4)};
 for(const re of[/^[^]*?(<b>\s*(Key|Answer|उत्तर)(?! note)(?![\p{L}\p{M}])[^]*?<\/b>|(Key|Answer|उत्तर)\s*:?\s*<b>[^]*?<\/b>)/iu,/^[^]*?<b>\s*[A-D][,.)\s][^]*?<\/b>/])if((k=s.match(re))&&old(k[0])){s=s.slice(k[0].length);break}
 s=s.replace(/^([\s.:;,।]|<br>|\(key [^)]*\))*/i,'').trim();
 // block elements (trap box, list, table, source line) stay whole after the steps
 const bi=s.search(blk),tail=bi<0?'':s.slice(bi);if(bi>=0)s=s.slice(0,bi);
 // ponytail: sentence split is a heuristic (". " + capital); a bad split is fixed by editing that note
 let st=s.split(/<br\s*\/?>/).flatMap(p=>p.split(/(?<=[.?!।])\s+(?=[A-Z(<ऀ-ॿ])/)).map(x=>x.trim()).filter(x=>x.replace(/<[^>]+>/g,'').trim());
 // drop leading steps that only restate the question or options (already shown above)
 while(st.length){const w=WQ(st[0]);if(w.length&&w.filter(x=>QW.has(x)).length/w.length>=.8)st.shift();else break}
 const sol=(st.length>2?`<ol class="steps">${st.map(x=>`<li>${x}</li>`).join('')}</ol>`:st.length?`<p>${st.join(' ')}</p>`:'')+tail;
 pqcard(e,q,WQ(sol).length>3?sol:exSol(q))}
// Card state: an answer given in Learn shows again with its solution (QA, from the saved attempts); FRESH: "Try again" pressed, SHOWN: answer opened without answering (both last while the page is open).
// An answer from a mock only shows as "last time", so the card can still be tried.
const SHOWN=new Set(),FRESH=new Set(),LQ=X.short+' questions: ';let QA={};
const lastAns=()=>{const m={};for(const t of [...S.attempts].sort((a,b)=>a.date-b.date))for(const i in t.ans)if(t.ans[i])m[i]={a:t.ans[i],l:t.label.startsWith(LQ)};return m};
const yq=q=>esc(`${X.short} ${yt(q.y)} · Q${q.n}`);
function pqcard(e,q,sol){e.className='ex exq';e.dataset.q=q.i;
 e.draw=()=>{const last=QA[q.i],a=last?.l&&!FRESH.has(q.i)?last.a:0,on=!!a||SHOWN.has(q.i),ok=last&&C.ok(q,last.a),
   cls=k=>!on?'':q.a==='*'?(a===k?'ok':''):q.a.includes(k)?'ok':a===k?'bad':'';
  e.innerHTML=`<div class="row bet"><span class="row" style="gap:6px"><span class="tag">${yq(q)}</span>${last?`<span class="tag ${ok?'good':'bad'}">${ok?'✓ Right':'✗ Wrong'}${a?'':' last time'}</span>`:''}</span><span class="row" style="gap:6px">${starBtn('q:'+q.i)}${a?btn('Try again','qagain',q.i,'s l'):`<button type="button" class="btn s ${on?'p':'l'} eye" data-act="qeye" data-v="${q.i}" aria-pressed="${on}" aria-label="${on?'Hide':'Show'} answer for ${esc(yt(q.y))} question ${q.n}">${icon(on?'eye':'eyeoff')}<span>${on?'Hide answer':'Show answer'}</span></button>`}</span></div>${qhtml(q)}
<div class="opts t" role="group" aria-label="Answer">${oks(q).map(k=>`<button type="button" class="ob ${cls(k)}" data-act="qpick" data-v="${q.i}:${k}" ${on?'disabled':''} aria-label="Option ${AB[k-1]} ${esc(q.o[k-1])}${cls(k)==='ok'?', correct':cls(k)==='bad'?', your answer, wrong':''}"><span class="omr">${cls(k)==='ok'?'✓':cls(k)==='bad'?'✗':AB[k-1]}</span><span>${ohx(q,k)}</span></button>`).join('')}</div>${on?(q.a==='*'?'<p class="sm mut">Mark given to everyone.</p>':'')+(q.note?`<p class="sm mut">${esc(q.note)}</p>`:'')+(sol?`<p class="sol">Solution</p>${sol}`:''):''}`;
  wrapNoteTables(e)};
 e.draw()}
const qredraw=i=>document.querySelectorAll(`.exq[data-q="${i}"]`).forEach(e=>e.draw());
const tried=Q=>{const T=Q.filter(q=>QA[q.i]);return[T.length,T.filter(q=>C.ok(q,QA[q.i].a)).length]};
function qprog(){const e=$('.qprog');if(!e)return;const Q=tq(TM[arg]),[n,c]=tried(Q);
 e.innerHTML=`<div class="row bet"><span class="sm mut num" role="status">${n?`${n} of ${Q.length} tried, ${c} right`:`${Q.length} question${Q.length===1?'':'s'}. Tap an option to answer; it is saved.`}</span>${Q.some(q=>QA[q.i]?.l&&!FRESH.has(q.i))?btn('Try all again','qall','','s l'):''}</div>${bar(100*n/Q.length)}`}
// save one answer: this device's attempt for the topic today; answering the same question again starts a new attempt, so a first wrong answer still counts for review
function learnAns(id,i,k){const L=U.learn||={},now=Date.now();let x=S.attempts.find(a=>a.id===L[id]);
 if(!x||new Date(x.date).toDateString()!==dayKey()||x.ans[i]){x={id:now,date:now,label:LQ+TM[id].name,kind:'practice',ids:[],neg:0,ans:{},time:0};L[id]=x.id;saveUI()}
 x.ids.push(i);x.ans[i]=k;x.date=x.at=now;x.time=Math.round((now-x.id)/1000);
 S.attempts=[...S.attempts.filter(a=>a!==x),x];save();syncSoon()}
Object.assign(act,{qpick(v){const[i,k]=v.split(':');learnAns(TT[Qm[i].t],i,+k);FRESH.delete(i);SHOWN.delete(i);QA=lastAns();qredraw(i);qprog();document.querySelector(`.exq[data-q="${i}"] [data-act=qagain]`)?.focus({preventScroll:true})},
 qagain(i){FRESH.add(i);SHOWN.delete(i);qredraw(i);qprog();document.querySelector(`.exq[data-q="${i}"] .ob`)?.focus({preventScroll:true})},
 qeye(i){SHOWN.has(i)?SHOWN.delete(i):SHOWN.add(i);qredraw(i);document.querySelector(`.exq[data-q="${i}"] .eye`)?.focus({preventScroll:true})},
 qall(){for(const q of tq(TM[arg])){FRESH.add(q.i);SHOWN.delete(q.i);qredraw(q.i)}qprog()}});
// last topic and section read in Learn (U.last), shown on Today and Learn as "Continue reading"
let jump=null;
const contCard=()=>{const l=U.last,t=l&&TM[l.t];return t?`<button type="button" class="next cont" data-act="cont"><div><p class="sm mut">Continue reading, ${esc(t.m.name)}</p><h3>${esc(t.name)}</h3><p class="sm mut">${l.h?`Section ${two(l.s)}: ${esc(l.h)}`:'Pick up where you left off.'}</p></div><span class="go">${icon('go')}</span></button>`:''};
A.revt=()=>{const a=$('.notes'),hs=[...a.querySelectorAll(':scope>h2')],o=OPEN[arg]||=new Set([0]),j=jump;jump=null;
 if(j!=null)o.add(j);if(U.last?.t!==arg){U.last={t:arg,s:0,h:hs[0]?.textContent||''};saveUI()}
 QA=lastAns();const pq=pqHead(a);if(pq)pq.dataset.pq=1;pastQs(a,TM[arg]);a.querySelectorAll('.ex:not(.exq)').forEach(exq);qprog();mountViz(a);wrapNoteTables(a);
 if(hs.length<2){$('[data-act=secall]')?.parentElement.remove();return secs_(a,arg)}
 noteSecs(a,{open:o,toggled:secLbl,read:(i,h)=>{U.last={t:arg,s:i,h:h.textContent};saveUI()},
  tools:i=>`${starBtn('s:'+arg+':'+i)}<button type="button" class="ib" data-act="tcopy" data-v="${i}" aria-label="Copy this section" title="Copy">${icon('copy')}</button><button type="button" class="ib" data-act="tai" data-v="${i}" aria-label="Ask AI about this section" title="Ask AI">${icon('spark')}</button>`});
 secs_(a,arg);secLbl();if(j!=null)setTimeout(()=>$('#s'+j)?.scrollIntoView({block:'start'}))}; // after go() has scrolled to the top
Object.assign(act,{cont(){jump=U.last.s;go('revt',U.last.t)},rev(){go('rev')},mod(v){go('revs',v)},topen(v){go('revt',v)},
tdone(v){S.done[v]=isDone(v)?-Date.now():Date.now();save();render();sync()},
secall(){const ds=[...document.querySelectorAll('.notes .sec')],o=ds.some(d=>!d.open);ds.forEach(d=>d.open=o)},
tprac(v){const t=TM[v];prac(shuf(tq(t)).map(q=>q.i),'Practice: '+t.name)}});
// repeat % per section: each past question of the topic goes to the content section that shares most of its words (rarer words count more, long sections do not win by size)
// ponytail: word-overlap guess, not a hand mapping; a wrong pick only moves a question between sibling sections
const META=/past questions|questions, solved|recap|^practice|^quiz|^diagrams|^numericals|mcq|look-alike|^start here|^सार$|^अभ्यास|^चित्रों में/i,WD=x=>new Set(x.replace(/<[^>]+>/g,' ').toLowerCase().match(/[\p{L}\p{M}\p{N}]{3,}/gu)||[]);let SQ=[];
// best group for each question; groups: [{w:wordSet,q:[]}]
function match_(Q,G){const df={};G.forEach(c=>c.w.forEach(k=>df[k]=(df[k]||0)+1));let other=0;
 for(const q of Q){let b=null,bs=0;for(const c of G){let sc=0;WD(q.x+' '+q.o.join(' ')).forEach(k=>{if(c.w.has(k))sc+=1/df[k]});sc/=Math.sqrt(c.w.size||1);if(sc>bs){bs=sc;b=c}}b?b.q.push(q):other++}return other}
const chip_=(q,n,avg,h)=>hchip(100*q.length/n,q.length,avg).replace('<span','<button type="button" data-act="sprac" data-v="'+(SQ.push([q.map(x=>x.i),h])-1)+'"').replace('</span>','</button>');
function secs_(a,id){const Q=tq(TM[id]),C_=[...a.querySelectorAll(':scope>.sec')].filter(d=>{const h=d.querySelector('h2');return !h.dataset.pq&&!META.test(h.textContent.trim())}).map(d=>({d,w:WD(d.querySelector('.body').textContent),q:[]}));SQ=[];
 if(!Q.length||!C_.length)return;const other=match_(Q,C_);
 C_.forEach(c=>{if(!c.q.length)return;c.d.querySelector('.sa').insertAdjacentHTML('beforebegin',chip_(c.q,Q.length,Q.length/C_.length,c.d.querySelector('h2').textContent));
  // one level deeper: the section's h3 parts, text from each h3 to the next
  const hs=[...c.d.querySelectorAll(':scope>.body>h3')];if(hs.length<2||c.q.length<2)return;
  const G=hs.map(h=>{let t=h.textContent;for(let x=h.nextElementSibling;x&&x.tagName!=='H3';x=x.nextElementSibling)t+=' '+x.textContent;return{h,w:WD(t),q:[]}});match_(c.q,G);
  G.forEach(g=>{if(g.q.length)g.h.insertAdjacentHTML('beforeend',' '+chip_(g.q,Q.length,Q.length/C_.length,g.h.textContent))})});
 const p=$('#unc');if(other&&p){p.hidden=false;p.textContent=`${other} of ${Q.length} past questions did not match one section. Practise them below.`}}
// Quick glance: one subject's topics by how often they were asked, each with its past questions and answers, and the subject's formulas and key facts
const FX={},RP={};D.rep.forEach(g=>g.forEach(i=>RP[i]=g.length));
const facts=m=>FX[m.id]??=mtop(m).flatMap(t=>{const d=document.createElement('template'),seen=new Set();d.innerHTML=C.mth(D.notes[t.id]||'');
 return [...d.content.querySelectorAll('.eq,.fx,mark.hi')].map(e=>e.classList.contains('eq')?e:e.closest('li,p,td,dd')||e).filter(e=>!seen.has(e)&&seen.add(e)).map(e=>({t,h:e.innerHTML}))});
V.glance=()=>{const m=D.mods.find(x=>x.id===arg)||D.mods[0],L=mtop(m).map(t=>[t,tq(t)]).filter(x=>x[1].length).sort((a,b)=>b[1].length-a[1].length),nq=L.reduce((s,x)=>s+x[1].length,0),F=facts(m);
return `<div class="topic"><h1>Quick glance</h1>${pick('chips','glance',D.mods.map(x=>[x.id,x.name]),m.id,'Subject')}
${F.length?`<details class="card gl" open><summary><h2 class="grow">Formulas and key facts</h2><span class="sm mut num">${F.length}</span>${icon('dn')}</summary><div class="facts">${F.map(f=>`<div class="fact"><div>${f.h}</div><button type="button" class="lnk sm" data-act="topen" data-v="${f.t.id}">${esc(f.t.name)}</button></div>`).join('')}</div></details>`:''}
<h2>Most asked topics</h2><p class="sm mut" style="margin-top:-8px">${nq} past questions. Open a topic for its questions with answers.</p>
${L.map(([t,Q])=>`<details class="card gl"><summary><div class="grow"><b>${esc(t.name)}</b>${bar(100*Q.length/L[0][1].length)}</div>${hchip(100*Q.length/nq,Q.length,nq/L.length)}${icon('dn')}</summary><div class="stack" data-t="${t.id}"></div></details>`).join('')||'<p class="mut">No past questions in this subject.</p>'}</div>`};
A.glance=()=>document.querySelectorAll('.gl [data-t]').forEach(b=>{const d=b.parentElement;d.ontoggle=()=>{if(!d.open||b.childElementCount)return;
 b.innerHTML=tq(TM[b.dataset.t]).sort((x,y)=>yi(y.y)-yi(x.y)||x.n-y.n).map(q=>`<div class="gq"><div class="row"><span class="tag">${yq(q)}</span>${RP[q.i]?`<span class="tag bad">Asked ${RP[q.i]}×</span>`:''}<span class="grow"></span>${starBtn('q:'+q.i)}</div>${qhtml(q)}${optsHtml(q,1)}</div>`).join('')+btn('Open notes','topen',b.dataset.t,'l s')}});
Object.assign(act,{sprac(v){const[ids,h]=SQ[+v];prac(ids,'Practice: '+h)},rsort(v){U.rsort=v;saveUI();render()},glance(v){go('glance',v)}});
