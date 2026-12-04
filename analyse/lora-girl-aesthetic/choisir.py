import json
d=json.load(open("dix.json"))
pick={0:2,1:0,2:1,3:0,4:1,5:2,6:2,7:0,8:1,9:2}
fix={7:[("1.4 billion speakers.","Over a billion speakers."),("Spoken across Europe, Brazil, and parts of Africa.","Spoken in Portugal, Brazil, and parts of Africa.")],
     9:[(" to regulate cortisol / levels to lower cravings."," to calm your body.").__class__ and ("and regulate cortisol\nlevels to lower cravings.","and calm your body."),
        ("\n\nthis can reduce\ndepression and anxiety.",""),
        ("\n\nthis can prevent\nheadaches, fatigue,\nirritability, and difficulty\nconcentrating.",""),
        ("this can lower cortisol,\nimprove sleep, and\nbenefit heart health.","morning light helps\nyour sleep rhythm."),
        ("this can relax tense\nmuscles and lower\ncortisol levels.","warmth helps tense\nmuscles relax.")]}
notes={7:"corrigé : Mandarin « 1.4 billion speakers » (faux, ~1,1 milliard) → « Over a billion » ; portugais « across Europe » → « in Portugal ».",
       9:"retiré les promesses santé (« lower cravings », « reduce depression and anxiety », « heart health », « prevent headaches »).",
       6:"version gardée sans tactiques de manipulation (la v2 avait le « door-in-the-face »).",
       3:"à relire : l'item « protein at every meal » touche à l'alimentation (garde-fou du label) — à remplacer si besoin."}
md=["# 10 slideshows smart_girl écrits par le LoRA (04/12/2026)\n","Checkpoint `000024`. 3 versions générées par sujet, la meilleure gardée (toutes dans `dix-brut.json`). Aucune appli citée : la slide Sophia reste à ajouter.\n"]
for i,x in enumerate(d):
    t=x["versions"][pick[i]]
    for a,b in fix.get(i,[]):
        assert a in t,(i,a); t=t.replace(a,b)
    md.append(f"\n## {i+1}. `{x['schema']}`\n")
    if i in notes: md.append(f"> {notes[i]}\n")
    md.append("\n```\n"+t.strip()+"\n```\n")
open("dix-smart-girl.md","w").write("\n".join(md))
