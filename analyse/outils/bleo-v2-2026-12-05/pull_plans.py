"""Plans des 7 derniers tirages (bleo_ombre_passages), lecture seule. Clé lue dans l'environnement."""
import sys, json
sys.path.insert(0,'../plan-bleo-2026-12-05')
from pull import get
runs=get('bleo_runs?select=id,jour_vise,mode,demarre_le&mode=eq.actif&jour_vise=gte.2026-11-30&order=jour_vise.asc')
out=[]
for r in runs:
    rows=get(f"bleo_ombre_passages?select=label_id,compte_id,langue,file_bleo,categorie,contenu_id,valeur_tirage,relache&run_id=eq.{r['id']}")
    for x in rows: x['jour']=r['jour_vise']
    out+=rows
json.dump({'runs':runs,'plans':out},open('plans.json','w'))
print(len(runs),len(out))
