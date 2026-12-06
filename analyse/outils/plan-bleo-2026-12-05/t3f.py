from base import *
w=Co.defaultdict(Co.Counter)
for cid,p in FIRST10.items():
    if p['scope']!='mixte': continue
    c=C.get(cid); k=kind(c)
    src='import' if k=='import' else ('podz_decl' if k in('G1','G2') else 'podz_autre')
    wk=(p['jour']-T(days=p['jour'].weekday())).date()
    w[wk][src]+=1
print('nouveaux gagnants 10k par semaine de publication (labels mixtes)')
for k in sorted(w):
    if k>=date(2026,10,5): print(k,dict(w[k]),'total',sum(w[k].values()))
# recolte posts per week in mixtes (status at draw W10 + new lang), valeur slots
r=Co.Counter(); v=Co.Counter()
for p in P:
    if p['scope']=='mixte' and p['jour']>=DT(2026,11,2) and p['file_bleo']!='juger':
        wk=(p['jour']-T(days=p['jour'].weekday())).date(); v[wk]+=1
        if status_at(p)=='W10' and newlang(p): r[wk]+=1
print('recolte / creneaux valeur par semaine:',{str(k):(r[k],v[k]) for k in sorted(v)})
# languages count of active mixte accounts
langs=Co.Counter()
for k in D['comptes']:
    if k['is_active'] and (KL[k['id']]&MIXTES_ID): langs[k['langue']]+=1
print('comptes actifs des labels mixtes:',sum(langs.values()),'langues',len(langs),langs.most_common(12))
