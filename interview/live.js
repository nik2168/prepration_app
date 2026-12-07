let activeInterview=null;
const liveEndpoint='wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained';

function intLivePage(id){
  const scope=interviewIndex.get(id);
  if(!scope)return intLearn();
  const kind=scope.topic?'Topic':scope.section?'Section':'Subject';
  const notice=interviewAiMessage();
  return `${intLink('Back to '+esc(scope.node.title),'learn/'+id,'l s')}
    ${intHeading('Live AI Interview',kind+' · '+scope.node.title)}
    <section class="card stack int-interview-card" data-interview-scope="${esc(id)}">
      <div id="int-live-status" role="status">${notice?
        `<p>${esc(notice)}</p>`:'<p>Gemini asks one question at a time. Voice mocks last up to six minutes. Your microphone audio goes to Google when you start.</p>'}</div>
      <div class="row" id="int-live-controls">${notice?intSettings():intInterviewButtons('ready')}</div>
      <div id="int-live-clock" class="sm mut" hidden></div>
      <div id="int-transcript" class="int-transcript" aria-label="Session captions and messages" tabindex="0" hidden></div>
      <form id="int-typed-form" class="stack" hidden>
        <label class="fld">Your answer<textarea class="inp" id="int-typed-answer" maxlength="1400"></textarea></label>
        <div><button class="btn p" type="submit" id="int-typed-submit">Send answer</button></div>
      </form>
      <div id="int-live-feedback" class="stack"></div>
    </section>`;
}
function intInterviewButtons(phase,session){
  if(phase==='ready')return btn('Start microphone','intVoice','','p')+btn('Practise in text','intText','','l');
  if(phase==='connecting')return btn('Cancel','intCancel','','l');
  if(phase==='voice')return btn(session.muted?'Unmute':'Mute','intMute','','l')+btn('End interview','intFinish','','p');
  if(phase==='typed')return btn('End interview','intFinish','','p');
  if(phase==='dropped')return btn('Continue in text','intText','','p')+btn('Start new voice mock','intVoice','','l')+
    (session.turns.some(t=>t.role==='You')?btn('Get feedback','intFinish','','l'):'');
  if(phase==='finished')return btn('Start new voice mock','intVoice','','p')+btn('Practise in text','intText','','l')+
    (session.canRetryFeedback?btn('Retry feedback','intFinish','','l'):'')+intLink('Progress','progress','l');
  return '';
}
function paintInterview(session,status=undefined){
  if(session!==activeInterview)return;
  const statusNode=$('#int-live-status');
  if(!statusNode)return;
  if(status!==undefined)statusNode.textContent=status;
  const controls=$('#int-live-controls');
  const buttons=intInterviewButtons(session.phase,session);
  if(controls.dataset.buttons!==buttons){
    controls.dataset.buttons=buttons;
    controls.innerHTML=buttons;
  }
  const clock=$('#int-live-clock');
  clock.hidden=session.phase!=='voice';
  $('#int-typed-form').hidden=session.phase!=='typed';
  $('#int-typed-submit').disabled=!!session.waiting;
  $('#int-typed-answer').disabled=!!session.waiting;
  $('#int-transcript').hidden=!session.turns.length;
}
function addInterviewText(session,role,text,append=false){
  if(session!==activeInterview||typeof text!=='string'||!text)return;
  const transcript=$('#int-transcript');
  if(!transcript)return;
  transcript.hidden=false;
  if(append&&session.turns.at(-1)?.role===role){
    session.turns.at(-1).text+=text;
    transcript.lastElementChild.lastElementChild.textContent=session.turns.at(-1).text;
  }else{
    session.turns.push({role,text});
    const row=document.createElement('div');
    const title=document.createElement('b');
    const body=document.createElement('p');
    title.textContent=role;
    body.textContent=text;
    row.append(title,body);
    transcript.append(row);
  }
  const focused=document.activeElement===transcript;
  if(!focused)transcript.scrollTop=transcript.scrollHeight;
}
function transcriptExcerpt(session,max=6800){
  const lines=session.turns.map(turn=>turn.role+': '+turn.text.trim()).filter(line=>!line.endsWith(':'));
  if(!lines.length)return '';
  const joined=lines.join('\n');
  if(joined.length<=max)return joined;
  const first=lines[0].slice(0,500);
  return first+'\n[Earlier turns omitted for length]\n'+joined.slice(-(max-first.length-45));
}
function stopPlayback(session){
  for(const source of session.playing)try{source.stop();}catch{}
  session.playing.clear();
  session.nextAudio=0;
}
function stopVoice(session){
  clearTimeout(session.connectTimer);
  clearInterval(session.clockTimer);
  session.tokenAbort?.abort();
  session.stream?.getTracks().forEach(track=>track.stop());
  if(session.worklet){
    session.worklet.port.onmessage=null;
    session.worklet.port.close();
    session.worklet.disconnect();
  }
  session.micNode?.disconnect();
  session.silence?.disconnect();
  if(session.socket&&session.socket.readyState<WebSocket.CLOSING){
    session.socket.onclose=null;
    session.socket.close();
  }
  stopPlayback(session);
  if(session.audio&&session.audio.state!=='closed')session.audio.close().catch(()=>{});
  session.stream=session.worklet=session.micNode=session.silence=session.socket=session.audio=null;
}
function leaveInterview(){
  if(!activeInterview)return;
  const session=activeInterview;
  activeInterview=null;
  stopVoice(session);
}
addEventListener('pagehide',leaveInterview);
addEventListener('pageshow',event=>{
  if(event.persisted&&view==='interview'&&String(arg).startsWith('live/'))renderInterview();
});
function beginInterview(){
  const card=$('[data-interview-scope]');
  const scope=card?.dataset.interviewScope;
  if(!scope||interviewAiMessage())return null;
  leaveInterview();
  activeInterview={scope,phase:'ready',turns:[],playing:new Set(),nextAudio:0};
  $('#int-transcript').replaceChildren();
  $('#int-live-feedback').replaceChildren();
  return activeInterview;
}
function dropInterview(session,message){
  if(session!==activeInterview||!['connecting','voice'].includes(session.phase))return;
  stopVoice(session);
  session.phase='dropped';
  paintInterview(session,message);
}
function sendLive(session,payload){
  const socket=session.socket;
  if(socket?.readyState!==WebSocket.OPEN)return false;
  if(socket.bufferedAmount>256000){
    dropInterview(session,'The connection could not keep up with microphone audio.');
    return false;
  }
  try{socket.send(JSON.stringify(payload));return true;}
  catch{
    dropInterview(session,'Gemini Live disconnected.');
    return false;
  }
}
function playInterviewAudio(session,part){
  const ctx=session.audio;
  if(!ctx||typeof part?.data!=='string'||!part.mimeType?.startsWith('audio/pcm'))return;
  const rate=Number(part.mimeType.match(/rate=(\d+)/)?.[1]||24000);
  if(rate<8000||rate>96000||part.data.length>400000)return;
  const data=Uint8Array.from(atob(part.data),c=>c.charCodeAt(0));
  const pcm=new DataView(data.buffer);
  const frames=Math.floor(data.length/2);
  if(!frames)return;
  const buffer=ctx.createBuffer(1,frames,rate);
  const samples=buffer.getChannelData(0);
  for(let i=0;i<frames;i++)samples[i]=pcm.getInt16(i*2,true)/32768;
  const source=ctx.createBufferSource();
  source.buffer=buffer;
  source.connect(ctx.destination);
  source.onended=()=>session.playing.delete(source);
  session.playing.add(source);
  const start=Math.max(ctx.currentTime+.03,session.nextAudio);
  source.start(start);
  session.nextAudio=start+buffer.duration;
}
function handleLiveMessage(session,data,duration){
  if(session!==activeInterview||!['connecting','voice'].includes(session.phase))return;
  const message=JSON.parse(typeof data==='string'?data:new TextDecoder().decode(data));
  if(message.setupComplete&&session.phase==='connecting'){
    clearTimeout(session.connectTimer);
    session.phase='voice';
    session.muted=false;
    session.deadline=Date.now()+duration*1000;
    paintInterview(session,'Microphone on. Gemini will ask the first question.');
    const tick=()=>{
      if(session!==activeInterview||session.phase!=='voice')return;
      const remaining=Math.max(0,Math.ceil((session.deadline-Date.now())/1000));
      $('#int-live-clock').textContent=fmt(remaining)+' remaining';
      if(!remaining)finishInterview();
    };
    tick();
    session.clockTimer=setInterval(tick,250);
    sendLive(session,{realtimeInput:{text:'Start the mock interview now. Ask the first interview question aloud.'}});
    return;
  }
  const event=message.serverContent;
  if(event){
    if(event.interrupted)stopPlayback(session);
    if(event.inputTranscription?.text)addInterviewText(session,'You',event.inputTranscription.text,true);
    if(event.outputTranscription?.text)addInterviewText(session,'Gemini',event.outputTranscription.text,true);
    for(const p of event.modelTurn?.parts||[])if(!event.interrupted)playInterviewAudio(session,p.inlineData);
  }
  if(message.goAway)dropInterview(session,'Gemini is closing the voice session. You can continue in text or get feedback.');
}
async function startVoiceInterview(){
  const session=beginInterview();
  if(!session)return;
  const Audio=window.AudioContext||window.webkitAudioContext;
  session.phase='connecting';
  paintInterview(session,'Waiting for microphone permission…');
  if(!Audio||!navigator.mediaDevices?.getUserMedia||!window.isSecureContext){
    dropInterview(session,'Microphone access is unavailable here. Try the hosted app over HTTPS or practise in text.');
    return;
  }
  try{
    session.audio=new Audio();
    const audio=session.audio;
    // Resume synchronously from the button gesture, including on mobile Safari.
    const started=audio.resume();
    started.catch(()=>{});
    const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
    if(session!==activeInterview||session.phase!=='connecting'){stream.getTracks().forEach(track=>track.stop());return;}
    session.stream=stream;
    await started;
    if(!audio.audioWorklet)throw Error('This browser does not support live microphone processing.');
    await audio.audioWorklet.addModule(new URL('interview-mic.js',location.href));
    if(session!==activeInterview||session.phase!=='connecting')return;

    session.micNode=audio.createMediaStreamSource(stream);
    session.worklet=new AudioWorkletNode(audio,'interview-mic');
    session.silence=audio.createGain();
    session.silence.gain.value=0;
    session.micNode.connect(session.worklet).connect(session.silence).connect(audio.destination);
    session.worklet.port.onmessage=({data})=>{
      if(session!==activeInterview||session.phase!=='voice'||session.muted)return;
      const base64=btoa(String.fromCharCode(...new Uint8Array(data)));
      sendLive(session,{realtimeInput:{audio:{data:base64,mimeType:'audio/pcm;rate=16000'}}});
    };
    stream.getAudioTracks().forEach(track=>track.addEventListener('ended',()=>dropInterview(session,'Microphone access ended.')));
    paintInterview(session,'Connecting to Gemini Live…');
    session.tokenAbort=new AbortController();
    const response=await fetch('/api/interview-live',{
      method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+U.key},
      body:JSON.stringify({scope:session.scope}),signal:session.tokenAbort.signal
    });
    const data=await response.json().catch(()=>({}));
    if(!response.ok||!data.token||!data.model)throw Error(data.error||'Gemini Live could not start.');
    if(session!==activeInterview||session.phase!=='connecting')return;

    const socket=new WebSocket(liveEndpoint+'?access_token='+encodeURIComponent(data.token));
    session.socket=socket;
    socket.binaryType='arraybuffer';
    socket.onopen=()=>sendLive(session,{setup:{model:data.model}});
    socket.onmessage=({data:message})=>{
      try{handleLiveMessage(session,message,data.durationSeconds||360);}
      catch{dropInterview(session,'Gemini Live sent unreadable audio or session data.');}
    };
    socket.onclose=()=>dropInterview(session,'Gemini Live disconnected. You can continue in text or get feedback.');
    socket.onerror=()=>dropInterview(session,'Gemini Live could not connect. Try a typed mock or retry.');
    session.connectTimer=setTimeout(()=>dropInterview(session,'Gemini Live took too long to connect.'),15000);
  }catch(error){
    dropInterview(session,error.name==='NotAllowedError'?'Microphone permission was denied. You can practise in text.':
      error.name==='NotFoundError'?'No microphone was found. You can practise in text.':error.message);
  }
}
async function nextTypedQuestion(session){
  session.waiting=true;
  paintInterview(session,'Gemini is preparing the next question…');
  const transcript=transcriptExcerpt(session);
  try{
    const question=await interviewAiCall(session.scope,'interview-practice',transcript?
      'Continue this mock interview. Ask one question. Conversation:\n'+transcript:
      'Start this mock interview with the first question. Ask one question.');
    if(session!==activeInterview||session.phase!=='typed')return;
    addInterviewText(session,'Gemini',question);
    session.waiting=false;
    paintInterview(session,'Type your answer below.');
    $('#int-typed-answer')?.focus();
  }catch(e){
    if(session!==activeInterview||session.phase!=='typed')return;
    session.waiting=false;
    session.phase='dropped';
    paintInterview(session,e.message);
  }
}
function startTypedInterview(){
  const continuing=activeInterview?.phase==='dropped';
  const session=continuing?activeInterview:beginInterview();
  if(!session)return;
  session.phase='typed';
  if(continuing&&session.turns.at(-1)?.role==='Gemini'){
    paintInterview(session,'Continue by answering the last question, or end the interview.');
    $('#int-typed-answer')?.focus();
  }else nextTypedQuestion(session);
}
async function finishInterview(){
  const session=activeInterview;
  if(!session||!['voice','typed','dropped','finished'].includes(session.phase))return;
  stopVoice(session);
  session.phase='feedback';
  $('#int-typed-answer').value='';
  const transcript=transcriptExcerpt(session);
  if(!session.turns.some(turn=>turn.role==='You'&&turn.text.trim())){
    session.phase='finished';
    paintInterview(session,'Interview ended before an answer was captured.');
    return;
  }
  paintInterview(session,'Preparing feedback…');
  const feedback=$('#int-live-feedback');
  try{
    const text=await interviewAiCall(session.scope,'interview-feedback','Evaluate the answers in this interview:\n'+transcript);
    if(session!==activeInterview)return;
    interviewProgress.feedback.push({id:crypto.randomUUID(),scope:session.scope,date:Date.now(),text});
    const saved=saveInterview();
    session.canRetryFeedback=false;
    feedback.innerHTML=`<h2>Mock interview feedback</h2><div class="ai-txt">${md(text)}</div>
      <div class="row">${intRelated(session.scope,text)}</div>`;
    session.phase='finished';
    paintInterview(session,saved?'Feedback saved on this browser.':'Feedback is available for this visit. The browser could not save it.');
  }catch(e){
    if(session!==activeInterview)return;
    session.canRetryFeedback=true;
    session.phase='finished';
    paintInterview(session,e.message);
  }
}
Object.assign(act,{
  intVoice:startVoiceInterview,
  intText:startTypedInterview,
  intFinish:finishInterview,
  intCancel(){
    leaveInterview();
    $('#int-live-status').textContent='Microphone setup cancelled.';
    const controls=$('#int-live-controls');
    controls.dataset.buttons=controls.innerHTML=intInterviewButtons('ready');
  },
  intMute(){
    const session=activeInterview;
    if(session?.phase!=='voice')return;
    session.muted=!session.muted;
    session.stream.getAudioTracks().forEach(track=>track.enabled=!session.muted);
    session.worklet.port.postMessage(!session.muted);
    if(session.muted)sendLive(session,{realtimeInput:{audioStreamEnd:true}});
    if(session.phase!=='voice')return;
    paintInterview(session,session.muted?'Microphone muted.':'Microphone on.');
    $('[data-act="intMute"]')?.focus();
  }
});
document.addEventListener('submit',e=>{
  if(e.target.id!=='int-typed-form')return;
  e.preventDefault();
  const session=activeInterview;
  const field=$('#int-typed-answer');
  if(session?.phase!=='typed'||session.waiting||!field.value.trim())return;
  addInterviewText(session,'You',field.value.trim());
  field.value='';
  nextTypedQuestion(session);
});
