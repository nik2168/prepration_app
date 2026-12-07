// Search (Cmd/Ctrl+K, "/" or the search button) over topics, note sections and past questions; and stars on sections and questions (S.star[key]=+time starred / -time unstarred, synced)
let IDX=null;const strip=h=>h.replace(/<[^>]+>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
const secsOf=id=>[...(D.notes[id]||'').matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map(m=>strip(m[1]));
// one entry per note section: its heading, its h3 subheadings and its text (svg drawings left out)
const secIdx=t=>(D.notes[t.id]||'').replace(/<svg[\s\S]*?<\/svg>/g,'').split(/(?=<h2[\s>])/).filter(p=>p.startsWith('<h2')).map((p,i)=>{const h=strip(p.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)[1]),sub=[...p.matchAll(/<h3[^>]*>([\s\S]*?)<\/h3>/g)].map(m=>strip(m[1])).join(' · ');
 return{k:'s',id:t.id,i,l:h,s:t.name,h:(h+' '+sub+' '+t.name).toLowerCase(),body:strip(p),x:(h+' '+sub+' '+t.name+' '+strip(p)).toLowerCase()}});
function index(){return IDX??=[...Object.values(TM).flatMap(t=>[{k:'t',id:t.id,l:t.name,s:t.m.name,h:(t.name+' '+t.syl).toLowerCase(),x:(t.name+' '+t.syl).toLowerCase()},...secIdx(t)]),...D.qs.map(q=>({k:'q',q,l:strip(q.x),s:yl(q.y)+' Q'+q.n,h:'',x:strip(q.x+' '+q.o.join(' ')).toLowerCase()}))]}
// a few words around the first match in a section's text
const snip=(e,w)=>{const t=e.body,i=t.toLowerCase().indexOf(w[0]);return i<0?'':(i>60?'…':'')+t.slice(Math.max(0,i-60),i+100)+'…'};
const qcard=q=>`<details class="gq sq"><summary><span class="tag">HTET ${q.y===2026?'July 2026':q.y} · Q${q.n}</span> ${esc(strip(q.x)).slice(0,160)}</summary>${qhtml(q)}${optsHtml(q,1)}<div class="row">${starBtn('q:'+q.i)}${TT[q.t]?btn('Open notes','topen',TT[q.t],'l s'):''}</div></details>`;
function results(v){const w=v.toLowerCase().split(/\s+/).filter(Boolean);if(!w.length)return '<p class="sm mut">Topics, sections and past questions. Try "stack", "compound interest" or "Panipat".</p>';
 const r=index().filter(e=>w.every(x=>e.x.includes(x))),rank=e=>e.k==='t'?0:e.k==='s'&&w.every(x=>e.h.includes(x))?1:e.k==='s'?3:2;r.sort((a,b)=>rank(a)-rank(b));
 return r.length?r.slice(0,25).map(e=>e.k==='q'?qcard(e.q):`<button type="button" class="sres" data-act="${e.k==='t'?'topen':'sjump'}" data-v="${e.k==='t'?e.id:e.id+':'+e.i}"><span class="tag ${e.k==='t'?'':'o'}">${e.k==='t'?'Topic':'Section'}</span><span class="grow"><b>${esc(e.l)}</b><span class="sm mut">${esc(e.s)}</span>${e.k==='s'&&!w.every(x=>e.h.includes(x))?`<span class="sm">${esc(snip(e,w))}</span>`:''}</span>${icon('go')}</button>`).join('')+(r.length>25?`<p class="sm mut">${r.length-25} more. Add a word to narrow it down.</p>`:''):'<p class="sm mut">Nothing found.</p>'}
function find(){sheet(`<div class="row bet"><h2>Search</h2><button type="button" class="ib" data-close aria-label="Close">${icon('x')}</button></div><input class="inp" id="fq" type="search" placeholder="Search notes and questions" autocomplete="off" aria-label="Search"><div class="fres stack"></div>`);
 const i=$('#fq'),o=$('.fres');let t;i.oninput=()=>{clearTimeout(t);t=setTimeout(()=>o.innerHTML=results(i.value),120)};o.innerHTML=results('');i.focus()}
addEventListener('keydown',e=>{if(!isInterviewView()&&(((e.metaKey||e.ctrlKey)&&e.key==='k')||(e.key==='/'&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&view!=='mock'))){e.preventDefault();find()}});
// stars
const starred=k=>(S.star[k]||0)>0,starBtn=k=>`<button type="button" class="ib star" data-act="star" data-v="${k}" aria-pressed="${starred(k)}" aria-label="Star" title="Star">${icon('star')}</button>`;
function starList(){const L=Object.entries(S.star).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).map(([k])=>k),sec=L.filter(k=>k[0]==='s'),qs=L.filter(k=>k[0]==='q').map(k=>Qm[k.slice(2)]).filter(Boolean);
 if(!L.length)return '<p class="mut">Nothing starred yet. Tap the star on a Learn section or a past question to keep it here.</p>';
 return `${sec.length?`<section class="card"><h2>Sections</h2>${sec.map(k=>{const[,id,i]=k.split(':'),t=TM[id];return t?`<div class="li"><span class="grow"><button type="button" class="lnk" data-act="sjump" data-v="${id}:${i}">${esc(secsOf(id)[i]||'Section '+(+i+1))}</button><span class="sm mut"> ${esc(t.name)}</span></span>${starBtn(k)}</div>`:''}).join('')}</section>`:''}
${qs.length?`<section class="stack"><h2>Questions</h2><div class="card">${qs.map(qcard).join('')}</div></section>`:''}`}
Object.assign(act,{find,sjump(v){const[id,i]=v.split(':');if($('#dlg').open)$('#dlg').close();jump=+i;go('revt',id)},
star(k){S.star[k]=starred(k)?-Date.now():Date.now();save();document.querySelectorAll(`[data-act=star][data-v="${k}"]`).forEach(b=>b.setAttribute('aria-pressed',starred(k)));sync()}});
