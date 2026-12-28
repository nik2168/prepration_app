// Router. Screens register in V (html), A (after render), act (clicks), SEL (dropdowns).
const V={},A={},act={},SEL={};let view='today',arg=null,tick=null;
// The open page lives in the address, so a refresh or a direct link comes back to it.
function readAppRoute(){
  const m=location.hash.match(/^#([a-z]+)(?:\/(.+))?$/);
  view=m?.[1]||'today';arg=null;
  if(m?.[2])try{const a=decodeURIComponent(m[2]);arg=yk(a)??(/^\d+$/.test(a)?+a:a)}catch(e){}
}
readAppRoute();
function go(v,a){closeSide();leaveInterview();view=v;arg=a;history.replaceState(null,'',location.pathname+location.search+'#'+v+(a==null?'':'/'+encodeURIComponent(a)));clearInterval(tick);tick=null;render();scrollTo(0,0)}
const TABS=[['today','Today','sun'],['home','Practice','mock'],['rev','Learn','book'],['prog','Progress','prog']],TABOF={keys:'prog',result:'prog',revs:'rev',glance:'rev',cards:'rev',revt:'rev',guide:'rev',rep:'rev'};
// Header: each page's title and the page above it, {t:title, b:[label, view, arg]}; only the workspace's first page has no way back.
const crumb_=()=>{const m=D.mods.find(x=>x.id===arg),t=TM[arg],L=['Learn','rev'];return view==='today'?{t:X.brand}:view==='revt'&&t?{t:t.name,b:[t.m.name,'revs',t.m.id]}:view==='revs'&&m?{t:m.name,b:L}:
 view==='glance'?{t:'Quick glance',b:m?[m.name,'revs',m.id]:L}:view==='cards'?{t:'Flashcards',b:t?[t.name,'revt',t.id]:m?[m.name,'revs',m.id]:['Today','today']}:
 {t:{home:'Practice',rev:'Learn',prog:'Progress',data:'Settings',guide:'Exam guide',rep:'What repeats',keys:'Doubtful keys',result:'Result'}[view]||X.brand,b:{guide:L,rep:L,keys:['Progress','prog'],result:['Progress','prog']}[view]||['Today','today']}};
const topbar=W=>{const c=W.crumb(),root=view===W.you||W.tabs.some(([k])=>k===view)&&arg==null;return `<header class="topbar"><div>${c.b?`<button type="button" class="ib hback" data-act="hback" aria-label="Back to ${esc(c.b[0])}" title="Back to ${esc(c.b[0])}">${icon('back')}</button>`:`<button type="button" class="logo" data-act="wsmenu" aria-label="Switch workspace" title="Switch workspace">${W.letter}</button>`}<b class="grow">${esc(c.t)}</b>${root?'':`<button type="button" class="ib" data-act="${W.search[0]}" aria-label="Search" title="Search">${icon('search')}</button>`}<button type="button" class="me" data-go="${W.you}" aria-label="Settings">${icon('user')}</button></div></header>`};
act.hback=()=>{const b=WS[wsOf(view)].crumb().b;if(b)go(b[1],b[2])};
// Two workspaces share one shell: each names its logo letter, tabs (TABOF: which tab a sub-page belongs to), settings view, search, home view and full-screen views.
// interview/workspace.js adds WS.iv; views named iv* belong to it. html[data-ws] picks the workspace accent in theme.css.
const WS={htet:{id:X.ws,letter:X.letter,name:X.brand,tabs:TABS,of:TABOF,you:'data',home:'today',search:['find','Search topics, notes, questions'],
 crumb:crumb_,focus:v=>v==='mock'||v==='view'||v==='chooser',wide:v=>/^rev[st]$/.test(v),bad:()=>(view==='revt'&&!TM[arg])||(view==='revs'&&!D.mods.some(m=>m.id===arg))}};
const wsOf=v=>/^iv/.test(v)&&WS.iv?'iv':'htet',isInterviewView=()=>wsOf(view)==='iv'||view==='chooser';
const shell=(W,h)=>`<button type="button" class="aifab" data-act="aiopen" aria-label="Ask AI" title="Ask AI">${icon('spark')}</button><div class="side"><button type="button" class="logo brand" data-act="wsmenu" aria-label="${W.name}. Switch workspace" title="Switch workspace">${W.letter}</button><nav class="nav" aria-label="Main">${W.tabs.map(([k,l,i])=>`<button type="button" data-go="${k}" ${view===k||W.of[view]===k?'aria-current="page"':''}>${icon(i)}${l}</button>`).join('')}<button type="button" class="you" data-go="${W.you}" ${view===W.you?'aria-current="page"':''}>${icon('user')}You</button></nav></div><div class="col">${topbar(W)}<main class="${W.wide(view)?'wide':''}">${view===W.you||W.tabs.some(([k])=>k===view)&&arg==null?`<button type="button" class="sbar" data-act="${W.search[0]}">${icon('search')}<span class="grow">${W.search[1]}</span><kbd>⌘K</kbd></button>`:''}${h}</main></div>`;
function render(){let W=WS[wsOf(view)];if(!V[view]||W.bad()){view=W.home;arg=null}document.title=W.name;document.documentElement.dataset.ws=view==='chooser'?'':W.id;
const keep=[...document.querySelectorAll('.chips,.seg')].map(e=>e.scrollLeft),fk=document.activeElement?.dataset,h=V[view](),f=W.focus(view);$('#app').className='app'+(f?' focus':'');
$('#app').innerHTML=f?h:shell(W,h);
document.querySelectorAll('.chips,.seg').forEach((e,i)=>e.scrollLeft=keep[i]||0);if(A[view])A[view]();
if(fk){const s=fk.sel?`[data-sel="${fk.sel}"]`:fk.act?`[data-act="${fk.act}"][data-v="${fk.v||''}"]`:fk.go?`[data-go="${fk.go}"]`:'';if(s)document.querySelector('#app '+s)?.focus({preventScroll:true})}}
document.addEventListener('click',e=>{const b=e.target.closest('[data-go],[data-act]');if(!b||b.disabled)return;if(b.dataset.go)return go(b.dataset.go);act[b.dataset.act](b.dataset.v)});
document.addEventListener('gesturestart',e=>e.preventDefault()); // iOS ignores user-scalable=no
document.addEventListener('change',e=>{const k=e.target.dataset?.sel;if(k&&SEL[k])SEL[k](e.target.value)});


// offline copy (public/sw.js); not on a local file
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
