"""Screenshots of interview lessons for review: the page head and each section (all open), at 390 px (light, dark) and 1280 px (light),
plus contact sheets (<id>-<width>-<theme>-sheet<N>.png) that put the sections side by side for a quick read.
Run after the build:  uv run --with playwright --with pillow python interview/shot.py [--iv <private build dir>] <out dir> <topic or proj:id> [...]
Prints page errors, diagrams or charts that failed to draw, wide-diagram hints, and anything wider than the screen."""
import sys,os,threading,http.server,functools,socketserver
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public');A=sys.argv[1:]
IVDIR=None
if A and A[0]=='--iv':IVDIR=os.path.abspath(A[1]);A=A[2:]   # serve /iv/ from a private build (IV_OUT=<dir> python3 -I interview/build.py)
OUT=A[0];IDS=A[1:];os.makedirs(OUT,exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def translate_path(self,path):
        if IVDIR and path.split('?')[0].startswith('/iv/'):return os.path.join(IVDIR,path.split('?')[0][4:])
        return super().translate_path(path)
srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(Q,directory=ROOT));srv.daemon_threads=True
threading.Thread(target=srv.serve_forever,daemon=True).start();BASE=f'http://127.0.0.1:{srv.server_address[1]}/'
CALM='*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}.aifab,.nav,.topbar{display:none!important}'
PROBE="""()=>{const a=document.querySelector('article.notes')||document.querySelector('main');const W=document.documentElement.clientWidth,bad=[];
 a.querySelectorAll('*').forEach(e=>{const r=e.getBoundingClientRect();if(r.right>W+1&&!e.closest('.note-table,pre,figure,.ivcb'))bad.push(e.tagName+'.'+e.className+' '+Math.round(r.right))});
 return{dg:a.querySelectorAll('figure.dg').length,dgOk:a.querySelectorAll('figure.dg svg').length,ch:a.querySelectorAll('figure.ch').length,chOk:a.querySelectorAll('figure.ch svg').length,
  hints:[...a.querySelectorAll('.dg-hint')].map(h=>h.closest('figure').dataset.type),viz:[...a.querySelectorAll('.viz')].map(v=>v.dataset.viz+(v.children.length?'':' (not built)')),wide:bad.slice(0,8)}}"""
def sheets(paths,base,colw,maxh=1800,cols=4):
    ims=[];
    for p in paths:
        im=Image.open(p)
        for y in range(0,im.size[1],maxh):ims.append(im.crop((0,y,im.size[0],min(im.size[1],y+maxh))))
    colsl=[[]];h=0
    for im in ims:
        if h+im.size[1]>maxh and colsl[-1]:colsl.append([]);h=0
        colsl[-1].append(im);h+=im.size[1]+8
    for k in range(0,len(colsl),cols):
        grp=colsl[k:k+cols];s=Image.new('RGB',(len(grp)*(colw+12),maxh),'white')
        for j,c in enumerate(grp):
            y=0
            for im in c:s.paste(im,(j*(colw+12),y));y+=im.size[1]+8
        s.save(f'{base}-sheet{k//cols+1}.png')
bad=0
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True)
    for w,h,theme in((390,844,'light'),(390,844,'dark'),(1280,900,'light')):
        c=b.new_context(viewport={'width':w,'height':h},device_scale_factor=1)
        c.add_init_script(f"localStorage.setItem('htetmock-ui',JSON.stringify({{theme:'{theme}',workspace:'interview'}}))")
        c.route('**/api/**',lambda r:r.fulfill(status=200,content_type='application/json',body='{}'))
        g=c.new_page();errs=[];g.on('pageerror',lambda e:errs.append(str(e)));g.on('console',lambda m:errs.append(m.text) if m.type=='error' else None)
        for tid in IDS:
            view='ivp' if tid.startswith('proj:') else 'ivl';arg=tid[5:] if tid.startswith('proj:') else tid
            g.goto(f'{BASE}#{view}/{arg}');g.wait_for_selector('article.notes .sec, article.notes h2',timeout=15000)
            g.evaluate("document.querySelectorAll('article.notes details.sec').forEach(d=>d.open=true)");g.add_style_tag(content=CALM);g.wait_for_timeout(800)
            r=g.evaluate(PROBE);name=f"{tid.replace(':','-')}-{w}-{theme}";base=os.path.join(OUT,name);parts=[]
            first=g.query_selector('article.notes details.sec')
            top=g.evaluate("()=>{const s=document.querySelector('article.notes details.sec');return s?s.getBoundingClientRect().top+scrollY:innerHeight}")
            g.screenshot(path=base+'-00.png',clip={'x':0,'y':0,'width':w,'height':min(top,4000)},full_page=True);parts.append(base+'-00.png')
            for i,el in enumerate(g.query_selector_all('article.notes details.sec, main .ivqs, main .ivprojs')):
                f=f'{base}-{i+1:02d}.png';el.screenshot(path=f);parts.append(f)
            if w>=600:
                for f in parts:
                    im=Image.open(f)
                    if im.size[0]>900:im.resize((900,int(im.size[1]*900/im.size[0]))).save(f)
            sheets(parts,base,w if w<600 else 900)
            msg=[]
            if r['dgOk']<r['dg']:msg.append(f"diagrams drawn {r['dgOk']}/{r['dg']}")
            if r['chOk']<r['ch']:msg.append(f"charts drawn {r['chOk']}/{r['ch']}")
            if r['wide']:msg.append('wider than the screen: '+'; '.join(r['wide']))
            if errs:msg.append('errors: '+' | '.join(errs[:5]));errs.clear()
            bad+=bool(msg);print(name,f"dg {r['dg']} ch {r['ch']} viz {r['viz']} scroll-hint {r['hints']}",'OK' if not msg else 'PROBLEM: '+' / '.join(msg))
        c.close()
    b.close()
srv.shutdown();sys.exit(1 if bad else 0)
