/* Dinding foto (papan dan bingkai lobi) dan ulang tahun langganan (kue, topi, kartu pesta). */
(() => {
  const ink='#25263c'
  const svg=(w,h,s)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" stroke-linejoin="round" stroke-linecap="round">${s}</svg>`
  const box=(x,y,w,h,r,c,line='none',t=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${line}" stroke-width="${t}"/>`
  const path=(d,c,w)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`
  let seq=0
  // Tempel di (26,34) pada Art.facility(1). Terima polaroid atau foto tanpa kertas.
  function bingkaiLobi(fotoSvg=''){
    const prefix='meongLobi'+(++seq)+'-'
    const foto=fotoSvg.replace(/\bid="([^"]+)"/g,'id="'+prefix+'$1"')
      .replace(/url\(#/g,'url(#'+prefix).replace(/href="#/g,'href="#'+prefix)
    const crop=/viewBox="0 0 400 360"/.test(foto)?'20 19 360 246':'0 0 360 246'
    return svg(68,52,box(2,3,64,47,5,'#bd603a',ink,4)+box(4,5,60,40,3,'#ffcb51')+
      path('M7 8h54','#fff3b8',3)+box(8,8,52,35,1,'#fff7df')+
      `<svg x="9" y="9" width="50" height="33" viewBox="${crop}" preserveAspectRatio="xMidYMid slice">${foto.replace(/^<svg /,crop.startsWith("20")?'<svg width="400" height="360" ':'<svg width="360" height="246" ')}</svg>`+
      box(9,9,50,33,1,'none',ink,2.5))
  }
  function kosong(){
    return svg(100,90,box(2,2,96,86,5,'#ffefc9','#814838',2.5)+
      '<rect x="9" y="9" width="82" height="62" rx="4" fill="#f5cc95" stroke="#ac643c" stroke-width="2" stroke-dasharray="5 5"/>'+
      box(34,24,32,32,16,'#fff6df','#814838',2.4)+path('M42 40h16M50 32v16','#814838',4)+path('M42 79h16','#d59b64',3))
  }
  function papan(){
    let s=box(1.5,1.5,333,253,13,'#d68351',ink,3)+box(6,6,324,240,9,'#ffce87','#995135')
    for(let i=0;i<6;i++){
      const y=9+i*39
      s+=path(`M9 ${y+33}h318`,'#eaa463',2)+path(`M10 ${y+35}h316`,'#ffe4a9',2)
      for(let j=0;j<4;j++)s+=path(`M${16+j*77+(i*23+j*7)%31} ${y+9+j%2*12}q17 -3 32 0m6 0h4`,'#efb16e',2)
    }
    for(const y of [17,133]){
      const d=`M12 ${y}Q168 ${y+29} 324 ${y}`
      s+=path(d,'#713d38',4)+path(d,'#fff1bf',1.6)
      for(const x of [12,324])s+=box(x-4,y-4,8,8,4,'#ffbd3f',ink)
    }
    return svg(336,256,s)
  }
  globalThis.DindingArt={bingkaiLobi,papan,kosong}
})();
(() => {
  const ink='#25263c', milk='#fff9e6', gold='#ffca47', red='#ff586b', mint='#4edbc1'
  const svg=(w,h,s)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" stroke-linecap="round" stroke-linejoin="round">${s}</svg>`
  const p=(d,f='none',c=ink,w=4)=>`<path d="${d}" fill="${f}" stroke="${c}" stroke-width="${w}"/>`
  const e=(x,y,r,f,h=r,w=0)=>`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${h}" fill="${f}" stroke="${ink}" stroke-width="${w}"/>`
  const g=(x,y,s,z=1,a=0)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${z})">${s}</g>`
  const at=(s,w,h)=>s.replace('<svg ',`<svg width="${w}" height="${h}" `)
  function kue(menyala=true){
    const berry=e(0,0,10,red,10,3.5)+p('M-5 -8l-4 -5 8 3 4 -6 1 7 6 1 -10 4Z',mint,ink,2)+e(-3,-2,2,milk)
    return svg(100,110,e(50,94,47,mint,13,4)+e(50,91,43,milk,10)+
      p('M11 59H89V89C89 104 11 104 11 89Z','#ffa054')+
      p('M14 78Q50 92 86 78v7Q50 99 14 85Z','#dc4556','none')+
      p('M16 74Q50 89 84 74','none',milk,5)+
      p('M10 59C10 39 90 39 90 59V70Q84 80 77 70C73 65 73 84 64 83S59 70 50 72S41 80 34 74S28 85 19 80S12 68 10 67Z','#ffafc1')+
      e(50,58,38,milk,10)+g(24,51,berry,.93,-12)+g(76,51,berry,.93,14)+
      p('M44 58V32Q50 29 56 32V58Q50 63 44 58Z',mint)+
      p('M46 45l8 -6m-8 16 8 -6','none',milk,4)+p('M50 31v-6','none',ink,3)+
      (menyala?p('M49 3C52 13 62 14 59 22C56 32 36 28 41 16Z','#ff8836',ink,3.5)+
      p('M50 14Q60 26 50 26Q42 26 50 14Z','#fff47a','none')+p('M31 14l-5 -3M69 14l5 -3M33 25l-6 2M67 25l6 2','none','#ff9c27',4):
      p('M50 23C60 17 39 15 54 12','none','#826380',3.4))+
      p('M32 57l4 1m28 -1 3 -2M37 50l-3 -2','none','#ed5071',3))
  }
  // Pasang pada Art.cat (120x124) di x=33 y=-20, ukuran 48x54.
  function topi(){
    return svg(48,54,p('M6 43L24 8L42 43Z',red,ink,3)+p('M14 30L20 19L29 21L33 29Z',gold,'none')+
      p('M12 37L36 34L39 41L9 43Z',mint,'none')+e(24,8,6.3,gold,6.3,3)+
      p('M5 40Q24 36 43 40C50 43 45 53 39 50Q24 47 9 50C2 53 -1 43 5 40Z',milk,ink,3))
  }
  function konfeti(){
    const cs=[red,'#168e8c','#9261ce','#ff8033',milk]
    let s=''
    for(let i=0;i<44;i++){
      const x=8+i*83%304,y=9+(i*37+i*i*11)%180
      if(y>64&&y<154&&x>28&&x<292 || x>136&&x<184)continue
      s+=g(x,y,p(i%4?'M-2 -4h4v8h-4Z':'M0 -7Q1 -1 6 0Q1 1 0 7Q-1 1 -6 0Q-1 -1 0 -7',cs[i%5],'none'),1,i*67)
    }
    return svg(320,200,s)
  }
  function pestaKartu(type='oren'){
    const balloon=c=>p('M0 23C-17 43 12 52 -6 84','none',ink,1.8)+p('M0 17l-5 10h10Z',c,ink,2)+e(0,0,18,c,22,2.8)+p('M-11 -5q1 -6 6 -8','none',milk,4)
    let s=p('M0 0H320V200H0Z','#ffdc80','none')
    for(let i=0;i<16;i++)s+=g(160,130,p('M0 0L-24 -230H24Z','#ffcb56','none'),1,i*22.5)
    s+=p('M0 162Q160 144 320 162V200H0Z','#f39a61','none')+
      g(25,31,balloon(red),1,-14)+g(60,16,balloon(mint),.76,14)+g(298,31,balloon(mint),1,16)+g(262,18,balloon('#ff829e'),.8,-14)+konfeti()
    function cat(t,main){
      let body=Art.cat(t,{still:true,mood:'happy'}).replace(/<g class="art-(?:yawn|lick|tail)">[\s\S]*?<\/g>/g,'')
      if(main)body=body.replace(/<g class="art-mouth">[\s\S]*?<\/g>/, '<g>'+e(57,69,4,'#733451',4.5,2)+'</g>')
      const arm=p('M44 87Q13 110 -3 68','none',ink,22)+p('M44 87Q13 110 -3 68','none',Art.fur(t),15)+
        e(-4,66,11,milk,11,3.6)+e(-4,69,4,'#ff97a4')+e(-9,63,1.8,'#ff97a4')+e(-3,61,1.8,'#ff97a4')+e(2,64,1.8,'#ff97a4')
      return (main?'':arm+'<g transform="translate(114 0) scale(-1 1)">'+arm+'</g>')+
        at(body,120,124)+(main?g(37,-22,at(topi(),48,54),1,7):'')
    }
    s+=g(14,88,cat('telon'),.81,-7)+g(213,76,cat('persia'),.81,7)+g(92,34,cat(type,true),1.19)
    return svg(320,200,s+e(160,191,55,'#ab505e',6)+g(121,113,at(kue(false),78,86))+
      p('M150 119l-6 5m25 -5 7 4','none',milk,3))
  }
  globalThis.UltahArt={kue,topi,konfeti,pestaKartu}
})();
