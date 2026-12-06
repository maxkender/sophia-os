from base import *
R=json.load(open('recent.json'))
seen={p['id'] for p in P}
def prep(p):
    p['t']=ts(p['publie_at']) or DT.fromisoformat(p['date_publication_prevue'][:10])+T(hours=12)
    p['rt']=ts(p['r_calcule_le']); jd=DT.fromisoformat(p['date_publication_prevue'][:10]); p['jour']=jd; p['draw']=jd-T(days=1)+T(hours=13)
    p['r']=float(p['r']) if p['r'] is not None else None; p['v']=p['vues'] or 0
    inter=CL[p['contenu_id']]&KL[p['compte_id']]; labs=inter or CL[p['contenu_id']]
    p['label']=sorted(labs,key=lambda i:LNOM.get(i,''))[0] if labs else None
    p['scope']=scope(p['label']) if p['label'] else '?'
new=[]
for p in R:
    if p.get('est_rappel') or p['file_bleo']=='rappel' or p['statut'] in ('annule',): continue
    if p['id'] in seen: continue
    prep(p); new.append(p)
for p in new: BYC[p['contenu_id']].append(p)
for v in BYC.values(): v.sort(key=lambda p:p['t'])
allp=[p for p in P]+new
def cat(p):
    if p['file_bleo']=='juger': return 'test'
    s=status_at(p); k=kind(C.get(p['contenu_id']))
    if s=='W10': return 'recolte' if newlang(p) else 'w10_servi'
    if s=='NEW': return 'decl' if k in('G1','G2') else 'autre_attente'
    return {'R2x2':'r2','R2x1':'r2','L':'perdant'}[s]
print(Co.Counter(p['statut'] for p in R))
for lab,a,b in [('16/11-1/12',DT(2026,11,16),DT(2026,12,2)),('3/12-6/12',DT(2026,12,3),DT(2026,12,7))]:
    X=[p for p in allp if a<=p['jour']<b and p['scope']=='mixte']
    days=(b-a).days
    cnt=Co.Counter(cat(p) for p in X); n=len(X); nv=n-cnt['test']
    print(f'\n{lab}: {n} creneaux mixtes ({n/days:.0f}/jour); parts des creneaux valeur:',{k:f'{100*v/nv:.1f}%' for k,v in cnt.items() if k!='test'}, 'tests',f"{100*cnt['test']/n:.1f}% de tous")
# per language: recent period
a,b=DT(2026,11,16),DT(2026,12,2)
X=[p for p in allp if a<=p['jour']<b and p['scope']=='mixte' and p['file_bleo']!='juger']
byl=Co.defaultdict(Co.Counter)
for p in X: byl[p['langue']][cat(p)]+=1
json.dump({l:dict(c) for l,c in byl.items()},open('byl.json','w'))
for l,c in sorted(byl.items(),key=lambda x:-sum(x[1].values())):
    n=sum(c.values()); print(l, n, f"{n/16:.1f}/j", f"recolte {100*c['recolte']/n:.0f}%", f"decl {100*c['decl']/n:.0f}%", f"r2 {100*c['r2']/n:.0f}%")
