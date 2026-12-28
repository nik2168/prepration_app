"""Build public/police.html: Haryana Police Male Constable (GD). Run from police/: python3 build.py   (draft: python3 build.py --draft lists what is missing instead of stopping)
papers.json     [{id, name, short, key: official|site|unofficial, note?, n}] oldest first
questions/<id>.json  {"<n>": {s, o, t (tag), a (right options, 1-based) or "*", f? (figure svg), of? (option svgs), note?}}
explain/<id>.json    {"<id>_<n>": "**Answer: C) ...**\\n**Why:** ..."}
syllabus.json   {source, mods: [{id, name, marks, units: [{name, topics: [{id, name, tags, syl}]}]}]}
tags.json       {subj: {H: "Haryana GK", ...}, top: {"H.his": "History", ...}}
sets.json       optional, as in htet/sets.json. exam.json: marks, time and wording (see X in htet/src/store.js)
revise/<topic id>.html  Learn pages (htet/revise-spec.md)"""
import base64,json,glob,os,re,sys
HERE=os.path.dirname(os.path.abspath(__file__));os.chdir(HERE);sys.path.insert(0,os.path.join(HERE,'../htet'))
from page import page,svg_ok,check_explained,check_sets
from repeats import repeats
DRAFT='--draft' in sys.argv
J=lambda f,d=None:json.load(open(f,encoding='utf8')) if d is None or os.path.exists(f) else d
P=J('papers.json');TG=J('tags.json');SY=J('syllabus.json');X=J('exam.json');SETS=J('sets.json',dict(order={},keys={}))
QS=[];T={};bad=[]
for p in P:
    f=f"questions/{p['id']}.json"
    if DRAFT and not os.path.exists(f):bad.append('no questions: '+p['id']);continue
    Q=J(f)
    if DRAFT and len(Q)<p['n']:bad.append(f"{p['id']}: {len(Q)} of {p['n']} typed");continue
    assert set(Q)=={str(n) for n in range(1,p['n']+1)},(p['id'],sorted({str(n) for n in range(1,p['n']+1)}^set(Q)))
    for n in range(1,p['n']+1):
        v=Q[str(n)];i=f"{p['id']}_{n}";k=len(v['o'])
        assert v['s'].strip() and k in(4,5) and all(o.strip() for o in v['o']),i
        assert v['a']=='*' or (v['a'] and all(1<=a<=k for a in v['a'])),i
        assert v['t'] in TG['top'],(i,v['t'])
        assert not re.search('[०-९]',v['s']+''.join(v['o'])),i+': Hindi digits'
        q=dict(i=i,y=p['id'],n=n,t=v['t'],a=v['a'],x=v['s'].strip(),o=[o.strip() for o in v['o']])
        if v.get('f'):assert svg_ok(v['f']),i+': figure';q['f']=v['f']
        if v.get('of'):assert len(v['of'])==k and all(svg_ok(s) for s in v['of']),i+': option figures';q['of']=v['of']
        if v.get('note'):q['note']=v['note']
        if os.path.exists(f'figs/{i}.webp'): # the printed figure, cropped from the scan; it replaces a redrawn one
            q['im']='data:image/webp;base64,'+base64.b64encode(open(f'figs/{i}.webp','rb').read()).decode();q.pop('f',None);q['nofig']=q.pop('of',None) is not None
            if re.search('drawn|figure',q.get('note',''),re.I):q.pop('note')
        QS.append(q);T[i]=q['x']+' '+' '.join(q['o'])
P=[p for p in P if any(q['y']==p['id'] for q in QS)]
for k in SETS:SETS[k]={y:v for y,v in SETS[k].items() if any(p['id']==y for p in P)}
EX={}
for f in sorted(glob.glob('explain/*.json')):EX.update(J(f))
if DRAFT:
    ids={q['i'] for q in QS};EX={i:e for i,e in EX.items() if i in ids};n=len(ids-set(EX))
    if n:bad.append(f'{n} questions with no explanation')
else:check_explained(QS,EX)
TS=[t for m in SY['mods'] for u in m['units'] for t in u['topics']];ids=[t['id'] for t in TS];used=[g for t in TS for g in t['tags']]
assert len(ids)==len(set(ids)) and sorted(used)==sorted(set(used))==sorted(TG['top']),('every tag in exactly one topic',sorted(set(used)^set(TG['top'])))
for m in SY['mods']: # how much of a paper the subject makes up, from the papers themselves
    g={g for u in m['units'] for t in u['topics'] for g in t['tags']};m['marks']=f"{round(sum(q['t'] in g for q in QS)/max(1,len(P)))} a paper"
NOTES={t:open(f'revise/{t}.html',encoding='utf8').read() for t in ids if os.path.exists(f'revise/{t}.html')}
assert {os.path.basename(f)[:-5] for f in glob.glob('revise/*.html')}<=set(ids),'note file with no syllabus topic'
LAB={x for p in P for x in(p['id'],p['short'])}
for k,v in NOTES.items():
    assert not re.search('[०-९]',v),'Hindi digits in '+k
    if re.search(r'HTET',re.sub(r'<[^>]+>',' ',v)):bad.append('HTET still named in revise/'+k)
    for m in re.finditer(r'\bHP (\d+ \w+ \d{4}(?: S\d)?(?: P\d)?) Q(\d+)',v):
        if m[1] not in LAB:bad.append(f'{k}: unknown paper label {m[0]}')
miss=[t for t in ids if t not in NOTES]
if miss:bad.append('no Learn page: '+', '.join(miss))
if bad:
    print('TO DO\n '+'\n '.join(bad))
    if not DRAFT:sys.exit(1)
check_sets(QS,SETS['order'] and {y:{s:{'o':o} for s,o in v.items()} for y,v in SETS['order'].items()},SETS['keys'])
REP=repeats(QS,T)
for q in QS: # options that are pictures: their describing text would give the answer away
    if q.pop('nofig',0) or q.get('of'):q['o']=[o if re.match('None of|All of',o) else 'Figure '+c for c,o in zip('ABCDE',q['o'])]
D=dict(qs=QS,subj=TG['subj'],top={k:[v,False] for k,v in TG['top'].items()},rep=REP,
 papers=[[p['id'],'',{'official':'final'}.get(p['key'],p['key']),p['name'],p['short'],p.get('note','')] for p in P],
 sets={y:{s:{'o':o} for s,o in v.items()} for y,v in SETS['order'].items()},keys=SETS['keys'],
 mods=SY['mods'],sylsrc=SY['source'],notes=NOTES,ex=EX,name=X.pop('name'),mp='',ml='',ms='',syl=False,date=None,when=X.pop('when'),about=X.pop('about'),exam=X)
page(D,'police.html','../police/guide.js',['../police/start.js'],'Haryana Police Constable','HP Police')
print('questions',len(QS),'in',len(P),'papers, repeat groups',len(REP),', Learn pages',len(NOTES),'of',len(ids))
