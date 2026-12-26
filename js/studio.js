/* Studio foto (latar, pose, polaroid) dan boneka yang dipajang di kamar. Gambarnya SVG, disusun dari Art.cat dan Art.capit. */
(function(){
const ink='#25263c',cream='#fff6df',gold='#ffca47',red='#eb5260',white='#fffef4'
let uid=0
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join(''),
svg=(s,w=360,h=246)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`,
g=(x,y,s,z=1,a=0)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${z})">${s}</g>`,
p=(d,f='none',c='none',w=2)=>`<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`,
e=(x,y,r,f,h=r)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${f}"/>`,
r=(x,y,w,h,f,t=0,c='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" rx="${t}" stroke="${c}" stroke-width="3"/>`,
spark=(x,y,z=1,f=white)=>g(x,y,p('M0 -11Q2 -1 8 0Q1 2 0 11Q-2 1 -8 0Q-1 -2 0 -11',f),z),
heart=(x,y,z=1,a=0)=>g(x,y,p('M0 10C-26 -5 -7 -17 0 -7C9 -18 24 -5 0 10Z','#ff6177',ink,2.4)+e(-6,-5,2,white),z,a),
flower=(x,y,z=1,a=0)=>g(x,y,rep(5,i=>g(0,0,p('M0 0Q-11 -10 -3 -13L0 -10L3 -13Q11 -10 0 0','#ffeff0','#ee8da6',1),1,72*i))+e(0,0,3,gold),z,a),
paw=(x,y,z=1)=>g(x,y,e(0,4,10,gold,7)+e(-11,-4,3.5,gold,4)+e(0,-9,4,gold,5)+e(11,-4,3.5,gold,4),z),
ids=['lobi','pantai','salju','bintang','sakura','konser']
function latar(id){
let n=typeof id==='number'?id:Math.max(0,ids.indexOf(id)),key='st'+(++uid)
const grad=(k,...cs)=>`<linearGradient id="${key+k}" x2="0" y2="1">${cs.map((c,i)=>`<stop offset="${i/(cs.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`,
url=k=>`url(#${key+k})`
let s=grad('a',...([['#ffad59','#ffeaa1'],['#9451a1','#ff8875','#ffe596'],['#50bce3','#e6ffff'],['#211b59','#6055b7','#e899ca'],['#66cfe0','#fff3d2'],['#251a55','#bb4eb3']][n]))+r(0,0,360,182,url('a'))
const cloud=(x,y,z)=>g(x,y,p('M0 0Q0 -13 16 -12Q30 -38 48 -15Q68 -18 70 0Z','#fffbe4'),z)
if(n===0){
s+=rep(19,i=>r(i*21,0,3,156,'#c8714129'))+r(0,131,360,52,'#418d80',0,ink)+r(0,179,360,67,'#f3b570')+rep(10,i=>p(`M${i*45} 179l${(i-4)*16} 67`,'none','#c37a55'))+r(0,210,360,3,'#cd8057')
s+=r(25,41,310,107,'#914548',10,ink)+r(31,47,298,96,'#67364a',6)+rep(10,i=>g(45+30*i,67,e(0,0,7,gold)+e(0,0,4,'#754243')+r(-2,5,4,17,gold)+r(0,17,6,4,gold)))+r(10,132,340,43,'#dc7244',3,ink)+r(5,123,350,13,'#ffce7a',6,ink)
s+=r(113,13,134,44,'#146066',13,ink)+paw(180,34,1.24)+p('M130 34h21m58 0h21','none',gold,4)+rep(2,i=>g(27+i*306,0,p('M0 0v32','none',ink,3)+e(0,40,11,cream)+p('M-21 39Q0 2 21 39Z','#31ac95',ink,3)))+e(180,214,160,'#ae394d',27)+e(180,214,151,gold,23)+e(180,214,145,'#d54d56',20)
}
if(n===1){
s+=e(180,87,67,'#ffd57844')+e(180,87,52,'#ffda7d66')+e(180,87,39,'#fff6ba')+cloud(42,77,.8)+cloud(243,60,.55)+r(0,115,360,97,'#3086a4')+r(0,115,360,4,'#ffdd89')+rep(18,i=>r(i*73%353,125+i*19%62,12+i%4*6,3,'#90e9dc',2))+rep(7,i=>e(180,121+9*i,50-i*5,'#ffd691',2.5))+p('M0 155Q82 178 199 164T360 167V246H0','#52cecb')+p('M-4 180Q75 203 171 183T364 178V250H-4','#ffda91',white,6)
const tree=p('M0 184Q31 106 10 42L20 39Q50 104 19 184Z','#955366',ink,3)+p('M15 49Q-5 0 -41 21Q-13 25 17 52Q53 -8 97 26L64 27L55 35L55 28Q34 34 20 50Q86 26 85 83L66 67L65 56L60 63L18 51Q45 73 25 101Q25 70 14 54Q-23 61 -26 97Q-48 55 15 49','#20576a',ink,3)
s+=g(-3,-6,tree)+`<g transform="translate(362 28) scale(-.77 .77)">${tree}</g>`+p('M100 32q7 -2 11 5q3 -8 11 -8M232 23q6 0 9 5q3 -6 9 -6','none','#633854',3)+rep(25,i=>e(7+i*83%350,201+i*13%44,2+i%3,'#e9a468',1.5))
}
if(n===2){
s+=cloud(5,58,.9)+cloud(260,39,1.1)+rep(3,i=>g([65,189,292][i],[53,12,62][i],p('M-115 124L-7 5Q0 -4 7 5L115 124','#83a2d2','#475676',2)+p('M0 4L112 124H25','#6682b8')+p('M-58 63L-5 5Q0 0 5 5L57 62L22 43L10 64L-11 39L-18 54L-30 45Z',white)))+p('M0 142Q75 109 180 145T360 126V250H0','#caecff')+rep(6,i=>g([0,43,94,265,310,355][i],70+i%3*15,p('M0 0L-25 52H-14L-37 87H36L15 52H25Z','#377e86',ink,2)+p('M0 -2L-19 37L-2 32L14 40ZM-15 48L-29 72L0 61L29 72L13 48Z',white),.8+i%2*.25))+p('M0 170Q88 145 170 169T360 155V246H0',white)+rep(39,i=>e(i*79%360,i*53%185,1+i%3,white))
}
if(n===3){
s+=rep(63,i=>e((i*79+i*i*13)%360,(i*47+11*i*i)%143,1+i%2*.6,cream))+e(183,55,47,'#ffe48422')+p('M199 21A34 34 0 1 0 214 74Q163 76 199 21','#ffdf83')+rep(5,i=>spark(24+74*i,24+i*19%56,.7,gold))+p('M45 69l64 -47 -57 51Z','#eee3ff')+spark(47,70)+rep(20,i=>g(i*19,96+i*37%57,r(0,0,21,95,'#383065')+rep(4,j=>r(5,7+j*13,6,6,(j+i)%3?'#fdd181':'#7862ae'))))+r(0,168,360,78,'#8274bc')+r(0,166,360,8,'#f99dc3',1,ink)+rep(14,i=>e(i*29,185+i*17%60,14,'#a395d2',2))
}
if(n===4){
s+=cloud(100,52,1)+cloud(234,79,1)+rep(11,i=>e(i*37,141+i%3*5,42,'#84c978'))+r(0,155,360,100,'#c4e990')+p('M95 157L-39 246H399L253 157Z','#ffe2ae')+rep(2,i=>`<g transform="translate(${i*360} 0) scale(${i?-1:1} 1)">`+p('M-6 166Q25 83 -10 7L22 0L29 55L94 14L100 22L35 81L23 163Z','#965364','#653451',3)+rep(22,j=>e(j*57%133,68-j*29%65-j*57%133*.45,19+j%9,j%3?'#ffadc7':'#ffced8'))+rep(10,j=>flower(j*67%127,76-j*31%57-j*67%127*.45,.5+j%4*.21,j*13))+'</g>')+rep(32,i=>g(i*73%360,i*33%242,e(0,0,3,'#ff92ae',6),1,i*37))
}
if(n===5){
s+=rep(4,i=>g(i*105+22,19,p('M-6 0L-76 184H76L6 0Z',i%2?'#8dfaff55':'#ffde8666')+r(-13,-18,26,20,ink,5)+e(0,3,11,i%2?'#94fbff':'#ffda6a',5),1,i<2?-22:22))+rep(14,i=>r(i*28,82+i*37%58,20,110,'#f77ece55',4))+r(0,169,360,77,'#623592')+rep(6,i=>r(0,171+i*16,360,3,'#fc86d3'))+rep(2,i=>g(5+i*307,84,r(0,0,43,90,'#302754',4,ink)+rep(2,j=>e(21,23+43*j,18,'#8471bc')+e(21,23+43*j,14,ink)+e(21,23+43*j,6,'#db68af'))))+paw(180,41,1.7)+rep(32,i=>g(i*73%360,i*47%145,r(0,0,4,10,[gold,'#8ef9df','#ff76a1'][i%3]),1,i*31))
}
return svg(s)
}

const type=c=>typeof c==='string'?c:c.type||Engine.petType(Engine.petLook(c.look||c))

function model(c,mood,angle,silly){
  const t=type(c),box=document.createElement('div')
  box.innerHTML=Art.cat(t,{mood,still:true})
  box.querySelectorAll('.art-yawn,.art-lick').forEach(k=>k.remove())
  const head=box.querySelector('.art-head'),tail=box.querySelector('.art-tail')
  head?.setAttribute('transform',`rotate(${angle} 57 72)`)
  if(silly&&head){
    const mouth=head.querySelector('.art-mouth')
    const line=mouth?.firstElementChild?.getAttribute('stroke')||ink
    if(mouth)mouth.innerHTML=p('M54 66L55 72Q60 82 66 72L65 65Z','#ff7899',line,2)+p('M60 67v4','none','#b84465')+p('M45 64Q57 69 69 62','none',line,3)
  }
  // Ekor di lapisan paling belakang, badan menutup pangkal lengan.
  if(silly||mood==='happy'){
    const whiskers=head?.querySelector('path[d^="M21 57L6 54"]')
    if(whiskers)whiskers.setAttribute('d',silly?'M21 57L6 54M22 64L7 68M93 57L100 55M92 64L99 66':'M93 57L108 54M92 64L107 68')
  }
  const fur=head?.querySelector('path')?.getAttribute('fill')||cream
  tail?.remove()
  return {s:box.querySelector('svg').innerHTML,tail:tail?.outerHTML||'',fur}
}
function hand(x,y,angle,scale=1){
  return g(x,y,e(0,0,15,ink,14)+e(0,0,11,cream,10)+p('M-5 9v-5M3 9v-5','none',ink,2),scale,angle)
}
function mirror(s){
  return `<g transform="translate(360 0) scale(-1 1)">${s}</g>`
}
// Kontur terbuka di bawah badan. Hanya pergelangan dan sisi lengan yang bergaris.
function limb(d,fur){return p(d,fur,ink,4)}
function reach(fur){
  return limb('M108 175Q137 175 156 132L176 139Q155 201 108 196',fur)
}
function wave(fur){
  return limb('M93 195Q21 210 16 148L37 143Q44 182 93 174',fur)
}
function pasangan(pose,a,b){
  const k=typeof pose==='number'?pose:Math.max(0,['berdampingan','berpelukan','tos','bebas'].indexOf(pose))
  const hug=k===1,tos=k===2,fun=k===3,solo=!b,
    A=model(a,k===0?'ok':'happy',fun?19:hug?-11:-3,fun),
    B=b&&model(b,hug||tos?'happy':'ok',fun?16:hug?-11:-2,fun),
    gap=solo?0:[73,64,85,78][k],z=solo?1.62:tos?1.28:1.39,
    cat=(m,dir,layer='s')=>g(180+dir*gap,218,`<g transform="scale(${dir*z} ${z}) translate(-57 -118)">${m[layer]}</g>`)
  let s=e(180,216,solo?87:147,'#4a254732',15)+cat(A,-1,'tail')+(B?cat(B,1,'tail'):'')
  if(hug&&B){
    // Lengan kanan melingkar di belakang, telapak saja di depan bahu kiri.
    s+=limb('M247 172C203 151 96 143 67 180L82 194Q119 172 242 197',B.fur)
    s+=cat(B,1)
    s+=limb('M127 173Q165 197 203 181L208 202Q164 218 126 195',A.fur)
    s+=cat(A,-1)+hand(76,181,75,.92)+hand(204,191,-78,.93)
    s+=heart(179,37,1.05,-8)+heart(202,23,.55,15)
  }else{
    if(solo&&hug)s+=limb('M162 163C119 156 116 207 161 201L161 182Q143 184 162 179',A.fur)+mirror(limb('M162 163C119 156 116 207 161 201L161 182Q143 184 162 179',A.fur))
    if(tos&&B)s+=reach(A.fur)+mirror(reach(B.fur))
    if(fun||solo&&tos)s+=g(78-gap,0,wave(A.fur))+(B?mirror(wave(B.fur)):'')
    s+=cat(A,-1)+(B?cat(B,1):'')
    if(tos&&B)s+=hand(166,134,-145)+hand(194,134,145)+p('M180 105V84M165 109l-9 -14M195 109l9 -14','none',ink,7)+p('M180 105V84M165 109l-9 -14M195 109l9 -14','none',gold,4)
    if(fun||solo&&tos)s+=hand(105-gap,145,-140)+(B?hand(333,145,140):'')
    if(solo&&hug)s+=heart(180,188,1.8)+hand(153,191,-60)+hand(207,191,60)
  }
  return svg(s+spark(25,117,.78)+spark(335,88,.85)+spark(302,218,.66)+spark(49,210,.46))
}
function polaroid(id,pose,a,b,date=''){
const label=[a,b].filter(Boolean).map(c=>c.name||'Meong').join(' & ')
const txt=(t,y,size,font)=>`<text x="200" y="${y}" font-size="${size}" text-anchor="middle" font-family="${font},sans-serif" font-weight="${size===16?700:400}" fill="${ink}">${String(t).replaceAll('&','&amp;').replaceAll('<','&lt;')}</text>`
return svg(r(1,1,398,358,'#fffdf6',7,ink)+g(20,19,latar(id).replace('<svg ','<svg width="360" height="246" ')+pasangan(pose,a,b).replace('<svg ','<svg width="360" height="246" ')+r(0,0,360,246,'none',2,ink))+txt(label,306,Math.min(25,490/label.length),'Bungee')+txt(date,333,16,'Plus Jakarta Sans')+paw(47,320,1)+heart(351,315,1.2,14),400,360)
}
/** Foto untuk dibagikan. bentuk: 'story' (tegak 9:16) atau 'lebar' (16:9); foto = hasil polaroid(). Isi penting dijauhkan dari tepi atas dan bawah yang tertutup tombol story. */
const SUASANA={lobi:['#ffd66e','#ff9d5c','#fff3c4'],pantai:['#ffb45e','#f2688b','#ffe9a8'],salju:['#a8e0fb','#6f93e6','#ffffff'],bintang:['#5a4fb0','#28265f','#ffe08a'],sakura:['#ffc9dd','#8fdcc8','#ffffff'],konser:['#8a55d6','#3a2478','#ffcf5c']}
function bagikan(id,foto,bentuk,slogan,alamat){
const tegak=bentuk==='story',W=tegak?360:640,H=tegak?640:360,[a,b,c]=SUASANA[id]||SUASANA.lobi
const cx=tegak?180:236,cy=tegak?318:180,w=tegak?306:338,h=w*.9
const teks=(t,x,y,size,font,fill,bobot=400)=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" font-family="${font},sans-serif" font-weight="${bobot}" fill="${fill}">${String(t).replaceAll('&','&amp;').replaceAll('<','&lt;')}</text>`
let s=`<defs><linearGradient id="bg-${id}-${bentuk}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#bg-${id}-${bentuk})"/>`
for(let i=0;i<18;i++)s+=`<path d="M0 0L-52 -620H52Z" fill="${c}" opacity=".2" transform="translate(${cx} ${cy}) rotate(${i*20+5})"/>`
const hias=tegak?[[34,92,1.3],[322,70,1],[24,196,.9],[338,170,1.2],[30,476,1.2],[334,496,1.4],[66,590,1],[290,604,.9],[180,34,.9]]:[[26,38,1],[24,316,1.2],[446,44,1.1],[610,60,1.2],[616,300,1.2],[430,322,1],[236,14,.7]]
hias.forEach(([x,y,z],i)=>{s+=i%3===0?paw(x,y,z*1.25):i%3===1?heart(x,y,z*1.15,i%2?14:-14):spark(x,y,z*1.3)})
const n=tegak?9:16
s+=`<path d="M-4 -4Q${W/2} ${tegak?44:34} ${W+4} -4" fill="none" stroke="${ink}" stroke-width="2"/>`
for(let i=0;i<n;i++){const k=(i+.5)/n,y=(tegak?48:38)*2*k*(1-k)-4;s+=`<path d="M${W*k-11} ${y}h22l-11 20z" fill="${['#e8475c','#ffcb4d','#1aa39b'][i%3]}" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>`}
const sudut=tegak?-3:-3
s+=`<g transform="translate(${cx} ${cy}) rotate(${sudut})"><rect x="${-w/2+5}" y="${-h/2+9}" width="${w}" height="${h}" rx="7" fill="${ink}" opacity=".28"/>${foto.replace('<svg ',`<svg x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" `)}</g>`
const papan=(x,y,w)=>`<rect x="${x-w/2}" y="${y+4}" width="${w}" height="46" rx="12" fill="${ink}"/><rect x="${x-w/2}" y="${y}" width="${w}" height="46" rx="12" fill="#c9443f" stroke="${ink}" stroke-width="3"/><rect x="${x-w/2+5}" y="${y+5}" width="${w-10}" height="36" rx="8" fill="none" stroke="#ffd77a" stroke-width="1.6"/>`+teks('MENARA MEONG',x,y+31,w/10.6,'Bungee','#fff3cf')
const pil=(x,y,w)=>`<rect x="${x-w/2}" y="${y}" width="${w}" height="34" rx="17" fill="#fffdf3" stroke="${ink}" stroke-width="2.5"/>`+teks(alamat,x,y+22,w/16.5,'Plus Jakarta Sans',ink,800)
const x=tegak?180:530
s+=tegak?papan(x,106,226)+teks(slogan,x,510,18,'Bungee','#fff')+pil(x,526,212):papan(x,96,184)+pil(x,228,184)
if(!tegak)String(slogan).split(' ').reduce((l,k)=>{const j=l.length-1;if(l[j]&&(l[j]+' '+k).length<=14)l[j]+=' '+k;else l.push(k);return l},[]).forEach((t,i)=>{s+=teks(t,x,175+i*21,16,'Bungee','#fff')})
return svg(s,W,H).replace(/fill="#fff">/g,`fill="#fff" stroke="${ink}" stroke-width="4" paint-order="stroke" stroke-linejoin="round">`)
}
globalThis.StudioArt={latar,pasangan,polaroid,bagikan}
})();
(function(){
const ink='#25263c',milk='#fff6df'
const svg=(s,w=120,h=124)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" stroke-linejoin="round" stroke-linecap="round">${s}</svg>`
const toy=(id,x,y,size)=>Art.capit('boneka',id).replace('<svg ',`<svg x="${x}" y="${y}" width="${size}" height="${size}" `)
const shadow=(x,y,rx)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="5" fill="#542941" opacity=".19"/>`
function pajang(id){return svg(shadow(32,58,28)+toy(id,0,0,64),64,64)}
function guest(type,asleep){
const box=document.createElement('div')
box.innerHTML=Art.cat(type,{pose:asleep?'sleep':'sit',mood:'happy',still:true})
box.querySelectorAll('.art-lick,.art-yawn,.art-props').forEach(x=>x.remove())
const head=box.querySelector('.art-head')
if(!asleep)head?.setAttribute('transform','translate(0 -3) rotate(2 57 60)')
return [box.querySelector('svg').innerHTML,head?.querySelector('path')?.getAttribute('fill')||milk]
}
function peluk(type,id){
const [body,fur]=guest(type,false)
const arm=`<path d="M40 74C21 78 17 106 37 111L40 99Q31 97 39 86" fill="${fur}" stroke="${ink}" stroke-width="3"/>`
const paw=`<path d="M32 99Q46 96 46 106Q46 114 34 113Q26 109 32 99Z" fill="${milk}" stroke="${ink}" stroke-width="3"/><path d="M45 104h-4m4 5h-4" stroke="${ink}" stroke-width="1.6"/>`
const pair=s=>s+`<g transform="translate(114 0) scale(-1 1)">${s}</g>`
return svg(body+pair(arm)+toy(id,29,63,56)+pair(paw))
}
function sandar(type,id){
const [body]=guest(type,true)
return svg(shadow(58,115,52)+toy(id,-3,64,57)+`<g transform="translate(16 14) scale(.855)">${body}</g><path d="M76 49h8l-8 9h8M87 33h11L87 44h11" fill="none" stroke="${ink}" stroke-width="3.5"/>`)
}
globalThis.BonekaKamar={pajang,peluk,sandar}
})();
