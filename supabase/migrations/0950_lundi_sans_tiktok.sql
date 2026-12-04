-- 0950 — Parcours sans « Start Tuesday » (décisions de Max du 04/12).
--
-- Tout le monde de la cohorte commence lundi : plus de Start Tuesday automatique
-- le dimanche (recrues-check), plus de bouton dans l'onglet Sunday. Les tables
-- debut_choix / posteur_annonces et leurs lignes restent (on retire des pages,
-- jamais des données).
--
-- Nouvelle règle : le posteur qui se connecte le LUNDI de sa cohorte (heure de
-- son pays) sans compte TikTok (pas de compte ni de @, ou compte vu introuvable
-- par la page ET Apify), Start warmup jamais cliqué, passe au lundi suivant, par
-- le chemin Postpone existant : debut_choix « reporter » (source auto_lundi) puis
-- le report de cohorte_reporter_auto. Le dashboard lui dit « Create your TikTok
-- account; you'll start next Monday ». Compte trouvé (ou pas encore lu) mais
-- Start warmup pas cliqué : pas de report ; s'il clique ce lundi-là, son
-- warm-up finit mardi 00:00 et ses posts arrivent dès mardi (trigger, point 3).
--
-- 1. cohorte_reporter_coeur : le corps de cohorte_reporter_auto (0413), sans le
--    contrôle service_role, appelable seulement depuis une fonction de la base.
--    cohorte_reporter_auto garde sa signature, ses droits et son contrôle.
-- 2. debut_lundi_sans_tiktok() (le posteur connecté) : applique la règle, rend
--    { reporte, nouveau_lundi, compte_existe }. Interrupteur d'arrêt : réglage
--    lundi_sans_tiktok_report = false (absent : actif). Aucune ligne de réglage
--    n'est ajoutée ici.
-- 3. Trigger comptes_warmup_zzzz_lundi_cohorte : Start warmup cliqué le lundi de
--    la cohorte (jour de Paris) → fin du warm-up mardi 00:00 (Paris).
--
-- Additive : 3 fonctions et 1 trigger ajoutés, 1 fonction remplacée à l'identique (même comportement).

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
  -- Sans pays : le défaut de fuseau_pays (Pacific/Honolulu), le même que le front (FUSEAU_PAR_DEFAUT).
  v_jour := (now() at time zone public.fuseau_pays(v_pays))::date;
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
  -- Le compte TikTok existe, ou on ne sait pas (aucun relevé fiable) : pas de report. Elle clique Start warmup
  -- aujourd'hui et son warm-up finit mardi 00:00 (trigger plus bas) : posts dès mardi. Seul un compte vu
  -- « introuvable » (page ET Apify, comme mon_warmup) ou l'absence de compte/@ la passe au lundi suivant.
  select bool_or(w.existe) into v_existe
    from public.comptes c
    join lateral (select x.existe from public.ckd_warmup_releves x
                   where x.compte_id = c.id and x.existe is not null
                     and (x.existe or public.releve_methode(x.erreur) = 'page+apify')
                   order by x.releve_at desc limit 1) w on true
   where c.poster_id = v_uid and c.is_active and coalesce(c.type_compte, 'perso') = 'perso';
  if exists (select 1 from public.comptes c
              where c.poster_id = v_uid and c.is_active and coalesce(c.type_compte, 'perso') = 'perso'
                and nullif(btrim(c.handle_tiktok), '') is not null)
     and v_existe is distinct from false then
    return v_rien;
  end if;
  v_existe := false;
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

-- 3. Start warmup cliqué LE LUNDI de sa cohorte (jour de Paris) : le warm-up finit mardi 00:00 (Paris), pas le
--    lundi suivant (0301). L'assignation de minuit (minuit-vnext, 23:00 UTC, rattrapage 04:00 UTC) lui donne
--    ses posts dès mardi ; le 1er post lui dit ce qui manque encore. Après les autres triggers de warm-up
--    (ordre alphabétique : ..._zzz_mardi, puis ..._zzzz_lundi_cohorte). Jamais une fin dans le passé (Skip
--    warmup), jamais un 2e compte, ni Ruul / Mellow / hub (leurs propres règles).
create or replace function public.warmup_lundi_cohorte()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lundi date;
  v_canal text;
  v_mardi timestamptz;
begin
  if new.warmup_ends_at is null or new.warmup_ends_at <= now() or new.warmup_started_at is null
     or new.poster_id is null or new.type_compte is distinct from 'perso' then
    return new;
  end if;
  select pr.cohorte_lundi, coalesce(pr.canal_paie, 'upwork') into v_lundi, v_canal
    from public.profiles pr where pr.id = new.poster_id;
  if v_lundi is null or v_canal in ('ruul', 'mellow')
     or (new.warmup_started_at at time zone 'Europe/Paris')::date <> v_lundi then
    return new;
  end if;
  if exists (select 1 from public.comptes d where d.poster_id = new.poster_id and d.id <> new.id
               and d.type_compte = 'perso' and d.created_at < new.created_at)
     or exists (select 1 from public.hub_posteurs h where h.profile_id = new.poster_id) then
    return new;
  end if;
  v_mardi := ((v_lundi + 1)::timestamp) at time zone 'Europe/Paris';
  if new.warmup_ends_at > v_mardi then
    new.warmup_ends_at := v_mardi;
  end if;
  return new;
exception when others then
  return new;
end;
$$;

do $t$
begin
  if not exists (select 1 from pg_trigger where tgname = 'comptes_warmup_zzzz_lundi_cohorte' and tgrelid = 'public.comptes'::regclass) then
    create trigger comptes_warmup_zzzz_lundi_cohorte
      before insert or update of warmup_ends_at, warmup_started_at on public.comptes
      for each row execute function public.warmup_lundi_cohorte();
  end if;
end;
$t$;
