"""Put one exam page together: htet/page.html + theme and styles + the shared screens (htet/src/*.js) + that exam's data D. Used by htet/build.py and police/build.py."""
import json,base64,re,os
H=os.path.dirname(os.path.abspath(__file__))
rd=lambda n:open(os.path.join(H,n),encoding='utf8').read()
js=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
# guide.js and the start code differ per exam; {guide} and {start} mark their places
ORDER=['core.js','store.js','app.js','ui.js','home.js','mock.js','view.js','result.js','progress.js','repeats.js','{guide}','revise.js','notes.js','diagram.js','chart.js','cards.js','viz.js','find.js','ai.js','data.js','switch.js']
def page(D,out,guide,start,title,short):
    font='data:font/woff2;base64,'+base64.b64encode(open(os.path.join(H,'src/geist-latin.woff2'),'rb').read()).decode()
    css=(rd('src/theme.css')+rd('src/styles.css')+rd('../interview/styles.css')).replace('__GEIST__',font)
    code='\n'.join([rd(guide if n=='{guide}' else 'src/'+n) for n in ORDER]+[rd(n) for n in start])
    h=rd('page.html').replace('/*TITLE*/',title).replace('/*SHORT*/',short).replace('/*CSS*/',css).replace('/*JS*/',code).replace('/*DATA*/','const D='+js(D)+';')
    p=os.path.join(H,'../public',out);open(p,'w',encoding='utf8').write(h);print(out,'MB',len(h.encode())/1e6)
def svg_ok(s): # figures typed from papers: plain drawings only
    return s.lstrip().startswith('<svg') and s.rstrip().endswith('</svg>') and not re.search(r'<script|<foreignObject|\son\w+=|href=|javascript:|#[0-9a-fA-F]{3,6}\b|\b(fill|stroke)="(?!none)',s)
def check_explained(QS,EX):
    """every question has an explanation whose first line names the keyed answer"""
    by={q['i']:q for q in QS}
    for i,e in EX.items():
        q=by.get(i);assert q,'explanation for unknown question '+i
        m=re.match(r'\*\*(?:Answer|उत्तर): ([A-E](?: or [A-E])*)\b',e)
        assert q['a']=='*' or (m and m[1].split(' or ')==['ABCDE'[k-1] for k in q['a']]),'explanation answer differs from key: '+i
    miss=[q['i'] for q in QS if q['i'] not in EX];assert not miss,'questions with no explanation: '+str(miss)
    print('explained',len(EX),'of',len(QS))
def check_sets(QS,sets,keys):
    """each set is a full reordering; its official key, read through that order, is the base key"""
    for y,S in sets.items():
        base={q['n']:q['a'] for q in QS if str(q['y'])==y};assert base,'sets for unknown paper '+y
        for s,v in S.items():
            assert sorted(v['o'])==sorted(base),f'{y} set {s}: not a full reordering'
            K=keys.get(y,{}).get(s)
            if K:
                bad=[(i+1,n) for i,n in enumerate(v['o']) if K[i]!=base[n]]
                assert not bad,f'{y} set {s}: key differs at (set Q, base Q) {bad}'
