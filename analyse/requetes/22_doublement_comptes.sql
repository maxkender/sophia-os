-- 22 : doublement des comptes (rapport 2026-12-06-doublement-comptes).
-- Question : quand un posteur passe à 2 comptes, son 1er compte perd-il des vues ? Le 2e compte vaut-il un
-- compte de nouveau posteur ?
-- Doublement = posteur à 2 comptes, le 2e (B) lancé au moins 14 jours après le 1er (A), et A qui continue
-- de poster (au moins 8 posts dans les 14 jours après le 1er post de B). Si A s'arrête quand B démarre,
-- c'est une recréation, pas un doublement : exclu.
-- Piège : depuis le 18/11 (0761), le 2e compte est proposé aux comptes qui ont fait le plus de vues de J-8
-- à J-2. Le 1er compte est donc choisi en plein pic et redescend ensuite, doublé ou pas. Comparer
-- « 14 jours après » à « 14 jours avant » sans correction donne une fausse baisse (-21 % le 6/12).
--
-- (1) Effet sur le 1er compte. Pour chaque date de démarrage E d'un 2e compte : tous les comptes seuls
-- ce jour-là (aucun autre compte du posteur n'a posté de E-42 à E+28) servent de témoins. Sur eux, on
-- ajuste ln(vues médianes après) sur ln(base) (E-42 à E-14, avant la sélection) et ln(pré) (E-14 à E,
-- la fenêtre du pic). res = écart du 1er compte doublé à la prédiction : 0 = pas d'effet,
-- exp(res) - 1 = effet en %. Moyenne des res sur les doublements, IC par bootstrap.
with pm as (
  select p.compte_id, c.poster_id, p.publie_at, p.vues from passages p join comptes c on c.id = p.compte_id
  where p.statut = 'publie' and p.publie_at is not null and p.vues is not null
    and not coalesce(p.est_rappel, false) and p.publie_at < now() - interval '3 days'
), prem as (
  select c.id, c.poster_id, min(p.publie_at) premier from comptes c
  join passages p on p.compte_id = c.id and p.statut = 'publie' and p.publie_at is not null group by c.id
), ord as (select *, row_number() over (partition by poster_id order by premier) rn,
                      count(*) over (partition by poster_id) nb from prem),
ev as (
  select a.id a_id, b.id b_id, a.poster_id, (b.premier at time zone 'Europe/Paris')::date e
  from ord a join ord b on a.poster_id = b.poster_id and a.rn = 1 and b.rn = 2
  where a.nb = 2 and b.premier - a.premier >= interval '14 days'
), dates as (select distinct e from ev),
st as (
  select d.e, pm.compte_id, pm.poster_id,
    percentile_cont(.5) within group (order by vues) filter (where publie_at >= d.e - 42 and publie_at < d.e - 14) base,
    count(*) filter (where publie_at >= d.e - 42 and publie_at < d.e - 14) n_base,
    percentile_cont(.5) within group (order by vues) filter (where publie_at >= d.e - 14 and publie_at < d.e) pre,
    count(*) filter (where publie_at >= d.e - 14 and publie_at < d.e) n_pre,
    percentile_cont(.5) within group (order by vues) filter (where publie_at >= d.e and publie_at < d.e + 14) post1,
    count(*) filter (where publie_at >= d.e and publie_at < d.e + 14) n_post1,
    percentile_cont(.5) within group (order by vues) filter (where publie_at >= d.e + 14 and publie_at < d.e + 28) post2,
    count(*) filter (where publie_at >= d.e + 14 and publie_at < d.e + 28) n_post2
  from dates d join pm on pm.publie_at >= d.e - 42 and pm.publie_at < d.e + 28
  group by d.e, pm.compte_id, pm.poster_id
), solo as (
  select st.* from st
  where not exists (select 1 from st o where o.e = st.e and o.poster_id = st.poster_id and o.compte_id <> st.compte_id)
    and not exists (select 1 from ev where ev.a_id = st.compte_id and ev.e = st.e)
), x as (
  select e, ln(base + 1) x1, ln(pre + 1) x2, ln(post1 + 1) y1, case when n_post2 >= 5 then ln(post2 + 1) end y2
  from solo where n_base >= 8 and n_pre >= 8 and n_post1 >= 5
), fit as (
  select e, count(*) n_ctrl, avg(x1) m1, avg(x2) m2, avg(y1) my1, avg(y2) my2,
    var_pop(x1) s11, var_pop(x2) s22, covar_pop(x1, x2) s12,
    covar_pop(x1, y1) s1y, covar_pop(x2, y1) s2y, covar_pop(x1, y2) s1y2, covar_pop(x2, y2) s2y2
  from x group by e
), coef as (
  select *, (s22*s1y - s12*s2y) / (s11*s22 - s12*s12) b1, (s11*s2y - s12*s1y) / (s11*s22 - s12*s12) b2,
            (s22*s1y2 - s12*s2y2) / (s11*s22 - s12*s12) c1, (s11*s2y2 - s12*s1y2) / (s11*s22 - s12*s12) c2 from fit
)
select ev.e, ev.a_id, c.n_ctrl, round(st.base) base, round(st.pre) pre, round(st.post1) post1, round(st.post2) post2,
  st.n_post1, st.n_post2,
  round((ln(st.post1 + 1) - (c.my1 + c.b1*(ln(st.base + 1) - c.m1) + c.b2*(ln(st.pre + 1) - c.m2)))::numeric, 2) res_j0_14,
  case when st.n_post2 >= 5 then round((ln(st.post2 + 1) - (c.my2 + c.c1*(ln(st.base + 1) - c.m1) + c.c2*(ln(st.pre + 1) - c.m2)))::numeric, 2) end res_j14_28,
  round((ln(st.post1 + 1) - ln(st.pre + 1))::numeric, 2) naif
from ev join st on st.e = ev.e and st.compte_id = ev.a_id join coef c on c.e = ev.e
where st.n_base >= 8 and st.n_pre >= 8 and st.n_post1 >= 5
order by ev.e;

-- (2) Le 2e compte contre un 1er compte de nouveau posteur lancé à ±4 jours : 28 premiers jours.
with pm as (
  select p.compte_id, p.publie_at, p.vues from passages p
  where p.statut = 'publie' and p.publie_at is not null and not coalesce(p.est_rappel, false)
), prem as (
  select c.id, c.poster_id, min(p.publie_at) premier from comptes c
  join passages p on p.compte_id = c.id and p.statut = 'publie' and p.publie_at is not null group by c.id
), ord as (select *, row_number() over (partition by poster_id order by premier) rn,
                      count(*) over (partition by poster_id) nb from prem),
dbl as (
  select b.id, b.premier, 'deuxieme' grp from ord a join ord b on a.poster_id = b.poster_id and a.rn = 1 and b.rn = 2
  where a.nb = 2 and b.premier - a.premier >= interval '14 days'
    and (select count(*) from passages p where p.compte_id = a.id and p.statut = 'publie'
          and p.publie_at >= b.premier and p.publie_at < b.premier + interval '14 days') >= 8
), neuf as (select id, premier, 'nouveau' grp from ord where rn = 1),
tous as (select * from dbl union all
         select * from neuf where exists (select 1 from dbl d where abs(extract(epoch from neuf.premier - d.premier)) < 4*86400)),
st as (
  select t.id, t.grp,
   count(pm.*) filter (where pm.publie_at < t.premier + interval '28 days') posts28,
   coalesce(sum(pm.vues) filter (where pm.publie_at < t.premier + interval '28 days'), 0) vues28,
   count(pm.*) filter (where pm.publie_at < t.premier + interval '28 days' and pm.vues >= 10000) viraux28,
   bool_or(pm.publie_at >= t.premier + interval '21 days' and pm.publie_at < t.premier + interval '28 days') actif_s4
  from tous t left join pm on pm.compte_id = t.id
  where t.premier < now() - interval '31 days'
  group by 1, 2
)
select grp, count(*) comptes, round(avg(posts28), 1) posts_28j, round(100.0*avg(actif_s4::int)) pct_actif_sem4,
  round(avg(vues28)) vues_28j_moy, round(percentile_cont(.5) within group (order by vues28)) vues_28j_med,
  round(avg(viraux28), 2) posts_10k
from st group by 1;

-- (3) Témoins naturels : les comptes proposés au doublement (doubles_jeudi, posteur_messages 'double')
-- qui n'ont pas eu de 2e compte, contre ceux qui l'ont eu. Même sélection, donc même retour après le pic.
-- Voir le rapport pour la requête complète (fenêtres sel = W-14..W, base = W-42..W-14, post = D..D+14).
