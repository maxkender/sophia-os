-- 0985 : les comptes modèles des podz se tiennent dans l'OS, depuis la Bible des comptes (demande de
-- Max du 6/12 : « une possibilité d'ajouter des comptes modèles depuis l'OS directement, depuis la
-- Bible »).
--
-- `pods.modeles` (0785) n'était rempli que pour les 19 podz créés avant le 20/11 ; les 33 suivants
-- n'avaient leur modèle que dans leur nom, leur manifeste ou leur AGENT.md. Le relevé du 6/12
-- (pods/manifestes.mjs, 0982) n'a donc vu que 44 des 57 comptes modèles des 52 podz actifs : il
-- lisait les manifestes, et 10 podz qui ont un compte modèle n'en ont pas (alpha_male, clean_study, rh, la
-- page blanche…).
--
-- Désormais :
--   - `pods.modeles` est rempli pour tous les podz actifs : les @ de leur nom (comme 0785), les
--     comptes de leur manifeste (louaannee en a 3), et sans l'un ni l'autre leur AGENT.md (adhd :
--     fraserparkinson0 ; art_histoire : glacis1). reactions_ugc (vidéos UGC) n'a pas de modèle.
--   - `pods.modeles` fait foi pour le relevé : le script ne lit le manifeste et le nom que pour un
--     podz dont `modeles` est vide (un podz tout juste créé).
--   - `podz_modele(pod, compte, action)` ajoute ou retire un compte modèle (admin) : c'est ce
--     qu'appelle la Bible. Le compte s'écrit sans @, en minuscules ; un lien TikTok est accepté.
--     Retiré, ses posts sortent du compteur de ce podz (ils restent dans son manifeste).
--   - Le relevé du lundi relève en entier un compte modèle jamais relevé : un compte ajouté depuis
--     la Bible a ses posts à 10 k dans le manifeste et au compteur le lundi suivant.
--
-- ⏳ Pas encore appliquée (6/12) : attend la réponse de Max sur la confirmation de la base (0984).
--
-- Retour arrière : `drop function public.podz_modele(text, text, text)` ; les modèles remplis
-- restent justes (ils ne décident de rien d'autre que du relevé).

set lock_timeout = '5s';

-- Les @ du nom, pour les podz actifs qui n'ont pas encore de modèle.
update public.pods p
   set modeles = x.handles
  from (select slug, array_agg(lower(regexp_replace(m[1], '\.+$', '')) order by ord) as handles
          from public.pods, regexp_matches(nom, '@([A-Za-z0-9._]+)', 'g') with ordinality as t(m, ord)
         group by slug) x
 where x.slug = p.slug and p.actif and p.modeles = '{}';

-- Les comptes du manifeste quand le nom n'en cite qu'un, et l'AGENT.md quand le nom n'en cite aucun.
update public.pods set modeles = array['louaannee_healthy', 'thatgirlvaultco', 'visionboards4u']
 where slug = 'remakes_louaannee' and modeles <@ array['louaannee_healthy', 'thatgirlvaultco', 'visionboards4u'];
update public.pods set modeles = array['fraserparkinson0'] where slug = 'originaux_adhd' and modeles = '{}';
update public.pods set modeles = array['glacis1'] where slug = 'originaux_art_histoire' and modeles = '{}';

comment on column public.pods.modeles is
  'Les comptes modèles du podz (0785, 0985) : les handles TikTok, sans @, dont il reprend le style. Leurs posts sont relevés (pods/manifestes.mjs : en entier à l''ajout, puis chaque lundi) pour son manifeste et le compteur de la page Podz. La Bible les ajoute et les retire (podz_modele). Rien n''est importé de ces comptes.';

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

  -- Retiré : ses posts ne comptent plus pour ce podz (ils restent dans le manifeste).
  if p_action = 'retirer' then
    delete from podz_posts_modeles where pod = p_pod and compte = v_compte;
  end if;
  return v_modeles;
end;
$function$;

revoke all on function public.podz_modele(text, text, text) from public, anon;
grant execute on function public.podz_modele(text, text, text) to authenticated, service_role;

comment on function public.podz_modele(text, text, text) is
  'Ajoute (ou retire) un compte modèle d''un podz : pods.modeles (0985). Appelée par la Bible des comptes. Admin.';
