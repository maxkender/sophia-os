"""Full tests : le volume du jour (par podz) change-t-il leur rendement ?
Rendement = posts à 10 k sur les 2 premiers passages mûrs (hors rappels).
Comparaisons dans le même podz et la même semaine (le niveau baisse depuis début novembre)."""
from base import *
from zoneinfo import ZoneInfo
PAR=ZoneInfo('Europe/Paris')
def jour_paris(t): return (t.replace(tzinfo=__import__('datetime').timezone.utc).astimezone(PAR)).date()
FT=[c for c in C.values() if c['pod'] and c['type_bleo']=='full_test' and c['t'] and c['t']>=DT(2026,10,12)]
vol=Co.Counter((c['pod'],jour_paris(c['t'])) for c in FT)
rows=[]
for c in FT:
    ps=[p for p in BYC.get(c['id'],[]) if p['mur'] and p['r'] is not None][:2]
    if not ps: continue
    d=jour_paris(c['t']); wk=d.isocalendar()[:2]
    rows.append(dict(pod=c['pod'],d=d,wk=wk,vol=vol[(c['pod'],d)],n=len(ps),k=sum(p['v']>=10000 for p in ps),
                     scope=scope(sorted(CL[c['id']],key=lambda i:LNOM.get(i,''))[0]) if CL[c['id']] else '?'))
print('full tests avec au moins un passage mûr :',len(rows))
# 1) brut par volume du jour
def agg(R):
    n=sum(r['n'] for r in R); k=sum(r['k'] for r in R); lo,hi=wilson(k,n); return n,k,(100*k/n if n else 0),lo,hi
B=[(1,1),(2,2),(3,4),(5,8),(9,99)]
print('\n1) brut, selon le nombre de full tests déposés par le podz ce jour-là')
for a,b in B:
    R=[r for r in rows if a<=r['vol']<=b]; n,k,y,lo,hi=agg(R); print(f'  {a}-{b}/jour : {n} posts, {k} à 10 k, {y:.1f} % [{lo:.1f}-{hi:.1f}]')
# 2) dans le même podz et la même semaine : jours calmes (vol <= médiane de la semaine) vs jours chargés
print('\n2) même podz, même semaine : jours calmes contre jours chargés (Mantel-Haenszel)')
S=Co.defaultdict(list)
for r in rows: S[(r['pod'],r['wk'])].append(r)
num=den=0; lo_t=Co.Counter(); hi_t=Co.Counter(); nstr=0
for key,R in S.items():
    days=sorted({r['d']:r['vol'] for r in R}.items())
    if len(days)<2: continue
    vols=[v for _,v in days]; med=st.median(vols)
    if min(vols)==max(vols): continue
    L=[r for r in R if r['vol']<=med]; H=[r for r in R if r['vol']>med]
    if not L or not H: continue
    a=sum(r['k'] for r in L); b=sum(r['n'] for r in L)-a; c=sum(r['k'] for r in H); d=sum(r['n'] for r in H)-c
    N=a+b+c+d; num+=a*d/N; den+=b*c/N; nstr+=1
    lo_t['n']+=a+b; lo_t['k']+=a; hi_t['n']+=c+d; hi_t['k']+=c
print(f'  {nstr} couples podz-semaine ; calmes : {lo_t["k"]}/{lo_t["n"]} = {100*lo_t["k"]/lo_t["n"]:.1f} % ; chargés : {hi_t["k"]}/{hi_t["n"]} = {100*hi_t["k"]/hi_t["n"]:.1f} % ; OR MH calmes/chargés = {num/den:.2f}')
# 3) même semaine, entre podz : volume moyen du podz cette semaine (par jour de dépôt)
print('\n3) même semaine : podz à faible volume (<=3 full tests par jour en moyenne) contre podz à fort volume (>3)')
W=Co.defaultdict(lambda:Co.defaultdict(list))
for key,R in S.items():
    pod,wk=key; ndays=len({r['d'] for r in R}); nft=len(R); m=nft/ndays
    W[wk]['bas' if m<=3 else 'haut'].extend(R)
num=den=0; T2={'bas':Co.Counter(),'haut':Co.Counter()}
for wk,G in sorted(W.items()):
    if not G['bas'] or not G['haut']: continue
    a=sum(r['k'] for r in G['bas']); b=sum(r['n'] for r in G['bas'])-a; c=sum(r['k'] for r in G['haut']); d=sum(r['n'] for r in G['haut'])-c
    N=a+b+c+d; num+=a*d/N; den+=b*c/N
    for g in ('bas','haut'): T2[g]['n']+=sum(r['n'] for r in G[g]); T2[g]['k']+=sum(r['k'] for r in G[g])
    print(f'  semaine {wk[1]} : bas {a}/{a+b} ({100*a/(a+b):.1f} %), haut {c}/{c+d} ({100*c/(c+d):.1f} %)')
print('  total : bas %d/%d = %.1f %% ; haut %d/%d = %.1f %% ; OR MH = %.2f'%(T2['bas']['k'],T2['bas']['n'],100*T2['bas']['k']/T2['bas']['n'],T2['haut']['k'],T2['haut']['n'],100*T2['haut']['k']/T2['haut']['n'],num/den))
# 4) par podz : rendement par période de volume (anciens podz)
OLD=['originaux_smart_girl','originaux_beau_smart_girl','originaux_weird_alpha','originaux_alpha_male','originaux_alpha_yellow','originaux_rh','originaux_clean_study']
print('\n4) anciens podz, par semaine : full tests par jour et % à 10 k')
for pod in OLD:
    line=[]
    for wk in sorted({r['wk'] for r in rows if r['pod']==pod}):
        R=[r for r in rows if r['pod']==pod and r['wk']==wk]; ndays=len({r['d'] for r in R})
        n,k,y,lo,hi=agg(R); line.append(f"S{wk[1]}:{len(R)/7:.1f}/j {y:.0f}%({n})")
    print(' ',pod.replace('originaux_',''),' | '.join(line))
json.dump([{**r,'d':str(r['d'])} for r in rows],open('ftvol_rows.json','w'))
