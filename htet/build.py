"""Rebuild the page from questions, keys and tags. Run: uv run --with pillow python build.py   (needs crops/, keys.json, text.json, tags.py, 2026_questions.txt, page.html, core.js)"""
import json,io,base64,re,difflib,os
from tags import tags,TOP,SUBJ
from repeats import repeats
from page import page,svg_ok,check_explained,check_sets
K=json.load(open('keys.json'))
T=json.load(open('text.json')); notes26={98:'Doubtful: D is also arguable.',103:'COUNTA also counts errors, so no option fits exactly.',104:'A1-INT(A1) gives the same value, so A looks valid too.',105:'Doubtful: loosely worded.',113:'Doubtful.',114:'Doubtful: A is arguable.',136:'Current Chrome and Safari also support subgrid.',143:'As printed A is wrong too; C is clearly intended.',144:'The instructor says no option fits, so any answer counts as correct here.',147:'The implicit destructor is inline public, so D is also valid.',150:'The instructor says A, but a destructor cannot be static (C). Both are accepted here.'}
QS=[];FX={}
CODE26D,KEY26D='3021','unofficial'  # paper code and key status of the 26 December 2026 paper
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
# papers added since: fixed/<paper>.json holds everything, {"<paper>_<n>": {s, o, t (tag), a (key), f (figure, optional)}}
NEW=['2026d']  # 26 December 2026
for y in NEW:
    P=json.load(open(f'fixed/{y}.json'));assert set(P)=={f'{y}_{n}' for n in range(1,151)},y
    for n in range(1,151):
        i=f'{y}_{n}';v=P[i];assert v['t'] in TOP and len(v['o'])==4 and all(o.strip() for o in v['o']) and v['s'].strip() and (v['a']=='*' or v['a'] and all(1<=k<=4 for k in v['a'])),i
        q=dict(i=i,y=y,n=n,t=v['t'],a=v['a'],x=v['s'].strip(),o=[o.strip() for o in v['o']])
        if v.get('f'):assert svg_ok(v['f']),i;q['f']=v['f']
        QS.append(q);T[i]=q['x']+' '+' '.join(q['o'])
assert len(QS)==1200+150*len(NEW)==len({q['i'] for q in QS})
MAN_CS="2020_93 2023_147|2022_68 2023_72|2019_72 2022_61|2020_76 2023_61|2020_119 2021_119 2026_121|2018_91 2022_149|2019_101 2023_95 2024_97|2019_141 2022_102|2021_95 2023_105 2024_133|2023_130 2024_127|2023_143 2024_148|2023_100 2024_142|2019_109 2024_111|2019_137 2020_138|2018_149 2019_107|2020_144 2024_140|2020_21 2022_6|2018_103 2021_111|2022_12 2024_30|2020_100 2020_122 2021_122|2023_140 2024_102|2018_144 2019_93|2018_147 2019_94 2022_114"
DROP_CS=[{'2018_142','2019_116'},{'2019_98','2020_134'}]
QS=[q for q in QS if q['y'] not in (2018,2019)]  # papers dropped from the page
REP=repeats(QS,T,MAN_CS,DROP_CS)
json.dump(dict(qs=QS,rep=REP),open('questions.json','w'),ensure_ascii=False)
ABOUT_CS="2021 to 2024 use BSEH final keys. 2020 uses BSEH draft keys. July 2026 is unofficial: Q1-90 are typed from the Set B booklet of the same shift (the common part every PGT subject shares) and keyed by our own checked solutions; Q91-150 are from the CS Set A booklet with a video instructor's answers. The 26 December 2026 paper is typed from the Set B booklet and keyed by our own checked solutions, compared with a coaching key, until BSEH's key is in. Doubtful keys carry a note. Other papers are in Set A order."
D_CS=dict(qs=QS,subj=SUBJ,top=TOP,rep=REP,papers=[[2020,'9221','draft','2020','2020'],[2021,'321','final','2021','2021'],[2022,'921','final','2022','2022'],[2023,'1321','final','2023','2023'],[2024,'5321','final','2024 (held July 2025)','2024'],[2026,'7319','unofficial','July 2026','July 2026'],['2026d',CODE26D,KEY26D,'December 2026','Dec 2026']])
# booklet sets (sets.json): order[paper][set] = base question numbers in that booklet's order; keys[paper][set] = official key, 150 lists of right options or "*"
SETS=json.load(open('sets.json')) if os.path.exists('sets.json') else dict(order={},keys={})
D_CS.update(sets={y:{s:{'o':o} for s,o in v.items()} for y,v in SETS['order'].items()},keys=SETS['keys'])
check_sets(QS,D_CS['sets'],D_CS['keys'])
SY=json.load(open('syllabus.json'));TS=[t for m in SY['mods'] for u in m['units'] for t in u['topics']]
used=[g for t in TS for g in t['tags']];ids=[t['id'] for t in TS]
assert len(ids)==len(set(ids)) and sorted(used)==sorted(set(used))==sorted(TOP),'every tag in exactly one syllabus topic'
NOTES={t['id']:open(f"revise/{t['id']}.html",encoding='utf8').read() for t in TS if os.path.exists(f"revise/{t['id']}.html")}
assert {f[:-5] for f in os.listdir('revise')}<=set(ids),'note file with no syllabus topic'
for k,v in [*NOTES.items(),('syllabus.json',json.dumps(SY,ensure_ascii=False))]:assert not re.search('[०-९]',v),'Hindi digits in '+k+': use 0-9'
D_CS.update(mods=SY['mods'],sylsrc=SY['source'],notes=NOTES)
# offline explanations (explain/<year>.json): first line names the keyed answer, checked here
EX={};[EX.update(json.load(open(f,encoding='utf8'))) for f in sorted(glob.glob('explain/*.json'))]
check_explained(QS,EX)
D_CS.update(ex=EX)
D_CS.update(name='PGT Computer Science',mp='CS: ',ml='Computer Science',ms='CS',syl=True,date=None,when='Level 3 was held on 26 December 2026. That paper is now in Practice.',about=ABOUT_CS)
# what the shared screens need to know about this exam (X in src/store.js). mark: marks per question; n, max: questions and marks in a full paper; secs: time per question
D_CS['exam']=dict(ws='htet',store='htetmock',file='htet-mock-backup-cs.json',letter='H',brand='HTET Prep',short='HTET',eyebrow='HTET · PGT Computer Science',full='HTET PGT Computer Science exam (Haryana, India)',board='BSEH',
 n=150,max=150,mark=1,neg=0,secs=60,pace='1 min per question',rules='150 questions, 150 minutes, no negative marking.',pass0=60,passOpts=[[60,'60% (90 of 150)'],[55,'55% (82 of 150)']],**{'pass':{60:90,55:82}},
 keyNote=dict(draft="Marked with BSEH's draft key; a few answers may have changed in the final key.",unofficial="Marked with checked answers that are not BSEH's own key."),
 guide='Dates, pass marks, cutoffs and the 30-day plan.',egTopic='For example SQL or samas',egFind='Try "stack", "compound interest" or "Panipat".',egAsk='For example: explain normalisation simply')
if os.path.exists('page.html'):
    # Interview Prep: its code shares this page; its lessons and questions are built into public/iv/ and fetched when the workspace opens
    import subprocess,sys
    subprocess.run([sys.executable,'-I','../interview/build.py'],check=True)
    page(D_CS,'index.html','src/guide.js',['../interview/'+n for n in ['merge.js','workspace.js','learn.js','questions.js','live.js','widgets.js']],'HTET PGT CS Mock','HTET')
print('questions',len(QS),'repeat groups',len(REP))
if __name__=='__main__' and os.environ.get('SHOW'):
    for g in REP: print(g,'|',' || '.join(T[i][:95] for i in g))
