/* Menara Meong • Trampolin Kucing. Semua posisi sprite relatif ke tengah bawah. */
globalThis.TrampolinArt=(()=>{
'use strict';
const I='#25263c',W='#fff8e6',Y='#ffca47',P='#ff9297',R='#f34b5d',T='#159f99';
let serial=0;
const svg=(w,h,s,b=3.6)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" stroke="${I}" stroke-width="${b}" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`,
p=(d,c='none')=>`<path fill="${c}" d="${d}"/>`,
f=(d,c)=>`<path stroke="none" fill="${c}" d="${d}"/>`,
l=(d,c=I,b=3)=>`<path fill="none" stroke="${c}" stroke-width="${b}" d="${d}"/>`,
e=(x,y,a,b,c,o=false)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"${o?'':' stroke="none"'}/>`,
g=(x,y,z,s,r=0)=>`<g transform="translate(${x} ${y})${r?' rotate('+r+')':''} scale(${z})">${s}</g>`,
rep=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join(''),
pair=fn=>rep(2,i=>g(0,0,i?'-1 1':1,fn(i))),
glint=(x,y,z,c=W)=>g(x,y,z,f('M0-12Q2-2 10 0Q2 2 0 12Q-2 2-10 0Q-2-2 0-12',c)),
coats={oren:['#ffae43','#db6125'],abu:['#a3b8ce','#576587'],putih:['#fffdf5','#e3c7bd'],cokelat:['#e3a374','#965337']};
function coat(type){
 if(Object.hasOwn(coats,type))return coats[type];
 const c=globalThis.Art.fur(type),v=[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),dark=v[0]*.3+v[1]*.6+v[2]*.1<100;
 return [c,'#'+v.map(x=>Math.round(dark?x+(255-x)*.38:x*.72).toString(16).padStart(2,'0')).join(''),dark];
}
function face([c,d,dark],pose){
 const sleep=pose==='bantal',happy=pose==='pantul'||pose==='salto',a=dark?W:I;
 return p('M-33-3Q-37-17-33-30Q-29-33-13-21Q0-24 14-21Q31-34 33-30Q37-16 33-3C48 19 26 27 0 27S-48 19-33-3Z',c)
 +f('M-30-10L-30-24L-19-17ZM30-10L30-24L19-17Z',P)
 +f('M-13-19Q-9-3-7-20L-3-20Q0 0 4-20L8-20Q9-4 14-19Q0-22-13-19M-35 2l10 4-10 1M-34 13l11-2-9 6M35 2L25 6L35 7M34 13L23 11L32 17',d)
 +f('M-29 19Q-20 20-9 11Q0 6 9 11Q20 20 29 19Q19 26 0 25Q-19 26-29 19',W)
 +l('M-29 9l-11-2m12 7-10 4M29 9l11-2m-12 7 10 4',I,2.5)
 +e(-20,12,5,3,P)+e(20,12,5,3,P)
 +(happy?l('M-21 5q6-11 12 0M9 5q6-11 12 0',a,4)+p('M-6 13Q0 27 6 13Z',R):
 sleep?l('M-21 3q6 7 12 0M9 3q6 7 12 0',a,3.5):
 rep(2,i=>e(i?15:-15,3,5,6.5,a)+e(i?14:-16,1,1.9,2,dark?I:W)))
 +f('M-4 9Q0 7 4 9Q0 16-4 9',I)
 +(pose==='jatuh'?e(0,17,3.6,4,I):happy?'':l('M-6 14q3 5 6 0q3 5 6 0',I,2.6));
}
function cat(type='oren',pose='jatuh'){
 const colors=coat(type),[c,d]=colors,up=pose==='pantul',curl=pose==='salto',rest=pose==='bantal',down=rest||pose==='mendarat';
 const tail=curl?'M-12 76Q-49 76-40 46':'M14 71Q48 84 43 54';
 const body=l(tail,I,15)+l(tail,c,8)
 +p('M-21 42Q-39 81 0 83Q39 81 21 42Z',c)+e(0,67,16,13,W)
 +pair(()=>e(16,up?85:80,9,10,W,true)+(up?'':e(16,82,4,3,P)))
 +pair(()=>p(up?'M19 58Q46 34 48 49Q49 60 23 69':curl||down?'M18 56Q3 70 16 75Q27 77 28 61':'M19 55Q29 56 36 48C43 38 55 48 49 57Q41 70 23 69',c))
 +(pose==='jatuh'?pair(()=>f('M37 50Q42 41 48 49Q51 54 44 60Q37 59 37 50',W)+l('M45 49l2 2','#d28a74',2)):'')
 +p('M-23 49Q0 56 23 49L21 58Q0 65-21 58Z',up?R:T)+e(0,61,5,5,Y,true)
 +g(0,32,1,face(colors,pose),rest?-7:up?5:-3);
 const sprite=g(54,down?29:curl?7:4,down?'1 .76':curl?.91:1,body);
 const rush=up?l('M9 78l4 10m86-10-4 10',I,3):pose==='jatuh'?l('M9 15l3 10m86-10-3 10',I,3):'';
 return svg(108,104,rush+(curl?'<g transform="rotate(31 54 52)">'+sprite+'</g>':sprite));
}
// Kain membentang dari x=46 sampai 154. Titik pantul di (100,36) atau (100,51).
function trampoline(pose='diam'){
 const dip=pose==='tekan',y=dip?46:40;
 function keeper(i){
  const c=i?'#ffae49':'#fff8e7',d=i?'#db6629':'#e7c5aa';
  const tail='M20 62Q4 66 6 49';
  const head=p('M5 21Q3 11 5 6Q8 4 17 12Q24 10 31 12Q40 4 43 6Q45 13 43 21C54 39 31 41 24 41S-6 39 5 21Z',c)
   +f('M8 18L8 10L14 15M40 18V10L34 15',P)
   +f('M4 24l7 2-8 1M5 31l7-2-5 5M44 24l-6 2 7 1M43 31l-7-2 5 5',d)
   +f('M9 35Q17 36 22 31Q26 28 31 32Q36 36 40 35Q28 44 9 35',W)
   +l('M9 29l-7-1m8 5-7 2m36-6 7-1m-8 5 7 2',I,1.6)
   +f('M10 31a4 2 0 1 0 8 0a4 2 0 1 0-8 0M32 31a4 2 0 1 0 8 0a4 2 0 1 0-8 0',P)
   +(dip?l('M14 23l6 3-6 2m22-5-6 3 6 2',I,2.6):l('M17 24v2m17-2v2',I,4.5))
   +f('M23 29Q26 28 29 29Q26 35 23 29',I)+l('M22 33q2 3 4 0q2 3 4 0',I,1.6)
   +p('M14 14Q14 2 24 2Q35 2 35 14Z',R)+l('M14 15h24',I,3)+e(24,9,2.8,2.8,Y);
  return l(tail,I,11)+l(tail,c,5)
   +p('M15 58Q5 73 17 73Q23 73 25 64Q28 74 35 73Q45 71 35 57Z',W)
   +p('M16 34Q6 52 13 62Q24 66 37 62Q42 46 33 34Z',T)
   +l('M16 58l14 2',Y,3)
   +g(0,dip?3:0,1,head,dip?3:0);
 }
 function arms(i){
  const c=i?'#ffae49':'#fff8e7';
  return p(dip?'M22 47Q31 53 43 45L48 54Q33 65 19 56Q13 51 17 47Q19 45 22 47Z':'M22 44Q30 48 43 39L48 48Q34 60 19 53Q13 50 17 45Q19 43 22 44Z',c)
   +g(0,y,1,p('M42 0Q42-5 48-5Q55-5 54 3Q54 11 47 10Q40 10 42 0Z',W)+l('M47-3v3m4-2v2','#d59076',1.6));
 }
 const both=fn=>fn(0)+g(200,0,'-1 1',fn(1));
 return svg(200,78,e(100,72,94,5,'#39204138')+both(keeper)
 +p(dip?'M47 42Q100 60 153 42V54Q100 79 47 54Z':'M47 36Q100 31 153 36V49Q100 57 47 49Z',R)
 +p(dip?'M47 42Q100 50 153 42Q100 69 47 42Z':'M47 36Q100 25 153 36Q100 47 47 36Z',Y)
 +l(dip?'M78 61l-4-7m48 7 4-7':'M78 49l-4-6m48 6 4-6',W,4)
 +both(arms),2.8);
}
function pillow(){return svg(94,46,p('M5 14Q-3 0 14 6Q48-1 80 6Q97 1 89 15Q93 23 89 31Q98 46 80 40Q47 47 14 40Q-3 46 5 31Q1 22 5 14Z','#ff8997')+f('M6 26Q47 41 88 26L85 32L88 39L79 37Q47 44 15 37L6 39L9 31','#dc506f')+l('M15 13Q32 8 55 10',W,4)+l('M26 21l5 4m-5 0 5-4m32 0 5 4m-5 0 5-4','#cb4161',3))}
function heart(){return svg(54,66,l('M27 40c-10 9 13 12 0 23')+p('M27 37l-6 10h12Z',R)+p('M27 42C-18 20 11-10 27 11C43-10 72 20 27 42Z',R)+l('M10 18q0-6 6-7',W,4)+f('M13 27Q28 37 47 18Q44 30 27 39Z','#cb315b'))}
function fish(){return svg(66,48,g(33,24,1,p('M-14-8Q-5-30 6-12L5 11Q-8 25-12 10Z','#ff8527')+p('M15-5Q34-24 28 0Q34 24 15 5C-2 26-28 10-30 0C-28-11-2-26 15-5Z',Y)+f('M-25 3Q-1 11 15 0Q-2 23-25 3','#ff9328')+e(-16,-2,3,4,I)+l('M-9-7q6 7 0 14M0-5q5 4 0 8','#b85126',2.6)+l('M-17-9l6-2',W,3),-14))}
function spark(){return svg(44,44,p('M22 2Q25 19 41 22Q25 25 22 42Q19 25 3 22Q19 19 22 2Z',Y)+glint(22,22,.8))}

function back(w,h,place='siang'){
 const night=place==='malam',sky=place==='awan',id='trp'+(++serial);
 const [top,base,haze,wall,roof,edge,glass,ground]=({
 siang:['#63d7f8','#ffface','#a0d7d3','#ffdfae','#f58471','#b96661','#79c6db','#8fd6a7'],
 senja:['#a58ede','#ffdf89','#da91a6','#ffb585','#bc526d','#984669','#ffe597','#bc8191'],
 malam:['#353377','#928ddb','#57599c','#7774ac','#575292','#39376e','#ffdc89','#505389'],
 awan:['#62b9ff','#ffc6de','#c2afe7','#ffeff4','#d997d5','#9573b2','#a8e2ff','#dacaf8']
 })[place];
 const use=(name,x,y,t='')=>!t?`<use href="#${id}${name}" x="${x}" y="${y}"/>`:`<use href="#${id}${name}" transform="translate(${x} ${y})${t}"/>`;
 const windows=Math.ceil((h-65)/77);
 const side=p(`M-4 37H27V${h}H-4Z`,wall)
 +p('M-5 5L19 9L34 39H-5',roof)+l('M-3 39h37',edge,5)
 +rep(windows,i=>use('w',0,53+77*i));
 const cloud='M-57 0Q-57-15-35-14C-32-37 3-40 9-20Q31-29 35-12C60-15 64 8 39 6Q27 15 4 8Q-20 17-34 7Q-56 11-57 0Z';
 const defs=`<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${base}"/></linearGradient>
 <g id="${id}w">${p('M-6 44V11A13 13 0 0 1 20 11V44Z',glass)+l('M7 1V43M-3 16H19',wall,3)+p('M-4 43H25V49H-4',roof)+l('M-4 58H27',edge,1)}</g>
 <g id="${id}h">${side}</g>
 <path id="${id}c" stroke="none" fill="${night?'#888cdd':W}" d="${cloud}"/>
 <path id="${id}s" fill="${W}" stroke="none" d="M0-5L1-1L4 0L1 1L0 5L-1 1L-4 0L-1-1Z"/>
 <g id="${id}p">${p('M-27-8Q-34-19-21-15Q0-20 21-15Q34-19 27-8Q30-2 27 4Q34 15 20 10Q0 14-20 10Q-34 15-27 4Q-30-2-27-8Z','currentColor')+l('M-20-9q11-3 22-3',W,2)+l('M-22 4Q0 10 23 4','#a8456c55',3)}</g></defs>`;
 const sun=night?f('M10-23A25 25 0 1 0 24 8Q-8 13 10-23', '#fff1b6'):e(0,0,31,31,'#ffffff40')+e(0,0,24,24,'#fff2a6');
 const n=Math.ceil(w/51),flags=Math.min(9,n+1);
 return svg(w,h,defs+f(`M0 0H${w}V${h}H0Z`,`url(#${id})`)+g(w-77,sky?84:72,1,sun)
 +(sky?rep(4,i=>l(`M-10 181Q${w*.43} ${-90+20*i} ${w+10} 115`,['#ff9fb5','#ffdb8d','#fffacd','#92edd7'][i],11)):'')
 +rep(night?18:8,i=>use('s',40+i*67%(w-80),19+i*97%(h-120),''))
 +`<g opacity="${night?.36:.7}">`+rep(6,i=>use('c',i%2?w-61:57,99+i*(h-144)/6,' scale('+(i%3===0?.83:1.17)+')'))+'</g>'
 +f(`M0 ${h-96}`+rep(n,i=>'v-'+(i%3*11+13)+'h35v18h16v'+(i%3*11-5))+`V${h}H0Z`,haze)
 +`<g stroke="${edge}" stroke-width="2">`+use('h',0,0)+use('h',w,0,' scale(-1 1)')+'</g>'
 +l(`M0 0Q${w/2} 48 ${w} 0`,edge,1.8)
 +rep(flags,i=>{const k=(i+1)/(flags+1),dy=Math.round(864*(1-2*k)/w);return p('M'+(Math.round(w*k)-9)+' '+(Math.round(96*k*(1-k))-dy)+'l18 '+(2*dy)+' -9 '+(15-dy)+'Z',[R,Y,T][i%3])})
 +f(`M0 ${h-57}q${w/2} -12 ${w} 0v57H0Z`,ground)
 +'<g opacity="'+(sky?1:.48)+'">'+rep(Math.ceil(w/89)+1,i=>use('c',i*89,h-55))+'</g>'
 +'<g opacity=".71" stroke="'+edge+'">'+rep(n+1,i=>`<g color="${['#ffb7b5','#ffdf9e','#bee4d8','#d8ccf1'][i%4]}">`+use('p',i*51,h-29,i%2?' rotate(9)':'')+'</g>')+'</g>'
 +f(`M0 ${h-16}H${w}v16H0Z`,night?'#75699e':'#ffcc98')+l(`M0 ${h-16}H${w}`,edge,2),1.8);
}
function card(){
 return svg(110,110,e(55,55,52,52,'#73dce9')+f('M6 72Q6 56 22 58Q31 42 45 59L82 61Q97 45 104 73Q55 103 6 72',W)
 +l('M30 68l-6-9m10 5-4-10m46 10 6-12m-1 17 8-8',I,3)
 +g(55,43,.68,face(coat('oren'),'pantul'),-13)
 +e(46,63,7,6,W,true)+e(68,60,7,6,W,true)
 +p('M11 83Q54 65 99 83V93Q55 111 11 93Z',R)
 +p('M11 83Q55 65 99 83Q55 102 11 83Z',Y)
 +l('M33 96l-3-6m47 6 3-6',W,4)+glint(16,36,.75,Y)+glint(90,22,.85,Y),3.5);
}
return {back,trampoline,cat,fish,heart,pillow,spark,card};
})();
// Menyambung ke gambar yang lain, jadi layar minigame memanggilnya seperti permainan lain.
(()=>{
const {gamecard,scenery}=globalThis.Art,T=globalThis.TrampolinArt;
Object.assign(globalThis.Art,{
 trampolin:(part,...args)=>T[part](...args),
 gamecard:id=>id==='trampolin'?T.card():gamecard(id),
 scenery:(id,size,place)=>{if(id!=='trampolin')return scenery(id,size,place);const [w,h]=String(size||'300x380').split('x').map(Number);return T.back(w,h,place||'siang')},
});
})();
