// Live AI interview (view ivlive, arg = scope): Gemini Live by voice, or a typed interview, then a scored debrief.
// Voice: /api/interview-live mints a one-use token whose setup (model, interviewer prompt, voice, tools, resumption) is locked on the server;
// audio goes straight between this page and Google. The server sends a resumption handle as the session runs; on goAway or a dropped socket
// a fresh token carrying that handle continues the same conversation, so a session is not capped by one connection.
// Tools the interviewer calls: show_question (question card), note_answer (score per question), end_interview. Without tools it still works, from captions.
const liveEndpoint='wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained';
const IVVOICES=['Zephyr','Kore','Orus','Puck','Charon','Aoede'];
const ROUNDS=[['concept','Concepts'],['scenario','Scenarios and debugging'],['hld','System design (HLD)'],['lld','Object design and code (LLD)'],['project','Project deep-dive'],['behavioural','Behavioural'],['mixed','Mixed role loop']];
let activeInterview=null,ivLast=null; // ivLast: the debrief just made, shown until you leave the page
const roundFor=s=>s.startsWith('proj:')?'project':s.startsWith('role:')?'mixed':s.startsWith('q:')?'concept':s.startsWith('hld')||IX.get(s)?.s?.id==='hld'?'hld':s.startsWith('lld')||IX.get(s)?.s?.id==='lld'?'lld':IX.get(s)?.s?.id==='behavioural'?'behavioural':'concept';
const lvOpt={};// start-screen choices for this visit
V.ivlive=()=>{if(!ivLoad())return ivWait();const s=arg||'role:mix',q=s.startsWith('q:')&&IV.q.find(x=>x.id===s.slice(2)),name=q?q.q:ivName(s);
 if(!q&&!s.startsWith('role:')&&!IX.has(s))return ivEmpty('This interview scope is not in the course.',btn('Back to Learn','ivgo','ivl','l'));
 const x=activeInterview;if(x&&x.scope===s)return lvSession(x);
 if(ivLast&&ivLast.scope===s)return lvDone(ivLast);
 const o={round:roundFor(s),level:U.ivlevel||'mid',role:U.ivrole||'',mins:q?5:10,voice:U.ivvoice||'Zephyr',...lvOpt[s]},back=q?ivBack(IX.get(q.t).n.title,'ivl',q.t):s.startsWith('role:')?ivBack('Today','iv'):s.startsWith('proj:')?ivBack('Project','ivp',s.slice(5)):ivBack(ivName(s),'ivl',s);lvOpt[s]=o;
 const past=IS.mocks.filter(m=>m.scope===s).slice(-3).reverse();
 return `<div class="stack lvstart">${back}<div><p class="eyebrow">Live AI interview</p><h1 tabindex="-1">${esc(name)}</h1></div>
<section class="card stack"><div class="stack" style="gap:8px"><b class="sm">Round</b>${pick('chips','lvround',ROUNDS,o.round,'Round')}</div>
<div class="g2"><div class="stack" style="gap:8px"><b class="sm">Level</b>${pick('seg','lvlevel',LEVELS.map(([k,l])=>[k,l.split(' ')[0]]),o.level,'Level')}</div><div class="stack" style="gap:8px"><b class="sm">Length</b>${pick('seg','lvmins',[5,10,15,30].map(n=>[String(n),n+' min']),String(o.mins),'Length')}</div></div>
<div class="g2">${select('lvrole','Role',[['','Any role'],...ROLES],o.role)}${select('lvvoice','Voice',IVVOICES.map(v=>[v,v]),o.voice)}</div>
<label class="row chk"><input type="checkbox" id="lvkeep" ${U.ivkeep?'checked':''}> Keep the transcript with the debrief</label>
<p class="sm mut">${aiOn()?'Gemini asks one question at a time and follows up on your answers. Your microphone audio goes to Google during the interview. Use headphones for the cleanest turn-taking.':esc(location.protocol.startsWith('http')?'Add your app key in Settings to start live interviews.':'Live interviews work on the hosted app.')}</p>
<div class="row">${btn(icon('mic')+'Start voice interview','ivvoice','','p',!aiOn())}${btn(icon('chat')+'Text interview','ivtext','','l',!aiOn())}${aiOn()?'':btn('Settings','ivgo','ivs','l')}</div></section>
${past.length?`<section class="stack"><h2>Earlier on this</h2>${past.map(ivMockCard).join('')}</section>`:''}</div>`};
Object.assign(act,{lvround(v){lvOpt[arg].round=v;render()},lvlevel(v){lvOpt[arg].level=v;render()},lvmins(v){lvOpt[arg].mins=+v;render()},
 ivvoice(){lvStart('voice')},ivtext(){lvStart('typed')},
 ivlivetext(s){go('ivlive',s);lvStart('typed')},
 ivlive(s){go('ivlive',s)}});
SEL.lvrole=v=>{lvOpt[arg].role=v};SEL.lvvoice=v=>{lvOpt[arg].voice=v;U.ivvoice=v;saveUI()};

// ---- session screen (full screen while it runs)
const lvSession=x=>`<main class="live" data-st="${x.st||'connecting'}"><header class="row bet"><button type="button" class="btn l s" data-act="lvend">${icon('x')}End</button><span class="sm mut grow" style="text-align:center">${esc(x.title)} · ${esc(ROUNDS.find(r=>r[0]===x.round)[1])}</span><span class="num lvclock" id="lvclock">${fmt(x.mins*60)}</span></header>
<div class="lvorb" aria-hidden="true"><span class="ring"></span><span class="core">${icon(x.mode==='typed'?'chat':'mic')}</span></div><p class="lvst" id="lvst" role="status">${esc(x.status||'')}</p>
<section class="card lvq" id="lvq" ${x.q?'':'hidden'}><p class="sm mut" id="lvqn">Question ${x.qn||1}</p><h2 id="lvqt">${esc(x.q||'')}</h2></section>
<div class="lvcap" id="lvcap"></div>
${x.mode==='typed'?`<form class="stack lvform" id="lvform"><textarea class="inp" id="lvans" rows="4" maxlength="2000" placeholder="Type your answer"></textarea><div class="row">${btn('Send','lvsend','','p grow')}${btn('Hint','lvhint','','l')}${btn('Skip','lvskip','','l')}</div></form>`:
`<div class="row lvctl">${btn(icon(x.muted?'mic':'pause')+(x.muted?'Unmute':'Mute'),'lvmute','','l')}${btn(icon('hint')+'Hint','lvhint','','l')}${btn('Repeat','lvrepeat','','l')}${btn('Skip','lvskip','','l')}</div>
<label class="row chk lvptl"><input type="checkbox" id="lvptt" ${x.ptt?'checked':''}> Push to talk</label>${x.ptt?`<button type="button" class="btn p lvptt" id="lvhold">Hold to talk</button>`:''}`}
<details class="lvtr"><summary class="sm">Transcript</summary><div id="lvtr"></div></details></main>`;
function lvPaint(x){if(x!==activeInterview||view!=='ivlive')return;const m=$('.live');if(!m)return;m.dataset.st=x.st||'';const st=$('#lvst');if(st&&st.textContent!==x.status)st.textContent=x.status||'';
 const c=$('#lvq');if(c){c.hidden=!x.q;$('#lvqt').textContent=x.q||'';$('#lvqn').textContent='Question '+(x.qn||1)}
 const cap=$('#lvcap');if(cap){const T=x.turns.slice(-2);cap.innerHTML=T.map(t=>`<p class="${t.role==='You'?'you':''}"><b>${t.role==='You'?'You':'Interviewer'}</b> ${esc(t.text.slice(-260))}</p>`).join('')}
 const tr=$('#lvtr');if(tr&&tr.parentElement.open)tr.innerHTML=x.turns.map(t=>`<p><b>${esc(t.role)}:</b> ${esc(t.text)}</p>`).join('')}
const lvSet=(x,st,status)=>{if(st)x.st=st;if(status!=null)x.status=status;lvPaint(x)};
function lvSay(x,role,text,append){if(!text)return;const L=x.turns.at(-1);if(append&&L?.role===role)L.text+=text;else x.turns.push({role,text});
 if(role==='Interviewer'&&!x.tools){const a=x.turns.at(-1).text,m=a.match(/[^.?!]*\?(?=[^?]*$)/);if(m&&m[0].trim().length>12&&m[0].trim()!==x.q){x.q=m[0].trim();x.qn=(x.qn||0)+(x.newQ?1:0);x.newQ=false}}
 if(role==='You')x.newQ=true;lvPaint(x)}

// ---- start and stop
function lvNew(mode){const s=arg,o=lvOpt[s]||{};leaveInterview();ivLast=null;U.ivkeep=!!$('#lvkeep')?.checked;saveUI();
 return activeInterview={scope:s,mode,round:o.round||roundFor(s),level:o.level||'mid',role:o.role||'',mins:o.mins||10,voice:o.voice||'Zephyr',title:s.startsWith('q:')?'One question':ivName(s),
  turns:[],notes:[],asked:[],playing:new Set(),nextAudio:0,qn:0,st:'connecting',status:'Starting…',retries:0,keep:U.ivkeep,started:Date.now()}}
function lvStart(mode){if(!aiOn())return;const x=lvNew(mode);render();if(mode==='voice')lvVoice(x);else lvTyped(x)}
function stopVoice(x){clearTimeout(x.connectTimer);clearInterval(x.clockTimer);cancelAnimationFrame(x.raf);x.tokenAbort?.abort();
 x.stream?.getTracks().forEach(t=>t.stop());if(x.worklet){x.worklet.port.onmessage=null;x.worklet.port.close();x.worklet.disconnect()}
 x.micNode?.disconnect();x.silence?.disconnect();for(const s of[x.socket,x.next])if(s&&s.readyState<WebSocket.CLOSING){s.onclose=null;s.close()}
 stopPlayback(x);if(x.audio&&x.audio.state!=='closed')x.audio.close().catch(()=>{});x.lock?.release?.().catch(()=>{});
 x.stream=x.worklet=x.micNode=x.silence=x.socket=x.next=x.audio=x.lock=null}
function stopPlayback(x){for(const s of x.playing)try{s.stop()}catch{}x.playing.clear();x.nextAudio=0}
function leaveInterview(){if(!activeInterview)return;const x=activeInterview;activeInterview=null;stopVoice(x)}
addEventListener('pagehide',leaveInterview);
document.addEventListener('visibilitychange',()=>{const x=activeInterview;if(x?.mode==='voice'&&document.visibilityState==='visible'&&x.st!=='connecting'&&!x.lock&&navigator.wakeLock)navigator.wakeLock.request('screen').then(l=>x.lock=l).catch(()=>{})});
function lvClock(x){const t=()=>{if(x!==activeInterview)return;const left=Math.max(0,Math.ceil((x.deadline-Date.now())/1000)),c=$('#lvclock');if(c)c.textContent=fmt(left);
  if(left<=60&&!x.warned&&x.mode==='voice'){x.warned=1;lvText(x,'[Timer] One minute left. Finish the current question, then close the interview.')}
  if(!left&&!x.ending){x.ending=1;if(x.mode==='voice'){lvText(x,'[Timer] Time is up. Thank the candidate in one sentence and call end_interview.');setTimeout(()=>lvFinish(x),9000)}else lvFinish(x)}};
 t();x.clockTimer=setInterval(t,500)}

// ---- voice
const lvSend=(x,p,sock=x.socket)=>{if(sock?.readyState!==WebSocket.OPEN)return false;if(sock.bufferedAmount>256000)return false;try{sock.send(JSON.stringify(p));return true}catch{return false}};
const lvText=(x,t)=>lvSend(x,{clientContent:{turns:[{role:'user',parts:[{text:t}]}],turnComplete:true}});
async function lvVoice(x){const AC=window.AudioContext||window.webkitAudioContext;lvSet(x,'connecting','Waiting for microphone permission…');
 if(!AC||!navigator.mediaDevices?.getUserMedia||!window.isSecureContext)return lvDrop(x,'The microphone is not available here. Use the hosted app over HTTPS, or try a text interview.');
 try{x.audio=new AC();const started=x.audio.resume();started.catch(()=>{});
  const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
  if(x!==activeInterview){stream.getTracks().forEach(t=>t.stop());return}x.stream=stream;await started;
  if(!x.audio.audioWorklet)throw Error('This browser cannot process live microphone audio.');
  await x.audio.audioWorklet.addModule(new URL('interview-mic.js',location.href));if(x!==activeInterview)return;
  x.micNode=x.audio.createMediaStreamSource(stream);x.worklet=new AudioWorkletNode(x.audio,'interview-mic');x.silence=x.audio.createGain();x.silence.gain.value=0;
  x.micNode.connect(x.worklet).connect(x.silence).connect(x.audio.destination);
  // mic level for the orb
  const an=x.audio.createAnalyser();an.fftSize=512;x.micNode.connect(an);const buf=new Float32Array(an.fftSize),loop=()=>{if(x!==activeInterview)return;an.getFloatTimeDomainData(buf);let s=0;for(const v of buf)s+=v*v;
   const lv=x.muted?0:Math.min(1,Math.sqrt(s/buf.length)*6),o=$('.lvorb');if(o)o.style.setProperty('--lv',lv.toFixed(2));
   const sp=x.audio&&x.nextAudio>x.audio.currentTime;if(x.st==='live'||x.st==='speaking'){const st=sp?'speaking':'live';if(st!==x.st)lvSet(x,st,sp?'Interviewer is speaking…':x.muted?'Muted':x.ptt?'Hold to talk':'Listening…')}x.raf=requestAnimationFrame(loop)};loop();
  x.worklet.port.onmessage=({data})=>{if(x!==activeInterview||x.muted||!x.ready)return;lvSend(x,{realtimeInput:{audio:{data:btoa(String.fromCharCode(...new Uint8Array(data))),mimeType:'audio/pcm;rate=16000'}}})};
  stream.getAudioTracks().forEach(t=>t.addEventListener('ended',()=>lvDrop(x,'The microphone stopped.')));
  if(navigator.wakeLock)x.lock=await navigator.wakeLock.request('screen').catch(()=>null);
  lvSet(x,'connecting','Connecting to Gemini Live…');await lvConnect(x)}
 catch(e){lvDrop(x,e.name==='NotAllowedError'?'Microphone permission was denied. You can do a text interview instead.':e.name==='NotFoundError'?'No microphone was found. You can do a text interview instead.':e.message)}}
// open a socket with a fresh token; with a handle it resumes the same conversation (the old socket closes once the new one is ready)
async function lvConnect(x,handle){x.tokenAbort=new AbortController();
 const r=await fetch('/api/interview-live',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+U.key},signal:x.tokenAbort.signal,
  body:JSON.stringify({scope:x.scope,round:x.round,level:x.level,role:x.role,mins:x.mins,voice:x.voice,...(handle?{handle}:{})})}),j=await r.json().catch(()=>({}));
 if(!r.ok||!j.token)throw Error(j.error||'Gemini Live could not start.');if(x!==activeInterview)return;x.tools=!!j.tools;
 const ws=new WebSocket(liveEndpoint+'?access_token='+encodeURIComponent(j.token));ws.binaryType='arraybuffer';if(handle)x.next=ws;else x.socket=ws;
 ws.onopen=()=>lvSend(x,{setup:{model:j.model}},ws);
 ws.onmessage=({data})=>{if(x!==activeInterview)return;try{lvMsg(x,ws,JSON.parse(typeof data==='string'?data:new TextDecoder().decode(data)))}catch(e){console.error(e)}};
 ws.onclose=e=>{if(x===activeInterview&&(ws===x.socket||ws===x.next))lvClosed(x,ws,e)};
 clearTimeout(x.connectTimer);x.connectTimer=setTimeout(()=>{if(ws.readyState!==WebSocket.CLOSED&&!ws.ok){ws.onclose=null;ws.close();lvClosed(x,ws,{code:4000,reason:'timeout'})}},15000)}
function lvMsg(x,ws,m){
 if(m.setupComplete){ws.ok=1;clearTimeout(x.connectTimer);
  if(ws===x.next){const old=x.socket;x.socket=ws;x.next=null;if(old){old.onclose=null;old.close()}x.reconnecting=0;lvSet(x,'live','Reconnected. Carry on.');return}
  if(!x.ready){x.ready=1;x.deadline=Date.now()+x.mins*60000;lvClock(x);lvSet(x,'live','Listening…');
   lvText(x,x.scope.startsWith('q:')?'[Start] Greet me in one short sentence, then ask the question.':'[Start] Greet me in one short sentence, then ask the first question.')}return}
 if(m.sessionResumptionUpdate?.resumable&&m.sessionResumptionUpdate.newHandle)x.handle=m.sessionResumptionUpdate.newHandle;
 if(m.goAway&&!x.next&&x.handle&&!x.ending)lvResume(x);
 const e=m.serverContent;
 if(e){if(e.interrupted)stopPlayback(x);
  if(e.inputTranscription?.text)lvSay(x,'You',e.inputTranscription.text,true);
  if(e.outputTranscription?.text)lvSay(x,'Interviewer',e.outputTranscription.text,true);
  if(!e.interrupted)for(const p of e.modelTurn?.parts||[])lvPlay(x,p.inlineData);
  if(e.turnComplete&&x.ending&&x.endCalled)setTimeout(()=>lvFinish(x),Math.max(600,(x.nextAudio-(x.audio?.currentTime||0))*1000+400))}
 if(m.toolCall?.functionCalls?.length){const R=[];for(const f of m.toolCall.functionCalls){const a=f.args||{};
   if(f.name==='show_question'&&a.text){x.q=String(a.text).slice(0,400);x.qn=(x.qn||0)+1;x.asked.push({q:x.q,topic:a.topic_id||'',qid:a.question_id||''});lvPaint(x)}
   else if(f.name==='note_answer'){const cur=x.asked.at(-1)||{q:x.q||''};x.notes.push({...cur,score:Math.max(1,Math.min(5,+a.score||0))||null,covered:[].concat(a.covered||[]).slice(0,8),missing:[].concat(a.missing||[]).slice(0,8)})}
   else if(f.name==='end_interview'){x.ending=1;x.endCalled=1;x.summary=a.summary||'';setTimeout(()=>lvFinish(x),8000)}
   R.push({id:f.id,name:f.name,response:{result:'ok',scheduling:'SILENT'}})}
  lvSend(x,{toolResponse:{functionResponses:R}})}}
function lvPlay(x,p){const c=x.audio;if(!c||typeof p?.data!=='string'||!p.mimeType?.startsWith('audio/pcm'))return;const rate=+(p.mimeType.match(/rate=(\d+)/)?.[1]||24000);if(rate<8000||rate>96000)return;
 const d=Uint8Array.from(atob(p.data),ch=>ch.charCodeAt(0)),n=d.length>>1;if(!n)return;const b=c.createBuffer(1,n,rate),s=b.getChannelData(0),v=new DataView(d.buffer);for(let i=0;i<n;i++)s[i]=v.getInt16(i*2,true)/32768;
 const src=c.createBufferSource();src.buffer=b;src.connect(c.destination);src.onended=()=>x.playing.delete(src);x.playing.add(src);const at=Math.max(c.currentTime+.03,x.nextAudio);src.start(at);x.nextAudio=at+b.duration}
async function lvResume(x){if(x.reconnecting)return;x.reconnecting=1;x.retries++;lvSet(x,null,'Keeping the session going…');
 try{await lvConnect(x,x.handle)}catch(e){x.reconnecting=0;if(x===activeInterview&&!x.socket?.ok)lvDrop(x,e.message)}}
function lvClosed(x,ws,e){if(x.ending)return lvFinish(x);
 const left=x.deadline?x.deadline-Date.now():0;
 if(ws===x.next){x.next=null;x.reconnecting=0;if(x.socket?.readyState===WebSocket.OPEN)return; // the resume failed but the old socket still works
  return x.retries<4&&left>15000?lvResume(x):lvDrop(x,'Gemini Live could not reconnect.')}
 if(x.next){x.socket=null;lvSet(x,'connecting','Reconnecting…');return} // a resume is already on its way
 if(x.handle&&left>15000&&x.retries<4){x.socket=null;x.reconnecting=0;lvSet(x,'connecting','Connection dropped. Reconnecting…');lvResume(x);return}
 lvDrop(x,e?.reason==='timeout'?'Gemini Live took too long to connect.':'Gemini Live disconnected.')}
function lvDrop(x,msg){if(x!==activeInterview||x.st==='dropped')return;stopVoice(x);x.st='dropped';x.status=msg;
 const m=$('.live');if(m){m.dataset.st='dropped';$('#lvst').textContent=msg;const c=m.querySelector('.lvctl,.lvform');if(c)c.outerHTML=`<div class="row lvctl">${x.turns.some(t=>t.role==='You')?btn('Get my debrief','lvend','','p'):''}${btn('Continue in text','lvtotext','','l')}${btn('Back','lvquit','','l')}</div>`}}
Object.assign(act,{
 lvmute(){const x=activeInterview;if(!x?.stream)return;x.muted=!x.muted;x.stream.getAudioTracks().forEach(t=>t.enabled=!x.muted);x.worklet?.port.postMessage(!x.muted);if(x.muted)lvSend(x,{realtimeInput:{audioStreamEnd:true}});
  const b=$('[data-act=lvmute]');if(b)b.innerHTML=icon(x.muted?'mic':'pause')+(x.muted?'Unmute':'Mute');lvSet(x,null,x.muted?'Muted':'Listening…')},
 lvhint(){const x=activeInterview;if(!x)return;x.mode==='typed'?lvTypedSend(x,'[I am stuck] Give me a small hint for the current question, without the answer.'):lvText(x,'[Candidate taps Hint] Give a small hint for the current question, without giving the answer.')},
 lvrepeat(){const x=activeInterview;if(x)lvText(x,'[Candidate taps Repeat] Repeat the current question, a little more slowly.')},
 lvskip(){const x=activeInterview;if(!x)return;x.mode==='typed'?lvTypedSend(x,'[Skip] I would like to skip this question. Note it as not answered and ask the next one.'):lvText(x,'[Candidate taps Skip] Note this question as not answered (call note_answer with score 1), then ask the next question.')},
 lvend(){const x=activeInterview;if(x)lvFinish(x)},
 lvquit(){const s=activeInterview?.scope;leaveInterview();go('ivlive',s)},
 lvtotext(){const x=activeInterview;if(!x)return;stopVoice(x);x.mode='typed';x.st='typed';render();if(x.turns.at(-1)?.role!=='Interviewer')lvTypedNext(x)}
});
// push to talk: the mic sends only while the button is held
document.addEventListener('change',e=>{if(e.target.id!=='lvptt')return;const x=activeInterview;if(!x)return;x.ptt=e.target.checked;x.muted=x.ptt;x.stream?.getAudioTracks().forEach(t=>t.enabled=!x.muted);render()});
document.addEventListener('pointerdown',e=>{if(e.target.closest?.('#lvhold')){const x=activeInterview;if(!x?.stream)return;stopPlayback(x);x.muted=false;x.stream.getAudioTracks().forEach(t=>t.enabled=true);lvSet(x,null,'Talking… release to send')}});
['pointerup','pointercancel'].forEach(k=>document.addEventListener(k,()=>{const x=activeInterview;if(!x?.ptt||x.muted)return;x.muted=true;x.stream?.getAudioTracks().forEach(t=>t.enabled=false);lvSend(x,{realtimeInput:{audioStreamEnd:true}});lvSet(x,null,'Hold to talk')}));

// ---- typed interview (iv-practice on /api/ai)
const lvTranscript=(x,max=6800)=>{const L=x.turns.map(t=>(t.role==='You'?'Candidate':'Interviewer')+': '+t.text.trim()).filter(l=>!/:\s*$/.test(l)).join('\n');return L.length<=max?L:L.slice(0,600)+'\n[…]\n'+L.slice(-(max-620))};
async function lvTypedNext(x){lvSet(x,'thinking','Interviewer is thinking…');
 try{const a=await ivCall('iv-practice',x.scope,`Round: ${x.round}. Level: ${x.level}.${x.role?' Role: '+x.role+'.':''}\n${x.turns.length?'Conversation so far:\n'+lvTranscript(x)+'\nContinue: react briefly to the last answer (no score), then ask one follow-up or the next question.':'Start: one short greeting, then the first question.'}`);
  if(x!==activeInterview)return;lvSay(x,'Interviewer',a.trim());lvSet(x,'typed','Your turn: type your answer.');$('#lvans')?.focus()}
 catch(e){if(x===activeInterview)lvSet(x,'typed','Could not reach the interviewer: '+e.message)}}
function lvTyped(x){x.st='typed';x.deadline=Date.now()+x.mins*60000;lvClock(x);lvTypedNext(x)}
function lvTypedSend(x,t){lvSay(x,'You',t);lvTypedNext(x)}
document.addEventListener('submit',e=>{if(e.target.id!=='lvform')return;e.preventDefault();act.lvsend()});
act.lvsend=()=>{const x=activeInterview,f=$('#lvans');if(!x||x.st==='thinking'||!f?.value.trim())return;const t=f.value.trim();f.value='';lvTypedSend(x,t)};

// ---- debrief: the interviewer's per-question notes plus the transcript, scored by iv-debrief (JSON), saved to Progress; weak bank questions go to spaced review
async function lvFinish(x){if(x!==activeInterview||x.finishing)return;x.finishing=1;stopVoice(x);clearInterval(x.clockTimer);
 const you=x.turns.filter(t=>t.role==='You').map(t=>t.text).join(' ').trim();
 if(you.split(/\s+/).length<8){activeInterview=null;ivLast={scope:x.scope,empty:1,round:x.round};render();return}
 activeInterview=null;ivLast={scope:x.scope,pending:1,round:x.round};render();
 const notes=x.notes.length?'Interviewer notes per question:\n'+x.notes.map((n,i)=>`${i+1}. ${n.q} | score ${n.score??'?'} | covered: ${n.covered.join('; ')} | missing: ${n.missing.join('; ')}${n.topic?' | topic '+n.topic:''}`).join('\n')+'\n':'';
 let d;try{d=JSON.parse(await ivCall('iv-debrief',x.scope,`Round: ${x.round}. Level: ${x.level}. Length: ${x.mins} min.${x.summary?'\nInterviewer summary: '+x.summary:''}\n${notes}Transcript:\n${lvTranscript(x,6000)}`))}catch(e){d={error:e.message}}
 const m={id:Date.now().toString(36),date:Date.now(),scope:x.scope,round:ROUNDS.find(r=>r[0]===x.round)[1],level:x.level,mins:Math.max(1,Math.round((Date.now()-x.started)/60000)),
  score:d.score!=null?Math.round(Math.max(1,Math.min(5,+d.score))*10)/10:null,dims:d.dims||null,strengths:d.strengths||[],gaps:d.gaps||[],next:d.next||[],
  items:(d.items||[]).slice(0,12).map(it=>({q:String(it.q||'').slice(0,300),score:+it.score||null,summary:String(it.summary||'').slice(0,400),missing:[].concat(it.missing||[]).slice(0,5),better:String(it.better||'').slice(0,900),topic:IX.has(it.topic)?it.topic:''})),
  ...(x.keep?{transcript:lvTranscript(x,12000)}:{}),...(d.error?{error:d.error}:{})};
 // bank questions the interviewer used: rate them from its score
 for(const n of x.notes)if(n.qid&&IS.srs!=null&&IV.q.some(q=>q.id===n.qid)&&n.score)ivRate(n.qid,n.score<=2?0:n.score===3?1:n.score===4?2:3);
 if(!d.error){IS.mocks.push(m);if(IS.mocks.length>200)IS.mocks.splice(0,IS.mocks.length-200);ivToday();ivSave()}
 ivLast=m;if(view==='ivlive'&&arg===x.scope)render()}
const lvDone=m=>`<div class="stack">${ivBack('Back','ivgo',m.scope.startsWith('proj:')?'ivp/'+m.scope.slice(5):m.scope.startsWith('role:')?'iv':m.scope.startsWith('q:')?'ivq':'ivl/'+m.scope)}
<div><p class="eyebrow">Debrief</p><h1 tabindex="-1">${esc(ivName(m.scope)||'Mock interview')}</h1></div>
${m.empty?ivEmpty('The interview ended before you answered, so there is nothing to score.'):m.pending?'<p class="mut" aria-busy="true">Scoring your answers…</p>':m.error?ivEmpty('Could not make the debrief: '+esc(m.error)):ivDebrief(m)}
<div class="row">${btn(icon('mic')+'Practise again','lvagain','','p')}${btn('All mocks','ivgo','ivg','l')}</div></div>`;
act.lvagain=()=>{ivLast=null;render()};
const IVDIMS=[['correctness','Correctness'],['depth','Depth'],['structure','Structure'],['communication','Communication'],['examples','Examples']];
function ivDebrief(m){const D=m.dims||{};return `${m.score!=null?`<div class="row ivdhead"><span class="ivscore big num">${m.score}</span><div class="grow"><b>Overall, out of 5</b><p class="sm mut">${esc(m.round||'')} · ${esc((LEVELS.find(l=>l[0]===m.level)||[,''])[1])}</p></div></div>`:''}
${Object.keys(D).length?`<div class="ivdims">${IVDIMS.filter(([k])=>D[k]!=null).map(([k,l])=>`<div><span class="sm">${l}</span>${bar(20*D[k])}<b class="num sm">${D[k]}</b></div>`).join('')}</div>`:''}
${m.strengths?.length?`<h3>What went well</h3><ul>${m.strengths.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:''}${m.gaps?.length?`<h3>Gaps</h3><ul>${m.gaps.map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`:''}
${m.items?.length?`<h3>Question by question</h3>${m.items.map((it,i)=>`<details class="ivdq"><summary><span class="grow">${i+1}. ${esc(it.q)}</span>${it.score?`<span class="ivscore num">${it.score}</span>`:''}</summary><div class="stack" style="gap:8px">${it.summary?`<p class="sm"><b>You said:</b> ${esc(it.summary)}</p>`:''}${it.missing?.length?`<p class="sm"><b>Missing:</b> ${it.missing.map(esc).join('; ')}</p>`:''}${it.better?`<div class="sm"><b>A stronger answer:</b> ${ivmd(it.better)}</div>`:''}${it.topic?`<div>${btn('Read: '+esc(IX.get(it.topic).n.title),'ivgo','ivl/'+it.topic,'l s')}</div>`:''}</div></details>`).join('')}`:''}
${m.next?.length?`<h3>Next steps</h3><ol>${m.next.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>`:''}${m.transcript?`<details><summary class="sm">Transcript</summary><pre class="ivtr">${esc(m.transcript)}</pre></details>`:''}`}
