-- 1022 : un compte modèle ne peut être pris que par un seul podz actif (demande de Max du 8/12).
--
-- Max, le 8/12 : « si il est déjà dans Art direction and reference accounts d'un autre podz, on peut pas
-- l'ajouter, genre message d'erreur "déjà référencé dans podz xyz" ».
--
-- AVANT (1020). `podz_modele(…, 'ajouter')` ajoutait le compte à `pods.modeles` sans regarder les autres podz :
-- deux podz pouvaient refaire les mêmes posts du même compte.
--
-- DÉSORMAIS, l'ajout est refusé quand le compte est déjà un compte modèle d'un AUTRE podz actif :
-- « @compte est déjà référencé dans le podz « Remakes @xyz (Sophia) » (remakes_xyz) : retire-le de ce podz
-- d'abord. » (errcode 23505). Le message remonte tel quel sur la page d'un label, dans la Bible (« Comptes
-- modèles », « Compte modèle d'un podz… ») et dans le batch « Importer » (`bible_lancer_batch` : le compte passe
-- en erreur avec ce message, les autres continuent).
-- Ne sont pas concernés : un podz arrêté (ses comptes ne sont plus refaits) ; un compte déjà dans CE podz (rien ne
-- change, comme avant) ; le retrait. Le seul doublon du 8/12, dorian.frog dans originaux_dorian (Sophia) et
-- originaux_dorian_art (Artura, ses icebergs), reste tel quel : la règle vaut pour les ajouts.
-- Le reste de la fonction est celui de 1020.
--
-- Retour arrière : reprendre `podz_modele` de 1020.

set lock_timeout = '5s';

create or replace function public.podz_modele(p_pod text, p_compte text, p_action text default 'ajouter')
returns text[]
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_compte text := lower(trim(coalesce(p_compte, '')));
  v_modeles text[];
  v_ailleurs text;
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

  -- 1022 : un compte qui n'est pas encore dans ce podz ne peut pas être pris s'il l'est par un autre podz actif.
  if p_action = 'ajouter'
     and not exists (select 1 from pods where slug = p_pod and v_compte = any (coalesce(modeles, '{}'))) then
    select string_agg(format('« %s » (%s)', coalesce(nullif(p.nom, ''), p.slug), p.slug), ', ' order by p.slug)
      into v_ailleurs
      from pods p
     where p.slug <> p_pod and p.actif and v_compte = any (coalesce(p.modeles, '{}'));
    if v_ailleurs is not null then
      raise exception '@% est déjà référencé dans le podz % : retire-le de ce podz d''abord.', v_compte, v_ailleurs
        using errcode = '23505';
    end if;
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
  'Ajoute (ou retire) un compte modèle d''un podz : pods.modeles (0985). Refuse un compte déjà modèle d''un autre podz actif (1022). Un compte jamais relevé pour ce podz part dans la file des relevés (1020). Appelée par la Bible et la page d''un label. Admin.';
