// Note pages in both workspaces: each top-level <h2> and what follows it becomes a numbered, collapsible <details class="sec" id="s<i>">.
// o.open: Set of open section indexes (the caller keeps it across re-renders); o.tools(i,h): html of the icon buttons beside the heading;
// o.read(i,h): a real tap opened section i (setting .open in code fires toggle too, so only clicks count); o.toggled(): after any open or close.
function noteSecs(a,o){const hs=[...a.querySelectorAll(':scope>h2')];
 hs.forEach((h,i)=>{const d=document.createElement('details'),s=document.createElement('summary'),b=document.createElement('div');d.className='sec';d.id='s'+i;b.className='body';
  for(let x=h.nextSibling;x&&x.nodeName!=='H2';x=h.nextSibling)b.append(x);
  h.before(d);h.className='grow';s.innerHTML=icon('dn')+`<span class="no">${two(i)}</span>`;s.append(h);s.insertAdjacentHTML('beforeend',`<span class="sa">${o.tools(i,h)}</span>`);d.append(s,b);d.open=o.open.has(i);
  d.ontoggle=()=>{d.open?o.open.add(i):o.open.delete(i);o.toggled?.()};s.onclick=e=>{if(e.target.closest('.sa,.heat'))return e.preventDefault(); // icon buttons: no toggle
   if(!d.open)o.read?.(i,h)}});
 return hs}
