const fs=require('fs');const P='7587533705237875981',D='7691742207736368416';
const url=id=>`https://www.tiktok.com/@sharp_skincare/photo/${id}`;
const urlD=id=>`https://www.tiktok.com/@project.saxum/photo/${id}`;
const extra=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const im=(n,id=P)=>`images/source/${id}/${n}.jpg`;
const dbl=[{id:'tl',type:'copie',box:[0,0,540,720],de:[540,720]},{id:'tr',type:'copie',box:[540,0,540,720],de:[0,720]}];
const diag=[{id:'br',type:'copie',box:[540,720,540,720],de:[0,0],depuis:'rendu'},{id:'bl',type:'copie',box:[0,720,540,720],de:[540,0],depuis:'rendu'}];
const tlS=s=>s<540?[{id:'tl-coupe',type:'copie',box:[0,0,540,720],de:[0,0],echelle:+(s/540).toFixed(4)}]:[];
const trS=s=>s<540?[{id:'tr-coupe',type:'copie',box:[540,0,540,720],de:[s+2,0]}]:s>540?[{id:'tr-coupe',type:'copie',box:[540,0,540,720],de:[s+2,0],echelle:+((1078-s)/540).toFixed(4)}]:[];
const rec=(id,box,x0,w,y0)=>{const e=+((1440-y0)/720).toFixed(4);return {id,type:'copie',box,de:[+(x0+(w-540*e)/2).toFixed(2),y0],echelle:e}};
const rt=(id,box,x0,w,g)=>{const e=+(Math.min(g/720,w/540)).toFixed(4);return {id,type:'copie',box,de:[+(x0+(w-540*e)/2).toFixed(2),0],echelle:e}};
const T=(x0,w,g)=>rt('tl-haut',[0,0,540,720],x0,w,g), R=(x0,w,g)=>rt('tr-haut',[540,0,540,720],x0,w,g);
const cell=(n,k)=>(extra[`cellules/${n}`]||{})[k];
const imgz=(n)=>{const c=extra[`cellules/${n}`]||{};return Object.entries(c).map(([k,src])=>({id:k+'-propre',type:'image',box:k==='tl'?[0,0,540,720]:k==='tr'?[540,0,540,720]:k==='bl'?[0,720,540,720]:[540,720,540,720],src}))};
const sl=(n,texte,legende,zones,o={})=>{const id=o.id||P;return {image:im(n,id),zones:[...zones,...(extra[`${id}/${n}`]||[])],texte,reference:im(n,id),...(o.app?{app:true,calyra:o.calyra}:{}),banque:{legende}}};
const after=(n)=>[...imgz(n)];
const Z=(id,box,x0,w,y0,h,e)=>({id,type:'copie',box,de:[+(x0+(w-540*e)/2).toFixed(2),+(y0+(h-720*e)/2).toFixed(2)],echelle:e});
const E='7679482226156784929',Q='7582965739796122894';
const slides=[
 sl(1,'HOW TO GLOW UP\nOVER NIGHT','four photo grid of young men: lying in bed with a sheet face mask, a blond man in a white shirt, jogging in a white t-shirt at night, and a glass of cucumber water with ice',[T(0,540,650),R(540,540,650),rec('bl-bas',[0,720,540,720],0,540,806),rec('br-bas',[540,720,540,720],540,540,806),...after(1)]),
 sl(5,'Mouth Taping\nUse a small piece of medical tape to keep your lips closed while you sleep.\n→ The Benefit: Forces nasal breathing all night, ensuring your jaw stays in the correct "mewing" position for 8 hours straight.','four photo grid: a man asleep under a white duvet in a bed with white pillows',dbl,{id:E}),
 sl(3,'Silk Pillowcases\nSwitch from cotton to silk or satin pillowcases to reduce friction while you sleep.\n→ The Benefit: Keeps your skin hydrated and prevents hair frizz by not stripping away natural moisture.','four photo grid: black satin sheets and pillowcases on a bed, and a man in black silk pyjamas',[rec('tl-bas',[0,0,540,720],540,540,1068),rec('tr-bas',[540,0,540,720],0,540,1068),...after(3),...diag]),
 sl(5,'Eat healthy and track your carbs','four photo grid of healthy breakfasts: avocado toast with scrambled eggs and cherry tomatoes, eggs with spinach and berries, with a phone showing a calorie and macro tracking screen',dbl,{id:D,app:true,calyra:{box:[610,300,400,650],rotation:3,carte:{mois:'February 2026',jours:['MON','TUE','WED','THU','FRI','SAT','SUN'],calories:'Calories',proteines:'Protein',lipides:'Fat',glucides:'Carbs',micronutriments:'Micronutrients',voir_tout:'See all',calcium:'Calcium'}}}),
 sl(4,'Petroleum Jelly Slugging\nApply a very thin layer of petroleum jelly over your face after your moisturizer before bed.\n→ The Benefit: It seals in moisture and repairs the skin barrier, making you wake up with incredibly smooth, "plump" skin.','four photo grid: a smiling young man with glowing skin in a black t-shirt',[Z('tl-zoom',[0,0,540,720],540,540,0,690,0.72),R(540,540,690),...after(4),...diag]),
 sl(1,'Magnesium Glycinate\nTake a magnesium glycinate supplement before you go to bed.\n→ The Benefit: Ensures deep sleep, which is when your body produces growth hormones that repair your skin and eyes.','four photo grid: a young man resting in bed with a sheet face mask',[T(0,540,650),Z('tr-zoom',[540,0,540,720],0,540,0,650,0.7),...diag]),
 sl(5,'Beta-Carotene\nIncrease your intake of carrots and sweet potatoes.\n→ The Benefit: Gives your skin a subtle, natural "glow" or "tan" from the inside out that often looks better than a fake tan.','four photo grid: lemon slices and fresh ginger on a wooden board, and a young man with glowing skin in the sun',[{id:'tl-citron',type:'copie',box:[0,0,540,720],de:[10,230],echelle:0.68},R(547,533,700),...diag],{id:Q}),
];
const images={};slides.forEach(s=>{const id=s.image.split('/')[2];images[s.image]={source:(id===P||id===Q)?'sharp_skincare':'saxum',url:(id===P||id===Q)?url(id):urlD(id),slide:+s.image.split('/').pop().split('.')[0]};});
const post={id:'sx-019',format:'original',source:{url:url(P),vues:272400,publie_le:'2025-12-24',accroche:'HOW TO GLOW UP OVER NIGHT'},
 remake_de:url(P),
 titre:'how to glow up overnight 🌙 #glowuptips #selfcaretips #menskincare #nightroutine #skincarehabits',
 musique:{titre:'original sound',url:'https://www.tiktok.com/music/original-sound-7582322503772146454'},
 type_bleo:'full_test',
 notes:"MODE TEXTE. 4e remake de @sharp_skincare, son 4e post le plus vu, « HOW TO GLOW UP OVER NIGHT » (272 k vues, 24/12/2025), avec son gabarit. Ses 5 étapes sont gardées, avec leur paragraphe en anglais. Sa dernière slide est la pub de son kit : elle devient la slide de l'appli, placée au milieu (4e). Ses images du haut sont des infographies ; ses photos du bas sont sous ses paragraphes. On garde donc ses photos propres : sa couverture, son homme souriant pour le slugging, son homme au masque pour le magnésium, ses draps de satin recadrés sous son texte. Pour les autres étapes, on prend nos grilles déjà propres : le lit de sx-014 pour « Mouth Taping », son citron et son gingembre de sx-016 pour « Beta-Carotene ». « Vaseline » devient « petroleum jelly » (nom de marque), et « Aquaphor » est retiré.",
 images,slides};
fs.writeFileSync('posts/sx-019.json',JSON.stringify(post,null,2)+'\n');
