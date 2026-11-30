-- 0893 (30/11) : un lien parrain → recrue créé par l'OS (code, Join, message) n'avait jamais pu s'insérer : la table
-- exige les trois cases cochées par le parrain (creator_referrals_confirm_chk), un contact et une langue de la liste.
-- Le lien créé par l'OS les remplit (confirmé par la preuve : code, email ou nom), contact = l'email de la recrue,
-- langue de son compte sinon « en ». L'ancienne version est gardée dans fonctions_sauvegarde.
-- Et les deux tâches planifiées : rattachement Join (toutes les 15 min) et suivi Brevo des ouvertures (toutes les heures).

insert into public.fonctions_sauvegarde (nom, migration, def, at)
select 'parrainage_relier', '0893', pg_get_functiondef('public.parrainage_relier(uuid,uuid,uuid,text)'::regprocedure), now();

create or replace function public.parrainage_relier(p_referral uuid, p_parrain uuid, p_recrue uuid, p_note text)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_id uuid := p_referral;
  v_langue text;
begin
  if exists (select 1 from public.creator_referrals f where f.recrue_id = p_recrue and f.statut = 'accepte' and f.id is distinct from p_referral) then
    return null;
  end if;
  if v_id is not null then
    update public.creator_referrals
       set recrue_id = p_recrue, statut = 'accepte', decide_at = now(), updated_at = now(),
           note_admin = concat_ws(' · ', nullif(note_admin, ''), p_note)
     where id = v_id;
  else
    select co.langue into v_langue from public.comptes co where co.poster_id = p_recrue order by co.created_at limit 1;
    if v_langue is null or v_langue not in ('fr','en','de','it','es','es-419','pt','pt-BR','cs','nl','el','hu','pl','ro','sv','tr','da','no','ru','hr','sl','sk','sr','ar','he','fi','et','bg','lt','lv','ja','ko') then
      v_langue := 'en';
    end if;
    insert into public.creator_referrals (referrer_id, prenom, nom, pays, contact_email, confirme_present, confirme_fiable, confirme_majeur,
                                          statut, note_admin, decide_at, recrue_id)
    select p_parrain, coalesce(nullif(btrim(pr.prenom), ''), '?'), pr.nom, v_langue,
           coalesce(nullif(btrim(pr.email_perso), ''), nullif(btrim(pr.email), ''), 'inconnu@vikstudios.com'), true, true, true,
           'accepte', p_note, now(), p_recrue
      from public.profiles pr where pr.id = p_recrue
    returning id into v_id;
  end if;
  return v_id;
end;
$$;

select cron.schedule('parrainage-join-rattacher', '9,24,39,54 * * * *', 'select public.parrainage_join_rattacher(200)');
select cron.schedule('parrainage-suivi-brevo', '29 * * * *', $c$
  select net.http_post(url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/parrainage',
    headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
    body := '{"action":"suivi","jours":3}'::jsonb, timeout_milliseconds := 120000)
$c$);
