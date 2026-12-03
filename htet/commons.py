# Cover images for Revise pages, from Wikimedia Commons (openly licensed only).
#   python3 -I commons.py find "query" [n]          -> candidates: title | size | licence | author
#   python3 -I commons.py get "File title" <name> [top]  -> public/revise/img/<name>.webp (1200x420 banner, <=130 KB) and prints the cover <figure>
#   python3 -I commons.py pic "File title" <name>        -> inline photo (whole picture, <=720x540, <=70 KB) and prints a <figure class="photo">
# top = where the banner crop starts, 0..1 of the spare height (default .5 = centre).
import sys,json,re,os,subprocess,tempfile,time,urllib.request,urllib.parse,urllib.error
def get(u):  # Commons answers 429 when several people search at once: wait and retry
    for k in range(6):
        try:return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'htet-notes/1.0'})).read()
        except urllib.error.HTTPError as e:
            if e.code!=429 or k==5:raise
            time.sleep(5*2**k)
OK=re.compile(r'^(CC0|Public domain|PD|CC BY(-SA)? [0-9.]+)',re.I)
def api(**k):
    u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',format='json',prop='imageinfo',iiprop='url|size|extmetadata',iiurlwidth=1280,**k))
    return json.loads(get(u)).get('query',{}).get('pages',{}).values()
meta=lambda i,k:re.sub(r'<[^>]+>|\s+',' ',i['extmetadata'].get(k,{}).get('value','')).strip()
if sys.argv[1]=='find':
    for p in sorted(api(generator='search',gsrsearch='filetype:bitmap '+sys.argv[2],gsrnamespace=6,gsrlimit=sys.argv[3] if len(sys.argv)>3 else 10),key=lambda p:p['index']):
        i=p['imageinfo'][0];print(p['title'][5:],'|',i['width'],'x',i['height'],'|',meta(i,'LicenseShortName'),'|',meta(i,'Artist')[:50])
else:
    t,name=sys.argv[2],sys.argv[3];top=float(sys.argv[4]) if len(sys.argv)>4 else .5
    p=next(iter(api(titles='File:'+t.removeprefix('File:'))));i=p['imageinfo'][0];lic=meta(i,'LicenseShortName');who=meta(i,'Artist')[:60] or 'Unknown'
    assert OK.match(lic),'not an open licence: '+lic
    src=tempfile.mktemp(suffix='.img');open(src,'wb').write(get(i['thumburl']))
    w,h=(i['thumbwidth'],i['thumbheight']) if i['thumbwidth']<=i['width'] else (i['width'],i['height']);  # small originals come back unscaled
    out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','revise','img',name+'.webp')
    pic=sys.argv[1]=='pic'
    if pic:  # inline photo: whole picture, 720 wide or 540 tall at most, <=70 KB
        ow,oh=(720,round(h*720/w)) if h*720/w<=540 else (round(w*540/h),540);ow,oh=min(ow,w),min(oh,h);args=['-resize',str(ow),str(oh)];cap=70_000
    else:
        ch=min(h,round(w*420/1200));y=round((h-ch)*top);args=['-crop','0',str(y),str(w),str(ch),'-resize','1200','0'];cap=130_000
    for q in(60,50,40,32,25):
        subprocess.run(['cwebp','-quiet',*args,'-q',str(q),src,'-o',out],check=True)
        if os.path.getsize(out)<=cap:break
    os.remove(src);page='https://commons.wikimedia.org/wiki/'+urllib.parse.quote(p['title'].replace(' ','_'))
    print(f'{os.path.getsize(out)//1000} KB  {out}')
    credit=f'Photo: <a href="{page}" target="_blank" rel="noopener">{who}, {lic}, Wikimedia Commons</a>'
    if pic:print(f'<figure class="photo"><img src="revise/img/{name}.webp" alt="DESCRIBE" loading="lazy" width="{ow}" height="{oh}"><figcaption><b>FACT.</b> CAPTION. {credit}</figcaption></figure>');sys.exit()
    print(f'<figure class="cover"><img src="revise/img/{name}.webp" alt="DESCRIBE" loading="lazy"><figcaption>CAPTION. Photo: <a href="{page}" target="_blank" rel="noopener">{who}, {lic}, Wikimedia Commons</a></figcaption></figure>')
