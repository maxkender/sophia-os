-- 1127 : Bible, la carte de become_sophia s'affiche sous le nom de son label.
--
-- POURQUOI. Le 20/11, le bloc d'idée « À podzer pour Sophia » (a_podzer_sophia) a été rattaché au label
-- become_sophia, créé le même jour. Le rattachement (bible_carte_rattacher) garde le titre du bloc, et la Bible
-- affiche le titre d'une carte avant le nom de son label (nomCarte). Dans « Ajouter des comptes », become_sophia
-- n'apparaissait donc que sous « À podzer pour Sophia », et pas dans « Autres labels de l'OS » puisqu'il a un bloc.
-- On efface ce titre : la carte prend le nom de son label. Le 17/12, c'est la seule carte rattachée dont le titre
-- diffère du nom du label. Aucun déclencheur ni aucune fonction ne lit ce titre.
--
-- RETOUR EN ARRIÈRE :
--   update public.labels_proposes set titre = 'À podzer pour Sophia' where id = '4f7d850e-fd02-41cd-8c6d-7225f586cdbb';

update public.labels_proposes
   set titre = null
 where id = '4f7d850e-fd02-41cd-8c6d-7225f586cdbb'
   and label_id = '0ba941e3-2299-40b1-95c1-da6bec30ce92'
   and titre = 'À podzer pour Sophia';
