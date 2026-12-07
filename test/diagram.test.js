// Run: node --test test/diagram.test.js
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const ctx={console};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname,'../htet/src/diagram.js'),'utf8')+';this.DG=DG',ctx);
const{DG}=ctx,plain=x=>JSON.parse(JSON.stringify(x));
// the only classes a diagram may use: theme token classes from styles.css
const OK=new Set(['bx','ab','ln','al','a','m','on','sm','b','dsh','band','mem','mkh','dgv']);
const classes=svg=>[...svg.matchAll(/class="([^"]+)"/g)].flatMap(m=>m[1].split(' '));
const count=(svg,tag)=>(svg.match(new RegExp('<'+tag+'\\b','g'))||[]).length;
const box=svg=>svg.match(/viewBox="0 0 (\d+) (\d+)"/).slice(1).map(Number);
// every x/y coordinate and path point inside the drawing (allowing for the arch translate pad)
function inside(svg){const[W,H]=box(svg),t=svg.match(/translate\(([\d.]+),([\d.]+)\)/),[dx,dy]=t?[+t[1],+t[2]]:[0,0];
 for(const m of svg.matchAll(/<(rect|text|line|circle)\b([^>]*)>/g)){const a=Object.fromEntries([...m[2].matchAll(/(\w+)="(-?[\d.]+)"/g)].map(x=>[x[1],+x[2]]));
  for(const k of['x','x1','x2','cx'])if(k in a)assert.ok(a[k]+dx>=-1&&a[k]+dx+(a.width||0)<=W+1,`${m[1]} ${k}=${a[k]} outside width ${W}`);
  for(const k of['y','y1','y2','cy'])if(k in a)assert.ok(a[k]+dy>=-1&&a[k]+dy+(a.height||0)<=H+1,`${m[1]} ${k}=${a[k]} outside height ${H}`)}}

const S={
 flow:'@hi B\nA -> B -> C: done\nA --> C\nB = the middle',
 arch:'tier Clients: Web\ntier Services: API\ntier Data: DB, Cache\nWeb -> API\nAPI -> DB: SQL\nAPI -> Cache',
 seq:'@num\nparticipants: Client, API\nClient -> API: GET /x\nAPI --> Client: 200\nAPI -> API: retry\n== later ==\nnote Client, API: done',
 layers:'@arrows\nApp = your code\nRuntime = python\nOS',
 tree:'root\n  left\n    a\n  right',
 timeline:'2015: HTTP/2\n2022: HTTP/3',
 class:'interface Shape\n  + area(): float\nclass Circle\n  - r: float\n  + area(): float\nShape <|.. Circle\nCanvas o-- Shape : draws'};

test('graph parses chains, labels, dashes, both-way arrows and highlights',()=>{
 const{N,Ed}=DG.graph('@hi B\nA -> B -> C: done\nA --> C\nC <-> D\nB = sub text\nLonely','flow');
 assert.deepEqual(plain([...N.keys()]),['A','B','C','D','Lonely']);
 assert.equal(N.get('B').hi,true);assert.equal(N.get('B').sub,'sub text');
 assert.deepEqual(plain(Ed.map(e=>[e.a,e.b,e.dash,e.both,e.label])),[['A','B',false,false,''],['B','C',false,false,'done'],['A','C',true,false,''],['C','D',false,true,'']]);
});
test('a colon inside a node name before the arrow is not a label',()=>{
 const{Ed}=DG.graph('GET /:code -> Redirect: hit','flow');assert.equal(Ed[0].a,'GET /:code');assert.equal(Ed[0].label,'hit')});

for(const[type,src]of Object.entries(S))for(const narrow of[false,true])test(`${type} draws (${narrow?'phone':'desktop'})`,()=>{
 const s=DG.draw(type,src,narrow,narrow?340:900);
 assert.match(s,/^<svg class="dgv" viewBox="0 0 \d+ \d+"/);assert.match(s,/role="img" aria-label="[^"]+"/);
 for(const c of classes(s))assert.ok(OK.has(c),`class ${c} is not a theme token`);
 assert.doesNotMatch(s,/#[0-9a-f]{3,6}\b|rgb\(|fill="(?!none)/i,'no literal colours');
 assert.doesNotMatch(s,/NaN|undefined/);inside(s)});

test('node and edge counts',()=>{
 const f=DG.draw('flow',S.flow,false);assert.equal(count(f,'rect'),3+1,'3 boxes and 1 label background');assert.equal(count(f,'path')-5,3,'3 edges (5 marker paths)');
 const q=DG.draw('seq',S.seq,false);assert.equal(count(q,'rect'),2+1+1,'2 heads, a note, the divider label');assert.match(q,/1\. GET \/x/);assert.match(q,/3\. retry/);
 const c=DG.draw('class',S.class,false);assert.match(c,/«interface»/);assert.match(c,/marker-start="url\(#dg\d+t\)"/);assert.match(c,/marker-start="url\(#dg\d+o\)"/);
 const t=DG.draw('tree',S.tree,false);assert.equal(count(t,'rect'),4);assert.equal(count(t,'line'),3)});

test('flow goes across on desktop and down on a phone',()=>{
 const pos=(s,l)=>{const m=s.match(new RegExp(`<text x="([\\d.]+)" y="([\\d.]+)"[^>]*>${l}<`));return[+m[1],+m[2]]};
 const d=DG.draw('flow','A -> B',false,900),p=DG.draw('flow','A -> B',true,340);
 assert.ok(pos(d,'B')[0]>pos(d,'A')[0]&&pos(d,'B')[1]===pos(d,'A')[1]);
 assert.ok(pos(p,'B')[1]>pos(p,'A')[1]&&pos(p,'B')[0]===pos(p,'A')[0]);
 assert.ok(box(DG.draw('flow','@dir down\nA -> B',false,900))[1]>box(d)[1],'@dir down forces vertical')});

test('too wide for the screen: falls back to vertical, or scrolls with a min width',()=>{
 const chain=Array.from({length:12},(_,i)=>'Step number '+i).join(' -> ');
 assert.ok(box(DG.draw('flow',chain,false,700))[0]<=700);
 const s=DG.draw('seq','participants: A, B, C, D, E, F\nA -> F: a long message that needs room',true,340);assert.match(s,/style="min-width:\d+px"/)});

test('loop-back edges stay inside the canvas',()=>{
 for(const n of[false,true]){const s=DG.draw('flow','User -> Agent -> Tool\nTool -> Agent\nAgent -> User',n);inside(s);
  const[W,H]=box(s),pts=[...s.matchAll(/<path d="M([\d.]+),([\d.]+)C([^"]+)"/g)].flatMap(m=>[[+m[1],+m[2]],...m[3].split(' ').map(p=>p.split(',').map(Number))]);
  const t=s.match(/translate\(([\d.]+),([\d.]+)\)/);for(const[x,y]of pts){assert.ok(x+ +t[1]<=W+1,`x ${x} > ${W}`);assert.ok(y+ +t[2]<=H+1,`y ${y} > ${H}`)}}});

test('labels are escaped',()=>{
 const s=DG.draw('flow','<img src=x onerror=alert(1)> -> B: a & "b"',false);
 assert.doesNotMatch(s,/<img/);assert.match(s,/&lt;img/);assert.match(s,/a &amp; &quot;b&quot;/)});

test('each drawing has its own marker ids',()=>{
 const a=DG.draw('flow','A -> B'),b=DG.draw('flow','A -> B'),id=s=>s.match(/marker id="(dg\d+)a"/)[1];assert.notEqual(id(a),id(b));
 assert.match(a,new RegExp(`url\\(#${id(a)}a\\)`))});

test('comments and blank lines are ignored; unknown types draw as flow',()=>{
 assert.deepEqual(plain(DG.rows('# title\n\nA -> B\n// note\n')),['A -> B']);
 assert.match(DG.draw('nope','A -> B'),/aria-label="Diagram: A, B"/)});
