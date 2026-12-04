// Flashcards from Learn notes: each quiz item (question -> answer) and each defined term (term -> meaning). Grades in S.fc[id]=[time,box,due], synced; newest time wins.
// ponytail: card id is topic:index, so editing a note's quizzes can shift grades onto a neighbour card; fine for revision
const CARDS={};
function cardsOf(id){if(CARDS[id])return CARDS[id];const d=document.createElement('template'),o=[];d.innerHTML=C.mth(D.notes[id]||'');
 d.content.querySelectorAll('.quiz').forEach(q=>{const s=q.querySelector('summary'),a=q.querySelector('summary~*');if(s&&a)o.push([s.innerHTML.replace(/^\s*Q\d+\.\s*/,''),[...q.children].filter(x=>x!==s).map(x=>x.innerHTML).join('<br>')])});
 d.content.querySelectorAll('.def').forEach(e=>{let c=null;for(const n of e.childNodes){if(n.nodeName==='B'&&n.textContent.trim()&&n.textContent.trim()!=='Definition'){c=[n.textContent.trim(),''];o.push(c)}else if(c)c[1]+=n.outerHTML||esc(n.textContent)}});
 return CARDS[id]=o.filter(c=>c[1].trim()).map((c,i)=>({id:id+':'+i,t:id,f:c[0],b:c[1]}))}
const fcDue=c=>{const g=S.fc[c.id];return g&&g[1]<4&&g[2]<=eod()},dueKeys=()=>Object.keys(S.fc).filter(k=>TM[k.split(':')[0]]&&fcDue({id:k}));
let deck=[],cpos=0,flip=false,ctally=[0,0],dk=null;
function deal(a){const all=a==='due'?[...new Set(dueKeys().map(k=>k.split(':')[0]))].flatMap(cardsOf).filter(fcDue):TM[a]?cardsOf(a):mtop(D.mods.find(m=>m.id===a)||{units:[]}).flatMap(t=>cardsOf(t.id)),rank=c=>fcDue(c)?0:!S.fc[c.id]?1:2;
 dk=a;deck=(TM[a]?all:shuf(all)).sort((x,y)=>rank(x)-rank(y)).slice(0,a==='due'||TM[a]?999:30);cpos=0;flip=false;ctally=[0,0]}
V.cards=()=>{if(dk!==arg)deal(arg);const c=deck[cpos],t=TM[arg],m=D.mods.find(x=>x.id===arg),back=t?btn(icon('back')+esc(t.name),'topen',t.id,'l s'):m?btn(icon('back')+esc(m.name),'mod',m.id,'l s'):btn(icon('back')+'Today','tday','','l s');
 if(!deck.length)return `<div class="topic"><div>${back}</div><h1>Flashcards</h1><p class="mut">${arg==='due'?'No cards are due today.':'No cards for this yet.'}</p></div>`;
 if(!c)return `<div class="topic"><div>${back}</div><h1>Done</h1><p class="mut">You knew ${ctally[1]} of ${deck.length}. Cards marked "again" come back tomorrow; known ones after 3, then 7 days.</p><div class="row">${btn('Go again','cagain',arg,'p')}${back}</div></div>`;
 return `<div class="topic fcw"><div class="row bet">${back}<span class="sm mut num">${cpos+1} of ${deck.length}</span></div>${bar(100*cpos/deck.length)}
<button type="button" class="fc ${flip?'on':''}" data-act="cflip" aria-label="${flip?'Answer shown':'Show answer'}">${t?'':`<span class="tag o">${esc(TM[c.t].name)}</span>`}<div class="fq">${c.f}</div>${flip?`<hr class="dash"><div class="fa">${c.b}</div>`:'<p class="sm mut">Tap or press space to see the answer</p>'}</button>
<div class="row fcb">${btn('Again <kbd>1</kbd>','cgrade','0','l grow',!flip)}${btn('Knew it <kbd>2</kbd>','cgrade','1','p grow',!flip)}</div></div>`};
A.cards=()=>{const f=$('.fc');if(!f)return;let x0=null;f.onpointerdown=e=>x0=e.clientX;f.onpointerup=e=>{const dx=x0==null?0:e.clientX-x0;x0=null;if(flip&&Math.abs(dx)>60){act.cgrade(dx>0?'1':'0')}}};
addEventListener('keydown',e=>{if(view!=='cards'||e.metaKey||e.ctrlKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;if(e.key===' '&&deck[cpos]){e.preventDefault();act.cflip()}else if(flip&&(e.key==='1'||e.key==='2'))act.cgrade(e.key==='2'?'1':'0')});
Object.assign(act,{cards(v){dk=null;go('cards',v)},cagain(v){deal(v);render()},tday(){go('today')},
cflip(){if(!deck[cpos])return;flip=!flip;render()},
cgrade(v){const c=deck[cpos];if(!c||!flip)return;const g=S.fc[c.id]||[0,0,0],I=[0,1,3,7,30],b=v==='1'?Math.min(g[1]+1,4):1;
 S.fc[c.id]=[Date.now(),b,Date.now()+I[b]*864e5-36e5];ctally[+v]++;cpos++;flip=false;save();render();sync()}});
