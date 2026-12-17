import sys,json
from PIL import Image, ImageFilter, ImageDraw
import numpy as np
src,out,shp=sys.argv[1],sys.argv[2],json.loads(open(sys.argv[3]).read())
img=Image.open(src).convert('RGB'); a=np.asarray(img).astype(float); H,W=a.shape[:2]
Lum=0.299*a[...,0]+0.587*a[...,1]+0.114*a[...,2]
bgc={}
def bgf(k):
    if k not in bgc: bgc[k]=np.asarray(img.convert('L').filter(ImageFilter.MedianFilter(k))).astype(float)
    return bgc[k]
def tube(A,B,hw):
    A=np.array(A,float);B=np.array(B,float); d=(B-A)/np.linalg.norm(B-A); n=np.array([-d[1],d[0]])
    return [tuple(A+hw*n),tuple(B+hw*n),tuple(B-hw*n),tuple(A-hw*n)]
M=np.zeros((H,W),bool); ZONE=np.zeros((H,W),bool)
for s in shp:
    p=Image.new('L',(W,H),0); d=ImageDraw.Draw(p)
    if 'box' in s: x,y,w,h=s['box']; d.rectangle([x,y,x+w-1,y+h-1],fill=1)
    elif 'tube' in s: d.polygon(tube(*s['tube']),fill=1)
    else: d.polygon([tuple(q) for q in s['poly']],fill=1)
    pm=np.asarray(p).astype(bool); ZONE|=pm
    mode=s.get('mode','sombres'); t=s.get('s',25); g=bgf(s.get('k',31))
    if mode=='tout': m=pm
    elif mode=='rouge': m=pm&((a[...,0]-a[...,1])>t)
    elif mode=='sombres': m=pm&(Lum<g-t)
    else: m=pm&(Lum>g+t)
    if 'bleu' in s: m&=~((a[...,2]-a[...,0])>s['bleu'])
    M|=m
def dil(m,k):
    for _ in range(k):
        n=m.copy(); n[1:]|=m[:-1]; n[:-1]|=m[1:]; n[:,1:]|=m[:,:-1]; n[:,:-1]|=m[:,1:]; m=n
    return m
M=dil(M,3)&dil(ZONE,2)
d=a.copy(); mk=M.copy(); known=~mk
ker=[(dj,di,1/(1+abs(di)+abs(dj))) for dj in range(-2,3) for di in range(-2,3) if (di,dj)!=(0,0)]
for t in range(500):
    if not mk.any(): break
    acc=np.zeros_like(d); n=np.zeros((H,W))
    for dj,di,p in ker:
        sk=np.roll(np.roll(known,dj,0),di,1); sd=np.roll(np.roll(d,dj,0),di,1)
        acc+=sd*(sk[...,None]*p); n+=sk*p
    upd=mk&(n>0)
    if not upd.any(): break
    d[upd]=acc[upd]/n[upd][:,None]; mk&=~upd; known|=upd
for _ in range(2):
    sm=d.copy(); sm[1:-1,1:-1]=sum(np.roll(np.roll(d,j,0),i,1) for j in (-1,0,1) for i in (-1,0,1))[1:-1,1:-1]/9; d[M]=sm[M]
Image.fromarray(np.clip(d,0,255).astype(np.uint8)).save(out)
