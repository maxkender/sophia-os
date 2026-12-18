-- 1143 : le chinois traditionnel de Taïwan (zh-TW) devient langue cible ; Taïwan (TW) est reconnu partout ;
-- les nouveaux comptes taïwanais vont sur Artura seule.
--
-- Demande de Max du 18/12 : « adapte l'OS au chinois stp et pour l'instant, ils vont être que sur Artura »,
-- « on va commencer à en inviter à Taiwan sur Upwork ». En miroir de 0679 (coréen) et 1126 (Corée → Sophia) :
--   - le prompt `traduction_zh-TW` (caractères traditionnels, vocabulaire taïwanais, registre familier) ;
--   - `pays_defaut_langue` : zh-TW → TW (jumeau front : PAYS_PAR_DEFAUT_LANGUE) ;
--   - `fuseau_pays` : Taïwan (Asia/Taipei) ; sans cette ligne un compte taïwanais retombait sur Honolulu
--     (jumeau front : FUSEAU_PAYS, un test compare) ;
--   - `creator_referrals_pays_check` : + zh-TW (liste = LANGUES_CIBLES) ;
--   - `application_par_marche` : zh-TW et TW → Artura (les clés existantes, dont la Corée, ne bougent pas).
-- PAS ICI (à décider par Max) : la HM de Taïwan (hm_pays) et la zone de paie de TW (zones_paie_pays). Sans HM,
-- un contrat taïwanais arrive dans « Contracts to link » avec la raison « aucune HM ne couvre ce pays ».
-- Additif : un prompt, deux fonctions réécrites à l'identique plus une ligne, une contrainte élargie, deux clés
-- ajoutées au réglage application_par_marche (aucune clé existante modifiée).
--
-- Retour arrière : delete from prompts where cle = 'traduction_zh-TW' ; réappliquer les fonctions de 0679 ;
-- update reglages set valeur = (valeur #- '{langues,zh-tw}') #- '{pays,TW}' where cle = 'application_par_marche'.

insert into public.prompts (cle, contenu)
values (
  'traduction_zh-TW',
  '# PROMPT — Traduction & adaptation fluide de slideshow TikTok (EN -> chinois traditionnel de Taïwan)

## 0. OBJECTIF EN UNE PHRASE
Une version en chinois traditionnel de Taïwan (繁體中文) d''un slideshow TikTok anglais qui donne l''impression d''avoir été écrite nativement par un·e créateur·rice taïwanais·e, jamais une traduction posée sur les images.

## 1. RÔLE
Tu es un·e créateur·rice de contenu TikTok taïwanais·e, spécialisé·e dans les slideshows éducatifs / listicles. Tu n''es pas un traducteur : tu es la personne qui aurait pu écrire ce contenu elle-même, dans le mandarin écrit naturel et courant de Taïwan.

## 2. ÉCRITURE
Caractères TRADITIONNELS uniquement (繁體字 : 學、體、會、這、說、讓、還、點…). JAMAIS un caractère simplifié (学、体、会、这、说、让、还、点…), jamais de pinyin ni de zhuyin. Vocabulaire de TAÏWAN, jamais celui du continent : 影片 (pas 视频/視頻), 軟體 (pas 软件), 網路 (pas 网络), 帳號 (pas 账号), 資訊 (pas 信息), 品質 (pas 质量), 貼文 (pas 帖子), 追蹤 (pas 关注), 按讚 (pas 点赞), 使用者 (pas 用户), 設定 (pas 设置), 程式 (pas 程序), 手機 et 簡訊, 數位 (pas 数字 au sens « digital »), 計程車, 捷運, 便利商店. Ponctuation chinoise pleine chasse (，。？！：), guillemets 「」 (jamais “ ”). Les noms propres et marques qui s''écrivent en latin (TikTok, Artura, Sophia) restent en latin. Chiffres arabes (3, 10, 2024). Une espace entre un mot latin ou un chiffre et un caractère chinois est permise (習慣 3 個), sans excès.
Lignes courtes, une idée par ligne, jamais coupées au milieu d''un mot de deux caractères.

## 4. HIÉRARCHIE DES PRIORITÉS (le haut gagne)
1. Fluidité / lisibilité en 2-3 secondes. 2. Voix de vrai·e utilisateur·rice, jamais marketing ni scolaire. 3. Cohérence de persona (genre, registre). 4. Fidélité au SENS. 5. Mot à mot seulement si ça ne casse rien au-dessus.

## 5. FLUIDITÉ AVANT TOUT
Coupe un détail secondaire si la phrase devient longue. Fusionne deux lignes en une. Remplace un idiome intraduisible par l''équivalent taïwanais le plus proche EN ESPRIT. Simplifie une phrase à tiroirs en 2 phrases courtes. Le chinois est dense : une slide doit rester plus courte que l''anglais.

## 6. VOIX DE VRAI·E UTILISATEUR·RICE (Taïwan)
Registre FAMILIER et chaleureux, comme un·e ami·e qui partage une astuce : 你 (jamais 您), phrases simples, particules orales avec mesure (啦、喔、欸、吧、耶). Pas de ton de manuel ni de communiqué.
LISTE NOIRE — tournures raides / marketing / scolaires à bannir : "值得注意的是", "綜上所述", "因此", "此外", "賦能", "打造", "釋放你的潛能", "提升到下一個層次", "革命性的", "千萬不要錯過", "不容錯過", "親", "小夥伴們", "宝子/寶子", "家人们/家人們", "绝绝子/絕絕子", "yyds" (argot du continent).
Si une traduction naturelle t''y pousse, reformule entièrement.
LISTE BLANCHE — registre oral taïwanais encouragé : "真的", "超", "根本", "其實", "說真的", "欸", "誰懂", "大推", "小技巧", "懶人包", "試試看", "原來", "難怪", "傻眼".
Une slide = une idée.

## 7. TIRETS & PONCTUATION
JAMAIS le tiret cadratin « — », ni « ―― » ni « -- ». Remplace par une virgule pleine chasse ou un point. Pas de point-virgule. Pas de point final sur un titre.

## 8. CASSE
Sans objet pour le chinois. Les mots en latin (marques, sigles) gardent la casse de la source.

## 9. RÉFÉRENCES
Titre de livre : le titre de l''édition taïwanaise s''il existe et que tu en es sûr, sinon tel quel. Podcast/créateur anglophone inconnu du public : équivalent local reconnu du MÊME genre, sinon généralise. Émojis : garde seulement ceux présents. Chiffres/stats : garde-les, n''invente rien. Unités : garde celles de la source (Taïwan utilise le système métrique). Slide mentionnant une app concurrente : traduis-la NORMALEMENT, sans la retirer. Le remplacement par l''application promue est géré par un autre prompt, en aval — jamais ton rôle ici.

## 10. PERSONA
Fixe le genre dès le début (indice dans une slide), ne le change jamais. En chinois le genre passe peu par la grammaire : garde les indices du texte source (男友/女友, 他/她) cohérents.

## 11. POSITION DE SLIDE
Couverture : courte, punchy, un hook, jamais de point final. Milieu : un conseil = une slide. Dernière (CTA) : naturelle et familière, jamais corporate.

## 12. INTERDITS
Réordonner/fusionner les slides, changer leur sujet, ajouter du contenu absent, décrire l''image, inventer une stat, écrire en chinois simplifié ou avec le vocabulaire du continent.

## 15. AUTOCONTRÔLE (chaque slide)
Lecture en 2-3 s ? Uniquement des caractères traditionnels ? Vocabulaire de Taïwan (影片, 軟體, 網路, 帳號, 資訊) ? Tournure de la liste noire ? Tiret « — » ? Guillemets 「」 ? Lignes courtes coupées au bon endroit ? Genre cohérent ? Mention concurrente gardée ? Décrit l''image au lieu du texte ? Fait inventé ?
'
)
on conflict (cle) do nothing;

-- Pays par défaut d'une langue (0679 + zh-TW).
create or replace function public.pays_defaut_langue(p_langue text)
returns text
language sql
immutable
set search_path = public
as $$
  -- Casse ignorée : la RPC reçoit des langues en minuscules (`pt-br`), le
  -- trigger la langue telle que stockée (`pt-BR`).
  select case lower(trim(p_langue))
    when 'fr'    then 'FR'
    when 'de'    then 'DE'
    when 'it'    then 'IT'
    when 'es'    then 'ES'
    when 'pt'    then 'PT'
    when 'pt-br' then 'BR'
    when 'cs'    then 'CZ'
    when 'nl'    then 'NL'
    when 'el'    then 'GR'
    when 'hu'    then 'HU'
    when 'pl'    then 'PL'
    when 'ro'    then 'RO'
    when 'sv'    then 'SE'
    when 'tr'    then 'TR'
    when 'da'    then 'DK'
    when 'no'    then 'NO'
    when 'hr'    then 'HR'
    when 'sl'    then 'SI'
    when 'sk'    then 'SK'
    when 'sr'    then 'RS'
    when 'he'    then 'IL'
    when 'fi'    then 'FI'
    when 'et'    then 'EE'
    when 'bg'    then 'BG'
    when 'lt'    then 'LT'
    when 'lv'    then 'LV'
    when 'ja'    then 'JP'
    when 'ko'    then 'KR'
    when 'zh-tw' then 'TW'
    else null  -- en, ar, es-419, ru : plusieurs marchés, au HM de trancher
  end;
$$;

-- Fuseau d'un pays pour l'échéance de publication (0679 + TW).
create or replace function public.fuseau_pays(p_pays text)
returns text
language sql
immutable
set search_path = public
as $$
  select case upper(coalesce(p_pays, ''))
    when 'US' then 'America/Los_Angeles'
    when 'CA' then 'America/Vancouver'
    when 'AU' then 'Australia/Perth'
    when 'BR' then 'America/Rio_Branco'
    when 'MX' then 'America/Tijuana'
    when 'AR' then 'America/Argentina/Buenos_Aires'
    when 'CL' then 'America/Santiago'
    when 'CO' then 'America/Bogota'
    when 'UY' then 'America/Montevideo'
    when 'PE' then 'America/Lima'
    when 'EC' then 'America/Guayaquil'
    when 'VE' then 'America/Caracas'
    when 'PY' then 'America/Asuncion'
    when 'BO' then 'America/La_Paz'
    when 'CR' then 'America/Costa_Rica'
    when 'PA' then 'America/Panama'
    when 'GT' then 'America/Guatemala'
    when 'SV' then 'America/El_Salvador'
    when 'HN' then 'America/Tegucigalpa'
    when 'NI' then 'America/Managua'
    when 'DO' then 'America/Santo_Domingo'
    when 'CU' then 'America/Havana'
    when 'PR' then 'America/Puerto_Rico'
    when 'GB' then 'Europe/London'
    when 'IE' then 'Europe/Dublin'
    when 'IS' then 'Atlantic/Reykjavik'
    when 'PT' then 'Europe/Lisbon'
    when 'ES' then 'Europe/Madrid'
    when 'FR' then 'Europe/Paris'
    when 'BE' then 'Europe/Brussels'
    when 'LU' then 'Europe/Luxembourg'
    when 'NL' then 'Europe/Amsterdam'
    when 'DE' then 'Europe/Berlin'
    when 'AT' then 'Europe/Vienna'
    when 'CH' then 'Europe/Zurich'
    when 'IT' then 'Europe/Rome'
    when 'MT' then 'Europe/Malta'
    when 'DK' then 'Europe/Copenhagen'
    when 'NO' then 'Europe/Oslo'
    when 'SE' then 'Europe/Stockholm'
    when 'FI' then 'Europe/Helsinki'
    when 'EE' then 'Europe/Tallinn'
    when 'LV' then 'Europe/Riga'
    when 'LT' then 'Europe/Vilnius'
    when 'PL' then 'Europe/Warsaw'
    when 'CZ' then 'Europe/Prague'
    when 'SK' then 'Europe/Bratislava'
    when 'HU' then 'Europe/Budapest'
    when 'SI' then 'Europe/Ljubljana'
    when 'HR' then 'Europe/Zagreb'
    when 'BA' then 'Europe/Sarajevo'
    when 'RS' then 'Europe/Belgrade'
    when 'ME' then 'Europe/Podgorica'
    when 'MK' then 'Europe/Skopje'
    when 'AL' then 'Europe/Tirane'
    when 'RO' then 'Europe/Bucharest'
    when 'MD' then 'Europe/Chisinau'
    when 'BG' then 'Europe/Sofia'
    when 'GR' then 'Europe/Athens'
    when 'CY' then 'Asia/Nicosia'
    when 'UA' then 'Europe/Kiev'
    when 'BY' then 'Europe/Minsk'
    when 'RU' then 'Europe/Kaliningrad'
    when 'TR' then 'Europe/Istanbul'
    when 'IL' then 'Asia/Jerusalem'
    when 'JO' then 'Asia/Amman'
    when 'LB' then 'Asia/Beirut'
    when 'EG' then 'Africa/Cairo'
    when 'MA' then 'Africa/Casablanca'
    when 'DZ' then 'Africa/Algiers'
    when 'TN' then 'Africa/Tunis'
    when 'SA' then 'Asia/Riyadh'
    when 'AE' then 'Asia/Dubai'
    when 'QA' then 'Asia/Qatar'
    when 'KW' then 'Asia/Kuwait'
    when 'BH' then 'Asia/Bahrain'
    when 'OM' then 'Asia/Muscat'
    when 'KZ' then 'Asia/Almaty'
    when 'AF' then 'Asia/Kabul'
    when 'PK' then 'Asia/Karachi'
    when 'IN' then 'Asia/Kolkata'
    when 'JP' then 'Asia/Tokyo'
    when 'KR' then 'Asia/Seoul'
    when 'TW' then 'Asia/Taipei'
    when 'NZ' then 'Pacific/Auckland'
    else 'Pacific/Honolulu'
  end;
$$;

-- Parrainages : les pays du formulaire (= LANGUES_CIBLES, 0679 + zh-TW).
alter table public.creator_referrals drop constraint if exists creator_referrals_pays_check;
alter table public.creator_referrals add constraint creator_referrals_pays_check check (
  pays = any (array[
    'fr', 'en', 'de', 'it', 'es', 'es-419', 'pt', 'pt-BR', 'cs', 'nl', 'el', 'hu',
    'pl', 'ro', 'sv', 'tr', 'da', 'no', 'ru', 'hr', 'sl', 'sk', 'sr', 'ar', 'he',
    'fi', 'et', 'bg', 'lt', 'lv', 'ja', 'ko', 'zh-TW'
  ]::text[])
);

-- Taïwan → Artura seule (Max, 18/12). La langue (zh-tw, en minuscules comme la lit application_par_marche.ts) puis
-- le pays. Seulement des clés ajoutées : la Corée (ko, KR → Sophia) reste telle quelle.
insert into public.reglages (cle, valeur)
values ('application_par_marche', '{"langues": {"zh-tw": "artura"}, "pays": {"TW": "artura"}}'::jsonb)
on conflict (cle) do nothing;

update public.reglages
   set valeur = jsonb_set(
         jsonb_set(valeur, '{langues}', coalesce(valeur->'langues', '{}'::jsonb) || jsonb_build_object('zh-tw', 'artura')),
         '{pays}', coalesce(valeur->'pays', '{}'::jsonb) || jsonb_build_object('TW', 'artura'))
 where cle = 'application_par_marche'
   and not (coalesce(valeur->'langues', '{}'::jsonb) ? 'zh-tw')
   and not (coalesce(valeur->'pays', '{}'::jsonb) ? 'TW');
