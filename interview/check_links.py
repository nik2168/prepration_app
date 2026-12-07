"""Checks every source link in interview lessons, question banks and project pages.
Run: python3 -I interview/check_links.py [topic ids ...]   (no ids: everything)
Dead (404, 410, DNS or connection failure) -> listed and exit 1. Sites that refuse robots (401, 403, 429, 999) are listed as
"blocked" and do not fail the run: open those by hand once."""
import json,os,re,sys,glob,html,urllib.request,urllib.error,ssl,socket
from concurrent.futures import ThreadPoolExecutor
R=os.path.dirname(os.path.abspath(__file__));ids=set(sys.argv[1:])
want=lambda p:not ids or os.path.splitext(os.path.basename(p))[0] in ids
urls={}
for p in glob.glob(os.path.join(R,'notes','*.html'))+glob.glob(os.path.join(R,'projects','*.html')):
    if want(p):
        for u in re.findall(r'href="(https?://[^"]+)"',open(p,encoding='utf8').read()):urls.setdefault(html.unescape(u),set()).add(os.path.basename(p))
for p in glob.glob(os.path.join(R,'questions','*.json')):
    if want(p):
        for q in json.load(open(p,encoding='utf8')):
            for s in q.get('sources',[]):urls.setdefault(s.get('url',''),set()).add(os.path.basename(p))
            for u in re.findall(r'href="(https?://[^"]+)"',q.get('long','')):urls.setdefault(html.unescape(u),set()).add(os.path.basename(p))
urls.pop('',None)
CTX=ssl.create_default_context();UA={'User-Agent':'Mozilla/5.0 (compatible; study-app link check)','Accept':'text/html,*/*'}
def check(u):
    for method in('HEAD','GET'):
        try:
            with urllib.request.urlopen(urllib.request.Request(u,headers=UA,method=method),timeout=20,context=CTX) as r:return u,r.status
        except urllib.error.HTTPError as e:
            if method=='HEAD' and e.code in(403,404,405,429,500,501,503):continue
            return u,e.code
        except(urllib.error.URLError,socket.timeout,ConnectionError,ssl.SSLError) as e:
            if method=='HEAD':continue
            return u,f'error: {getattr(e,"reason",e)}'
    return u,'error'
with ThreadPoolExecutor(16) as ex:res=list(ex.map(check,sorted(urls)))
dead=[(u,s) for u,s in res if isinstance(s,str) or s in(404,410)]
blocked=[(u,s) for u,s in res if isinstance(s,int) and s>=400 and s not in(404,410)]
for u,s in blocked:print('blocked',s,u,'in',', '.join(sorted(urls[u])))
for u,s in dead:print('DEAD',s,u,'in',', '.join(sorted(urls[u])))
print(f'{len(res)} links: {len(res)-len(dead)-len(blocked)} ok, {len(blocked)} blocked, {len(dead)} dead')
sys.exit(1 if dead else 0)
