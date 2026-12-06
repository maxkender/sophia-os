"""Anciens podz : full tests livrés par jour, semaine par semaine (date de création, heure de Paris)."""
from base import *
from zoneinfo import ZoneInfo
import datetime as _d
PAR=ZoneInfo('Europe/Paris')
OLD=['originaux_smart_girl','originaux_beau_smart_girl','originaux_weird_alpha','originaux_alpha_male','originaux_alpha_yellow','originaux_rh','originaux_clean_study']
def jp(t): return t.replace(tzinfo=_d.timezone.utc).astimezone(PAR).date()
W=Co.Counter(); WD=Co.Counter()
for c in C.values():
    if c['pod'] in OLD and c['t'] and c['t']>=DT(2026,10,26):
        d=jp(c['t']); lundi=d-_d.timedelta(days=d.weekday())
        if c['type_bleo']=='full_test': W[lundi]+=1
        elif c['type_bleo']=='declinaison': WD[lundi]+=1
for l in sorted(W): print(l, 'full tests/jour', round(W[l]/7,1), '| par podz', round(W[l]/49,1), '| déclinaisons/jour', round(WD[l]/7,1))
