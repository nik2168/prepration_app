"""Interview content build: checks notes, question banks and project pages, then writes public/iv/.
Run from anywhere: python3 -I interview/build.py            (full build, also run by htet/build.py)
                   python3 -I interview/build.py --check rag  (check one topic, write nothing)
Rules are in interview/spec.md. Outputs:
  public/iv/index.json         outline, page facts (sections, minutes), question stubs for lists and filters, search headings
  public/iv/q/<subject>.json   full questions (short and long answers, follow-ups, sources) for one subject
  public/iv/notes/<id>.html    topic pages (a page built from Codex's draft text where no notes exist yet)
  public/iv/projects/<id>.html project pages
The server (interview/server.js) reads index.json too, so prompts see the same outline the app shows."""
import json,os,re,sys,html,shutil
R=os.path.dirname(os.path.abspath(__file__));OUT=os.environ.get('IV_OUT') or os.path.join(R,'..','public','iv')  # IV_OUT: build somewhere else (parallel writers)
rd=lambda p:open(p,encoding='utf8').read()
C=json.load(open(os.path.join(R,'curriculum.json')));DRAFT=json.load(open(os.path.join(R,'draft.json')))['topics']
TOP={t['id']:dict(t,subject=s['id'],section=x['id']) for s in C['subjects'] for x in s['sections'] for t in x['topics']}
PROJ={p['id']:p for p in C['projects']}
KINDS={'concept','scenario','design-hld','design-lld','coding','debug','behavioural'};LEVELS={'junior','mid','senior'}
DG={'flow','arch','seq','layers','tree','timeline','class'};CH={'line','bar'}
VIZ={'ratelimit','kafka','hashring','lru','eventloop','rag','idxscan','k8sroll'}
CLS={'key','easy','def','cards','steps','ex','trap','mine','eq','fx','recap','quiz','src','dg','ch','inl','viz','wide','figs','hi',
     'py','js','ts','sql','sh','yaml','json','go','java','lua','txt','bx','ab','ln','al','a','m','on'}
MAXKB=150

def strip_pre(h):return re.sub(r'<pre\b[^>]*>.*?</pre>','<pre></pre>',h,flags=re.S)
def h2s(h):return [html.unescape(re.sub(r'<[^>]+>','',x)).strip() for x in re.findall(r'<h2\b[^>]*>(.*?)</h2>',h,flags=re.S)]
def words(h):return len(re.sub(r'<[^>]+>',' ',h).split())

def check_page(name,h,errs,proj=False):
    e=lambda m:errs.append(f'{name}: {m}')
    kb=len(h.encode())/1024
    if kb>MAXKB:e(f'{kb:.0f} KB, over {MAXKB} KB')
    bare=strip_pre(h)
    for bad,why in((r'<script\b','script tag'),(r'<style\b','style tag'),(r'\sstyle=','inline style'),(r'\son\w+=','event handler'),(r'<img\b','image (not allowed yet)'),(r'<(html|body|head)\b','full document')):
        if re.search(bad,bare,re.I):e(why)
    if re.search(r'#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b(?![\w-])',re.sub(r'<(figure class="(dg|ch)"|a\b)[^>]*>','',bare)) and re.search(r'(fill|stroke|color)\s*[:=]',bare,re.I):e('hex colour')
    for c in re.findall(r'class="([^"]*)"',h):
        for x in c.split():
            if x not in CLS and not x.startswith('language-'):e(f'class "{x}" is not in spec.md')
    if not proj and not re.match(r'\s*<p class="key">',h):e('must start with <p class="key">')
    hs=h2s(h)
    if len(hs)<3:e(f'only {len(hs)} h2 sections')
    for m in re.finditer(r'<figure class="(dg|ch)[^"]*"([^>]*)>(.*?)</figure>',h,re.S):
        k,attrs,body=m.groups();t=re.search(r'data-type="([^"]+)"',attrs)
        if not t or t.group(1) not in(DG if k=='dg' else CH):e(f'figure.{k} with bad data-type {t and t.group(1)}')
        if not re.search(r'<pre>.*?</pre>',body,re.S):e(f'figure.{k} without <pre> source')
        if '<figcaption>' not in body:e(f'figure.{k} without figcaption')
        if k=='dg':
            src=html.unescape(re.search(r'<pre>(.*?)</pre>',body,re.S).group(1)) if '<pre>' in body else ''
            if re.search(r'<[a-z]',src):e('diagram source holds HTML tags (escape < as &lt;)')
    for v in re.findall(r'data-viz="([^"]+)"',h):
        if v not in VIZ:e(f'unknown widget {v}')
    for t in re.findall(r'data-topic="([^"]+)"',h):
        if t not in TOP:e(f'link to unknown topic {t}')
    for p in re.findall(r'data-proj="([^"]+)"',h):
        if p not in PROJ:e(f'link to unknown project {p}')
    for svg in re.findall(r'<svg\b.*?</svg>',h,re.S):
        if re.search(r'(fill|stroke)="(?!none)',svg):e('svg with a literal fill or stroke')
    if not proj:
        q=len(re.findall(r'<details class="quiz">',h))
        if q and q<8:e(f'{q} quiz items, want 10')
    return hs

def check_questions(tid,Q,nsec,errs):
    e=lambda m:errs.append(f'questions/{tid}.json: {m}')
    if not isinstance(Q,list):return e('not a list')
    ids=set()
    for i,q in enumerate(Q):
        w=lambda m:e(f'#{i} {q.get("id","?")}: {m}')
        for k in('id','q','kind','level','short','long'):
            if not str(q.get(k,'')).strip():w(f'missing {k}')
        if q.get('id') in ids:w('duplicate id')
        ids.add(q.get('id'))
        if not str(q.get('id','')).startswith(tid+'-'):w(f'id must start with {tid}-')
        if q.get('kind') not in KINDS:w(f'kind {q.get("kind")}')
        if q.get('level') not in LEVELS:w(f'level {q.get("level")}')
        s=q.get('sec')
        if s is not None and nsec and not(isinstance(s,int) and 0<=s<nsec):w(f'sec {s} outside 0..{nsec-1}')
        for src in q.get('sources',[]):
            if not re.match(r'https?://',src.get('url','')):w('source without url')
            if src.get('reported') and not src.get('company'):w('reported without company')
        if re.search(r'<script|\son\w+=',q.get('long','')):w('script in answer')
    return Q

# Codex draft text -> a short page and its questions, until notes/<id>.html exists
def draft_page(t,d):
    E=html.escape;dg=d.get('diagram',{})
    clean=lambda x:x.replace('->','→').replace(':',' ').strip()
    flow=' -> '.join(clean(x) for x in dg.get('steps',[]))
    # a branch leaves the last step: {label, steps}
    for br in dg.get('branches',[]):
        st=[clean(x) for x in br.get('steps',[])];root=clean(dg['steps'][-1]) if dg.get('steps') else ''
        if st:flow+=('\n' if flow else '')+(f'{root} -> ' if root else '')+' -> '.join(st[:1])+(f': {clean(br["label"])}' if br.get('label') and root else '')+('\n'+' -> '.join(st) if len(st)>1 else '')
    p=f'<h2>In one minute</h2>\n<p>{E(d.get("intro",""))}</p>\n'
    if d.get('example'):p+=f'<div class="ex"><b>Example</b> {E(d["example"])}</div>\n'
    if flow:p+=f'<figure class="dg" data-type="flow"><pre>{E(flow)}</pre><figcaption>{E(dg.get("title",""))}</figcaption></figure>\n'
    sn=d.get('snippet')
    if sn:lang={'python':'py','sql':'sql','javascript':'js','typescript':'ts','yaml':'yaml','bash':'sh','shell':'sh'}.get(sn.get('language','').lower(),'txt');p+=f'<h2>Hands-on</h2>\n<pre><code class="{lang}">{E(sn.get("code",""))}</code></pre>\n'
    if d.get('mistake'):p+=f'<h2>Pitfalls</h2>\n<div class="trap"><b>Pitfall</b> {E(d["mistake"])}</div>\n'
    return p
def draft_questions(tid,d):
    out=[]
    for i,q in enumerate(d.get('questions',[]),1):
        s=q.get('source');a=html.escape(q.get('answer',''))
        out.append({'id':f'{tid}-d{i}','q':q['prompt'],'kind':'concept','level':'mid','sec':None,'short':q.get('answer',''),'long':f'<p>{a}</p>',
                    'followups':[],'mistakes':[],'sources':[{'label':s.get('label',''),'url':s['url'],'company':'','year':None,'reported':False}] if s and s.get('url') else [],'freq':1 if s else 0})
    return out

def load(tid,errs):
    t=TOP[tid];np=os.path.join(R,'notes',tid+'.html');qp=os.path.join(R,'questions',tid+'.json')
    if os.path.exists(np):h=rd(np);draft=False
    elif tid in DRAFT:h=draft_page(t,DRAFT[tid]);draft=True
    else:h=None;draft=False
    hs=check_page(f'notes/{tid}.html',h,errs) if h and not draft else (h2s(h) if h else [])
    if os.path.exists(qp):
        try:Q=check_questions(tid,json.load(open(qp,encoding='utf8')),len(hs),errs)
        except json.JSONDecodeError as x:errs.append(f'questions/{tid}.json: {x}');Q=[]
    else:Q=draft_questions(tid,DRAFT[tid]) if tid in DRAFT else []
    if h and not draft and len(Q)<8:errs.append(f'questions/{tid}.json: {len(Q)} questions, want 8 to 15')
    return h,hs,Q,draft

def build():
    errs=[];shutil.rmtree(OUT,ignore_errors=True)
    for d in('notes','projects','q'):os.makedirs(os.path.join(OUT,d))
    stubs=[];full={};heads={}
    for tid,t in TOP.items():
        h,hs,Q,draft=load(tid,errs)
        if h is not None:
            open(os.path.join(OUT,'notes',tid+'.html'),'w',encoding='utf8').write(h)
            t['page']={'secs':hs,'min':max(1,round(words(h)/200)),'kb':round(len(h.encode())/1024),'draft':draft}
            heads[tid]=hs+[html.unescape(re.sub(r'<[^>]+>','',x)).strip() for x in re.findall(r'<h3\b[^>]*>(.*?)</h3>',h,re.S)]
        full.setdefault(t['subject'],[]).extend(Q)
        for q in Q:
            co=sorted({s['company'] for s in q.get('sources',[]) if s.get('reported') and s.get('company')})
            stubs.append({'id':q['id'],'t':tid,'q':q['q'],'k':q['kind'],'l':q['level'],'f':q.get('freq',0),'s':q.get('sec'),**({'co':co} if co else {})})
    for pid in PROJ:
        pp=os.path.join(R,'projects',pid+'.html')
        if os.path.exists(pp):
            h=rd(pp);hs=check_page(f'projects/{pid}.html',h,errs,proj=True)
            open(os.path.join(OUT,'projects',pid+'.html'),'w',encoding='utf8').write(h);PROJ[pid]['page']={'secs':hs,'min':max(1,round(words(h)/200))}
    for s,Q in full.items():json.dump(Q,open(os.path.join(OUT,'q',s+'.json'),'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
    # outline with page facts (TOP holds copies: write them back into the tree)
    for s in C['subjects']:
        for x in s['sections']:x['topics']=[{k:v for k,v in TOP[t['id']].items() if k not in('subject','section')} for t in x['topics']]
    idx={'version':2,'subjects':C['subjects'],'projects':list(PROJ.values()),'q':stubs,'heads':heads}
    json.dump(idx,open(os.path.join(OUT,'index.json'),'w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
    return idx,errs

if __name__=='__main__':
    if len(sys.argv)>2 and sys.argv[1]=='--check':
        errs=[]
        for tid in sys.argv[2:]:
            if tid in PROJ:
                p=os.path.join(R,'projects',tid+'.html');check_page(f'projects/{tid}.html',rd(p),errs,proj=True) if os.path.exists(p) else errs.append(f'no projects/{tid}.html')
            elif tid not in TOP:errs.append(f'unknown topic {tid}')
            elif not os.path.exists(os.path.join(R,'notes',tid+'.html')):errs.append(f'no notes/{tid}.html')
            else:
                h,hs,Q,_=load(tid,errs);print(tid,f'{len(h.encode())//1024} KB',len(hs),'sections',len(Q),'questions')
        print('\n'.join(errs) or 'ok');sys.exit(1 if errs else 0)
    idx,errs=build()
    n=sum(1 for s in idx['subjects'] for x in s['sections'] for t in x['topics'] if t.get('page') and not t['page']['draft'])
    print(f'iv: {n} topic pages, {len(idx["q"])} questions, index {os.path.getsize(os.path.join(OUT,"index.json"))//1024} KB')
    if errs:print('\n'.join(errs));sys.exit(1)
