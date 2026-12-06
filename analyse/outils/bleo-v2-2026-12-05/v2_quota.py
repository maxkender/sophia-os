"""Règle V2, label par label : budget de test, imports nécessaires, full tests du jour (simulation sur l'état du 5/12)."""
import json, math
R=json.load(open('labels_v2.json'))
CAP=2   # full tests par jour et par podz
PART=0.30
out=[]
for r in R:
    if r['label']=='?' : continue
    budget=PART*r['nonen']                  # passages de test par jour (hors anglais)
    frais=r['aj_imp_frais']                 # imports frais en attente
    flux=r['imp_sem2']/7                    # imports reçus par jour (2 dernières semaines)
    # passages d'imports disponibles par jour sur 3 jours : stock frais réparti sur 3 jours + flux
    imp_pass=min(budget, 2*(frais/3+flux))
    reste=max(0.0,budget-imp_pass)
    npods=len(r['pods'])
    ft=min(CAP*npods, math.ceil(reste/2)) if npods else 0
    ft_now=r['ft7']/7
    besoin=budget/2*7
    out.append(dict(label=r['label'],app=r['app'],p100=r['p100'],npods=npods,budget_tests_j=round(budget,1),
        imports_sem=round(r['imp_sem'],1),imports_sem2=round(r['imp_sem2'],1),besoin_imports_sem=round(besoin),
        couverture=round(min(9.9,(2*flux*7)/(budget*7)) if budget else 0,2),
        imp_frais_attente=frais,imp_10_30=r['aj_imp_10_30'],ft_attente=r['aj_ft'],
        ft_jour_actuel=round(ft_now,1),ft_jour_v2=ft,test_imports_j_v2=round(imp_pass,1),
        valeur_liberee_j=round(max(0,(r['test_ft']+r['test_autre'])-(2*ft)) if npods else 0,1),
        stock_jours=r['stock_jours'],langues_court=r['langues_court'],
        y_tous=r['y_tous'][0],y_imp=r['y_imp'][0],y_ft=r['y_ft'][0],y_rec=r['y_rec'][0]))
json.dump(out,open('v2_quota.json','w'),ensure_ascii=False)
print('label | budget tests/j | imports/sem reçus (2 sem) | besoin/sem | frais en attente | FT/j actuel -> V2 | tests imports/j V2')
for o in out:
    print(f"{o['label'][:18]:18s} | {o['budget_tests_j']:5.1f} | {o['imports_sem2']:6.1f} | {o['besoin_imports_sem']:4d} | {o['imp_frais_attente']:4d} | {o['ft_jour_actuel']:4.1f} -> {o['ft_jour_v2']} | {o['test_imports_j_v2']:5.1f}")
