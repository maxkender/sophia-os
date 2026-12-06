from base import *
import json
# weekly production of pod contents in mixtes (contents created, by kind)
MIXP={'originaux_smart_girl','originaux_beau_smart_girl','originaux_weird_alpha','originaux_alpha_male','originaux_alpha_yellow','originaux_rh','originaux_clean_study'}
w=Co.defaultdict(Co.Counter)
for c in C.values():
    if c['pod'] in MIXP and c['t'] and c['statut']=='valide':
        m=(c['t']-T(days=c['t'].weekday())).date()
        w[m][kind(c)]+=1
for m in sorted(w):
    if m>=date(2026,9,28): print(m, dict(w[m]), 'total',sum(w[m].values()))
# topics within period
H=json.load(open('../ft/hooks_cat.json'))
print('\nTOPIC x periode (full tests ; historiques)')
for per,a,b in [('FT avant 9/11','2026-10-01','2026-11-09'),('FT 9/11+','2026-11-09','2026-12-31')]:
    for cat in ['statut','astuce_cachee','pratique','dev_perso_abstrait','culture_lifestyle']:
        L=[x for x in H if x['type_bleo']=='full_test' and a<=x['created_at']<b and x['cat']==cat]
        k=sum(x['v2']>=10000 for x in L); lo,hi=wilson(k,len(L))
        print(per,cat,len(L),f'{100*k/max(1,len(L)):.1f}% [{lo:.1f}-{hi:.1f}]')
for cat in ['statut','astuce_cachee','pratique','dev_perso_abstrait','culture_lifestyle']:
    L=[x for x in H if x['type_bleo']=='historique' and x['cat']==cat]; k=sum(x['v2']>=10000 for x in L); lo,hi=wilson(k,len(L))
    print('historique',cat,len(L),f'{100*k/max(1,len(L)):.1f}% [{lo:.1f}-{hi:.1f}]')
