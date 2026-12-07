from base import *
M=[p for p in P if p['mur'] and p['r'] is not None]
# (a) nouveaux gagnants par semaine selon la definition (date de l'evenement)
ev=Co.defaultdict(Co.Counter)
for cid,ps in BYC.items():
    ps=[p for p in ps if p['r'] is not None]
    if not ps: continue
    f10=next((p for p in ps if p['v']>=10000),None)
    r2=next((p for p in ps if p['r']>=2),None)
    two=ps[:2]
    r2x2 = two[1] if len(two)==2 and two[0]['r']>=2 and two[1]['r']>=2 else None
    cur=min([x for x in (f10,r2) if x],key=lambda p:p['t'],default=None)
    if not cur: continue
    sc=cur['scope']
    wk=(cur['jour']-T(days=cur['jour'].weekday())).date()
    ev[(sc,wk)]['regle_actuelle']+=1
    if f10: ev[(sc,wk)]['10k']+=1
    elif r2x2: ev[(sc,wk)]['r2x2_sans_10k']+=1
    else: ev[(sc,wk)]['r2_une_fois_seul']+=1
for sc in ('mixte','p100'):
    print('==',sc)
    for (s,wk),c in sorted(ev.items()):
        if s==sc and wk>=date(2026,10,26): print(' ',wk,dict(c))
# (b) rendement des passages suivants selon le meilleur r connu (sans 10k)
def best_r_bin(p):
    ps=BYC[p['contenu_id']]
    known=[q for q in ps if q is not p and q['t']<p['t'] and q['r'] is not None and q['rt'] and q['rt']<=p['draw']]
    if not known: return None
    if any(q['v']>=10000 for q in known): return 'z 10k'
    m=max(q['r'] for q in known)
    for lo,lab in ((5,'e r>=5'),(3,'d r3-5'),(2,'c r2-3'),(1,'b r1-2'),(0,'a r<1')):
        if m>=lo: return lab
B=Co.defaultdict(lambda:[0,0])
for p in M:
    if p['scope'] not in('mixte','p100') or p['file_bleo']=='juger': continue
    if not (DT(2026,11,16)<=p['jour']<DT(2026,12,3)): continue
    b=best_r_bin(p)
    if b is None: continue
    B[(p['scope'],b)][0]+=1; B[(p['scope'],b)][1]+= p['v']>=10000
print('\n(b) passages valeur 16/11-2/12, selon le meilleur r deja connu du contenu (sans 10k)')
for k in sorted(B):
    n,x=B[k]; lo,hi=wilson(x,n); print(' ',k,n,fmt(100*x/n),'[%s-%s]'%(fmt(lo),fmt(hi)))
