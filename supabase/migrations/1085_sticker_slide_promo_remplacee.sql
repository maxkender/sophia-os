-- 1085 : la slide promo remplacée pour toutes les sources, au lieu de rejeter le TikTok (demande du 11/12, Max :
-- « pourquoi ça a rejeté des slideshows ??? c'est exactement la règle qu'il faut »).
--
-- LE CONSTAT. Depuis le 21/10, un sticker pub lu à l'import (carte App Store, capture ou logo d'appli) rejetait le
-- TikTok entier, sauf pour 6 sources listées dans `reglages.stickers.remplacer_slide_sources`, dont la slide promo
-- gardait son texte et recevait une photo du label. Sur 30 jours : 935 TikToks rejetés (486 Sophia, 321 Calyra,
-- 63 Artura, 55 micabo), dont des posts à 9 millions de vues ; un seul avait le sticker sur la couverture.
--
-- CE QUI CHANGE (code : import_contenu.ts, nettoyage_stickers.ts, fin_app_slide_pub.ts, deck_application.ts).
--   1. Toutes les sources : la slide promo garde son texte, son image est remplacée par une photo propre du label
--      (du type choisi pour le compte d'abord). Rejet seulement si le sticker est sur la couverture, s'il y a deux
--      slides promo (« remplacer » compte la dernière slide retirée au cochage), ou sans photo pour la remplacer.
--   2. La slide promo est la position imposée du placement (Sophia et les autres applications) quand aucun texte ne
--      cite de concurrent : le placement de minuit y met l'appli.
--   3. Un post qui a une slide de fin de la banque : le repérage de 1084 se fait aussi pour « remplacer » et
--      « ajouter » (l'image des slides qui montrent une appli part). « Ajouter » avec une slide promo (sticker) ou
--      une slide qui cite un concurrent passe en « remplacer la slide pub » : la slide de la banque prend sa place.
--   4. La vision de l'écran À cocher (1080) propose aussi « remplacer la slide pub » (ci-dessous : la suggestion
--      l'accepte).
--   5. La liste des 6 sources disparaît des réglages (ci-dessous) : c'est la règle de tout le monde. Une règle de
--      compte (« Rien », « Ne pas importer ») dit toujours autre chose pour son compte.

-- 4. La suggestion de la vision.
alter table public.contenus drop constraint if exists contenus_fin_app_suggestion_check;
alter table public.contenus add constraint contenus_fin_app_suggestion_check
  check (fin_app_suggestion is null
         or fin_app_suggestion in ('remplacer', 'remplacer_pub', 'ajouter', 'rien', 'ecarter'));

create or replace function public.contenu_fin_suggerer(p_contenu uuid, p_choix text, p_raison text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  c record;
  v_choix text := p_choix;
  v_raison text := nullif(btrim(coalesce(p_raison, '')), '');
begin
  if auth.uid() is not null and not public.is_admin_strict() then
    raise exception 'à cocher : réservé aux admins' using errcode = '42501';
  end if;
  if v_choix is null or v_choix not in ('remplacer', 'remplacer_pub', 'ajouter', 'rien', 'ecarter') then
    raise exception 'choix inconnu : %', p_choix;
  end if;
  select * into c from contenus where id = p_contenu for update;
  if not found then raise exception 'contenu introuvable'; end if;
  if c.import_statut is distinct from 'a_cocher' then
    return jsonb_build_object('ok', false, 'raison', 'déjà coché');
  end if;
  if v_choix = 'remplacer' and jsonb_array_length(coalesce(c.structure_slides, '[]'::jsonb)) < 3 then
    v_choix := 'ajouter';
    v_raison := concat_ws(' ', v_raison, '(trop peu de slides pour retirer la dernière : ajoutée)');
  end if;
  update contenus set fin_app_suggestion = v_choix, fin_app_suggestion_raison = left(v_raison, 300),
                      fin_app_suggere_le = now()
   where id = p_contenu;
  return jsonb_build_object('ok', true, 'choix', v_choix);
end;
$function$;

revoke all on function public.contenu_fin_suggerer(uuid, text, text) from public, anon, authenticated;
grant execute on function public.contenu_fin_suggerer(uuid, text, text) to service_role;

-- 5. Plus de liste : la slide promo est remplacée pour toutes les sources.
update public.reglages
   set valeur = valeur - 'remplacer_slide_sources'
 where cle = 'stickers' and valeur ? 'remplacer_slide_sources';
