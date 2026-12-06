import os, json, urllib.request, time, sys
U='https://mbikecieskoobeizixig.supabase.co/rest/v1/'
K=os.environ['SECRET_KEY_SUPABASE_SOPHIA_OS']
H={'apikey':K,'Authorization':'Bearer '+K}
def get(path, page=1000):
    out=[];off=0
    while True:
        for a in range(5):
            try:
                req=urllib.request.Request(U+path+f'&limit={page}&offset={off}',headers=H)
                d=json.load(urllib.request.urlopen(req,timeout=180)); break
            except Exception as e:
                print('retry',path[:40],e,file=sys.stderr); time.sleep(3*(a+1))
        else: raise SystemExit('fail '+path)
        out+=d
        if len(d)<page: return out
        off+=page
if __name__=="__main__":
    D={}
    D['applications']=get('applications?select=id,slug')
    D['labels']=get('labels?select=id,nom,slug,application_id,palier_podz,palier_podz_depuis,created_at')
    D['labels_100_podz']=get('labels_100_podz?select=label_id,label,pod,pod_actif,valides,livres,voie')
    D['compte_labels']=get('compte_labels?select=compte_id,label_id')
    D['comptes']=get('comptes?select=id,langue,application_id,is_active,posts_par_jour,demarre_le,premiers_posts_le,parts_applications,type_compte')
    D['contenu_labels']=get('contenu_labels?select=contenu_id,label_id')
    D['contenus']=get('contenus?select=id,created_at,famille_id,type_bleo,pod,verdict,etat_bleo,generation,parent_bleo_id,juge_le,titre,application_id,statut,langue_source,classe_defaut&order=id.asc')
    D['familles']=get('bleo_familles?select=id,label_id,verdict,verdict_le,theme_id,racine_contenu_id,close,created_at&order=id.asc')
    D['runs']=get('bleo_runs?select=id,jour_vise,mode,demarre_le,fini_le,erreur&order=demarre_le.asc')
    D['passages']=get('passages?select=id,contenu_id,compte_id,langue,vues,r,r_calcule_le,publie_at,est_rappel,file_bleo,valeur_tirage,bras,repli_motif,application_id,bleo_run_id,date_publication_prevue&publie_at=gte.2026-07-01&order=id.asc')
    json.dump(D,open('data.json','w'))
    print({k:len(v) for k,v in D.items()})
    