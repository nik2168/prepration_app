// Exam guide for Haryana Police Male Constable (GD). Facts about the 2026 test come from prep sites (HSSC's notice could not be opened), so they are marked as such.
const gt=(h,rows)=>`<div class="gt"><table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
// average questions per subject in one paper of each sitting, counted from the papers in the app
const SIT=[['Aug 2021',y=>y.startsWith('gd-2021-08')],['Oct-Nov 2021',y=>/^gd-2021-1/.test(y)],['Aug 2024',y=>y.startsWith('gd-2024')]];
const gmix=()=>{const S=SIT.map(([n,f])=>[n,D.papers.map(p=>p[0]).filter(f)]).filter(x=>x[1].length),av=(s,Y)=>pool(q=>Y.includes(q.y)&&sub(q)===s).length/Y.length;
 return gt(['Subject',...S.map(([n,Y])=>`${n}<br><span class="sm">${Y.length} paper${Y.length>1?'s':''}</span>`)],Object.keys(D.subj).map(s=>[s,...S.map(x=>av(s,x[1]))]).sort((x,y)=>y.at(-1)-x.at(-1)).map(([s,...n])=>[esc(sn(s)),...n.map(x=>Number.isInteger(x)?x:x.toFixed(1))]))};
V.guide=()=>`<div class="stack guide"><div><h1>Exam guide</h1><p class="mut">Haryana Police Male Constable (GD), HSSC Advertisement 01/2026. Checked 28 Dec 2026.</p></div>
<section class="card stack tint"><h2>Read this first</h2><p>HSSC's own advertisement could not be opened from here, so the 2026 facts below come from exam-prep sites. Where they disagree, that is said. Confirm them in the advertisement on hssc.gov.in.</p></section>
<section class="card stack"><h2>The 2026 knowledge test</h2><ul>
<li><b>Paper:</b> 100 objective questions, 97 marks (0.97 each). One site says 0.945 each.</li>
<li><b>Time:</b> 90 minutes on most sites; some say 1 hour 45 minutes.</li>
<li><b>Computer:</b> at least 10% of the questions.</li>
<li><b>Haryana:</b> at least 20% of the questions.</li>
<li><b>The rest:</b> general studies, general science, current affairs, reasoning, mental aptitude, numerical ability, agriculture and animal husbandry. Some sites add English.</li>
<li><b>Qualifying marks:</b> 50% for General (48.5 of 97), 40% for reserved categories (38.8 of 97).</li></ul></section>
<section class="card stack"><h2>Wrong answers and blanks</h2><p>Most sites say nothing is cut for a wrong answer. The August 2024 booklet printed a <b>fifth option, (E) Not attempted</b>, under every question. Several sites say 0.97 marks are cut if you leave all five circles empty.</p><p>If your paper has that rule, never leave a row empty: answer every question, or fill E. Read the instructions on the cover before you start.</p></section>
<section class="card stack"><h2>Stages</h2><ul>
<li><b>Physical measurement (PMT):</b> height and chest.</li><li><b>Physical screening (PST):</b> the timed run.</li><li><b>Knowledge test:</b> this app prepares you for it.</li><li><b>Document check and medical.</b></li></ul><p class="sm mut">The run is a qualifying stage, so keep training for it alongside the written part.</p></section>
<section class="card stack"><h2>What the papers asked</h2><p>Questions per subject, counted from the papers in this app. Sittings with several papers show the average.</p>${gmix()}
<h3>What changed between 2021 and 2024</h3><ul>
<li><b>Haryana GK</b> went from about 1 question a paper in October and November 2021 to 19 in 2024. The 2026 rule of at least 20% fits the 2024 paper, so do all the Haryana pages.</li>
<li><b>Current affairs</b> went from about 4 to 11.</li>
<li><b>English and Hindi</b> had 5 questions each in October and November 2021 and none in 2024. Give them your last hours, not your first.</li>
<li><b>Law, sociology and history</b> were common in 2021 and almost absent in 2024.</li>
<li><b>Mirror images, dice and hidden figures</b> came about 3 times a paper in 2021, and not at all in 2024.</li>
<li><b>Science, computer, maths and reasoning</b> stayed: together about half of every paper.</li></ul>
<p class="sm mut">This is one 2024 paper against many from 2021, so treat it as a strong hint, not a promise.</p><div>${btn('See what repeats','rep_','','l s')}</div></section>
<section class="card stack"><h2>Laws have changed since these papers</h2><p>The 2021 papers ask about the IPC, CrPC and Evidence Act. Since 1 July 2024 these are replaced by the <b>BNS</b>, <b>BNSS</b> and <b>BSA</b>. Learn both numbers for the common sections: the Learn page on criminal law has them side by side.</p></section>
<section class="card stack"><h2>How to use the papers</h2><ul>
<li>Take the 25 August 2024 paper as your first timed mock. It is the latest, and the nearest to the 2026 rules.</li>
<li>Read the Learn pages for those subjects, answering the past questions at the end of each.</li>
<li>Do the Daily 20 every day. Wrong answers come back after 1, 3 and 7 days.</li>
<li>Then take one October or November 2021 paper a week, and compare in Progress. For Haryana questions, add the two August 2021 papers.</li></ul></section></div>`;
act.rep_=()=>go('rep');
