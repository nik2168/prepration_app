// Interview widgets for lessons: <div class="viz" data-viz="NAME"></div>, mounted by mountViz (htet/src/viz.js). Tokens only; nothing moves unless the reader acts.
// Each widget's logic is a pure function on IVZ (tested in test/widgets.test.js); the VIZ entry only draws it.
const IVZ={
 // rate limiting: a token bucket (rate 2/s, capacity 4) and a fixed window (4 per 2 s) fed the same requests on a simulated clock
 rl:{R:2,CAP:4,W:2,L:4,
  init(){return{t:0,tok:4,used:0,log:[],last:null}},
  step(s,a){const{R,CAP,W,L}=IVZ.rl;s={...s,log:[...s.log]};
   if(a==='wait'){const t=s.t+1;return{...s,t,tok:Math.min(CAP,s.tok+R),used:Math.floor(t/W)!==Math.floor(s.t/W)?0:s.used,last:{wait:1}}}
   const n=a==='burst'?5:1;let tb=0,fw=0;
   for(let i=0;i<n;i++){const x=s.tok>=1,y=s.used<L;if(x){s.tok--;tb++}if(y){s.used++;fw++}s.log.push([x,y,s.t])}
   s.log=s.log.slice(-20);s.last={n,tb,fw};return s}}
};
VIZ.ratelimit=el=>{const M=IVZ.rl;let s=M.init(),hist=[];
 el.innerHTML=`<div class="vh"><b>Try it: token bucket vs fixed window</b><span class="sm mut" data-r="t"></span></div>
<p class="sm mut">Both allow about 2 requests a second. Bucket: refills 2 tokens a second, holds at most 4. Window: 4 requests per 2-second window.</p>
<div class="rlw"><section class="rlp"><b>Token bucket</b><div class="rltk" data-r="tk" role="img"></div><p class="sm" data-r="tbm"></p></section>
<section class="rlp"><b>Fixed window</b><div class="rlbar" data-r="bar" role="img"><i></i></div><p class="sm" data-r="fwm"></p></section></div>
<div class="rllog" data-r="log" aria-label="Recent requests"></div>
<p class="vmsg" role="status"></p>
<div class="row">${vbtn('Send 1','one','p s')}${vbtn('Send a burst of 5','burst')}${vbtn('Wait 1 second','wait')}${vbtn('Undo','back')}${vbtn('Reset','rst')}</div>`;
 const $r=k=>el.querySelector(`[data-r="${k}"]`),win=t=>Math.floor(t/M.W)*M.W;
 const draw=msg=>{$r('t').textContent=`Time ${s.t} s`;
  const tk=$r('tk');tk.innerHTML=Array.from({length:M.CAP},(_,i)=>`<i class="${i<s.tok?'on':''}"></i>`).join('');tk.setAttribute('aria-label',`${s.tok} of ${M.CAP} tokens`);
  $r('tbm').textContent=`${s.tok} of ${M.CAP} tokens`;
  const b=$r('bar');b.firstChild.style.width=(s.used/M.L*100)+'%';b.setAttribute('aria-label',`${s.used} of ${M.L} used`);
  $r('fwm').textContent=`${s.used} of ${M.L} used in window ${win(s.t)}–${win(s.t)+M.W} s`;
  $r('log').innerHTML=s.log.length?`<span class="sm mut">Last ${s.log.length} requests</span><div><span class="sm">Bucket</span>${s.log.map(x=>`<i class="${x[0]?'y':'n'}" title="t=${x[2]} s">${x[0]?'✓':'✕'}</i>`).join('')}</div><div><span class="sm">Window</span>${s.log.map(x=>`<i class="${x[1]?'y':'n'}" title="t=${x[2]} s">${x[1]?'✓':'✕'}</i>`).join('')}</div>`:'';
  el.querySelector('.vmsg').textContent=msg};
 const say=()=>{const l=s.last;if(!l)return'Send requests, then wait and see how each one refills. Try: Wait, Burst, Wait, Burst.';
  if(l.wait)return`One second passes. The bucket gains ${M.R} tokens (up to ${M.CAP}).${s.t%M.W===0?' A new window starts, so its count resets to 0.':' Still the same window.'}`;
  const tail=hist.length>=2&&s.t-1>=0?burstNote():'';
  return`${l.n===1?'1 request':'A burst of 5'}: the bucket allowed ${l.tb}, the window allowed ${l.fw}.${l.fw>l.tb?' The window still had room in this period even though requests just went through.':l.tb>l.fw?' The bucket had saved tokens; the window was used up until it resets.':''}${tail}`};
 const burstNote=()=>{const recent=s.log.filter(x=>x[2]>=s.t-1),a=recent.filter(x=>x[1]).length,b=recent.filter(x=>x[0]).length;
  return a>M.L?` In the last second the window let ${a} through, more than its limit of ${M.L} per ${M.W} s: that is the boundary burst. The bucket let ${b}.`:''};
 el.addEventListener('click',e=>{const k=e.target.closest('[data-k]')?.dataset.k;if(!k)return;
  if(k==='rst'){s=M.init();hist=[];return draw(say())}
  if(k==='back'){if(hist.length)s=hist.pop();return draw(hist.length?'Undone.':say())}
  hist.push(s);s=M.step(s,k);draw(say())});
 draw(say())};
