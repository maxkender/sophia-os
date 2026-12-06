from base import *
# 100 % podz par label depuis le 16/11 : posts murs, % a 10k, vues medianes
L=Co.defaultdict(list)
for p in P:
    if p['mur'] and p['scope']=='p100' and p['jour']>=DT(2026,11,16): L[LNOM[p['label']]].append(p)
for k,v in sorted(L.items(),key=lambda x:-len(x[1])):
    x=sum(p['v']>=10000 for p in v); print(k.ljust(16),len(v),fmt(100*x/len(v)),int(st.median(p['v'] for p in v)))
# totaux anciens podz depuis 9/11 (2 premiers passages)
OLD=['originaux_smart_girl','originaux_beau_smart_girl','originaux_weird_alpha','originaux_alpha_male','originaux_alpha_yellow','originaux_rh','originaux_clean_study']
T_=Co.defaultdict(lambda:[0,0])
for c in C.values():
    if c['pod'] not in OLD or not c['t'] or c['t']<DT(2026,11,9): continue
    k=kind(c); kk='ft' if k=='full_test' else ('decl' if k in('G1','G2') else None)
    if not kk: continue
    for p in [p for p in BYC.get(c['id'],[]) if p['mur'] and p['r'] is not None][:2]:
        T_[kk][0]+=1; T_[kk][1]+=p['v']>=10000
for k,(n,x) in T_.items(): lo,hi=wilson(x,n); print('anciens podz',k,n,x,fmt(100*x/n,2),'[%s-%s]'%(fmt(lo),fmt(hi)))
