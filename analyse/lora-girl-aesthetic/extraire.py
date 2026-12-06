import os, json, re, urllib.request, urllib.parse
BASE="https://mbikecieskoobeizixig.supabase.co/rest/v1/"
K=os.environ["SECRET_KEY_SUPABASE_SOPHIA_OS"]
H={"apikey":K,"Authorization":"Bearer "+K}
def get(path):
    out=[];off=0
    while True:
        req=urllib.request.Request(BASE+path+f"&limit=1000&offset={off}",headers=H)
        d=json.load(urllib.request.urlopen(req)); out+=d
        if len(d)<1000: return out
        off+=1000
SLUGS=['smart-girl','beau-smart-girl','clean-girl-run','clean-study','classic-study','cozy-girl','inspogirly','classic-girl-run','asia-girl']
labels=get("labels?select=id,nom,slug&slug=in.("+",".join(SLUGS)+")")
lab={l["id"]:l["nom"] for l in labels}
cl=get("contenu_labels?select=contenu_id,label_id&label_id=in.("+",".join(lab)+")")
c2l={}
for r in cl: c2l.setdefault(r["contenu_id"],lab[r["label_id"]])
ids=list(c2l)
contenus=[];langs=[]
for i in range(0,len(ids),150):
    lot=",".join(ids[i:i+150])
    contenus+=get(f"contenus?select=id,titre,source_url,vues_source,langue_source,creation_mode&id=in.({lot})&creation_mode=eq.import&langue_source=eq.en&vues_source=not.is.null")
    langs+=get(f"contenu_langues?select=contenu_id,slides,slides_base&langue=eq.en&contenu_id=in.({lot})")
L={x["contenu_id"]:x for x in langs}
json.dump({"contenus":contenus,"langues":L,"labels":c2l},open("brut.json","w"))
print(len(contenus),len(L))
