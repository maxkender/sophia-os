from base import *
OLD={'originaux_smart_girl':'smart_girl','originaux_beau_smart_girl':'beau_smart_girl','originaux_weird_alpha':'weird_alpha','originaux_alpha_male':'alpha_male','originaux_alpha_yellow':'alpha_male_yellow','originaux_rh':'RH','originaux_clean_study':'clean_study'}
R=Co.defaultdict(lambda:[0,0])
for c in C.values():
    if c['pod'] not in OLD or not c['t'] or c['t']<DT(2026,11,9): continue
    k=kind(c); kk='ft' if k=='full_test' else ('decl' if k in('G1','G2') else None)
    if not kk: continue
    ps=[p for p in BYC.get(c['id'],[]) if p['mur'] and p['r'] is not None][:2]
    for p in ps: R[(c['pod'],kk)][0]+=1; R[(c['pod'],kk)][1]+=p['v']>=10000
# familles gagnantes par label (mixtes) et raison
fam_c=Co.defaultdict(list)
for c in C.values():
    if c['famille_id']: fam_c[c['famille_id']].append(c['id'])
G=Co.Counter()
for f in D['familles']:
    if f.get('verdict')!='gagnante' or f.get('close'): continue
    lab=LNOM.get(f['label_id'])
    cids=fam_c.get(f['id'],[])
    ps=[p for c in cids for p in BYC.get(c,[])]
    k='10k' if any(p['v']>=10000 for p in ps) else 'r2'
    G[(lab,k)]+=1
print('podz | full tests (posts, %10k) | declinaisons | familles gagnantes ouvertes du label : 10k / r>=2 seul')
for pod,lab in OLD.items():
    a=R[(pod,'ft')]; b=R[(pod,'decl')]
    print(pod.replace('originaux_',''),'|',a[0],fmt(100*a[1]/a[0]) if a[0] else '-','|',b[0],fmt(100*b[1]/b[0]) if b[0] else '-','|',G[(lab,'10k')],'/',G[(lab,'r2')])
