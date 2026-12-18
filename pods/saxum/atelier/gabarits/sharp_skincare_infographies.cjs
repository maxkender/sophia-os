const fs=require('fs');const P='7588155577512086798',D='7691742207736368416';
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
const W='7704759396911287585',N='7585679417750457614';
const slides=[
 sl(1,"it's easy to lose\nface fat",'four photo grid of young men with sharp jawlines: drinking water from a bottle, slicked-back hair, a mirror selfie, a shirtless torso',[T(0,540,625),R(540,540,625),rec('bl-bas',[0,720,540,720],0,540,842),rec('br-bas',[540,720,540,720],540,540,842),...after(1)]),
 sl(5,"Calorie Deficit\n• You can't spot-reduce fat, only overall.\n• Stay 300-500 kcal below maintenance.\n• Focus on clean food, high protein, fewer sugars.\n• As body fat drops, facial fat goes first.\n• Consistency > extremes.",'four photo grid: close-ups of healthy breakfast plates with avocado toast, scrambled eggs, spinach and berries',[Z('tl-zoom',[0,0,540,720],540,540,720,720,0.78),Z('tr-zoom',[540,0,540,720],0,540,720,720,0.78),...diag],{id:D}),
 sl(2,'Hydration & Sodium\n• Most "face fat" is water retention.\n• Drink 2.5-3L of water daily, reduce sodium.\n• Avoid processed foods, add potassium (bananas, spinach).\n• Hydrated skin = tighter, defined look.\n• Your jawline hides under bloat.','four photo grid: a frosted reusable water bottle with time markings on white bed sheets and held in a hand outdoors',dbl,{id:W}),
 sl(4,'Sleep & Hormones\n• Sleep 7-9h, that\'s when cortisol drops.\n• High stress = puffy face, low testosterone.\n• No screens 1h before bed, keep it dark & cool.\n• Balance hormones = less puffiness.\n• Rest is underrated fat loss.','four photo grid: a shirtless man waking up in a white bed by a big window with a city view',[Z('tl-zoom',[0,0,540,720],540,540,0,675,0.72),R(540,540,675),...diag]),
 sl(5,'Eat healthy and track your carbs','four photo grid of healthy breakfasts: avocado toast with scrambled eggs and cherry tomatoes, eggs with spinach and berries, with a phone showing a calorie and macro tracking screen',dbl,{id:D,app:true,calyra:{box:[90,1000,400,650],rotation:-3,carte:{mois:'February 2026',jours:['MON','TUE','WED','THU','FRI','SAT','SUN'],calories:'Calories',proteines:'Protein',lipides:'Fat',glucides:'Carbs',micronutriments:'Micronutrients',voir_tout:'See all',calcium:'Calcium'}}}),
 sl(5,'Cardio\n• Cardio defines your shape, it doesn\'t destroy it.\n• Do 3-4 weekly sessions: incline walk, sprints, or cycling.\n• Best post-workout or on rest days for fat burn.\n• Keep it 20-40 minutes, consistent, not exhausting.\n• It reveals muscle tone and keeps your look sharp.','four photo grid: a shirtless man running on a red track, and a shirtless man riding a bike',[T(0,540,675),R(540,540,675),...after(5),...diag]),
 sl(6,'Chin Tuck Exercise\n• Bring the chin straight back 1-2 cm (not down).\n• Imagine a string pulling the crown up.\n• Do 3 sets x 10 slow reps daily.\n• Decompresses neck, reduces double-chin.\n• Foundation for a sharp jawline.','four illustrations of a man doing a chin tuck against a wall',[T(0,540,675),Z('tr-zoom',[540,0,540,720],0,540,0,675,0.7),...diag]),
 sl(7,'Facial Circulation\n• Cold water splash or ice roller every morning.\n• Improves lymph flow & tightens skin.\n• Use gua sha 3-4x/week with oil.\n• Better circulation = less swelling.\n• Sharp features come from good blood flow.','four photo grid: a shirtless young man holding up a blue ice roller',[Z('tl-zoom',[0,0,540,720],540,540,0,675,0.72),R(540,540,675),...after(7),...diag]),
 sl(2,'Posture & Neck\n• Keep neck straight, shoulders back.\n• Bad posture makes your chin fold forward.\n• Train upper back, traps, and neck flexors.\n• Better posture = visible jaw angle.\n• It\'s an instant transformation.','four photo grid: the side profile of a young man with a straight neck and a sharp jawline',[rec('tl-bas',[0,0,540,720],0,536,890),{id:'tr-zoom',type:'copie',box:[540,0,540,720],de:[120,960],echelle:0.62},...diag],{id:N}),
];
const images={};slides.forEach(s=>{const id=s.image.split('/')[2];images[s.image]={source:(id===P||id===N)?'sharp_skincare':'saxum',url:(id===P||id===N)?url(id):urlD(id),slide:+s.image.split('/').pop().split('.')[0]};});
const post={id:'sx-018',format:'original',source:{url:url(P),vues:302400,publie_le:'2025-12-26',accroche:"it's easy to loose face fat"},
 remake_de:url(P),
 titre:'losing face fat is easier than you think 🧊 #glowuptips #menskincaretips #skinhealth #selfcare #faceFat',
 musique:{titre:'son original',url:'https://www.tiktok.com/music/son-original-7499349212452047638'},
 type_bleo:'full_test',
 notes:"MODE TEXTE. 3e remake de @sharp_skincare, son 3e post le plus vu, « it's easy to loose face fat » (302 k vues, 26/12/2025), avec son gabarit (atelier/gabarits). Ses 7 étapes sont gardées, avec leurs puces en anglais. Ses images sont surtout des infographies couvertes de texte, et ses photos du bas sont sous ses puces. On garde donc ses photos propres : la couverture, le lit pour « Sleep », la piste et le vélo pour « Cardio », l'illustration du chin tuck, le rouleau de glace. Pour les étapes sans photo propre, on prend nos grilles déjà propres : ses assiettes du matin pour « Calorie Deficit », sa gourde (sx-013) pour « Hydration », son profil de cou (sx-017) pour « Posture & Neck ». La slide de l'appli est en 5e.",
 images,slides};
fs.writeFileSync('posts/sx-018.json',JSON.stringify(post,null,2)+'\n');
