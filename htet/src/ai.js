// Explain panel (right side): checked offline explanation (htet/explain/*.json), links to Revise and practice, and AI (api/ai.js) when on.
// AI needs the sync key and the hosted page; answers are shown, not saved.
const aiOn=()=>!!U.key&&location.protocol.startsWith('http');
// AI answers -> HTML: headings, lists, **bold**, `code`, ``` blocks; with tx also LaTeX in $..$ / $$..$$ / \(..\) / \[..\] (fractions, roots, powers, symbols).
// Offline explanations skip $ maths: they use $ for Excel references.
const TEX={'\\times':'×','\\div':'÷','\\cdot':'·','\\pm':'±','\\le':'≤','\\leq':'≤','\\ge':'≥','\\geq':'≥','\\ne':'≠','\\neq':'≠','\\approx':'≈','\\equiv':'≡','\\pi':'π','\\theta':'θ','\\alpha':'α','\\beta':'β','\\gamma':'γ','\\delta':'δ','\\Delta':'Δ','\\lambda':'λ','\\mu':'μ','\\sigma':'σ','\\Sigma':'Σ','\\sum':'Σ','\\omega':'ω','\\phi':'φ','\\infty':'∞','\\to':'→','\\rightarrow':'→','\\Rightarrow':'⇒','\\leftarrow':'←','\\leftrightarrow':'↔','\\iff':'⇔','\\circ':'°','\\degree':'°','\\in':'∈','\\notin':'∉','\\cup':'∪','\\cap':'∩','\\subset':'⊂','\\subseteq':'⊆','\\land':'∧','\\wedge':'∧','\\lor':'∨','\\vee':'∨','\\neg':'¬','\\lnot':'¬','\\oplus':'⊕','\\angle':'∠','\\triangle':'△','\\therefore':'∴','\\because':'∵','\\ldots':'…','\\cdots':'⋯','\\dots':'…','\\%':'%','\\$':'$','\\_':'_','\\{':'{','\\}':'}','\\,':' ','\;':' ','\\:':' ','\\!':'','\\quad':'  ','\\qquad':'   ','\\left':'','\\right':'','\\displaystyle':'','\\\\':'<br>'};
function tex(s){let o='',i=0;
 const arg=()=>{while(s[i]===' ')i++;if(s[i]==='{'){let d=0,j=i;for(;j<s.length;j++){if(s[j]==='{')d++;else if(s[j]==='}'&&!--d)break}const x=s.slice(i+1,j);i=j+1;return tex(x)}
  if(s[i]==='\\'){const m=s.slice(i).match(/^\\([a-zA-Z]+|.)/);i+=m[0].length;return TEX[m[0]]??m[1]}return s[i++]||''};
 while(i<s.length){const c=s[i];
  if(c==='\\'){const m=s.slice(i).match(/^\\([a-zA-Z]+|.?)/),k=m[1];i+=m[0].length;
   if(/^[dt]?frac$/.test(k)){const a=arg(),b=arg();o+=`<span class="fr"><span>${a}</span><span>${b}</span></span>`}
   else if(k==='sqrt'){let n='';if(s[i]==='['){const j=s.indexOf(']',i);n=s.slice(i+1,j);i=j+1}o+=(n?`<sup>${tex(n)}</sup>`:'')+`<span class="rt">√<span>${arg()}</span></span>`}
   else if(/^(text|mathrm|mathbf|textbf|mathit|operatorname|boxed)$/.test(k))o+=arg();
   else if(k==='overline'||k==='bar')o+=`<span class="ov">${arg()}</span>`;
   else o+=TEX[m[0]]??k;continue}
  if(c==='^'||c==='_'){i++;const x=arg();o+=c==='^'?`<sup>${x}</sup>`:`<sub>${x}</sub>`;continue}
  if(c==='{'||c==='}'){i++;continue}
  o+=c;i++}
 return o}
function md(s,tx){const B=[],keep=h=>`\u0001${B.push(h)-1}\u0001`,inl=x=>C.mth(x.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>'));
 s=esc(s).replace(/```[\w+-]*\n?([\s\S]*?)```/g,(_,c)=>keep(`<pre><code>${c.replace(/\n$/,'')}</code></pre>`)).replace(/`([^`\n]+)`/g,(_,c)=>keep(`<code>${c}</code>`));
 if(tx)s=s.replace(/\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]/g,(_,a,b)=>keep(`<div class="mb">${tex(a||b)}</div>`)).replace(/\\\((.+?)\\\)|\$(?=\S)([^$\n]+?)\$/g,(_,a,b)=>keep(`<span class="mi">${tex(a||b)}</span>`));
 let o='',L='';const end=()=>{if(L){o+=`</${L}>`;L=''}};
 for(const l of s.split('\n')){let m;
  if(/^\s*\u0001\d+\u0001\s*$/.test(l)){end();o+=l.trim()}
  else if(m=l.match(/^\s*#{1,4}\s+(.+)/)){end();o+=`<h4>${inl(m[1])}</h4>`}
  else if(m=l.match(/^\s*[-*•]\s+(.+)/)){if(L!=='ul'){end();o+='<ul>';L='ul'}o+=`<li>${inl(m[1])}</li>`}
  else if(m=l.match(/^\s*(\d+)[.)]\s+(.+)/)){if(L!=='ol'){end();o+=`<ol start="${m[1]}">`;L='ol'}o+=`<li>${inl(m[2])}</li>`}
  else if(!l.trim())end();
  else{end();o+=`<p>${inl(l)}</p>`}}
 end();return o.replace(/\u0001(\d+)\u0001/g,(_,k)=>B[k])}
let aiCtx='',aiQid='',QZ=[],aiHist=[];
function panel(title,body,ask){const p=$('#side');aiHist=[];p.innerHTML=`<div class="sh-h"><span class="sh-ic">${icon('spark')}</span><h2 class="grow">${esc(title)}</h2><button type="button" class="ib" data-act="sclose" aria-label="Close">${icon('x')}</button></div><div class="sh-b"><div class="stack">${body}<div id="aiout" class="ai-out" role="status" aria-live="polite"></div></div></div>${ask&&aiOn()?`<div class="sh-f">${aiBox(ask)}</div>`:''}`;p.hidden=false;document.body.classList.add('side-open');p.querySelector('[data-act=sclose]').focus({preventScroll:true})}
const aiOff=()=>`<p class="sm mut">${location.protocol.startsWith('http')?'AI turns on once the sync key is in (Settings).':'AI works on the online version of this page.'} The copy buttons on Learn topics copy a ready question you can paste into any AI app.</p>`;
async function aiCall(q,mode){const r=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+U.key},body:JSON.stringify({q,mode,exam:X.ws})}),j=await r.json().catch(()=>({}));
 if(!r.ok||!j.text)throw Error(j.error||'Server error '+r.status);return j.text}
// shows the answer in the open panel (unless another panel replaced it) and returns the text
async function askAI(q,mode,label){const o=$('#aiout');if(!o)return;const b=document.createElement('div');b.className='turn';b.innerHTML=(label?`<p class="ai-q">${esc(label)}</p>`:'')+'<p class="mut">Thinking…</p>';o.append(b);b.scrollIntoView({block:'nearest'});
 try{const x=await aiCall(q,mode);if(b.isConnected){b.lastChild.outerHTML=`<div class="ai-txt">${md(x,1)}</div>`;aiHist.push([label||'',x])}return x}
 catch(e){if(b.isConnected)b.lastChild.outerHTML=`<p class="mut">Not answered: ${esc(e.message)}</p>`}}
const aiQ=q=>`${X.short} ${yl(q.y)} Q${q.n} (${sn(sub(q))}: ${tn(q.t)})\n${q.x}\n${q.o.map((o,k)=>AB[k]+') '+o).join('\n')}\n`+(q.a==='*'?'Official key: mark given to everyone (question was faulty).':'Official answer: '+q.a.map(k=>AB[k-1]).join(' or '))+(q.note?`\nNote: ${q.note}`:'')+(D.ex[q.i]?`\nChecked explanation (build on it): ${D.ex[q.i]}`:'');
const aiBox=ph=>`<form class="row ai-ask" data-aiform style="flex-wrap:nowrap"><input class="inp grow" id="aiq" placeholder="${esc(ph)}" autocomplete="off" enterkeyhint="send" maxlength="500">${btn('Ask','aiask','','p')}</form>`;
Object.assign(act,{
 ai(v){const q=Qm[v];if(view==='view'&&!vshow(q))act.veye(v);const t=TT[q.t],n=pool(x=>x.t===q.t).length;aiCtx=aiQ(q);aiQid=q.i;
  panel(yl(q.y)+' Q'+q.n,`<p class="sm mut">${esc(sn(sub(q)))}: ${esc(tn(q.t))}</p><div class="ai-txt ex">${D.ex[q.i]?md(D.ex[q.i]):`Explanation for this question is coming. Answer: ${q.a==='*'?'mark given to everyone':q.a.map(k=>AB[k-1]).join(' or ')}.`}</div>
<div class="row">${t?btn('Notes: '+esc(TM[t].name),'topen',t,'l s'):''}${btn(`Practise similar (${n})`,'topic',q.t,'l s')}</div>
${aiOn()?`<div class="stack" style="gap:10px"><div>${btn(icon('spark')+'Explain in detail with AI','aiex','','p')}</div><p class="sm mut">Full solution, the fast exam method and why the other options are wrong.</p></div>`:aiOff()}`,'Ask a follow-up')},
 async aiex(){const i=aiQid,x=await askAI(aiCtx,'explain','Explain in detail'),m=x&&x.match(/Doubtful key:\s*([^\n]+)/i);if(m){U.doubt={...U.doubt,[i]:m[1].replace(/\*\*/g,'').slice(0,300)};saveUI()}},
 // follow-ups carry the last two answers, trimmed so the request stays under the server's 8000 characters
 aiask(){if(isInterviewView())return interviewAiFollowup();const v=$('#aiq').value.trim();if(!v)return;$('#aiq').value='';const t=(aiHist.length?'\nEarlier in this chat:\n'+aiHist.slice(-2).map(([q,a])=>`${q?'Q: '+q+'\n':''}A: ${a.slice(0,1400)}`).join('\n'):'')+'\nStudent asks: '+v;askAI(aiCtx.slice(0,7800-t.length)+t,undefined,v)},
 // floating AI button: on a Learn topic the AI gets that topic's notes, elsewhere a general tutor
 aiopen(){if(!$('#side').hidden)return closeSide();if(isInterviewView())return act.ivai(ivCurScope());if(view==='revt')return act.tai('');
  aiCtx=`Student preparing for the ${X.full}.\n`;
  panel('Ask AI',aiOn()?'<p class="sm mut">Ask anything from the syllabus. Open a Learn topic first and the AI also reads its notes.</p>':aiOff(),X.egAsk);$('#aiq')?.focus()},
 // Learn: copy or ask about a topic (v '') or one section (v = its number)
 tcopy(v){const s=lsec(v);copy(easy(s)+'\n\n'+lctx(s))},
 tai(v){const s=lsec(v);panel(s.h||s.t.name,`<p class="sm mut">${esc(s.t.m.name)}: ${esc(s.t.name)}</p>${aiOn()?`<div class="row">${btn('Explain simply','aisimple',v,'l s')}${btn('Quiz me','aiquiz',s.t.id,'l s')}${btn(icon('copy')+'Copy','tcopy',v,'l s')}</div>`:aiOff()+`<div>${btn(icon('copy')+'Copy','tcopy',v,'l s')}</div>`}`,'Ask about this '+(s.h?'section':'topic'));
  aiCtx=lctx(s).slice(0,6500)+'\n';matchMedia('(pointer:fine)').matches&&$('#aiq')?.focus({preventScroll:true})},
 aisimple(v){const s=lsec(v);askAI(aiCtx+'\n'+easy(s),'simple','Explain simply')},
 sclose(){closeSide()}});
document.addEventListener('submit',e=>{if(e.target.matches('[data-aiform]')){e.preventDefault();act.aiask()}});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#side').hidden&&!$('#dlg').open)closeSide()});

// AI study tools. Topic links are worked out here, so they are right even when the AI is not.
const daysLeft=()=>D.date?Math.max(0,Math.ceil((new Date(...D.date)-Date.now())/864e5)):0,daysTxt=()=>daysLeft()||'not announced';
const lostBy=qs=>{const m={};for(const q of qs)(m[q.t]=m[q.t]||[]).push(q);return Object.entries(m).sort((a,b)=>b[1].length-a[1].length)};
const reviseRow=tags=>{const ids=[...new Set(tags.map(g=>TT[g]).filter(Boolean))].slice(0,8);return ids.length?`<div class="stack" style="gap:8px"><p class="sm mut">Revise these topics</p><div class="row">${ids.map(id=>btn(esc(TM[id].name),'topen',id,'l s')).join('')}</div></div>`:''};
const accLines=L=>{const a=C.acc(D.qs,L,sub);return Object.entries(a).sort((x,y)=>x[1].pct-y[1].pct).map(([s,v])=>`${sn(s)}: ${Math.round(v.pct)}% of ${v.n}`).join('; ')};
// doubtful keys: notes in the checked explanations, notes on the paper, and AI flags from "Explain in detail"
const doubts=()=>D.qs.map(q=>{const m=(D.ex[q.i]||'').match(/\*\*(?:Note|टिप्पणी):\*\*\s*([^\n]+)/),a=(U.doubt||{})[q.i],w=[m&&m[1],q.note,a&&'AI: '+a].filter(Boolean);return w.length?{q,w}:null}).filter(Boolean);
let kf='all';
V.keys=()=>{const all=doubts(),L=all.filter(x=>kf==='all'||(kf==='ai'?(U.doubt||{})[x.q.i]:sub(x.q)===kf)),subs=[...new Set(all.map(x=>sub(x.q)))];
return `<div class="stack"><div>${btn('Progress','prog','','l s')}</div><div><h1>Doubtful keys</h1><p class="mut" style="margin-top:4px">${all.length} questions where the checked explanation, the answer source or the AI thinks the key may be wrong. Past papers were marked by the official key, so learn why it was chosen and what is actually right.</p></div>
${pick('chips','kf',[['all','All'],...(Object.keys(U.doubt||{}).length?[['ai','Flagged by AI']]:[]),...subs.map(s=>[s,sn(s)])],kf,'Show')}
<div class="card">${L.map(({q,w})=>`<div class="li"><div class="grow stack" style="gap:4px"><p class="sm mut">${yl(q.y)} Q${q.n} · ${esc(sn(sub(q)))}: ${esc(tn(q.t))} · key ${q.a==='*'?'mark to all':q.a.map(k=>AB[k-1]).join(' or ')}</p><p>${fm(q.x.length>160?q.x.slice(0,160)+'…':q.x)}</p>${w.map(x=>`<p class="sm">${md(x)}</p>`).join('')}</div>${btn('Explain','ai',q.i,'l s')}</div>`).join('')||'<p class="mut">Nothing here.</p>'}</div></div>`};
Object.assign(act,{keys(){kf='all';go('keys')},kf(v){kf=v;render()},
 // after a mock
 aiwhy(v){const t=S.attempts.find(x=>x.id===+v),r=res(t),Q=qsOf(t.ids),lost=Q.filter(q=>q.a!=='*'&&!C.ok(q,t.ans[q.i])),by=lostBy(lost),
  ctx=`Mock: ${t.label}. Score ${r.pts?mk(r.m):r.c} of ${mk(r.max)}; pass mark ${passMark(t.ids.length)}; ${r.w} wrong, ${r.s} skipped; time ${fmt(t.time)}. Days to the exam: ${daysTxt()}.\nMarks lost by topic (wrong + skipped):\n`+
  by.map(([g,l])=>`- ${sn(sub(l[0]))}: ${tn(g)}: ${l.length} (${l.filter(q=>!t.ans[q.i]).length} skipped)`).join('\n')+'\nWrong answers:\n'+
  lost.filter(q=>t.ans[q.i]).slice(0,30).map(q=>`- ${tn(q.t)}: ${q.x.slice(0,110).replace(/\s+/g,' ')} | chose ${AB[t.ans[q.i]-1]}, answer ${q.a.map(k=>AB[k-1]).join('/')}`).join('\n');
  panel('Why I lost marks',`<p class="sm mut">${esc(t.label)}: ${lost.length} marks lost in ${by.length} topics.</p>${reviseRow(by.map(x=>x[0]))}`);askAI(ctx.slice(0,7900),'review')},
 // Revise topic
 async aiquiz(v){const t=TM[v],ex=shuf(tq(t)).slice(0,3).map(q=>`${q.x.slice(0,300)} | ${q.o.join(' | ')}`).join('\n');
  panel('Quiz: '+t.name,`<p class="sm mut">5 new questions in ${X.short==='HP'?'Haryana Police':X.short} style, written by AI. If one looks wrong, check it against the notes.</p>`);const o=$('#aiout');o.innerHTML='<p class="mut">Writing questions…</p>';
  try{const L=JSON.parse(await aiCall(`Language: ${t.m.id==='hin'?'Hindi':'English'}. Syllabus topic: ${t.m.name} > ${t.name}. Official syllabus text: ${t.syl}\n${ex?'Sample past exam questions on it:\n'+ex:''}`,'quiz'));
   QZ=(Array.isArray(L)?L:[]).filter(x=>x&&typeof x.q==='string'&&Array.isArray(x.o)&&x.o.length===4&&x.o.every(y=>typeof y==='string')&&[1,2,3,4].includes(+x.a)).slice(0,5);
   if(!QZ.length)throw Error('the AI sent no usable questions');if($('#aiout')===o)o.innerHTML=QZ.map((x,i)=>qzCard(x,i)).join('')+`<div>${btn('5 more questions','aiquiz',v,'l s')}</div>`}
  catch(e){if($('#aiout')===o)o.innerHTML=`<p class="mut">Not made: ${esc(e.message)}</p>`}},
 qz(v){const[i,k]=v.split(':').map(Number);$('#qz'+i).outerHTML=qzCard(QZ[i],i,k)},
 // home
 aiplan(){const today=new Date().toDateString(),L=C.latest(S.attempts),w=C.weak(C.acc(D.qs,L,q=>q.t),3),f=full().slice(-3).map(t=>mk(res(t).m)),
  undone=D.mods.map(m=>{const T=mtop(m),n=T.filter(t=>!isDone(t.id));return `${m.name} (${m.marks} marks): ${T.length-n.length} of ${T.length} topics revised${n.length?'; not yet: '+n.slice(0,6).map(t=>t.name).join(', '):''}`}).join('\n'),
  ctx=`Date: ${today}. Days to the exam: ${daysTxt()}. Pass mark ${passMark()} of ${X.max}.\nLast full mocks: ${f.join(', ')||'none yet'}.\nAccuracy by subject (latest answers): ${accLines(L)||'no answers yet'}.\nWeak topics (under 60%): ${w.map(tn).join(', ')||'none yet'}.\nRevise progress:\n${undone}`;
  panel("Today's plan",`<p class="sm mut">${daysLeft()?daysLeft()+' days to go. ':''}Made from your mock answers and the topics you've ticked in Learn.</p>${reviseRow(w)}<div class="row">${w.length?btn('Practise weak topics','weak','','l s'):''}${btn('Make a new plan','aiplan2','','l s')}</div>`);
  if(U.plan?.d===today){$('#aiout').innerHTML=`<div class="ai-txt">${md(U.plan.x,1)}</div>`;return}
  askAI(ctx,'plan').then(x=>{if(x){U.plan={d:today,x};saveUI()}})},
 aiplan2(){delete U.plan;saveUI();act.aiplan()}});
const qzCard=(x,i,p)=>`<div class="card flat stack" id="qz${i}" style="gap:10px"><p><b>${i+1}.</b> ${esc(x.q)}</p><div class="opts t">${x.o.map((o,k)=>`<button type="button" data-act="qz" data-v="${i}:${k+1}" class="${p?(k+1===+x.a?'ok':k+1===p?'bad':''):''}" ${p?'disabled':''}><span class="omr">${p&&k+1===+x.a?'✓':p&&k+1===p?'✗':AB[k]}</span><span>${esc(o)}</span></button>`).join('')}</div>${p?`<p class="sm">${p===+x.a?'<b>Correct.</b>':`<b>Answer: ${AB[x.a-1]}.</b>`} ${esc(x.why||'')}</p>`:''}</div>`;

// Learn page text for the AI and the copy button: section (or whole notes) as plain lines, x² kept as x^2
const plain=e=>{const c=e.cloneNode(true);c.querySelectorAll('figure,svg,button,.no,.viz,.heat').forEach(x=>x.remove());c.querySelectorAll('sup').forEach(x=>x.textContent='^'+x.textContent);
 return [...c.querySelectorAll('h2,h3,h4,p,li,pre,tr')].filter(x=>!x.parentElement.closest('p,li,pre,tr')).map(x=>(x.tagName==='TR'?[...x.cells].map(y=>y.textContent.trim()).join(' | '):x.textContent).replace(/\s+/g,' ').trim()).filter(Boolean).join('\n')};
const lsec=v=>{const t=TM[arg],d=v===''||v==null?null:$('#s'+v);return{t,h:d?d.querySelector('summary h2').textContent:'',x:(d?plain(d):D.notes[t.id]?plain($('.notes')):'')||t.syl}};
const easy=({h})=>`Explain this ${h?'section of a topic':'topic'} from the ${X.full} syllabus in the simplest way possible, with simple everyday examples. Then give 3 quick points to remember for the exam.`;
const lctx=({t,h,x})=>`Subject: ${t.m.name}\nTopic: ${t.name}${h?'\nSection: '+h:''}\nNotes:\n${x}`;
async function copy(x){try{await navigator.clipboard.writeText(x)}catch{const t=document.createElement('textarea');t.value=x;document.body.append(t);t.select();document.execCommand('copy');t.remove()}toast('Copied. Paste it into any AI app.')}
function toast(m){let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';t.setAttribute('role','status');document.body.append(t)}t.textContent=m;t.classList.add('on');clearTimeout(t.h);t.h=setTimeout(()=>t.classList.remove('on'),1800)}
