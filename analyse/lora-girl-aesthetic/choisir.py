# Met dans dix-smart-girl.md la version retenue de chaque sujet, texte brut du LoRA, sans retouche.
import json
d=json.load(open("dix-brut.json"))
pick={0:2,1:0,2:1,3:0,4:1,5:2,6:1,7:0,8:1,9:2}
md=["# 10 slideshows smart_girl écrits par le LoRA (04/12/2026)\n","Checkpoint `000024`. Texte brut du LoRA, sans retouche. 3 versions par sujet dans `dix-brut.json`.\n"]
for i,x in enumerate(d):
    md.append(f"\n## {i+1}. `{x['schema']}`\n\n```\n"+x["versions"][pick[i]].strip()+"\n```\n")
open("dix-smart-girl.md","w").write("\n".join(md))
