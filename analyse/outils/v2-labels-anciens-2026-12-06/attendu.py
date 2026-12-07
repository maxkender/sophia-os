# Posts à 10 k attendus, plans du 6/12 avant V2 (69180ded) et V2 (756de2d7), taux par label mesurés 16/11-2/12
taux = {  # neuve10k, servie10k, sans10k, test_import, test_podz (%)
 'alpha_male':(23.8,13.2,3.6,14.2,0.0),'alpha_male_yellow':(10.4,3.9,1.8,8.2,0.0),
 'beau_smart_girl':(6.3,4.9,0.8,9.8,0.4),'clean_study':(14.5,7.2,1.8,5.0,0.9),
 'RH':(15.1,3.8,2.5,32.1,0.0),'smart_girl':(15.2,6.6,4.2,8.2,0.8),'weird_alpha':(6.1,4.4,0.9,11.4,0.0)}
# rec_10k, rec_sans, servi_10k, servi_sans, test_podz, test_import, non_g, rappel
plans = {
 'alpha_male':((29,68,18,4,23,0,2,6),(43,32,83,3,0,0,2,6)),
 'alpha_male_yellow':((10,55,9,2,6,24,2,0),(20,29,21,1,0,27,4,0)),
 'beau_smart_girl':((11,30,5,5,24,0,5,0),(16,24,11,1,0,20,2,0)),
 'clean_study':((3,26,1,0,13,0,1,0),(8,22,5,2,1,0,2,0)),
 'RH':((19,34,9,8,15,0,7,0),(27,15,35,0,0,0,5,0)),
 'smart_girl':((30,59,10,5,30,0,4,4),(45,27,50,0,0,1,1,4)),
 'weird_alpha':((14,37,6,10,7,0,4,0),(13,15,15,1,0,0,3,0)),
}
def att(lab,p):
    n,s,sa,ti,tp = [x/100 for x in taux[lab]]
    r10,rs,s10,ss,tpz,timp,ng,rap = p
    return r10*n + s10*s + (rs+ss+ng)*sa + timp*ti + tpz*tp + rap*s, sum(p)
T=[0,0,0,0]
for lab,(a,v) in plans.items():
    ea,na = att(lab,a); ev,nv = att(lab,v)
    T[0]+=ea;T[1]+=na;T[2]+=ev;T[3]+=nv
    print(f"{lab:18s} avant {ea:5.1f} ({na} cr, {100*ea/na:4.1f}/100)  V2 {ev:5.1f} ({nv} cr, {100*ev/nv:4.1f}/100)")
print(f"{'TOTAL':18s} avant {T[0]:5.1f} ({T[1]} cr, {100*T[0]/T[1]:4.1f}/100)  V2 {T[2]:5.1f} ({T[3]} cr, {100*T[2]/T[3]:4.1f}/100)")
