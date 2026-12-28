// AI help on a question or topic. Same sync key as /api/sync; the Gemini key stays on the server (GEMINI_API_KEY).
const {appKeyMatches,ivPrompt}=require('../interview/server');
const SYS='You are a tutor for the HTET PGT Computer Science exam (Haryana, India). Answer fast and short. '+
 'For an MCQ: start with the correct option letter and text, then explain in 3-5 short lines, and say why the other options are wrong only if it helps. '+
 'If an official answer is given, explain that answer; if you think it is wrong, say so in one line at the end. Plain text, **bold** allowed, no tables.'+' Maths: write formulas in LaTeX inside $...$ (for example $\\frac{a}{b}$, $\\sqrt{x}$, $x^2$); code in ``` blocks. '+
 'Answer in English unless the question is in Hindi.';
// "Explain in detail" on one question: a full lesson in fixed sections
const EXP='You are an expert tutor for the HTET PGT Computer Science exam (Haryana, India). Explain one past MCQ so the student understands it and can solve similar ones fast in the exam. '+
 'Work the problem out silently first; then write only the final, checked solution. Never show second thoughts, rechecks or contradictions. '+
 'Write exactly these six headings, each on its own line, word for word: "## Answer", "## Concept", "## Step-by-step solution", "## Fast exam method", "## Why the others are wrong", "## Trap to avoid". '+
 'Answer: letter and option text. Concept: the topic and the rule, formula or fact behind it. Step-by-step: every step, with the numbers for maths and reasoning. '+
 'Fast exam method: the quickest way under time pressure (ratio units, option elimination, plugging in options, approximation, unit digits; for theory a memory hook). Why the others are wrong: one line each. Trap: one line. '+
 'If a checked explanation is given, agree with it unless it is clearly wrong. If you are sure the official answer is wrong, write a line under Answer that starts exactly "Doubtful key:" and gives the right letter and why in one sentence. '+
 'At most 350 words. Plain text, **bold** and "- " bullets allowed, no tables.'+' Maths: write formulas in LaTeX inside $...$ (for example $\\frac{a}{b}$, $\\sqrt{x}$, $x^2$); code in ``` blocks. Write in Hindi if the question is in Hindi.';
// Learn: "Explain simply" on a topic or section, with the page's notes
const SIMPLE='You are a friendly teacher for the HTET PGT exam (Haryana, India). Explain the given topic or section to a student in the simplest way possible: short sentences, everyday Indian examples (a shop, cricket, school, a phone), and one small worked example if the topic has maths or code. '+
 'Use exactly these headings: "## In one line", "## Explained simply", "## Example", "## Remember" (3 short bullets for the exam). Stay within the notes; do not add facts you are unsure of. At most 350 words. **bold** and "- " bullets allowed, no tables.'+' Maths: write formulas in LaTeX inside $...$ (for example $\\frac{a}{b}$, $\\sqrt{x}$, $x^2$); code in ``` blocks. Write in Hindi if the notes are in Hindi.';
// After a mock: what cost the marks
const REV='You are an HTET PGT Computer Science exam coach (Haryana, India). You get one finished mock: score, pass mark, marks lost by topic and the wrong answers. '+
 'Write: "## What cost you marks" (2-4 lines naming the pattern: which topics, careless vs concept gaps, skipped questions), then "## Fix these first" with exactly 5 numbered fixes, '+
 'each naming the topic in **bold**, the concept or rule to relearn, and a one-line exam trick. End with "## Next step" (one line). At most 300 words. Plain text, **bold** and "- " bullets, no tables. No LaTeX or $ signs: write maths as plain text (sec θ, 1/x, r²).';
// Revise topic: fresh practice questions as JSON
const QUIZ='Write 5 new multiple-choice questions in the style of the HTET PGT (Haryana) exam for the given syllabus topic. Each tests a different, standard, exam-relevant fact or skill; '+
 'exactly 4 options and one correct answer; difficulty like the sample past questions; no time-sensitive facts; facts must be certain. Write in the language given (English unless it says Hindi). '+
 'Return only JSON: an array of 5 objects {"q": question, "o": [4 option strings], "a": correct option number 1-4, "why": one or two lines explaining the answer}.';
// Home: what to study today
const PLAN='You are a study coach for the HTET PGT Computer Science exam (Haryana, India; 150 MCQs, no negative marking). From the student data, plan today only. '+
 'Write "## Today" with 3-5 time blocks (about 3 hours total), each: time, subject and topic in **bold**, and the task (read the notes page, practise past questions, a timed section mock). '+
 'Favour weak topics that carry many marks and topics not yet revised; keep one block for a weak non-CS subject if the student is below the pass mark. '+
 'Then "## Why" (2 lines) and "## Tomorrow" (one line). At most 220 words. Plain text, **bold** and "- " bullets. No LaTeX or $ signs: write maths as plain text (sec θ, 1/x, r²).';
// The prompts above are written for HTET; Haryana Police (exam 'hp') swaps the exam's name and facts
const HP=s=>s.replace(/HTET PGT Computer Science exam \(Haryana, India; 150 MCQs, no negative marking\)/,'Haryana Police Male Constable (GD) knowledge test (HSSC, India)').replace(/an HTET PGT Computer Science exam coach/,'a Haryana Police Constable exam coach')
 .replace(/HTET PGT(?: Computer Science)?(?: \(Haryana\))? exam(?: \(Haryana, India\))?/g,'Haryana Police Male Constable (GD) knowledge test (HSSC, India)').replace('a weak non-CS subject','Haryana GK');
const MODES={simple:[()=>SIMPLE,2048],explain:[()=>EXP,4096],review:[()=>REV,2048],quiz:[()=>QUIZ,4096,true],plan:[()=>PLAN,2048]};
const geminiKey=()=>process.env.GEMINI_API_KEY||process.env.GEMINI_KEY; // Google's standard name, or the older one
module.exports=async(req,res)=>{
 if(req.method!=='POST')return res.status(405).json({error:'POST only'});
 const key=process.env.SYNC_KEY;
 if(!key||!geminiKey())return res.status(500).json({error:'AI is not set up on the server'});
 if(!appKeyMatches(req.headers.authorization,key))return res.status(401).json({error:'Wrong sync key'});
 // interview modes (iv-*): the prompt is built from a scope the server checks (interview/server.js)
 const mode=req.body?.mode,isIv=typeof mode==='string'&&mode.startsWith('iv-'),iv=isIv?ivPrompt(mode,req.body?.scope,{level:req.body?.level,role:req.body?.role}):null;
 if(isIv&&!iv)return res.status(400).json({error:'Choose a valid interview topic'});
 const q=req.body?.q,M=iv?[()=>iv.sys,iv.max,iv.json]:Object.hasOwn(MODES,mode)?MODES[mode]:null,ex=!!M;
 if(typeof q!=='string'||!q.trim()||q.length>8000)return res.status(400).json({error:'Bad request'});
 const sys=!iv&&req.body?.exam==='hp'?HP(M?M[0]():SYS):M?M[0]():SYS;
 // try each model in turn: Google often answers 503 (busy) or 404 (model retired) for one model while another works
 const models=[...(ex?['gemini-3.8-flash']:[]),process.env.GEMINI_MODEL,'gemini-3.5-flash-lite','gemini-3.1-flash-lite','gemini-3.8-flash'].filter((m,i,l)=>m&&l.indexOf(m)===i);
 for(const m of models){try{const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`,{method:'POST',
   headers:{'Content-Type':'application/json','x-goog-api-key':geminiKey()},signal:AbortSignal.timeout(ex?25000:15000),
   body:JSON.stringify({systemInstruction:{parts:[{text:sys}]},contents:[{role:'user',parts:[{text:q}]}],generationConfig:{maxOutputTokens:M?M[1]:1024,...(M?.[2]?{responseMimeType:'application/json'}:{})}})}),o=await r.json().catch(()=>({}));
  const text=o.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('').trim();
  if(r.ok&&text)return res.status(200).json({text});
  console.error(m,r.status,iv?'Interview AI request failed':JSON.stringify(o).slice(0,300))}
 catch(e){console.error(m,e.name)}}
 res.status(502).json({error:'AI is busy, try again in a minute'})};

