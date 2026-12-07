// Small line and bar charts written as text in a note (interview/spec.md), drawn as SVG at the figure's width, coloured by theme tokens (--s1..--s4).
// <figure class="ch" data-type="line|bar" data-x="axis title" data-y="axis title"><pre>x: 1, 2, 3\nSeries A: 10, 20, 30</pre><figcaption>…</figcaption></figure>
// Marks follow the dataviz rules: 2px lines with ringed end dots, bars at most 24px with a rounded end, 1px solid recessive grid, one y-axis,
// a legend for 2+ series (line keys), end labels only where they do not collide, a crosshair tooltip on lines, a tooltip per bar, and a table view.
const CH=(()=>{
 const num=s=>{const v=parseFloat(String(s).replace(/[, _]/g,''));return Number.isFinite(v)?v:null};
 function parse(src){const R=String(src).split('\n').map(l=>l.trim()).filter(l=>l&&!l.startsWith('#')).map(l=>{const i=l.indexOf(':');return[l.slice(0,i).trim(),l.slice(i+1).split(',').map(x=>x.trim())]}).filter(r=>r[0]);
  const xr=R.find(r=>r[0].toLowerCase()==='x')||['x',[]],S=R.filter(r=>r!==xr).slice(0,4).map(([n,v],i)=>({n,v:v.map(num),c:i+1}));return{x:xr[1],S}}
 // round tick steps: 1, 2, 2.5, 5 x 10^k
 function ticks(lo,hi,n=5){if(hi===lo)hi=lo+1;const r=(hi-lo)/n,p=10**Math.floor(Math.log10(r)),st=[1,2,2.5,5,10].map(k=>k*p).find(k=>k>=r);const a=Math.floor(lo/st)*st,b=Math.ceil(hi/st)*st,T=[];for(let v=a;v<=b+st/2;v+=st)T.push(+v.toFixed(10));return T}
 const fmtN=v=>Math.abs(v)>=1e6?(v/1e6).toFixed(Math.abs(v)>=1e7?0:1).replace(/\.0$/,'')+'M':Math.abs(v)>=1e4?(v/1e3).toFixed(Math.abs(v)>=1e5?0:1).replace(/\.0$/,'')+'K':v.toLocaleString(undefined,{maximumFractionDigits:2});
 const E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const tw=(s,z=12)=>s.length*z*.56;
 function draw(f,W){const{x,S}=parse(f.dataset.src||''),type=f.dataset.type==='bar'?'bar':'line',n=x.length;if(!n||!S.length)return'';
  const all=S.flatMap(s=>s.v).filter(v=>v!=null),mx=Math.max(...all),mn=Math.min(...all),lo=type==='bar'||mn>=0&&mn<mx*.5?Math.min(0,mn):mn,T=ticks(lo,mx),y0=T[0],y1=T[T.length-1];
  const yl=f.dataset.y||'',xl=f.dataset.x||'',L=Math.max(...T.map(v=>tw(fmtN(v))))+10,top=yl?26:12,
   endL=type==='line'&&S.length<=4?Math.max(...S.map(s=>tw(s.n)))+18:0,R=Math.min(endL,W*.28),H=Math.round(Math.min(320,Math.max(200,W*.5))),B=(xl?46:28)+(x.some(s=>tw(String(s))>(W-80)/Math.max(1,x.length)-6)?14:0),pw=W-L-R-8,ph=H-top-B;
  const X=type==='bar'?i=>L+pw*(i+.5)/n:i=>L+(n===1?pw/2:pw*i/(n-1)),Y=v=>top+ph*(1-(v-y0)/(y1-y0));
  let g=T.map(v=>`<line x1="${L}" x2="${L+pw}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="cg"/><text x="${L-8}" y="${(Y(v)+4).toFixed(1)}" text-anchor="end" class="ct">${fmtN(v)}</text>`).join('');
  // x labels: thin out to fit
  // x labels: split a long one at a space or hyphen onto two lines; skip labels only if they still collide
  const slot=pw/n-6,two=s=>{if(tw(s)<=slot)return[s];const c=[...s.matchAll(/[ -]/g)].map(m=>m.index);if(!c.length)return[s];const k=c.reduce((b,i)=>Math.abs(i-s.length/2)<Math.abs(b-s.length/2)?i:b);return[s.slice(0,k+(s[k]==='-'?1:0)),s.slice(k+1)]};
  const XL=x.map(s=>two(String(s))),every=Math.max(1,Math.ceil(Math.max(...XL.map(l=>Math.max(...l.map(t=>tw(t))))) /(pw/n*.95)));
  g+=XL.map((l,i)=>i%every&&i!==n-1?'':`<text x="${X(i).toFixed(1)}" y="${top+ph+18}" text-anchor="middle" class="ct">${l.map((t,k)=>`<tspan x="${X(i).toFixed(1)}" dy="${k?14:0}">${E(t)}</tspan>`).join('')}</text>`).join('');
  if(yl)g+=`<text x="0" y="14" class="ct">${E(yl)}</text>`;if(xl)g+=`<text x="${L+pw/2}" y="${H-6}" text-anchor="middle" class="ct">${E(xl)}</text>`;
  let m='';
  if(type==='bar'){const k=S.length,band=pw/n,bw=Math.min(24,(band*.7-2*(k-1))/k);
   x.forEach((s,i)=>S.forEach((se,j)=>{const v=se.v[i];if(v==null)return;const cx=X(i)-(k*bw+2*(k-1))/2+j*(bw+2),yv=Y(Math.max(v,0)),yb=Y(Math.min(0,Math.max(y0,0))),h=Math.max(1,Math.abs(Y(v)-yb)),r=Math.min(4,h/2,bw/2),yt=v>=0?yv:yb;
    m+=`<path d="${v>=0?`M${cx} ${yb}V${yt+r}q0 -${r} ${r} -${r}h${bw-2*r}q${r} 0 ${r} ${r}V${yb}z`:`M${cx} ${yb}V${yb+h-r}q0 ${r} ${r} ${r}h${bw-2*r}q${r} 0 ${r} -${r}V${yb}z`}" class="cb s${se.c}" data-i="${i}" data-j="${j}"><title>${E(se.n)}, ${E(s)}: ${fmtN(v)}</title></path>`}));
   if(k===1)S[0].v.forEach((v,i)=>{if(v!=null&&bw>=14)m+=`<text x="${X(i).toFixed(1)}" y="${(Y(Math.max(v,0))-6).toFixed(1)}" text-anchor="middle" class="ct cv">${fmtN(v)}</text>`})}
  else{const ends=[];S.forEach(se=>{const P=se.v.map((v,i)=>v==null?null:[X(i),Y(v)]);let d='',on=false;P.forEach(p=>{if(!p){on=false;return}d+=(on?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1);on=true});
    m+=`<path d="${d}" class="cl s${se.c}"/>`;const li=P.map((p,i)=>p?i:-1).filter(i=>i>=0).pop();if(li!=null){const p=P[li];m+=`<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="4" class="cd s${se.c}"/>`;ends.push({y:p[1],x:p[0],se,v:se.v[li]})}});
   // end labels only if none collide (else the legend carries identity)
   ends.sort((a,b)=>a.y-b.y);if(R>=40&&ends.every((e,i)=>!i||e.y-ends[i-1].y>=15))m+=ends.map(e=>`<text x="${(e.x+9).toFixed(1)}" y="${(e.y+4).toFixed(1)}" class="ct ce">${E(S.length>1?e.se.n:fmtN(e.v))}</text>`).join('');
   m+=`<line class="cx" x1="0" x2="0" y1="${top}" y2="${top+ph}" visibility="hidden"/><rect class="ch-hit" x="${L}" y="${top}" width="${pw}" height="${ph}" fill="transparent"/>`}
  const leg=S.length>1?`<div class="ch-leg">${S.map(s=>`<span><i class="${type==='bar'?'ch-kb':'ch-kl'} s${s.c}"></i>${E(s.n)}</span>`).join('')}</div>`:'';
  const tbl=`<details class="ch-tab"><summary>Show as a table</summary><div class="note-table" tabindex="0" role="region" aria-label="Chart data"><table><thead><tr><th>${E(xl||'x')}</th>${S.map(s=>`<th>${E(s.n)}</th>`).join('')}</tr></thead><tbody>${x.map((v,i)=>`<tr><td>${E(v)}</td>${S.map(s=>`<td class="num">${s.v[i]==null?'–':fmtN(s.v[i])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  return{svg:`<svg class="chv" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${E((type==='bar'?'Bar':'Line')+' chart: '+S.map(s=>s.n).join(', ')+(yl?' ('+yl+')':''))}">${g}${m}</svg>`,leg,tbl,X,Y,S,x,top,ph,L,pw,type}}
 return{draw,parse,ticks,fmtN}})();
function mountCharts(root){root.querySelectorAll('figure.ch').forEach(f=>{const pre=f.querySelector(':scope>pre');if(pre){f.dataset.src=pre.textContent;pre.remove()}
 const paint=()=>{const w=Math.round(f.clientWidth-32);if(w<120||+f.dataset.w===w)return;f.dataset.w=w;let d;try{d=CH.draw(f,Math.max(260,w))}catch(e){console.error(e);return}if(!d)return;
  f.querySelectorAll(':scope>.chv,:scope>.ch-leg,:scope>.ch-tab,:scope>.ch-tip').forEach(e=>e.remove());f.insertAdjacentHTML('afterbegin',d.leg+d.svg);f.querySelector('figcaption')?f.querySelector('figcaption').insertAdjacentHTML('afterend',d.tbl):f.insertAdjacentHTML('beforeend',d.tbl);
  const svg=f.querySelector('.chv'),tip=document.createElement('div');tip.className='ch-tip';tip.hidden=true;f.style.position='relative';f.append(tip);
  // tooltip: values lead, names follow; text via textContent
  const show=(i,px,py)=>{tip.replaceChildren();const h=document.createElement('b');h.textContent=d.x[i];tip.append(h);d.S.forEach(s=>{const r=document.createElement('div'),k=document.createElement('i'),v=document.createElement('strong'),n=document.createElement('span');k.className='ch-kl s'+s.c;v.textContent=s.v[i]==null?'–':CH.fmtN(s.v[i]);n.textContent=' '+s.n;r.append(k,v,n);tip.append(r)});
   tip.hidden=false;const fr=f.getBoundingClientRect(),tr=tip.getBoundingClientRect();tip.style.left=Math.max(4,Math.min(fr.width-tr.width-4,px+12))+'px';tip.style.top=Math.max(4,py-tr.height-8)+'px'};
  const sc=svg.getBoundingClientRect().width/+svg.getAttribute('width')||1,off=()=>{const a=svg.getBoundingClientRect(),b=f.getBoundingClientRect();return[a.left-b.left,a.top-b.top]};
  if(d.type==='line'){const hit=svg.querySelector('.ch-hit'),cx=svg.querySelector('.cx'),n=d.x.length;
   const at=e=>{const r=svg.getBoundingClientRect(),vx=(e.clientX-r.left)/(r.width/+svg.getAttribute('width')),i=Math.max(0,Math.min(n-1,Math.round((vx-d.L)/(n===1?1:d.pw/(n-1)))));
    cx.setAttribute('x1',d.X(i));cx.setAttribute('x2',d.X(i));cx.setAttribute('visibility','visible');const[ox,oy]=off();show(i,ox+d.X(i)*sc,oy+d.top*sc+20)};
   hit.onpointermove=at;hit.onpointerdown=at;hit.onpointerleave=()=>{cx.setAttribute('visibility','hidden');tip.hidden=true}}
  else svg.querySelectorAll('.cb').forEach(b=>{b.onpointerenter=b.onpointerdown=()=>{const i=+b.dataset.i,bb=b.getBBox(),[ox,oy]=off();show(i,ox+(bb.x+bb.width)*sc,oy+bb.y*sc)};b.onpointerleave=()=>tip.hidden=true})};
 paint();if(!f._ro&&typeof ResizeObserver!=='undefined'){let t;f._ro=new ResizeObserver(()=>{clearTimeout(t);t=setTimeout(paint,150)});f._ro.observe(f)}})}
