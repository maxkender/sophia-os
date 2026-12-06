import json, re, random
d=json.load(open("top400.json"))
NICHE={"smart_girl":"smart girl","beau_smart_girl":"smart girl glow-up (brain + beauty)","clean_girl_run":"clean girl lifestyle",
 "classic_study":"study girl","clean_study":"clean girl study","classic_girl_run":"that girl wellness","asia_girl":"soft girl lifestyle",
 "cozy_girl":"cozy girl","Inspo girly":"girly inspo"}
SYSTEM=("You write the on-screen text of viral English TikTok photo slideshows for the smart girl / clean girl / that girl aesthetic. "
 "Output only the slides, as 'Slide 1:', 'Slide 2:', ... each followed by its exact on-screen text with line breaks where they appear on the slide.")
def clean(s): return re.sub(r"\s*\b[\w-]+\.ai\b","",s).strip()
rows=[]
for x in d:
    slides=[clean(s) for s in x["slides"] if clean(s)]
    user=f"Niche: {NICHE.get(x['label'],x['label'])}\nTopic: {x['topic']}\nFormat: {x['format']}\nSlides: {len(slides)}"
    ans="\n\n".join(f"Slide {i+1}:\n{s}" for i,s in enumerate(slides))
    rows.append({"messages":[{"role":"system","content":SYSTEM},{"role":"user","content":user},{"role":"assistant","content":ans}],"_vues":x["vues"],"_id":x["id"]})
random.seed(7); random.shuffle(rows)
test,train=rows[:20],rows[20:]
for name,rs in (("train.jsonl",train),("test.jsonl",test)):
    with open(name,"w") as f:
        for r in rs: f.write(json.dumps({"messages":r["messages"]},ensure_ascii=False)+"\n")
json.dump(test,open("test_meta.json","w"),ensure_ascii=False,indent=1)
print(len(train),len(test)); print(train[0]["messages"][1]["content"]); print(train[0]["messages"][2]["content"][:500])
