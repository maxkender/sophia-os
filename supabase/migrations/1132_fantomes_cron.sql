-- 1132 · Les fantômes (1129) tournent seuls : passage le mercredi soir, réactivation chaque jour, liste pour l'OS.
--
-- Adrien, 17/12 : « J'applique 1129 et 1131, j'allume la règle et je programme son passage chaque mercredi soir !
-- Et rattrape le passage d'hier. Fais en sorte que ces comptes soient grisés avec icône fantôme dans l'os ».
--
-- FAIT LE 17/12 vers 23 h 30 (Paris), avant cette migration :
--   * 1129 et 1131 appliquées, réglage comptes_inactivation_auto allumé (actif true) ;
--   * passage rattrapé du mercredi 16/12 : comptes_inactivation_auto(true, '2026-12-16') → 923 fantômes
--     (A assigne_sans_post 138, B jamais_demarre 785 ; Mellow 835, Upwork 82, Ruul 6). Comptes actifs 2 055 → 1 132.
--     Exclus : 7 posteurs dont le départ est reporté (depart_pas_encore), 6 sans lundi de départ ;
--   * réactivation lancée juste après : 0 (rien à réactiver).
--   * Le plan du 18/12 (tirage de 17 h 40) avait 274 créneaux sur 137 de ces comptes, dont 36 des 211 places
--     « patate chaude » (23 contenus chauds) : minuit ne sert que les comptes actifs, ces créneaux ne sont pas
--     servis demain (pas redistribués). Tirage pas relancé (minuit dans la demi-heure).
--
-- 1. LE PASSAGE DU MERCREDI SOIR : chaque mercredi à 20 h 13 UTC (21 h 13 à Paris l'hiver, 22 h 13 l'été).
--    p_jour par défaut = le jour à Paris, donc le mercredi : règle A pour un compte parti le lundi (lundi, mardi,
--    mercredi sans rien publier), règle B pour un lundi de départ passé de deux jours. Le soir plutôt qu'avant le
--    tirage de 14 h : le posteur a son mercredi entier pour publier. Le plan du jeudi garde donc leurs créneaux, que
--    minuit ne sert pas (comme ce soir).
--    Le même passage ferme les lignes des fantômes coupés au Kill du samedi (coupe_at) et de ceux remis à la main.
-- 2. LA RÉACTIVATION : chaque jour à 11 h 41 UTC (12 h 41 à Paris l'hiver), avant le tirage de 14 h. Un fantôme qui
--    a publié malgré tout, dont le dossier Mellow est devenu prêt, dont le départ a été reporté ou l'attente levée
--    redevient actif et reçoit des posts dès le plan du lendemain.
--    Les deux passages ne font rien si le réglage est éteint (update reglages set valeur = valeur || '{"actif":false}'
--    where cle = 'comptes_inactivation_auto').
-- 3. comptes_fantomes() : la liste des fantômes ouverts, pour l'OS (comptes grisés avec l'icône fantôme). Ni les
--    coupés (Kill décidé, ne pas renouveler), ni les comptes remis actifs. Staff seulement (admin, Head of Ops, HM).
--
-- Retour arrière : select cron.unschedule('fantomes-mercredi'); select cron.unschedule('fantomes-reactivation');
--                  drop function public.comptes_fantomes();

create or replace function public.comptes_fantomes()
returns table(compte_id uuid, poster_id uuid, regle text, depuis date, desactive_at timestamptz)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated')
     and not (public.is_admin() or public.has_role(auth.uid(), 'hiring_manager')) then
    raise exception 'comptes_fantomes : réservé au staff';
  end if;
  return query
  select i.compte_id, i.poster_id, i.regle, i.jour, i.desactive_at
    from public.comptes_inactivations_auto i
    join public.comptes c on c.id = i.compte_id
   where i.reactive_at is null and i.coupe_at is null
     and not c.is_active
     and not coalesce(c.non_renouveler, false);
end;
$$;
revoke all on function public.comptes_fantomes() from public, anon;
grant execute on function public.comptes_fantomes() to authenticated, service_role;
comment on function public.comptes_fantomes() is
  '1132 : les fantômes ouverts (1129 : passés inactifs le mercredi, ni réactivés ni coupés), pour griser leurs comptes dans l''OS.';

do $c$
begin
  if exists (select 1 from cron.job where jobname = 'fantomes-mercredi') then
    perform cron.unschedule('fantomes-mercredi');
  end if;
  perform cron.schedule('fantomes-mercredi', '13 20 * * 3', 'select public.comptes_inactivation_auto(true)');

  if exists (select 1 from cron.job where jobname = 'fantomes-reactivation') then
    perform cron.unschedule('fantomes-reactivation');
  end if;
  perform cron.schedule('fantomes-reactivation', '41 11 * * *', 'select public.comptes_reactivation_auto(true)');
end
$c$;

notify pgrst, 'reload schema';
