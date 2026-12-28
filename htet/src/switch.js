// Choosing what to study. HTET and Interview Prep share index.html; Haryana Police is its own page (police.html) built from the same screens, so switching to or from it loads the other page.
const startupOptions=[['htet','HTET'],['police','Haryana Police'],['interview','Interview Prep'],['ask','Ask every time']];
const wsNow=()=>X.ws==='hp'?'police':wsOf(view)==='iv'?'interview':'htet',wsLaunch=()=>startupOptions.some(([id])=>id===U.workspace)?U.workspace:'htet';
function switchWorkspace(w,remember){if($('#dlg').open)$('#dlg').close();sessionStorage.setItem('ws',w==='interview'?'iv':w);
 if(remember){U.workspace=w;saveUI()}
 if((w==='police')!==(X.ws==='hp')){save();location.href=w==='police'?'police.html':'index.html#'+(w==='interview'?'iv':'today');return}
 if(w==='interview'){ivLoad();go('iv')}else{go('today');sync()}$('#app h1')?.focus({preventScroll:true})}
const wsSelect=()=>select('workspace','Open on launch',startupOptions,wsLaunch());
function startupSettings(){return `<section class="card stack"><h2>Study workspace</h2>${wsSelect()}<p class="sm mut">Tap the ${WS[wsOf(view)].letter} logo at any time to switch.</p>
 <div class="row">${btn('Open HTET','wsgo','htet','l')}${btn('Open Haryana Police','wsgo','police','l')}${btn('Open Interview Prep','wsgo','interview','l')}</div></section>`}
SEL.workspace=c=>{if(startupOptions.some(([id])=>id===c)){U.workspace=c;saveUI();render()}};
const wsCards=()=>`<div class="wsgrid">${[['htet','H','HTET Prep','PGT Computer Science: mocks, notes and past papers.'],['police','P','Haryana Police','Male Constable (GD): past papers, notes and patterns.'],['interview','I','Interview Prep','AI, backend, full-stack and cloud interviews: lessons, questions, live mocks.']].map(([k,l,n,d])=>`<button type="button" class="card wscard ${k}" data-act="wspick" data-v="${k}"><span class="logo">${l}</span><span class="stack" style="gap:4px"><b>${n}</b><span class="sm mut">${d}</span></span>${icon('go')}</button>`).join('')}</div>`;
Object.assign(act,{wsgo(w){switchWorkspace(w)},wspick(w){switchWorkspace(w,!!$('#wsrem')?.checked)},
 // logo: switch workspace sheet
 wsmenu(){sheet(`<h2 style="margin-bottom:6px">Switch workspace</h2><p class="sm mut" style="margin-bottom:16px">You are in ${esc(WS[wsOf(view)].name)}.</p>${wsCards()}<div style="margin-top:16px">${wsSelect()}</div>`)}});
