# Projection pour 100 creneaux des labels mixtes (base : 16/11-2/12, 9 642 posts mûrs)
# (part, % a 10k, nouveaux gagnants 10k /100)
base={
 'full tests podz':      (12.6, 0.2, 0.2),
 'tests imports':        ( 7.7,11.6, 9.8),
 'declinaisons non jugees':(24.0,2.6, 2.0),
 'r>=2 une fois':        (14.5, 2.8, 2.1),
 'r>=2 deux fois':       ( 1.6, 7.2, 6.0),
 'avant verdict (autres)':( 4.1,6.1, 1.7),
 'perdants':             ( 6.7, 1.5, 0.6),
 'recolte 10k':          (21.2,15.8, 0.0),
 '10k resservis':        ( 7.7, 7.5, 0.0),
}
def tot(m): 
    s=sum(v[0] for v in m.values())
    return s, sum(v[0]*v[1] for v in m.values())/100, sum(v[0]*v[2] for v in m.values())/100
print('base: parts %.1f, posts 10k /100 creneaux %.2f, nouveaux gagnants /100 %.2f'%tot(base))
def scen(imports):
    m=dict(base)
    m['full tests podz']=(4.0,0.4,0.3)          # 2/jour/pod -> 28 passages/jour sur ~670
    m['tests imports']=(imports,11.6,9.8)
    m['declinaisons non jugees']=(15.0,3.3,2.4)  # familles 10k seulement, defaut 1,5
    m['r>=2 une fois']=(4.5,2.8,2.1)             # un passage de confirmation
    m['perdants']=(4.0,1.5,0.6)                  # defauts recalcules
    rest=100-sum(v[0] for k,v in m.items() if k!='10k resservis')
    m['10k resservis']=(rest,6.0,0.0)            # plus de resservis -> rendement plus bas (6 % au lieu de 7,5)
    return m
for imp in (7.7,12.0):
    m=scen(imp); s,p,n=tot(m)
    print('scenario imports %.1f : 10k resservis %.1f %% ; posts 10k /100 %.2f ; nouveaux gagnants /100 %.2f'%(imp,m['10k resservis'][0],p,n))
