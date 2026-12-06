import json
from generer import client, generer
P="tinker://9aac99ec-1e11-5bbb-b6c6-cb7e3385c8b3:train:0/sampler_weights/000024"
meta=json.load(open("test_meta.json"))
cas=[(m["messages"][1]["content"],m["messages"][2]["content"]) for m in meta[:4]]
cas.append(("Niche: smart girl\nTopic: habits of women who are quietly well-read and cultured\nFormat: habits\nSlides: 7",None))
cas.append(("Niche: clean girl lifestyle\nTopic: small morning rituals that make you feel put together\nFormat: routine\nSlides: 7",None))
L,B=client(P),client("base")
out=[]
for u,ref in cas:
    lines=dict(l.split(": ",1) for l in u.split("\n"))
    args=(lines["Niche"],lines["Topic"],lines["Format"],int(lines["Slides"]))
    out.append({"brief":u,"original":ref,"lora":generer(L,*args,k=2),"base":generer(B,*args)[0]})
json.dump(out,open("comparaison.json","w"),indent=1,ensure_ascii=False)
