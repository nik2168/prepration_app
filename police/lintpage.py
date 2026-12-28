"""Check Learn pages. Run: python3 -I police/lintpage.py <topic id> ..."""
import re,sys,os
from html.parser import HTMLParser
H=os.path.dirname(os.path.abspath(__file__));CSS=''.join(open(os.path.join(H,f),encoding='utf8').read() for f in('../htet/src/styles.css','../interview/styles.css'))
OK=set(re.findall(r'\.([a-zA-Z][\w-]*)',CSS))|{'viz'}
VOID={'br','img','hr','col','wbr','path','rect','circle','line','ellipse','polygon','polyline','use','stop'}
class P(HTMLParser):
    def __init__(s):super().__init__();s.st=[];s.bad=[];s.svg=0
    def handle_starttag(s,t,a):
        a=dict(a)
        if t in('style','script','iframe','object','h1'):s.bad.append(f'<{t}> not allowed')
        for k,v in a.items():
            if k.startswith('on') or (v and 'javascript:' in v):s.bad.append(f'{t} {k} not allowed')
            if k=='style' or (k in('fill','stroke') and v not in('none',)):s.bad.append(f'<{t} {k}="{v}">: use classes')
        for c in(a.get('class')or'').split():
            if c not in OK:s.bad.append(f'unknown class {c}')
        if t=='img':
            f=os.path.join(H,'../public',a.get('src',''))
            if not a.get('src','').startswith('http') and not os.path.exists(f):s.bad.append('missing image '+a.get('src',''))
            if not a.get('alt'):s.bad.append('image without alt')
        if t not in VOID:s.st.append((t,s.getpos()[0]))
    def handle_startendtag(s,t,a):
        n=len(s.st);s.handle_starttag(t,a)
        if len(s.st)>n:s.st.pop()
    def handle_endtag(s,t):
        if t in VOID:return
        if not s.st or s.st[-1][0]!=t:
            o=s.st[-1] if s.st else None;s.bad.append(f'line {s.getpos()[0]}: </{t}> closes {o}')
            while s.st and s.st[-1][0]!=t:s.st.pop()
        if s.st:s.st.pop()
r=0
for i in sys.argv[1:]:
    h=open(os.path.join(H,f'revise/{i}.html'),encoding='utf8').read();p=P();p.feed(h);b=p.bad+[f'unclosed {t} (line {l})' for t,l in p.st]
    t=re.sub('<[^>]+>',' ',h);H2=[re.sub('<[^>]+>','',x).strip() for x in re.findall(r'<h2[^>]*>(.*?)</h2>',h,re.S)]
    if re.search('[०-९]',h):b.append('Devanagari digits')
    if 'HTET' in t:b.append(f"HTET named {t.count('HTET')} times")
    if 'TODO' in t:b.append('TODO left')
    if not h.lstrip().startswith('<figure class="cover">'):b.append('no cover first')
    if '<p class="key">' not in h[:h.find('<h2')]:b.append('no key box before the first h2')
    for k in('Diagrams','Haryana Police past questions','Recap','Practice MCQs'):
        if H2.count(k)!=1:b.append(f'needs one <h2>{k}</h2>')
    if h.count('class="quiz"')<10:b.append('fewer than 10 quiz items')
    if h.count('<svg')<3:b.append('fewer than 3 figures')
    if h.count('<mark class="hi">')+h.count('class="fx"')<5:b.append('fewer than 5 highlighted facts or formulas')
    print(i,len(h.encode())//1024,'KB',h.count('<svg'),'figures',h.count('class="quiz"'),'quiz:','ok' if not b else '\n  '+'\n  '.join(dict.fromkeys(b)));r|=bool(b)
sys.exit(r)
