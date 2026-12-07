"""Rebuild the page from questions, keys and tags. Run: uv run --with pillow python build.py   (needs crops/, keys.json, text.json, tags.py, 2026_questions.txt, page.html, core.js)"""
import json,io,base64,re,difflib,os
from tags import tags,TOP,SUBJ
K=json.load(open('keys.json'))
T=json.load(open('text.json')); notes26={98:'Doubtful: D is also arguable.',103:'COUNTA also counts errors, so no option fits exactly.',104:'A1-INT(A1) gives the same value, so A looks valid too.',105:'Doubtful: loosely worded.',113:'Doubtful.',114:'Doubtful: A is arguable.',136:'Current Chrome and Safari also support subgrid.',143:'As printed A is wrong too; C is clearly intended.',144:'The instructor says no option fits, so any answer counts as correct here.',147:'The implicit destructor is inline public, so D is also valid.',150:'The instructor says A, but a destructor cannot be static (C). Both are accepted here.'}
QS=[];FX={}
import glob
for f in glob.glob('fixed/*.json'):FX.update(json.load(open(f)))
def txt(i):
    if i in FX:return FX[i]['s'].strip(),[o.strip() for o in FX[i]['o']]
    t=re.sub(r'^\d+\.\s*','',T[i]);m=re.split(r'\s*[\(\[]?\b([1-4])[\)\]]\s+',t)
    assert len(m)==9 and m[1::2]==['1','2','3','4'],i
    return m[0].strip(),[x.strip() for x in m[2::2]]
for y in range(2018,2025):
    assert len(K[str(y)])==150
    for q,t in tags(y).items():
        i=f'{y}_{q}'; a=K[str(y)][str(q)]
        assert a=='*' or (a and all(1<=x<=4 for x in a)),i
        x,op=txt(i)
        if y==2024 and 51<=q<=60:x=json.load(open('passages.json'))['2024_51-60']+'\n\nQuestion: '+x
        o=dict(i=i,y=y,n=q,t=t,a=a,x=x,o=op)
        QS.append(o)
tg=tags(2026)
for q in range(1,91):  # Q1-90: common part, typed from the PGT Hindi Set B booklet of the same shift (fixed/2026.json); keys self-solved
    i=f'2026_{q}';x,op=txt(i);a=K['2026'][str(q)]
    QS.append(dict(i=i,y=2026,n=q,t=tg[q],a=a,x=x,o=op)); T[i]=x+' '+' '.join(op)
for l in open('2026_questions.txt'):
    r=l.rstrip('\n').split('|'); q=int(r[0])
    a='*' if q==144 else [1,3] if q==150 else ['ABCD'.index(r[6])+1]
    o=dict(i=f'2026_{q}',y=2026,n=q,t=tg[q],a=a,x=r[1],o=r[2:6])
    if q in notes26:o['note']=notes26[q]
    QS.append(o); T[o['i']]=' '.join(r[1:6])
assert len(QS)==1200 and len({q['i'] for q in QS})==1200
def repeats(QS,T,MAN='',DROP=()):
    def stem(i):
        s=re.sub(r'^\d+\.\s*','',T[i]); s=re.split(r'[\(\[]?1[\)\]]',s)[0]+' '+s
        return re.findall(r'[a-z0-9+#]+',s.lower())
    W={q['i']:stem(q['i']) for q in QS if not(q['t'].startswith('HIN'))}
    ids=list(W);sets={i:set(W[i]) for i in ids};par={i:i for i in ids};cand=[]
    def f(i):
        while par[i]!=i:i=par[i]
        return i
    for a in range(len(ids)):
        for b in range(a+1,len(ids)):
            x,z=ids[a],ids[b]
            if x[:4]==z[:4]:continue
            j=len(sets[x]&sets[z])/max(1,len(sets[x]|sets[z]))
            if j>.5 and difflib.SequenceMatcher(None,W[x],W[z]).ratio()>.66: cand.append((x,z)); par[f(x)]=f(z)
    # reviewed by hand: same question or same fact asked again
    for g in MAN.split('|') if MAN else []:
        g=[x for x in g.split() if x in par]
        for x in g[1:]: par[f(x)]=f(g[0])
    G={}
    for i in ids:G.setdefault(f(i),[]).append(i)
    REP=sorted([sorted(g) for g in G.values() if len(g)>1 and set(g) not in DROP],key=lambda g:(-len(g),g))

    return REP
MAN_CS="2020_93 2023_147|2022_68 2023_72|2019_72 2022_61|2020_76 2023_61|2020_119 2021_119 2026_121|2018_91 2022_149|2019_101 2023_95 2024_97|2019_141 2022_102|2021_95 2023_105 2024_133|2023_130 2024_127|2023_143 2024_148|2023_100 2024_142|2019_109 2024_111|2019_137 2020_138|2018_149 2019_107|2020_144 2024_140|2020_21 2022_6|2018_103 2021_111|2022_12 2024_30|2020_100 2020_122 2021_122|2023_140 2024_102|2018_144 2019_93|2018_147 2019_94 2022_114"
DROP_CS=[{'2018_142','2019_116'},{'2019_98','2020_134'}]
QS=[q for q in QS if q['y'] not in (2018,2019)]  # papers dropped from the page
REP=repeats(QS,T,MAN_CS,DROP_CS)
json.dump(dict(qs=QS,rep=REP),open('questions.json','w'),ensure_ascii=False)
ABOUT_CS="2021 to 2024 use BSEH final keys. 2020 uses BSEH draft keys. July 2026 is unofficial: Q1-90 are typed from the Set B booklet of the same shift (the common part every PGT subject shares) and keyed by our own checked solutions; Q91-150 are from the CS Set A booklet with a video instructor's answers. Doubtful keys carry a note. Other papers are Set A."
D_CS=dict(qs=QS,subj=SUBJ,top=TOP,rep=REP,papers=[[2020,'9221','draft'],[2021,'321','final'],[2022,'921','final'],[2023,'1321','final'],[2024,'5321','final'],[2026,'7319','unofficial']])
SY=json.load(open('syllabus.json'));TS=[t for m in SY['mods'] for u in m['units'] for t in u['topics']]
used=[g for t in TS for g in t['tags']];ids=[t['id'] for t in TS]
assert len(ids)==len(set(ids)) and sorted(used)==sorted(set(used))==sorted(TOP),'every tag in exactly one syllabus topic'
NOTES={t['id']:open(f"revise/{t['id']}.html",encoding='utf8').read() for t in TS if os.path.exists(f"revise/{t['id']}.html")}
assert {f[:-5] for f in os.listdir('revise')}<=set(ids),'note file with no syllabus topic'
for k,v in [*NOTES.items(),('syllabus.json',json.dumps(SY,ensure_ascii=False))]:assert not re.search('[०-९]',v),'Hindi digits in '+k+': use 0-9'
D_CS.update(mods=SY['mods'],sylsrc=SY['source'],notes=NOTES)
# offline explanations (explain/<year>.json): first line names the keyed answer, checked here
EX={};[EX.update(json.load(open(f,encoding='utf8'))) for f in sorted(glob.glob('explain/*.json'))]
for i,e in EX.items():
    q=next((q for q in QS if q['i']==i),None);assert q,'explanation for unknown question '+i
    m=re.match(r'\*\*(?:Answer|उत्तर): ([A-D](?: or [A-D])*)\b',e)
    assert (q['a']=='*') or (m and m[1].split(' or ')==['ABCD'[k-1] for k in q['a']]),'explanation answer differs from key: '+i
miss={}
for q in QS:
    if q['i'] not in EX:miss.setdefault(q['t'].split('.')[0],[]).append(q['i'])
assert not miss,'questions with no explanation (add them to explain/<year>.json): '+str(miss)
print('explained',len(EX),'of',len(QS))
D_CS.update(ex=EX)
D_CS.update(name='PGT Computer Science',lvl='PGT',mp='CS: ',ml='Computer Science',ms='CS',syl=True,date=[2026,11,26,15],when='Level 3 is on 26 December 2026, 3:00 to 5:30 pm.',about=ABOUT_CS)
js=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
if os.path.exists('page.html'):
    rd=lambda n:open('src/'+n,encoding='utf8').read()
    font='data:font/woff2;base64,'+base64.b64encode(open('src/geist-latin.woff2','rb').read()).decode()
    ORDER=['core.js','store.js','app.js','ui.js','home.js','mock.js','view.js','result.js','progress.js','repeats.js','guide.js','revise.js','cards.js','viz.js','find.js','ai.js','data.js']
    interview=json.loads(rd('../../interview/curriculum.json'))
    ids=set()
    for subject in interview['subjects']:
        for node in [subject]+subject['sections']+[t for section in subject['sections'] for t in section['topics']]:
            assert re.fullmatch(r'[a-z][a-z0-9-]*',node['id']) and node['id'] not in ids,node['id']
            ids.add(node['id'])
            if 'questions' in node:
                diagram=node['diagram']
                assert len(node['questions'])>=3 and (len(diagram['steps'])>=2 or len(diagram.get('branches',[]))>=2),node['id']
    for project in interview['projects']:
        assert re.fullmatch(r'[a-z][a-z0-9-]*',project['id']) and project['id'] not in ids,project['id']
        ids.add(project['id'])
    assert all(link in ids for p in interview['projects'] for link in p['related'])
    h=rd('../page.html').replace('/*CSS*/',(rd('theme.css')+rd('styles.css')+rd('../../interview/styles.css')).replace('__GEIST__',font)).replace('/*JS*/','\n'.join(rd(n) for n in ORDER+['../../interview/workspace.js','../../interview/live.js'])).replace('/*DATA*/','const D='+js(D_CS)+';\nconst INTERVIEW='+js(interview)+';')
    open('../public/index.html','w').write(h); print('page MB',len(h.encode())/1e6)
print('questions',len(QS),'repeat groups',len(REP))
if __name__=='__main__' and os.environ.get('SHOW'):
    for g in REP: print(g,'|',' || '.join(T[i][:95] for i in g))
