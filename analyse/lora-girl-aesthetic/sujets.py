import json, re, urllib.request, concurrent.futures as cf
d=json.load(open("propres.json"))
# drop slides that open with a competitor app name
for x in d:
    x["slides"]=[s for s in x["slides"] if not re.match(r"\s*(elqo|unscroll|kodi|bycat|actualize|unswipe|fathomly|kaja)\b",s,re.I)]
d=[x for x in d if len(x["slides"])>=3][:400]
URL="https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent"
def lot(chunk):
    items="\n\n".join(f"#{i}\n"+" | ".join(s.replace("\n"," ") for s in x["slides"])[:1200] for i,x in chunk)
    prompt=("For each TikTok slideshow below, write the short brief a content manager would give a writer to get this post: "
      "the topic in 4 to 12 words, lowercase, no quotes, without copying the hook word for word (e.g. 'hobbies that make a woman smarter', "
      "'5 vocabulary words with pronunciation and example'). Also give the format in one or two words "
      "(list, vocabulary, tips, theories, habits, quotes, facts, routine, other). Return JSON: [{\"i\":int,\"topic\":str,\"format\":str}].\n\n"+items)
    body={"contents":[{"parts":[{"text":prompt}]}],"generationConfig":{"responseMimeType":"application/json","temperature":0.2}}
    req=urllib.request.Request(URL,data=json.dumps(body).encode(),headers={"Content-Type":"application/json","x-goog-api-key":"dummy"})
    r=json.load(urllib.request.urlopen(req,timeout=300))
    return json.loads(r["candidates"][0]["content"]["parts"][0]["text"])
chunks=[list(enumerate(d))[i:i+40] for i in range(0,len(d),40)]
res={}
with cf.ThreadPoolExecutor(5) as ex:
    for out in ex.map(lot,chunks):
        for o in out: res[o["i"]]=o
for i,x in enumerate(d):
    x["topic"]=res.get(i,{}).get("topic"); x["format"]=res.get(i,{}).get("format")
print("sans sujet:",sum(1 for x in d if not x["topic"]))
json.dump(d,open("top400.json","w"),indent=1,ensure_ascii=False)
for x in d[:8]: print(x["vues"],x["format"],"|",x["topic"],"|",x["slides"][0][:60].replace("\n"," "))
