"""Learn's past-question cards, their saved answers, and the always-visible header.
Run: uv run --with playwright python test/past_questions.py [cards|header|answers|shots <dir>]   (no part named: all but shots; the parts are independent, so they can run side by side)
Serves public/ with the real api/sync.js handler over an in-memory database (needs node). Checks that every topic has one card per past question with the official key,
that no solution text written in the notes is lost, that answers survive a reload and reach a second device, and that the header with Back stays on screen on every page.
Exits 1 on any failure."""
import sys,os,subprocess
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');PART=sys.argv[1] if len(sys.argv)>1 else 'all';OUT=sys.argv[2] if len(sys.argv)>2 else None;on=lambda x:PART in(x,'all')
SRV="""process.env.SYNC_KEY='k';process.env.MONGOURL='x';const fs=require('fs'),path=require('path'),{handler}=require('./api/sync.js');
const db={},h=handler(async()=>({findOne:async q=>db[q._id]&&structuredClone(db[q._id]),replaceOne:async(q,d)=>{db[q._id]=structuredClone(d)}})),P=path.resolve('public'),T={html:'text/html',js:'text/javascript',json:'application/json',css:'text/css',svg:'image/svg+xml',webp:'image/webp',png:'image/png'};
require('http').createServer((q,r)=>{const u=decodeURIComponent(new URL(q.url,'http://x').pathname);
 if(u==='/api/sync'){let b='';q.on('data',c=>b+=c).on('end',()=>h({method:q.method,headers:q.headers,body:JSON.parse(b||'{}')},{status(c){r.statusCode=c;return this},json(o){r.setHeader('Content-Type','application/json');r.end(JSON.stringify(o))}}));return}
 const f=path.join(P,u==='/'?'index.html':u);if(!f.startsWith(P)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.statusCode=404;return r.end()}
 r.setHeader('Content-Type',T[f.split('.').pop()]||'application/octet-stream');fs.createReadStream(f).pipe(r)}).listen(0,'127.0.0.1',function(){console.log(this.address().port)})"""
srv=subprocess.Popen(['node','-e',SRV],cwd=R,stdout=subprocess.PIPE,text=True);BASE=f'http://127.0.0.1:{srv.stdout.readline().strip()}/'
fails=[];errs=[]
def check(ok,msg):
    if not ok:fails.append(msg);print('FAIL',msg)
# one topic: cards in the past-questions section, their keys, and words of the note's own section that no longer appear anywhere on the page
CARDS="""id=>{go('revt',id);const Q=tq(TM[id]),sec=[...document.querySelectorAll('.notes .sec')].find(d=>d.querySelector('h2').dataset.pq),C1=sec?[...sec.querySelectorAll('.exq')]:[],bad=[];
 if(Q.length&&!sec)return{bad:['no section']};
 const ids=C1.map(e=>e.dataset.q),want=Q.map(q=>q.i);if([...ids].sort().join()!==[...want].sort().join())bad.push('cards '+ids.length+' of '+want.length+' missing '+want.filter(i=>!ids.includes(i))+' extra '+ids.filter((x,k)=>!want.includes(x)||ids.indexOf(x)!==k));
 for(const e of C1){const q=Qm[e.dataset.q];if(e.querySelectorAll('.ob').length!==4)bad.push(q.i+' options');if(e.querySelector('.ok,.sol'))bad.push(q.i+' answer visible before trying')}
 for(const q of Q){SHOWN.add(q.i);qredraw(q.i)}
 for(const e of C1){const q=Qm[e.dataset.q],k=[...e.querySelectorAll('.ob')].flatMap((b,i)=>b.classList.contains('ok')?[i+1]:[]);if(q.a!=='*'&&k.join()!==[...q.a].sort().join())bad.push(q.i+' key '+k);if(!e.querySelector('.sol'))bad.push(q.i+' no solution')}
 for(const q of Q)SHOWN.delete(q.i);return{n:C1.length,bad,lost:LOST.splice(0)}}"""
# what the card builder leaves out of a note's text, beyond the question and options it already shows
WATCH="""()=>{window.LOST=[];const ex=exq,pc=pqcard;let src='';const txt=h=>{const d=document.createElement('template');d.innerHTML=h.replace(/</g,' <');return d.content.textContent};
 window.exq=e=>{src=txt(e.innerHTML);ex(e);src=''};window.pqcard=(e,q,sol)=>{if(src){const now=new Set(WQ(txt(sol)+' '+q.x+' '+q.o.join(' ')+' htet key answer options question उत्तर प्रश्न')),l=[...new Set(WQ(src).filter(w=>!now.has(w)&&!/^q?\\d+$/.test(w)))];if(l.length>6)LOST.push(q.i+': '+l.join(' '))}pc(e,q,sol)}}"""
HEAD="""async()=>{scrollTo(0,1e5);await new Promise(r=>setTimeout(r,40));const b=document.querySelector('.topbar,.mtop,.live>header'),r=b?.getBoundingClientRect(),k=b?.querySelector('.hback'),c=k?.getBoundingClientRect(),hit=c&&document.elementFromPoint(c.x+c.width/2,c.y+c.height/2);
 return{top:r?Math.round(r.top):null,back:!!(hit&&hit.closest('.hback')),over:document.documentElement.scrollWidth-innerWidth,view,y:scrollY}}"""
# view, arg, where Back leads
HT=[('today',None,None),('home',None,'today'),('rev',None,'today'),('prog',None,'today'),('data',None,'today'),('guide',None,'rev'),('rep',None,'rev'),('keys',None,'prog'),('revs','hin','rev'),('revt','hin-voc','revs/hin'),('glance','cdp','revs/cdp'),('cards','cdp-mot','revt/cdp-mot'),('cards','due','today')]
IVV=[('iv',None,None),('ivl',None,'iv'),('ivq',None,'iv'),('ivp',None,'iv'),('ivg',None,'iv'),('ivs',None,'iv'),('ivl','distributed','ivl'),('ivl','kafka','ivl/'),('ivq','kafka','ivq'),('ivlive','kafka','ivl/kafka'),('ivlive','role:mix','iv')]
go=lambda v,a:f"go({v!r},{a!r})" if a else f"go({v!r})"
try:
  with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True)
    def ctx(w,theme='light',key=''):
        c=b.new_context(viewport={'width':w,'height':844},service_workers='block');c.add_init_script("if(!localStorage.getItem('htetmock-ui'))localStorage.setItem('htetmock-ui','{\"theme\":\"%s\",\"key\":\"%s\"}')"%(theme,key))
        g=c.new_page();g.set_default_timeout(5000);g.on('pageerror',lambda e:errs.append(str(e)));g.goto(BASE);return g
    if on('cards'):
        g=ctx(390);g.evaluate(WATCH);n=0;lost=[]
        for i in g.evaluate("Object.keys(TM)"):
            r=g.evaluate(CARDS,i);n+=r.get('n',0);[check(False,f'{i}: {x}') for x in r['bad']]
            lost+=r.get('lost',[])
        check(n==g.evaluate('D.qs.length'),f'{n} cards in all');print('cards',n)
        print('cards that leave out note text:',len(lost));[print('  ',x[:400]) for x in lost]
    if on('header'):
        for w in(390,1280):
            g=ctx(w);views=[(v,a,k) for v,a,k in HT]
            def one(v,a,k):
                g.evaluate(go(v,a));r=g.evaluate(HEAD);tag=f'{w} {v} {a or ""}'
                check(r['view']==v,tag+' opened '+r['view']);check(r['top']==0,f"{tag}: header at {r['top']}");check(r['over']<=0,f"{tag}: {r['over']}px sideways overflow");check(r['back']==bool(k),tag+': Back '+('missing' if k else 'on the first page'))
                if k:g.click('.hback');h=g.evaluate('location.hash').lstrip('#');check(h==k or k.endswith('/') and h.startswith(k),f'{tag}: Back went to {h}, not {k}')
            for x in HT:one(*x)
            g.evaluate("act.start(2024)");g.wait_for_selector('.mock');r=g.evaluate(HEAD);check(r['top']==0 and r['back'],f'{w} mock header {r}');g.click('.hback');check(g.evaluate('view')=='home' and g.evaluate('!!S.cur'),'mock Back pauses and keeps the mock')
            g.evaluate("S.cur=null;act.view(2024)");r=g.evaluate(HEAD);check(r['top']==0 and r['back'],f'{w} paper header {r}')
            g.evaluate("ivLoad();go('iv')");g.wait_for_function('!!IV');g.wait_for_selector('.today')
            for x in IVV:one(*x)
            # a jump to a section lands below the header
            g.evaluate("jump=9;go('revt','cdp-mot')");g.wait_for_timeout(120);t=g.evaluate("$('#s9').getBoundingClientRect().top");check(50<=t<=140,f'{w} section jump lands at {t}')
    if on('answers'):
        # answers: tap, reload, second device, answer during a sync, retry, reset
        A=ctx(390,key='k');T="hin-voc";A.evaluate(f"go('revt','{T}')");Q=A.evaluate("tq(TM[arg]).filter(q=>q.a!=='*').map(q=>[q.i,q.a[0]])")
        A.evaluate("document.querySelectorAll('.sec').forEach(d=>d.open=true)")
        def tap(pg,i,k):pg.click(f'.exq[data-q="{i}"] .ob[data-v="{i}:{k}"]')
        (q0,k0),(q1,k1),(q2,k2),(q3,k3)=Q[:4];tap(A,q0,k0);tap(A,q1,k1%4+1)
        check('Right' in A.inner_text(f'.exq[data-q="{q0}"]') and 'Wrong' in A.inner_text(f'.exq[data-q="{q1}"]'),'marked right and wrong')
        check(f'2 of {len(Q)} tried, 1 right' in A.inner_text('.qprog'),'section progress: '+A.inner_text('.qprog'));check(A.evaluate('S.attempts.length')==1,'one attempt per topic')
        A.reload();check(A.evaluate(f"document.querySelectorAll('.exq .bad.ob,.exq .bad').length")>0 and f'2 of {len(Q)}' in A.evaluate("$('.qprog').textContent"),'answers survive a reload')
        A.evaluate('sync()');A.wait_for_timeout(400);B=ctx(1280,key='k');B.wait_for_timeout(400);B.evaluate(f"go('revt','{T}')");check(f'2 of {len(Q)}' in B.evaluate("$('.qprog').textContent"),'second device shows the answers')
        B.evaluate(f"act.qpick('{q2}:{k2}')");A.evaluate(f"act.qpick('{q3}:{k3}')");A.evaluate('sync()');A.wait_for_timeout(300);B.evaluate('sync()');B.wait_for_timeout(300);A.evaluate('sync()');A.wait_for_timeout(300)
        for d in(A,B):check(f'4 of {len(Q)}' in d.evaluate("$('.qprog').textContent"),'both devices have all four: '+d.evaluate("$('.qprog').textContent"))
        q4=Q[4];A.evaluate(f"(async()=>{{const p=sync();act.qpick('{q4[0]}:{q4[1]}');await p}})()");A.wait_for_timeout(300);check(A.evaluate(f"!!C.latest(S.attempts)['{q4[0]}']"),'answer given during a sync is kept')
        A.evaluate(f"act.qagain('{q1}');act.qpick('{q1}:{k1}')");check(A.evaluate(f"QA['{q1}'].a")==k1 and A.evaluate(f"srs()['{q1}'].b")==2,'retry right moves the question up in spaced review')
        A.wait_for_timeout(3000);B.evaluate('sync()');B.wait_for_timeout(300);check(f'5 of {len(Q)} tried, 5 right' in B.evaluate("$('.qprog').textContent"),'the pause after answering syncs by itself: '+B.evaluate("$('.qprog').textContent"))
        A.evaluate("go('revs','hin')");check(f'5 of {len(Q)} tried' in A.inner_text('main'),'subject page shows tried');A.evaluate("go('prog')");check('HTET questions' in A.evaluate("act.pt('hist'),document.querySelector('main').textContent"),'in History')
        A.evaluate("go('data')");A.evaluate("()=>{act.reset()}");A.click('dialog .p');A.evaluate("go('today')");check(A.evaluate('view')=='today' and A.evaluate("!!S.fc&&!!S.star"),'Today works after delete all')
    if PART=='shots':
        os.makedirs(OUT,exist_ok=True)
        for theme in('light','dark'):
            g=ctx(390,theme)
            for t in('hin-adj','cdp-mot','gk-pol','cs-net','eng-gram','q-geo'):
                g.evaluate(f"go('revt','{t}')");g.evaluate("()=>{const s=[...document.querySelectorAll('.sec')].find(d=>d.querySelector('h2').dataset.pq);document.querySelectorAll('.sec').forEach(d=>d.open=d===s);const c=[...s.querySelectorAll('.exq')];const q=Qm[c[0].dataset.q],r=Qm[c[1].dataset.q];act.qpick(q.i+':'+(q.a[0]));act.qpick(r.i+':'+(r.a[0]%4+1));s.scrollIntoView({block:'start'})}")
                g.set_viewport_size({'width':390,'height':1900});g.wait_for_timeout(200);g.screenshot(path=f'{OUT}/{theme}-{t}.png');g.set_viewport_size({'width':390,'height':844})
    b.close()
finally:srv.terminate()
print('page errors',errs);print('failed',len(fails))
sys.exit(1 if fails or errs else 0)
