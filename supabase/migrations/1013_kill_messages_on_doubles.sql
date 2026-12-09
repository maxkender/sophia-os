-- 1013 (08/12, OK de Max : « oui ok pour tout ») :
-- 1. Le message au posteur après un Kill de la liste du vendredi part (interrupteur `vendredi_kill_message` sur « on »).
-- 2. Le message de recréation dit « payé pour toute la semaine, recréez le compte et postez dès que vos posts sont là »
--    (plus de chauffe jusqu'au dimanche). Mêmes variables : {prenom}, {nouveau}, {date}.
-- 3. « Pareil pour les doubles » : une recréation par compte, plus une par posteur. Un compte né d'une recréation n'en
--    a plus (Kill) ; l'autre compte d'un double garde la sienne.
--    * vendredi_entrees : nouveau champ `compte_recree` (le compte est-il lui-même un compte recréé) ; `recreations`
--      (nombre du posteur) reste pour l'historique montré à Max.
--    * vendredi_preparer_recreation : « deja_recree » si le compte est lui-même un compte recréé.
-- Fonctions patchées en place (ancienne définition gardée dans fonctions_sauvegarde).

update public.reglages set valeur = to_jsonb('on'::text), updated_at = now()
 where cle = 'vendredi_kill_message';

update public.reglages set valeur = to_jsonb(
  'Hi {prenom}! Your current TikTok account isn''t getting enough views, so we''re moving you to a brand-new account: @{nouveau}.

You''re paid for the whole week, as usual on Monday. Nothing is lost.

What to do now:
1. Stop posting on your old account.
2. In TikTok, go to your profile, tap your username at the top, then "Add account" and sign up with an email or phone number that isn''t already used on TikTok.
3. Use exactly this username: @{nouveau}. The name, photo and bio are on your dashboard.
4. Start posting on the new account as soon as your posts are on your dashboard (Monday {date}) 🙂'::text), updated_at = now()
 where cle = 'recreer_popup_texte';

do $p$
declare
  d text;
  avant text := $a$'recreations', (select count(*) from public.ckd_recreations x where x.poster_id = b.poster_id),$a$;
  apres text := $a$'recreations', (select count(*) from public.ckd_recreations x where x.poster_id = b.poster_id),
           -- 1013 : une recréation par compte (doubles) : ce compte est-il lui-même un compte recréé ?
           'compte_recree', exists (select 1 from public.ckd_recreations x where x.nouveau_compte_id = b.id),$a$;
begin
  d := pg_get_functiondef('public.vendredi_entrees(date)'::regprocedure);
  if position('1013' in d) = 0 then
    if position(avant in d) = 0 then raise exception '1013 : vendredi_entrees ne correspond pas'; end if;
    insert into public.fonctions_sauvegarde (nom, migration, def) values ('vendredi_entrees', '1013', d);
    execute replace(d, avant, apres);
  end if;

  d := pg_get_functiondef('public.vendredi_preparer_recreation(uuid)'::regprocedure);
  if position('1013' in d) = 0 then
    avant := $a$if exists (select 1 from public.ckd_recreations x where x.poster_id = c.poster_id) then return 'deja_recree'; end if;$a$;
    apres := $a$-- 1013 : une recréation par compte (doubles) : seul un compte déjà né d'une recréation est refusé.
  if exists (select 1 from public.ckd_recreations x where x.nouveau_compte_id = c.id) then return 'deja_recree'; end if;$a$;
    if position(avant in d) = 0 then raise exception '1013 : vendredi_preparer_recreation ne correspond pas'; end if;
    insert into public.fonctions_sauvegarde (nom, migration, def) values ('vendredi_preparer_recreation', '1013', d);
    execute replace(d, avant, apres);
  end if;
end
$p$;
