"""Read an official BSEH key PDF (one page per set) into {"A": [[2], [2,4], ...], ...}. Run: uv run --with pymupdf python -I setkeys.py <key.pdf>"""
import sys,re,json,pymupdf
def read(f):
    out={}
    for p in pymupdf.open(f):
        t=re.sub(r'[\[\]]','',p.get_text());s=re.search(r'Set\s*:?\s*([A-D])\b',t)
        if not s:continue
        # rows "001 2", "002 2 & 4"; "*" or words = mark to all
        k={int(a):b.strip() for a,b in re.findall(r'(?m)^\s*(\d{3})\s*\n?\s*([1-4](?:\s*(?:&|,|or|/)\s*[1-4])*|\*+|[A-Za-z][^\n]*)\s*$',t)}
        assert sorted(k)==list(range(1,151)),(s[1],sorted(set(range(1,151))-set(k)))
        out[s[1]]=[sorted(map(int,re.findall('[1-4]',k[n]))) or '*' for n in range(1,151)]
    return out
if __name__=='__main__':print(json.dumps(read(sys.argv[1])))
