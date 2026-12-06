import json, collections as Co, statistics as st, math
from datetime import datetime as DT, timedelta as T, date
D=json.load(open('data.json'))
def ts(s): return DT.fromisoformat(s.replace('Z','+00:00')[:19]) if s else None
NOW=DT(2026,12,5,13,40); CUT=NOW-T(hours=72)
APP={a['id']:a['slug'] for a in D['applications']}
LAB={l['id']:l for l in D['labels']}
LNOM={l['id']:l['nom'] for l in D['labels']}
P100={x['label_id'] for x in D['labels_100_podz']}
MIXTES={'smart_girl','beau_smart_girl','weird_alpha','alpha_male','alpha_male_yellow','RH','clean_study'}
MIXTES_ID={i for i,n in LNOM.items() if n in MIXTES and APP.get(LAB[i]['application_id'])=='sophia'}
CL=Co.defaultdict(set)
for x in D['contenu_labels']: CL[x['contenu_id']].add(x['label_id'])
KL=Co.defaultdict(set)
for x in D['compte_labels']: KL[x['compte_id']].add(x['label_id'])
C={c['id']:c for c in D['contenus']}
for c in C.values(): c['t']=ts(c['created_at'])
P=[p for p in D['passages'] if not p.get('est_rappel') and p['file_bleo']!='rappel']
for p in P:
    p['t']=ts(p['publie_at']); p['rt']=ts(p['r_calcule_le'])
    j=p['date_publication_prevue']
    jd=DT.fromisoformat(j[:10]) if j else DT(p['t'].year,p['t'].month,p['t'].day)
    p['jour']=jd; p['draw']=jd-T(days=1)+T(hours=13)
    p['mur']=p['t']<=CUT
    p['r']=float(p['r']) if p['r'] is not None else None
    p['v']=p['vues'] or 0
    inter=CL[p['contenu_id']]&KL[p['compte_id']]
    labs=inter or CL[p['contenu_id']]
    p['label']=sorted(labs,key=lambda i:LNOM.get(i,''))[0] if labs else None
    p['app']=APP.get(p['application_id'])
def scope(lid):
    if lid in MIXTES_ID: return 'mixte'
    if lid in P100: return 'p100'
    return 'import'
for p in P: p['scope']=scope(p['label']) if p['label'] else '?'
BYC=Co.defaultdict(list)
for p in P: BYC[p['contenu_id']].append(p)
for v in BYC.values(): v.sort(key=lambda p:p['t'])
# first 10k passage per content (mature only counts as known)
FIRST10={}
for cid,ps in BYC.items():
    f=next((p for p in ps if p['v']>=10000),None)
    if f: FIRST10[cid]=f
def wilson(k,n,z=1.96):
    if n==0: return (0,0)
    ph=k/n; d=1+z*z/n; c=ph+z*z/(2*n); m=z*math.sqrt(ph*(1-ph)/n+z*z/(4*n*n))
    return (100*(c-m)/d,100*(c+m)/d)
def kind(c):
    if c is None: return '?'
    if not c['pod']: return 'import'
    t=c['type_bleo']
    if t=='declinaison': return 'G%d'%(c['generation'] or 1)
    return t or 'podz?'
def status_at(p):
    """statut du contenu au tirage de ce passage"""
    ps=BYC[p['contenu_id']]
    known=[q for q in ps if q is not p and q['t']<p['t'] and q['r'] is not None and q['rt'] and q['rt']<=p['draw']]
    known.sort(key=lambda q:q['t'])
    if any(q['v']>=10000 for q in known): return 'W10'
    rs=[q['r'] for q in known]
    if len(rs)>=2 and rs[0]>=2 and rs[1]>=2: return 'R2x2'
    if any(r>=2 for r in rs): return 'R2x1'
    if len(rs)>=2: return 'L'
    return 'NEW'
def newlang(p):
    return not any(q['langue']==p['langue'] and q['t']<p['t'] for q in BYC[p['contenu_id']] if q is not p)
def fmt(x,d=1): return ('%.'+str(d)+'f')%x
