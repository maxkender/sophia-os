-- 03/12 : d'après l'aide de Mellow (pages « tested bank cards » et « limits and thresholds »).
insert into public.regles_bots (bot, regle)
select 'tous', $r$Mellow, la carte (03/12) : Mellow verse en EUR ou USD, mais une carte Visa ou Mastercard dans la monnaie locale (HUF, RSD, PLN, RON, TRY…) marche aussi : la banque convertit. Refusées : Maestro, UnionPay, Payoneer, Swedbank, cartes émises aux États-Unis. Une carte = un seul compte Mellow. Retrait minimum 1 € ou 1 $.$r$
 where not exists (select 1 from public.regles_bots where regle like 'Mellow, la carte (03/12)%');

insert into public.regles_bots (bot, regle)
select 'tous', $r$Mellow, plafond sans vérification (03/12) : sans vérification d'identité, Mellow limite les retraits à 2 500 € par année civile. Si un retrait est bloqué pour une limite, le posteur fait la vérification d'identité dans Mellow (onglet Tasks), puis retire de nouveau. Tout autre souci Mellow : le chat de l'appli Mellow ou support@mellow.io.$r$
 where not exists (select 1 from public.regles_bots where regle like 'Mellow, plafond sans vérification (03/12)%');
