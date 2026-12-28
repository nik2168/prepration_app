"""Read HSSC's Male Constable key PDF (24 pages, 6 booklet sets a page) into work/hssc-key.json: {session: {set: [100 answers]}}.
Run: uv run --with pymupdf python -I police/hssckey.py police/work/dl-key/male-key.pdf"""
import sys,os,re,json,pymupdf
H=os.path.dirname(os.path.abspath(__file__));out={}
SES=[('gd-2021-10-31-1','CMMS\\s*.\\s*S1'),('gd-2021-10-31-2','CMES\\s*.\\s*S2'),('gd-2021-11-01-1','CMMS\\s*.\\s*S3'),('gd-2021-11-01-2','CMES\\s*.\\s*S4'),('gd-2021-11-02-1','CMMS\\s*.\\s*S5'),('gd-2021-11-02-2','CMES\\s*.\\s*S6')]
for i,p in enumerate(pymupdf.open(sys.argv[1])):
    W=p.get_text('words');t=p.get_text()
    sets=re.findall(r'\(Set\s*-?\s*([A-Z]?\d*)\)',t);ses=[s for s,rx in SES if re.search(rx,t)]
    assert len(sets)==6 and len(ses)==1,(i+1,sets,ses)
    hd=[]  # headings: "(Set-X)" can be split over words, so read them from the line text
    for b in p.get_text('dict')['blocks']:
        for l in b.get('lines',[]):
            m=re.search(r'\(Set\s*-?\s*([A-Z]?\d*)\)',''.join(x['text'] for x in l['spans']))
            if m:hd.append((l['bbox'][1],l['bbox'][0],m[1]))
    assert len(hd)==6,(i+1,hd)
    hd.sort();top=sorted(hd[:3],key=lambda h:h[1]);bot=sorted(hd[3:],key=lambda h:h[1]);cut=bot[0][0]-4;rows=[]
    for n in W:
        if re.fullmatch(r'\d{1,3}',n[4]):
            y=(n[1]+n[3])/2;r=[w for w in W if w[0]>n[2] and abs((w[1]+w[3])/2-y)<4]
            if r:
                a=min(r,key=lambda w:w[0])[4]
                if not a.isdigit():rows.append((n[0],y,int(n[4]),a))
    for half,hs in((lambda y:y<cut,top),(lambda y:y>cut,bot)):
        R=sorted(r for r in rows if half(r[1]));g=[]
        for r in R:
            if not g or r[0]-g[-1][-1][0]>25:g.append([r])
            else:g[-1].append(r)
        assert len(g)==6,(i+1,[len(x) for x in g])
        for k in range(3):
            d={n:a for _,_,n,a in g[2*k]+g[2*k+1]};assert sorted(d)==list(range(1,101)),(i+1,hs[k],sorted(set(range(1,101))-set(d)))
            out.setdefault(ses[0],{})[hs[k][2]]=[d[n] for n in range(1,101)]
json.dump(out,open(os.path.join(H,'work/hssc-key.json'),'w'));print({s:list(v) for s,v in out.items()});print('not A-D:',[(s,k,i+1,a) for s,v in out.items() for k,l in v.items() for i,a in enumerate(l) if a not in 'ABCD'])
