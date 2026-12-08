-- 1014 : les remakes d'un podz descendent par paliers de vues avant le full test (décision d'Adrien du 8/12).
--
-- Adrien, le 8/12 : « je préfère qu'un podz fasse les posts à >5k vues quand il n'y en a plus à 10k, etc.,
-- plutôt que de faire du full test ».
--
-- AVANT (0982, 0986). Un post d'un compte modèle était « prouvé », donc à refaire, à 10 000 vues ou plus,
-- en dur dans quatre fonctions. Quand un podz les avait tous refaits, il passait en full test, même si son
-- compte modèle avait des posts à 6, 8 ou 9 k qu'il n'avait jamais repris : le 8/12, 7 podz étaient en
-- full test (ivy, raretheory, rh, thinkuke, weird_alpha, noah, sagace) avec 1 à 15 posts entre 5 k et
-- 10 k chacun, jamais refaits ni importés.
--
-- DÉSORMAIS. Les seuils sont un réglage, `bleo.podz.remakes_d_abord.paliers_vues`, du plus haut au plus
-- bas : [10000, 5000] au 8/12. Un post est à refaire dès qu'il atteint le plus bas des paliers.
--   * L'ORDRE de la liste « Posts prouvés à refaire » (`podz_posts_prouves_restants`) : le palier d'abord
--     (tous les posts à 10 k ou plus, puis ceux à 5 k ou plus), puis, dans chaque palier, comme avant :
--     les récents qui ont marché d'abord (`recents_jours`, 60), rangés par vues par jour (0992), puis par
--     vues. Un podz qui a encore des posts à 10 k les fait donc exactement dans l'ordre d'avant ; ceux à
--     5 k ne viennent qu'après. `recents_avant_palier: true` met les récents des deux paliers avant les
--     anciens à 10 k (non retenu le 8/12 : « quand il n'y en a plus à 10k »).
--   * LE FULL TEST ne revient que quand il n'y a plus rien à refaire à aucun palier : les compteurs
--     (`podz_posts_prouves`, `podz_remakes`), donc le quota de full tests (`bleo_quota_full_tests`, code
--     `remakes_a_faire` au guichet), l'état et l'alerte de la page Podz et de la boîte, et la file à
--     juger (`bleo_tirage`, 0988) comptent jusqu'au palier le plus bas.
--   * LA VOIE 1 : `podz_remake_valide` accepte un `remake_de` dès le palier le plus bas.
--   * Sans le réglage, un seul palier à 10 000 : tout est exactement comme avant (le retour arrière).
--   * Un palier de plus (« etc. ») : l'ajouter à la liste, par exemple [10000, 5000, 3000].
--
-- Inchangés : le seuil des familles (`bleo.verdict.vues`, 10 k : `famille_sans_10k`), les posts à
-- 50 k ou plus (`restants_50k`), le relevé des comptes modèles (`pods/manifestes.mjs` met toujours les
-- posts à 10 k ou plus dans les manifestes ; la boîte lit la base, pas les manifestes).
--
-- Mise en œuvre : trois petites fonctions de lecture du réglage, et les quatre fonctions de 0982 / 0986 /
-- 0992 modifiées bloc par bloc (chaque bloc doit être trouvé le nombre de fois attendu, sinon rien n'est
-- changé), comme 0654 et 0793.
--
-- Retour arrière : `update reglages set valeur = jsonb_set(valeur, '{podz,remakes_d_abord,paliers_vues}',
-- '[10000]') where cle = 'bleo';` suffit (tout redevient comme avant). Pour retirer le code : réappliquer
-- les fonctions de 0982 (`podz_posts_prouves`, `podz_remake_valide`), 0986 (`podz_remakes`) et 0992
-- (`podz_posts_prouves_restants`).

-- ✅ Appliquée le 2026-12-08 (MCP). Vérifié après, sur les 52 podz actifs :
--   * pour chaque podz qui avait encore des posts à 10 k, le début de sa liste (ses posts à 10 k) est
--     identique à avant, au post près (empreinte de la liste ordonnée) ;
--   * les 7 podz en full test repassent aux remakes : ivy 3, raretheory 6, rh 15, thinkuke 5,
--     weird_alpha 2, noah 3, sagace 1 post(s) à refaire ; leur quota de full tests tombe à 0 ;
--   * restent en full test : page_blanche et mariadiana (aucun post à 5 k ou plus à refaire) ;
--   * au total, 3 576 posts à refaire au lieu de 2 450, soit 1 126 de plus (corpse 508 → 734,
--     yesmethod 112 → 203…).

set lock_timeout = '5s';

-- 1. Les paliers, du plus haut au plus bas ; sans réglage (ou réglage illisible), un seul : 10 000.
create or replace function public.podz_paliers_vues()
returns numeric[]
language sql
stable
security definer
set search_path to 'public'
as $function$
  select coalesce(
    (select array_agg(t.v order by t.v desc)
       from (select distinct x::numeric as v
               from reglages r
              cross join lateral jsonb_array_elements_text(
                      case when jsonb_typeof(r.valeur -> 'podz' -> 'remakes_d_abord' -> 'paliers_vues') = 'array'
                           then r.valeur -> 'podz' -> 'remakes_d_abord' -> 'paliers_vues' else '[]'::jsonb end) x
              where r.cle = 'bleo' and x ~ '^[0-9]+(\.[0-9]+)?$' and x::numeric > 0) t),
    array[10000::numeric]);
$function$;

-- Le seuil d'un post à refaire : le plus bas des paliers.
create or replace function public.podz_seuil_remake()
returns numeric
language sql
stable
security definer
set search_path to 'public'
as $function$
  select min(v) from unnest(public.podz_paliers_vues()) v;
$function$;

-- Le palier d'un post : 1 pour le plus haut atteint, 2 pour le suivant… ; sous le plus bas, un de plus.
create or replace function public.podz_palier_vues(p_vues numeric)
returns integer
language sql
stable
security definer
set search_path to 'public'
as $function$
  select coalesce(min(p.i)::integer, cardinality(public.podz_paliers_vues()) + 1)
    from unnest(public.podz_paliers_vues()) with ordinality as p(v, i)
   where coalesce(p_vues, 0) >= p.v;
$function$;

revoke all on function public.podz_paliers_vues() from public, anon;
revoke all on function public.podz_seuil_remake() from public, anon;
revoke all on function public.podz_palier_vues(numeric) from public, anon;
grant execute on function public.podz_paliers_vues() to authenticated, service_role;
grant execute on function public.podz_seuil_remake() to authenticated, service_role;
grant execute on function public.podz_palier_vues(numeric) to authenticated, service_role;

comment on function public.podz_paliers_vues() is
  'Les paliers de vues des posts à refaire des podz (1014), du plus haut au plus bas : bleo.podz.remakes_d_abord.paliers_vues, sinon [10000].';
comment on function public.podz_seuil_remake() is
  'Le seuil de vues d''un post à refaire d''un compte modèle (1014) : le plus bas des paliers.';
comment on function public.podz_palier_vues(numeric) is
  'Le palier d''un post (1014) : 1 pour le plus haut atteint, puis 2… ; l''ordre de la liste des posts à refaire.';

-- 2. Les quatre fonctions : chaque bloc doit être trouvé le nombre de fois attendu.
create or replace function pg_temp.fonction_patcher(p_fn regprocedure, p_blocs text[])
returns void
language plpgsql
as $function$
declare
  d text;
  i integer;
  n integer;
  attendu integer;
begin
  d := pg_get_functiondef(p_fn);
  if position('/* 1014 */' in d) > 0 then
    return; -- déjà passée
  end if;
  for i in 1 .. array_length(p_blocs, 1) / 3 loop
    attendu := p_blocs[3 * i]::integer;
    n := (length(d) - length(replace(d, p_blocs[3 * i - 2], ''))) / length(p_blocs[3 * i - 2]);
    if n <> attendu then
      raise exception '1014 : % : bloc % trouvé % fois (attendu %), rien n''est changé', p_fn, i, n, attendu;
    end if;
    d := replace(d, p_blocs[3 * i - 2], p_blocs[3 * i - 1]);
  end loop;
  execute d;
end;
$function$;

-- Les compteurs : la page Podz et le quota de full tests (`bleo_quota_full_tests`).
select pg_temp.fonction_patcher('public.podz_posts_prouves()'::regprocedure, array[
  $a$p.vues >= 10000$a$, $b$p.vues >= public.podz_seuil_remake() /* 1014 */$b$, '3'
]);

-- L'état du podz (remakes, alerte, full test), la boîte, la page Podz et la file à juger (`bleo_tirage`).
select pg_temp.fonction_patcher('public.podz_remakes(text)'::regprocedure, array[
  $a$coalesce((v->'besoin'->>'manque_part')::numeric, 0.03) as manque_part$a$,
  $b$coalesce((v->'besoin'->>'manque_part')::numeric, 0.03) as manque_part,
           public.podz_seuil_remake() /* 1014 */ as seuil$b$, '1',
  $a$mm.vues >= 10000$a$, $b$mm.vues >= cfg.seuil$b$, '6'
]);

-- La liste à refaire : le palier d'abord, puis les récents, les vues par jour, les vues.
select pg_temp.fonction_patcher('public.podz_posts_prouves_restants(text, integer)'::regprocedure, array[
  $a$from reglages where cle = 'bleo'), 60) as recents$a$,
  $b$from reglages where cle = 'bleo'), 60) as recents,
           coalesce((select (valeur -> 'podz' -> 'remakes_d_abord' ->> 'recents_avant_palier')::boolean
                       from reglages where cle = 'bleo'), false) as recents_avant$b$, '1',
  $a$m.vues >= 10000$a$, $b$m.vues >= public.podz_seuil_remake()$b$, '1',
  $a$order by coalesce(m.publie_le >= now() - make_interval(days => cfg.recents), false) desc,$a$,
  $b$order by case when cfg.recents_avant
                 then coalesce(m.publie_le >= now() - make_interval(days => cfg.recents), false) else false end desc,
            -- 1014 : le palier de vues d'abord (10 k, puis 5 k…), puis les récents qui ont marché.
            public.podz_palier_vues(m.vues) /* 1014 */ asc,
            coalesce(m.publie_le >= now() - make_interval(days => cfg.recents), false) desc,$b$, '1'
]);

-- La voie 1 : un `remake_de` est accepté dès le palier le plus bas.
select pg_temp.fonction_patcher('public.podz_remake_valide(text, text, uuid)'::regprocedure, array[
  $a$m.vues >= 10000$a$, $b$m.vues >= public.podz_seuil_remake() /* 1014 */$b$, '1'
]);

-- 3. Les paliers du 8/12 : 10 k, puis 5 k ; le palier d'abord.
update public.reglages
   set valeur = jsonb_set(valeur, '{podz,remakes_d_abord}',
         coalesce(valeur -> 'podz' -> 'remakes_d_abord', '{}'::jsonb)
           || '{"paliers_vues": [10000, 5000], "recents_avant_palier": false}'::jsonb, true),
       updated_at = now()
 where cle = 'bleo' and valeur ? 'podz';
