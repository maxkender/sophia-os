import json, re, collections
d=json.load(open("brut.json"))
APPS=r"(elqo|unscroll|kodi|bycat|actualize|unswipe|sophia|fathom|kaja|app\b|apps\b|www\.|\.com|\.app|app store|download|link in bio|nibble|headway|imprint|brainzy|oasis|duolingo|blinkist)"
def clean(t):
    t=t.replace("\r","")
    # remove parentheticals / lines that promote an app or link
    t=re.sub(r"\([^)]*"+APPS+r"[^)]*\)","",t,flags=re.I)
    lines=[l for l in t.split("\n") if not re.search(r"(www\.|\.com\b|\.app\b|link in (my )?bio|app store|download (it|the))",l,re.I)]
    t="\n".join(lines)
    t=re.sub(r"\n{3,}","\n\n",t).strip()
    return t
out=[];seen=set();stats=collections.Counter()
for c in sorted(d["contenus"],key=lambda c:-c["vues_source"]):
    lg=d["langues"].get(c["id"])
    if not lg: stats["no_text"]+=1; continue
    sl=lg.get("slides_base") or lg.get("slides") or []
    sl=sorted([s for s in sl if not s.get("position_sophia")],key=lambda s:s["position"])
    txt=[clean(s.get("texte_overlay") or "") for s in sl]
    # drop a slide that still names an app as the recommendation
    txt=[t for t in txt if t and not re.search(r"\b(app|apps)\b",t,re.I) or (t and re.search(r"\bapps? (that|every|you)\b",t,re.I))]
    nonvide=[t for t in txt if t.strip()]
    if len(nonvide)<3 or sum(len(t) for t in nonvide)<80: stats["trop_court"]+=1; continue
    key=re.sub(r"[^a-z]","",nonvide[0].lower())[:60]
    if key in seen or (c["source_url"] or "") in seen: stats["doublon"]+=1; continue
    seen.add(key); seen.add(c["source_url"] or "")
    out.append({"id":c["id"],"label":d["labels"][c["id"]],"vues":c["vues_source"],"source_url":c["source_url"],"caption":c["titre"],"slides":nonvide})
print(stats,len(out))
json.dump(out,open("propres.json","w"),indent=1,ensure_ascii=False)
top=out[:400]
print("400e:",top[-1]["vues"], collections.Counter(x["label"] for x in top))
