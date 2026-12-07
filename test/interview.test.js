// Interview Prep server: scopes, prompts, the Live token setup (locked server-side) and the AI modes. Run: node --test test/interview.test.js
const test=require('node:test');
const assert=require('node:assert/strict');
const {scopeIndex,getScope,interviewer,ivPrompt,TOOLS}=require('../interview/server');
const live=require('../api/interview-live');
const ai=require('../api/ai');
const KEY='test-interview-key';
async function call(handler,body={},{authorization='Bearer '+KEY,method='POST'}={}){
 const res={headers:{},setHeader(k,v){this.headers[k]=v},status(c){this.code=c;return this},json(d){this.data=d;return this}};
 await handler({method,headers:{authorization},body},res);return res}
function env(t,o){const old={};for(const k in o){old[k]=process.env[k];o[k]==null?delete process.env[k]:process.env[k]=o[k]}
 t.after(()=>{for(const k in old)old[k]===undefined?delete process.env[k]:process.env[k]=old[k]})}

test('every scope kind resolves, and only known scopes do',()=>{
 const kinds=[['distributed','subject'],['distributed:msg','section'],['kafka','topic'],['proj:pgrs','project'],['role:ai','role']];
 for(const[id,k]of kinds){const sc=getScope(id);assert.ok(sc,id);assert.equal(sc.kind,k);assert.ok(sc.topics.length>=1,id)}
 assert.equal(getScope('kafka').topics.length,1);
 for(const bad of['','missing','distributed:nope','proj:nobody','role:ceo','__proto__','constructor',null,42])assert.equal(getScope(bad)??null,null,String(bad));
 const q=[...scopeIndex.values()].find(s=>s.kind==='topic'&&s.questions?.length)?.questions?.[0];
 if(q)assert.ok(getScope('q:'+q.id),'q: scope for a bank question');
});

test('prompts carry the scope, level, role and round',()=>{
 const sc=getScope('kafka'),p=interviewer(sc,{level:'senior',role:'be',round:'hld',mins:15});
 assert.match(p,/Kafka/);assert.match(p,/senior/i);assert.match(p,/backend/i);assert.match(p,/15/);
 assert.match(p,/show_question/);assert.match(p,/square brackets/);
 const proj=interviewer(getScope('proj:pgrs'),{round:'project'});assert.match(proj,/PGRS|grievance/i);
 assert.doesNotMatch(proj,/@|\+91|\b\d{10}\b/,'no contact details in project prompts');
 const typed=interviewer(sc,{typed:true});assert.doesNotMatch(typed,/show_question/);
 for(const m of['iv-explain','iv-deeper','iv-diagram','iv-answer','iv-quiz','iv-grade','iv-practice','iv-debrief','iv-plan']){
  const r=ivPrompt(m,'kafka',{level:'mid',role:'ai'});assert.ok(r&&r.sys.length>100&&r.max>0,m)}
 assert.equal(ivPrompt('iv-quiz','kafka').json,true);assert.equal(ivPrompt('iv-grade','kafka').json,true);assert.equal(ivPrompt('iv-debrief','role:mix').json,true);
 assert.equal(ivPrompt('iv-nope','kafka'),null);assert.equal(ivPrompt('iv-explain','nope'),null);
 assert.deepEqual(TOOLS[0].functionDeclarations.map(f=>f.name),['show_question','note_answer','end_interview']);
});

test('Live token: rejects bad requests before calling Google',async t=>{
 env(t,{SYNC_KEY:KEY,GEMINI_API_KEY:'server-only',GEMINI_LIVE_MODEL:null});
 const f=t.mock.method(global,'fetch',async()=>{throw Error('unexpected')});
 assert.equal((await call(live,{scope:'kafka'},{method:'GET'})).code,405);
 assert.equal((await call(live,{scope:'kafka'},{authorization:'Bearer wrong'})).code,401);
 assert.equal((await call(live,{scope:'missing'})).code,400);
 assert.equal((await call(live,{scope:'kafka',handle:'bad handle with spaces'})).code,400);
 assert.equal((await call(live,{scope:'kafka',handle:'x'.repeat(3000)})).code,400);
 assert.equal(f.mock.callCount(),0);
});

test('Live token: setup is locked server-side, resumes with a handle, falls back without tools',async t=>{
 env(t,{SYNC_KEY:KEY,GEMINI_API_KEY:'server-only',GEMINI_LIVE_MODEL:'test-live'});
 const seen=[];
 t.mock.method(global,'fetch',async(url,o)=>{assert.match(url,/\/v1beta\/auth_tokens$/);assert.equal(o.headers['x-goog-api-key'],'server-only');const b=JSON.parse(o.body);seen.push(b);
  if(b.bidiGenerateContentSetup.tools)return new Response('{}',{status:400});return new Response(JSON.stringify({name:'auth_tokens/abc'}))});
 const r=await call(live,{scope:'kafka',round:'scenario',level:'junior',mins:15,voice:'Puck',handle:'h-1'});
 assert.equal(r.code,200);assert.equal(r.headers['Cache-Control'],'no-store');
 assert.deepEqual(r.data,{token:'auth_tokens/abc',model:'models/test-live',tools:false,durationSeconds:900});
 assert.equal(seen.length,2,'retried without tools after a 400');
 const b=seen[0],s=b.bidiGenerateContentSetup,now=Date.now();
 assert.equal(b.uses,1);assert.ok(Date.parse(b.newSessionExpireTime)-now<=61000);
 const exp=Date.parse(b.expireTime)-now;assert.ok(exp>19*60000&&exp<=20*60000+1000,'length + 5 minutes');
 assert.equal(s.model,'models/test-live');assert.deepEqual(s.generationConfig.responseModalities,['AUDIO']);
 assert.equal(s.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Puck');
 assert.deepEqual(s.sessionResumption,{handle:'h-1'});assert.deepEqual(s.contextWindowCompression,{slidingWindow:{}});
 assert.deepEqual(s.inputAudioTranscription,{});assert.deepEqual(s.outputAudioTranscription,{});
 assert.match(s.systemInstruction.parts[0].text,/Kafka/);assert.match(s.systemInstruction.parts[0].text,/junior/i);
 assert.ok(s.tools[0].functionDeclarations.length===3);
 // unknown values fall back to safe defaults
 seen.length=0;await call(live,{scope:'kafka',mins:600,voice:'<script>',round:'x'});
 assert.ok(Date.parse(seen[0].expireTime)-Date.now()<=15*60000+1000,'unknown length -> 10 min');
 assert.equal(seen[0].bidiGenerateContentSetup.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName,'Zephyr');
});

test('Live token: quota and outages',async t=>{
 env(t,{SYNC_KEY:KEY,GEMINI_API_KEY:'server-only',GEMINI_LIVE_MODEL:null});
 t.mock.method(global,'fetch',async()=>new Response('{}',{status:429}));
 assert.equal((await call(live,{scope:'kafka'})).code,429);
 t.mock.method(global,'fetch',async()=>new Response('{}',{status:500}));t.mock.method(console,'error',()=>{});
 assert.equal((await call(live,{scope:'kafka'})).code,502);
 env(t,{GEMINI_API_KEY:null,GEMINI_KEY:null});
 assert.equal((await call(live,{scope:'kafka'})).code,503);
});

test('AI modes: scoped prompts, invalid scopes refused, JSON modes ask for JSON',async t=>{
 env(t,{SYNC_KEY:KEY,GEMINI_API_KEY:'server-only',GEMINI_KEY:null,GEMINI_MODEL:null});
 const f=t.mock.method(global,'fetch',async()=>{throw Error('unexpected')});
 assert.equal((await call(ai,{mode:'iv-explain',scope:'missing',q:'x'})).code,400);
 assert.equal((await call(ai,{mode:'iv-bogus',scope:'kafka',q:'x'})).code,400);
 assert.equal(f.mock.callCount(),0);
 let body;
 f.mock.mockImplementation(async(url,o)=>{assert.match(url,/:generateContent$/);body=JSON.parse(o.body);return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'{"score":4}'}]}}]}))});
 const r=await call(ai,{mode:'iv-grade',scope:'kafka',q:'Question: ... Answer: ...',level:'mid',role:'be'});
 assert.equal(r.code,200);assert.equal(r.data.text,'{"score":4}');
 assert.match(body.systemInstruction.parts[0].text,/Kafka/);assert.equal(body.generationConfig.responseMimeType,'application/json');
 await call(ai,{mode:'iv-explain',scope:'distributed:msg',q:'Explain it'});
 assert.match(body.systemInstruction.parts[0].text,/Messaging/);assert.notEqual(body.generationConfig.responseMimeType,'application/json');
});
