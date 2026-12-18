-- 1138 : un rappel J+7 rechargé n'est plus recréé par minuit (décision d'Adrien, 18/12).
--
-- CE QUI SE PASSAIT
--   Un rappel, c'est le même post republié sur le même compte 7 jours après, quand il a fait
--   50 000 vues ou plus (`programmerRappels`, étape tierlist de minuit). « Un seul rappel par
--   post » se lisait sur les rappels EXISTANTS. Quand le posteur rechargeait le rappel
--   (`revoquer-post`), le passage du rappel était supprimé : la nuit suivante, minuit voyait un
--   post à 50 000 vues sans rappel et le reprogrammait, souvent pour le jour même.
--   - Du 1er au 18/12 : 500 rappels au plan, 62 revenus au moins 2 fois, 10 revenus de 4 à
--     9 fois sans jamais être publiés.
--   - Chaque jour, 25 à 40 % des rappels du plan disparaissaient (recharges), et le stock
--     grossissait : 24 rappels au plan le 11/12, 66 le 18/12.
--   - Nuit du 18/12 : 53 rappels créés (22 à 32 d'habitude), dont 19 pour le jour même (1 à 4
--     d'habitude), tous déjà prévus un jour précédent puis rechargés. Chacun a pris la place
--     d'un contenu du tirage de 14 h, que le posteur rechargeait ensuite.
--
-- CE QUE FAIT CETTE MIGRATION
--   1. `passages.rappel_refuse_le` : posé sur le post d'ORIGINE quand son rappel est rechargé
--      par le posteur, révoqué par un admin ou remplacé par le support (`revoquer-post`, via
--      `noterRappelRefuse`). `lirePercesRecents` (minuit) écarte ces posts : ils ne sont plus
--      rappelés. Un rappel qui perce à son tour garde son propre droit au rappel (la note est
--      posée sur la source du rappel refusé, pas sur toute la chaîne).
--   2. Rattrapage : les posts dont un rappel a déjà disparu d'un plan BLEO (vu au plan, absent
--      ce jour-là) et qui n'ont plus aucun rappel. Sans lui, minuit les reprogrammerait encore
--      une fois cette nuit. 29 posts au 18/12 (vers 11 h), tous sur des comptes actifs.
--
-- Ordre de mise en ligne : cette migration AVANT le déploiement des fonctions Edge (la lecture
-- des percées filtre sur la colonne ; sans elle, les rappels s'arrêteraient, fail-closed).
--
-- ✅ Appliquée le 2026-12-18 vers 11 h 30 (MCP apply_migration) : colonne posée, 29 posts marqués au
--    rattrapage. Effective pour minuit une fois les fonctions Edge déployées (merge sur main).
--
-- Retour arrière : update public.passages set rappel_refuse_le = null where rappel_refuse_le is not null;
--   (la colonne peut rester : nulle partout, elle ne filtre plus rien).

alter table public.passages add column if not exists rappel_refuse_le timestamptz;
comment on column public.passages.rappel_refuse_le is
  'Rappels J+7 (1138) : le rappel de ce post a été rechargé par le posteur, révoqué par un admin ou remplacé par le support. Minuit ne le rappelle plus.';

-- Rattrapage : rappels déjà disparus d'un plan, sans rappel actuel.
with vus as (
  select distinct p.compte_id, p.contenu_id
    from public.bleo_plan_ui p
   where p.categorie = 'rappel'
     and p.jour_vise >= current_date - 30
     and p.jour_vise <= (now() at time zone 'Europe/Paris')::date
     and not exists (select 1 from public.passages x
                      where x.compte_id = p.compte_id and x.contenu_id = p.contenu_id
                        and x.date_publication_prevue::date = p.jour_vise and x.est_rappel)
)
update public.passages s
   set rappel_refuse_le = now()
  from vus v
 where s.compte_id = v.compte_id and s.contenu_id = v.contenu_id
   and s.statut = 'publie'
   and s.vues >= coalesce((select (valeur->>'rappel_vues')::int from public.reglages where cle = 'tierlist'), 50000)
   and s.date_publication_prevue >= current_date - 30
   and s.rappel_refuse_le is null
   and not exists (select 1 from public.passages r where r.rappel_source_id = s.id);
