from base import *
FAM=Co.defaultdict(list)
for c in C.values():
    if c['famille_id']: FAM[c['famille_id']].append(c['id'])
def first2(cid):
    ps=[p for p in BYC.get(cid,[]) if p['mur'] and p['r'] is not None][:2]
    return ps
def st_parent(pid,t0):
    ps=BYC.get(pid,[])
    if any(p['v']>=10000 and p['t']<=t0-T(days=2) for p in ps): return '10k'
    if any(p['r'] is not None and p['rt'] and p['rt']<=t0 and p['r']>=2 for p in ps): return 'r2'
    return 'autre'
R=Co.defaultdict(lambda:[0,0,0.0,[]])
for c in C.values():
    k=kind(c)
    if k not in('G1','G2') or not c['t'] or c['t']<DT(2026,11,1): continue
    ps=first2(c['id'])
    if not ps: continue
    sc=ps[0]['scope']
    if sc not in('mixte','p100'): continue
    s=st_parent(c['parent_bleo_id'],c['t']) if c['parent_bleo_id'] else 'sans parent'
    key=(sc,k,s)
    R[key][0]+=1; R[key][1]+= any(p['v']>=10000 for p in ps); R[key][3]+= [p['r'] for p in ps]
print('declinaisons creees depuis 1/11, 2 premiers passages murs : % avec 10k, selon le parent a la creation')
for k in sorted(R):
    n,x,_,rs=R[k]; lo,hi=wilson(x,n)
    print(' ',k,'n',n,'10k',fmt(100*x/n),'[%s-%s]'%(fmt(lo),fmt(hi)),'r med',fmt(st.median(rs),2))
# classe_defaut par sorte
cl=Co.Counter((kind(c),c.get('classe_defaut')) for c in C.values() if c['t'] and c['t']>=DT(2026,11,1))
print('\nclasse_defaut par sorte (crees depuis 1/11):',sorted(cl.items(),key=lambda x:-x[1])[:14])
