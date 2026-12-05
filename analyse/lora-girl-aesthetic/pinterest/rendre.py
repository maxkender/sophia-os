import json, io, re, urllib.request, os, concurrent.futures as cf
from PIL import Image, ImageDraw, ImageFont, ImageEnhance
F="/home/user/sophia-os/pods/atala/polices/TikTokSans-Regular.ttf"
pins={p["id"]:p for v in json.load(open("pins.json")).values() for p in v}
dix=json.load(open("/home/user/sophia-os/analyse/lora-girl-aesthetic/dix-brut.json"))
pick={0:2,1:0,2:1,3:0,4:1,5:2,6:1,7:0,8:1,9:2}
IM={0:"s1-3 s1-17 s1-12 s1-18 s1-31 s1-14 s1-0",1:"s2-0 s8-8 s1-13 s2-12 s2-21 s10-24 s9-29 s3-37",
2:"s3-5 s3-24 s3-45 s3-9 s3-26 s3-21 s3-13 s3-60",3:"s4-20 s4-41 s1-38 s4-35 s4-31 s4-40 s4-36",
4:"s5-2 s5-9 s5-17 s5-36 s5-26 s5-43 s5-48",5:"s6-0 s6-11 s6-8 s6-36 s6-41 s6-44 s6-46 s6-56",
6:"s7-6 s7-3 s7-13 s7-11 s7-24 s7-19 s7-17",7:"s8-3 s8-25 s8-11 s8-1 s8-15 s8-40 s8-0",
8:"s9-6 s9-0 s9-4 s9-28 s9-19 s9-41 s9-21",9:"s10-16 s10-20 s10-12 s1-43 s10-3 s10-24 s10-4 s10-54"}
def slides(t): return [m.strip() for m in re.split(r"Slide \d+:\s*\n",t) if m.strip()]
cache={}
def photo(pid):
    if pid not in cache:
        cache[pid]=Image.open(io.BytesIO(urllib.request.urlopen(pins[pid]["orig"],timeout=60).read())).convert("RGB")
    im=cache[pid]; W,H=1080,1920; r=max(W/im.width,H/im.height)
    im=im.resize((round(im.width*r),round(im.height*r)),Image.LANCZOS)
    x,y=(im.width-W)//2,(im.height-H)//2; return ImageEnhance.Brightness(im.crop((x,y,x+W,y+H))).enhance(0.88)
def wrap(d,txt,font,maxw):
    out=[]
    for para in txt.split("\n"):
        if not para.strip(): out.append(""); continue
        cur=""
        for w in para.split():
            t=(cur+" "+w).strip()
            if d.textlength(t,font=font)<=maxw or not cur: cur=t
            else: out.append(cur); cur=w
        out.append(cur)
    return out
def rendre(img,txt,hook):
    txt=re.sub(r"[\U0001F000-\U0001FFFF\u2600-\u27BF\uFE0F]","",txt).rstrip()
    d=ImageDraw.Draw(img); size=78 if hook else 54
    while True:
        f=ImageFont.truetype(F,size); lines=wrap(d,txt,f,880); lh=int(size*1.25)
        if len(lines)*lh<1300 or size<=30: break
        size-=3
    y=(1920-len(lines)*lh)//2 - (120 if hook else 60)
    for l in lines:
        w=d.textlength(l,font=f); d.text(((1080-w)/2,y),l,font=f,fill="white",stroke_width=max(3,size//14),stroke_fill="black"); y+=lh
    return img
def deck(i):
    t=slides(dix[i]["versions"][pick[i]]); ids=IM[i].split(); assert len(t)==len(ids),(i,len(t),len(ids))
    os.makedirs(f"sortie/{i+1:02d}",exist_ok=True)
    for k,(tx,pid) in enumerate(zip(t,ids)):
        rendre(photo(pid),tx,k==0).save(f"sortie/{i+1:02d}/{k+1}.jpg",quality=90)
    return i,[{"slide":k+1,"pin":pins[p]["pin"],"image":pins[p]["orig"]} for k,p in enumerate(ids)]
with cf.ThreadPoolExecutor(5) as ex: prov=dict(ex.map(deck,range(10)))
json.dump(prov,open("sortie/provenance.json","w"),indent=1)
# planches de contrôle
for i in range(10):
    fs=sorted(os.listdir(f"sortie/{i+1:02d}"),key=lambda f:int(f.split(".")[0]))
    P=Image.new("RGB",(270*len(fs),480),"white")
    for k,f in enumerate(fs): P.paste(Image.open(f"sortie/{i+1:02d}/{f}").resize((270,480)),(270*k,0))
    P.save(f"sortie/apercu_{i+1:02d}.jpg",quality=85)
print("ok")
