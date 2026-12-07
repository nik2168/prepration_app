// Router. Screens register in V (html), A (after render), act (clicks), SEL (dropdowns).
const V={},A={},act={},SEL={};let view='today',arg=null,tick=null;
// The open page lives in the address, so a refresh or a direct link comes back to it.
function readAppRoute(){
  const m=location.hash.match(/^#([a-z]+)(?:\/(.+))?$/);
  view=m?.[1]||'today';arg=null;
  if(m?.[2])try{arg=/^\d+$/.test(m[2])?+m[2]:decodeURIComponent(m[2])}catch(e){}
}
readAppRoute();
function go(v,a){closeSide();leaveInterview();view=v;arg=a;history.replaceState(null,'',location.pathname+location.search+'#'+v+(a==null?'':'/'+encodeURIComponent(a)));clearInterval(tick);tick=null;render();scrollTo(0,0)}
const TABS=[['today','Today','sun'],['home','Practice','mock'],['rev','Learn','book'],['prog','Progress','prog']],TABOF={keys:'prog',result:'prog',revs:'rev',glance:'rev',cards:'rev',revt:'rev',guide:'rev',rep:'rev'};
function render(){if(isInterviewView())return renderInterview();document.title='HTET Prep';if(!V[view]||(view==='revt'&&!TM[arg])||(view==='revs'&&!D.mods.some(m=>m.id===arg))){view='today';arg=null}const keep=[...document.querySelectorAll('.chips,.seg')].map(e=>e.scrollLeft),fk=document.activeElement?.dataset,h=V[view]();$('#app').className='app'+((view==='mock'||view==='view')?' focus':'');
$('#app').innerHTML=(view==='mock'||view==='view')?h:`<button type="button" class="aifab" data-act="aiopen" aria-label="Ask AI" title="Ask AI">${icon('spark')}</button><div class="side"><span class="logo brand" aria-hidden="true">H</span><nav class="nav" aria-label="Main">${TABS.map(([k,l,i])=>`<button type="button" data-go="${k}" ${view===k||TABOF[view]===k?'aria-current="page"':''}>${icon(i)}${l}</button>`).join('')}<button type="button" class="you" data-go="data" ${view==='data'?'aria-current="page"':''}>${icon('user')}You</button></nav></div><div class="topbar"><b><span class="logo" aria-hidden="true">H</span>HTET Prep</b><span class="row" style="gap:6px"><button type="button" class="me" data-go="data" aria-label="Settings">${icon('user')}</button></span></div><main class="${/^rev[st]$/.test(view)?'wide':''}"><button type="button" class="sbar" data-act="find">${icon('search')}<span class="grow">Search topics, notes, questions</span><kbd>⌘K</kbd></button>${h}</main>`;
document.querySelectorAll('.chips,.seg').forEach((e,i)=>e.scrollLeft=keep[i]||0);if(A[view])A[view]();
if(fk){const s=fk.sel?`[data-sel="${fk.sel}"]`:fk.act?`[data-act="${fk.act}"][data-v="${fk.v||''}"]`:fk.go?`[data-go="${fk.go}"]`:'';if(s)document.querySelector('#app '+s)?.focus({preventScroll:true})}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go],[data-act]');if(!b||b.disabled)return;if(b.dataset.go)return go(b.dataset.go);act[b.dataset.act](b.dataset.v)});
document.addEventListener('gesturestart',e=>e.preventDefault()); // iOS ignores user-scalable=no
document.addEventListener('change',e=>{const k=e.target.dataset?.sel;if(k&&SEL[k])SEL[k](e.target.value)});


// offline copy (public/sw.js); not on a local file
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
