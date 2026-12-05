from base import *
# 100 % podz : 2 premiers passages par type, par periode de publication du 1er passage
R=Co.defaultdict(lambda:[0,0,[]])
for cid,ps in BYC.items():
    c=C.get(cid); k=kind(c)
    ps=[p for p in ps if p['mur'] and p['r'] is not None][:2]
    if not ps or ps[0]['scope']!='p100': continue
    per='a <16/11' if ps[0]['jour']<DT(2026,11,16) else 'b 16/11+'
    kk='decl' if k in('G1','G2') else k
    for p in ps:
        R[(kk,per)][0]+=1; R[(kk,per)][1]+=p['v']>=10000; R[(kk,per)][2].append(p['r'])
for key in sorted(R):
    n,x,rs=R[key]; lo,hi=wilson(x,n)
    print(key,'posts',n,'%10k',fmt(100*x/n),'[%s-%s]'%(fmt(lo),fmt(hi)),'r med',fmt(st.median(rs),2))
# meme chose par label pour 16/11+ (full test vs remake vs decl)
L=Co.defaultdict(lambda:[0,0])
for cid,ps in BYC.items():
    c=C.get(cid); k=kind(c)
    ps=[p for p in ps if p['mur'] and p['r'] is not None][:2]
    if not ps or ps[0]['scope']!='p100' or ps[0]['jour']<DT(2026,11,16): continue
    kk='decl' if k in('G1','G2') else k
    for p in ps: L[(LNOM[p['label']],kk)][0]+=1; L[(LNOM[p['label']],kk)][1]+=p['v']>=10000
labs=sorted({a for a,_ in L},key=lambda a:-sum(L[(a,t)][0] for t in('full_test','remake','decl')))
print('\nlabel | full_test | remake | decl   (posts, %10k) depuis 16/11')
for a in labs:
    print(a.ljust(16),' | '.join(f"{L[(a,t)][0]}:{fmt(100*L[(a,t)][1]/L[(a,t)][0]) if L[(a,t)][0] else '-'}" for t in('full_test','remake','decl')))
