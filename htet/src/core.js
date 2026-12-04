// pure scoring functions (also run by test.js)
const C={
 ok:(q,a)=>q.a==='*'?true:!!a&&q.a.includes(a),          // '*' = mark to all, as in the official key
 score(qs,ans,neg=0){let r={n:qs.length,c:0,w:0,s:0};for(const q of qs){const a=ans[q.i];if(C.ok(q,a))r.c++;else if(a)r.w++;else r.s++}r.pct=r.n?100*r.c/r.n:0;r.m=r.c-r.w*neg;return r},
 avg(l){return l.length?l.reduce((a,b)=>a+b,0)/l.length:null},
 latest(attempts){const m={};for(const t of [...attempts].sort((a,b)=>a.date-b.date))for(const i in t.ans)m[i]=t.ans[i];return m},
 // accuracy on each question's latest answer; unanswered questions are not counted
 acc(qs,latest,key){const m={};for(const q of qs){const a=latest[q.i];if(!a||q.a==='*')continue;const k=key(q);(m[k]=m[k]||{n:0,c:0}).n++;if(C.ok(q,a))m[k].c++}for(const k in m)m[k].pct=100*m[k].c/m[k].n;return m},
 // spaced review: each question's answers in time order; wrong -> box 1, due a day later; right while in review -> next box (due in 3, then 7 days), right in box 3 -> leaves
 srs(attempts,ok){const I=[0,1,3,7],m={};for(const t of [...attempts].sort((a,b)=>a.date-b.date))for(const i in t.ans){const a=t.ans[i];if(!a)continue;const r=m[i];if(!ok(i,a))m[i]={b:1,due:t.date+864e5};else if(r){if(r.b<3)m[i]={b:r.b+1,due:t.date+I[r.b+1]*864e5};else delete m[i]}}return m},
 // run of days with any activity, ending today (or yesterday, so the streak is not lost before today's study)
 streak(days,today){let n=0,d=new Date(today);if(!days.has(d.toDateString()))d.setDate(d.getDate()-1);while(days.has(d.toDateString())){n++;d.setDate(d.getDate()-1)}return n},
 weak:(acc,min=5,cut=60)=>Object.entries(acc).filter(([k,v])=>v.n>=min&&v.pct<cut).sort((a,b)=>a[1].pct-b[1].pct).map(x=>x[0]),
 focus:(perPaper,acc)=>perPaper*(1-(acc&&acc.n>=3?acc.pct/100:.5)),
 // maths text -> HTML: sqrt(x) / √(x) / √3 get a bar over exactly what is under the root, ^(x) / ^2 become superscripts.
 // Only text between tags is changed; <svg> is left alone. A root whose bracket closes inside another tag stays as typed.
 mth(html){return html.split(/(<svg[\s\S]*?<\/svg>|<[^>]*>)/).map((t,i)=>i%2?t:C.mtx(t)).join('')},
 mtx(s){let o='',i=0;const close=j=>{let d=0;for(let k=j;k<s.length;k++){if(s[k]==='(')d++;else if(s[k]===')'&&!--d)return k}return -1};
  while(i<s.length){let m=s.slice(i).match(/^(?:sqrt ?|√ ?)/);
   if(m&&(i===0||!/[a-z]/i.test(s[i-1])||m[0][0]==='√')){const j=i+m[0].length;let x,e;
    if(s[j]==='('&&(e=close(j))>0){x=s.slice(j+1,e);e++}else{const t=s.slice(j).match(/^(\d+(?:\.\d+)?|[a-zA-Z](?![a-zA-Z]))/);if(t){x=t[0];e=j+x.length}}
    if(x!=null){o+=`<span class="rt">√<span>${C.mtx(x)}</span></span>`;i=e;continue}}
   if(s[i]==='^'){let e,x;if(s[i+1]==='('&&(e=close(i+1))>0){x=s.slice(i+2,e);e++}else{const t=s.slice(i+1).match(/^[-−]?(\d+|[½¼¾⅓]|[a-z](?![a-z]))/);if(t){x=t[0];e=i+1+x.length}}
    if(x!=null){o+=`<sup>${C.mtx(x)}</sup>`;i=e;continue}}
   o+=s[i++]}
  return o}
};
