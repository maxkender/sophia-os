-- 03/12 (Max) : le support et le cerveau de l'OS face aux posteurs Mellow (Mellow remplace Ruul ; les posteurs US restent
-- sur Ruul). AJOUT SEULEMENT : aucune ligne existante n'est modifiée ni supprimée (l'historique reste) ; les nouvelles
-- lignes sont limitées à la portée 'mellow' quand la table en a une, sinon elles disent elles-mêmes « posteur Mellow ».
-- Source des faits : help.mellow.io + API Mellow, lus le 03/12.
-- Rejouable : chaque insertion vérifie qu'elle n'existe pas déjà.
-- Contenu : 1. support_fiche (sauvegardée puis remplacée) ; 2. consignes ; 3. règles des bots ; 4. document « Parcours
-- Mellow » ; 5. réponses officielles (portée mellow) ; 6. contexte du chatbot (portée mellow) ; 7. nouvelle table
-- mellow_relances (le journal des relances Mellow de l'action « relances » de la fonction mellow ; aucun cron ici).

-- 1. support_fiche : la sauvegarde de l'ancienne définition, puis une fiche qui dit, pour un posteur Mellow, son avancée
--    dans Mellow (mellow_posteurs), son étape suivante, son pays (numéro fiscal, vérification) et « payé chaque lundi ».
--    Rien ne change pour un posteur Ruul ou Upwork.
insert into public.fonctions_sauvegarde (nom, migration, def)
select 'support_fiche', '0927', pg_get_functiondef('public.support_fiche(uuid)'::regprocedure)
where not exists (select 1 from public.fonctions_sauvegarde s where s.nom = 'support_fiche' and s.migration = '0927');

create or replace function public.support_fiche(p_poster uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $function$
declare
  pr public.profiles%rowtype;
  c record;
  m public.mellow_posteurs%rowtype;
  v_ruul boolean;
  v_mellow boolean;
  v_pays text;
  v_manque text[] := array[]::text[];
  v_paie jsonb;
  v_zone text;
  v_tarif numeric;
  v_statut text;
  v_lundi date := (date_trunc('week', (now() at time zone 'Europe/Paris')) + interval '7 days')::date;
begin
  if not (coalesce(auth.role(), '') = 'service_role' or public.is_admin() or auth.uid() = p_poster) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select * into pr from public.profiles where id = p_poster;
  if not found then return null; end if;
  v_ruul := pr.canal_paie = 'ruul';
  v_mellow := pr.canal_paie = 'mellow';
  v_pays := upper(public.paie_pays_posteur(p_poster));
  if v_mellow then
    select * into m from public.mellow_posteurs mp where mp.poster_id = p_poster;
  end if;
  select co.handle_tiktok, co.warmup_started_at, co.warmup_ends_at into c
    from public.comptes co where co.poster_id = p_poster order by co.is_active desc, co.created_at limit 1;

  if v_ruul then
    v_zone := pr.ruul_zone;
    v_tarif := public.ruul_tarif(p_poster);
  elsif v_mellow then
    -- 0927 : un posteur Mellow garde son tarif signé (celui de Ruul), sinon celui de la zone de son pays.
    v_zone := coalesce(pr.ruul_zone, (select z.zone from public.zones_paie_pays z where z.pays = v_pays and z.retire_at is null limit 1));
    v_tarif := public.ruul_tarif(p_poster);
  else
    select z.zone into v_zone from public.zones_paie_pays z where z.pays = v_pays and z.retire_at is null limit 1;
    v_tarif := public.posteur_tarif_semaine(p_poster); /* 0867 */
  end if;

  v_statut := case
    when not pr.is_active then 'inactif (collaboration terminée)'
    when exists (select 1 from public.arrets a where a.poster_id = p_poster and a.annule_at is null and coalesce(a.statut, '') not in ('fait', 'termine', 'annule'))
      then 'arrêt en cours'
    when exists (select 1 from public.posteur_pauses pp where pp.poster_id = p_poster and current_date between pp.debut and coalesce(pp.jusqu_au, current_date))
      then 'en pause jusqu''au ' || (select max(pp.jusqu_au)::text from public.posteur_pauses pp where pp.poster_id = p_poster and current_date between pp.debut and coalesce(pp.jusqu_au, current_date))
    else 'actif' end;

  if pr.premiere_connexion_at is null then v_manque := array_append(v_manque, 'log in to the dashboard'); end if;
  if v_ruul and nullif(btrim(coalesce(pr.ruul_email, '')), '') is null then v_manque := array_append(v_manque, 'give the email of your Ruul account'); end if;
  -- Ruul : d'après le statut lu dans Ruul (0681), pas d'après une supposition.
  if v_ruul and coalesce(pr.ruul_statut, '') not in ('pret', 'paye_1x') then
    if pr.ruul_compte = 'active' then
      v_manque := array_append(v_manque, 'in Ruul, check your identity is verified and your withdrawal method is added, then click « It''s done » in our email');
    elsif pr.ruul_compte = 'invited' then
      v_manque := array_append(v_manque, 'go to app.ruul.io and sign up with this exact email: ' || coalesce(pr.ruul_email, 'your Ruul email') || '. Then add your ID and bank details (5 minutes). You don''t need to wait for an email from Ruul' /* 0705 */);
    elsif pr.ruul_ajoute_at is null then
      v_manque := array_append(v_manque, 'nothing to do for Ruul yet: we add you to Ruul, then you get an email from Ruul');
    end if;
  end if;
  -- 0927 : Mellow : la prochaine étape, d'après le suivi Mellow (relu par la sync) ; la vérification d'identité
  -- seulement si son pays est dans la liste de Mellow.
  if v_mellow and not coalesce(m.pret, false) then
    if m.poster_id is null or m.invite_at is null then
      v_manque := array_append(v_manque, 'nothing to do for Mellow yet: we send you an invitation from Mellow by email, then the setup takes about 10 minutes');
    elsif not coalesce(m.inscrit, false) then
      v_manque := array_append(v_manque, 'open the invitation email from Mellow and create your account with the email already filled in (' || m.email || '), without changing it; no email: check spam; still nothing: tell us and we send it again');
    elsif not coalesce(m.profil_complet, false) then
      v_manque := array_append(v_manque, 'in Mellow, Tasks tab, « Complete Sign Up »: date of birth, citizenship, phone number + SMS code, country of tax residence + tax number (in most countries your national ID number), home address');
    elsif v_pays = any (array['BG','BA','KE','VN','BO','DZ','LB','PA','KW','NA','NP','CM','CI','AO','IQ','VE','YE']) and not coalesce(m.verifie, false) then
      v_manque := array_append(v_manque, 'in Mellow, Profile, « Get verified » (needed in your country): photo of your ID, video selfie, proof of address');
    else
      v_manque := array_append(v_manque, 'in Mellow, Finances: add a Visa or Mastercard debit card in EUR or USD (not Maestro, UnionPay, Payoneer or a US-issued card)');
    end if;
  end if;
  if c.handle_tiktok is null then v_manque := array_append(v_manque, 'create the TikTok account'); end if;
  if c.warmup_started_at is null then v_manque := array_append(v_manque, 'click Start warmup and follow 5 accounts'); end if;
  if pr.slack_user_id is null then v_manque := array_append(v_manque, 'join Slack (recommended)'); end if;

  if v_ruul then
    select jsonb_build_object('semaine', rp.semaine, 'statut', rp.statut, 'montant', rp.montant, 'paye_at', rp.paye_at) into v_paie
      from public.ruul_paiements rp where rp.poster_id = p_poster order by rp.semaine desc limit 1;
  elsif v_mellow then
    -- 0927 : la dernière tâche Mellow ; aucune encore : son dernier paiement d'avant Mellow (historique).
    select jsonb_build_object('cle', t.cle, 'statut', t.statut, 'montant', t.montant, 'devise', t.devise, 'paye_at', t.payee_at) into v_paie
      from public.mellow_taches t where t.poster_id = p_poster and t.statut <> 'annulee' order by t.cree_at desc limit 1;
    if v_paie is null then
      select jsonb_build_object('semaine', rp.semaine, 'statut', rp.statut, 'montant', rp.montant, 'paye_at', rp.paye_at, 'avant_mellow', true) into v_paie
        from public.ruul_paiements rp where rp.poster_id = p_poster order by rp.semaine desc limit 1;
    end if;
  else
    select jsonb_build_object('semaine', pa.semaine, 'statut', pa.statut,
                              'montant', coalesce(pa.montant_finance, pa.montant_approuve, pa.montant_reserve), 'maj_at', pa.updated_at) into v_paie
      from public.paie_paiements_api pa where pa.poster_id = p_poster order by pa.semaine desc limit 1;
  end if;
  return jsonb_build_object(
    'poster_id', pr.id,
    'nom', coalesce(nullif(btrim(concat_ws(' ', pr.prenom, pr.nom)), ''), pr.email),
    'plateforme', case when v_ruul then 'ruul' when v_mellow then 'mellow' else 'upwork' end,
    'actif', pr.is_active,
    'statut', v_statut,
    'zone', v_zone,
    'tarif', v_tarif,
    'pays', v_pays,
    'hm', (select nullif(btrim(concat_ws(' ', mg.prenom, mg.nom)), '') from public.profiles mg where mg.id = pr.manager_id),
    'debut', pr.cohorte_lundi,
    'premiere_connexion', pr.premiere_connexion_at,
    'slack_relie', pr.slack_user_id is not null,
    'tiktok', c.handle_tiktok,
    'warmup_debut', c.warmup_started_at,
    'warmup_fin', c.warmup_ends_at,
    'ruul', case when v_ruul then jsonb_build_object('statut', pr.ruul_statut, 'email_ruul', pr.ruul_email is not null,
                                                     'ajoute_at', pr.ruul_ajoute_at, 'pret_at', pr.ruul_pret_at,
                                                     'premier_paiement_at', pr.ruul_premier_paiement_at,
                                                     'compte_ruul', pr.ruul_compte, 'compte_ruul_vu_at', pr.ruul_compte_vu_at,
                                                     'email_a_at', pr.ruul_email_a_at, 'email_b_at', pr.ruul_email_b_at) end,
    'mellow', case when v_mellow then jsonb_build_object('email', m.email, 'invite_at', m.invite_at, 'inscrit', coalesce(m.inscrit, false),
                                                         'profil_complet', coalesce(m.profil_complet, false), 'verifie', coalesce(m.verifie, false),
                                                         'contrat_signe', coalesce(m.contrat_signe, false), 'pret', coalesce(m.pret, false),
                                                         'pret_at', m.pret_at, 'lu_at', m.lu_at, 'erreur', m.erreur) end,
    'contrat_upwork', case when not v_ruul and not v_mellow then pr.upwork_contract_id end,
    'prochain_lundi', v_lundi,
    'parrainages', jsonb_build_object(
      'declares', (select count(*) from public.creator_referrals r where r.referrer_id = p_poster),
      'invites', (select count(*) from public.parrainage_invitations i where i.parrain_id = p_poster),
      'recrues', (select count(*) from public.parrainage_invitations i where i.parrain_id = p_poster and i.recrue_id is not null)),
    'derniere_paie', v_paie,
    'manque', to_jsonb(v_manque)
  );
end;
$function$;

-- 2. Les consignes (support_consignes, lues avant tout le reste ; la table n'a pas de portée : elles le disent).
insert into public.support_consignes (texte, actif)
select x.texte, true
  from (values
    ($t$[Règle fixe] POSTEUR MELLOW (plateforme de paie « Mellow » sur sa fiche) : il est payé CHAQUE LUNDI via Mellow pour la semaine qui vient de finir (pas de minimum de 50 €, pas « toutes les N semaines » : ça, c'est Ruul). Ne lui parle JAMAIS de Ruul ni d'Upwork. Toutes les consignes, règles et réponses qui parlent de Ruul ne valent que pour les posteurs Ruul (posteurs aux États-Unis). Les excuses pour le passage à Mellow sont ajoutées par l'OS, une seule fois : ne les répète pas. Ce qu'elles disent (à ne pas contredire) : nous avons eu un grave problème avec notre prestataire de paiement, donc tous les paiements passent sur Mellow ; pour continuer d'être payé (dès ce lundi), créer son compte Mellow (environ 10 minutes) ; les semaines déjà faites sont gardées et payées sur Mellow ; les bonus de performance (s'il y a droit) vont à ceux qui passent sur Mellow et continuent avec nous. Ne parle jamais de bot, d'IA ni d'automatisation.$t$),
    ($t$[Règle fixe] Mellow, la mise en place (environ 10 minutes) : 1) ouvrir l'email d'invitation de Mellow et créer le compte avec l'email déjà rempli, sans le changer (pas d'email : regarder les spams ; toujours rien : qu'il nous le dise, on la renvoie) ; 2) prénom et nom comme sur la pièce d'identité, mot de passe 8 caractères avec majuscule, chiffre et caractère spécial, code à 6 chiffres reçu par email ; 3) onglet Tasks, « Complete Sign Up » : naissance, nationalité, téléphone + SMS, pays de résidence fiscale + numéro fiscal (le plus souvent son numéro d'identité national), adresse ; 4) Finances : carte Visa ou Mastercard de débit en EUR ou USD (pas Maestro, UnionPay, Payoneer ni carte émise aux États-Unis). Dis-lui seulement l'étape qui lui manque d'après sa fiche Mellow.$t$),
    ($t$[Règle fixe] Mellow, vérification d'identité : PAS nécessaire pour la plupart (retrait jusqu'à 2 500 € par an sur carte sans elle). Seulement s'il vit dans un pays de la liste Mellow (Bulgarie, Bosnie-Herzégovine, Kenya, Vietnam, Bolivie, Algérie, Liban, Panama, Koweït, Namibie, Népal, Cameroun, Côte d'Ivoire, Angola, Irak, Venezuela, Yémen…) ou pour retirer sur un compte bancaire (SEPA) ou un portefeuille crypto : Profile → « Get verified » (pièce d'identité originale, 4 coins visibles ; selfie vidéo ; justificatif de domicile de moins de 6 mois ; pas de VPN). Tout problème avec Mellow lui-même : il contacte directement le support Mellow (chat dans l'appli Mellow, support@mellow.io).$t$),
    ($t$[Règle fixe] Mellow, qui règle quoi : pour TOUT problème avec Mellow lui-même (compte, vérification, carte, numéro fiscal, SMS, retrait), il contacte DIRECTEMENT le support Mellow : le chat dans l'appli Mellow ou support@mellow.io (dis-le à chaque réponse sur ces sujets). « Dis-le-nous » seulement pour ce que nous seuls pouvons régler : email refusé par Mellow (« + » ou « - » avant le @) ou mauvaise adresse → qu'il nous donne une autre adresse, on l'invite de nouveau ; « Email already exists » → il a déjà un compte Mellow : il se connecte et nous le dit, on le relie ; « already an account using this tax number » → il a un compte Mellow avec un autre email : qu'il nous dise lequel ; aucune invitation reçue après avoir regardé les spams → on la renvoie. Conseils : carte refusée au retrait → l'argent revient sur son solde Mellow en 1 à 2 jours ouvrés, ajouter une autre Visa/Mastercard ; code SMS qui n'arrive pas → attendre 10 minutes et redemander. Mellow ne prend aucun frais de retrait. Deux comptes TikTok : un seul compte Mellow.$t$),
    ($t$[Règle fixe] Posteurs Ruul = seulement les posteurs aux États-Unis (Mellow ne paie pas les cartes américaines) : rien ne change pour eux, ne leur parle jamais de Mellow.$t$)
  ) as x(texte)
 where not exists (select 1 from public.support_consignes s where s.texte = x.texte);

-- 3. Les règles des bots (regles_bots, pour tous les bots).
insert into public.regles_bots (bot, regle, active)
select 'tous', x.regle, true
  from (values
    ($t$Posteur Mellow (canal_paie = mellow) : payé chaque lundi via Mellow pour la semaine qui vient de finir ; l'argent arrive sur son solde Mellow et il le retire sur sa carte, sans frais. Jamais Ruul ni Upwork. Un seul compte Mellow pour 2 comptes TikTok.$t$),
    ($t$Posteur Mellow pas encore prêt (fiche Mellow) : ses semaines déjà faites sont gardées et payées sur Mellow dès que son compte Mellow est prêt ; problème avec Mellow lui-même (compte, vérification, carte, numéro fiscal, SMS, retrait) → support Mellow directement (chat dans l'appli Mellow, support@mellow.io) ; donne-lui l'étape qui manque, jamais une étape déjà faite, jamais la vérification d'identité si son pays ne l'exige pas.$t$)
  ) as x(regle)
 where not exists (select 1 from public.regles_bots r where r.regle = x.regle);

-- 4. Le document « Parcours Mellow » (support_documents ; lu par le bot, pas de portée : le titre la dit).
insert into public.support_documents (titre, contenu, audience, actif, ordre)
select 'Parcours Mellow (seulement les posteurs payés par Mellow)', $doc$Mellow: how posters set up their account and get paid (for posters paid via Mellow only; posters in the United States are not concerned).

Why: we're sorry: we had a serious problem with our payment contractor, so all payments are moving to Mellow. To keep getting paid every Monday (starting this Monday), posters set up their Mellow account (about 10 minutes). Weeks already done are kept and paid on Mellow. Performance bonuses (if eligible) go to those who move to Mellow and keep going with us.

Pay: every Monday via Mellow, for the week that just ended. The money lands on the Mellow balance; the poster withdraws it to their card (usually arrives in minutes). Mellow charges no fee for withdrawals. Weeks already done are kept and paid on Mellow once the account is ready.

Setup (about 10 minutes):
1. Open the invitation email from Mellow (sender: Mellow, about joining Vik Studios) and click the link. The email address is already filled in: don't change it, otherwise the account isn't linked to us. No email? Check spam first; still nothing, tell us and we send it again.
2. Create the account: first and last name as on the ID, a password of 8+ characters with an uppercase letter, a number and a special character (like ! or ?). Confirm the 6-digit code sent by email.
3. Complete the profile (Tasks tab, "Complete Sign Up"): date of birth, citizenship (country of the passport or ID), phone number + SMS code (one phone number = one Mellow account), country of tax residence (where you live) and tax number (in most countries the national ID number), home address.
4. Add a card (Finances): Visa or Mastercard debit card in EUR or USD. Not accepted: Maestro, UnionPay, Payoneer cards, US-issued cards.
5. Done: paid every Monday.

Identity verification: not needed for most people (up to €2,500 per year can be withdrawn to a card without it). Needed only in some countries (Bulgaria, Bosnia and Herzegovina, Kenya, Vietnam, Bolivia, Algeria, Lebanon, Panama, Kuwait, Namibia, Nepal, Cameroon, Côte d'Ivoire, Angola, Iraq, Venezuela, Yemen, …) or to withdraw to a bank account (SEPA) or a crypto wallet. How: Profile → "Get verified": photo of the original ID (4 corners visible, no scan or screenshot), video selfie (turn your head), proof of address less than 6 months old (bank statement, utility bill). About 20 minutes. No VPN.

Tax number by country: Hungary adóazonosító jel (10 digits, tax card "adókártya"); Brazil CPF; Serbia optional (PIB), can stay empty; Turkey T.C. Kimlik No (11 digits, ID card); Poland PESEL (11 digits); Romania CNP (13 digits, ID card); Latvia personas kods (11 digits); Lithuania asmens kodas (11 digits, ID); Italy codice fiscale (health card "tessera sanitaria"); Czech Republic and Slovakia rodné číslo (ID card); Greece AFM (9 digits); France numéro fiscal (13 digits, tax notice or impots.gouv.fr); Finland henkilötunnus; Montenegro JMBG (13 digits, ID card); Bosnia and Herzegovina JMBG/JIB (13 digits, ID card); Germany Steuerliche Identifikationsnummer (11 digits); Croatia OIB (11 digits, ID card); Spain DNI or NIE; Bulgaria EGN (10 digits, ID card); Sweden personnummer; Argentina CUIL (on the DNI); United Kingdom National Insurance number. No tax number at all: Mellow support (chat in the app or support@mellow.io).

Mellow support: For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io.

Tell us only for what only we can fix: Mellow refuses your email ("+" or "-" before the @) or it's the wrong address → give us another address, we invite it. "Email already exists" → you already have a Mellow account: log in and tell us, we link it. "There's already an account using this tax number" → you already have a Mellow account with another email: tell us which one. No invitation after checking spam → tell us, we send it again.

Tips before contacting Mellow support: card refused on withdrawal → the money comes back to the Mellow balance in 1–2 business days; add another Visa/Mastercard. SMS code not arriving → wait 10 minutes and request again.

Two TikTok accounts: one Mellow account is enough, both are paid there.$doc$, 'poster', true, 20
 where not exists (select 1 from public.support_documents d where d.titre = 'Parcours Mellow (seulement les posteurs payés par Mellow)');

-- 5. Les réponses officielles, portée 'mellow' (validées : elles ne sont lues que pour les posteurs Mellow).
insert into public.reponses_officielles (question, reponse, ordre, actif, valide_at, portee, categorie, formulations, action, niveau)
select x.question, x.reponse, x.ordre, true, now(), 'mellow', x.categorie, x.formulations, null, 'bot'
  from (values
    ($q$When am I paid?$q$,
     $r$Every Monday via Mellow, for the week that just ended. The money lands on your Mellow balance and you withdraw it to your card (it usually arrives in minutes). Mellow charges you no fee. The weeks you've already done are kept and paid on Mellow; weeks that are not validated are not paid.$r$,
     4, 'paiement', array['when do I get paid', 'payment day', 'how often am I paid']),
    ($q$How do I set up my Mellow account?$q$,
     $r$It takes about 10 minutes: open the invitation email from Mellow (check your spam) and create your account with the email already filled in (don't change it). Then, in the Tasks tab, click "Complete Sign Up" (date of birth, citizenship, phone + SMS code, country of tax residence and tax number, which is your national ID number in most countries, address), and add a Visa or Mastercard debit card in EUR or USD in Finances. That's it: you're paid every Monday. For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io.$r$,
     5, 'paiement', array['how do I get paid', 'how to create my Mellow account', 'Mellow setup']),
    ($q$Why do I need a Mellow account?$q$,
     $r$We're sorry: we had a serious problem with our payment contractor, so all payments are moving to Mellow. To keep getting paid every Monday (starting this Monday), set up your Mellow account (about 10 minutes): open the Mellow invitation email (check your spam), create your account with the email already filled in, complete your profile (your tax number is your national ID number in most countries) and add a Visa or Mastercard debit card in EUR or USD. The weeks you've already done are kept and paid on Mellow, and performance bonuses (if you're eligible) go to those who move to Mellow and keep going with us.$r$,
     6, 'paiement', array['what is Mellow', 'is Mellow safe', 'why Mellow']),
    ($q$I didn't receive the Mellow invitation$q$,
     $r$The invitation comes from Mellow (about joining Vik Studios). Check your spam folder. If it's not there either, reply here and we'll send you a new invitation.$r$,
     7, 'compte', array['no email from Mellow', 'where is the Mellow link', 'Mellow invite not received']),
    ($q$Which tax number does Mellow ask for?$q$,
     $r$The tax number of your country of tax residence (where you live). In most countries it's simply your national ID number (for example PESEL in Poland, CNP in Romania, codice fiscale in Italy, CPF in Brazil, T.C. Kimlik No in Turkey). In Serbia it's optional. If you have no tax number at all, contact Mellow support directly: the chat in the Mellow app or support@mellow.io.$r$,
     8, 'compte', array['tax number', 'TIN', 'tax ID Mellow']),
    ($q$Do I need to verify my identity on Mellow?$q$,
     $r$Most people don't: you can withdraw up to €2,500 per year to a card without it. Mellow only asks for it in some countries, or if you want to withdraw to a bank account or a crypto wallet. If you need it: Profile → "Get verified" (photo of your ID, a short video selfie and a recent proof of address), about 20 minutes, without a VPN. For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io.$r$,
     9, 'compte', array['KYC Mellow', 'Mellow verification', 'Get verified']),
    ($q$Which card can I add on Mellow?$q$,
     $r$A Visa or Mastercard debit card in EUR or USD, in Mellow under Finances. Maestro, UnionPay, Payoneer cards and US-issued cards aren't accepted. For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io.$r$,
     10, 'paiement', array['card refused', 'can I use Revolut', 'bank account Mellow']),
    ($q$My card was refused when I withdrew my money$q$,
     $r$The money comes back to your Mellow balance in 1 to 2 business days. Add another Visa or Mastercard debit card (EUR or USD, not Maestro, UnionPay, Payoneer or US-issued) and withdraw again. For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io.$r$,
     11, 'paiement', array['withdrawal failed', 'withdrawal declined']),
    ($q$Mellow says my email already exists$q$,
     $r$That means you already have a Mellow account with this address: log in on my.mellow.io with it, and tell us here so we link it to Vik Studios on our side.$r$,
     12, 'compte', array['email already exists', 'I already have a Mellow account']),
    ($q$Mellow refuses my email address$q$,
     $r$Mellow doesn't accept addresses with a "+" or a "-" before the @. Reply here with another email address and we'll send you a new Mellow invitation.$r$,
     13, 'compte', array['email not valid on Mellow', 'invalid email Mellow']),
    ($q$Mellow says there's already an account using my tax number$q$,
     $r$You already have a Mellow account with another email address. Reply here with that email and we'll link it on our side.$r$,
     14, 'compte', array['tax number already used', 'TIN already exists']),
    ($q$Are there fees on Mellow?$q$,
     $r$No: Mellow charges you no fee for withdrawals. Your pay arrives in full on your Mellow balance and you withdraw it to your card.$r$,
     15, 'paiement', array['Mellow fees', 'commission Mellow']),
    ($q$I have 2 TikTok accounts, do I need a second Mellow account?$q$,
     $r$No: you're paid for both accounts on your one Mellow account.$r$,
     75, null, array['two Mellow accounts', 'paid for both accounts on Mellow']),
    ($q$What happens when the collaboration ends?$q$,
     $r$Your last week of posts is paid via Mellow on the following Monday, then your dashboard access is closed.$r$,
     153, 'arret', array['what happens at the end', 'my collaboration was ended', 'after the last week'])
  ) as x(question, reponse, ordre, categorie, formulations)
 where not exists (select 1 from public.reponses_officielles ro where ro.portee = 'mellow' and ro.question = x.question);

-- 6. Le contexte du chatbot (chatbot_contexte, portée 'mellow', pour les posteurs).
insert into public.chatbot_contexte (titre, contenu, audience, actif, portee, categorie)
select x.titre, x.contenu, 'poster', true, 'mellow', x.categorie
  from (values
    ($q$Mellow: the SMS code doesn't arrive$q$,
     $c$Question : The SMS code from Mellow doesn't arrive.

Réponse : Wait 10 minutes and request it again. One phone number can only be used for one Mellow account. Still nothing? Contact Mellow support directly: the chat in the Mellow app or support@mellow.io.$c$, 'compte'),
    ($q$Mellow: password rules$q$,
     $c$Question : Mellow refuses my password.

Réponse : Use at least 8 characters with an uppercase letter, a number and a special character (like ! or ?). For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io.$c$, 'compte'),
    ($q$Mellow: where is my money after a payment$q$,
     $c$Question : Where is my money after I'm paid?

Réponse : Every Monday your pay lands on your Mellow balance. Withdraw it to your Visa or Mastercard debit card in Mellow (it usually arrives in minutes, with no fee from Mellow). For any problem with Mellow itself (account, verification, card, tax number, SMS code, withdrawal), contact Mellow support directly: the chat in the Mellow app or support@mellow.io.$c$, 'paiement')
  ) as x(titre, contenu, categorie)
 where not exists (select 1 from public.chatbot_contexte cc where cc.portee = 'mellow' and cc.titre = x.titre);

-- 7. Le journal des relances Mellow (fonction mellow, action relances) : une ligne par relance envoyée (ou tentée),
--    pour « une par jour au plus » et « 7 au plus ». Nouvelle table : rien d'existant n'est touché.
create table if not exists public.mellow_relances (
  id uuid primary key default gen_random_uuid(),
  poster_id uuid not null references public.profiles(id) on delete cascade,
  numero integer not null check (numero between 1 and 20),
  etape text not null,
  canaux text[] not null default '{}',
  erreur text,
  envoye_at timestamptz not null default now()
);
create index if not exists mellow_relances_poster_idx on public.mellow_relances (poster_id, envoye_at desc);
alter table public.mellow_relances enable row level security;
drop policy if exists mellow_relances_admin on public.mellow_relances;
create policy mellow_relances_admin on public.mellow_relances for select to authenticated using (public.is_admin());
