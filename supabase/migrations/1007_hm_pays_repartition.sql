-- 08/12 : une seule HM qui recrute par pays, chaque HM sur une seule zone de paie
-- (décision de Max). HM de l'OS et HM de Calyra (sans compte OS : hm_id nul).
-- Les posteurs déjà en place gardent leur HM : seul le recrutement change.
with carte(pays, hm_id, hm_nom, zone) as (values
  ('US','9b05fd3b-1124-4c09-ad39-d96fcc9e63ba'::uuid,'Rana Barakli','A'),
  ('GB',null,'GiseleL (Calyra)','A'),('IE',null,'GiseleL (Calyra)','A'),('AU',null,'GiseleL (Calyra)','A'),
  ('NZ',null,'GiseleL (Calyra)','A'),('CA',null,'GiseleL (Calyra)','A'),('SG',null,'GiseleL (Calyra)','A'),
  ('NL',null,'Katherine S (Calyra)','A'),
  ('IL','b1c280eb-02aa-4475-9c80-cbaa9c723654','Amanda C','A'),
  ('DE','77aef269-2432-4df7-be5b-84666b556f74','Regina N','A'),('AT','77aef269-2432-4df7-be5b-84666b556f74','Regina N','A'),
  ('CH','77aef269-2432-4df7-be5b-84666b556f74','Regina N','A'),
  ('NO',null,'tanyaw (Calyra)','A'),('SE',null,'tanyaw (Calyra)','A'),('FI',null,'tanyaw (Calyra)','A'),
  ('DK',null,'tanyaw (Calyra)','A'),('IS',null,'tanyaw (Calyra)','A'),
  ('FR','7b82f9c4-833a-434e-9b40-8cc4a7ab6577','Sara B','A'),('BE','7b82f9c4-833a-434e-9b40-8cc4a7ab6577','Sara B','A'),
  ('LU','7b82f9c4-833a-434e-9b40-8cc4a7ab6577','Sara B','A'),('JP','7b82f9c4-833a-434e-9b40-8cc4a7ab6577','Sara B','A'),
  ('KR','7b82f9c4-833a-434e-9b40-8cc4a7ab6577','Sara B','B'),
  ('IT','feadcf40-e449-4717-884f-5099ce31f772','Margherita Pilia','B'),('HR','feadcf40-e449-4717-884f-5099ce31f772','Margherita Pilia','B'),
  ('SI','feadcf40-e449-4717-884f-5099ce31f772','Margherita Pilia','B'),
  ('GR',null,'JulietaC (Calyra)','B'),
  ('ES',null,'Nicla (Calyra)','B'),('PT',null,'Nicla (Calyra)','B'),('CL',null,'Nicla (Calyra)','B'),('UY',null,'Nicla (Calyra)','B'),
  ('HU','1b9c219e-9e62-47df-9f4d-e2b1fb9a5cc2','Nana Baghirova','B'),('PL','1b9c219e-9e62-47df-9f4d-e2b1fb9a5cc2','Nana Baghirova','B'),
  ('AE','1b9c219e-9e62-47df-9f4d-e2b1fb9a5cc2','Nana Baghirova','B'),('SA','1b9c219e-9e62-47df-9f4d-e2b1fb9a5cc2','Nana Baghirova','B'),
  ('CZ','e47ae922-d8c9-4b62-902d-8d6fd6e99d9f','Olizhia Mairuhu','B'),('SK','e47ae922-d8c9-4b62-902d-8d6fd6e99d9f','Olizhia Mairuhu','B'),
  ('EE','e47ae922-d8c9-4b62-902d-8d6fd6e99d9f','Olizhia Mairuhu','B'),('LV','e47ae922-d8c9-4b62-902d-8d6fd6e99d9f','Olizhia Mairuhu','B'),
  ('LT','e47ae922-d8c9-4b62-902d-8d6fd6e99d9f','Olizhia Mairuhu','B'),
  ('BR','bcde6389-cfdb-4c23-a37e-d7f4f7b71343','kris a','C'),('RO','bcde6389-cfdb-4c23-a37e-d7f4f7b71343','kris a','C'),
  ('MX','bcde6389-cfdb-4c23-a37e-d7f4f7b71343','kris a','C'),('CO','bcde6389-cfdb-4c23-a37e-d7f4f7b71343','kris a','C'),
  ('AR','bcde6389-cfdb-4c23-a37e-d7f4f7b71343','kris a','C'),('VE','bcde6389-cfdb-4c23-a37e-d7f4f7b71343','kris a','C'),
  ('EC','bcde6389-cfdb-4c23-a37e-d7f4f7b71343','kris a','C'),('BO','bcde6389-cfdb-4c23-a37e-d7f4f7b71343','kris a','C'),
  ('RS',null,'Dzenita (Calyra)','C'),('BA',null,'Dzenita (Calyra)','C'),('ME',null,'Dzenita (Calyra)','C'),
  ('BG','e328238b-b9d0-4dd8-bd27-dda46d7a9b34','Erla Menaj','C'),('PH','e328238b-b9d0-4dd8-bd27-dda46d7a9b34','Erla Menaj','C'),
  ('ID','e328238b-b9d0-4dd8-bd27-dda46d7a9b34','Erla Menaj','C'),('IN','e328238b-b9d0-4dd8-bd27-dda46d7a9b34','Erla Menaj','C'),
  ('MY','e328238b-b9d0-4dd8-bd27-dda46d7a9b34','Erla Menaj','C'),('TH','e328238b-b9d0-4dd8-bd27-dda46d7a9b34','Erla Menaj','C'),
  ('VN','e328238b-b9d0-4dd8-bd27-dda46d7a9b34','Erla Menaj','C'),('ZA','e328238b-b9d0-4dd8-bd27-dda46d7a9b34','Erla Menaj','C'),
  ('TR',null,'Tanya (Calyra)','C'),('MA',null,'Tanya (Calyra)','C'),
  ('KZ',null,'minas (Calyra)','C'),('AM',null,'minas (Calyra)','C'),('GE',null,'minas (Calyra)','C'),
  ('LB',null,'minas (Calyra)','C'),('UA',null,'minas (Calyra)','C')
)
insert into public.hm_pays (pays, hm_id, hm_nom, zone, depuis, maj_at)
select pays, hm_id, hm_nom, zone, current_date, now() from carte
on conflict (pays) do update set hm_id = excluded.hm_id, hm_nom = excluded.hm_nom, zone = excluded.zone,
  depuis = excluded.depuis, maj_at = excluded.maj_at
where (hm_pays.hm_id, hm_pays.hm_nom, hm_pays.zone) is distinct from (excluded.hm_id, excluded.hm_nom, excluded.zone);

-- Zones de recrutement des HM de l'OS (texte lu par le guichet du site), alignées sur la carte.
update public.profiles p set zone_recrutement = z.zone
from (values
  ('9b05fd3b-1124-4c09-ad39-d96fcc9e63ba'::uuid,'US'),
  ('b1c280eb-02aa-4475-9c80-cbaa9c723654','IL'),
  ('77aef269-2432-4df7-be5b-84666b556f74','DE + AT + CH'),
  ('7b82f9c4-833a-434e-9b40-8cc4a7ab6577','FR + BE + LU + JP + KR'),
  ('feadcf40-e449-4717-884f-5099ce31f772','IT + HR + SI'),
  ('1b9c219e-9e62-47df-9f4d-e2b1fb9a5cc2','HU + PL + AE + SA'),
  ('e47ae922-d8c9-4b62-902d-8d6fd6e99d9f','CZ + SK + EE + LV + LT'),
  ('bcde6389-cfdb-4c23-a37e-d7f4f7b71343','BR + RO + MX + CO + AR + VE + EC + BO'),
  ('e328238b-b9d0-4dd8-bd27-dda46d7a9b34','BG + PH + ID + IN + MY + TH + VN + ZA')
) z(id, zone)
where p.id = z.id and p.zone_recrutement is distinct from z.zone;
