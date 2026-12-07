// Diagrams written as text in a note, drawn as SVG with the theme classes only (bx ab ln al a m on, plus sm b dsh band mem mkh), so they follow light/dark.
// <figure class="dg" data-type="flow"><pre>Client -> API: POST /orders</pre><figcaption>…</figcaption></figure>
// mountDiagrams(root) swaps each <pre> for the drawing and redraws when the figure's width changes a lot. Types and syntax: interview/spec.md.
const DG=(()=>{
 let cv,uid=0;
 const tw=(s,z=14,b,mono)=>{s=String(s);if(typeof document!=='undefined'){cv??=document.createElement('canvas').getContext('2d');cv.font=`${b?600:400} ${z}px ${mono?'ui-monospace,SFMono-Regular,Menlo,monospace':'Geist,system-ui,sans-serif'}`;return cv.measureText(s).width}return s.length*z*(mono?.62:.56)};
 const E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const wrap=(s,max,z=14,b)=>{const o=[];let l='';for(const w of String(s).split(/\s+/).filter(Boolean)){const t=l?l+' '+w:w;if(l&&tw(t,z,b)>max){o.push(l);l=w}else l=t}if(l)o.push(l);return o.length?o:['']};
 const rows=src=>String(src).split('\n').map(l=>l.replace(/\s+$/,'')).filter(l=>l.trim()&&!/^\s*(#|\/\/)/.test(l));
 const list=s=>s.split(',').map(x=>x.trim()).filter(Boolean);
 const T=(x,y,s,c='',a='middle')=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${a}"${c?` class="${c}"`:''}>${E(s)}</text>`;
 const mk=(id,k,d,vb,w,h,c)=>`<marker id="${id}${k}" viewBox="${vb}" refX="${vb.split(' ')[2]-1}" refY="${vb.split(' ')[3]/2}" markerWidth="${w}" markerHeight="${h}" orient="auto-start-reverse"><path d="${d}" class="${c}"/></marker>`;
 const defs=id=>'<defs>'+mk(id,'a','M0 0L10 5L0 10z','0 0 10 10',7,7,'m')+mk(id,'A','M0 0L10 5L0 10z','0 0 10 10',7,7,'a')+mk(id,'t','M1 1L11 6L1 11z','0 0 12 12',11,11,'mkh')+mk(id,'d','M1 4L7 1L13 4L7 7z','0 0 14 8',13,8,'m')+mk(id,'o','M1 4L7 1L13 4L7 7z','0 0 14 8',13,8,'mkh')+'</defs>';
 // min: on a phone, a drawing wider than the screen scrolls instead of shrinking its text below ~11px
 const svg=(w,h,body,id,label,min)=>`<svg class="dgv" viewBox="0 0 ${Math.ceil(w)} ${Math.ceil(h)}" width="${Math.ceil(w)}" height="${Math.ceil(h)}"${min?` style="min-width:${Math.ceil(min)}px"`:''} role="img" aria-label="${E(label)}">${defs(id)}${body}</svg>`;
 const bez=(p,t)=>{const u=1-t;return[0,1].map(k=>u*u*u*p[0][k]+3*u*u*t*p[1][k]+3*u*t*t*p[2][k]+t*t*t*p[3][k])};
 const C=p=>`M${p[0]}C${p[1]} ${p[2]} ${p[3]}`;
 const lbl=(x,y,s)=>{const w=tw(s,12)+10;return `<rect x="${(x-w/2).toFixed(1)}" y="${(y-9).toFixed(1)}" width="${w.toFixed(1)}" height="17" rx="4" class="on"/>`+T(x,y+4,s,'sm m')};

 // flow / arch share one model: N: Map id -> node, Ed: [{a,b,dash,both,label}]
 const ARROW=/\s*(<-->|<->|-->|->)\s*/;
 function graph(src,type){const N=new Map(),Ed=[],hi=new Set(),o={dir:null,tiers:[]};let tier=-1;
  const node=k=>{k=k.trim();if(!N.has(k))N.set(k,{id:k,label:k,sub:''});return N.get(k)};
  for(const l of rows(src)){const s=l.trim();let m;
   if(m=s.match(/^@hi\s+(.+)/)){list(m[1]).forEach(x=>hi.add(x));continue}
   if(m=s.match(/^@dir\s+(down|right)/)){o.dir=m[1];continue}
   if(type==='arch'&&(m=s.match(/^tier\s+([^:]+):\s*(.*)$/))){tier++;o.tiers.push(m[1].trim());list(m[2]).forEach(x=>{node(x).rank=tier});continue}
   if(ARROW.test(s)){const last=s.lastIndexOf('->'),c=s.indexOf(':',last),body=c<0?s:s.slice(0,c),label=c<0?'':s.slice(c+1).trim(),p=body.split(ARROW);
    for(let i=0;i+2<p.length;i+=2){const a=node(p[i]),b=node(p[i+2]),t=p[i+1];Ed.push({a:a.id,b:b.id,dash:t.includes('--'),both:t.startsWith('<'),label:i+3>=p.length?label:''})}continue}
   if(m=s.match(/^(.+?)\s+=\s+(.+)$/)){node(m[1]).sub=m[2];continue}
   node(s)}
  N.forEach(n=>n.hi=hi.has(n.id));return{N,Ed,o}}

 // layered layout. Ranks: fixed (arch tiers) or longest path with cycle edges ignored. Order within a rank: mean position of neighbours.
 // gaps[i]: space between rank i and i+1 (wider where an edge label must fit)
 function layout(N,Ed,dir,gap,gaps=[]){const ks=[...N.keys()],r=new Map(ks.map(k=>[k,N.get(k).rank??0])),fixed=ks.some(k=>N.get(k).rank!=null);
  if(!fixed){const st=new Map(),out=new Map(ks.map(k=>[k,[]])),back=new Set();Ed.forEach((e,i)=>out.get(e.a).push([e.b,i]));
   const dfs=k=>{st.set(k,1);for(const[b,i]of out.get(k)){if(st.get(b)===1)back.add(i);else if(!st.get(b))dfs(b)}st.set(k,2)};ks.forEach(k=>st.get(k)||dfs(k));
   for(let n=0;n<ks.length;n++)Ed.forEach((e,i)=>{if(!back.has(i)&&e.a!==e.b&&r.get(e.b)<r.get(e.a)+1)r.set(e.b,r.get(e.a)+1)})}
  const R=[];ks.forEach(k=>(R[r.get(k)]??=[]).push(k));for(let i=0;i<R.length;i++)R[i]??=[];
  const pos=new Map();R.forEach(L=>L.forEach((k,i)=>pos.set(k,i)));
  const nb=(k,up)=>Ed.filter(e=>up?e.b===k&&r.get(e.a)<r.get(k):e.a===k&&r.get(e.b)>r.get(k)).map(e=>pos.get(up?e.a:e.b));
  if(!fixed)for(const up of[true,false,true])for(const L of up?R:[...R].reverse()){const m=new Map(L.map(k=>{const v=nb(k,up);return[k,v.length?v.reduce((a,b)=>a+b,0)/v.length:pos.get(k)]}));L.sort((a,b)=>m.get(a)-m.get(b)||pos.get(a)-pos.get(b));L.forEach((k,i)=>pos.set(k,i))}
  const LR=dir==='right',main=k=>LR?N.get(k).w:N.get(k).h,cross=k=>LR?N.get(k).h:N.get(k).w,size=R.map(L=>Math.max(0,...L.map(main))),span=R.map(L=>L.reduce((s,k)=>s+cross(k),0)+gap[1]*Math.max(0,L.length-1)),full=Math.max(0,...span);
  let at=0;R.forEach((L,i)=>{let c=(full-span[i])/2;for(const k of L){const n=N.get(k);if(LR){n.x=at+(size[i]-n.w)/2;n.y=c}else{n.x=c;n.y=at+(size[i]-n.h)/2}c+=cross(k)+gap[1]}at+=size[i]+(i<R.length-1?Math.max(gap[0],gaps[i]||0):0)});
  return{R,r,W:LR?at:full,H:LR?full:at}}

 function boxes(N,maxw){N.forEach(n=>{n.L=wrap(n.label,maxw,14,1);n.S=n.sub?wrap(n.sub,maxw,12):[];n.w=Math.max(84,...n.L.map(x=>tw(x,14,1)),...n.S.map(x=>tw(x,12)))+24;n.h=16+n.L.length*18+n.S.length*15})}
 const drawNode=n=>`<rect x="${n.x.toFixed(1)}" y="${n.y.toFixed(1)}" width="${n.w.toFixed(1)}" height="${n.h.toFixed(1)}" rx="10" class="${n.hi?'ab':'bx'}"/>`+n.L.map((l,i)=>T(n.x+n.w/2,n.y+21+i*18,l,'b')).join('')+n.S.map((l,i)=>T(n.x+n.w/2,n.y+19+n.L.length*18+i*15,l,'sm m')).join('');
 // edges as curves between ranks, straight between neighbours in one rank, looped when they go back; ports spread along each side
 function drawEdges(N,Ed,r,LR,id){const ports=new Map(),add=(k,s,e,o)=>{const q=k+'|'+s;(ports.get(q)??ports.set(q,[]).get(q)).push([e,o])};
  const kind=e=>r.get(e.b)>r.get(e.a)?'fw':r.get(e.b)===r.get(e.a)&&e.a!==e.b?'same':'back';
  Ed.forEach(e=>{const a=N.get(e.a),b=N.get(e.b),k=kind(e);if(k==='fw'){add(e.a,'out',e,LR?b.y:b.x);add(e.b,'in',e,LR?a.y:a.x)}else if(k==='back'){add(e.a,'back',e,0);add(e.b,'back',e,1)}});
  ports.forEach(L=>L.sort((x,y)=>x[1]-y[1]));
  const at=(n,s,e,end)=>{const L=ports.get(n.id+'|'+s),i=L.findIndex(x=>x[0]===e&&(s!=='back'||x[1]===end)),f=(i+1)/(L.length+1);
   if(s==='back')return LR?[n.x+n.w*f,n.y+n.h]:[n.x+n.w,n.y+n.h*f];
   return LR?[s==='out'?n.x+n.w:n.x,n.y+n.h*f]:[n.x+n.w*f,s==='out'?n.y+n.h:n.y]};
  let o='',labels='',mx=0,my=0;const boxR=[...N.values()].map(n=>[n.x-2,n.y-2,n.x+n.w+2,n.y+n.h+2]),placed=[];
  const ov=(r,L)=>L.reduce((t,q)=>t+Math.max(0,Math.min(r[2],q[2])-Math.max(r[0],q[0]))*Math.max(0,Math.min(r[3],q[3])-Math.max(r[1],q[1])),0);
  const place=(p,s)=>{const w=tw(s,12)+10;let best=null;for(const t of[.5,.4,.6,.3,.7,.22,.78]){const[x,y]=bez(p,t),r=[x-w/2,y-9,x+w/2,y+8],c=ov(r,boxR)*2+ov(r,placed)*3;if(!best||c<best[3])best=[x,y,r,c];if(!c)break}
   placed.push(best[2]);mx=Math.max(mx,best[2][2]+4);my=Math.max(my,best[2][3]+4);return lbl(best[0],best[1],s)};
  for(const e of Ed){const a=N.get(e.a),b=N.get(e.b),k=kind(e);let p;
   if(k==='fw'){const P=at(a,'out',e),Q=at(b,'in',e),d=LR?(Q[0]-P[0])/2:(Q[1]-P[1])/2;p=LR?[P,[P[0]+d,P[1]],[Q[0]-d,Q[1]],Q]:[P,[P[0],P[1]+d],[Q[0],Q[1]-d],Q]}
   else if(k==='same'){const before=LR?b.y>a.y:b.x>a.x,P=LR?[a.x+a.w/2,before?a.y+a.h:a.y]:[before?a.x+a.w:a.x,a.y+a.h/2],Q=LR?[b.x+b.w/2,before?b.y:b.y+b.h]:[before?b.x:b.x+b.w,b.y+b.h/2];p=[P,P,Q,Q]}
   else{const P=at(a,'back',e,0),Q=at(b,'back',e,1),d=46;p=LR?[P,[P[0],P[1]+d],[Q[0],Q[1]+d],Q]:[P,[P[0]+d,P[1]],[Q[0]+d,Q[1]],Q]}
   p.forEach(q=>{mx=Math.max(mx,q[0]);my=Math.max(my,q[1])});const acc=a.hi&&b.hi,m=`url(#${id}${acc?'A':'a'})`;
   o+=`<path d="${C(p)}" class="${acc?'al':'ln'}${e.dash?' dsh':''}" marker-end="${m}"${e.both?` marker-start="${m}"`:''}/>`;
   if(e.label)labels+=place(p,e.label)}
  return[o+labels,mx,my]}
 function flow(src,narrow,id,type,avail){const{N,Ed,o}=graph(src,type),arch=type==='arch';
  // down the page: boxes narrow enough that the busiest rank fits the width (labels wrap onto more lines)
  const perRank=()=>{boxes(N,150);const r=layout(N,Ed,'down',[0,0]).r,c={};r.forEach(v=>c[v]=(c[v]||0)+1);return Math.max(1,...Object.values(c))};
  const make=LR=>{boxes(N,LR?150:Math.max(84,Math.min(260,(avail-(arch?36:16)-20*(perRank()-1))/perRank()-24)));
   // room for labels between ranks: across (LR) the label's width, down (TB) one label row
   const r0=layout(N,Ed,LR?'right':'down',[0,0]).r,gaps=[];
   for(const e of Ed)if(e.label){const a=r0.get(e.a),b=r0.get(e.b);if(b>a){const need=LR?(tw(e.label,12)+34)/(b-a):40;for(let i=a;i<b;i++)gaps[i]=Math.max(gaps[i]||0,need)}}
   const band=arch&&!LR?28:0,g=layout(N,Ed,LR?'right':'down',[LR?(arch?70:54):40+band,arch?20:18],gaps.map(x=>x+band)),pad=arch?(LR?[16,36]:[16,band+10]):[6,6];let bands='';
   if(arch)g.R.forEach((L,i)=>{if(!L.length)return;const xs=L.map(k=>N.get(k)),x0=Math.min(...xs.map(n=>n.x))-12,y0=Math.min(...xs.map(n=>n.y))-10,x1=Math.max(...xs.map(n=>n.x+n.w))+12,y1=Math.max(...xs.map(n=>n.y+n.h))+10,t=(o.tiers[i]||'').toUpperCase();
    bands+=LR?`<rect x="${x0}" y="${-pad[1]+6}" width="${x1-x0}" height="${g.H+pad[1]+4}" rx="12" class="band"/>`+T((x0+x1)/2,-pad[1]+24,t,'sm m b'):`<rect x="${-pad[0]+4}" y="${y0-band}" width="${g.W+pad[0]*2-8}" height="${y1-y0+band}" rx="12" class="band"/>`+T(-pad[0]+16,y0-band+17,t,'sm m b','start')});
   // loop-back edges bulge past the last box: grow the canvas to hold them
   const[eg,mx,my]=drawEdges(N,Ed,g.r,LR,id),W=Math.max(g.W,mx-6),H=Math.max(g.H,my-6);
   return{W:W+pad[0]*2,H:H+pad[1]*2,body:`<g transform="translate(${pad[0]},${pad[1]})">${bands}${eg}${[...N.values()].map(drawNode).join('')}</g>`}};
  // across when it fits the space, else top to bottom (or as the note asks with @dir)
  let d=o.dir?make(o.dir==='right'):!narrow?make(true):null;if(!d||(!o.dir&&d.W>avail))d=make(false);
  return svg(d.W,d.H,d.body,id,'Diagram: '+[...N.keys()].join(', '),d.W>avail?Math.min(d.W,d.W*.82):0)}

 // sequence: participants as columns with lifelines; rows of messages, notes and dividers
 function seq(src,narrow,id,avail){const P=[],hi=new Set(),ev=[];let num=false;const p=k=>{k=k.trim();if(!P.includes(k))P.push(k);return P.indexOf(k)};
  for(const l of rows(src)){const s=l.trim();let m;
   if(m=s.match(/^participants?:\s*(.+)/i)){list(m[1]).forEach(p);continue}
   if(m=s.match(/^@hi\s+(.+)/)){list(m[1]).forEach(x=>hi.add(x));continue}
   if(/^@num\b/.test(s)){num=true;continue}
   if(m=s.match(/^==\s*(.*?)\s*==$/)){ev.push({k:'div',t:m[1]});continue}
   if(m=s.match(/^note\s+([^:]+):\s*(.+)$/i)){const ps=list(m[1]).map(p);ev.push({k:'note',a:Math.min(...ps),b:Math.max(...ps),t:m[2]});continue}
   if(m=s.match(/^(.+?)\s*(-->|->)\s*([^:]+?)\s*(?::\s*(.*))?$/))ev.push({k:'msg',a:p(m[1]),b:p(m[3]),dash:m[2]==='-->',t:m[4]||''})}
  let n=0;ev.forEach(e=>{if(e.k==='msg'&&num)e.t=`${++n}. ${e.t}`});
  const pw=P.map(x=>Math.max(narrow?64:80,tw(x,14,1)+(narrow?18:26))),fit=narrow&&avail?(avail-pw[0]/2-pw[pw.length-1]/2-16)/Math.max(1,P.length-1):0,
   gap=P.slice(1).map((x,i)=>Math.max((pw[i]+pw[i+1])/2+(narrow?10:18),narrow?Math.min(100,fit):128));let tail=0;
  for(const e of ev){if(e.k!=='msg')continue;
   if(e.a===e.b){e.L=narrow?wrap(e.t,Math.max(90,fit-30),12):[e.t];const w=Math.max(...e.L.map(l=>tw(l,12)))+52;if(e.a<gap.length)gap[e.a]=Math.max(gap[e.a],w);else tail=Math.max(tail,w);continue}
   const i=Math.min(e.a,e.b),j=Math.max(e.a,e.b),have=gap.slice(i,j).reduce((s,v)=>s+v,0);e.L=narrow?wrap(e.t,Math.max(70,have-20),12):[e.t];
   const w=Math.max(...e.L.map(l=>tw(l,12)))+20;if(have<w)for(let k=i;k<j;k++)gap[k]+=(w-have)/(j-i)}
  const X=[pw[0]/2+8];gap.forEach(g=>X.push(X[X.length-1]+g));const W=X[X.length-1]+Math.max(pw[pw.length-1]/2,tail)+8;
  let y=48,body='';
  for(const e of ev){if(e.k==='msg'){const x1=X[e.a],x2=X[e.b],m=`url(#${id}a)`;
    const k=e.L.length-1;
    if(e.a===e.b){body+=`<path d="M${x1} ${y+8}h34v${18+k*15}h-34" class="ln${e.dash?' dsh':''}" marker-end="${m}"/>`+e.L.map((l,i)=>T(x1+42,y+21+i*15,l,'sm','start')).join('');y+=40+k*15}
    else{body+=e.L.map((l,i)=>T((x1+x2)/2,y+12+i*15,l,'sm')).join('')+`<line x1="${x1}" y1="${y+19+k*15}" x2="${x2+(x2>x1?-2:2)}" y2="${y+19+k*15}" class="ln${e.dash?' dsh':''}" marker-end="${m}"/>`;y+=34+k*15}}
   else if(e.k==='note'){const x1=Math.max(4,X[e.a]-Math.max(60,pw[e.a]/2)),x2=Math.min(W-4,X[e.b]+Math.max(60,pw[e.b]/2)),L=wrap(e.t,x2-x1-20,12);body+=`<rect x="${x1}" y="${y+4}" width="${x2-x1}" height="${L.length*15+12}" rx="8" class="ab"/>`+L.map((l,i)=>T((x1+x2)/2,y+19+i*15,l,'sm')).join('');y+=L.length*15+22}
   else{body+=`<line x1="4" y1="${y+14}" x2="${W-4}" y2="${y+14}" class="ln dsh"/>`+(e.t?lbl(W/2,y+14,e.t):'');y+=30}}
  const life=P.map((x,i)=>`<line x1="${X[i]}" y1="40" x2="${X[i]}" y2="${y+4}" class="ln dsh"/>`).join(''),head=P.map((x,i)=>`<rect x="${X[i]-pw[i]/2}" y="4" width="${pw[i]}" height="34" rx="9" class="${hi.has(x)?'ab':'bx'}"/>`+T(X[i],26,x,'b')).join('');
  return svg(W,y+10,life+head+body,id,'Sequence: '+P.join(', '),W>avail?W*.82:0)}

 // layers: a stack of full-width bands, top to bottom
 function layers(src,narrow,id,avail){const hi=new Set(),L=[];let arrows=false;
  for(const l of rows(src)){const s=l.trim();let m;if(m=s.match(/^@hi\s+(.+)/)){list(m[1]).forEach(x=>hi.add(x));continue}if(/^@arrows\b/.test(s)){arrows=true;continue}
   m=s.match(/^(.+?)\s+=\s+(.+)$/);L.push(m?{n:m[1],d:m[2]}:{n:s,d:''})}
  const W=narrow?Math.max(280,Math.min(avail,420)):600,nw=narrow?W-24:Math.min(200,Math.max(...L.map(x=>tw(x.n,14,1)))+28);let y=4,o='';
  for(const [i,x] of L.entries()){const D=x.d?wrap(x.d,narrow?W-28:W-nw-36,12):[],h=narrow?24+D.length*15+12:Math.max(46,D.length*15+24);
   o+=`<rect x="2" y="${y}" width="${W-4}" height="${h}" rx="10" class="${hi.has(x.n)?'ab':'bx'}"/>`+(narrow?T(14,y+22,x.n,'b','start')+D.map((l,k)=>T(14,y+40+k*15,l,'sm m','start')).join(''):T(16,y+h/2+5,x.n,'b','start')+D.map((l,k)=>T(nw+16,y+h/2+5-(D.length-1)*7.5+k*15,l,'sm m','start')).join(''));
   y+=h+(arrows&&i<L.length-1?22:8);if(arrows&&i<L.length-1)o+=`<path d="M${W/2} ${y-20}v12" class="ln" marker-end="url(#${id}a)"/>`}
  return svg(W,y,o,id,'Layers: '+L.map(x=>x.n).join(', '))}

 // tree from indentation (two spaces per level)
 function tree(src,narrow,id,avail){const hi=new Set(),root={c:[]},st=[[-1,root]];
  for(const l of rows(src)){let m;if(m=l.trim().match(/^@hi\s+(.+)/)){list(m[1]).forEach(x=>hi.add(x));continue}const d=l.match(/^\s*/)[0].length,n={t:l.trim(),c:[]};while(st[st.length-1][0]>=d)st.pop();st[st.length-1][1].c.push(n);st.push([d,n])}
  let leaf=0,depth=0;const G=narrow?10:18,place=(n,lv)=>{depth=Math.max(depth,lv);n.w=Math.max(44,tw(n.t,14,1)+22);n.lv=lv;if(!n.c.length){n.x=leaf+n.w/2;leaf+=n.w+G}else{n.c.forEach(c=>place(c,lv+1));n.x=(n.c[0].x+n.c[n.c.length-1].x)/2}};
  root.c.forEach(n=>place(n,0));const H=60,all=[],walk=n=>{all.push(n);n.c.forEach(walk)};root.c.forEach(walk);
  const o=all.map(n=>n.c.map(c=>`<line x1="${n.x+8}" y1="${n.lv*H+36}" x2="${c.x+8}" y2="${c.lv*H+8}" class="ln"/>`).join('')).join('')+all.map(n=>`<rect x="${n.x-n.w/2+8}" y="${n.lv*H+8}" width="${n.w}" height="28" rx="8" class="${hi.has(n.t)?'ab':'bx'}"/>`+T(n.x+8,n.lv*H+27,n.t,'b')).join('');
  const W=leaf-G+16;return svg(W,(depth+1)*H-14,o,id,'Tree: '+all.map(n=>n.t).join(', '),W>avail?W*.82:0)}

 // timeline: "when: what" lines; across on wide screens with up to 6 points, down otherwise
 function timeline(src,narrow,id,avail){const P=rows(src).map(l=>{const m=l.trim().match(/^([^:]{1,24}):\s*(.*)$/);return m?{w:m[1].trim(),t:m[2]}:{w:'',t:l.trim()}});
  if(narrow||P.length>6){const W=narrow?Math.max(280,Math.min(avail,420)):600;let y=10,o='';const L=P.map(p=>wrap(p.t,W-50,13));
   P.forEach((p,i)=>{o+=`<circle cx="16" cy="${y+8}" r="6" class="ab"/>`+T(34,y+13,p.w,'b a','start')+L[i].map((l,k)=>T(34,y+32+k*16,l,'sm','start')).join('');const h=30+L[i].length*16;if(i<P.length-1)o+=`<line x1="16" y1="${y+16}" x2="16" y2="${y+h+2}" class="ln"/>`;y+=h+8});
   return svg(W,y,o,id,'Timeline')}
  const W=Math.min(Math.max(avail,480),760),lw=Math.min(170,(W-40)/Math.max(1,P.length-1)*1.6),L=P.map(p=>wrap(p.t,lw,12)),m=Math.max(lw/2,30)+6,s=(W-2*m)/Math.max(1,P.length-1);
  const up=Math.max(1,...L.filter((x,i)=>i%2===0).map(x=>x.length)),dn=Math.max(1,...L.filter((x,i)=>i%2===1).map(x=>x.length)),ax=up*15+34;
  let o=`<line x1="${m}" y1="${ax}" x2="${W-m}" y2="${ax}" class="ln"/>`;
  P.forEach((p,i)=>{const x=P.length>1?m+i*s:W/2,u=i%2===0;o+=`<circle cx="${x}" cy="${ax}" r="7" class="ab"/>`+T(x,u?ax-16:ax+28,p.w,'b a')+L[i].map((l,k)=>T(x,u?ax-34-(L[i].length-1-k)*15:ax+46+k*15,l,'sm')).join('')});
  return svg(W,ax+46+dn*15,o,id,'Timeline')}

 // UML class diagram (LLD): class/interface/abstract/enum blocks with + - # members, and relations
 const REL=/^(\S+)\s+(<\|--|<\|\.\.|\*--|o--|-->|\.\.>|--)\s+(\S+)(?:\s*:\s*(.*))?$/;
 function klass(src,narrow,id,avail){const N=new Map(),Ed=[];let cur=null;const add=(k,kind='class')=>{if(!N.has(k))N.set(k,{id:k,kind,f:[],m:[]});return N.get(k)};
  for(const l of rows(src)){const s=l.trim();let m;
   if(m=s.match(/^(class|interface|abstract|enum)\s+(\S+)/)){cur=add(m[2]);cur.kind=m[1];continue}
   if(m=s.match(REL)){const[,a,t,b,lb]=m;add(a);add(b);Ed.push({a,b,t,label:lb||''});cur=null;continue}
   if(cur&&/^[+\-#~]/.test(s)){const x=s.replace(/~([^~]+)~/g,'<$1>');(x.includes('(')?cur.m:cur.f).push(x)}}
  N.forEach(n=>{n.head=n.kind==='class'?'':`«${n.kind}»`;n.w=Math.max(120,tw(n.id,14,1),n.head?tw(n.head,12):0,...[...n.f,...n.m].map(x=>tw(x,12.5,0,1)))+24;n.hh=n.head?44:30;n.h=n.hh+Math.max(1,n.f.length)*17+Math.max(1,n.m.length)*17+16;n.hi=n.kind==='interface'});
  const g=layout(N,Ed,'down',[64,28]);let o='';
  for(const e of Ed){const a=N.get(e.a),b=N.get(e.b),down=b.y>a.y+a.h/2,right=b.x>a.x,P=down?[a.x+a.w/2,a.y+a.h]:[right?a.x+a.w:a.x,a.y+a.h/2],Q=down?[b.x+b.w/2,b.y]:[right?b.x:b.x+b.w,b.y+b.h/2],d=down?(Q[1]-P[1])/2:(Q[0]-P[0])/2,p=down?[P,[P[0],P[1]+d],[Q[0],Q[1]-d],Q]:[P,[P[0]+d,P[1]],[Q[0]-d,Q[1]],Q];
   const start={'<|--':'t','<|..':'t','*--':'d','o--':'o'}[e.t],end={'-->':'a','..>':'a'}[e.t];
   o+=`<path d="${C(p)}" class="ln${e.t.includes('..')?' dsh':''}"${start?` marker-start="url(#${id}${start})"`:''}${end?` marker-end="url(#${id}${end})"`:''}/>`;if(e.label){const[x,y]=bez(p,.5);o+=lbl(x,y,e.label)}}
  N.forEach(n=>{const x=n.x,y=n.y;o+=`<rect x="${x}" y="${y}" width="${n.w}" height="${n.h}" rx="8" class="${n.hi?'ab':'bx'}"/>`+(n.head?T(x+n.w/2,y+17,n.head,'sm m'):'')+T(x+n.w/2,y+n.hh-9,n.id,'b')+`<line x1="${x}" y1="${y+n.hh}" x2="${x+n.w}" y2="${y+n.hh}" class="ln"/>`;
   let yy=y+n.hh+16;n.f.forEach(f=>{o+=T(x+10,yy,f,'mem','start');yy+=17});if(!n.f.length)yy+=17;o+=`<line x1="${x}" y1="${yy-9}" x2="${x+n.w}" y2="${yy-9}" class="ln"/>`;yy+=8;n.m.forEach(f=>{o+=T(x+10,yy,f,'mem','start');yy+=17})});
  const W=g.W+16;return svg(W,g.H+16,`<g transform="translate(8,8)">${o}</g>`,id,'Class diagram: '+[...N.keys()].join(', '),W>avail?W*.82:0)}

 const TYPES={flow:(s,n,i,a)=>flow(s,n,i,'flow',a),arch:(s,n,i,a)=>flow(s,n,i,'arch',a),seq,layers,tree,timeline,class:klass};
 // avail: the width the drawing may use (the figure's inner width)
 const draw=(type,src,narrow,avail=narrow?340:900)=>(TYPES[type]||TYPES.flow)(src,narrow,'dg'+(++uid),avail);
 return{draw,rows,graph,types:Object.keys(TYPES)}})();
// figures narrower than this draw flow/arch top to bottom, timelines as a list and layers stacked
const DG_NARROW=560;
function mountDiagrams(root){root.querySelectorAll('figure.dg').forEach(f=>{const pre=f.querySelector(':scope>pre');if(pre){f.dataset.src=pre.textContent;pre.remove()}
 const paint=()=>{const cs=getComputedStyle(f),w=(f.clientWidth||innerWidth)-parseFloat(cs.paddingLeft||0)-parseFloat(cs.paddingRight||0),b=Math.round(w/40);if(f.dataset.b===String(b)&&f.querySelector(':scope>svg'))return;f.dataset.b=b;let h;
  try{h=DG.draw(f.dataset.type,f.dataset.src||'',w<DG_NARROW,w)}catch(e){console.error(e);h=`<pre>${esc(f.dataset.src||'')}</pre>`}
  const old=f.querySelector(':scope>svg,:scope>pre');old?old.outerHTML=h:f.insertAdjacentHTML('afterbegin',h);
  // still wider than the screen: say so, since nothing else shows that it scrolls
  const wide=/min-width/.test(h.slice(0,300))&&f.scrollWidth>f.clientWidth+2;let hint=f.querySelector(':scope>.dg-hint');if(wide&&!hint)f.querySelector(':scope>svg')?.insertAdjacentHTML('afterend','<p class="dg-hint">Wide diagram: swipe sideways to see all of it.</p>');else if(!wide&&hint)hint.remove()};
 paint();if(!f._ro&&typeof ResizeObserver!=='undefined'){let t;f._ro=new ResizeObserver(()=>{clearTimeout(t);t=setTimeout(paint,150)});f._ro.observe(f)}})}
