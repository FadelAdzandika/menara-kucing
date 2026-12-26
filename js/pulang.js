/* Pulang ke Kandang • SVG mandiri. Semua sprite berjangkar tengah bawah. */
globalThis.PulangArt=(()=>{
'use strict';
const I='#25263c',W='#fff8e7',R='#ef4852',Y='#ffca47',T='#14968d',B='#67d8eb',P='#ff9296',D='#aa5441';
let uid=0;
const path=(d,f='none',s=I,w=3)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`,
flat=(d,f)=>path(d,f,'none'),line=(d,s=I,w=3)=>path(d,'none',s,w),
e=(x,y,a,b,f,s='none',w=3)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`,
r=(x,y,a,b,k,f,s=I,w=3)=>`<rect x="${x}" y="${y}" width="${a}" height="${b}" rx="${k}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`,
g=(x,y,z,h,t='')=>`<g transform="translate(${x} ${y}) scale(${z}) ${t}">${h}</g>`,
svg=(a,b,h)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${a} ${b}" stroke-linecap="round" stroke-linejoin="round">${h}</svg>`,
each=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join(''),
spark=(x,y,z=1,f=W)=>g(x,y,z,flat('M0 -11Q1 -2 8 0Q1 2 0 11Q-2 2 -8 0Q-2 -2 0 -11',f)),
shadow=(x,y,a)=>e(x,y,a,6,'#48223438'),
paw=(x,y,z,c)=>g(x,y,z,e(0,3,6,4.6,c)+e(-6,-3,2.4,3,c)+e(0,-6,2.5,3,c)+e(6,-3,2.4,3,c)),
heart=(x,y,z)=>g(x,y,z,path('M0 8C-22 -6 -6 -15 0 -7C7 -15 21 -5 0 8Z',R)+line('M-7 -4l2 -2',W,2)),
fur={oren:['#ffac3e','#df6122'],abu:['#91a4be','#576587'],putih:['#fffdf5','#e3c7bd'],cokelat:['#e3a374','#965337']};
/** Warna bulu tiap jenis tamu dan Kucingku. Belangnya dibuat dari warna itu juga. */
function coat(type){
 if(fur[type])return fur[type];
 const c=globalThis.Art.fur(type),v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),dark=v[0]*.3+v[1]*.6+v[2]*.1<100;
 return fur[type]=[c,'#'+v.map(x=>Math.round(dark?x+(255-x)*.38:x*.72).toString(16).padStart(2,'0')).join('')];
}
function head(type,pose){
 const [c,d]=coat(type),back=pose==='diam'||pose==='lompat',hit=pose==='kaget';
 return path('M-32 -3Q-37 -22 -32 -30Q-25 -31 -13 -21Q0 -24 13 -21Q25 -32 32 -31Q36 -22 32 -4C50 22 24 27 0 27S-50 21 -32 -3Z',c)
 +flat('M-30 -9L-30 -25L-18 -17ZM18 -17L30 -26L30 -10Z',back?d:P)
 +flat('M-13 -19Q-8 -1 -7 -20L-3 -21Q0 2 4 -21L8 -20Q9 -2 14 -19Q1 -23 -13 -19M-35 3l12 4 -13 1M-35 13l12 -2 -10 6M35 3l-12 4 13 1M35 13l-12 -2 10 6',d)
 +line('M-29 9l-12 -2m13 7 -12 3M29 9l12 -2m-13 7 12 3',I,2)
 +(back?flat('M-31 18Q0 28 31 18Q27 25 0 25T-31 18','#55203924'):
 flat('M-30 19Q-21 21 -11 14Q0 5 11 14Q22 21 30 18Q22 26 0 26T-30 19',W)
 +e(-19,12,6,3,P)+e(19,12,6,3,P)
 +(hit?each(2,i=>e(i?15:-15,3,8,9,'white',I,2.5)+e(i?15:-15,4,3,4,I))+e(0,17,4,5,R,I,2):
 pose==='happy'?line('M-21 6q6 -10 12 0M9 6q6 -10 12 0')+path('M-6 14Q0 27 6 14Z',R,I,2):
 each(2,i=>e(i?16:-13,4,4.5,6,I)+e(i?17:-12,2,1.6,1.6,W))+line('M-5 13q3 5 6 0q3 5 6 0',I,2))
 +flat('M-3 9Q0 7 4 9Q1 15 -3 9',I));
}
function player(type='oren',pose='diam'){
 const [c,d]=coat(type),j=pose==='lompat',hit=pose==='kaget',id='pk'+(++uid);
 const body=each(2,i=>g(0,0,i?'1 1':'-1 1',e(16,j?85:84,11,9,W,I)+(j?paw(16,86,.72,P):'')))
 +path('M-19 48C-38 66 -26 88 0 88S38 66 19 48Z',c)
 +flat('M-24 64l16 5 -17 2M24 64L8 69l17 2',d)
 +line('M2 79Q34 94 40 66',I,15)+line('M2 79Q34 94 40 66',c,9)+line('M38 72l3 -7',W,8)+line('M16 80l-1 6m12 -7 2 5',d,4)
 +path('M-12 51Q-33 50 -45 64L-33 65L-35 75Q-23 73 -12 57Z',R)
 +r(-23,46,46,14,7,R)+line('M-14 56h16','#ff9582',2)
 +g(0,29,.93,head(type,pose),hit?'rotate(-10)':'');
 return svg(110,114,(j?'':shadow(55,106,33))+`<defs><filter id="${id}" x="-30%" y="-30%" width="160%" height="160%"><feMorphology in="SourceAlpha" operator="dilate" radius="4"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>`
 +`<g filter="url(#${id})">${g(55,j?2:9,1,body)}</g>`);
}
function home(filled=false,type='oren'){
 return svg(142,116,shadow(71,108,59)+r(18,34,106,71,9,'#e5853a')+r(22,36,98,62,6,'#ffcb68','none')
 +line('M24 66h92M24 82h92','#df843c',2)
 +path('M34 101V73C34 24 108 24 108 73V101Z','#993e39')+path('M39 100V76C39 31 103 31 103 76V100Z','#592c42','none')
 +path('M13 49Q4 46 10 37L59 8Q71 1 83 8L132 37Q138 47 128 50L71 24Z',R)
 +line('M15 40L63 12Q70 8 76 11','#ffb58a',4)
 +e(71,26,17,16,Y,I)+paw(71,27,1.32,D)
 +r(30,88,82,19,10,R)+r(35,85,72,13,7,'#ff9b84',I,2)
 +(filled?g(71,72,.88,head(type,'happy'))+e(51,96,10,7,W,I)+e(91,96,10,7,W,I):heart(71,69,1.05)+spark(50,76,.6)+spark(90,60,.55))
 +spark(16,70,.9)+spark(126,59,.75));
}
function fish(){return svg(58,46,e(29,23,22,20,'#fff7b586')+path('M5 24Q19 5 37 19L50 13L47 24L50 35L37 30Q19 44 5 24Z',Y,'#8f4c2c',3)+flat('M9 26Q20 32 35 26Q20 39 9 26',W)+line('M22 17q6 7 0 13','#cd752a',2)+e(15,23,2.5,2.5,I)+spark(38,8,.7)+spark(8,37,.6))}

const wheels=()=>[31,88].map(x=>e(x,73,7,7,I)+e(x,73,3,3,W)).join('')+r(13,59,94,10,5,Y);
function bag(c){return r(12,0,16,12,3,W)+r(0,8,40,36,6,c)+line('M9 11v30m22 0V11',I,2)+r(15,21,10,8,2,Y,I,2)+line('M15 13h10',W,2)}
function walker(chef){
 const x=chef?62:79;
 return g(x,0,1,line('M-10 59q-25 8 -27 -8',I,11)+line('M-10 59q-25 8 -27 -8',chef?'#e3a374':'#91a4be',6)
 +e(-14,73,10,6,W,I)+e(15,69,10,6,W,I)
 +path('M-15 40Q-31 71 1 71Q30 70 15 40Z',chef?W:'#396db2')
 +path('M-16 48L0 61L15 48Z',chef?R:Y)
 +path('M14 50q14 1 12 9q-2 7 -13 1',W)
 +(!chef?path('M-14 52Q-23 52 -31 44Q-44 43 -39 53Q-34 60 -14 61',W):path('M-14 50Q-26 44 -29 51Q-31 57 -14 60',W))
 +g(0,chef?35:29,chef?.76:.85,head(chef?'cokelat':'abu','ok'))
 +(chef?path('M-16 22L-17 16C-31 12 -21 0 -10 6Q0 -4 10 6C23 0 30 15 17 17L16 22Z',W)+line('M-8 19v-6m14 6v-6','#d6ad97',2):''))
 +(!chef?g(14,39,.91,bag('#d76c49'),'rotate(8 20 40)'):'');
}
const puddle=(color,light)=>path('M15 59Q6 46 37 45C37 32 74 29 82 43Q116 37 107 55C127 68 85 74 72 69Q53 81 32 70C10 77 -4 63 15 59Z',color,light,3)+line('M19 60h14m46 3h16m-55 5h7',W,3)+e(101,32,6,3,color,light,2)+e(14,40,5,3,color,light,2);
const objects={
 tamu:()=>walker(false),
 troli:()=>line('M25 62V34C25 0 95 0 95 34V62',I,9)+line('M25 62V34C25 0 95 0 95 34V62',Y,4)+e(60,9,6,6,Y,I)+g(25,18,1,bag(R))+g(59,25,.85,bag('#4dbab0'))+wheels(),
 robot:()=>r(14,36,92,36,18,'#405476')+e(60,40,46,21,W,I)+e(60,39,34,14,'#b8d3e4',I,2)+r(46,25,28,17,8,R)+e(60,27,14,6,P,I,2)+line('M39 63h14m15 0h12','#83ffdf',4)+line('M13 63l-7 4m10 0 -4 6m92 -8 9 4',I,3),
 basah:()=>puddle('#77d7eb','#409cbc')+path('M51 12H76L91 62H65Z','#ed9737')+path('M45 12H76L65 64H32Z',Y)+line('M51 19h16M54 31l-2 12',I,5)+e(50,52,3,3,I),
 koki:()=>walker(true),
 hidangan:()=>line('M25 62V24H10m81 38V31',I,5)+r(31,44,48,10,4,R)+r(19,31,84,9,4,T)+path('M31 30C31 1 91 1 91 30Z','#b7d5e1')+e(61,8,5,5,Y,I)+line('M41 24q3 -7 11 -8',W,4)+wheels(),
 panci:()=>g(60,42,1,r(-43,-11,86,13,6,D)+r(-30,-16,60,46,13,R)+line('M-22 -4v13',P,5)+r(-9,-32,18,10,5,Y)+r(-34,-23,68,10,5,'#c3deed'),'rotate(-23)'),
 kuah:()=>puddle('#ec7844','#b74038')+e(53,52,16,10,'#ffbd55')+line('M32 53l6 3m25 3 6 -7m10 -7 5 3',T,5)+r(42,41,12,12,2,W,D,2),
 kepiting:()=>line('M41 55q-19 -3 -20 9m19 0 -10 9m49 -18q19 -3 20 9m-19 0 10 9M30 49L17 33m72 16 14 -16',I,7)+each(2,i=>g(i?120:0,0,i?'-1 1':1,path('M10 13L20 27L30 17Q43 41 19 43Q-1 40 10 13Z',R)))
 +e(60,52,33,21,'#ff6548',I)+each(2,i=>e(47+26*i,32,9,11,W,I)+e(48+26*i,33,4,6,I))+line('M51 54q8 9 17 0')+e(40,51,5,3,P)+e(80,51,5,3,P),
 bola:()=>e(60,43,33,33,W,I)+flat('M29 49Q25 24 47 14Q43 23 50 32Q33 33 29 49M50 32Q83 17 92 42Q91 60 78 69Q81 41 50 32',R)+flat('M50 32Q42 64 67 74Q48 78 36 62Q34 46 50 32',Y)+flat('M50 32Q68 14 77 17Q64 8 47 14Z',B)+e(50,32,9,7,W,I,2),
 ombak:()=>path('M5 64C35 57 31 8 82 19Q107 25 95 42Q82 29 76 44Q72 60 114 62Q105 78 75 70Q52 79 39 68Q18 76 5 64Z','#229cd6','#24658e')+path('M36 36C55 4 104 9 102 36Q99 49 85 40Q80 49 69 42Q55 48 54 35Q40 43 36 36Z',W,'#24658e')+line('M30 59l14 -10m41 14 8 1',B,4),
 selancar:()=>rider(false),
 ski:()=>rider(true),
 salju:()=>path('M28 48Q23 27 39 22Q47 5 65 12Q84 9 88 28Q101 40 91 55Q88 74 69 73Q56 82 41 71Q25 69 28 48Z','white','#415a82')+flat('M33 53Q67 73 89 34Q96 57 75 68Q43 78 33 53','#b6e4ff')+line('M43 35l7 -6m13 20 4 -3m8 -17h2','#c1e6fa',5),
 luncur:()=>line('M16 71H94Q113 71 109 56M32 51v20m52 -20v20',I,6)+r(9,46,93,11,5,'#c36a45')+r(24,20,40,26,3,R)+r(20,14,48,10,3,R)+line('M44 17v26',Y,7)+r(67,28,26,18,3,T)+line('M80 30v13',W,4),
 es:()=>puddle('#87dfff','#577bce')+flat('M24 64l24 -23h13L37 64Zm22 0 22 -22h7L53 64ZM76 60l15 -14h9L86 60Z','#e6ffff')+spark(32,39,1.2,'white')+spark(79,34,.9,'white')
};
function rider(ski){
 return (ski?line('M10 70h88q11 0 13 -9M18 78h80q12 0 15 -7',I,5):path('M5 67Q30 58 114 55Q103 77 43 77Q19 77 5 67Z',Y)+line('M21 68l66 -5',R,4))
 +g(60,0,1,r(-18,33,36,31,12,ski?R:T)+e(-13,62,10,6,W,I)+e(13,62,10,6,W,I)
 +(ski?line('M-27 45l-15 25m69 -25 -8 23',I,3):'')
 +each(2,i=>g(0,0,i?1:'-1 1',path('M14 42q23 -11 19 2q-1 5 -18 9',W)))
 +g(1,27,.76,head(ski?'abu':'putih','happy'))
 +r(-22,20,46,15,7,ski?B:I)+line('M-12 24l-5 5m30 -5 -5 5',W,2));
}
const obstacle=(name,flip=false)=>svg(120,84,shadow(60,75,44)+g(flip?120:0,0,flip?'-1 1':1,objects[name]()));

const places={
 lobi:['#ffda9c','#ffd08c','#dc9859','#62c8ae','#279b8d','#c9f4d9'],
 dapur:['#fbc2a8','#ffcfb5','#da9078','#fff0bd','#f6b743','#fffbee'],
 pantai:['#63dbe1','#46cdd9','#15aabb','#ffdc87','#ecaf52','#fff3bb'],
 gunung:['#d4e6ff','#c5defc','#99bce8','#fafaff','#94c6ed','#dbf5ff']
};
function lane(place,i=0,safe=false){
 const [a,b,c,m,n,l]=places[place],beach=place==='pantai',snow=place==='gunung';
 let h=r(0,0,390,90,0,safe?m:i%2?b:a,'none');
 if(safe){
 h+=each(2,k=>line('M0 '+(k?86:4)+'H390',n,7)+line('M0 '+(k?82:8)+'H390',l,2))
 +each(7,j=>g(30+j*55,46,1,paw(0,0,1.2,n),'rotate('+(j%2?15:-15)+')'));
 if(beach||snow)h+=each(14,j=>e(j*29,18+j%3*26,2,1.5,n));
 }else{
 h+=line('M0 1H390',c,2)+line('M0 4H390','#ffffff69',3);
 if(!snow&&!beach)h+=each(6,j=>{let x=j*78+(i%2?0:39);return line('M'+x+' 1v89',c+'88',2)+flat('M'+x+' 0l8 8 -8 8 -8 -8Z',c)})+
 each(5,j=>line('M'+(15+78*j)+' 69l6 -6m1 7 10 -10','#ffffff54',3));
 else h+=each(9,j=>g((j*89+i*37)%353+8,16+(j*43+i*33)%62,.84,beach?line('M0 0q6 6 13 0q6 6 13 0','#ffffff94',3):line('M0 0h18m6 0h5','#ffffffb8',4)));
 h+=each(2,k=>g(k?368:22,45,(i%2?1:-1)+' 1',line('M-6 -6l6 6 -6 6m9 -12 6 6 -6 6',beach?'#167f9c85':snow?'#648cca91':'#a44f2c70',3)));
 }
 return svg(390,90,h).replace('<svg ','<svg preserveAspectRatio="none" ');
}
function plant(){return path('M0 0Q-37 -3 -30 -32Q-10 -31 -4 -13Q-17 -39 0 -51Q16 -39 6 -14Q17 -35 31 -31Q32 -7 0 0Z','#27987d')+line('M0 0v-32M0 -2l-20 -19M0 -2l20 -19','#93d967',3)+path('M-19 -4H19L14 24H-14Z','#cc6742')+r(-22,-7,44,10,4,Y)}
function pine(){return r(-6,-20,12,26,2,D)+each(3,i=>g(0,-i*21,1-i*.16,path('M-32 -5L0 -52L32 -5Q21 2 11 -4Q0 4 -11 -4Q-20 2 -32 -5Z','#268782')+path('M-27 -13L0 -55L27 -13Q22 -7 11 -13Q0 -4 -11 -13Q-22 -7 -27 -13Z',W)))}
function palm(){return path('M-10 0Q-11 -37 12 -71L21 -69Q6 -42 9 0Z','#c97844')+line('M-4 -14l10 3m-6 -21 8 4m-1 -21 7 3',D,3)+g(17,-66,1,path('M0 0Q-26 17 -39 3Q-33 -12 -11 -10Q-33 -19 -25 -31Q-6 -31 0 -15Q19 -41 42 -23L13 -8Q41 -12 47 15Q25 21 9 1Q17 19 6 30Q-8 21 0 0Z','#20a578')+e(-3,2,7,7,D,I)+e(8,4,7,7,D,I))}
function destination(place){
 const out=place==='pantai'||place==='gunung',snow=place==='gunung',hotel=place==='lobi';
 let h=r(0,0,390,125,0,out?snow?'#849cdb':'#82e5fb':hotel?'#ffc566':'#9bdcc7','none');
 if(out)h+=e(291,29,18,18,'#fff6ba')+each(3,i=>g(18+i*140,26+i%2*10,1,e(28,0,35,6,'#ffffffba')+e(25,-6,15,8,'#ffffffba')))
 +(snow?flat('M0 63L85 10L124 52L223 2L290 68L337 23L390 74V125H0Z','#627cb4')+flat('M45 35L85 10L113 40L85 30L75 35L67 30ZM308 51L337 23L367 52L339 41L331 46Z',W):r(0,55,390,45,0,'#17b7ca','none')+line('M0 60H390m-300 9h30m153 3h31',W,3))
 +flat('M0 79Q55 65 96 80T192 69T285 78T390 73V125H0Z',snow?'#f7faff':'#ffdf91');
 else{
 h+=each(16,i=>r(25*i,0,12,90,0,'#ffffff23','none'))+r(0,74,390,51,0,hotel?'#f5af66':'#ffe6bc','none')+r(-3,69,396,12,2,hotel?D:T);
 h+=each(2,i=>g(i?390:0,0,i?'-1 1':1,hotel?
 path('M-5 -4H99Q94 31 31 48L53 80H-5Z',R)+line('M11 35Q46 26 60 1M8 63L17 49','#b5384e',6)+r(1,39,36,10,4,Y)
 +line('M108 0v23')+e(108,43,10,12,W,I)+path('M90 40L96 22H120L126 40Z',T):
 r(9,43,113,9,3,D)+each(3,j=>g(17+j*35,0,1,r(0,16,26,27,5,[R,W,Y][j])+r(-1,12,28,7,3,T)+e(13,31,6,5,W)+paw(13,31,.55,D)))));}
 h+=each(2,i=>g(i?390:0,0,i?'-1 1':1,shadow(51,109,31)+(out?snow?g(41,104,1,pine())+g(94,107,.65,pine()):g(43,105,.95,palm())+g(93,106,.42,plant()):g(55,88,.84,plant()))));
 return svg(390,125,h+e(195,108,84,14,hotel?'#bc4344':snow?'#93beee':place==='pantai'?'#f8ad5a':'#51b69b')+e(195,108,76,10,'none',W,2)+spark(125,74)+spark(263,64));
}
function card(){return svg(110,110,g(30,0,.55,home().replace('<svg ','<svg width="142" height="116" '))+g(0,40,.6,player('oren','lompat').replace('<svg ','<svg width="110" height="114" '))+spark(18,27)+spark(90,78)+path('M65 87L77 75L71 74L87 69L83 86L80 80L69 91Z',Y,I,2))}
/** Latar satu tempat: kandang di atas, lalu tujuh baris. */
function back(size,place='lobi'){
 const [w,h]=String(size||'300x380').split('x').map(Number),top=Math.round(h*.19),L=(h-top)/7;
 const put=(s,y,k)=>s.replace(' preserveAspectRatio="none"','').replace('<svg ',`<svg x="0" y="${y.toFixed(1)}" width="${w}" height="${k.toFixed(1)}" preserveAspectRatio="none" `);
 return svg(w,h,each(7,i=>put(lane(place,i,i===2||i===6),top+i*L,L+.6))+put(destination(place),0,top+.5));
}
const {gamecard,scenery}=globalThis.Art,parts={player,home:(filled,type)=>home(Boolean(filled),type||'oren'),fish,obstacle:(name,flip)=>obstacle(name,Boolean(flip))};
Object.assign(globalThis.Art,{
 pulang:(part,...args)=>parts[part](...args),
 gamecard:id=>id==='pulang'?card():gamecard(id),
 scenery:(id,size,place)=>id==='pulang'?back(size,place):scenery(id,size,place),
});
return {player,home,lane,destination,obstacle,fish,card,...Object.fromEntries(Object.keys(objects).map(k=>[k,(flip=false)=>obstacle(k,flip)]))};
})();
