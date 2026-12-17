const fs=require('fs');const P='7585679417750457614',Q='7582965739796122894',D='7691742207736368416';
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
const tri=(n,tlg)=>[T(0,539,tlg),rec('tr-bas',[540,0,540,720],0,539,760),rec('bl-bas',[0,720,540,720],540,540,760),...after(n),{id:'br',type:'copie',box:[540,720,540,720],de:[0,0],depuis:'rendu'}];
const deux=(n,y0)=>[rec('tl-bas',[0,0,540,720],0,539,y0),rec('tr-bas',[540,0,540,720],540,540,y0),...after(n),...diag];
const tri6=[T(0,539,690),rec('tr-bas',[540,0,540,720],0,539,775),rec('bl-bas',[0,720,540,720],540,540,775),...after(6),{id:'br',type:'copie',box:[540,720,540,720],de:[0,0],depuis:'rendu'}];
const slides=[
 sl(1,'Underrated\nimproving spots','four photo grid of young men: a muscular man eating at a kitchen counter, a blond man in close-up, a man lying shirtless, a toned forearm with a watch',[T(0,539,615),R(540,540,615),rec('bl-bas',[0,720,540,720],0,539,808),rec('br-bas',[540,720,540,720],540,540,808),...after(1)]),
 sl(2,'Neck & Jaw\n→ massaging your neck & jawline daily to define your profile\ndo this with a gua sha or your knuckles to reduce retention and reveal a sharper angle','four photo grid: the side profile of a young man with a sharp jawline',[rec('tl-bas',[0,0,540,720],0,536,890),{id:'tr-zoom',type:'copie',box:[540,0,540,720],de:[120,960],echelle:0.62},...after(2),...diag]),
 sl(3,'Eyebrows\na little cleanup or gel makes a huge difference in framing your face and elevating your look','four photo grid: hand-drawn sketches of a groomed eyebrow on cream and white paper',[{id:'tl',type:'image',box:[0,0,540,720],src:'images/source/'+Q+'/cellule-sourcil-1.jpg'},{id:'tr',type:'image',box:[540,0,540,720],src:'images/source/'+Q+'/cellule-sourcil-2.jpg'},...diag]),
 sl(4,'White Smile\n→ maintaining a consistent white smile\nuse a whitening toothpaste and floss daily to make your teeth look brighter and your face cleaner','four photo grid: young men with bright white smiles, close-ups of teeth',[T(0,539,690),rec('tr-bas',[540,0,540,720],540,540,760),...after(4),...diag]),
 sl(5,'Eat healthy and track your carbs','four photo grid of healthy breakfasts: avocado toast with scrambled eggs and cherry tomatoes, eggs with spinach and berries, with a phone showing a calorie and macro tracking screen',dbl,{id:D,app:true,calyra:{box:[610,1000,400,650],rotation:3,carte:{mois:'February 2026',jours:['MON','TUE','WED','THU','FRI','SAT','SUN'],calories:'Calories',proteines:'Protein',lipides:'Fat',glucides:'Carbs',micronutriments:'Micronutrients',voir_tout:'See all',calcium:'Calcium'}}}),
 sl(5,'Clean Lips\n→ how to get perfectly clean lips\nexfoliate gently once a week and use a moisturizing balm to avoid a cracked appearance','four photo grid: young men with curly hair and smooth lips in warm light',deux(5,772)),
 sl(6,'Under Eyes\n→ focusing on your under eyes to look well-rested\napply a cold compress or an eye serum every morning to minimize puffiness and darkness','four photo grid: young men with fresh well-rested eyes, one wearing under-eye patches',tri6),
 sl(7,'Hands & Nails\n→ taking care of your hands & nails regularly\nmoisturize them before bed and keep your nails neat, it shows attention to detail','four photo grid: well-groomed hands with neat nails and a silver bracelet',tri(7,690)),
];
const images={};slides.forEach(s=>{const id=s.image.split('/')[2];images[s.image]={source:id===P?'sharp_skincare':'saxum',url:id===P?url(id):urlD(id),slide:+s.image.split('/').pop().split('.')[0]};});
const post={id:'sx-017',format:'original',source:{url:url(P),vues:418000,publie_le:'2025-12-19',accroche:'Underrated improving spots'},
 remake_de:url(P),
 titre:'underrated improving spots 🧼 #cleanboy #menskincare #glowuptips #skincaretips #mensessentials',
 musique:{titre:'الصوت الأصلي',url:'https://www.tiktok.com/music/-7443503780403972896'},
 type_bleo:'full_test',
 notes:"MODE TEXTE. Deuxième remake de @sharp_skincare, son 2e post le plus vu, « Underrated improving spots » (418 k vues, 19/12/2025), avec le gabarit de atelier/gabarits (variante : sa photo en haut à gauche, son paragraphe sur fond noir en haut à droite, deux photos en bas, son titre au milieu). Ses photos propres sont gardées : celle du haut au-dessus du titre, celles du bas recadrées sous le titre, une répétée en diagonale. Le texte reprend son titre et son paragraphe. Toutes ses étapes sont gardées. Ses planches d'exercices (texte) et son pot de Vaseline (marque) ne sont pas repris : seules ses photos de visages le sont. « Under Eyes / a little cleanup or gel » est en fait sa slide sourcils : elle devient « Eyebrows », sur ses croquis de sourcils déjà nettoyés de sx-016 (son schéma est couvert de texte). « caffeine serum » devient « an eye serum ». La slide de l'appli est en 5e : sa grille de repas, le téléphone de Calyra en bas à droite, le texte sans appli.",
 images,slides};
fs.writeFileSync('posts/sx-017.json',JSON.stringify(post,null,2)+'\n');
