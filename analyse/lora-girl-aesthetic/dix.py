import json, concurrent.futures as cf
from generer import client, generer
P="tinker://9aac99ec-1e11-5bbb-b6c6-cb7e3385c8b3:train:0/sampler_weights/000024"
B=[("vocabulary-words","vocabulary","5 elegant vocabulary words with pronunciation, meaning and example",7),
 ("hobbies-smarter","list","hobbies that make a girl dangerously intelligent",8),
 ("disgustingly-educated","list","free ways to become disgustingly educated without a degree",8),
 ("neat-and-intelligent","habits","my small daily habits to stay neat and intelligent",7),
 ("attractive-behaviours","list","behaviours that make you look more attractive and intelligent",7),
 ("high-status-woman","list","things a classy high-status woman never does",8),
 ("laws-of-influence","list","social laws that make people treat you with more respect",7),
 ("languages-doors","list","languages that open the most doors internationally",7),
 ("magnetic-speaking","tips","how to speak like the most eloquent woman in the room",7),
 ("calm-mind-7-days","routine","how to calm your nervous system in 7 days with small daily rituals",8)]
L=client(P)
def un(b): return {"schema":b[0],"topic":b[2],"versions":generer(L,"smart girl",b[2],b[1],b[3],k=3,temp=0.9)}
with cf.ThreadPoolExecutor(10) as ex: res=list(ex.map(un,B))
json.dump(res,open("dix.json","w"),indent=1,ensure_ascii=False)
