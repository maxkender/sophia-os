-- 0933 (03/12, Max) : le salon Slack de paie des posteurs MELLOW. #ruul-posters devient #mellow-posters (Max le renomme
-- dans Slack au lancement ; l'id C0CA5SH59N0 ne change pas). Les posteurs US payés par Ruul ont leur propre salon,
-- #us-payments (option A, migration 0936).
-- Les noms des salons sont dans le code (src/features/onboarding/contenu.ts, supabase/functions/_shared/salons_slack.ts).
-- AJOUT SEULEMENT, rien n'est envoyé ni modifié dans Slack par cette migration :
--   1. Réglage mellow_slack_salons (liste d'ids, comme ruul_slack_salons) : #mellow-posters et #posting-help.
--   2. slack_salons_a_faire (sauvegardée d'abord) : un posteur Mellow au Slack relié est proposé pour ces salons ; avant,
--      canal_paie = 'mellow' n'était dans aucun salon (la condition ne gardait que ruul et upwork). Rien ne change pour
--      un posteur Ruul ni Upwork. La tâche hub-slack-cohorte (toutes les 15 min) fera les invitations.
--   3. Une consigne et une réponse officielle (portée mellow) : le salon d'un posteur Mellow est #mellow-posters.
-- Rejouable.

-- 1. Les salons d'un posteur Mellow.
insert into public.reglages (cle, valeur) values ('mellow_slack_salons', '["C0CA5SH59N0", "C0CGA81NTDH"]'::jsonb)
on conflict (cle) do nothing;

-- 2. La sauvegarde, puis la fonction élargie à Mellow.
insert into public.fonctions_sauvegarde (nom, migration, def)
select 'slack_salons_a_faire', '0933', pg_get_functiondef('public.slack_salons_a_faire()'::regprocedure)
where not exists (select 1 from public.fonctions_sauvegarde s where s.nom = 'slack_salons_a_faire' and s.migration = '0933');

create or replace function public.slack_salons_a_faire()
returns table (poster_id uuid, slack_user_id text, salon text)
language sql
stable
security definer
set search_path = public
as $$
  select pr.id, pr.slack_user_id, s.salon
    from public.profiles pr
    cross join lateral jsonb_array_elements_text(
      case when pr.canal_paie = 'ruul'
           then coalesce((select r.valeur from public.reglages r where r.cle = 'ruul_slack_salons'), '["C0CA5SH59N0", "C0CGA81NTDH"]'::jsonb)
           -- 0933 : Mellow → #mellow-posters (ex-#ruul-posters, même id) et #posting-help.
           when pr.canal_paie = 'mellow'
           then coalesce((select r.valeur from public.reglages r where r.cle = 'mellow_slack_salons'), '["C0CA5SH59N0", "C0CGA81NTDH"]'::jsonb)
           else coalesce((select r.valeur from public.reglages r where r.cle = 'upwork_slack_salons'), '["C0CG13NM2HM"]'::jsonb) end) as s(salon)
    left join public.ruul_slack_salons x on x.poster_id = pr.id and x.salon = s.salon
   where pr.is_active
     and pr.canal_paie in ('ruul', 'upwork', 'mellow')
     and exists (select 1 from public.user_roles ur where ur.user_id = pr.id and ur.role::text = 'poster')
     and nullif(btrim(coalesce(pr.slack_user_id, '')), '') is not null
     and not coalesce(x.ok, false) and coalesce(x.tentatives, 0) < 5
   order by coalesce(x.tentatives, 0), pr.created_at desc
   limit 500;
$$;
revoke execute on function public.slack_salons_a_faire() from public, anon, authenticated;
grant execute on function public.slack_salons_a_faire() to service_role;

-- 3. Le bot : le salon de la plateforme d'un posteur Mellow.
insert into public.support_consignes (texte, actif)
select $t$[Règle fixe] SLACK, POSTEUR MELLOW (plateforme de paie « Mellow » sur sa fiche) : son salon de plateforme est #mellow-posters (jamais #ruul-posters, #us-payments ni #upwork-posters) ; #posting-help pour les problèmes de posts. Les posteurs payés par Ruul (États-Unis) ont #us-payments.$t$, true
where not exists (select 1 from public.support_consignes c where c.texte like '[Règle fixe] SLACK, POSTEUR MELLOW%');

insert into public.reponses_officielles (question, reponse, ordre, actif, valide_at, portee, categorie, formulations)
select 'I have a question or a problem. What do I do?',
       E'1. Click Help on your dashboard: you get an answer right away, and if needed it goes to our team.\n2. Slack, in the right channel: #posting-help for problems with your posts, #mellow-posters for your payments with Mellow. Please make sure you join Slack.\n3. Money or anything personal: ask Help. We answer you privately (by email and in Help), never in a public channel.',
       1, true, now(), 'mellow', 'autre', '{}'::text[]
where not exists (select 1 from public.reponses_officielles r where r.question = 'I have a question or a problem. What do I do?' and r.portee = 'mellow');
