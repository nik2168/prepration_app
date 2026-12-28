"""Check one typed paper. Run: python3 -I police/check.py <paper id>"""
import json,re,sys,os
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(H,'../htet'));from page import svg_ok
i=sys.argv[1];J=lambda f:json.load(open(os.path.join(H,f),encoding='utf8'))
Q=J(f'questions/{i}.json');E=J(f'explain/{i}.json');T=J('tags.json')['top'];bad=[]
for n in range(1,101):
    q=Q.get(str(n))
    if not q:bad.append(f'Q{n} missing');continue
    k=len(q['o'])
    if not q['s'].strip() or k not in(4,5) or not all(str(o).strip() for o in q['o']):bad.append(f'Q{n} empty text or options')
    if len(set(q['o']))<k:bad.append(f'Q{n} two options are the same')
    if q['t'] not in T:bad.append(f'Q{n} tag {q["t"]}')
    if q['a']!='*' and not(q['a'] and all(1<=a<=k for a in q['a'])):bad.append(f'Q{n} key {q["a"]}')
    if re.search('[०-९]',json.dumps(q,ensure_ascii=False)):bad.append(f'Q{n} Devanagari digits')
    for s in([q['f']] if q.get('f') else [])+q.get('of',[]):
        if not svg_ok(s):bad.append(f'Q{n} svg not allowed')
    e=E.get(f'{i}_{n}')
    if not e:bad.append(f'Q{n} no explanation');continue
    m=re.match(r'\*\*(?:Answer|उत्तर): ([A-E](?: or [A-E])*)\b',e)
    if q['a']!='*' and(not m or m[1].split(' or ')!=['ABCDE'[a-1] for a in q['a']]):bad.append(f'Q{n} explanation names another answer')
    if re.search('[०-९]',e):bad.append(f'Q{n} Devanagari digits in explanation')
    if len(e.split())<30:bad.append(f'Q{n} explanation too short')
S=J('sets.json')
if i in S['order']:  # HSSC's own key for the booklet that was typed
    b=next(iter(S['order'][i]));bad+=[f"Q{n}: a is {Q[str(n)]['a']}, HSSC's key for set {b} is {k}" for n,k in enumerate(S['keys'][i][b],1) if str(n) in Q and Q[str(n)]['a']!=k]
print('\n'.join(bad) or 'ok');print(len(Q),'questions,',len(E),'explanations,',sum(1 for q in Q.values() if q.get('f')or q.get('of')),'with figures,',sum('Note:' in e or 'टिप्पणी:' in e for e in E.values()),'with notes')
sys.exit(bool(bad))
