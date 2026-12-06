from pull import get
import json
X=get('passages?select=id,contenu_id,compte_id,langue,vues,r,r_calcule_le,publie_at,est_rappel,file_bleo,valeur_tirage,bras,repli_motif,application_id,bleo_run_id,date_publication_prevue,statut&date_publication_prevue=gte.2026-11-28&order=id.asc')
json.dump(X,open('recent.json','w')); print(len(X))
