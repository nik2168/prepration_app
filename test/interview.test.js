const test=require('node:test');
const assert=require('node:assert/strict');
const {scopeIndex,interviewer}=require('../interview/server');
const live=require('../api/interview-live');
const ai=require('../api/ai');

async function call(handler,{scope='rag',authorization='Bearer test-interview-key',method='POST',mode,q}={}){
  const res={
    headers:{},
    setHeader(key,value){this.headers[key]=value;},
    status(code){this.code=code;return this;},
    json(data){this.data=data;return this;}
  };
  await handler({method,headers:{authorization},body:{scope,mode,q}},res);
  return res;
}
test('scope labels and prompts distinguish subject, section and topic',()=>{
  for(const [id,level] of [['genai','subject'],['llm-systems','section'],['rag','topic']]){
    const scope=scopeIndex.get(id);
    assert.equal(scope.kind,level);
    assert.match(interviewer(scope),new RegExp('Selected '+level));
    if(level==='topic')assert.equal(scope.topics.length,1);
    else assert.ok(scope.topics.length>1);
  }
});
test('authenticated requests use bounded Live tokens and scoped Interview text prompts',async t=>{
  const original={SYNC_KEY:process.env.SYNC_KEY,GEMINI_API_KEY:process.env.GEMINI_API_KEY,GEMINI_LIVE_MODEL:process.env.GEMINI_LIVE_MODEL};
  t.after(()=>{
    for(const [key,value] of Object.entries(original)){
      if(value===undefined)delete process.env[key];
      else process.env[key]=value;
    }
  });
  process.env.SYNC_KEY='test-interview-key';
  process.env.GEMINI_API_KEY='server-only';
  process.env.GEMINI_LIVE_MODEL='models/test-live-model';
  const fetch=t.mock.method(global,'fetch',async()=>{throw Error('Unexpected provider request');});
  assert.equal((await call(live,{method:'GET'})).code,405);
  assert.equal((await call(live,{authorization:'Bearer wrong'})).code,401);
  assert.equal((await call(live,{scope:'missing'})).code,400);
  assert.equal((await call(ai,{scope:'missing',mode:'interview-explain',q:'Explain it'})).code,400);
  assert.equal(fetch.mock.callCount(),0);

  fetch.mock.mockImplementation(async(url,options)=>{
    assert.match(url,/\/auth_tokens$/);
    const body=JSON.parse(options.body);
    assert.equal(body.uses,1);
    assert.ok(Date.parse(body.newSessionExpireTime)-Date.now()<=60000);
    assert.ok(Date.parse(body.expireTime)-Date.now()<=420000);
    assert.equal(body.bidiGenerateContentSetup.model,'models/test-live-model');
    assert.deepEqual(body.bidiGenerateContentSetup.generationConfig.responseModalities,['AUDIO']);
    assert.match(body.bidiGenerateContentSetup.systemInstruction.parts[0].text,/Selected topic.*RAG/);
    assert.deepEqual(body.bidiGenerateContentSetup.inputAudioTranscription,{});
    return new Response(JSON.stringify({name:'auth_tokens/short-lived'}));
  });
  const response=await call(live);
  assert.equal(response.code,200);
  assert.equal(response.headers['Cache-Control'],'no-store');
  assert.deepEqual(response.data,{token:'auth_tokens/short-lived',model:'models/test-live-model',durationSeconds:360});
  fetch.mock.mockImplementation(async()=>new Response('{}',{status:429}));
  assert.equal((await call(live)).code,429);

  fetch.mock.mockImplementation(async(url,options)=>{
    assert.match(url,/:generateContent$/);
    const body=JSON.parse(options.body);
    assert.match(body.systemInstruction.parts[0].text,/Selected section/);
    assert.match(body.contents[0].parts[0].text,/Explain retrieval/);
    return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'Look up evidence first.'}]}}]}));
  });
  assert.equal((await call(ai,{scope:'llm-systems',mode:'interview-explain',q:'Explain retrieval'})).data.text,'Look up evidence first.');
});
