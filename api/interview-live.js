// Vercel mints a constrained ephemeral token. Audio travels between browser and Gemini.
const {appKeyMatches,scopeIndex,interviewer}=require('../interview/server');

module.exports=async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST')return res.status(405).json({error:'POST only'});
  if(!appKeyMatches(req.headers.authorization,process.env.SYNC_KEY))
    return res.status(401).json({error:'Check your app key in Settings'});
  const scope=scopeIndex.get(req.body?.scope);
  if(!scope)return res.status(400).json({error:'Choose a valid interview subject, section, or topic'});
  const key=process.env.GEMINI_API_KEY||process.env.GEMINI_KEY;
  if(!key)return res.status(503).json({error:'Gemini Live is not configured'});
  const model='models/'+(process.env.GEMINI_LIVE_MODEL||'gemini-4-live').replace(/^models\//,'');
  const setup={
    model,
    generationConfig:{responseModalities:['AUDIO']},
    systemInstruction:{parts:[{text:interviewer(scope)}]},
    inputAudioTranscription:{},
    outputAudioTranscription:{}
  };
  const now=Date.now();
  try{
    const r=await fetch('https://generativelanguage.googleapis.com/v1beta/auth_tokens',{
      method:'POST',
      headers:{'Content-Type':'application/json','x-goog-api-key':key},
      signal:AbortSignal.timeout(12000),
      body:JSON.stringify({
        uses:1, newSessionExpireTime:new Date(now+60000).toISOString(),
        expireTime:new Date(now+7*60000).toISOString(),
        bidiGenerateContentSetup:setup
      })
    });
    if(r.status===429)return res.status(429).json({error:'Gemini Live quota reached. Try a typed mock or retry later'});
    const token=await r.json().catch(()=>({}));
    if(!r.ok||typeof token.name!=='string'){
      console.error('Gemini Live token request failed',r.status);
      return res.status(502).json({error:'Gemini Live could not start. Try a typed mock or retry later'});
    }
    return res.status(200).json({token:token.name,model,durationSeconds:360});
  }catch(e){
    console.error('Gemini Live token request failed',e.name);
    return res.status(502).json({error:'Gemini Live is unavailable. Try a typed mock or retry later'});
  }
};
