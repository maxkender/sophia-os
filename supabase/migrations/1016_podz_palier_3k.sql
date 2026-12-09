-- 1016 : un troisième palier de remakes, 3 000 vues (décision d'Adrien du 8/12 : « ajoute le palier 3k »).
--
-- Suite de 1014. Les paliers des posts à refaire passent de [10000, 5000] à [10000, 5000, 3000] : quand un
-- podz n'a plus de post à 10 k ni à 5 k à refaire, il refait ceux de ses comptes modèles à 3 000 vues ou plus,
-- avant tout full test. L'ordre ne change pas pour ce qui précède : tous les posts à 10 k (les récents
-- d'abord), puis ceux à 5 k, puis ceux à 3 k.
--
-- Pour que les textes suivent le réglage au lieu de nommer les paliers en dur (les 57 boîtes, la routine) :
--   * `podz_paliers_texte()` dit les paliers en clair (« 10 k, puis 5 k, puis 3 k ») ;
--   * le message de `podz_remakes` (états « remakes » et « alerte »), que la boîte et la page Podz affichent,
--     les cite. Changer un palier ne demande plus que le réglage.
--
-- Retour arrière : remettre `paliers_vues` à [10000, 5000] (ou [10000] pour revenir avant 1014). Les
-- messages suivent tout seuls.

-- ✅ Appliquée le 2026-12-08 (MCP). Vérifié après, sur les 52 podz actifs :
--   * les 48 listes qui avaient des posts à refaire commencent exactement comme avant, au post près
--     (empreinte de la liste ordonnée) : les posts à 3 k s'ajoutent à la fin ;
--   * 45 podz gagnent des posts à refaire : 4 334 au lieu de 3 576, soit 758 de plus (alpha_male
--     148 → 234, yesmethod 203 → 287, recetas 275 → 358, corpse 734 → 770…) ;
--   * 5 podz sortent de l'alerte : adhd 11, art_histoire 13, maya 22, smart_girl 11, mentalapp 25 ;
--   * restent en full test : page_blanche et mariadiana (aucun post à 3 k ou plus à refaire) ;
--   * `podz_paliers_texte()` = « 10 k, puis 5 k, puis 3 k », cité par les messages « remakes » et
--     « alerte » de `podz_remakes`.

set lock_timeout = '5s';

-- 1. Les paliers en clair, du plus haut au plus bas.
create or replace function public.podz_paliers_texte()
returns text
language sql
stable
security definer
set search_path to 'public'
as $function$
  select string_agg(case when v % 1000 = 0 then (v / 1000)::bigint::text
                         else trim(to_char(v / 1000, 'FM999990.0')) end || ' k',
                    ', puis ' order by v desc)
    from unnest(public.podz_paliers_vues()) v;
$function$;

revoke all on function public.podz_paliers_texte() from public, anon;
grant execute on function public.podz_paliers_texte() to authenticated, service_role;

comment on function public.podz_paliers_texte() is
  'Les paliers de vues des posts à refaire, en clair (1016) : « 10 k, puis 5 k, puis 3 k ». Cité par le message de podz_remakes.';

-- 2. Le message de podz_remakes cite les paliers (chaque bloc trouvé une fois, sinon rien n'est changé).
do $do$
declare
  d text := pg_get_functiondef('public.podz_remakes(text)'::regprocedure);
  blocs text[] := array[
    $a$du compte modèle à refaire, dont %s récent(s) : remakes d''abord$a$,
    $b$du compte modèle à refaire (paliers ' || public.podz_paliers_texte() /* 1016 */ || '), dont %s récent(s) : remakes d''abord$b$,
    $a$du compte modèle à refaire%s : le podz va passer en full test$a$,
    $b$du compte modèle à refaire%s, jusqu''au dernier palier (' || public.podz_paliers_texte() || ') : le podz va passer en full test$b$
  ];
  i integer;
  n integer;
begin
  if position('/* 1016 */' in d) > 0 then
    return; -- déjà passée
  end if;
  for i in 1 .. array_length(blocs, 1) / 2 loop
    n := (length(d) - length(replace(d, blocs[2 * i - 1], ''))) / length(blocs[2 * i - 1]);
    if n <> 1 then
      raise exception '1016 : podz_remakes : bloc % trouvé % fois (attendu 1), rien n''est changé', i, n;
    end if;
    d := replace(d, blocs[2 * i - 1], blocs[2 * i]);
  end loop;
  execute d;
end
$do$;

-- 3. Le palier à 3 000.
update public.reglages
   set valeur = jsonb_set(valeur, '{podz,remakes_d_abord,paliers_vues}', '[10000, 5000, 3000]'::jsonb, true),
       updated_at = now()
 where cle = 'bleo' and valeur -> 'podz' ? 'remakes_d_abord';
