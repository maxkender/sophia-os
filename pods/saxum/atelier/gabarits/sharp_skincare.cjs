const fs=require('fs');const P='7582965739796122894',D='7691742207736368416';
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
const slides=[
 sl(1,'clean boy\nTricks','four photo grid of young men: a man in a cap and hood wearing under-eye patches, a muscular back, a mirror selfie in a white long-sleeve top',[T(0,539,585),rec('tr-dos',[540,0,540,720],540,540,815),rec('bl-miroir',[0,720,540,720],0,540,815),...after(1),{id:'br',type:'copie',box:[540,720,540,720],de:[0,0],depuis:'rendu'}]),
 sl(2,'Ice Water / Ice Bowl\nCold water reduces puffiness fast and sharpens your jawline. Boosts circulation and gives your skin a clean, awake look in seconds.','four photo grid: a glass bowl of ice cubes and ice water on white sheets',[T(0,538,690),R(540,540,690),...after(2),...diag]),
 sl(3,'Eyebrow Grooming\nClean, shaped brows instantly make your face look sharper. Trim long hairs and brush them up for a natural, lifted look.','four photo grid: hand-drawn sketches of a groomed eyebrow on cream paper',[T(0,523,720),R(525,555,720),...after(3),...diag]),
 sl(4,'Lip balm\nA thin layer at night keeps lips smooth and hydrated. Gives a clean, healthy look without effort.','four photo grid: close-ups of smooth lips and a smile',[rec('tl-levres',[0,0,540,720],0,540,948),R(540,540,655),...after(4),...diag]),
 sl(5,'Eat healthy and track your carbs','four photo grid of healthy breakfasts: avocado toast with scrambled eggs and cherry tomatoes, eggs with spinach and berries, with a phone showing a calorie and macro tracking screen',dbl,{id:D,app:true,calyra:{box:[90,300,400,650],rotation:-3,carte:{mois:'February 2026',jours:['MON','TUE','WED','THU','FRI','SAT','SUN'],calories:'Calories',proteines:'Protein',lipides:'Fat',glucides:'Carbs',micronutriments:'Micronutrients',voir_tout:'See all',calcium:'Calcium'}}}),
 sl(5,'Tea (Green + Ginger)\nReduces bloating and clears skin from the inside. A perfect daily drink for a clean look.','four photo grid: lemon slices and fresh ginger on a wooden board, and a young man with glowing skin in the sun',[{id:'tl-citron',type:'copie',box:[0,0,540,720],de:[10,230],echelle:0.68},R(547,533,700),...after(5),...diag]),
 sl(6,'Sea Salt Spray\nAdds natural texture and volume for that effortless "clean boy" hair. Scrunch into damp hair and let it air-dry.','four photo grid: a young man with wavy hair taking a mirror selfie in a white tank top, and drinking water under a blue sky next to a black spray bottle',[T(0,527,700),R(529,551,720),...after(6),...diag]),
 sl(7,'SPF\nSPF keeps your skin clean, even-toned, and protected every single day. Prevents dark spots, texture, and premature aging.','four photo grid: a smiling young man with curly hair in a wetsuit on a sandy beach, and a close-up of a young man in the sun',[rec('tl-visage',[0,0,540,720],0,519,1000),R(521,559,695),...after(7),...diag]),
];
const images={};slides.forEach(s=>{const id=s.image.split('/')[2];images[s.image]={source:id===P?'sharp_skincare':'saxum',url:id===P?url(id):urlD(id),slide:+s.image.split('/').pop().split('.')[0]};});
const post={id:'sx-016',format:'original',source:{url:url(P),vues:2300000,publie_le:'2025-12-12',accroche:'clean boy Tricks'},
 remake_de:url(P),
 titre:'clean boy tricks 🧼 #cleanboy #menskincare #glowuptips #skincarehabits #selfcare',
 musique:{titre:'Billie Jean Remix FULL REMIX ON MY YT',url:'https://www.tiktok.com/music/billie-jean-remix-full-remix-on-my-yt-7527415303060376353'},
 type_bleo:'full_test',
 notes:"MODE TEXTE. Premier remake de @sharp_skincare (compte modèle ajouté le 10/12), son post le plus vu « clean boy Tricks » (2,3 M vues, 12/12/2025), avec son gabarit monté dans l'atelier. Son format : 4 photos différentes par slide, un titre et un paragraphe écrits sur la rangée du bas. Gabarit : ses photos du haut gardées (recadrées sur la vraie coupure quand elle n'est pas à 540), la rangée du bas refaite en diagonale (ses textes ne s'effacent pas proprement sur ses photos), ou ses photos du bas recadrées sous ses textes quand c'est utile. Le texte reprend son titre et son paragraphe. Toutes ses étapes sont gardées, sans rien écarter. « Vaseline » devient « Lip balm » (nom de marque) : on garde ses photos de lèvres, pas ses pots de marque. Les marques sont effacées : le logo NY de la casquette, le flacon de son compte (SHARP), l'imprimé de la combinaison, l'étiquette du bocal de thé. Sur le schéma des sourcils, ses annotations sont effacées. La slide de l'appli est en 5e : sa grille de repas, le téléphone de Calyra en haut à gauche, le texte sans appli.",
 images,slides};
fs.writeFileSync('posts/sx-016.json',JSON.stringify(post,null,2)+'\n');
