-- 1020 : un compte modèle ajouté à un podz est relevé tout de suite, par l'OS (demande de Max du 8/12).
--
-- Max, le 8/12, sur la page du label white_bg (« DA et comptes de référence ») : « ajouter possibilité de
-- rajouter des comptes de référence à des labels 100 % podz depuis la page d'un label, et du coup ça doit
-- lancer le fetch du compte ! ».
--
-- AVANT (0985). `podz_modele` ajoutait le compte à `pods.modeles` ; ses posts n'étaient relevés qu'au relevé
-- suivant (`pods/manifestes.mjs --hebdo`, tâche planifiée du lundi et du jeudi), soit jusqu'à 4 jours plus tard.
-- Pendant ce temps, la boîte du podz (`podz_posts_prouves_restants`, qui lit `podz_posts_modeles`) ne voyait
-- aucun de ses posts : le 8/12, page_blanche (white_bg) était en full test faute de post à refaire.
--
-- DÉSORMAIS :
--   * `podz_releves_modeles` : la file des relevés de comptes modèles, une ligne par (podz, compte) relevé.
--     Statuts : a_lancer → en_cours (run Apify lancé) → fini (posts écrits) ; echec (3 essais ratés, ou aucun
--     post lu : compte privé, renommé ou supprimé) ; annule (compte retiré du podz avant la fin).
--   * `podz_modele(…, 'ajouter')` met le compte dans la file quand ce podz n'a encore aucun post de ce compte
--     (et qu'aucun relevé n'est déjà en attente) : depuis la page d'un label, depuis la Bible (« Comptes
--     modèles », « Compte modèle d'un podz… ») et depuis « Importer » sur un label 100 % podz (0996).
--     `podz_modele(…, 'retirer')` annule le relevé en attente.
--   * La fonction `pods`, action `releves_modeles` (admin ou cron) : lance les runs Apify des relevés à lancer
--     (tout le compte, 1 000 posts au plus, sans télécharger d'image), puis ramasse les runs finis et écrit
--     leurs posts dans `podz_posts_modeles`, comme le relevé complet du script (même `retenu`, même `url`).
--     La page appelle l'action dès l'ajout ; le cron `podz-releves-modeles` repasse chaque minute, et
--     seulement s'il y a un relevé en attente (sinon il n'appelle rien).
--   * Le relevé du lundi et du jeudi ne change pas : un compte relevé par l'OS n'est plus « jamais relevé »,
--     il prend ses derniers posts. Le script ajoute aussi aux manifestes les posts à 10 k ou plus que l'OS a
--     relevés depuis son dernier passage.
--
-- Retour arrière : `select cron.unschedule('podz-releves-modeles');`, reprendre `podz_modele` de 0985, puis
-- `drop table public.podz_releves_modeles`. Les posts déjà écrits restent justes.

set lock_timeout = '5s';

create table if not exists public.podz_releves_modeles (
  id bigint generated always as identity primary key,
  pod text not null references public.pods (slug) on delete cascade,
  compte text not null check (compte ~ '^[a-z0-9._]{2,24}$'),
  statut text not null default 'a_lancer' check (statut in ('a_lancer', 'en_cours', 'fini', 'echec', 'annule')),
  demande_le timestamptz not null default now(),
  demande_par uuid default auth.uid(),
  lance_le timestamptz,
  fini_le timestamptz,
  essais integer not null default 0,
  run_id text,
  dataset_id text,
  -- Posts lus pour ce compte ; à 10 k vues ou plus et du genre que le podz refait (`retenu`).
  posts integer,
  posts_10k integer,
  cout_usd numeric,
  erreur text
);

-- Un seul relevé en attente par (podz, compte).
create unique index if not exists podz_releves_modeles_attente
  on public.podz_releves_modeles (pod, compte) where statut in ('a_lancer', 'en_cours');
create index if not exists podz_releves_modeles_pod on public.podz_releves_modeles (pod, demande_le desc);

comment on table public.podz_releves_modeles is
  'File des relevés de comptes modèles des podz (1020) : un compte ajouté (podz_modele) est relevé en entier par la fonction pods (action releves_modeles, Apify), ses posts écrits dans podz_posts_modeles.';

alter table public.podz_releves_modeles enable row level security;
drop policy if exists podz_releves_modeles_admin on public.podz_releves_modeles;
create policy podz_releves_modeles_admin on public.podz_releves_modeles for select to authenticated using (public.is_admin());
revoke all on public.podz_releves_modeles from anon;
grant select on public.podz_releves_modeles to authenticated;
grant all on public.podz_releves_modeles to service_role;

create or replace function public.podz_modele(p_pod text, p_compte text, p_action text default 'ajouter')
returns text[]
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_compte text := lower(trim(coalesce(p_compte, '')));
  v_modeles text[];
begin
  if auth.uid() is not null and not public.is_admin() then
    raise exception 'podz : réservé aux admins' using errcode = '42501';
  end if;
  if coalesce(p_action, '') not in ('ajouter', 'retirer') then
    raise exception 'action inconnue : % (ajouter ou retirer)', p_action using errcode = '22023';
  end if;
  -- Un lien (https://www.tiktok.com/@compte/…) ou un @compte : le compte seul.
  v_compte := coalesce(substring(v_compte from 'tiktok\.com/@([a-z0-9._]+)'), v_compte);
  v_compte := regexp_replace(regexp_replace(v_compte, '^@+', ''), '\.+$', '');
  if v_compte !~ '^[a-z0-9._]{2,24}$' then
    raise exception 'compte TikTok invalide : « % »', p_compte using errcode = '22023';
  end if;

  update pods
     set modeles = case
                     when p_action = 'retirer' then array_remove(modeles, v_compte)
                     when v_compte = any (modeles) then modeles
                     else modeles || v_compte
                   end
   where slug = p_pod
  returning modeles into v_modeles;
  if not found then
    raise exception 'podz inconnu : %', p_pod using errcode = '22023';
  end if;

  if p_action = 'retirer' then
    -- Retiré : ses posts ne comptent plus pour ce podz (ils restent dans le manifeste), son relevé s'arrête.
    delete from podz_posts_modeles where pod = p_pod and compte = v_compte;
    update podz_releves_modeles
       set statut = 'annule', fini_le = now(), erreur = 'compte retiré du podz'
     where pod = p_pod and compte = v_compte and statut in ('a_lancer', 'en_cours');
  elsif not exists (select 1 from podz_posts_modeles where pod = p_pod and compte = v_compte) then
    -- 1020 : jamais relevé pour ce podz : relevé tout de suite (fonction pods, action releves_modeles).
    insert into podz_releves_modeles (pod, compte) values (p_pod, v_compte)
    on conflict (pod, compte) where statut in ('a_lancer', 'en_cours') do nothing;
  end if;
  return v_modeles;
end;
$function$;

revoke all on function public.podz_modele(text, text, text) from public, anon;
grant execute on function public.podz_modele(text, text, text) to authenticated, service_role;

comment on function public.podz_modele(text, text, text) is
  'Ajoute (ou retire) un compte modèle d''un podz : pods.modeles (0985). Un compte jamais relevé pour ce podz part dans la file des relevés (1020). Appelée par la Bible et la page d''un label. Admin.';

-- Chaque minute, seulement s'il y a un relevé en attente : la fonction pods lance et ramasse les runs Apify.
do $cron$
begin
  if exists (select 1 from cron.job where jobname = 'podz-releves-modeles') then
    perform cron.unschedule('podz-releves-modeles');
  end if;
  perform cron.schedule('podz-releves-modeles', '* * * * *', $c$
    select net.http_post(
      url := 'https://mbikecieskoobeizixig.supabase.co/functions/v1/pods',
      headers := jsonb_build_object('content-type', 'application/json', 'x-cron-secret', public.cron_secret_lire()),
      body := jsonb_build_object('action', 'releves_modeles'),
      timeout_milliseconds := 120000)
    where exists (select 1 from public.podz_releves_modeles where statut in ('a_lancer', 'en_cours'));
  $c$);
end
$cron$;
