-- 1097 : une répartition explicite pour les comptes sans répartition dont TOUS les labels servent une seule et même
-- application qui n'est pas Sophia (Max, 13/12 : « go »).
--
-- CONSTAT (13/12). 110 comptes actifs ont parts_applications NULL alors que leurs labels ne servent que Calyra (109 :
-- male_fit 50, classic_female_fit 30, faceless_female_fit 29) ou Artura (1 : adhd). compte_applications() renvoie
-- Sophia par défaut quand la répartition est NULL : ces comptes comptent donc pour Sophia dans les fonctions SQL
-- (stats_choix_label / stats_choix_application, controle_lundi_compte, ckd_*, vendredi_*, simulation_*, podz_candidats…).
--
-- LE MOTEUR NE CHANGE PAS. Minuit (assignation_contenu.ts) et bleo_tirage restreignent déjà la répartition aux
-- applications servies par les labels : du 07 au 13/12, ces comptes ont reçu 1 268 posts Calyra, 14 Artura, 0 Sophia.
-- bleo_parts_effectives(NULL, '{calyra}') = bleo_parts_effectives('{"calyra":100}', '{calyra}') = {"calyra": 100}.
--
-- Règle (rejouable, ne touche jamais une répartition déjà posée) : compte actif, parts_applications NULL, au moins un
-- label, et l'ensemble des applications de ses labels (un label sans ligne dans label_applications sert Sophia) est
-- une seule application autre que Sophia → parts_applications = {"<slug>": 100}.
--
-- Retour arrière : remettre NULL sur les comptes listés dans la sortie de l'essai (ou ceux dont la répartition vaut
-- exactement {"calyra":100} / {"artura":100} et qui n'en avaient pas avant le 13/12).

with cible as (
  select c.id, min(a.slug) as slug
    from public.comptes c
    join public.compte_labels cl on cl.compte_id = c.id
    left join public.label_applications la on la.label_id = cl.label_id
    join public.applications a
      on a.id = coalesce(la.application_id, '00000000-0000-4000-8000-000000000001'::uuid)
   where c.is_active
     and c.parts_applications is null
   group by c.id
  having count(distinct a.slug) = 1
     and min(a.slug) <> 'sophia'
)
update public.comptes c
   set parts_applications = jsonb_build_object(cible.slug, 100)
  from cible
 where c.id = cible.id
   and c.parts_applications is null;
