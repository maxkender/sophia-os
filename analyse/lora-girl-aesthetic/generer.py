# Usage: python3 generer.py <sampler_path|base> "<niche>" "<topic>" "<format>" <n_slides> [n_samples]
import sys, tinker
from tinker_cookbook import renderers
from tinker_cookbook.tokenizer_utils import get_tokenizer
MODEL="moonshotai/Kimi-K2.6"; R="kimi_k26_disable_thinking"
SYSTEM=("You write the on-screen text of viral English TikTok photo slideshows for the smart girl / clean girl / that girl aesthetic. "
 "Output only the slides, as 'Slide 1:', 'Slide 2:', ... each followed by its exact on-screen text with line breaks where they appear on the slide.")
def client(path):
    sc=tinker.ServiceClient()
    return sc.create_sampling_client(base_model=MODEL) if path=="base" else sc.create_sampling_client(model_path=path)
def generer(sc,niche,topic,fmt,n,k=1,temp=0.9):
    tok=get_tokenizer(MODEL); rd=renderers.get_renderer(R,tok)
    msgs=[{"role":"system","content":SYSTEM},{"role":"user","content":f"Niche: {niche}\nTopic: {topic}\nFormat: {fmt}\nSlides: {n}"}]
    p=rd.build_generation_prompt(msgs)
    res=sc.sample(prompt=p,num_samples=k,sampling_params=tinker.SamplingParams(max_tokens=1500,temperature=temp,stop=rd.get_stop_sequences())).result()
    return [rd.parse_response(s.tokens)[0]["content"] for s in res.sequences]
if __name__=="__main__":
    a=sys.argv[1:]
    for t in generer(client(a[0]),a[1],a[2],a[3],int(a[4]),int(a[5]) if len(a)>5 else 1): print(t,"\n=====")
