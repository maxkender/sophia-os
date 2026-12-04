-- 0950 — Parcours sans « Start Tuesday » (décisions de Max du 04/12).
--
-- Tout le monde de la cohorte commence lundi : plus de Start Tuesday automatique
-- le dimanche (recrues-check), plus de bouton dans l'onglet Sunday. Les tables
-- debut_choix / posteur_annonces et leurs lignes restent (on retire des pages,
-- jamais des données).
--
-- Nouvelle règle : le posteur qui se connecte le LUNDI de sa cohorte (heure de
-- son pays) sans compte TikTok installé (Start warmup jamais cliqué : c'est le
-- clic qui confirme le compte) passe au lundi suivant, par le chemin Postpone
-- existant : debut_choix « reporter » (source auto_lundi) puis le report de
-- cohorte_reporter_auto. Le dashboard lui dit « Create your TikTok account;
-- you'll start next Monday ».
--
-- 1. cohorte_reporter_coeur : le corps de cohorte_reporter_auto (0413), sans le
--    contrôle service_role, appelable seulement depuis une fonction de la base.
--    cohorte_reporter_auto garde sa signature, ses droits et son contrôle.
-- 2. debut_lundi_sans_tiktok() (le posteur connecté) : applique la règle, rend
--    { reporte, nouveau_lundi, compte_existe }. Interrupteur d'arrêt : réglage
--    lundi_sans_tiktok_report = false (absent : actif). Aucune ligne de réglage
--    n'est ajoutée ici.
--
-- Additive : 2 fonctions ajoutées, 1 remplacée à l'identique (même comportement).

create or replace function public.cohorte_reporter_coeur(p_poster uuid, p_etape text, p_periode date)
returns date
language plpgsql
security definer
set search_path = public
as $$
declare
  v_auj date := (now() at time zone 'Europe/Paris')::date;
  v_nouveau date;
  c record;
begin
  perform 1 from public.profiles pr where pr.id = p_poster and pr.is_active and pr.cohorte_lundi = p_periode for update;
  if not found then
    return null;
  end if;
  v_nouveau := p_periode + 7;
  if v_nouveau <= v_auj then
    v_nouveau := v_auj + (8 - extract(isodow from v_auj)::int);
  end if;
  insert into public.recrues_rouges (poster_id, etape, periode, decision, decision_at)
  values (p_poster, p_etape, p_periode, 'reporter', now())
  on conflict (poster_id, etape, periode) do update set decision = 'reporter', decision_at = now()
   where recrues_rouges.decision is null;
  update public.recrues_rouges set decision = 'reporter', decision_at = now()
   where poster_id = p_poster and decision is null;
  update public.profiles set cohorte_lundi = v_nouveau where id = p_poster;
  for c in
    select co.id from public.comptes co
     where co.poster_id = p_poster and co.type_compte = 'perso' and co.is_active
       and co.warmup_ends_at is not null
       and not exists (select 1 from public.passages p
                        where p.compte_id = co.id
                          and (p.publie_url is not null or p.publie_at is not null or p.statut::text = 'publie'))
  loop
    perform public.cohorte_reporter_compte(c.id);
    update public.comptes
       set warmup_ends_at = (v_nouveau::timestamp at time zone 'Europe/Paris')
     where id = c.id;
  end loop;
  update public.relances_prevues set statut = 'bloque', raison = 'reporte', maj_at = now()
   where poster_id = p_poster and periode = p_periode and statut = 'prevu';
  perform public.recrue_evenement_noter(p_poster, null, 'reporte', now(), p_etape, 'reporte:' || p_periode::text);
  return v_nouveau;
end;
$$;
revoke all on function public.cohorte_reporter_coeur(uuid, text, date) from public, anon, authenticated, service_role;

-- Même signature, mêmes droits, même contrôle qu'en 0413 ; le corps est dans cohorte_reporter_coeur.
create or replace function public.cohorte_reporter_auto(p_poster uuid, p_etape text, p_periode date)
returns date
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'cohorte_reporter_auto : réservé à recrues-check';
  end if;
  return public.cohorte_reporter_coeur(p_poster, p_etape, p_periode);
end;
$$;
revoke execute on function public.cohorte_reporter_auto(uuid, text, date) from public, anon, authenticated;
grant execute on function public.cohorte_reporter_auto(uuid, text, date) to service_role;

-- Le posteur connecté : lundi de sa cohorte (heure de son pays), aucun compte TikTok installé → lundi suivant.
-- La même règle que src/features/annonces/lundiSansTiktok.ts (doitReporterLundi), testée là.
create or replace function public.debut_lundi_sans_tiktok()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_cohorte date;
  v_canal text;
  v_pays text;
  v_jour date;
  v_existe boolean;
  v_nouveau date;
  v_rien constant jsonb := jsonb_build_object('reporte', false);
begin
  if v_uid is null then
    return v_rien;
  end if;
  -- Interrupteur d'arrêt (absent : actif).
  if exists (select 1 from public.reglages g where g.cle = 'lundi_sans_tiktok_report' and g.valeur = 'false'::jsonb) then
    return v_rien;
  end if;
  select pr.cohorte_lundi, coalesce(pr.canal_paie, 'upwork') into v_cohorte, v_canal
    from public.profiles pr
   where pr.id = v_uid and pr.is_active
     and exists (select 1 from public.user_roles ur where ur.user_id = pr.id and ur.role = 'poster');
  -- Ruul et Mellow : leur parcours les passe déjà au lundi suivant (parcours_ruul.ts).
  if v_cohorte is null or v_canal in ('ruul', 'mellow') then
    return v_rien;
  end if;
  select c.pays into v_pays from public.comptes c
   where c.poster_id = v_uid and c.is_active and coalesce(c.type_compte, 'perso') = 'perso'
   order by c.created_at limit 1;
  v_jour := (now() at time zone public.fuseau_pays(coalesce(v_pays, 'FR')))::date;
  if v_jour <> v_cohorte then
    return v_rien;
  end if;
  -- Compte TikTok installé (Start warmup cliqué), ou déjà un post publié : rien.
  if exists (select 1 from public.comptes c
              where c.poster_id = v_uid and c.is_active and coalesce(c.type_compte, 'perso') = 'perso'
                and c.warmup_started_at is not null)
     or exists (select 1 from public.comptes c join public.passages p on p.compte_id = c.id
                 where c.poster_id = v_uid and p.publie_url is not null) then
    return v_rien;
  end if;
  select coalesce(bool_or(w.existe), false) into v_existe
    from public.comptes c
    join lateral (select x.existe from public.ckd_warmup_releves x
                   where x.compte_id = c.id and x.existe is not null order by x.releve_at desc limit 1) w on true
   where c.poster_id = v_uid and c.is_active and coalesce(c.type_compte, 'perso') = 'perso';
  -- Le chemin Postpone : le choix noté (comme debut_choix_noter), puis le report.
  insert into public.debut_choix (poster_id, lundi, choix, source, decide_par, decide_at, texte)
  values (v_uid, v_cohorte, 'reporter', 'auto_lundi', null, now(), null)
  on conflict (poster_id, lundi) do update
     set choix = excluded.choix, source = excluded.source, decide_par = null, decide_at = now();
  perform public.recrue_evenement_noter(v_uid, null, 'debut_choix', now(),
    'Monday: no TikTok account set up (no Start warmup), postponed to the following Monday (automatic)',
    'debut:' || v_cohorte::text || ':reporter');
  v_nouveau := public.cohorte_reporter_coeur(v_uid, 'tiktok', v_cohorte);
  if v_nouveau is null then
    return v_rien;
  end if;
  return jsonb_build_object('reporte', true, 'nouveau_lundi', v_nouveau, 'compte_existe', v_existe);
end;
$$;
revoke all on function public.debut_lundi_sans_tiktok() from public, anon;
grant execute on function public.debut_lundi_sans_tiktok() to authenticated;
