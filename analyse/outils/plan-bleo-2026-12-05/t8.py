from base import *
rows=[p for p in P if p['mur'] and p['scope']=='mixte' and DT(2026,10,12)<=p['jour']<DT(2026,12,3)]
W=Co.defaultdict(list); A=Co.defaultdict(set)
for p in rows:
    wk=(p['jour']-T(days=p['jour'].weekday())).date(); W[wk].append(p); A[wk].add(p['compte_id'])
print('semaine | posts | comptes | posts/compte/jour | vues med | r med | %10k')
for wk in sorted(W):
    L=W[wk]; d=len({p['jour'] for p in L})
    print(wk,len(L),len(A[wk]),fmt(len(L)/len(A[wk])/d,2),int(st.median(p['v'] for p in L)),fmt(st.median(p['r'] for p in L if p['r'] is not None),2),fmt(100*sum(p['v']>=10000 for p in L)/len(L)))
# tests d'imports selon l'age, periode 26/10-15/11 (avant)
A2=Co.defaultdict(lambda:[0,0])
for p in P:
    if not(p['mur'] and p['scope']=='mixte' and DT(2026,10,19)<=p['jour']<DT(2026,11,16) and p['file_bleo']=='juger'): continue
    c=C.get(p['contenu_id'])
    if kind(c)!='import': continue
    age=(p['t']-c['t']).days; b='<10' if age<10 else '10-30' if age<30 else '30+'
    A2[b][0]+=1; A2[b][1]+=p['v']>=10000
print('tests imports 19/10-15/11 par age:',{b:(n,fmt(100*x/n)) for b,(n,x) in A2.items()})
