from base import *
# (a) livraisons des 7 anciens podz par type, 14 derniers jours (contenus valides ou non)
OLD=['originaux_smart_girl','originaux_beau_smart_girl','originaux_weird_alpha','originaux_alpha_male','originaux_alpha_yellow','originaux_rh','originaux_clean_study']
pods=Co.Counter(c['pod'] for c in C.values() if c['pod'])
print('pods presents:',[p for p in pods if 'originaux' in p or p in OLD][:20])
cnt=Co.defaultdict(Co.Counter)
for c in C.values():
    if c['pod'] in OLD and c['t']>=DT(2026,11,28) and c['t']<DT(2026,12,5):
        cnt[c['pod']][(c['type_bleo'] or '-')+('/'+str(c['generation']) if c['type_bleo']=='declinaison' else '')]+=1
tot=Co.Counter()
for pod in OLD:
    print(pod, dict(cnt[pod]), 'par jour', round(sum(cnt[pod].values())/7,1)); tot.update(cnt[pod])
print('TOTAL 28/11-4/12', dict(tot), round(sum(tot.values())/7,1),'par jour; part full test', round(100*tot['full_test']/max(1,sum(tot.values())),1))
