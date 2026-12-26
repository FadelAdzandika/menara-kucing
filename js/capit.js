/* Gambar Mesin Capit dan kucing teman yang mampir. Dipasang sesudah art.js. */
(() => {
'use strict';
const ink='#25263c',cream='#fff6df',gold='#ffca47',pink='#ff8898',red='#eb5260',mint='#59dfbd';
const svg=(w,h,s,c='')=>`<svg xmlns="http://www.w3.org/2000/svg" class="${c}" viewBox="0 0 ${w} ${h}" stroke="${ink}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" fill="none">${s}</svg>`;
const p=(d,f='none',a='')=>`<path d="${d}" fill="${f}" ${a}/>`, flat=(d,f)=>p(d,f,'stroke="none"'),
e=(x,y,r,f,b=r,s=ink)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${b}" fill="${f}" stroke="${s}"/>`,
dot=(x,y,r,f,b=r)=>e(x,y,r,f,b,'none'),
r=(x,y,w,h,t,f,s=ink)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${t}" fill="${f}" stroke="${s}"/>`,
g=(s,t,a='')=>`<g transform="${t}" ${a}>${s}</g>`,put=(s,x,y,w,h=w)=>s.replace('<svg ',`<svg x="${x}" y="${y}" width="${w}" height="${h}" `),
line=(d,c,w)=>p(d,'none',`stroke="${c}" stroke-width="${w}"`),
star=(x,y,z,f=gold)=>g(flat('M0 -10Q2 -2 8 0Q2 2 0 10Q-2 2 -8 0Q-2 -2 0 -10',f),`translate(${x} ${y}) scale(${z})`);
const face=(x,y,a=9)=>g(dot(-a,0,2.6,ink,3.5)+dot(a,0,2.6,ink,3.5)+dot(-a-3,5,3.2,pink,1.8)+dot(a+3,5,3.2,pink,1.8)+line('M-3 3Q0 7 3 3',ink,2),`translate(${x} ${y})`);
const dolls={
 sarden:p('M20 21Q30 4 40 19M40 28Q59 12 60 20L57 32Q65 51 54 46L41 39', '#41bada')+e(25,33,22,'#83e3f5',16)+flat('M7 39Q24 45 44 36Q39 48 24 47Q12 47 7 39',cream)+line('M29 22l-2 5m9-4-2 5m-5 7q7 0 4 5','#248cb7',3)+face(16,32,6),
 tikus:line('M40 46C67 49 62 25 53 31',ink,6)+line('M40 46C67 49 62 25 53 31',pink,2.8)+e(17,21,12,'#b9a7e5')+e(43,19,13,'#b9a7e5')+dot(43,19,8,pink)+dot(17,21,7,pink)+p('M6 40Q8 19 30 20Q50 19 51 42Q51 57 29 56Q3 56 6 40Z','#cec2f5')+face(25,37,10)+dot(24,42,4,ink,3)+line('M40 28l6 8m-1-7-5 4','#8974bd',2),
 onigiri:p('M6 40L13 12Q14 5 24 14Q32 10 40 14Q52 4 52 14L59 42Q63 56 47 56H15Q0 56 6 40Z',cream)+flat('M15 23l2-9 6 6M42 20l7-6 1 9',pink)+r(21,40,22,16,3,'#246567')+face(32,28,11)+line('M26 45v6','#5da597',3),
 benang:line('M37 51Q57 61 60 46',ink,7)+line('M37 51Q57 61 60 46',pink,3)+e(29,31,24,'#ff93b1')+line('M9 23Q26 23 38 11M14 16Q24 16 29 10M43 14Q34 25 10 29M9 40Q20 41 32 53M15 46L23 51M39 49Q45 30 34 22M46 44Q50 32 39 19','#ba3869',2.6)+face(24,32,8),
 kepiting:line('M15 40L6 44M18 46L11 53M49 40L58 44M46 46L53 53',ink,5)+p('M20 35Q-2 31 4 13L12 19L16 10Q29 17 20 35ZM44 35Q66 31 60 13L52 19L48 10Q35 17 44 35Z','#ff6554')+e(32,38,21,'#ff815b',15)+face(32,35)+line('M23 47h17','#ffcc8f',4),
 salju:e(32,46,20,cream,14)+e(32,25,17,'#fff',16)+p('M15 34Q30 41 49 34L51 41L43 43L48 53L39 55L36 44Q17 44 14 40Z',red)+p('M15 15L21 4H40L47 15Z','#55cfc3')+r(12,13,39,6,3,mint)+face(32,26)+dot(29,50,2.5,ink),
 kerang:p('M21 52Q0 39 5 25Q6 18 14 19Q15 10 24 13Q32 2 40 13Q50 10 51 20Q61 18 60 31Q57 43 43 52L46 57H18Z','#ffa5c5')+line('M14 22l7 9m3-15 3 13m13-13-3 13m14-6-7 9','#e25e8b',3)+face(32,38)+e(32,52,6,cream),
 cupcake:p('M10 31H54L49 53Q48 58 42 58H21Q15 58 15 53Z','#63dec5')+line('M22 42l2 11m8-11v11m10-11-2 11','#1b9689',3)+p('M12 23Q12 12 29 13Q49 9 52 23Q68 38 44 37Q34 42 23 37Q-3 39 12 23Z','#ffb3c3')+e(32,10,7,red)+face(32,26),
 roket:p('M24 46Q25 56 32 61Q39 56 40 46Z',gold)+p('M20 28Q7 33 9 53L25 45H39L55 53Q57 33 44 28Z',red)+p('M20 47Q9 18 32 3Q55 18 44 47Z',cream)+p('M20 16Q25 7 32 3Q40 8 44 16Z',red)+e(32,30,10,'#66dceb')+dot(29,27,3,'#fff'),
 hantu:p('M12 29Q11 7 32 7Q51 7 52 28Q65 17 60 34L53 42L55 55Q51 61 43 51Q35 64 26 52Q11 64 10 54L12 42Q1 35 3 25Q5 21 12 29Z','#fff')+flat('M13 49Q24 44 31 50Q42 43 52 46L53 54L43 49Q35 60 26 50L12 55Z','#b8cef7')+face(32,28,10)+dot(32,35,4,ink,5)+dot(32,38,2.5,pink),
 kaktus:p('M21 47V40Q2 40 4 23Q10 14 15 24V29H21V16Q31 -3 43 15V25H49V18Q56 9 60 18Q63 38 43 36V47Z','#67d78c')+r(17,43,30,16,5,'#f28a54')+r(14,41,36,7,3,'#ffbb76')+face(32,27,7)+e(22,11,6,pink)+dot(22,11,2.5,gold),
 emas:e(33,44,21,gold,15)+p('M13 23L14 7L26 13Q33 10 41 13L52 6L53 24Q62 42 33 42Q4 42 13 23Z','#ffdc57')+line('M28 14v5m8-5v5','#d97e17',3)+face(33,28)+line('M20 42Q32 47 46 42',red,4)+e(13,39,8,'#ffe579',12)+e(35,51,9,'#ffb12b')+star(35,51,.7,cream)+star(56,12,.9)
};
function doll(id){return svg(64,64,dolls[Object.keys(dolls)[id]||id]||'','boneka')}
function claw({buka=1}={}){
 const paw=p('M-9 0Q-20 20 -14 41C-22 64 14 69 16 48Q17 39 7 34L9 0Z',cream)+p('M-9 -2Q-17 16 -16 29L9 27L10 -2Z','#ffae49')+line('M-12 9l10 2m-12 7 9 1','#dc6525',4)+dot(-1,45,7,pink,5.5)+dot(-9,52,2.6,pink)+dot(-2,55,2.7,pink)+dot(6,53,2.7,pink);
 const side=g(paw,`translate(53 27) rotate(${2+Math.max(0,Math.min(1,buka))*24})`);
 return svg(140,92,side+g(side,'translate(140 0) scale(-1 1)')+r(55,2,30,17,4,'#86c2c5')+r(39,12,62,26,12,red)+r(43,15,54,6,3,'#ff9989','none')+e(70,26,13,gold)+star(70,26,1,cream),'capit')
}
function machine({w=366,h=690,atap=false}={}){
 const floor=h-66, count=Math.round((w-30)/32),step=(w-30)/count;
 let s=r(2,3,w-4,h-6,21,'#ae3547')+r(3,3,w-6,h-15,20,red)+r(12,29,w-24,h-99,12,'#ffd482')+r(18,38,w-36,h-114,8,'#83dbde');
 s+=flat(`M20 48H${w-20}V${floor-70}Q${w*.4} ${floor-145} 20 ${floor-70}Z`,'#a5ebeb');
 const wheel=e(0,0,72,'none',72,'#72c8ce')+line('M-44 92L0 0L44 92','#72c8ce',8)+Array.from({length:10},(_,i)=>g(line('M0 0V-72','#72c8ce',3)+dot(0,-72,9,'#72c8ce'),`rotate(${i*36})`)).join('')+dot(0,0,16,'#72c8ce');
 s+=g(wheel,`translate(${w-106} ${floor-(h>550?222:115)})`);
 for(let i=0;i<18;i++)s+=star(35+(i*113)%(w-70),90+(i*73)%(h-178),i%2?.55:1,i%3?'#fffde4':'#60c1cd');
 for(const x of [20,w-20])s+=g(flat('M0 0H44L0 95ZM0 110L50 0H61L0 131Z','#ffffff50'),`translate(${x} 56) scale(${x===20?1:-1} 1)`);
 const cap=r(19,48,w-38,9,4,'#5b8798')+r(4,3,w-8,33,15,red);
 let roof=cap;
 for(let i=0;i<count;i++){
 const x=15+i*step;
 roof+=p(`M${x} 28h${step}v9a${step/2} 13 0 0 1 -${step} 0Z`,i%2?cream:'#ffaf48')+e(x+step/2,16,6,'#fff594',6,'#933349')+dot(x+step/2-1,14,2,'white')
 }
 if(atap)return svg(w,58,roof,'atap');
 s+=r(10,floor-10,w-20,14,6,'#ffcb5a')+r(18,floor+9,82,38,9,'#9f3245')+r(25,floor+15,68,24,5,ink)+line('M30 '+(floor+20)+'h58','#606080',4)+r(122,floor+17,w-157,18,9,'#9b3046')+line(`M113 ${floor+20}l-6 6 6 6M${w-26} ${floor+20}l6 6-6 6`,cream,3.5);
 for(const x of [9,w-9])for(let i=72;i<floor-16;i+=46)s+=dot(x,i,3.4,cream);
 return svg(w,h,s,'mesin')
}
function tile(){return svg(50,50,r(1,1,48,48,9,'#ff91bd','none')+put(claw({buka:.6}),-6,-7,62,44)+put(doll('sarden'),8,17,35),'gamecard')}
function ransel(){return svg(40,48,r(12,3,15,15,6,gold)+r(4,10,32,35,9,'#218681')+r(5,10,30,18,7,mint)+r(9,29,22,12,4,'#ffac50')+e(20,23,5,gold),'ransel')}
function tos(aku='oren',dia='telon'){
 // Angkat kaki kanan pada kedua pose duduk sebelum salah satunya dicerminkan.
 const cat=t=>globalThis.Art.cat(t,{still:true,mood:'happy'})
  .replace(/<path d="M58 114Q58 106[^>]*><path d="M60 115[^>]*>/,'')
  .replace('M39 97l1 11M75 97l-1 11M57 99v12','M39 97l1 11M57 99v12');
 const arm=c=>p('M84 114Q117 114 128 91Q125 75 139 73Q155 73 150 94Q143 135 93 138Q83 139 82 130',c)+dot(139,88,5,pink)+dot(134,82,2,pink)+dot(140,80,2,pink)+dot(145,83,2,pink);
 return svg(300,170,dot(150,151,131,'#e7c585',10)+put(cat(aku),1,13,142,147)+g(put(cat(dia),1,13,142,147),'translate(300 0) scale(-1 1)')+put(ransel(),254,93,41,49)+arm(globalThis.Art.fur(aku))+g(arm(globalThis.Art.fur(dia)),'translate(300 0) scale(-1 1)')+line('M150 60V44M134 63l-9-12M166 63l9-12','#eb8628',5)+p('M150 35Q113 14 137 4Q145 2 150 10Q162 -5 172 10Q178 20 150 35Z',red)+star(26,22,1.4)+star(272,27,1.6),'tos')
}
const parts={
 boneka:doll,
 capit:open=>claw({buka:Number(open)?1:.05}),
 tali:()=>svg(10,520,r(1.5,-6,7,532,2,'#8fb0bb')+Array.from({length:44},(_,i)=>line('M2 '+(i*12+8)+'l6 -6','#55748a',2.4)).join('')),
 garis:h=>svg(4,Number(h),`<path d="M2 2V${Number(h)-2}" stroke="#146e73" stroke-width="3.4" stroke-dasharray="7 8"/>`),
 atap:w=>machine({w:Number(w),h:380,atap:true}),
 corong:()=>svg(84,110,p('M9 18H76V109H9Z','#278b91')+r(2,7,80,24,8,mint)+r(9,12,66,12,6,'#19334a')+p('M32 48H52V69H64L42 92L20 69H32Z',gold)),
 tuas:()=>svg(45,48,e(22.5,25,20,'#e58c26')+e(22.5,22,20,gold)+dot(22.5,27,9,ink,7)+dot(12.5,18,3.4,ink)+dot(22.5,14,3.7,ink)+dot(32.5,18,3.4,ink)),
};
// Menyambung ke gambar yang lain, jadi layar minigame memanggilnya seperti permainan lain.
const {gamecard,scenery}=globalThis.Art;
Object.assign(globalThis.Art,{
 capit:(part,...args)=>parts[part](...args),
 gamecard:id=>id==='capit'?tile():gamecard(id),
 scenery:(id,size)=>{if(id!=='capit')return scenery(id,size);const [w,h]=String(size||'300x380').split('x').map(Number);return machine({w,h})},
 ransel,tos,
});
})();
