"""Par langue : comptes, posts, vues, % à 10 k selon la sorte, et ce que vaut un 10 k trouvé dans cette langue ailleurs."""
from base import *
A0,A1=DT(2026,11,16),DT(2026,12,2)
X=[p for p in P if p['mur'] and A0<=p['jour']<A1 and p['scope'] in('mixte','import','p100')]
act=Co.Counter(); 
comptes_actifs={k['id'] for k in D['comptes'] if k['is_active']}
L=Co.defaultdict(list)
for p in X: L[p['langue'].lower()].append(p)
acc=Co.defaultdict(set)
for p in X: acc[p['langue'].lower()].add(p['compte_id'])
def y(R): 
    n=len(R); k=sum(p['v']>=10000 for p in R); return n,k,(100*k/n if n else float('nan'))
out=[]
for l,R in L.items():
    days=(A1-A0).days
    rec=[p for p in R if p['file_bleo']!='juger' and status_at(p)=='W10' and newlang(p)]
    tst=[p for p in R if p['file_bleo']=='juger']
    tst_imp=[p for p in tst if kind(C.get(p['contenu_id']))=='import']
    out.append(dict(l=l,comptes=len(acc[l]),posts_j=len(R)/days,med=int(st.median(p['v'] for p in R)),
       all=y(R),rec=y(rec),tst=y(tst),tst_imp=y(tst_imp),part_test=100*len(tst)/len(R)))
out.sort(key=lambda o:-o['posts_j'])
print('langue comptes posts/j vues_med %10k_tous %10k_recolte(n) %10k_tests(n) part_tests')
for o in out:
    print(f"{o['l']:7s} {o['comptes']:4d} {o['posts_j']:6.1f} {o['med']:6d} {o['all'][2]:5.1f} {o['rec'][2]:5.1f}({o['rec'][0]}) {o['tst'][2]:5.1f}({o['tst'][0]}) {o['part_test']:4.0f}%")
json.dump(out,open('lang_stats.json','w'))
# transfert : un contenu dont le premier 10 k est venu dans la langue L0 ; ses posts suivants dans d'autres langues neuves
print('\nTRANSFERT : posts suivants (langue neuve, autre langue, tirés après que le 10 k était connu), selon la langue du premier 10 k')
TR=Co.defaultdict(list)
for cid,f in FIRST10.items():
    if not f['rt'] : continue
    seen={f['langue'].lower()}
    for q in BYC[cid]:
        if q['t']<=f['t']: seen.add(q['langue'].lower()); continue
        if not q['mur'] or q['draw']<f['rt'] or q['jour']<DT(2026,10,15): 
            seen.add(q['langue'].lower()); continue
        lq=q['langue'].lower()
        if lq in seen: continue
        seen.add(lq)
        TR[f['langue'].lower()].append(q)
rows=[]
for l0,R in TR.items():
    n,k,yy=y(R); lo,hi=wilson(k,n); rows.append((l0,n,k,yy,lo,hi))
rows.sort(key=lambda r:-r[1])
for l0,n,k,yy,lo,hi in rows:
    if n>=40: print(f'  premier 10 k en {l0:6s}: {n:5d} posts ensuite, {yy:5.1f} % à 10 k [{lo:.1f}-{hi:.1f}]')
json.dump({l0:[n,k] for l0,n,k,yy,lo,hi in rows},open('transfert.json','w'))
