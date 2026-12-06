from base import *
def S(L,lab=''):
    n=len(L)
    if n==0: return f'{lab} n=0'
    k=sum(p['v']>=10000 for p in L); lo,hi=wilson(k,n); rr=[p['r'] for p in L if p['r'] is not None]
    return f"{lab} n={n} 10k={100*k/n:.1f}% [{lo:.1f}-{hi:.1f}] r={st.median(rr) if rr else float('nan'):.2f}"
MX=[p for p in P if p['scope']=='mixte' and p['mur']]
# V1: cohorts by creation week, first 2 passages, by kind
print('V1 cohortes (labels mixtes), 2 premiers passages, par semaine de creation')
coh=Co.defaultdict(list)
for cid,ps in BYC.items():
    c=C.get(cid)
    if not c or not c['t']: continue
    ps2=[p for p in ps if p['scope']=='mixte' and p['mur']][:2]
    if len(ps2)<1: continue
    k=kind(c); k={'G1':'decl','G2':'decl','full_test':'full_test','historique':'pod_avant_bleo','import':'import'}.get(k,k)
    if k=='pod_avant_bleo' and not c['pod']: k='import'
    wk=c['t'].strftime('%m-%d')
    monday=(c['t']-T(days=c['t'].weekday())).strftime('%d/%m')
    coh[(k,monday,(c['t']-T(days=c['t'].weekday())).date())]+=ps2
keys=sorted({(x[2],x[1]) for x in coh})
for d,m in keys:
    if d<date(2026,10,5): continue
    print(m,' | '.join(S(coh.get((k,m,d),[]),k) for k in ['import','pod_avant_bleo','full_test','decl']))
