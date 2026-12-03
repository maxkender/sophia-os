-- 0936 (03/12, Max, option A) : au lancement de Mellow, #ruul-posters (C0CA5SH59N0) est renommé #mellow-posters (posteurs
-- Mellow) et les posteurs US payés par Ruul (canal_paie = 'ruul') ont un NOUVEAU petit salon, #us-payments, pas encore
-- créé. Rien n'est envoyé ni créé dans Slack par cette migration.
--   1. Réglage us_payments_salon = { "nom": "#us-payments", "id": null } : l'id se règle quand le salon existe
--      (update public.reglages set valeur = jsonb_set(valeur, '{id}', '"C…"') where cle = 'us_payments_salon').
--      Le code (slack-faq, hub-slack-cohorte) le lit ; null : il l'ignore.
--   2. ruul_slack_salons → seulement #posting-help : un posteur Ruul n'est plus ajouté à C0CA5SH59N0 (#mellow-posters).
--      (Ancienne valeur : ["C0CA5SH59N0", "C0CGA81NTDH"], gardée dans le réglage ruul_slack_salons_avant_0936.)
--   3. slack_salons_a_faire (sauvegardée d'abord) : Ruul → #posting-help, + #us-payments seulement quand son id est réglé.
--      La tâche Slack de 15 min saute donc #us-payments tant que l'id est null. Mellow (0933) et Upwork : inchangés.
--   4. Pour que le bot du support réponde dans #us-payments, ajouter aussi son id au réglage support_salons (à la main,
--      le jour où le salon est créé ; pas ici, l'id est inconnu).
-- Rejouable.

-- 1. Le salon des posteurs US.
insert into public.reglages (cle, valeur) values ('us_payments_salon', '{"nom": "#us-payments", "id": null}'::jsonb)
on conflict (cle) do nothing;

-- 2. Les salons d'un posteur Ruul : #posting-help seulement (l'ancienne valeur est gardée d'abord).
insert into public.reglages (cle, valeur)
select 'ruul_slack_salons_avant_0936', r.valeur from public.reglages r where r.cle = 'ruul_slack_salons'
on conflict (cle) do nothing;
update public.reglages set valeur = '["C0CGA81NTDH"]'::jsonb, updated_at = now()
 where cle = 'ruul_slack_salons' and valeur @> '["C0CA5SH59N0"]'::jsonb;

-- 3. La sauvegarde, puis la fonction (même forme que 0933, seule la branche Ruul change).
insert into public.fonctions_sauvegarde (nom, migration, def)
select 'slack_salons_a_faire', '0936', pg_get_functiondef('public.slack_salons_a_faire()'::regprocedure)
where not exists (select 1 from public.fonctions_sauvegarde s where s.nom = 'slack_salons_a_faire' and s.migration = '0936');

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
           -- 0936 : #posting-help (ruul_slack_salons), + #us-payments quand son id est réglé ; jamais #mellow-posters.
           then (select coalesce((select r.valeur from public.reglages r where r.cle = 'ruul_slack_salons'), '["C0CGA81NTDH"]'::jsonb) - 'C0CA5SH59N0'
                        || case when u.id ~ '^C[A-Z0-9]{6,}$' then jsonb_build_array(u.id) else '[]'::jsonb end
                   from (select (select r.valeur ->> 'id' from public.reglages r where r.cle = 'us_payments_salon') as id) u)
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
