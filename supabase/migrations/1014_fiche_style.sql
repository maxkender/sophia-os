-- 1014 (08/12, veille 0b, OK de Max) : la fiche de style d'un compte (sa grille visuelle).
-- * bible_comptes.style_profile : la fiche montrée dans la Bible.
-- * sources_candidats.style_profile : l'éclaireur remplit la grille au lieu d'un concept en texte libre ;
--   elle suit la proposition quand elle devient un compte de la Bible (sources_candidats_vers_bible).
-- comptes_reference.style_profile n'est PAS utilisé : c'est la « voix » de la source, lue dans les prompts
-- de traduction (composer, variations, import_contenu). Y mettre la grille changerait les traductions.
-- La grille ne reprend pas ce que la Bible a déjà (abonnés, vues, bio, langue, pays, derniers posts) :
-- persona, images, texte sur l'image (couverture / intérieur), mécanique, accroche et modèle, nombre de
-- slides, CTA, musique, régularité (calculée), preuves.
alter table public.bible_comptes add column if not exists style_profile jsonb;
alter table public.sources_candidats add column if not exists style_profile jsonb;
comment on column public.bible_comptes.style_profile is
  'Fiche de style (veille 0b, version dans `version`) : persona, images, texte_image {couverture, interieur}, mecanique, serie, couverture, accroche {exemple, modele}, nb_slides, cta {slide, legende, placement_produit}, musique, regularite, pub_probable, preuves, releve_le. Rien de ce que la Bible a déjà.';
comment on column public.sources_candidats.style_profile is
  'Fiche de style remplie par l''éclaireur (même grille que bible_comptes.style_profile) ; copiée dans la Bible à la validation.';

do $p$
declare
  d text;
begin
  d := pg_get_functiondef('public.sources_candidats_vers_bible(uuid,text,uuid,boolean)'::regprocedure);
  if position('1014' in d) = 0 then
    if position('langue = coalesce(langue, c.langue),' in d) = 0
       or position('meilleur_post_vues, posts, miniatures_statut)' in d) = 0
       or position('v_posts, v_statut)' in d) = 0 then
      raise exception '1014 : sources_candidats_vers_bible ne correspond pas';
    end if;
    insert into public.fonctions_sauvegarde (nom, migration, def) values ('sources_candidats_vers_bible', '1014', d);
    d := replace(d, 'langue = coalesce(langue, c.langue),',
                 E'langue = coalesce(langue, c.langue),\n           -- 1014 : la fiche de style de l''éclaireur suit la proposition.\n           style_profile = coalesce(style_profile, c.style_profile),');
    d := replace(d, 'meilleur_post_vues, posts, miniatures_statut)', 'meilleur_post_vues, posts, miniatures_statut, style_profile)');
    d := replace(d, 'v_posts, v_statut)', 'v_posts, v_statut, c.style_profile)');
    execute d;
  end if;
end
$p$;
