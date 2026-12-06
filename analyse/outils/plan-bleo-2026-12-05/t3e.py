from base import *
def S(L):
    n=len(L); k=sum(p['v']>=10000 for p in L); lo,hi=wilson(k,n); rr=[p['r'] for p in L if p['r'] is not None]
    return f"n={n} 10k={100*k/max(1,n):.1f}% [{lo:.1f}-{hi:.1f}] r={st.median(rr) if rr else float('nan'):.2f}"
FAMC=Co.defaultdict(set)
for c in C.values():
    if c['famille_id']: FAMC[c['famille_id']].add(c['id'])
A0,A1=DT(2026,10,20),DT(2026,12,2)
X=[p for p in P if p['scope'] in('mixte',) and p['mur'] and A0<=p['jour']<A1 and p['file_bleo']!='juger']
def known(p):
    return [q for q in BYC[p['contenu_id']] if q is not p and q['t']<p['t'] and q['r'] is not None and q['rt'] and q['rt']<=p['draw']]
score=Co.defaultdict(list); age=Co.defaultdict(list); fat=Co.defaultdict(list); npost=Co.defaultdict(list)
for p in X:
    kn=known(p)
    best=max([q['v'] for q in kn],default=0)
    if best<10000: continue
    c=C[p['contenu_id']]; src='import' if not c['pod'] else 'podz'
    prior_same=[q for q in BYC[p['contenu_id']] if q is not p and q['t']<p['t'] and q['langue']==p['langue']]
    npost[(src,min(len(prior_same),3))].append(p)
    if prior_same: continue
    b='a 10-30k' if best<30000 else 'b 30-100k' if best<100000 else 'c 100-300k' if best<300000 else 'd 300k+'
    score[(src,b)].append(p)
    a=(p['t']-c['t']).days
    age[(src,'<45j' if a<45 else '45j+')].append(p)
    fam=c['famille_id']
    n=0
    if fam:
        for cid2 in FAMC.get(fam,()):
            if cid2==p['contenu_id']: continue
            n+=sum(1 for q in BYC.get(cid2,[]) if q['langue']==p['langue'] and p['t']-T(days=60)<q['t']<p['t'])
    fat[(src,'0' if n==0 else '1-2' if n<=2 else '3+')].append(p)

print('RECOLTE (gagnant 10k connu au tirage, langue neuve), labels mixtes, 20/10-1/12')
for k in sorted(score): print('score',k,S(score[k]))
for k in sorted(age): print('age',k,S(age[k]))
for k in sorted(fat): print('fatigue famille (posts d autres contenus de la famille dans la langue, 60j)',k,S(fat[k]))
print('GAGNANT 10k selon le nombre de passages deja faits dans cette langue')
for k in sorted(npost): print('n_post',k,S(npost[k]))
print('valeur au tirage des recoltes selon le score')
for k in sorted(score):
    vt=[float(p['valeur_tirage']) for p in score[k] if p['valeur_tirage'] is not None]
    if vt: print(k, len(vt), 'valeur med', round(st.median(vt),2), 'poids med', round(st.median(v**3 for v in vt),1))
