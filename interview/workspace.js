// Interview shares the shell, theme and app key. Study data has its own storage.
const interviewKey = 'interview-prep-v1';
const startupOptions = [['htet','HTET'],['interview','Interview'],['ask','Ask every time']];
const interviewTabs = [['learn','Learn','book'],['questions','Questions','mock'],['projects','Projects','grid'],['progress','Progress','prog']];
const interviewIndex = new Map();
for (const subject of INTERVIEW.subjects) {
  interviewIndex.set(subject.id, {node:subject, subject, topics:subject.sections.flatMap(section=>section.topics)});
  for (const section of subject.sections) {
    interviewIndex.set(section.id, {node:section, subject, section, topics:section.topics});
    for (const topic of section.topics) interviewIndex.set(topic.id, {node:topic, subject, section, topic, topics:[topic]});
  }
}
const interviewTopics = [...interviewIndex.values()].filter(scope=>scope.topic);
const interviewProjects = new Map(INTERVIEW.projects.map(project=>[project.id,project]));
const questionBank = interviewTopics.flatMap(({topic})=>topic.questions.map(question=>({question,topic})));
const interviewRefs = {
  python:[['Python documentation','https://docs.python.org/3/'],['FastAPI documentation','https://fastapi.tiangolo.com/']],
  javascript:[['MDN JavaScript guide','https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide'],['React documentation','https://react.dev/learn']],
  ml:[['scikit-learn user guide','https://scikit-learn.org/stable/user_guide.html'],['PyTorch tutorials','https://docs.pytorch.org/tutorials/'],['TensorFlow guides','https://www.tensorflow.org/guide']],
  genai:[['LangGraph documentation','https://docs.langchain.com/oss/python/langgraph/overview'],['MCP specification','https://modelcontextprotocol.io/specification/latest'],['Gemini Live documentation','https://ai.google.dev/gemini-api/docs/live']],
  data:[['PostgreSQL documentation','https://www.postgresql.org/docs/current/'],['MongoDB documentation','https://www.mongodb.com/docs/'],['Redis documentation','https://redis.io/docs/latest/']],
  distributed:[['Kafka documentation','https://kafka.apache.org/documentation/']],
  delivery:[['Docker documentation','https://docs.docker.com/'],['Kubernetes documentation','https://kubernetes.io/docs/']],
  aws:[['AWS Well-Architected Framework','https://docs.aws.amazon.com/wellarchitected/latest/framework/welcome.html']]
};
const readInterview = ()=>{
  try { return JSON.parse(localStorage.getItem(interviewKey) || '{}') || {}; }
  catch { return {}; }
};
const interviewSaved = readInterview();
const interviewProgress = {
  studied: new Set(Array.isArray(interviewSaved.studied) ? interviewSaved.studied.filter(id=>interviewIndex.get(id)?.topic) : []),
  feedback: Array.isArray(interviewSaved.feedback) ? interviewSaved.feedback.filter(entry=>
    entry && typeof entry.id==='string' && interviewIndex.has(entry.scope) &&
    Number.isFinite(entry.date) && typeof entry.text==='string') : []
};
function saveInterview(){
  try {
    localStorage.setItem(interviewKey,JSON.stringify({studied:[...interviewProgress.studied],feedback:interviewProgress.feedback}));
    return true;
  } catch { return false; }
}
let interviewStorageMessage = '';
const isInterviewView = ()=>view==='interview'||view==='chooser';
function startWorkspace(){
  if(!location.hash){
    view = U.workspace==='ask' ? 'chooser' : U.workspace==='interview' ? 'interview' : 'today';
    arg = null;
  }
  render();
  if(fromSyncSetup||!isInterviewView())sync();
}
addEventListener('hashchange',()=>{
  if(location.hash.startsWith('#setup=')){location.reload();return;}
  closeSide();
  leaveInterview();
  clearInterval(tick);
  tick=null;
  readAppRoute();
  startWorkspace();
  scrollTo(0,0);
});
function switchWorkspace(target, persist=false){
  if(persist){
    U.workspace=target;
    saveUI();
  }
  go(target==='ask'?'chooser':target==='interview'?'interview':'today');
  if(persist)history.replaceState(null,'',location.pathname+location.search);
  if(target==='htet')sync();
  $('#app h1')?.focus();
}
const intLink = (label,path,cls='')=>btn(label,'intgo',path,cls);
const intSettings = ()=>intLink(icon('set')+'Settings','settings','l');
function startupSettings(){
  const choice=startupOptions.some(([id])=>id===U.workspace)?U.workspace:'htet';
  return `<section class="card stack"><h2>Study workspace</h2>${select('workspace','Open on launch',startupOptions,choice)}
    <div class="row">${btn('Open HTET','intworkspace','htet','l')}${btn('Open Interview Prep','intworkspace','interview','l')}</div></section>`;
}
SEL.workspace = choice=>{
  if(startupOptions.some(([id])=>id===choice))switchWorkspace(choice,true);
};
const intHeading = (title,description='')=>`<header class="int-heading"><h1 tabindex="-1">${esc(title)}</h1>${description?`<p class="mut">${esc(description)}</p>`:''}</header>`;
const diagramSteps=steps=>`<ol>${steps.map(step=>`<li>${esc(step)}</li>`).join('')}</ol>`;
const intDiagram = ({title,steps,caption,branches})=>`<figure class="int-diagram"><h2>${esc(title)}</h2>
  ${steps.length?diagramSteps(steps):''}
  ${branches?`<div class="int-diagram-branches">${branches.map(branch=>`<div><h3>${esc(branch.label)}</h3>${diagramSteps(branch.steps)}</div>`).join('')}</div>`:''}
  <figcaption>${esc(caption)}</figcaption></figure>`;
const intActions = id=>`<div class="row int-actions">${btn(icon('spark')+'Explain with AI','intExplain',id,'l')}${intLink(icon('mock')+'Live AI Interview','live/'+id,'p')}</div>`;
function intCard(title,desc,path){
  return `<button type="button" class="card int-card" data-act="intgo" data-v="${esc(path)}"><span class="stack"><strong>${esc(title)}</strong>${desc?`<span class="mut">${esc(desc)}</span>`:''}</span>${icon('go')}</button>`;
}
function chooserPage(){
  return `<main class="int-chooser stack">${intHeading('Choose your workspace','Pick what you want to study for this visit.')}
  <div class="grid">${btn(icon('book')+'HTET','intworkspace','htet','l')}${btn(icon('mock')+'Interview Prep','intworkspace','interview','p')}</div><div>${intSettings()}</div></main>`;
}
const intQuestion = (question,topic)=>`<details class="card int-question"><summary>${esc(question.prompt)}</summary>
  <p>${esc(question.answer)}</p><div class="row">
  <span class="int-label">${question.source?'Candidate-reported':'Practice'}</span>
  ${question.source?`<a href="${esc(question.source.url)}" target="_blank" rel="noopener noreferrer">${esc(question.source.label)}</a>`:''}
  ${topic?intLink(esc(topic.title),'learn/'+topic.id,'l s'):''}</div></details>`;
function intSearch(label,id,placeholder){
  return `<label class="fld">${label}<input class="inp" id="${id}" type="search" autocomplete="off" placeholder="${placeholder}"></label>`;
}
function intLearn(id){
  const scope=interviewIndex.get(id);
  if(!scope)return `${intHeading('Interview Prep','Study Python full stack and AI/ML topics, then practise explaining them.')}
    ${intSearch('Search lessons','int-learn-search','For example, async, RAG, or query plans')}
    <div id="int-learn-results" aria-live="polite">${intSubjectCards()}</div>`;
  const {node,subject,section,topic}=scope;
  const crumbs=`<nav class="row int-crumbs" aria-label="Lesson path">${intLink('Learn','learn','l s')}
    ${node!==subject?intLink(esc(subject.title),'learn/'+subject.id,'l s'):''}
    ${topic?intLink(esc(section.title),'learn/'+section.id,'l s'):''}</nav>`;
  const refs=interviewRefs[subject.id];
  if(!topic){
    const nodes=(section?section.topics:subject.sections);
    return `${crumbs}${intHeading(node.title,node.intro)}${intActions(node.id)}
      <div class="grid">${nodes.map(child=>intCard(child.title, child.intro || child.topics.map(item=>item.title).join(' · '),'learn/'+child.id)).join('')}</div>
      ${intLink('Browse questions for '+esc(node.title),'questions/'+node.id,'l')}
      ${intReferences(refs)}`;
  }
  const done=interviewProgress.studied.has(topic.id);
  return `${crumbs}${intHeading(topic.title)}${intActions(topic.id)}
    <section class="card stack"><h2>In plain English</h2><p>${esc(topic.intro)}</p><h2>Worked example</h2><p>${esc(topic.example)}</p>
      ${topic.snippet?`<pre class="int-code" aria-label="${esc(topic.snippet.language)} example"><code>${esc(topic.snippet.code)}</code></pre>`:''}</section>
    ${intDiagram(topic.diagram)}
    <section class="card stack"><h2>Common mistake</h2><p>${esc(topic.mistake)}</p></section>
    <section class="stack"><h2>Interview questions</h2>${topic.questions.map(q=>intQuestion(q)).join('')}</section>
    <div class="row">${btn(done?'Mark as not studied':'Mark as studied','intStudied',topic.id,done?'l':'p')}
    ${intLink('More questions','questions/'+section.id,'l')}</div>${intReferences(refs)}`;
}
function intReferences(refs){
  return `<details class="card int-question"><summary>Official reading</summary><ul>${refs.map(([label,url])=>`<li><a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a></li>`).join('')}</ul></details>`;
}
const intSubjectCards=()=>`<div class="grid">${INTERVIEW.subjects.map(subject=>intCard(subject.title,subject.intro,'learn/'+subject.id)).join('')}</div>`;
const intMatches=(value,query)=>query.toLowerCase().trim().split(/\s+/).every(term=>value.toLowerCase().includes(term));
function intQuestionResults(scope,query='',kind='all'){
  const allowed=scope?new Set(scope.topics.map(topic=>topic.id)):null;
  const results=questionBank.filter(({topic,question})=>(!allowed||allowed.has(topic.id))&&
    (kind==='all'||(kind==='reported')===!!question.source)&&intMatches([topic.title,question.prompt,question.answer].join(' '),query));
  return `<p class="sm mut">${results.length} question${results.length===1?'':'s'}</p>${results.map(({question,topic})=>intQuestion(question,topic)).join('')||'<p>No matching questions.</p>'}`;
}
function intQuestions(id){
  const scope=interviewIndex.get(id);
  return `${intHeading('Interview questions',scope?.node.title||'Try answering aloud before revealing the answer outline.')}
    ${scope?intLink('Show all subjects','questions','l s'):''}
    <div class="g2">${intSearch('Search questions','int-question-search','For example, Kafka partitions')}
    ${select('int-question-kind','Question type',[['all','All questions'],['reported','Candidate-reported'],['practice','Practice']],'all')}</div>
    <div class="stack" id="int-question-results" aria-live="polite">${intQuestionResults(scope)}</div>`;
}
function intProjectsPage(id){
  const p=interviewProjects.get(id);
  if(!p)return `${intHeading('Project walkthroughs','Practise describing your role, a design decision, and how you measured the outcome.')}
    <div class="grid">${INTERVIEW.projects.map(project=>intCard(project.title,project.tradeoff,'projects/'+project.id)).join('')}</div>`;
  return `${intLink('All projects','projects','l s')}${intHeading(p.title,'Example walkthrough')}
    <section class="card stack"><h2>90-second answer outline</h2><p>${esc(p.story)}</p></section>
    ${intDiagram(p.diagram)}
    <section class="card stack"><h2>Tradeoffs and what to measure</h2><p>${esc(p.tradeoff)}</p></section>
    <section class="card stack"><h2>Likely follow-ups</h2><ul>${p.followups.map(q=>`<li>${esc(q)}</li>`).join('')}</ul></section>
    <div class="row">${p.related.map(id=>intLink(esc(interviewIndex.get(id).node.title),'learn/'+id,'l s')).join('')}</div>`;
}
function intProgressPage(){
  const feedback=[...interviewProgress.feedback].sort((a,b)=>b.date-a.date);
  return `${intHeading('Interview progress','Study progress and mock feedback are saved in this browser.')}
    <section class="card stack"><h2>Lessons studied</h2><p>${interviewProgress.studied.size} of ${interviewTopics.length}</p>
    ${INTERVIEW.subjects.map(subject=>{
      const topics=interviewIndex.get(subject.id).topics;
      const count=topics.filter(t=>interviewProgress.studied.has(t.id)).length;
      return `<div class="row bet">${intLink(esc(subject.title),'learn/'+subject.id,'l s')}<span>${count} / ${topics.length}</span></div>`;
    }).join('')}</section>
    <section class="stack"><h2>Mock interview feedback</h2>${feedback.length?feedback.map(entry=>`<details class="card int-question">
      <summary>${esc(interviewIndex.get(entry.scope).node.title)} · ${esc(new Date(entry.date).toLocaleDateString())}</summary>
      <div class="ai-txt">${md(entry.text)}</div><div class="row">${intRelated(entry.scope,entry.text)}
      ${btn('Delete feedback','intDelete',entry.id,'l s')}</div></details>`).join(''):'<p class="mut">Completed mock feedback will appear here.</p>'}</section>`;
}
function intRelated(id,feedback){
  const scope=interviewIndex.get(id);
  const cited=scope.topics.filter(t=>feedback.toLowerCase().includes(t.title.toLowerCase()));
  return (cited.length?cited.slice(0,3):[scope.node]).map(node=>intLink(esc(node.title),'learn/'+node.id,'l s')).join('');
}
function intSettingsPage(){
  return `${intHeading('Settings')}${startupSettings()}
    <section class="card stack"><h2>Appearance</h2>${select('theme','Theme',[['auto','Same as this device'],['light','Light'],['dark','Dark']],U.theme)}</section>
    <section class="card stack"><h2>Gemini access</h2><p class="mut">Enter the app key used by HTET to enable Gemini on the hosted app. Text prompts and live microphone audio go to Google.</p>
    <label class="fld">App key<input type="password" autocomplete="off" class="inp" id="int-key" value="${esc(U.key||'')}"></label>
    <div>${btn('Save app key','intKey','','p')}</div><p class="sm mut" id="int-key-status" role="status"></p></section>`;
}
function renderInterview(){
  const root=$('#app');
  document.title=view==='chooser'?'Preparation App':'Interview Prep';
  if(view==='chooser'){
    root.className='app focus';
    root.innerHTML=chooserPage();
    return;
  }
  const [path,id]=String(arg||'learn').split('/');
  const tab=path==='live'?'learn':path;
  const pages={learn:intLearn,questions:intQuestions,projects:intProjectsPage,progress:intProgressPage,settings:intSettingsPage,live:intLivePage};
  const page=Object.hasOwn(pages,path)?pages[path]:intLearn;
  root.className='app int-app';
  root.innerHTML=`<div class="side"><span class="logo brand" aria-hidden="true">I</span><nav class="nav" aria-label="Interview Prep">
    ${interviewTabs.map(([name,label,symbol])=>`<button type="button" data-act="intgo" data-v="${name}" ${tab===name?'aria-current="page"':''}>${icon(symbol)}${label}</button>`).join('')}
    <button type="button" class="you" data-act="intgo" data-v="settings" ${tab==='settings'?'aria-current="page"':''}>${icon('user')}You</button></nav></div>
    <div class="topbar"><b><span class="logo" aria-hidden="true">I</span>Interview Prep</b><button type="button" class="me" data-act="intgo" data-v="settings" aria-label="Settings">${icon('user')}</button></div>
    <main class="int-main stack">${interviewStorageMessage?`<p class="int-notice" role="status">${esc(interviewStorageMessage)}</p>`:''}${page(id)}</main>`;
  $('#int-learn-search')?.addEventListener('input',e=>{
    const query=e.target.value.trim();
    if(!query){$('#int-learn-results').innerHTML=intSubjectCards();return;}
    const matches=[...interviewIndex.values()].filter(({subject,node,section})=>
      intMatches([subject.title,section?.title,node.title,node.intro,node.example,node.mistake,...(node.questions||[]).map(q=>q.prompt)].join(' '),query));
    $('#int-learn-results').innerHTML=matches.length?`<div class="grid">${matches.map(({node,subject})=>intCard(node.title,node===subject?subject.intro:subject.title,'learn/'+node.id)).join('')}</div>`:'<p>No matching lessons.</p>';
  });
  const filter=()=>$('#int-question-results').innerHTML=intQuestionResults(interviewIndex.get(id),$('#int-question-search').value,$('#int-question-kind').value);
  $('#int-question-search')?.addEventListener('input',filter);
  $('#int-question-kind')?.addEventListener('change',filter);
}
const interviewAiMessage=()=>aiOn()?'':location.protocol.startsWith('http')?'Add your app key in Settings to use Gemini.':'Open the hosted app to use Gemini.';
async function interviewAiCall(scope,mode,q){
  const r=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+U.key},body:JSON.stringify({mode,scope,q})});
  const result=await r.json().catch(()=>({}));
  if(!r.ok||typeof result.text!=='string')throw Error(result.error||'Gemini could not answer. Try again.');
  return result.text;
}
let interviewExplain;
async function explainInterview(scope,q,label){
  const out=$('#aiout');
  const turn=document.createElement('div');
  turn.className='turn';
  if(label){const title=document.createElement('p');title.className='ai-q';title.textContent=label;turn.append(title);}
  const reply=document.createElement('div');
  reply.className='ai-txt';
  reply.textContent='Thinking…';
  turn.append(reply);
  out.append(turn);
  try{
    const text=await interviewAiCall(scope,'interview-explain',q);
    if(turn.isConnected){
      reply.innerHTML=md(text);
      if(interviewExplain?.out===out)interviewExplain.last=text;
    }
  }catch(e){if(turn.isConnected)reply.textContent=e.message;}
}
Object.assign(act,{
  intgo(path){go('interview',path);$('#app h1')?.focus({preventScroll:true});},
  intworkspace(choice){switchWorkspace(choice);},
  intKey(){
    U.key=$('#int-key').value.trim();
    saveUI();
    $('#int-key-status').textContent=U.key?'App key saved on this browser.':'App key cleared.';
  },
  intStudied(id){
    if(!interviewIndex.get(id)?.topic)return;
    const studying=!interviewProgress.studied.has(id);
    if(studying)interviewProgress.studied.add(id);
    else interviewProgress.studied.delete(id);
    interviewStorageMessage=saveInterview()?'':'This browser could not save your changes. They are available for this visit.';
    render();
    $('[data-act="intStudied"]')?.focus({preventScroll:true});
  },
  async intDelete(id){
    if(await ask('Delete this saved interview feedback?',[['Delete','p'],['Cancel']])!==0)return;
    interviewProgress.feedback=interviewProgress.feedback.filter(entry=>entry.id!==id);
    interviewStorageMessage=saveInterview()?'':'This browser could not save the deletion.';
    render();
  },
  intExplain(id){
    const scope=interviewIndex.get(id);
    if(!scope)return;
    const message=interviewAiMessage();
    panel(scope.node.title,message?`<p>${esc(message)}</p>${intSettings()}`:
      '<p class="sm mut">AI explanation using this part of the curriculum.</p>','Ask a follow-up about this scope');
    interviewExplain={id,out:$('#aiout'),last:''};
    if(!message)explainInterview(id,'Explain this scope in plain English with a worked example.','Explain with AI');
  }
});
function interviewAiFollowup(){
  const input=$('#aiq');
  if(!input||!interviewExplain||interviewExplain.out!==$('#aiout'))return;
  const text=input.value.trim();
  if(!text)return;
  input.value='';
  explainInterview(interviewExplain.id,interviewExplain.last?
    'Earlier explanation: '+interviewExplain.last.slice(0,4000)+'\nFollow-up: '+text:text,text);
}
