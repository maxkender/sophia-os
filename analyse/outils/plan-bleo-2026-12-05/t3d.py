from base import *
# classe_defaut distribution and first-passage mean r (capped 20) over last 60 days (BLEO's own rule)
A0,A1=DT(2026,10,4),DT(2026,12,2)
g=Co.defaultdict(list); gm=Co.defaultdict(list)
for cid,ps in BYC.items():
    c=C.get(cid)
    if not c: continue
    f=[p for p in ps if p['r'] is not None and p['mur']]
    if not f or not(A0<=f[0]['t']<A1): continue
    cl=c.get('classe_defaut') or '?'
    g[cl].append(min(f[0]['r'],20))
    if f[0]['scope']=='mixte': gm[cl].append(min(f[0]['r'],20))
print('classe | contenus | moyenne r1 plafonnée (règle BLEO) | médiane | (labels mixtes: n, moyenne, médiane)')
for k in sorted(g,key=lambda x:-len(g[x])):
    L=g[k]; M=gm.get(k,[])
    print(k,len(L),f'{st.mean(L):.2f}',f'{st.median(L):.2f}','|',len(M),f'{st.mean(M):.2f}' if M else '-',f'{st.median(M):.2f}' if M else '-')
print(Co.Counter((c.get('classe_defaut'),c['type_bleo']) for c in C.values() if c.get('etat_bleo')).most_common(20))
