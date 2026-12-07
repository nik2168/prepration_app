"""Compare two screenshot folders from test/htet_smoke.py. Run: uv run --with pillow python test/shot_diff.py <old dir> <new dir>
Prints each screenshot that differs (size change or share of changed pixels) and exits 1 if any do."""
import sys,os
from PIL import Image,ImageChops
A,B=sys.argv[1],sys.argv[2];bad=[]
for n in sorted(os.listdir(A)):
    if not n.endswith('.png'):continue
    if not os.path.exists(os.path.join(B,n)):bad.append((n,'missing'));continue
    x,y=Image.open(os.path.join(A,n)).convert('RGB'),Image.open(os.path.join(B,n)).convert('RGB')
    if x.size!=y.size:bad.append((n,f'size {x.size} -> {y.size}'));continue
    px=ImageChops.difference(x,y).convert('L').point(lambda v:255 if v>16 else 0).histogram()[255]
    if px:bad.append((n,f'{px} px ({100*px/(x.size[0]*x.size[1]):.3f}%)'))
for n,why in bad:print('DIFF',n,why)
print('compared',len([n for n in os.listdir(A) if n.endswith('.png')]),'differ',len(bad))
sys.exit(1 if bad else 0)
