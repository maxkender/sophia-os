from base import *
A0,A1=DT(2026,11,16),DT(2026,12,2)
rows=[p for p in P if A0<=p['jour']<A1 and p['mur']]
print('passages',len(rows),Co.Counter(p['scope'] for p in rows))
def cat(p):
    k=kind(C.get(p['contenu_id']))
    grp='podz' if k not in('import','?') else 'import'
    if p['file_bleo']=='juger': return 'test_'+grp
    s=status_at(p)
    if s=='W10': return ('recolte_' if newlang(p) else 'w10_deja_servi_')+grp
    if s=='NEW':
        return 'avant_verdict_'+('declinaison' if k in('G1','G2') else grp)
    return {'R2x2':'r2_deux_fois_','R2x1':'r2_une_fois_','L':'perdant_'}[s]+grp
for p in rows: p['cat']=cat(p)
import pickle; pickle.dump({p['id']:p['cat'] for p in rows},open('cat.pkl','wb'))
for sc in ['mixte','p100','import']:
    R=[p for p in rows if p['scope']==sc]; n=len(R)
    print(f'\n=== {sc} : {n} posts mûrs, publiés {A0:%d/%m}-{A1:%d/%m} ===')
    print('categorie | posts | part | %10k [IC95] | r med | nouveaux gagnants /100 | valeur med | poids (valeur^3) med')
    g=Co.defaultdict(list)
    for p in R: g[p['cat']].append(p)
    for k,L in sorted(g.items(),key=lambda x:-len(x[1])):
        k10=sum(p['v']>=10000 for p in L); lo,hi=wilson(k10,len(L))
        nw=sum(1 for p in L if FIRST10.get(p['contenu_id']) is p)
        rr=[p['r'] for p in L if p['r'] is not None]
        vt=[float(p['valeur_tirage']) for p in L if p['valeur_tirage'] is not None]
        print(f"{k} | {len(L)} | {100*len(L)/n:.1f}% | {100*k10/len(L):.1f} [{lo:.1f}-{hi:.1f}] | {st.median(rr) if rr else float('nan'):.2f} | {100*nw/len(L):.1f} | {st.median(vt) if vt else float('nan'):.2f} | {st.median(v**3 for v in vt) if vt else float('nan'):.2f}")
