import json, sys, time, urllib.request, urllib.parse, hashlib, io, concurrent.futures as cf
from PIL import Image, ImageDraw, ImageFont
API="https://api.apify.com/v2"
def call(url, body=None):
    req=urllib.request.Request(url, data=json.dumps(body).encode() if body is not None else None, headers={"content-type":"application/json"}, method="POST" if body is not None else "GET")
    return json.load(urllib.request.urlopen(req, timeout=120))
def chercher(q, n=50):
    run=call(f"{API}/acts/epctex~pinterest-scraper/runs",{"startUrls":["https://www.pinterest.com/search/pins/?q="+urllib.parse.quote(q)],"maxItems":n,"endPage":2,"getDetails":False})["data"]
    t=time.time()
    while run["status"] in ("READY","RUNNING"):
        if time.time()-t>400: raise RuntimeError("timeout "+q)
        time.sleep(6); run=call(f"{API}/actor-runs/{run['id']}")["data"]
    items=call(f"{API}/datasets/{run['defaultDatasetId']}/items?clean=true")
    pins=[]
    for i in items:
        o=(i.get("images") or {}).get("orig")
        if i.get("type")!="pin" or not o or o["width"]<700 or o["height"]<o["width"]*1.05: continue
        if not o["url"].lower().endswith((".jpg",".jpeg",".png",".webp")): continue
        v=(i["images"].get("474x") or o)["url"]
        pins.append({"q":q,"pin":i.get("url") or f"https://www.pinterest.com/pin/{i.get('id')}/","orig":o["url"],"vignette":v,"w":o["width"],"h":o["height"],"desc":((i.get("grid_title") or "")+" "+(i.get("description") or "")).strip()[:120]})
    return pins, run.get("usageTotalUsd",0)
def planche(pins, out, cols=8, W=220):
    H=int(W*1.6); im=Image.new("RGB",(cols*W,((len(pins)+cols-1)//cols)*(H+24)),"white"); d=ImageDraw.Draw(im)
    def get(p):
        try: return Image.open(io.BytesIO(urllib.request.urlopen(p["vignette"],timeout=30).read())).convert("RGB")
        except Exception: return None
    with cf.ThreadPoolExecutor(12) as ex: ims=list(ex.map(get,pins))
    for k,(p,x) in enumerate(zip(pins,ims)):
        cx,cy=(k%cols)*W,(k//cols)*(H+24)
        if x: x.thumbnail((W-4,H)); im.paste(x,(cx+2,cy))
        d.text((cx+4,cy+H+4),p["id"],fill="black",font=ImageFont.load_default(18))
    im.save(out,quality=80)
if __name__=="__main__":
    Q=json.load(open("requetes.json")); tous={}; cout=0
    def go(item):
        k,q=item; return k,q,chercher(q)
    with cf.ThreadPoolExecutor(6) as ex:
        for k,q,(pins,usd) in ex.map(go,[(k,q) for k,qs in Q.items() for q in qs]):
            cout+=usd or 0; tous.setdefault(k,[]).extend(pins)
    for k,pins in tous.items():
        seen=set(); u=[]
        for p in pins:
            if p["orig"] in seen: continue
            seen.add(p["orig"]); p["id"]=f"{k}-{len(u)}"; u.append(p)
        tous[k]=u; planche(u,f"planche_{k}.jpg"); print(k,len(u))
    json.dump(tous,open("pins.json","w"),indent=1); print("cout $",round(cout,3))
