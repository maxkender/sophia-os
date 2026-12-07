from base import *
def best_r_bin(p):
    ps=BYC[p['contenu_id']]
    known=[q for q in ps if q is not p and q['t']<p['t'] and q['r'] is not None and q['rt'] and q['rt']<=p['draw']]
    if not known: return None
    if any(q['v']>=10000 for q in known): return 'z 10k'
    m=max(q['r'] for q in known)
    return 'c r>=2' if m>=2 else 'b r<2'
B=Co.defaultdict(lambda:[0,0])
for p in P:
    if not p['mur'] or p['scope']!='import' or p['file_bleo']=='juger' or not(DT(2026,11,16)<=p['jour']<DT(2026,12,3)): continue
    b=best_r_bin(p)
    if b: B[b][0]+=1; B[b][1]+=p['v']>=10000
print('labels d\'import, passages valeur 16/11-2/12, selon le meilleur r connu :')
for k in sorted(B):
    n,x=B[k]; lo,hi=wilson(x,n); print(' ',k,n,fmt(100*x/n),'[%s-%s]'%(fmt(lo),fmt(hi)))
# familles gagnantes des labels mixtes : par quoi elles gagnent
F={f['id']:f for f in D['familles']}
print('\nchamps familles:',list(D['familles'][0].keys())[:12])
fam_c=Co.defaultdict(list)
for c in C.values():
    if c['famille_id']: fam_c[c['famille_id']].append(c['id'])
cnt=Co.Counter()
for fid,f in F.items():
    if f.get('verdict')!='gagnante': continue
    cids=fam_c.get(fid,[])
    labs=set().union(*[CL[c] for c in cids]) if cids else set()
    sc='mixte' if labs&MIXTES_ID else ('p100' if labs&P100 else 'import')
    ps=[p for c in cids for p in BYC.get(c,[]) if p['r'] is not None]
    if any(p['v']>=10000 for p in ps): k='10k'
    else:
        ok=False
        for c in cids:
            q=[p for p in BYC.get(c,[]) if p['r'] is not None][:2]
            if len(q)==2 and q[0]['r']>=2 and q[1]['r']>=2: ok=True
        k='r2x2' if ok else 'r2_une_fois'
    cnt[(sc,k)]+=1
print('familles gagnantes (bleo) par raison :',sorted(cnt.items()))
