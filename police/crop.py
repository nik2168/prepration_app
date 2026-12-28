"""Crop a printed figure out of a scan page. Run: uv run --with pillow python -I police/crop.py <paper id> <question> <page> <x0> <y0> <x1> <y1>   [x0 y0 x1 y1 to blank]   (page pixels)
Writes figs/<paper id>_<question>.webp, which the build shows in place of a redrawn figure. Delete the file to go back."""
import os,sys
from PIL import Image,ImageOps
H=os.path.dirname(os.path.abspath(__file__));i,n,p=sys.argv[1:4];b=tuple(map(int,sys.argv[4:8]))
im=Image.open(f'{H}/work/pages/{i}/p{int(p):02d}.png').convert('L')
if len(sys.argv)>8:im.paste(255,tuple(map(int,sys.argv[8:12]))) # optional second box: blank out a QR code
im=im.crop(b);im=ImageOps.autocontrast(im,cutoff=(1,25))
im.thumbnail((720,720));os.makedirs(H+'/figs',exist_ok=True);f=f'{H}/figs/{i}_{n}.webp';im.save(f,quality=55,method=6);print(f,im.size,os.path.getsize(f)//1024,'KB')
