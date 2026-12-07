from base import *
def S(L):
    n=len(L); k=sum(p['v']>=10000 for p in L); lo,hi=wilson(k,n); rr=[p['r'] for p in L if p['r'] is not None]
    nw=sum(1 for p in L if FIRST10.get(p['contenu_id']) is p)
    return f"n={n} 10k={100*k/max(1,n):.1f}% [{lo:.1f}-{hi:.1f}] r={st.median(rr) if rr else float('nan'):.2f} nouveaux/100={100*nw/max(1,n):.1f}"
# imports created per week in mixtes labels (valid)
MIXIDS=MIXTES_ID
w=Co.Counter()
for c in C.values():
    if not c['pod'] and c['t'] and (CL[c['id']]&MIXIDS) and c['statut']=='valide':
        w[(c['t']-T(days=c['t'].weekday())).date()]+=1
print('imports valides crees par semaine (labels mixtes):',{str(k):v for k,v in sorted(w.items()) if k>=date(2026,9,1)})
# import tests by age at publication (all scopes mixte)
X=[p for p in P if p['scope']=='mixte' and p['mur'] and p['file_bleo']=='juger' and kind(C.get(p['contenu_id']))=='import']
g=Co.defaultdict(list)
for p in X:
    a=(p['t']-C[p['contenu_id']]['t']).days
    g['a <10j' if a<10 else 'b 10-20j' if a<20 else 'c 20-30j' if a<30 else 'd 30-60j' if a<60 else 'e 60j+'].append(p)
print('\ntests d imports (labels mixtes) selon l age de l import:')
for k in sorted(g): print(k,S(g[k]))
# same for imports in 'import' scope labels (history/psychologiefaits have 60 days)
X=[p for p in P if p['scope']=='import' and p['mur'] and p['file_bleo']=='juger' and kind(C.get(p['contenu_id']))=='import']
g=Co.defaultdict(list)
for p in X:
    a=(p['t']-C[p['contenu_id']]['t']).days
    g['a <10j' if a<10 else 'b 10-20j' if a<20 else 'c 20-30j' if a<30 else 'd 30-60j' if a<60 else 'e 60j+'].append(p)
print('\ntests d imports (labels d import) selon l age:')
for k in sorted(g): print(k,S(g[k]))
# test passages per week in mixtes by src
print('\ncreneaux de test par semaine (mixtes): podz / import')
w=Co.defaultdict(Co.Counter)
for p in P:
    if p['scope']=='mixte' and p['file_bleo']=='juger':
        w[(p['jour']-T(days=p['jour'].weekday())).date()]['podz' if kind(C.get(p['contenu_id'])) not in('import','?') else 'import']+=1
for k in sorted(w): print(k,dict(w[k]))
