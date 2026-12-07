"""HTET smoke test and screenshot set, used to prove interview work leaves HTET unchanged.
Run: uv run --with playwright python test/htet_smoke.py <page.html> <out dir>
Opens each HTET screen at phone and desktop width, fails on page errors or sideways overflow, and saves screenshots.
Compare two runs (old page vs new page) with test/shot_diff.py. The page's folder must hold revise/img (link it for a copy kept elsewhere)."""
import sys,os
from playwright.sync_api import sync_playwright
PAGE,OUT=os.path.abspath(sys.argv[1]),sys.argv[2];os.makedirs(OUT,exist_ok=True)
# fixed state: one finished practice set with some wrong answers, a ticked topic, a star and a flashcard grade
SEED="""()=>{const ids=D.qs.filter(q=>q.y===2024).slice(0,40).map(q=>q.i),ans={};ids.forEach((i,k)=>{const q=Qm[i];ans[i]=q.a==='*'?1:(k%3?q.a[0]:(q.a[0]%4)+1)});
S.attempts=[{id:1,date:Date.now()-864e5,ids,ans,label:'2024 full paper',kind:'practice',mode:'practice',time:600,year:2024}];S.done={'cs-db':Date.now()-5e3};S.star={'q:2024_63':Date.now()-4e3};save()}"""
CALM='*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}'
VIEWS=[('today',None),('home',None),('rev',None),('revs','cs'),('revt','cs-db'),('revt','q-num'),('glance','cs'),('prog',None),('data',None),('keys',None),('rep',None),('cards','cs-db'),('guide',None)]
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True);errs=[];over=[]
    for w,h in((390,844),(1280,900)):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1);g=c.new_page()
        g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        g.goto('file://'+PAGE);g.evaluate(SEED);g.reload();g.add_style_tag(content=CALM)
        for v,a in VIEWS:
            g.evaluate(f"go({v!r},{a!r})" if a else f"go({v!r})");g.wait_for_timeout(150);g.evaluate("document.querySelectorAll('img[loading=lazy]').forEach(i=>i.loading='eager')");g.wait_for_function("[...document.images].every(i=>i.complete)")
            if v=='revt':g.evaluate("document.querySelectorAll('.notes .sec').forEach(d=>d.open=true)")
            n=f'{w}-{v}{"-"+a if a else ""}';sw=g.evaluate('document.documentElement.scrollWidth')
            if sw>w:over.append((n,sw))
            g.screenshot(path=f'{OUT}/{n}.png',full_page=v not in('revt',))
        # search sheet, AI panel (AI off on a local file), a mock with the palette
        g.evaluate("go('revt','cs-db')");g.click('[data-act=tai] >> nth=0');g.wait_for_timeout(150);g.screenshot(path=f'{OUT}/{w}-aipanel.png');g.keyboard.press('Escape')
        g.evaluate('find()');g.fill('#fq','normalisation');g.wait_for_timeout(300);g.screenshot(path=f'{OUT}/{w}-search.png');g.evaluate("$('#dlg').close()")
        g.evaluate("go('home')");g.click('[data-act=start][data-v="2024"]');g.wait_for_selector('.mock');g.evaluate('S.cur.el=0;save()');g.screenshot(path=f'{OUT}/{w}-mock.png')
        g.evaluate('S.cur=null;save()');c.close()
    b.close()
print('overflow',over);print('errors',errs)
if errs or over:sys.exit(1)
print('ok',len(os.listdir(OUT)),'screenshots')
