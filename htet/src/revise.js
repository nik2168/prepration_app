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
<div class="grid"><button type="button" class="card paper tint" data-go="guide"><b>Exam guide</b><span class="sm">Dates, pass marks, cutoffs and the 30-day plan.</span></button><button type="button" class="card paper tint" data-go="rep"><b>What repeats</b><span class="sm">Which topics gave the most marks in past papers.</span></button></div></div>`;
V.revs=()=>{const m=D.mods.find(x=>x.id===arg),L=mtop(m),d=L.filter(t=>isDone(t.id)).length,nq=L.reduce((s,t)=>s+tq(t).length,0);
return `<div class="topic"><div>${btn(icon('back')+'Learn','rev','','l s')}</div>${mcover(m)}<h1>${esc(m.name)}</h1>
<div class="kpis">${kpi('grid','Topics',L.length)}${kpi('ok','Done',d+' of '+L.length)}${kpi('prog','Marks',m.marks)}${kpi('mock','Past questions',nq)}</div><hr class="dash">
<div class="secs">${m.units.map((u,i)=>`<details class="sec" open><summary>${icon('dn')}<span class="no">${two(i)}</span><h2 class="grow">${esc(u.name)}</h2><span class="sm mut num">${u.topics.filter(t=>isDone(t.id)).length}/${u.topics.length}</span></summary><div class="body">${u.topics.map(t=>{const n=tq(t).length,im=thumb(t.id);return `<div class="trow">${im?`<img class="th" src="${im}" alt="" loading="lazy">`:`<span class="th">${icon('book')}</span>`}<div class="grow"><button type="button" class="lnk" data-act="topen" data-v="${t.id}">${esc(t.name)}</button><p class="sm mut">${n?n+' past question'+(n===1?'':'s'):'Not asked yet'}${D.notes[t.id]?'':', notes coming'}</p></div>${tick_(t.id,t.name)}</div>`}).join('')}</div></details>`).join('')}</div></div>`};
V.revt=()=>{const t=TM[arg],Q=tq(t),G=D.rep.map((g,i)=>[g,i]).filter(([g])=>t.tags.includes(Qm[g[0]].t)),has=!!D.notes[t.id],[cov,n]=splitCover(C.mth(D.notes[t.id]||'')),
 secs=(n.match(/<h2[\s>]/g)||[]).length,min=Math.max(1,Math.round(n.replace(/<[^>]+>/g,' ').split(/\s+/).filter(Boolean).length/180));
return `<div class="topic"><div>${btn(icon('back')+esc(t.m.name),'mod',t.m.id,'l s')}</div>${cov}
<div class="row bet" style="flex-wrap:nowrap;align-items:flex-start"><h1 class="grow">${esc(t.name)}</h1>${tick_(t.id,t.name)}</div>
<div class="kpis">${kpi('mock','Past questions',Q.length)}${has?kpi('grid','Sections',secs)+kpi('clock','Read time',min+' min'):''}${kpi('prog','Subject marks',t.m.marks)}</div>
<p class="sm syl"><b>Syllabus:</b> ${esc(t.syl)}</p><hr class="dash">
<div class="row">${btn(icon('spark')+'Explain simply with AI','tai','','p s')}${btn(icon('copy')+'Copy topic','tcopy','','l s')}</div>
${has?`<div class="row bet"><span class="sm mut">Tap a section to open it</span>${btn('Expand all','secall','','l s')}</div>`:''}
<article class="notes">${has?n:'<p class="mut">Notes for this topic are coming. Practise its past questions meanwhile.</p>'}</article>
<div class="row">${btn(`Practise ${Q.length} past question${Q.length===1?'':'s'}`,'tprac',t.id,'p',!Q.length)}${btn(icon('back')+'Back to '+esc(t.m.name),'mod',t.m.id,'l')}</div>
${G.length?`<section class="card"><h2>Asked again</h2>${G.map(([g,i])=>`<div class="li"><span class="b y" style="width:40px;height:40px">${g.length}×</span><p class="grow sm num">${g.map(x=>Qm[x].y+' Q'+Qm[x].n).join(', ')}</p>${btn('Try','grp',i,'s')}</div>`).join('')}</section>`:''}</div>`};
// wrap each top-level h2 and what follows it in a numbered <details>; open ones are remembered per topic, since ticking done re-renders
const OPEN={},secLbl=()=>{const b=$('[data-act=secall]');if(b)b.textContent=[...document.querySelectorAll('.notes .sec')].every(d=>d.open)?'Collapse all':'Expand all'};
// "HTET 2020 Q74 ..." example blocks -> question card: stem, options with the key ticked, solution as steps
function exq(e){const f=e.firstElementChild,b=f?.tagName==='P'?f.firstElementChild:f,m=b?.tagName==='B'&&b.textContent.match(/^HTET (20\d\d) Q(\d+)/),q=m&&Qm[m[1]+'_'+m[2]];if(!q)return;
 let s=e.innerHTML,k=s.indexOf(b.outerHTML);s=s.slice(k+b.outerHTML.length).replace(/<\/?p>/g,'<br>');
 // drop the restated question and key line: everything up to the bold key ("<b>Key: C</b>", "Key: <b>B ...</b>", "<b>C, ...</b>")
 if(k=s.match(/^[^]*?(<b>\s*(Key|Answer|उत्तर)\b[^]*?<\/b>|(Key|Answer|उत्तर)\s*:?\s*<b>[^]*?<\/b>)/i))s=s.slice(k[0].length);
 else if((k=s.match(/^[^]*?<b>\s*[A-D][,.)\s][^]*?<\/b>/))&&k[0].length<400)s=s.slice(k[0].length);
 s=s.replace(/^([\s.:;,]|<br>|\(key [^)]*\))*/i,'').trim();
 // block elements (trap box, list, table) stay whole after the steps
 const bi=s.search(/<(div|ul|ol|table|pre|figure)\b/),tail=bi<0?'':s.slice(bi);if(bi>=0)s=s.slice(0,bi);
 // ponytail: sentence split is a heuristic (". " + capital); a bad split is fixed by editing that note
 let st=s.split(/<br\s*\/?>/).flatMap(p=>p.split(/(?<=[.?!।])\s+(?=[A-Z(<ऀ-ॿ])/)).map(x=>x.trim()).filter(x=>x.replace(/<[^>]+>/g,'').trim());
 // drop leading steps that only restate the question or options (already shown above)
 const W=x=>x.replace(/<[^>]+>/g,' ').toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)||[],QW=new Set(W(q.x+' '+q.o.join(' ')));
 while(st.length){const w=W(st[0]);if(w.length&&w.filter(x=>QW.has(x)).length/w.length>=.8)st.shift();else break}
 e.className='ex exq';
 const sol=st.length||tail?`<p class="sol">Solution</p>${st.length>2?`<ol class="steps">${st.map(x=>`<li>${x}</li>`).join('')}</ol>`:st.length?`<p>${st.join(' ')}</p>`:''}${tail}`:'';
 // answer and solution hidden until asked for; shown ones are remembered while the page is open (ticking done re-renders)
 const draw=()=>{const on=SHOWN.has(q.i);e.innerHTML=`<div class="row bet"><span class="tag">HTET ${q.y===2026?'July 2026':q.y} · Q${q.n}</span><button type="button" class="btn s ${on?'p':'l'} eye" aria-pressed="${on}" aria-label="${on?'Hide':'Show'} answer for ${q.y} question ${q.n}">${icon(on?'eye':'eyeoff')}<span>${on?'Hide answer':'Show answer'}</span></button></div>${qhtml(q)}${optsHtml(q,on)}${on?(q.a==='*'?'<p class="sm mut">Mark given to everyone.</p>':'')+sol:''}`;
  e.querySelector('.eye').onclick=()=>{on?SHOWN.delete(q.i):SHOWN.add(q.i);draw();e.querySelector('.eye').focus({preventScroll:true})}};
 draw()}
const SHOWN=new Set();
// last topic and section read in Learn (U.last), shown on Today and Learn as "Continue reading"
let jump=null;
const contCard=()=>{const l=U.last,t=l&&TM[l.t];return t?`<button type="button" class="next cont" data-act="cont"><div><p class="sm mut">Continue reading, ${esc(t.m.name)}</p><h3>${esc(t.name)}</h3><p class="sm mut">${l.h?`Section ${two(l.s)}: ${esc(l.h)}`:'Pick up where you left off.'}</p></div><span class="go">${icon('go')}</span></button>`:''};
A.revt=()=>{const a=$('.notes'),hs=[...a.querySelectorAll(':scope>h2')],o=OPEN[arg]||=new Set([0]),j=jump;jump=null;
 if(j!=null)o.add(j);if(U.last?.t!==arg){U.last={t:arg,s:0,h:hs[0]?.textContent||''};saveUI()}
 a.querySelectorAll('.ex').forEach(exq);
 if(hs.length<2){$('[data-act=secall]')?.parentElement.remove();return}
 hs.forEach((h,i)=>{const d=document.createElement('details'),s=document.createElement('summary'),b=document.createElement('div');d.className='sec';d.id='s'+i;b.className='body';
  for(let x=h.nextSibling;x&&x.nodeName!=='H2';x=h.nextSibling)b.append(x);
  h.before(d);h.className='grow';s.innerHTML=icon('dn')+`<span class="no">${two(i)}</span>`;s.append(h);s.insertAdjacentHTML('beforeend',`<span class="sa"><button type="button" class="ib" data-act="tcopy" data-v="${i}" aria-label="Copy this section" title="Copy">${icon('copy')}</button><button type="button" class="ib" data-act="tai" data-v="${i}" aria-label="Ask AI about this section" title="Ask AI">${icon('spark')}</button></span>`);d.append(s,b);d.open=o.has(i);
  d.ontoggle=()=>{d.open?o.add(i):o.delete(i);secLbl()};s.onclick=e=>{if(e.target.closest('.sa'))return e.preventDefault(); // copy / ask buttons: no toggle
  if(!d.open){U.last={t:arg,s:i,h:h.textContent};saveUI()}}}); // only a real tap counts as reading: setting .open in code fires toggle too
 secLbl();if(j!=null)setTimeout(()=>$('#s'+j)?.scrollIntoView({block:'start'}))}; // after go() has scrolled to the top
Object.assign(act,{cont(){jump=U.last.s;go('revt',U.last.t)},rev(){go('rev')},mod(v){go('revs',v)},topen(v){go('revt',v)},
tdone(v){S.done[v]=isDone(v)?-Date.now():Date.now();save();render();sync()},
secall(){const ds=[...document.querySelectorAll('.notes .sec')],o=ds.some(d=>!d.open);ds.forEach(d=>d.open=o)},
tprac(v){const t=TM[v];prac(shuf(tq(t)).map(q=>q.i),'Practice: '+t.name)}});
