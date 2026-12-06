from base import *
def cat(p):
    k=kind(C.get(p['contenu_id']))
    grp='podz' if k not in('import','?') else 'import'
    if p['file_bleo']=='juger': return 'test_'+grp
    s=status_at(p)
    if s=='W10': return ('recolte_' if newlang(p) else 'w10_deja_servi_')+grp
    if s=='NEW': return 'avant_verdict_'+('declinaison' if k in('G1','G2') else grp)
    return {'R2x2':'r2_deux_fois_','R2x1':'r2_une_fois_','L':'perdant_'}[s]+grp
rows=[p for p in P if p['mur'] and p['scope']=='mixte' and DT(2026,10,26)<=p['jour']<DT(2026,12,3)]
W=Co.defaultdict(lambda:[0,0])
for p in rows:
    wk=(p['jour']-T(days=p['jour'].weekday())).date(); c=cat(p)
    W[(c,wk)][0]+=1; W[(c,wk)][1]+=p['v']>=10000
    W[('TOUT',wk)][0]+=1; W[('TOUT',wk)][1]+=p['v']>=10000
wks=sorted({k[1] for k in W})
print('% a 10k par semaine de publication (labels mixtes) ; semaine du 30/11 = 30/11-2/12 seulement')
for c in ['TOUT','recolte_import','recolte_podz','w10_deja_servi_import','test_import','test_podz','avant_verdict_declinaison','r2_une_fois_import','r2_une_fois_podz','perdant_podz']:
    print(c.ljust(26),' '.join(f"{str(w)[5:]}:{fmt(100*W[(c,w)][1]/W[(c,w)][0]) if W[(c,w)][0] else '-'}({W[(c,w)][0]})" for w in wks))
# imports testes selon l'age, meme periode 16/11-2/12
A=Co.defaultdict(lambda:[0,0,0])
for p in rows:
    if p['jour']<DT(2026,11,16) or p['file_bleo']!='juger': continue
    c=C.get(p['contenu_id'])
    if kind(c)!='import': continue
    age=(p['t']-c['t']).days
    b='<10' if age<10 else '10-30' if age<30 else '30+'
    A[b][0]+=1; A[b][1]+=p['v']>=10000; A[b][2]+= FIRST10.get(p['contenu_id']) is p
print('\ntests d\'imports 16/11-2/12 selon l\'age a la publication :')
for b in ['<10','10-30','30+']:
    n,x,nw=A[b]; lo,hi=wilson(x,n); print(' ',b,'n',n,fmt(100*x/n) if n else '-','[%s-%s]'%(fmt(lo),fmt(hi)),'nouveaux gagnants/100',fmt(100*nw/n) if n else '-')
# confirmation d'un r>=2 isole : passage suivant
cf=Co.Counter()
for cid,ps in BYC.items():
    ps=[p for p in ps if p['mur'] and p['r'] is not None]
    i=next((j for j,p in enumerate(ps) if p['r']>=2 or p['v']>=10000),None)
    if i is None or ps[i]['v']>=10000 or i+1>=len(ps): continue
    if ps[0]['scope']!='mixte': continue
    nx=ps[i+1]
    cf['n']+=1; cf['10k']+=nx['v']>=10000; cf['r2']+=nx['r']>=2; cf['r2_ou_10k']+=(nx['r']>=2 or nx['v']>=10000)
print('\nr>=2 isole (sans 10k), passage suivant :',dict(cf), 'confirme %',fmt(100*cf['r2_ou_10k']/cf['n']))
