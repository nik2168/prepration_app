"""Print a topic's past questions with keys (and doubts), for whoever writes its Learn page. Run: python3 -I police/topic.py <topic id>"""
import json,os,sys,re,glob
H=os.path.dirname(os.path.abspath(__file__));J=lambda f:json.load(open(os.path.join(H,f),encoding='utf8'))
t=next(t for m in J('syllabus.json')['mods'] for u in m['units'] for t in u['topics'] if t['id']==sys.argv[1]);n=0
print(t['name'],'|',t['syl'])
for p in J('papers.json'):
    f=f"questions/{p['id']}.json"
    if not os.path.exists(os.path.join(H,f)):print('-- not typed yet:',p['short']);continue
    e=f"explain/{p['id']}.json";E=J(e) if os.path.exists(os.path.join(H,e)) else {}
    for k,q in J(f).items():
        if q['t'] in t['tags']:
            n+=1;a='all' if q['a']=='*' else ' / '.join(q['o'][x-1] for x in q['a']);d=re.search(r'\*\*(?:Note|टिप्पणी):\*\*[^\n]*',E.get(f"{p['id']}_{k}",''))
            print(f"[HP {p['short']} Q{k}] {q['t']} | {q['s']} | {' ; '.join(q['o'])} => {a}"+(' '+d[0] if d else ''))
print(n,'questions')
