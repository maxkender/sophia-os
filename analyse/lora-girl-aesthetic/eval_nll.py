import json, tinker, numpy as np
from tinker_cookbook import renderers
from tinker_cookbook.tokenizer_utils import get_tokenizer
MODEL="moonshotai/Kimi-K2.6"; R="kimi_k26_disable_thinking"
tok=get_tokenizer(MODEL); rd=renderers.get_renderer(R,tok)
rows=[json.loads(l) for l in open("test.jsonl")]
sc=tinker.ServiceClient()
P="tinker://9aac99ec-1e11-5bbb-b6c6-cb7e3385c8b3:train:0/sampler_weights/"
cands={"base":sc.create_sampling_client(base_model=MODEL)}
for n in ["000024","000048","final"]: cands[n]=sc.create_sampling_client(model_path=P+n)
for name,c in cands.items():
    tot=0;nt=0;futs=[]
    for r in rows:
        prompt=rd.build_generation_prompt(r["messages"][:2]).to_ints()
        full=rd.build_supervised_example(r["messages"])[0].to_ints()
        futs.append((len(prompt),c.compute_logprobs(tinker.ModelInput.from_ints(full))))
    for lp0,f in futs:
        lp=f.result()[lp0:]; lp=[x for x in lp if x is not None]; tot-=sum(lp); nt+=len(lp)
    print(name, "test NLL/token", round(tot/nt,3))
