"""Tous les labels : créneaux, tests, imports reçus, stocks, rendements, et ce que donne la règle V2."""
from base import *
import datetime as _d
PL=json.load(open('plans.json'))['plans']
STK=json.load(open('stock_label_langue.json'))
NOWD=DT(2026,12,5,14,0)
LBYNOM={LNOM[i]:i for i in LNOM}
# --- créneaux par label (7 tirages du 30/11 au 6/12)
S=Co.defaultdict(Co.Counter)
for x in PL:
    if x['file_bleo']=='rappel': continue
    lid=x['label_id']; s=S[lid]; s['slots']+=1
    if (x['langue'] or '').lower()=='en': s['en']+=1
    c=C.get(x['contenu_id'])
    if x['file_bleo']=='juger':
        s['test']+=1
        if c and not c['pod']:
            age=(NOWD-c['t']).days if c['t'] else 99
            s['test_imp']+=1; s['test_imp_frais' if age<=12 else 'test_imp_vieux']+=1
        elif c and c['type_bleo']=='full_test': s['test_ft']+=1
        else: s['test_podz_autre']+=1
    else:
        s['cat_'+(x['categorie'] or '?')]+=1
# --- imports reçus et stocks à juger (contenus valides au 5/12 13 h 27)
I=Co.defaultdict(Co.Counter)
PODS=Co.defaultdict(Co.Counter)
for c in C.values():
    if c['statut']!='valide' or not c['t']: continue
    for lid in CL[c['id']]:
        age=(NOWD-c['t']).days
        if not c['pod']:
            if age<28: I[lid]['imp28']+=1
            if age<14: I[lid]['imp14']+=1
            if c['etat_bleo']=='a_juger':
                I[lid]['aj_imp_frais' if age<10 else ('aj_imp_10_30' if age<30 else 'aj_imp_30p')]+=1
        else:
            if age<14: PODS[lid][c['pod']]+=1
            if c['etat_bleo']=='a_juger' and c['type_bleo']=='full_test': I[lid]['aj_ft']+=1
            if age<7 and c['type_bleo']=='full_test': I[lid]['ft7']+=1
            if age<7 and c['type_bleo']=='declinaison': I[lid]['decl7']+=1
            if age<7 and c['type_bleo'] not in ('full_test','declinaison'): I[lid]['autre7']+=1
# --- stock de récolte (jours) par label
SK=Co.defaultdict(lambda:[0,0.0,[]])
for r in STK:
    lid=LBYNOM.get(r['label']); 
    if not lid: continue
    v=float(r['val_j']); k=int(r['stock']); SK[lid][0]+=k; SK[lid][1]+=v
    if v>0: SK[lid][2].append((r['langue'],k/v))
# --- rendements 16/11-2/12 (posts mûrs)
A0,A1=DT(2026,11,16),DT(2026,12,2)
Y=Co.defaultdict(lambda:Co.defaultdict(lambda:[0,0]))
for p in P:
    if not(p['mur'] and A0<=p['jour']<A1 and p['label']): continue
    c=C.get(p['contenu_id']); k=kind(c); lid=p['label']
    hit=p['v']>=10000
    def add(g): Y[lid][g][0]+=1; Y[lid][g][1]+=hit
    add('tous')
    if p['file_bleo']=='juger':
        add('test_imp' if k=='import' else ('test_ft' if k=='full_test' else 'test_autre'))
    else:
        s=status_at(p)
        if s=='W10' and newlang(p): add('recolte')
        elif s=='W10': add('w10_servi')
def pct(lid,g):
    n,k=Y[lid][g]; return (f'{100*k/n:.1f} %' if n>=20 else (f'({k}/{n})' if n else '–')), n, k
rows=[]
for lid,s in S.items():
    nom=LNOM.get(lid,'?'); app=APP.get(LAB[lid]['application_id']) if lid in LAB else '?'
    d=7.0; slots=s['slots']/d; en=s['en']/d; nonen=slots-en
    imp_sem=I[lid]['imp28']/4; imp_sem2=I[lid]['imp14']/2
    pods=[p for p,n in PODS[lid].items() if n>0]
    budget=0.30*nonen               # passages de test par jour (plafond 30 %, hors anglais)
    besoin_imp_sem=budget/2*7       # imports par semaine pour remplir ce budget
    stock,val,parl=SK[lid]
    rows.append(dict(label=nom,app=app,p100=lid in P100,pods=pods,slots=slots,en=en,nonen=nonen,
        test=s['test']/d,test_imp=s['test_imp']/d,test_imp_frais=s['test_imp_frais']/d,test_ft=s['test_ft']/d,test_autre=s['test_podz_autre']/d,
        recolte=s['cat_recolte']/d,servi=s['cat_gagnant_servi']/d,nong=(s['cat_non_gagnant_neuve']+s['cat_non_gagnant_servie'])/d,
        imp_sem=imp_sem,imp_sem2=imp_sem2,aj_imp_frais=I[lid]['aj_imp_frais'],aj_imp_10_30=I[lid]['aj_imp_10_30'],aj_imp_30p=I[lid]['aj_imp_30p'],aj_ft=I[lid]['aj_ft'],
        ft7=I[lid]['ft7'],decl7=I[lid]['decl7'],autre7=I[lid]['autre7'],
        stock_jours=(stock/val if val else None),langues_court=sorted([l for l,j in parl if j<7]),
        budget=budget,besoin_imp_sem=besoin_imp_sem,
        y_tous=pct(lid,'tous'),y_imp=pct(lid,'test_imp'),y_ft=pct(lid,'test_ft'),y_autre=pct(lid,'test_autre'),y_rec=pct(lid,'recolte'),y_servi=pct(lid,'w10_servi')))
rows.sort(key=lambda r:-r['slots'])
json.dump(rows,open('labels_v2.json','w'),ensure_ascii=False,default=str)
print('label app créneaux/j (hors en) | tests/j: imp(frais) ft autre | imports/sem (4 sem, 2 sem) | besoin imp/sem | à juger: imp<10j imp10-30 ft | stock j | 10k: tous imp ft rec')
for r in rows:
    print(f"{r['label'][:18]:18s} {r['app'][:6]:6s} {r['slots']:5.1f} ({r['nonen']:5.1f}) | {r['test_imp']:4.1f}({r['test_imp_frais']:4.1f}) {r['test_ft']:4.1f} {r['test_autre']:4.1f} | {r['imp_sem']:5.1f} {r['imp_sem2']:5.1f} | {r['besoin_imp_sem']:5.0f} | {r['aj_imp_frais']:4d} {r['aj_imp_10_30']:4d} {r['aj_ft']:4d} | {('%.0f'%r['stock_jours']) if r['stock_jours'] is not None else '–':>4s} | {r['y_tous'][0]:>7s} {r['y_imp'][0]:>8s} {r['y_ft'][0]:>8s} {r['y_rec'][0]:>8s} | {','.join(p.replace('originaux_','') for p in r['pods'])[:30]}")
