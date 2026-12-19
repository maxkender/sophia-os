// EN CHANTIER (18/12) : reconstitue le papier vierge d'un post de @myvocab sur
// vieux papier (93 k 7699758213033397534, 12 k 7717483085985500446) à partir
// de ses slides de mots, qui partagent EXACTEMENT le même papier : chaque pixel
// est pris dans une slide où il n'y a pas d'encre ; là où toutes en ont (son
// mot, toujours au même endroit), il est pris 300 px plus haut ou plus bas.
// Reste à faire : corriger la luminosité de ce comblement (un fantôme du mot
// reste visible), puis caler ses polices et sa pub sur papier.
// Usage : node atelier/papier.mjs <id du post> <sortie.jpg> 2 3 4
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { writeFileSync } from "node:fs";
const [t,out,...ns]=process.argv.slice(2);
const W=1080,H=1350;const ds=[];
for(const n of ns){const i=await loadImage(`images/source/${t}/${n}.jpg`);const c=createCanvas(W,H),x=c.getContext("2d");x.drawImage(i,0,0);ds.push(x.getImageData(0,0,W,H).data)}
const L=(d,p)=>0.3*d[p]+0.59*d[p+1]+0.11*d[p+2];
// encre de chaque slide, dilatée de 3 px
const encre=ds.map(d=>{const m=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=(y*W+x)*4;if(L(d,p)<185)m[y*W+x]=1}const m2=new Uint8Array(W*H);const r=8;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(m[y*W+x])for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const yy=y+dy,xx=x+dx;if(yy>=0&&yy<H&&xx>=0&&xx<W)m2[yy*W+xx]=1}return m2});
const c=createCanvas(W,H),x=c.getContext("2d");const img=x.createImageData(W,H);const o=img.data;let trous=0;const trou=new Uint8Array(W*H);
for(let k=0;k<W*H;k++){const libres=ds.map((d,i)=>encre[i][k]?-1:i).filter(i=>i>=0);const p=k*4;
 if(libres.length){let s=[0,0,0];for(const i of libres){s[0]+=ds[i][p];s[1]+=ds[i][p+1];s[2]+=ds[i][p+2]}o[p]=s[0]/libres.length;o[p+1]=s[1]/libres.length;o[p+2]=s[2]/libres.length}
 else {trous++;trou[k]=1;o[p]=ds[0][p];o[p+1]=ds[0][p+1];o[p+2]=ds[0][p+2]}o[p+3]=255}
// le dessin commun (ornement, taches) : partout encre → trou ; on ne bouche que la zone des textes
let bouches=0;for(let y=360;y<1060;y++)for(let X=40;X<1040;X++){const k=y*W+X;if(!trou[k])continue;for(const dy of [-300,-330,-360,300,330]){const yy=y+dy;if(yy<0||yy>=H)continue;const kk=yy*W+X;if(trou[kk])continue;const p=k*4,q=kk*4;o[p]=o[q];o[p+1]=o[q+1];o[p+2]=o[q+2];bouches++;break}}
x.putImageData(img,0,0);writeFileSync(out,c.toBuffer("image/jpeg",95));console.log("trous",trous,"bouchés",bouches);
