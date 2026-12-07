// Gemini Live token for one live interview connection. The setup (model, interviewer prompt, voice, tools, resumption) is locked into a one-use
// ephemeral token, so the browser can open the socket to Google but cannot change what the session is. Audio goes between the browser and Google.
// A reconnect sends the resumption handle the session gave out; the new token resumes that conversation.
const {appKeyMatches,getScope,interviewer,TOOLS,VOICES,ROUNDS,LEVEL,ROLE}=require('../interview/server');
const KEY=()=>process.env.GEMINI_API_KEY||process.env.GEMINI_KEY;
// one try: a token for this model, with or without tools
async function mint(key,model,setup,mins){const now=Date.now();
 const r=await fetch('https://generativelanguage.googleapis.com/v1beta/auth_tokens',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},signal:AbortSignal.timeout(12000),
  body:JSON.stringify({uses:1,newSessionExpireTime:new Date(now+60000).toISOString(),expireTime:new Date(now+Math.min(35,mins+5)*60000).toISOString(),bidiGenerateContentSetup:{...setup,model}})});
 const j=await r.json().catch(()=>({}));return{status:r.status,token:r.ok&&typeof j.name==='string'?j.name:null}}
module.exports=async(req,res)=>{res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST')return res.status(405).json({error:'POST only'});
 if(!appKeyMatches(req.headers.authorization,process.env.SYNC_KEY))return res.status(401).json({error:'Check your app key in Settings'});
 const b=req.body||{},sc=getScope(b.scope);
 if(!sc)return res.status(400).json({error:'Choose a valid interview topic'});
 const round=Object.hasOwn(ROUNDS,b.round)?b.round:'concept',level=Object.hasOwn(LEVEL,b.level)?b.level:'mid',role=Object.hasOwn(ROLE,b.role)?b.role:'',
  mins=[5,10,15,30].includes(b.mins)?b.mins:10,voice=VOICES.includes(b.voice)?b.voice:'Zephyr';
 if(b.handle!=null&&(typeof b.handle!=='string'||b.handle.length>2048||!/^[\x21-\x7e]+$/.test(b.handle)))return res.status(400).json({error:'Bad resumption handle'});
 const key=KEY();if(!key)return res.status(503).json({error:'Gemini Live is not configured'});
 const base={generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:voice}},languageCode:'en-IN'}},
  systemInstruction:{parts:[{text:interviewer(sc,{level,role,round,mins})}]},inputAudioTranscription:{},outputAudioTranscription:{},
  contextWindowCompression:{slidingWindow:{}},sessionResumption:b.handle?{handle:b.handle}:{}};
 const models=[process.env.GEMINI_LIVE_MODEL,'gemini-4-live','gemini-3.8-live'].filter((m,i,l)=>m&&l.indexOf(m)===i).map(m=>'models/'+m.replace(/^models\//,''));
 try{for(const model of models)for(const tools of[true,false]){
   const r=await mint(key,model,tools?{...base,tools:TOOLS}:base,mins);
   if(r.token)return res.status(200).json({token:r.token,model,tools,durationSeconds:mins*60});
   if(r.status===429)return res.status(429).json({error:'Gemini Live quota reached. Try a text interview or retry later'});
   console.error('Gemini Live token failed',model,tools?'with tools':'without tools',r.status);
   if(r.status!==400)break} // 400: this setup was refused (try without tools); anything else: try the next model
  return res.status(502).json({error:'Gemini Live could not start. Try a text interview or retry later'})}
 catch(e){console.error('Gemini Live token failed',e.name);return res.status(502).json({error:'Gemini Live is unavailable. Try a text interview or retry later'})}};
