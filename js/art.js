/*
 * Menara Meong: semua ilustrasi. Setiap fungsi mengembalikan string SVG tanpa ID global,
 * jadi satu gambar boleh dipasang berkali-kali di halaman yang sama.
 */
(function (root) {
  'use strict';
  const ink = '#25263c', milk = '#fff6df', gold = '#ffca47', coral = '#eb5260';
  const path = (d, fill, attrs='') => '<path d="'+d+'"'+(fill?' fill="'+fill+'"':'')+attrs+'/>';
  const flat = (d,c) => path(d,c,' stroke="none"');
  const line = (d,c=ink,w=2) => path(d,'none',' stroke="'+c+'" stroke-width="'+w+'"');
  const dot = (x,y,r,c,attrs='') => '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"'+attrs+'/>';
  const box = (x,y,w,h,r,c,a='') => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"'+a+'/>';
  const group = (s,attr) => '<g '+attr+'>'+s+'</g>';
  const move = (s,t) => group(s,'transform="'+t+'"');
  const anim = (s,cl) => group(s,'class="art-'+cl+'"');
  const plain = s => group(s,'stroke="none"');
  const outlined = (s,c=ink,w=2) => group(s,'stroke="'+c+'" stroke-width="'+w+'"');
  const svg = (cls,w,h,s,fit='xMidYMax slice',extra='') =>
    '<svg xmlns="http://www.w3.org/2000/svg" class="art-'+cls+'" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="'+fit+'" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"'+extra+'>'+s+'</svg>';
  const repeat = (n,f) => Array.from({length:n},(_,i)=>f(i)).join('');
  const clamp = (x,n) => Math.max(1,Math.min(n,Math.floor(+x)||1));
  // Setiap siluet digambar sebagai satu kontur, termasuk telinga.
  const breeds = {
    oren: {
      fur:'#ffad45',shade:'#e8752c',feet:milk,
      head:'M20 43Q15 26 20 13Q30 12 43 24Q55 20 70 23Q81 10 93 9Q98 21 95 40C116 66 94 82 58 82S-1 69 20 43Z',
      markings:()=>path('M23 36L23 19L36 28ZM77 26L90 15L90 34Z','#f68072')
        +path('M43 25l5 11q4 3 2-12l5-1 2 14q3 7 6-14l6 1q-2 16 2 12l5-9-6-4q-15-3-27 2M14 53l14 2-14 4M16 64l13-3-10 8M101 52l-13 3 14 3M99 64l-12-3 9 8','#dc6525')
        +path('M18 67Q33 69 42 61Q57 52 72 61Q80 69 97 67C84 85 32 85 18 67',milk),
      tail:'M80 106Q111 110 108 87Q104 79 110 74',tw:13, stripe:'M100 97l10 2M99 84l10-3M104 77l9 3',
      neck:()=>path('M34 76Q57 87 81 76L78 86Q57 93 36 85Z','#169783')+dot(57,89,7,gold)+line('M55 90h4m-2 1v3'),
      eyes:[6.7,8.4,18]
    },
    belang:{
      fur:'#a0adbf',shade:'#56637f',feet:'#fff6e6',
      head:'M22 39L17 21Q15 16 23 17L40 23L50 15L51 21L63 13L62 21L75 24L92 14Q98 12 96 21L93 38L105 49L98 50L107 61L97 62L101 69Q59 96 13 69L18 63L8 62L17 51L10 49Z',
      markings:()=>path('M22 22L36 27L27 34ZM79 28L92 20L89 35Z','#ec958a')+
        path('M38 24l8 14 3-16 7-4 2 19 8-14 9 3-8 12-3-10-6 12-7-11-4 12ZM16 49l19 6-17 2 15 6-15 1 6-4-7-7ZM98 48l-18 7 16 2-14 6 16 1-6-5 5-7Z','#505d76')+
        path('M28 72Q39 72 49 61Q57 54 65 61Q75 72 88 72Q58 88 28 72',milk),
      tail:'M78 105Q110 113 108 92L107 79',tw:16,stripe:'M94 100l6 11M102 92h11M101 80h12',
      neck:()=>path('M31 73L56 80L87 71L77 87L49 101L35 87Z','#d74055')+line('M38 84l12 9 23-9','#ffce72',3),
      eyes:[7.7,6,19]
    },
    kecap:{
      fur:'#393755',shade:'#24243d',feet:'#514d70',
      head:'M24 43L28 9Q29 3 34 9L49 26L66 26L84 6Q88 3 89 10L91 42C109 66 88 80 57 80S6 66 24 43Z',
      markings:()=>path('M30 34L32 14L42 28ZM72 28L85 13L85 34Z','#bc7887')+
        path('M23 62Q30 73 54 72T95 58Q92 78 59 79T23 62','#292941')+
        path('M43 31Q56 26 68 30L54 31L57 35Z','#666280'),
      tail:'M80 109C118 110 95 84 109 65Q117 53 109 48',tw:8,
      neck:()=>path('M38 76L57 84L76 76L58 106Z',milk)+path('M57 85Q33 68 39 92L57 87Q82 101 75 78Z',coral)+dot(57,85,4,gold),
      eyes:[9.2,10,18,'#ffda58']
    },
    telon:{
      fur:'#fff9eb',shade:'#e0bba1',feet:'#fff9eb',
      head:'M16 43Q9 28 14 12Q23 10 40 22Q56 17 69 23Q84 6 93 13Q102 22 96 43C115 71 88 82 57 82S1 72 16 43Z',
      markings:()=>path('M17 43Q11 28 15 13Q23 12 40 23L51 22Q50 42 32 47L15 51Z','#fc9a39')+
        path('M62 22L70 24Q85 7 93 15Q100 25 95 42L99 52Q81 56 73 45Q62 38 62 22M21 70Q25 61 36 66T45 80Q29 78 21 70','#50455a')+
        path('M19 35L18 18L32 26ZM78 26Q94 12 92 36Z','#fa9a8d'),
      tail:'M81 107C112 111 114 81 100 87',tw:16,stripe:'M96 105l-3-10M107 98l-8-6',
      neck:()=>path('M39 76L44 90L67 95L78 76Z','#47af9a')+dot(56,90,5,gold),
      pin:()=>path('M84 32C74 14 64 27 74 36C65 48 83 48 85 40C95 49 107 36 96 32C103 21 87 18 84 32Z','#ef5a77')+dot(85,34,5,gold),
      eyes:[6,8,17]
    },
    siam:{
      fur:'#f6d9a8',shade:'#6a4350',feet:'#664454',
      head:'M23 41Q10 19 14 7Q28 6 44 25Q55 21 71 25Q85 5 100 6Q103 19 91 41Q100 55 88 65L69 77Q58 84 45 77L26 65Q14 55 23 41Z',
      markings:()=>path('M24 41Q11 19 15 8Q29 9 43 26ZM72 26Q86 7 99 7Q102 20 90 41ZM27 49C30 38 44 43 50 36Q57 29 65 36C73 43 87 37 89 49Q89 66 57 79Q27 67 27 49','#714953')+
        path('M24 32L19 14L35 26ZM79 25L95 13L89 32Z','#d08077'),
      tail:'M77 110Q106 111 106 89T111 70',tw:10,tailColor:'#704752',
      neck:()=>path('M37 73Q57 80 78 73L76 81Q57 90 39 81Z',gold)+path('M57 80l8 7-8 10-8-10Z','#29cca9'),
      eyes:[8.5,6.8,17,'#7ce5ff']
    },
    persia:{
      fur:'#fffaf0',shade:'#dcc4b8',feet:'#fffaf0',
      head:'M21 36Q12 12 31 17L40 22Q47 13 54 20Q65 10 72 21Q97 8 94 34Q109 38 100 49Q113 54 102 62L107 68L97 69Q97 80 83 78Q77 89 65 82Q55 90 46 82Q32 88 28 77Q14 79 16 69L6 67L13 60Q2 52 15 47Q6 38 21 36Z',
      markings:()=>path('M23 31L21 21L34 24ZM81 24L91 20L89 31Z','#f2a89c')+
        path('M17 65Q28 72 35 66Q38 77 51 73L57 79L64 73Q77 76 82 66Q93 72 99 65Q96 78 82 76Q75 86 65 80Q55 88 46 80Q35 85 29 75Q18 78 17 65','#ead6c9')+
        path('M35 42Q43 19 57 26Q73 21 80 41Q69 33 59 41L55 36Q48 43 35 42','#efe1d5'),
      pin:()=>path('M28 23C14 5 5 25 17 30C1 38 20 52 25 39C31 53 47 40 36 32C50 26 37 12 28 23Z','#ff9cb0')+dot(26,31,5,gold),
      tail:'M77 106C110 118 119 78 97 85',tw:22,
      neck:()=>path('M38 82L58 89L79 80L75 99L57 93L38 100Z','#a681dd')+dot(57,91,5,gold),
      eyes:[7.7,7.5,16,'#a1c9b0']
    },
    sphynx:{
      fur:'#f2af96',shade:'#bd716c',feet:'#f6b99b',
      head:'M25 50Q4 36 4 7Q23 6 43 28Q56 23 71 28Q92 5 110 6Q110 33 89 50L91 61L70 74Q57 86 44 74L23 61Z',
      markings:()=>path('M28 44Q13 34 10 13Q30 21 36 33L24 28ZM86 44Q102 32 104 12Q84 20 78 33L91 28ZM30 63L44 66L46 73ZM84 63L70 66L68 73Z','#cb6b6b')+
        line('M45 34q12-6 24 0M49 39q8-4 16 0M27 58l9 3M87 58l-9 3','#b8605a',2),
      tail:'M76 111C122 115 90 72 113 70',tw:5,
      neck:()=>path('M35 72Q56 82 79 72L84 84L78 90Q57 99 34 89L30 82Z','#ffbd37')+line('M39 80l-1 6M48 83v6M57 84v6M66 83v6M75 81v5','#cb6b3d',2.4),
      eyes:[8,6.2,18,'#aff09d']
    },
    kunang:{
      fur:'#53d8b2', eyes:[8,9,18,'#edff68'],
      head:'M19 44Q11 31 18 18L42 29Q57 24 72 29L96 18Q103 31 95 44Q113 63 91 75Q57 91 23 75Q1 63 19 44Z',
      markings:()=>path('M20 25L34 32L23 38ZM94 25L80 32L91 38ZM16 53Q26 73 42 62Q57 52 72 62Q88 72 98 53Q103 79 57 81Q12 79 16 53', '#eaffad')
        +path('M57 28l3 6 6 2-6 2-3 6-3-6-6-2 6-2Z','#ffff91'),
      pin:()=>line('M47 30Q46 15 38 12M67 30Q68 15 76 12',ink,3.5)+lamp(37,12,6)+lamp(77,12,6),
      scene(head,sleep){
        const tail=sleep?'M85 100Q108 96 100 69':'M78 105Q106 110 104 73';
        return line(tail,ink,13)+line(tail,'#168775',7)+lamp(sleep?100:104,sleep?65:70,10)
          +path('M28 115Q16 73 60 69Q95 66 91 115Z',this.fur)
          +flat('M36 81Q57 94 79 81L70 113H44Z','#edff98')
          +line('M57 97v15',ink,2.6)+paws(57,112)
          +anim(move(head,sleep?'translate(1 43) scale(.82)':'translate(3 4) scale(.94)'),'head');
      }
    },
    kardus:{
      fur:'#efa858',eyes:[7,8,19],
      head:'M17 40L12 12L42 24H72L102 12L97 40L106 56L99 55L104 66Q57 96 10 66L15 55L8 56Z',
      markings:()=>path('M19 21L34 28L22 35ZM95 21L80 28L92 35Z','#bf5350')
        +path('M15 65Q43 73 57 39Q71 73 99 65Q57 91 15 65',milk),
      pin:()=>path('M14 27L57 -4L100 27Z','#ffe19d')+path('M13 21L57 25L101 21L89 33H25Z',milk)
        +line('M57 -2v22','#bd7845')+dot(57,21,8,'#235476')+flat('M57 15l5 6-5 6-5-6Z',gold),
      scene(head,sleep){
        return path('M12 72L25 59H95L108 72V102H12Z','#905338')
          +anim(move(head,sleep?'translate(13 12) rotate(-7 49 55) scale(.82)':'translate(10 9) scale(.87)'),'head')
          +path('M11 73H109L105 118H15Z','#dc9553')+path('M11 73L2 89L42 92L49 73ZM109 73L118 89L78 92L71 73Z','#ffd283')
          +flat('M24 92l12 1v15l-6-4-6 4ZM86 93l11-1v24H86Z','#fae6ac')
          +dot(60,86,4,'#efa759')+line('M60 90v20M53 94h14M47 99q13 23 26 0M46 104l1-6 6 2M74 104l-1-6-6 2',ink,3)
          +paws(60,76,26);
      }
    },
    payung:{
      fur:'#ffeded',eyes:[8,7,18,'#438e92'],
      head:'M19 42L21 8L43 26Q57 22 71 26L93 8L95 42Q109 68 71 79Q57 84 43 79Q5 68 19 42Z',
      markings:()=>path('M21 42L22 11L43 27L56 25Q45 45 21 42M58 25L71 27L92 11L93 42Q69 45 58 25','#8769a5')
        +path('M26 22L37 30L26 35ZM88 22L77 30L88 35Z','#ffacae'),
      scene(head,sleep){
        const canopy=path('M57 9V3',ink)+path('M3 43Q12 10 57 8Q105 8 117 43Q100 31 89 43Q61 31 31 43Q17 31 3 43Z','#d94467')
          +path('M31 43Q37 14 57 8Q78 12 89 43Q61 31 31 43Z','#ff8c78')
          +path('M71 19l14-4 6 13-14 4Z','#69d6c6')+line('M74 22l4-2M79 29l4-2M85 20l2 4',ink,1.6);
        return path('M27 116Q24 83 50 81Q79 82 81 116Z','#9771af')
          +line('M95 37V105Q95 119 83 111',ink,8)+line('M95 37V105Q95 119 83 111',gold,3)
          +path('M51 95Q78 110 95 90Q108 94 96 104Q76 117 51 95',this.fur)
          +paws(51,113)+path('M38 92L65 104V91L38 103Z',coral)+dot(51,97,4,gold)
          +anim(move(head,sleep?'translate(9 52) rotate(-8 42 40) scale(.73)':'translate(8 34) scale(.75)'),'head')+anim(canopy,'canopy');
      }
    },
    hantu:{
      fur:'#e0f7ff',eyes:[8,9,17,'#967adb'],
      head:'M16 48Q17 29 25 25L29 9Q32 5 45 20Q57 16 69 20Q82 5 85 9L89 25Q99 31 98 48L98 70Q57 88 16 70Z',
      markings:()=>path('M31 26L33 15L41 23ZM83 26L81 15L73 23ZM17 60Q57 89 97 60V70Q57 86 17 70','#b5c2f6'),
      scene(head,sleep){
        const robe=path('M19 54Q23 84 6 100Q14 116 28 100Q36 133 54 106Q69 132 80 102Q108 116 115 80Q95 94 95 48Z',this.fur)
          +flat('M10 100Q24 104 30 92Q39 115 54 97Q67 116 78 94Q98 105 111 87Q101 111 79 99Q69 129 54 103Q37 130 29 97Q17 113 10 100','#b5c2f6')
          +path('M19 70Q-3 77 13 87Q23 93 31 80M95 70Q112 74 102 84Q95 92 84 81',this.fur);
        return move(robe+anim(move(head,sleep?'translate(2 11) rotate(-6 57 60) scale(.95)':'translate(0 0)'),'head')
          +line('M42 77l15 16 16-16','#5952a5',4)
          +move(box(42,87,30,18,3,milk)+flat('M46 91h8v10h-8Z',coral)+line('M58 94h10M58 99h6',ink,2.5),'rotate(9 57 87)'),
          sleep?'translate(2 26) scale(1 .8)':'translate(2 3)');
      }
    },
    astro:{
      fur:'#aca1ec',shade:'#7066b2',feet:'#d7edfa',
      head:'M21 43L22 13L44 25Q57 21 71 25L93 13L94 43C114 70 84 81 57 81S3 70 21 43Z',
      markings:()=>path('M26 35L26 20L38 28ZM77 28L89 20L89 35Z','#fd97b1')+
        path('M57 23L60 30L67 32L60 35L57 42L54 35L47 32L54 30Z',milk)+
        path('M18 59Q33 70 44 62T71 62Q82 70 97 59Q93 81 57 80T18 59','#ebe1ff'),
      tail:'M81 109Q108 111 108 85',tw:12,tailColor:'#deeefa',stripe:'M103 95h10M102 87h11',
      neck:()=>path('M29 76Q57 87 85 76V86Q57 99 29 86Z','#fb7543'),
      eyes:[8.8,9.5,19,'#575198']
    }
  };
  const lamp=(x,y,r)=>anim(dot(x,y,r+4,'#efff65',' opacity=".32" stroke="none"')+dot(x,y,r,'#dcff52')+dot(x-1,y-1,r*.52,'#ffffd2',' stroke="none"'),'spark');
  const paws=(x,y,gap=11)=>dot(x-gap,y,7,milk)+dot(x+gap,y,7,milk);
  const hats = {
    ultah:()=>'<svg x="31" y="-17" width="46" height="52" viewBox="0 0 48 54" overflow="visible">'+globalThis.UltahArt.topi().replace(/^<svg[^>]*>|<\/svg>$/g,'')+'</svg>',
    piyama:()=>path('M30 26Q40-11 81 11L98 29L75 22Z','#8975dc')+path('M29 24Q55 13 82 22L81 32Q54 24 29 34Z',milk)+dot(98,30,8,milk)+plain(star(58,12,1.1)),
    ikan:()=>path('M23 34Q57 5 91 34L88 26Q57 3 26 26Z','#52d9c0')+partyFish,
    dansa:()=>line('M12 50C10-7 104-7 102 50',ink,10)+line('M12 50C10-7 104-7 102 50','#b48aff',4)+
      repeat(2,i=>move(box(-8,-14,16,28,7,'#53ded6')+line('M0-6v12',milk,4),'translate('+(i?102:12)+' 50)')),
    topeng:()=>partyMask,
    perawat:()=>path('M38 25L36 10Q57-2 78 10L76 25Q57 20 38 25Z','#fff')+line('M57 9v10m-5-5h10',coral,4),
    groomer:()=>path('M30 26Q22 16 35 13Q33 4 47 7Q56-2 67 7Q81 4 80 14Q91 16 85 26Q57 19 30 26Z','#83ddea')+line('M34 21Q57 14 81 21','#fff',3),
    teknisi:()=>path('M31 23Q34 5 57 5Q79 5 83 23L89 29Q57 24 25 29Z',gold)+path('M51 17V4H63V17','#fff1af'),
    rusuh:()=>path('M19 32Q57 17 95 31L111 22L108 33L116 43L95 40Q57 28 20 41Z',coral)+dot(57,30,4,milk,' stroke="none"')
  };
  function face(type,k,mood) {
    const [rx,ry,dx,iris]=k.eyes, dark=type==='siam'||type==='kecap'||k.dark, fc=dark?milk:'#272238';
    const ey=type==='persia'?54:51, x=57-dx, y=57+dx;
    let eyes='',snout='', m=type==='persia'?59:62;
    const eye=(cx,side)=>{
      const tilt=type==='siam'||type==='sphynx'?side*17:type==='belang'?side*-8:0;
      return '<ellipse cx="'+cx+'" cy="'+ey+'" rx="'+rx+'" ry="'+ry+'" fill="'+(iris||'#271f33')+'"'+(iris?' stroke="#251f35" stroke-width="1.8"':'')+(tilt?' transform="rotate('+tilt+' '+cx+' '+ey+')"':'')+'/>'+
        (iris?dot(cx,ey,Math.min(ry-1,5.6),'#201a32'):'')+dot(cx-2,ey-3,2.3,'white');
    };
    if(mood==='happy'||mood==='sleep'){
      const curve=mood==='happy'?'q7-10 14 0':'q7 7 14 0';
      eyes=line('M'+(x-7)+' '+(ey+2)+curve+'M'+(y-7)+' '+(ey+2)+curve,fc,3.8);
    } else if(mood==='meh'){
      eyes=path('M'+(x-7)+' '+ey+'a7 6 0 0 0 14 0M'+(y-7)+' '+ey+'a7 6 0 0 0 14 0',fc)
        +line('M'+(x-9)+' '+ey+'h17M'+(y-8)+' '+ey+'h17',fc,3);
    } else {
      eyes=anim(eye(x,1)+eye(y,-1),'eyes');
      if(mood==='sad') eyes+=line('M'+(x-8)+' 39l13 5M'+(y+8)+' 39l-13 5',fc,3.6)
        +path('M89 55q-9 11 0 11t0-11','#71d9ff',' stroke="#345684" stroke-width="1.4"');
    }
    if(mood==='happy')snout=path('M48 63Q57 66 66 63Q64 74 57 74T48 63','#66263e',' stroke="'+fc+'" stroke-width="2"')+path('M51 70q6-5 12 0-6 7-12 0','#ff8991');
    else snout=line(mood==='sad'?'M49 70q8-8 16 0':mood==='meh'?'M51 68h12':'M48 '+(m+2)+'q4 5 9-1 5 6 9 1',k.lightMuzzle?ink:fc,2.6);
    return plain(path('M24 60a6 3.5 0 1 0 12 0a6 3.5 0 1 0-12 0M78 60a6 3.5 0 1 0 12 0a6 3.5 0 1 0-12 0','#ff8282',' opacity=".65"')+eyes+anim(snout,'mouth')+
      anim(dot(57,m+6,7,'#62283c')+dot(57,m+9,3.5,'#ff909e'),'yawn')+
      anim(path('M53 66h8v5a4 4 0 0 1-8 0Z','#ff798d',' stroke="#69284b" stroke-width="1.5"'),'lick')+
      path('M53 '+(m-4)+'q4-2 8 0 0 4-4 5-4-1-4-5',dark?'#ffb2aa':'#ae5053'));
  }
  function catHead(type,k,mood,hat) {
    const sweater=type==='sphynx', suit=type==='astro';
    let head=path(k.head,k.fur)+plain(k.markings()+path('M32 30Q40 25 48 26L38 31L34 35Z','#fff',' opacity=".26"')+path('M25 69Q58 84 90 68Q64 88 25 69','#69284b',' opacity=".1"'))+face(type,k,mood);
    if(!sweater&&!suit&&type!=='belang') head+=line('M21 57L6 54M22 64L7 68M93 57L108 54M92 64L107 68',ink,2.2);
    if(k.pin&&hat!=='rusuh')head+=type==='telon'?move(k.pin(),'translate(19 -1) scale(.82)'):k.pin();
    if(suit)head=line('M87 20L101 8',ink,4)+dot(102,7,5,coral)+dot(57,47,45,'#dffaff')+dot(57,47,39,'#344566')
      +move(head,'translate(13 11) scale(.77)')+line('M24 39Q27 22 46 15','#fff',5)+path('M10 42h9v18h-9ZM95 42h9v18h-9Z','#ff9d50');
    if(hat)head+=hats[hat]();
    return head;
  }
  const beachCats={selancar:'oren',pelampung:'siam',turis:'telon',penyelam:'belang'};
  function swimGear(id,hat,sleep){
    if(id==='penyelam'){
      const tube='M63 72Q108 85 108 60V12';
      return line(tube,ink,11)+line(tube,gold,6)+box(102,5,12,14,3,coral)+
        outlined(box(15,37,84,28,11,'#58f6ff66'),ink,7)+outlined(box(15,37,84,28,11,'none'),'#30cace',3.5)+
        line('M24 49l6-6m36 8 8-8',milk,3);
    }
    if(id!=='turis')return '';
    return (hat?'':path('M26 34Q28 2 57 2Q85 2 88 34Z','#f2b549')+box(26,21,62,11,3,coral))+
      path('M0 33a57 8 0 1 0 114 0a57 8 0 1 0-114 0',gold)+
      (sleep||hat==='topeng'?'':path('M18 45H96V47H88Q87 63 74 59Q64 58 64 47H50Q49 63 35 59Q26 58 25 47H18Z',ink)+line('M32 54l6-6m34 6 6-6',milk,2.6));
  }
  function beachProp(id,sleep){
    if(id==='selancar')return move(path('M113 135Q91 59 137 8Q163 48 137 135Z','#40d5bc')+
      flat('M111 70l34-24-1 17-35 24Z',milk)+flat('M110 93l34-24-2 11-32 24Z',coral)+dot(114,104,8,milk),
      sleep?'translate(6 49) scale(.82 .53)':'translate(1 0) scale(.89)');
    if(id==='pelampung')return move(path('M32 97Q75 115 122 97Q141 92 141 110C141 142 13 142 13 110Q14 91 32 97Z',coral)+
      line('M40 105l-6 16M78 110v18M113 105l6 16',milk,12),sleep?'translate(15 46) scale(.73 .55)':'translate(-10 4) scale(.9)');
    if(id==='turis')return move(line('M29 77L49 105H66L85 77',ink,3)+box(38,93,39,24,4,'#536582')+
      dot(57,105,9,'#92edee')+plain(dot(54,102,3,milk)+box(66,96,7,3,1,gold)),sleep?'translate(53 43) scale(.65)':'translate(0 0)');
    return '';
  }

  // Tamu gunung. Perlengkapan kepala ikut bergerak bersama wajah.
  const snowCats={pemainski:'belang',pendaki:'oren',pemandian:'kecap',selimut:'siam'};
  const frost='#f5fcff',plum='#704271',cedar='#b96742';
  function snowHead(id,mood,hat=''){
    const type=snowCats[id],k=breeds[type];
    let s=catHead(type,k,mood,'');
    if(id==='pemainski'&&hat!=='topeng'){
      const lens='M14 45Q14 36 23 36H91Q100 36 100 45L97 54Q95 62 84 62H72Q65 62 61 56Q57 51 53 56Q49 62 42 62H30Q19 62 17 54Z';
      s+=outlined(path(lens,'#50daff52'),ink,8)+outlined(path(lens,'none'),'#ff7545',4)+
        line('M22 49l6-7m-3 12 4-5m58-1 4-5',frost,2.6);
    }
    if(id==='pemandian'&&!hat)s+=move(box(33,5,49,23,8,frost)+box(30,15,53,15,7,'#c0f0ef')+
      line('M42 7v6m0 5v9m6-20v6m0 5v9',coral,3)+line('M73 22h-8','#4599ad',3),'rotate(7 57 17)');
    return s+(hat?hats[hat]():'');
  }
  function snowPack(){
    return box(0,5,44,64,12,'#237b79')+box(-2,0,47,19,9,'#8fd8ae')+dot(35,9,10,'#4caa93')+
      line('M36 9q-4 1-2-3q6-2 6 5',ink,2)+box(19,29,27,31,6,'#48ba9f')+
      box(18,27,29,12,4,'#98e0a5')+box(29,35,7,10,2,gold)+line('M22 53h19','#257777',3);
  }
  function hikingPole(){
    return line('M0 0L-8 67',ink,9)+line('M0 0L-8 63','#ffbb66',4)+box(-6,-5,12,17,5,cedar)+line('M-13 60h11',ink,3);
  }
  function skis(){
    return repeat(2,i=>cast(path('M0 0H88Q104 0 111-10Q117-13 115-5Q111 9 94 9H0Z',i?coral:'#31cddd')+
      line('M10 2l4 5m4-5 4 5m59-5 4 5',milk,2.8),i?0:6,i?111:102));
  }
  function snowWrap(head,sleep){
    const hood=path('M8 76Q-1 48 14 17Q19 4 36 9Q57 0 81 9Q101 4 106 26Q116 53 106 74L112 101Q119 121 91 120H24Q-3 120 4 99Z',plum)+
      path('M12 53Q12 12 55 14Q102 10 104 53T57 94T12 53Z','#ffc09b')+line('M20 20q5-8 15-5M79 15q12-3 17 6',rose,4);
    const fold=path('M8 65Q26 82 81 91L98 118H22Q-8 118 8 65Z','#dc5876')+
      line('M9 77Q20 88 48 94M7 89l10 13 10-6 8 12',milk,4)+
      path('M107 64Q92 80 60 87Q34 94 23 120H95Q124 119 107 64Z','#ee7486')+
      line('M106 76Q91 89 66 95Q48 100 39 116',plum,5)+
      line('M109 89l-7 11-9-5-8 12-10-5-9 12',milk,4)+dot(60,88,7,gold);
    return move(hood+anim(cast(head,8,9,.86),'head')+fold,sleep?'translate(-2 43) scale(1.08 .64)':'translate(0 0)');
  }
  function snowGuest(id,art,sleep){
    const edge=s=>outlined(s,ink,3.1);
    if(id==='selimut')return art;
    if(id==='pemainski')return cast(art,7,-1,.91)+edge(skis());
    if(id==='pendaki')return edge(cast(snowPack(),78,sleep?61:32,sleep?.85:.95))+
      cast(art,-2,19,.83)+edge(cast(hikingPole(),109,55,.93)+dot(104,86,8,milk));
    return art+cast(outlined(treasures.bebek(),ink,3.6),76,80,.91);
  }
  // Kepala dan badan punya titik putar sendiri. Telapak berhenti di y=79.
  function kittenFloor(type,roll){
    const snowy=Object.hasOwn(snowCats,type), {base,k,guest}=portrait(snowy?snowCats[type]:type);
    const mood=roll?'happy':'ok', coat=type==='selimut'?plum:base==='astro'?'#e4f6ff':base==='sphynx'?gold:k.fur;
    let head=snowy?snowHead(type,mood):catHead(base,{...k,eyes:[8,8,18,k.eyes[3]]},mood,'')+swimGear(guest,'',false);
    if(!roll)head+=line('M30 40l10-5M74 36l10 3',base==='kecap'?milk:ink,3.5)+dot(57,67,5,'#752b44',' stroke="none"');
    if(type==='selimut')head=box(1,1,112,89,38,plum)+head;
    const faceAt=(x,y,z,a)=>cast(move(outlined(snapshot(head),ink,5),'translate(-57 -50)'),x,y,z,a);
    const pad=(x,y,z=1,a=0)=>cast(dot(0,0,8,k.feet||milk)+plain(paw(0,1,.54,'#ff808a')),x,y,z,a);
    const tail=roll?'M53 71Q75 77 74 57':'M48 70Q74 78 71 51';
    let s=line(tail,ink,11)+line(tail,k.tailColor||k.fur,5.5);
    if(guest==='selancar')s=cast(outlined(beachProp(guest,false),ink,5),8,12,.5)+s;
    if(guest==='pelampung'){
      const ring='M13 67C-1 34 71 25 69 59';
      s=line(ring,ink,15)+line(ring,coral,10)+line('M7 52l9 3M54 37l-3 9',milk,5)+s;
    }
    if(type==='pendaki')s=cast(snowPack(),roll?40:49,32,.54)+s;
    if(roll){
      s+=pad(56,43,.89,-10)+path('M14 65C12 41 62 38 69 59Q76 80 43 78Q13 80 14 65Z',coat)+
        flat('M31 67Q39 45 59 54Q74 72 49 74Q30 76 31 67',milk)+
        faceAt(28,47,base==='sphynx'||type==='selimut' ? .41 : .47,-12)+pad(39,65,.84,18)+pad(65,51,1,23)+pad(61,71,.86,30);
    }else{
      s+=path('M16 68Q17 43 37 44Q61 41 64 68Q66 78 40 78T16 68Z',coat)+
        flat('M27 73Q28 47 40 52Q53 48 54 73Z',milk)+faceAt(39,44,base==='sphynx'||type==='penyelam'||type==='selimut'||base==='astro' ? .51 : .56,-6)+
        dot(30,61,5,k.feet||milk)+dot(49,60,5,k.feet||milk)+pad(19,71,1,-22)+pad(60,71,1,22);
      const orbit=line('M8 16Q4 8 32 8M45 8Q76 8 72 15','#bf732f',2)+
        [9,39,71].map((x,i)=>cast(group(path('M0-7L2-3L7-2L4 2L5 6L0 4L-5 6L-4 1L-7-2L-2-3Z',gold)+'<animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="5s" repeatCount="indefinite"/>',''),x,i===1?8:14,.88,i*18)).join('');
      s+=anim(outlined(orbit,ink,1.8),'spark');
    }
    return svg('kitten',80,84,shade('M5 77q35-7 70 0-35 10-70 0')+outlined(s,ink,2.8),'xMidYMax meet');
  }
  function kittenSnow(type,trick=''){
    if(!Object.hasOwn(snowCats,type))type='pemainski';
    const k=breeds[snowCats[type]],chase=trick==='kejar';
    if(trick==='guling'||trick==='jatuh')return kittenFloor(type,trick==='guling');
    const head=snowHead(type,'ok');
    const tail='M47 68Q69 77 68 57';
    let s=(chase?'':line(tail,ink,12)+line(tail,k.tailColor||k.fur,7))+
      path('M21 67Q18 42 40 42Q61 42 59 67Q59 78 40 78T21 67Z',k.fur)+flat('M29 66Q40 44 51 66Q48 77 40 76T29 66',milk);
    if(type==='pendaki')s=cast(snowPack(),47,28,.63)+s;
    s+=dot(30,72,6,k.feet)+dot(49,72,6,k.feet);
    s+=cast(outlined(head,ink,4),5,3,.61);
    if(type==='pemainski')s+=cast(skis(),6,6,.58);
    if(type==='pendaki')s+=cast(hikingPole(),chase?15:69,35,.63)+dot(chase?12:65,57,5,milk);
    if(type==='pemandian')s+=cast(outlined(treasures.bebek(),ink,4),chase?9:49,48,.62);
    if(type==='selimut')s=cast(outlined(snowWrap(head,false),ink,4),4,2,.63);
    if(chase)s=cast(s,17,2,.81,16)+line('M9 27q-5 12-2 22M16 30q-5 8-4 14',plum,2.5)+
      line('M50 70Q79 71 72 43Q68 34 62 42',ink,12)+line('M50 70Q79 71 72 43Q68 34 62 42',k.tailColor||k.fur,7);
    return svg('kitten',80,84,shade('M5 77q35-7 70 0-35 9-70 0')+outlined(s,ink,2.4),'xMidYMax meet');
  }

  const beachFloor=id=>id==='p1'?1:id==='p2'?2:id==='p3'?3:0;
  const lagoon='#12575b', foam='#40d5bc', sand='#ffe2a3';
  function bamboo(f,w,paint){
    const [,panel,trim,deep]=wallColors[paint]||paints[f];
    return shell(f,w,paint)+
      group(repeat(Math.floor(w/12),i=>move(line('M0 8V62M0 68V88M0 31h4',deep,1)+line('M2 10V59',milk,2),
        'translate('+(i*12+4)+' '+(i%2?0:1)+')')), 'opacity=".23"')+
      repeat(2,i=>move(outlined(box(0,3,7,91,2,paint?trim:'#eba859')+box(-1,22,9,4,1,panel)+box(-1,73,9,4,1,panel),wood,1.4)+
        line('M2 29V69',sand,1.5),'translate('+(i?w-8:1)+' 0)'));
  }
  function seaWindow(f){
    const curtain=[null,foam,'#f57f62','#5bafc5'][f];
    return outlined(box(11,15,128,44,4,milk),wood,2)+box(14,18,122,38,2,'#91e2f4')+
      dot(96,31,9,'#fff5ae')+anim(box(14,18,122,38,2,'#434579')+path('M99 22A7 7 0 1 0 103 33Q93 32 99 22',milk)+dot(46,25,1.5,milk)+dot(115,27,1,milk),'lit')+
      path('M14 38H136V56H14Z','#24babb')+anim(box(14,38,122,18,0,'#284976'),'lit')+
      line('M21 43h16m15 6h9m25-7h19m-14 5h9m15 4h15',milk,1.6)+
      path('M41 39V23L30 37H40M33 40h18l-4 4H36Z',milk)+path('M43 27l8 10h-8Z',coral)+
      line('M74 17V56',wood,4)+line('M74 17V56',sand,2)+
      repeat(2,i=>move(outlined(path('M10 15H41Q35 36 19 44L24 57H10Z',curtain)+box(10,42,11,4,2,gold),wood,1.6)+
        line('M16 37Q24 30 26 20',milk,1.2),i?'translate(150 0) scale(-1 1)':'translate(0 0)'))+
      outlined(box(8,56,134,5,2,sand),wood,1.6);
  }
  function beachFacility(id,l){
    const f=beachFloor(id),edge=s=>outlined(s,rim,1.9);
    let s=bamboo(f,86)+move(seaWindow(f),'translate(0 18) scale(.57 .82)')+
      edge(box(3,25,80,8,2,'#c97d46'))+repeat(8,i=>move(edge(path('M0 0h10v9q-5 7-10 0Z',i%2?milk:[null,lagoon,coral,'#359bb9'][f])),'translate('+(3+i*10)+' 30)'))+
      shade('M4 103q39-10 78 0-39 10-78 0',.25);
    if(f===1)s+=pot(14,96,.85)+edge(box(22,73,56,30,4,lagoon)+box(19,68,62,7,2,'#ffb95e')+
      path('M40 67q0-15 11-15t11 15Z',gold)+dot(51,51,2,gold))+line('M37 68h28',wood,3)+paw(50,89,.68,milk)+glow(52,60,4);
    if(f===2){
      const nut=edge(path('M-9-14Q-13 0 0 0T9-14Z','#a9cc5b')+path('M-9-14q9-8 18 0q-9 5-18 0Z',milk))+
        line('M0-15l3-9h5',coral,2)+line('M-6-10l2 5',milk,2);
      s+=edge(box(8,75,70,28,2,'#eb9753'))+line(repeat(7,i=>'M'+(13+i*10)+' 79v20'),sand,6)+
        edge(box(6,71,74,6,2,milk))+repeat(l,i=>move(nut,'translate('+(43+(i-(l-1)/2)*21)+' 71)'))+
        move(outlined(treasures.bintang(),rim,2.6),'translate(32 78) scale(.46)');
      if(l===3)s+=line('M62 61l-6-13',wood,1.5)+edge(path('M45 54q5-17 21-9Z',coral));
    }
    if(f===3){
      if(l>1)s+=line('M17 87V62q0-9 8-6M32 87V62q0-9 8-6M17 68h15M17 75h15',wood,5)+
        line('M17 87V62q0-9 8-6M32 87V62q0-9 8-6M17 68h15M17 75h15',milk,2.6);
      s+=edge(path('M6 83V93C6 110 80 110 80 93V83Z',foam)+path('M6 83C6 65 80 65 80 83S6 101 6 83Z',milk)+
        path('M11 84C11 71 75 71 75 84S11 97 11 84Z','#33c3df'))+
        line('M17 85q6 3 12 0t12 0M41 90h12',milk,2);
      if(l===3)s+=move(outlined(treasures.bebek(),rim,2.6),'translate(43 55) scale(.65)')+plain(dot(37,60,3,milk)+dot(44,55,2,milk));
    }
    if(f>1)s+=repeat(3,i=>dot(34+i*9,114,2.6,i<l?lagoon:milk));
    return svg('facility',86,120,s,'xMidYMax slice',' data-floor="'+id+'" data-level="'+l+'"');
  }

  const snowFloor=id=>id==='g1'?1:id==='g2'?2:id==='g3'?3:0;
  const chalet=[null,['#ffd499','#dd9662','#ae5a3c','#743f41'],['#ffe4ad','#e69e79','#bb5761','#783744'],
    ['#ffdbb4','#b5b3cc','#8a668d','#544567']];
  function logs(f,w,paint){
    const [wall,panel,trim,deep]=wallColors[paint]||chalet[f];
    return shell(f,w,paint)+(paint?'':box(0,4,w,60,0,wall)+box(0,64,w,30,0,panel)+
      line('M0 65h'+w+'M0 91h'+w,trim,6)+box(0,0,w,5,0,deep)+box(0,117,w,3,0,deep))+
      group(repeat(6,i=>cast(line('M0 0h'+w,deep,1.6)+line('M0 2h'+w,milk,2.5)+
        line('M'+(i%2?16:w-32)+' 8q4-2 14 0',deep,1.3),0,7+14*i)),'opacity="'+(paint?.15:.29)+'"')+
      repeat(2,i=>cast(outlined(box(-5,1,10,93,3,trim)+box(-5,82,10,12,1,deep),wood,1.6)+
        line('M-2 7v69','#ffc288',1.6)+dot(0,87,2,gold),i?w-6:6,0));
  }
  function snowWindow(f){
    const accent=chalet[f][2];
    return outlined(box(15,15,103,45,3,cedar),wood,2)+box(18,18,97,39,1,'#95d9f6')+
      dot(90,30,8,'#fff2b5')+anim(box(18,18,97,39,1,'#434579')+dot(91,29,7,milk),'lit')+
      path('M18 49L42 24L59 44L79 31L106 51L115 46V57H18Z','#819ac4')+
      path('M30 37L42 24L54 38L45 34L42 39L38 34ZM65 41L79 31L94 42L81 39L77 43L73 39Z',frost)+
      path('M18 50Q35 42 60 51T115 45V57H18Z',frost)+cast(fir(),32,30,.36)+cast(fir(),102,33,.32)+
      repeat(12,i=>dot(21+i*31%90,21+i*13%24,i%2?1:1.5,frost))+
      line('M65 17v40M18 40h97',wood,3)+line('M65 17v40M18 40h97','#ffcf89',1.5)+
      outlined(box(12,56,109,6,2,'#f5a964')+path('M14 15H119L114 26L105 22L97 27L88 22L80 27L71 22L63 27L54 22L45 27L36 22L27 27L18 23Z',accent),wood,1.7)+
      line('M19 18h95',milk,1.8);
  }
  function snowFacility(id,l){
    const f=snowFloor(id),edge=s=>outlined(s,rim,2);
    const steam=anim(line('M31 60c6-7-6-10 1-17M43 57c7-7-6-12 1-21M55 60c6-7-6-10 1-17',frost,3.4),'steam');
    let s=logs(f,86)+shade('M4 104q39-10 78 0-39 10-78 0',.26);
    if(f===1){
      s+=edge(box(7,39,47,61,3,'#ac5e54')+box(4,35,53,7,2,'#ffb661'))+
        line('M9 52h43M21 43v9m17-9v9M9 65h43M8 78h43M8 90h43','#e39670',2)+
        edge(path('M12 96V70a18 18 0 0 1 36 0V96Z','#4c2c42')+box(5,95,53,7,2,cedar))+
        dot(30,78,21,'#ff8a283d')+path('M16 83Q12 75 22 66L24 74Q31 68 29 56Q41 64 38 75L43 70Q49 88 32 92Q20 93 16 83Z','#ff6144')+
        path('M22 83Q30 78 29 70Q43 86 29 91Q22 91 22 83Z',sun)+glow(29,81,6)+
        edge(box(14,88,30,6,3,cedar)+box(40,80,40,27,3,plum)+box(36,76,47,7,2,'#ffce79')+
          path('M47 74a12 12 0 0 1 24 0Z',gold)+dot(59,60,2.5,gold))+line('M45 75h28',wood,3)+line('M51 70l3-4',milk,2.5)+paw(60,95,.8,milk);
      if(l>1)s+=cast(edge(path('M-3 0v10h5M-3 6h4','none')+dot(-3,-4,4,gold)),72,44);
      if(l===3)s+=cast(fir(),12,16,.34);
    }else if(f===2){
      s+=edge(box(8,35,70,6,2,cedar)+box(12,81,62,26,4,milk)+box(17,89,31,14,3,'#574355')+
        box(8,79,70,7,2,'#756485')+box(13,62,60,7,3,wood)+path('M20 60H66Q66 80 55 80H31Q20 80 20 60Z',coral)+
        path('M19 60C19 52 67 52 67 60S19 68 19 60Z',gold))+
        line('M24 95h17M26 70q1 5 7 5',milk,2.5)+paw(46,73,.46,milk)+
        repeat(l,i=>dot(53+i*6,95,2.8,coral)+dot(30+11*i,59,3,i%2?milk:'#6a9e53'))+
        line('M56 60l15-16',wood,4)+steam;
      if(l>1)s+=edge(box(11,45,9,13,3,'#88cea7')+box(12,42,7,4,1,gold));
      if(l===3)s+=cast(outlined(treasures.jamur(),rim,3),60,61,.48);
    }else{
      const stone=(x,y,k,c)=>cast(edge(path('M-10 3Q-11-8-2-8Q9-9 10 1Q11 7 0 7Q-10 8-10 3Z',c))+
        line('M-6-2q2-3 7-3','#e2dae2',2),x,y,k);
      s+=cast(snowWindow(f),-1,20,.66)+
        edge(path('M5 84C5 59 81 59 81 84V95C81 108 5 110 5 95Z','#665977'))+
        repeat(5,i=>stone(13+i*15,77-(2-Math.abs(i-2))*3,.9,i%2?'#9789a2':'#ac9db0'))+
        path('M9 85C9 71 77 71 77 85S9 99 9 85Z','#47cacf')+
        line('M16 83q5 3 11 0t11 0M43 89h11m6-5h9',frost,2)+
        repeat(5,i=>stone(13+i*15,91+(2-Math.abs(i-2))*4,1,i%2?'#ae99a8':'#90869e'))+
        cast(steam,0,15);
      if(l>1)s+=edge(path('M9 77V56H28V63H17V77Z','#e7ae58'))+line('M26 64Q31 68 29 80','#b3fbff',4);
      if(l===3)s+=cast(outlined(treasures.bebek(),rim,3),45,58,.57);
    }
    if(f>1)s+=repeat(3,i=>dot(34+i*9,114,2.6,i<l?plum:milk));
    return svg('facility',86,120,s,'xMidYMax slice',' data-floor="'+id+'" data-level="'+l+'"');
  }

  function beachRoof(name){
    const edge=s=>outlined(s,rim,2.6);
    let s=edge(box(6,76,358,33,3,lagoon)+box(1,103,368,8,2,'#efa252')+
      path('M5 84L64 13H306L365 84Z','#b66439'));
    for(let j=2;j>=0;j--){
      const n=18+j*3,w=(240+52*j)/n;
      s+=repeat(n,i=>{
        const x=65-26*j+w*i,dx=(2*i/n-1)*25;
        return move(outlined(path('M0 0h'+w+'l'+(dx+3)+' 26q-'+(w/2+2)+' 10 -'+(w+3)+' 0Z',
          ['#ffbc4e','#ef9642','#ffcf69'][(i+j)%3]),'#864133',1.5)+line('M6 5l'+(dx*.6)+' 16',sand,1.5),
          'translate('+x+' '+(13+j*23)+')');
      });
    }
    s+=edge(box(56,8,258,11,5,'#d78343')+box(77,28,216,47,11,'#b46439')+box(80,25,210,45,9,lagoon))+
      outlined(box(85,30,200,35,6,'none'),gold,2)+
      (name?hotelName(name,true):'<text x="185" y="56" text-anchor="middle" font-family="Bungee,Arial Black,sans-serif" font-weight="900" font-size="22" textLength="185" lengthAdjust="spacingAndGlyphs" fill="'+milk+'">CABANG PANTAI</text>')+
      repeat(2,i=>move(line('M0 81Q77 114 154 81',ink,2.5)+
        repeat(7,j=>{const x=17+20*j,y=85+66*x/154*(1-x/154);
          return edge(dot(x,y,4,[gold,coral,foam][j%3]))+glow(x,y,3.6);}),
        'translate('+(31+154*i)+' 0)'))+
      repeat(2,i=>move(edge(box(-10,82,20,25,9,coral))+box(-5,85,10,18,5,gold)+glow(0,94,6),'translate('+(i?339:31)+' 0)'));
    return svg('roof',370,112,s,'xMidYMax meet');
  }
  function palm(){
    return outlined(path('M-7 208Q-10 91 0 0Q13 69 12 208Z','#d68a50')+
      repeat(9,i=>line('M-3 '+(24+i*21)+'l10 3',wood,2))+
      [-112,-64,-16,32,79,127].map((r,i)=>move(path('M0 0Q-19-45 19-78Q15-62 21-51L12-49L22-44Q23-19 0 0Z',i%2?'#6fca62':'#2da778')+
        line('M0 0Q11-19 11-41',lagoon,1.5),'rotate('+r+')')).join('')+
      dot(-9,4,10,'#b15e3b')+dot(6,-4,10,'#964b37')+dot(5,12,10,'#c07745'),wood,2);
  }
  function beachSky(){
    const weather=' class="art-weather"';
    const coast='M0 148Q38 107 69 139Q96 121 142 149L258 149Q342 108 390 132V520H0Z';
    return svg('sky',390,520,box(0,0,390,520,0,'var(--sky)',weather)+
      path('M0 99Q160 64 390 103V520H0Z','var(--haze)',weather)+
      anim(anim(dot(306,48,35,'#fff5aa',' opacity=".38"')+dot(306,48,26,'var(--sun)',weather),'sun')+
        line('M91 49q6-6 13 1 4-8 12-6M123 37q4-4 9 1 3-6 8-5',lagoon,2.2),'day')+
      anim(repeat(30,i=>dot(7+i*79%377,5+i*39%88,i%4?1:1.7,milk))+dot(306,48,34,milk,' opacity=".16"')+
        dot(306,48,23,'#fff3b3'),'lit')+
      path(coast,'#5fb4a1')+
      box(0,149,390,371,0,'#24babb')+line('M0 149H390',milk,2)+
      path('M0 233Q75 199 198 226T390 216V520H0Z','#57d6c6')+
      repeat(42,i=>line('M'+((i*83+i*i*19)%400-10)+' '+(156+i*37%351)+'q7 3 14 0t14 0','#bdf8e5',2))+
      repeat(9,i=>line('M'+(287+i*7%23)+' '+(155+i*7)+'h'+(12+i*11%31),'#ffecaa',2.5))+
      anim(path(coast,'var(--town)',weather),'dusk')+
      move(palm(),'translate(10 132) scale(.88 1.88)')+move(palm(),'translate(380 156) scale(-.89 1.76)')+

      anim(line('M301 157h22m-32 7h17m-3 8h12m-28 8h18','#ffe6a7',2),'lit'),'xMidYMin slice');
  }
  function beachStreet(){
    return svg('street',390,76,box(0,0,390,76,0,sand)+repeat(78,i=>dot(i*71%390,i*13%58,1+i%2*.4,'#e8af6d'))+
      path('M0 56Q32 48 62 55T151 54Q192 49 244 54T334 55Q366 51 390 52V108H0Z','var(--surf,'+foam+')',' stroke="'+milk+'" stroke-width="3"')+
      group(repeat(3,i=>move(outlined(treasures.bintang(),rim,2.6),'translate('+[15,122,239][i]+' '+[10,29,6][i]+') scale(.3)')),'opacity=".42"')+
      line('M15 66h43m30-4h18m52 6h33m55-5h12m70 5h40',milk,2)+box(0,0,390,108,0,'var(--town,transparent)',' class="art-weather" style="opacity:var(--tint,0)"'),'none');
  }
  function fir(){
    return line('M0 42V70',wood,7)+repeat(3,i=>cast(outlined(path('M0 0L-24 36Q0 46 24 36Z','#387676')+
      path('M0 0L-20 27Q-15 33-8 28Q0 37 7 28Q15 33 20 27Z',frost),'#395270',1.7)+
      path('M1 6L16 26L7 24L3 27Z','#c2e1f5'),0,22-i*11,1-i*.17));
  }
  function peaks(tint=false){
    const peak=(x,y,k,c)=>cast(path('M-128 126L-10 7Q0-5 10 7L135 126Z',tint?'var(--town)':c,tint?' class="art-weather"':'')+(tint?'':
      path('M0 4L135 126H23L42 101L10 69L15 47Z','#6b7fb1')+
      path('M-54 51L-10 7Q0-5 10 7L59 54L31 46L27 60L8 40L-7 54L-18 40L-33 55L-33 44Z',frost)+
      path('M0 4L53 50L29 42L26 52L8 36Z','#c7ddf9')),x,y,k);
    const range=peak(160,50,.91,'#a1afd3')+peak(360,64,.8,'#aaa1cb')+peak(62,38,1.09,'#8c99c2')+
      peak(240,24,1.22,'#9098ca');
    const hill='M0 131Q84 115 173 149Q294 91 390 118V520H0Z';
    if(tint)return range+path(hill,'var(--town)',' class="art-weather"');
    return range+path(hill,'#b9dbed')+
      repeat(14,i=>cast(fir(),i*30,103+i*13%29,.54+i%4*.14))+
      path('M0 148Q82 179 186 155T390 148V520H0Z','#e3f4ff');
  }
  function snowSky(){
    const weather=' class="art-weather"';
    return svg('sky',390,520,box(0,0,390,520,0,'var(--sky)',weather)+
      path('M0 92Q133 44 390 81V520H0Z','var(--haze)',weather)+
      anim(anim(dot(319,40,34,'#fff4bc66')+dot(319,40,24,'var(--sun)',weather),'sun'),'day')+
      anim(cast(moon,319,40,1.85)+repeat(21,i=>star(9+i*73%382,8+i*19%61,i%2?.4:.72)),'lit')+
      peaks()+path('M0 260Q93 216 196 255T390 232V520H0Z','#bed9ed')+
      repeat(6,i=>cast(fir(),[28,348,11,379,30,366][i],[140,143,211,247,327,359][i],1.45+i%3*.53))+
      path('M0 432Q80 397 206 435T390 429V520H0Z',frost)+
      anim(peaks(true),'dusk')+
      repeat(67,i=>dot((i*89+9)%390,(i*i*17+37*i+5)%507,i%3?1.65:2.6,frost,' opacity=".77"')),'xMidYMin slice');
  }
  function snowStreet(){
    const fence=outlined(box(-3,15,113,10,2,cedar)+box(-3,34,113,8,2,'#9a503b')+
      repeat(3,i=>cast(box(-7,9,14,40,3,'#dd9054')+path('M-10 12Q-12 3-5 4Q1-1 9 6Q14 16 4 14L0 18L-4 13Z',frost)+
        plain(dot(0,23,2,wood)+dot(0,38,2,wood)),10+45*i,0)),wood,2.3)+
      path('M-2 45Q16 38 30 46Q52 35 74 45Q98 39 115 47L117 59H0Z',frost);
    return svg('street',390,76,box(0,0,390,76,0,'#d0e9fc')+
      path('M0 18Q63 8 117 21Q209 29 272 16Q329 4 390 17V76H0Z',frost)+
      fence+move(fence,'translate(390 0) scale(-1 1)')+
      repeat(6,i=>cast(paw(0,0,.61,'#91b6d5'),47+18*i,65-i*8+(i%2?-6:5),1,55))+
      repeat(4,i=>cast(paw(0,0,.55,'#91b6d5'),258+i*17,35+i*8+(i%2?-5:4),1,127))+
      line('M8 59h20m74 5h23m207-9h27m-8 9h25','#c9e4f8',3)+
      anim(box(0,0,390,76,0,'var(--town,transparent)',' class="art-weather"'),'dusk'),'none');
  }
  function snowRoof(name){
    const edge=s=>outlined(s,rim,2.6);
    const lantern=edge(box(-11,-14,22,27,7,'#ed7351')+box(-12,-16,24,6,2,wood)+box(-9,11,18,5,2,wood))+
      box(-6,-8,12,16,4,sun)+glow(0,0,6);
    return svg('roof',370,112,edge(box(6,73,358,37,2,cedar)+box(2,102,366,8,2,'#eea059')+
      box(291,13,28,48,1,'#b35d4f')+box(287,9,36,11,3,wood)+
      path('M286 12Q284 3 296 5Q302 0 312 5Q327 3 325 13L316 12L311 17L305 12Z',frost)+
      path('M3 82L72 22H298L367 82Z',plum))+
      repeat(14,i=>line('M'+(80+i*16)+' 29L'+(24+i*25)+' 79','#995b81',6))+
      edge(box(3,76,364,11,4,'#87454b')+
        path('M4 72L64 20Q71 14 94 16Q120 9 142 16Q165 8 188 14Q224 8 244 16Q291 10 304 20L366 73Q374 84 355 81Q342 89 333 79Q325 78 322 70L300 56L282 44H86L49 70Q46 82 35 78Q21 91 15 81Q-2 86 4 72Z',frost))+
      path('M10 76L66 28L48 52L52 51L36 70Q31 78 25 73Z M292 24L359 76L342 73L331 63L331 68Z','#bdd8f1')+
      repeat(2,i=>move(edge(path('M51 76L55 97L60 76M65 75L68 89L72 75','#ccf3ff'))+
        cast(lantern,31,90)+line('M66 94h49m10 0h14',wood,3),i?'translate(370 0) scale(-1 1)':'translate(0 0)'))+
      edge(box(68,40,234,51,9,wood)+box(68,35,234,51,9,plum))+
      outlined(box(74,41,222,39,6,'none'),sun,2)+
      edge(path('M65 39Q67 25 88 29Q113 22 138 29L151 8L166 20Q185 14 204 20L219 8L231 29Q248 22 275 28Q305 24 305 39Q295 45 282 39Q271 47 260 39H214Q185 56 156 39H109Q101 48 93 39Q82 44 65 39Z',frost))+
      path('M151 26l2-11 9 9ZM209 24l8-9 2 11Z',rose)+dot(171,31,3,ink)+dot(199,31,3,ink)+
      line('M178 35q3 5 7 0q4 5 7 0M159 32l-7-2m7 6-7 1m59-5 7-2m-7 6 7 1',ink,2)+dot(185,32,2.5,coral)+
      (name?hotelName(name,'gunung'):'<text x="185" y="72" text-anchor="middle" font-family="Bungee,Arial Black,sans-serif" font-weight="900" font-size="22" textLength="205" lengthAdjust="spacingAndGlyphs" fill="'+milk+'">CABANG GUNUNG</text>')+
      paw(185,96,.55,sun)+repeat(2,i=>star(i?204:166,96,.86)),'xMidYMax meet');
  }
  function snowLot(){
    const rails='M9 2v91M95 2v91M265 2v91M351 2v91M8 84L95 13M265 13l86 71M6 13H354M6 84H354';
    return svg('lot',360,94,box(5,0,350,94,0,'#f9d6ac',' opacity=".86"')+
      line(rails,wood,11)+line(rails,cedar,7)+line('M6 9h348M7 81h53m220 0h74',frost,5)+
      repeat(4,i=>cast(outlined(box(-7,-6,14,12,2,plum),rim,1.8)+dot(0,0,2,gold),[9,95,265,351][i],13))+
      cast(fir(),322,17,1.02)+cast(outlined(treasures.boneka(),ink,2.6),16,38,.98),'none');
  }
  function snowBranch(name){
    return svg('branch',352,135,box(0,0,352,135,0,'#99dafa')+dot(287,26,19,sun)+cast(peaks(),0,-9,.91)+
      cast(fir(),26,42,1.43)+cast(fir(),324,53,1.35)+
      cast(repeat(2,i=>cast(outlined(box(-3,0,156,124,1,cedar),rim,4)+
        room(2,'g3').replace('<svg ','<svg width="150" height="120" ')+actor(i?'pemandian':'selimut',38,17,.64,'happy'),17+i*156,103))+
        snowRoof(name).replace('<svg ','<svg width="370" height="112" '),60,2,.63),'xMidYMid slice');
  }

  function branch(id,name){
    if(id==='gunung')return snowBranch(name);
    const beach=id==='pantai';
    const inner=art=>art.slice(art.indexOf('>')+1,-6);
    const pool=outlined(path('M7 69V78C7 106 143 106 143 78V69Z',foam)+
      path('M7 69C7 40 143 40 143 69S7 98 7 69Z',milk)+
      path('M15 69C15 49 135 49 135 69S15 89 15 69Z','#33c3df'),rim,3);
    const backdrop=beach?dot(292,34,23,'#fff6ba')+box(0,76,352,60,0,'#24babb')+
      move(palm(),'translate(28 54) scale(.68)')+move(palm(),'translate(325 74) scale(-.54 .65)'):
      repeat(10,i=>move(box(0,0,32,110,0,i%2?'#649aad':'#7eb3bf')+repeat(4,j=>line('M8 '+(10+j*18)+'v7m14-7v7',milk,7)),
        'translate('+(i*36)+' '+(57+i*31%46)+')'));
    return svg('branch',352,135,box(0,0,352,135,0,beach?'#91e2f4':'#a6e2e1')+backdrop+
      move(repeat(2,i=>move(outlined(box(-3,0,156,124,1,'#ec9654'),rim,4)+
        room(beach?2:3,beach?'p3':1).replace('<svg ','<svg width="150" height="120" ')+
        move(cat(i?'persia':beach?'oren':'telon',{still:true,mood:'happy'}).replace('<svg ','<svg width="120" height="124" '),'translate(44 10) scale(.52)'),
        'translate('+(17+i*156)+' 103)'))+roof(beach?'pantai':'kota',name).replace('<svg ','<svg width="370" height="112" '),
        'translate(60 2) scale(.63)'),'xMidYMid slice');
  }

  // Kode yang sudah dinormalisasi juga dipakai sebagai kunci animasi.
  const options=[
    'bulat lancip lebat lipat','oranye putih abu hitam cokelat krem biru pink',
    'polos loreng bercak sepatu topeng','merah kuning hijau pita syal'
  ].map(s=>s.split(' '));
  // Aksesori ikut gerak kepala. Bagian belakang tetap di bawah badan dan ekor.
  const outfits='pita topi kacamata jashujan koki bajak sweter sayap helm jas jubah mahkota piyama lebah dino hiu fotografer turis penyihir bebek detektif awan kembang'.split(' ');
  function dressHead(id,head){
    const red='#fa4777', navy='#393552';
    switch(id){
      case 'kembang':return head+path('M39 29L60 7L75 30Q60 35 39 29Z','#303e84')+
        flat('M44 27L59 12L52 28Z','#5669be')+
        flat('M58 13L60 17L65 18L61 21L62 26L58 23L53 25L54 21L51 18L56 17Z',gold)+
        plain(dot(48,25,1.6,milk)+dot(67,25,1.5,milk))+
        path('M38 27Q56 31 75 27Q81 29 76 34Q57 39 38 34Q33 31 38 27Z',gold)+
        line('M44 31h6',milk,2)+
        line('M60 8Q68 1 73 9M60 8Q54 1 49 7',ink,5)+line('M60 8Q68 1 73 9M60 8Q54 1 49 7',coral,2.6)+
        dot(60,8,5.5,gold)+plain(dot(59,6,1.8,milk));
      case 'pita':return head+move(path('M53 18Q19-10 23 16Q20 43 53 27Q87 46 84 20Q86-6 53 18Z',red)+
        line('M37 18l12 4m10 0 11-4','#ac2355',4)+dot(54,22,9,gold)+plain(dot(51,19,3,milk)),'translate(0 4) rotate(8 54 22)');
      case 'topi':return head+path('M25 29Q27 2 56 3Q85 2 88 29Z','#ffdc78')+
        path('M27 18Q56 13 86 18L88 29H25Z',coral)+path('M6 33C8 21 106 21 108 33Q107 41 57 36Q6 41 6 33Z','#ffca59')+
        line('M18 32l3-2m9 1 3-2m48 0 3 2m9-1 3 2','#b26830',2.5);
      case 'kacamata':{
        const frames=dot(40,51,14,'none')+dot(74,51,14,'none')+path('M54 50q3-4 6 0M26 49l-10-4M88 49l10-4','none');
        return head+outlined(frames,'#ffde88',6)+outlined(frames,ink,3.3)+line('M30 48l4-5m30 5 4-5','#fff',3);
      }
      case 'jashujan':return path('M10 76Q-1 57 11 25Q9 0 34 12Q57 3 80 12Q105 0 103 26Q115 58 104 76Q57 98 10 76Z','#ffca20')+
        move(head,'translate(8 12) scale(.86)')+path('M8 40Q14 2 57 4Q100 2 106 40Q57 23 8 40Z','#ffdb31')+
        line('M25 24q8-10 21-11',milk,5)+flat('M50 23l7-6 7 6-7 5Z','#ff842e')+plain(dot(41,21,3,ink)+dot(73,21,3,ink));
      case 'koki':return head+path('M32 32L30 26C5 26 17-2 36 10Q42 2 50 6Q65-4 75 10C97 0 107 27 84 26L82 32Z','#fff')+
        line('M43 16l2 10m24-10-2 10','#c2cbe0',4)+box(31,25,52,10,3,'#ffe9d2');
      case 'bajak':return head+line('M25 31L77 51L96 38',ink,4)+path('M62 45Q75 40 86 46Q87 65 73 62Q61 61 62 45Z',navy)+
        path('M15 33L7 14Q25 24 35 12Q57-7 79 12Q89 24 107 14L99 33Q57 26 15 33Z',navy)+
        line('M17 26Q57 19 97 26',gold,4)+plain(dot(57,16,9,milk)+box(51,19,12,8,2,milk)+dot(53,16,2.5,ink)+dot(61,16,2.5,ink));
      case 'helm':return path('M3 49C3-13 110-13 111 49C111 109 3 109 3 49Z','#b0f3ff')+
        move(head,'translate(10 10) scale(.82)')+path('M3 49C3-13 110-13 111 49C111 109 3 109 3 49Z','#d2fcff',' fill-opacity=".12"')+
        box(2,42,11,23,5,'#658bc1')+box(101,42,11,23,5,'#658bc1')+line('M20 28Q27 17 42 14M94 72l4-6','#fff',6);
      case 'jas':return head+path('M35 31L30 4Q57 1 84 4L79 31Z',navy)+path('M34 19H80L79 30H35Z',coral)+
        box(21,27,72,9,5,navy)+line('M40 9l1 5','#918ab2',4);
      case 'mahkota':return head+path('M30 33L24 7L44 19L57 3L70 19L90 7L84 33Z',gold)+
        box(29,27,56,8,4,'#ffad29')+path('M57 14l8 10-8 9-8-9Z',red)+plain(dot(37,23,3,milk)+dot(77,23,3,milk));
      case 'piyama':return head+path('M21 31Q31-3 68 5Q95 7 104 33L80 24L71 30Z','#8974ef')+
        line('M36 20Q43 10 53 10M65 10l8 11','#c8baff',6)+path('M19 26Q46 17 81 23L82 34Q49 28 20 37Z',milk)+
        dot(102,34,10,milk)+plain(star(49,17,1.55));
      case 'lebah':return head+path('M23 36Q30 13 57 14Q85 14 91 36Q57 27 23 36Z','#ffda37')+
        flat('M45 17Q57 13 69 17L66 31H48Z',navy)+line('M45 23L35 10M69 23L79 10',ink,5)+
        dot(34,10,7,gold)+dot(80,10,7,gold)+plain(dot(32,8,2.3,milk)+dot(78,8,2.3,milk));
      case 'fotografer':return head+line('M48 11l-3-6',ink,7)+
        path('M31 21L81 24L79 34Q55 28 30 32Z','#a32647')+
        path('M30 28C14 20 33 6 49 7C72 6 92 19 81 28Q52 21 30 28Z','#f34352')+
        line('M34 19q5-4 13-5','#ff9990',4)+dot(71,22,4,gold);
      case 'turis':return head+path('M30 27Q30 5 57 5T84 27Z','#ffe4a9')+
        line('M53 10l-2 9m10-9 2 9','#ce995d',2.6)+dot(57,6,4,'#b77948')+
        path('M31 18Q57 14 83 18L85 27H29Z','#209c89')+
        path('M18 30Q57 17 96 30Q106 40 83 36Q57 31 31 36Q8 40 18 30Z','#ffedbd');
      case 'penyihir':return move(head,'translate(0 10) scale(1 .88)')+
        path('M30 33Q49 2 71 3L64 13L83 33Z','#313270')+
        path('M38 23L74 20L81 29L33 32Z','#a67aff')+
        path('M12 37Q18 31 41 29Q83 24 102 37Q103 43 84 40Q57 35 30 40Q11 43 12 37Z','#474896')+
        plain(star(56,15,1.35)+star(75,33,1)+star(30,35,.85))+dot(57,28,5,gold);
      case 'bebek':return path('M7 68Q1 39 17 22L15 8Q27 7 37 14Q57 7 77 14Q87 7 99 8L97 22Q113 39 107 68Q102 89 57 88Q12 89 7 68Z','#ffcf23')+
        flat('M20 13L30 16L21 22ZM94 13L84 16L93 22Z','#ff923b')+
        move(head,'translate(9 14) scale(.84)')+
        path('M10 43Q21 11 46 12Q43 1 57 9Q73-2 66 12Q95 14 104 43Q57 28 10 43Z','#ffdf37')+
        plain(dot(36,26,4.5,ink)+dot(78,26,4.5,ink)+dot(35,25,1.5,'white')+dot(77,25,1.5,'white'))+
        path('M43 35Q57 21 71 35Q70 43 57 42T43 35Z','#ff852c');
      case 'detektif':return head+move(path('M27 28Q30 6 57 6T87 28Z','#ce8853')+
        line('M42 11v15m15-17v16m15-14v15M34 17h46','#824534',5)+
        line('M49 10v14m16-14v14M33 21h48','#ffd697',2)+dot(57,6,4,'#95553a')+
        path('M29 23Q17 22 15 38Q30 41 37 28ZM85 23Q97 22 99 38Q84 41 77 28Z','#9f5d3a')+
        path('M26 30Q57 18 88 30Q82 40 57 35Q32 40 26 30Z','#e3a666'),'translate(8 -2) scale(.86 1)');
      case 'awan':return head+move(path('M33 34C13 37 17 15 32 17Q35 5 47 9C57-3 74 5 74 15C94 9 102 35 82 34Q72 39 63 33Q44 40 33 34Z','#fff')+
        line('M28 28q3 3 9 1m6 1q6 3 13 0m18-1q6 3 11-1','#b5ddff',4)+
        path('M64 8C44 7 46 35 65 30Q73 28 74 20Q58 26 64 8Z',gold,' stroke-width="2.4"'),'translate(12 0) scale(.79 1)');
      case 'dino':case 'hiu':{
        const shark=id==='hiu', skin=shark?'#649bd1':'#55d98a';
        return (shark?path('M41 22Q44 8 67 2L70 22Z',skin):
          path('M12 40L4 22L24 24L20 8L42 15L55 2L69 17L88 9L87 25L107 23L99 43Z','#ff9340'))+
          path('M7 69C-6-5 120-5 107 69Q100 91 57 88Q14 91 7 69Z',skin)+
          move(head,'translate(9 14) scale(.84)')+
          (shark?path('M10 43Q57 20 104 43L94 52L88 40L78 48L72 36L62 45L56 35L47 45L40 36L32 48L24 40L18 52Z','#fff'):
            plain(dot(13,48,3,'#23ac78')+dot(101,48,3,'#23ac78')))+
          path('M8 43Q13 13 57 13Q101 13 106 43Q57 27 8 43Z',skin)+
          plain(dot(32,29,4.5,ink)+dot(82,29,4.5,ink)+dot(31,28,1.4,'#fff')+dot(81,28,1.4,'#fff'))+
          (shark?line('M14 48l-1 6m7-7-1 6m81-5 1 6m-7-7 1 6','#345582',2.8):
            line('M52 27l1 3m9-3-1 3','#14785e',3));
      }
      default:return head;
    }
  }
  function dressBack(id,sleep){
    if(id==='lebah'){
      const wing=path('M32 94C-10 96 0 50 18 66Q30 74 32 94Z','#aaeafa')+line('M12 73l6 8','#fff',5);
      return sleep?move(wing,'translate(150 -17) scale(-1.2 .96)'):wing+move(wing,'translate(119 0) scale(-1 1)');
    }
    if(id==='dino')return path(sleep?'M68 70L78 53L88 65L104 55L105 74L117 76L105 94Z':
      'M35 72L12 79L22 91L6 98L26 109L46 95Z','#ff9340');
    if(id==='hiu')return path(sleep?'M77 69Q83 53 104 49L102 74Z':
      'M35 80Q16 77 5 101L33 99ZM76 80Q96 76 106 101L78 99Z','#649bd1');
    if(id==='sayap'){
      const wing=path('M42 89C-4 133-6 81 15 79C-5 61 2 28 25 45Q43 57 42 89Z','#aa6cfa')+
        path('M34 79Q4 68 10 51Q22 39 34 79Z','#6bf3ef')+path('M33 84Q9 110 10 90Q12 81 33 84Z','#ff92c5')+plain(dot(8,76,3,milk));
      return sleep?move(wing+move(wing,'translate(114 0) scale(-1 1)'),'translate(56 6) scale(.53 .83)'):
        wing+move(wing,'translate(118 0) scale(-1 1)');
    }
    if(id==='jubah'||id==='mahkota'){
      const cape=path('M38 69Q23 79 4 113Q19 109 28 117Q52 106 80 117Q94 110 111 115L76 69Z','#c1264a')+
        line('M17 107l17-20m61 20L80 87',gold,4);
      return sleep?move(cape,'translate(117 4) scale(-.65 .94)'):cape;
    }
    return '';
  }
  function dressBody(id,sleep,torso){
    if(id==='kembang'){
      const bow=path('M0-2Q-17-14-14 0Q-17 13 0 2Q17 13 14 0Q17-14 0-2Z',gold)+
        line('M-9 0h18','#e18724',2.5)+dot(0,0,4.4,'#ffdf73');
      return path(torso,'#303e84')+
        path(sleep?'M79 67L98 69L94 99Z':'M37 76L57 108L77 76Z',milk)+
        line(sleep?'M79 73L92 101L102 79':'M34 83L57 111L80 83','#7289e6',3)+
        plain(sleep?star(105,86,.94)+star(84,77,.7):star(36,98,1)+star(78,98,1)+dot(31,105,1.4,milk)+dot(83,105,1.4,milk))+
        (sleep?cast(bow,92,82,.78,-18):cast(bow,57,91));
    }
    if(id==='fotografer'){
      const camera=box(-16,-10,32,20,4,'#41415c')+flat('M-14-8H14V-3H-14Z',milk)+
        dot(1,0,8,'#85eaff')+plain(dot(1,0,4.8,'#355081')+dot(-1,-2,2,'white')+dot(-11,-5,2,coral));
      return path(torso,'#54c6b7')+line(sleep?'M78 68L95 88L105 73':'M35 77L57 101L79 77',ink,5)+
        (sleep?cast(camera,94,86,.85,-12):cast(camera,57,96));
    }
    if(id==='turis'){
      const bag=box(-15,-10,30,20,4,'#be653c')+box(-11,-7,22,14,2,milk,' stroke-width="2"')+
        line('M-10-6L0 1L10-6','#b44838',2.5);
      return path(torso,'#32bfac')+line(sleep?'M78 67L98 90':'M35 77L76 105','#743e37',7)+
        (sleep?cast(bag,94,86,.9,-13):cast(bag,69,95,1,9));
    }
    if(id==='penyihir')return path(torso,'#7161c7')+
      path(sleep?'M71 67Q108 55 115 94L97 87L80 99Z':'M35 71Q57 84 79 71L96 105Q68 105 57 88Q46 105 18 105Z','#333875')+
      line(sleep?'M83 92L96 82L109 87':'M26 100Q46 97 57 84Q68 97 88 100',gold,3)+
      dot(sleep?96:57,sleep?80:88,6,'#6ceaff');
    if(id==='bebek')return path(torso,'#ffcf23')+
      flat(sleep?'M78 97Q90 73 107 96L98 108H78Z':'M39 111Q36 89 57 89T75 111Z','#fff2aa')+
      line(sleep?'M83 78q16-6 20 6l-13 3':'M31 91q1 9 9 9M83 91q-1 9-9 9','#e68922',4);
    if(id==='detektif'){
      const lens=line('M4 4l10 10',ink,8)+line('M5 5l9 9','#a45637',3)+dot(-2,-2,10,'#97e5f5')+line('M-7-2q0-4 4-5','#fff',3);
      return path(torso,'#d5975b')+path(sleep?'M78 68L100 71L85 99Z':'M33 76L57 109L81 76L87 89L74 88L57 109L40 88L27 89Z','#ffda93')+
        (sleep?cast(lens,93,84,.9):cast(lens,57,96));
    }
    if(id==='awan')return path(torso,'#91dcff')+
      line(sleep?'M76 71Q95 81 108 97':'M34 82Q53 105 83 101','#567fd2',9)+
      line(sleep?'M77 70Q95 79 108 96':'M34 81Q53 104 83 100','#f3fcff',5)+
      plain(sleep?star(98,76,1.4):star(69,90,1.4)+star(37,100,1));
    if(id==='piyama')return path(torso,'#8874ed')+
      line(sleep?'M75 70l6 31M91 69l7 30M105 77l6 16':'M37 83l-6 23M50 84l-2 18M64 84l2 18M77 83l6 23','#d4cbff',7)+
      (sleep?'':dot(57,92,5,gold));
    if(id==='lebah')return path(torso,'#ffda37')+
      line(sleep?'M78 70l5 31M96 72l7 27':'M34 87Q57 95 80 87M31 102Q57 109 83 102','#393552',9);
    if(id==='dino'||id==='hiu')return path(torso,id==='hiu'?'#649bd1':'#55d98a')+
      flat(sleep?'M77 98Q96 77 110 97L101 109H79Z':'M38 111Q34 80 57 81Q80 80 76 111Z',id==='hiu'?'#f3fcff':'#fff19b')+
      (id==='dino'?line(sleep?'M85 97l9-3':'M46 96h22M47 104h20','#f5bb57',3):'');
    const color={sweter:'#159f99',jashujan:'#ffda2d',jas:'#373450',jubah:'#327dde',mahkota:'#ca2845',helm:'#e2f6ff'}[id];
    if(!color)return '';
    const base=path(torso,color);
    if(sleep)return base+({
      sweter:line('M67 82l7 7 8-8 8 8 8-8 8 8',milk,4)+line('M73 96h34','#086575',4),
      jashujan:line('M80 70q19 8 16 31','#ea8c20',5)+dot(100,82,3,milk),
      jas:path('M69 68L99 71L79 97L84 80Z',milk)+dot(89,94,4,gold),
      jubah:path('M65 69Q100 52 114 93L92 85L81 95Z',coral)+line('M79 78l16-6-6 9 12-2',gold,4),
      mahkota:line('M71 70Q89 80 86 101',milk,11)+plain(dot(80,77,2,ink)+dot(86,90,2,ink)),
      helm:box(78,77,25,16,4,'#5886b7')+plain(dot(85,85,3,coral)+dot(95,85,3,gold))
    })[id];
    switch(id){
      case 'sweter':return base+line('M34 83Q57 92 80 83','#075e69',7)+line('M32 94l8 7 8-7 9 7 9-7 8 7 8-7',milk,4);
      case 'jashujan':return base+line('M57 82v24M33 96l10 3m38-3-10 3','#d57a14',4)+dot(61,92,3,milk);
      case 'jas':return base+path('M34 76L57 108L80 76Z',milk)+path('M57 87Q34 69 39 96L57 90Q80 104 75 78Z',coral)+dot(57,88,5,gold);
      case 'jubah':return base+path('M28 75Q57 82 86 75L88 91L57 86L26 91Z',coral)+path('M45 85H71L66 100L57 106L48 100Z',gold)+flat('M57 87h8l-6 7h5l-10 9 2-7h-5Z',coral);
      case 'mahkota':return base+line('M30 79Q57 103 84 79',milk,12)+plain(dot(38,85,2.5,ink)+dot(76,85,2.5,ink))+dot(57,92,9,gold)+plain(dot(57,92,5,'#55e4df'));
      case 'helm':return base+box(35,88,44,16,6,'#5886b7')+plain(dot(45,96,4,coral)+dot(56,96,4,gold)+box(64,93,9,6,2,milk));
    }
  }
  function customCat(id){
    if(typeof id!=='string'||!id.startsWith('milik-'))return;
    const bits=id.split('-'), picks=options.map((a,i)=>a.includes(bits[i+1])?bits[i+1]:a[0]);
    const [shape,color,pattern,neck]=picks;
    const outfit=outfits.includes(bits[5])?bits[5]:'';
    if(outfit)picks.push(outfit);
    const [fur,shade]={
      oranye:['#ffab43','#ca501b'],putih:['#fff9ee','#a99ab0'],abu:['#a8b6cc','#535974'],
      hitam:['#403954','#9488b3'],cokelat:['#93583e','#522d35'],krem:['#ffdfa3','#c77b43'],
      biru:['#77c9f2','#32669f'],pink:['#ff9fbc','#c54270']
    }[color];
    const pointed=shape==='lancip', fluffy=shape==='lebat', folded=shape==='lipat';
    const socks=pattern==='sepatu', mask=pattern==='topeng', stripes=pattern==='loreng', spots=pattern==='bercak';
    const dark=color==='hitam'||color==='cokelat', tip=mask?'#281e34':socks?'#fff':shade;
    const head=folded?'M14 49C13 8 98 8 100 49Q111 82 57 82T14 49Z':
      (pointed?breeds.kecap:fluffy?breeds.persia:breeds.telon).head;
    function markings(){
      let s=folded?'':path(pointed?'M30 34L32 14L42 28ZM72 28L85 13L85 34Z':
        fluffy?'M23 31L21 21L34 24ZM81 24L91 20L89 31Z':
        'M20 36L18 18L33 26ZM78 26L91 18L90 36Z','#ed777e');
      if(stripes)s+=path('M39 26l7 14 2-14 5-1 4 17 5-17 5 1 1 14 8-14Q58 23 39 26M25 48l8 5-10 1 8 5-10-1ZM89 48l-8 5 10 1-8 5 10-1Z',shade);
      if(spots)s+=path('M29 33Q40 23 55 27C66 34 50 46 34 43Q22 40 29 33Z',shade)+dot(81,38,7,shade)+dot(80,69,5,shade);
      if(socks)s+=path('M32 68Q38 55 49 58Q57 47 65 58Q78 55 82 68Q57 88 32 68Z','#fff',color==='putih'?' stroke="#c7afab" stroke-width="2"':'');
      if(mask)s+=path('M26 50C26 38 40 43 50 36Q57 30 64 36C74 43 88 38 88 50Q88 63 73 64Q57 91 41 64Q26 63 26 50',tip,color==='hitam'?' stroke="'+shade+'" stroke-width="2"':'');
      if(folded)s+=outlined(path('M35 24Q9 13 10 34Q12 54 24 38ZM79 24Q105 13 104 34Q102 54 90 38Z',fur),ink,3)+path('M15 38L15 29L25 28ZM99 38L99 29L89 28Z','#ff9587');
      return s;
    }
    function collar(){
      if(neck==='pita')return path('M57 89Q26 63 33 101L57 92Q89 112 81 78Z','#ff5a96')+dot(57,89,7,gold);
      if(neck==='syal')return path('M65 85L89 97L80 109L56 90Z','#8363d6')+line('M81 95l-6 8',milk,3)+path('M32 74Q57 84 82 74L80 89Q57 100 34 89Z','#ad87ff')+line('M41 86q16 5 32 0',milk,3);
      return path('M32 75Q57 86 82 75L79 89Q57 97 35 89Z',({merah:coral,kuning:gold,hijau:'#22bd86'})[neck])+dot(57,94,6,gold)+line('M55 95h4m-2 1v3');
    }
    function tailMark(sleep){
      const d=stripes?(sleep?'M75 108v8M87 108l1 7M99 104l4 6':'M94 100l3 12M101 93l12 3M101 82h12'):
        spots?(sleep?'M65 112h6M90 111h1':'M107 79v7M104 102l-1 1'):
        sleep?'M63 112q8 1 14 0':'M107 79v13';
      return pattern==='polos'?'':(mask&&color==='hitam'?line(d,shade,sleep?13:18):'')+line(d,tip,stripes?5:sleep?11:16);
    }
    return {key:'milik-'+picks.join('-'),outfit,head,fur,shade,feet:socks?'#fff':mask?tip:fur,markings,
      tail:breeds.belang.tail,tw:16,tailMark,tip,pattern,neck:collar,fluffy,pointed,dark:dark||mask,
      lightMuzzle:dark&&socks,eyes:[8,9,17,dark||mask?'#ffdf69':null]};
  }
  const treasures={
    jamur:()=>path('M17 21Q5 45 24 44T31 21Z','#ffe1ac')+path('M4 24C4-2 44-2 44 24Q44 30 24 28T4 24Z',coral)+
      plain(dot(12,21,3,milk)+dot(25,16,4,milk)+dot(36,22,2.7,milk))+line('M20 33v2m8-2v2',ink,2.6)+
      move(box(15,4,17,9,2,plum)+box(11,11,25,4,2,gold),'rotate(-13 23 10)'),
    pinus:()=>move(line('M24 32q2 8-3 12',ink,5)+path('M24 4C7 10 2 38 24 39C46 38 41 10 24 4Z','#934831')+
      repeat(3,i=>cast(path('M-1-7Q-17-5-13 3Q-10 8-5 3Q0 12 5 3Q10 8 13 3Q17-5-1-7Z',i%2?'#d17a42':'#efab5a')+
        line('M-5 3L0-2L5 3',wood,2),24,31-i*8,1-i*.12))+path('M16 12Q24-5 32 12L24 17Z','#ffbe74'),'rotate(18 24 24)'),
    sarung:()=>move(path('M14 36Q1 25 5 20Q8 16 15 22V15C15-1 39-1 39 15Q39 30 34 36Z',coral)+
      box(11,34,27,9,3,milk)+line('M18 37v3m6-3v3m6-3v3',rose,2.5)+line('M26 12v15m-6-11 12 7m-12 0 12-7',milk,2.6),'rotate(16 24 24)'),
    kristal:()=>[7,3.5].map((w,j)=>repeat(6,i=>cast(line('M0 0V-19M-5-15L0-10L5-15',j?'#68eaff':ink,w),24,24,1,i*60))).join('')+
      path('M24 16L31 20V28L24 32L17 28V20Z','#a4eaff')+plain(star(24,24,.92)),
    lonceng:()=>move(dot(24,9,6,'none')+dot(24,38,6,'#ec8741')+path('M6 34Q11 29 11 23C11 4 37 4 37 23Q37 29 42 34Z',gold)+
      box(5,32,38,6,3,'#f9a335')+line('M16 25q0-6 4-7',milk,3.4)+path('M24 10Q7-2 12 15L24 11Q41 19 36 5Z',coral),'rotate(14 24 24)'),
    boneka:()=>line('M14 34L4 25M34 34l9-9',wood,3)+box(9,23,30,22,11,'#c9eafb')+dot(24,18,12,frost)+
      path('M13 25Q24 29 35 25L37 38H31L29 32Q11 34 13 25Z',coral)+
      path('M11 14Q21-8 37 14Z',plum)+box(10,10,28,6,3,'#b19dec')+dot(23,5,3,gold)+
      plain(dot(19,20,2,ink)+dot(29,20,2,ink)+dot(23,38,2,ink)+path('M23 21l5 3h-7Z','#ff793e')),
    kerang:()=>path('M17 42L4 24Q0 14 9 15Q8 5 18 8Q24-1 30 8Q40 5 39 15Q48 14 44 24L31 42Z','#ffad93')+
      line('M10 18L20 35M19 12L23 33M29 12L26 33M38 18L30 35','#be545f',2.4)+box(16,37,16,6,3,'#f47774'),
    botol:()=>move(box(-5,-21,10,10,2,'#ca8349')+path('M-6-15H6V-6Q13-4 13 4V19H-13V4Q-13-4-6-6Z','#76e4e3')+
      box(-8,1,16,13,2,milk)+path('M0 11Q-8 4-3 4L0 5Q6 1 5 6Z',coral,' stroke-width="1.4"')+line('M-8-2l4-3',milk,2),'translate(24 24) rotate(29)'),
    bintang:()=>path('M20 8Q24-3 28 8L32 17L42 18Q49 19 42 25L34 31L36 41Q37 48 30 43L23 37L13 42Q5 46 9 37L12 29L4 21Q0 15 8 16L17 17Z','#ff805b')+
      plain(dot(23,17,2,sand)+dot(19,25,2,sand)+dot(29,26,2,sand)+dot(15,34,1.5,sand)),
    bebek:()=>path('M8 25C-1 9 17 0 26 11Q31 17 26 24Q36 26 43 18Q49 43 23 43Q2 43 8 25Z',gold)+
      path('M12 19L2 17Q1 26 12 25Z','#ff8644')+plain(dot(16,15,2.6,ink))+line('M19 30q5 8 15 0','#e78b35',3),
    sandal:()=>move(box(12,3,24,42,11,'#277b84')+box(12,3,24,38,11,foam)+
      line('M13 27l11-14 11 14',ink,7)+line('M13 27l11-14 11 14',coral,3.5)+dot(24,13,3,gold),'rotate(23 24 24)'),
    mutiara:()=>path('M9 30Q-1 12 11 12Q13 4 19 7Q25 0 31 8Q40 6 39 15Q48 18 39 31Z','#c391de')+
      path('M3 28Q24 19 45 28Q43 44 24 44T3 28Z','#f693ae')+dot(24,24,11,'#c1ecfa')+
      plain(dot(21,21,7,milk)+dot(19,19,3,'#fff'))+path('M4 29Q24 40 44 29Q40 44 24 44T4 29Z','#ffb2c8')
  };
  function find(id){
    return svg('find',48,48,outlined(Object.hasOwn(treasures,id)?treasures[id]():'',ink,2.7),'xMidYMid meet');
  }
  function jar(full){
    const coin=(x,y)=>outlined(dot(x,y,6,gold)+line('M'+x+' '+(y-2)+'v4','#be702e',2.4),wood,1.8);
    return svg('jar',48,48,outlined(path('M6 21L7 6L17 13Q24 11 31 13L41 6L42 21Q47 33 39 40L38 45H30L29 42H19L18 45H10L9 40Q1 34 6 21Z',full?'#ffbb61':'#ffc5ad')+
      line('M19 16H29',wood,3)+plain(dot(15,25,2.3,ink)+dot(33,25,2.3,ink))+
      line('M20 28q2 4 4 0 2 4 4 0',ink,2),ink,2.6)+
      (full?coin(24,7)+coin(13,37)+coin(34,37)+coin(24,39):paw(24,36,.38,coral)),'xMidYMid meet');
  }

  function cat(type, {mood='ok',pose='sit',hat='',still=false}={}) {
    const guest=Object.hasOwn(beachCats,type)?type:'';
    const snowy=Object.hasOwn(snowCats,type)?type:'';
    if(snowy)type=snowCats[snowy];
    if(guest)type=beachCats[guest];
    const own=customCat(type);
    if(own)type=own.key;
    else if(!Object.hasOwn(breeds,type)) type='oren';
    if(!Object.hasOwn(hats,hat)) hat='';
    if(!['happy','ok','meh','sad'].includes(mood)) mood='ok';
    if(!['sleep','play'].includes(pose)) pose='sit';
    const k=own||breeds[type], sleep=pose==='sleep', suit=type==='astro', sweater=type==='sphynx', fluff=type==='persia'||k.fluffy;
    const coat=suit?'#f3fcff':sweater?'#3494b6':k.fur;
    let head=snowy?snowHead(snowy,sleep?'sleep':mood,hat):catHead(type,k,sleep?'sleep':mood,hat)+swimGear(guest,hat,sleep);
    const outfit=k.outfit;
    if(outfit)head=dressHead(outfit,head);
    const c=k.tailColor||k.fur;
    let body='',tail='',prop='';
    if(snowy==='selimut'){
      body=snowWrap(head,sleep);
      if(sleep)prop=anim(line('M79 38h10L79 48h10M96 17h13L96 30h13',ink,3.5),'zzz');
      if(pose==='play')prop=anim(dot(16,107,12,coral)+line('M7 102q12 1 16 12M12 98q10 3 13 10',milk,2.4),'toy');
    }else if(k.scene){
      body=k.scene(head,sleep);
      if(pose==='play')body=move(body,'translate(4 7) scale(.94)');
      if(pose==='play')prop=anim(dot(14,109,11,coral)+line('M6 105q11 2 15 11M12 101l10 8',milk,2.4),'toy');
      if(sleep){
        const z=type==='payung'?'M12 50h8l-8 9h8':type==='kardus'?'M96 9h10L96 20h10':'M99 24h11L99 36h11';
        prop=anim(line(z,ink,3),'zzz');
      }
    }else if(sleep){
      const curlBody='M24 106Q12 80 59 69Q108 51 115 93Q118 115 98 116H36Z';
      body=(outfit&&dressBody(outfit,true,curlBody)||path(curlBody,coat)
        +flat('M69 70Q101 57 111 84L92 77L80 81Z',suit?'#96bddd':k.shade))
        +path('M27 112q8-11 18-4 10-7 18 4v6H27Z',k.feet);
      head=move(head,'translate(2 56) rotate(-9 43 29) scale(.72)');
      const curl='M107 94Q111 117 63 112';
      tail=anim(line(curl,ink,17)+line(curl,c,11)+(k.tailMark?k.tailMark(true):k.stripe?line('M82 108l1 8M96 105l4 7',k.shade,4):''),'curl');
      prop=anim(line('M81 44h11l-11 12h11M99 22h14L99 37h14',ink,3.5),'zzz');
    }else{
      tail=anim(line(k.tail,ink,k.tw+6)+line(k.tail,c,k.tw)+(k.tailMark?k.tailMark(false):type==='telon'?line('M104 98Q110 84 100 87','#524458',14)+line('M88 107l9-2','#f19a45',13):k.stripe?line(k.stripe,k.shade,4):''),'tail');
      const torso=fluff?'M33 70Q17 74 24 87Q9 94 19 103Q16 118 38 117H79Q103 119 96 104Q107 94 92 87Q96 78 78 70Z':
        type==='siam'||sweater||k.pointed?'M43 65L32 92Q19 113 37 116H78Q96 114 82 92L72 65Z':
        type==='oren'?'M33 68C22 81 8 112 33 116H82C103 112 97 86 79 68Z':
        'M36 69Q29 80 24 98Q19 116 36 116H80Q99 116 89 95L77 69Z';
      body=path(torso,coat);
      if(suit)body+=path('M43 93h28v13H43Z','#6478a2')+plain(dot(50,99,3,coral)+dot(60,99,3,gold));
      else if(sweater)body+=line('M33 95l8 6 8-5 8 6 8-6 8 5 8-6',milk,3.5);
      else body+=flat('M37 81Q32 95 42 110H72Q82 95 77 81Z',type==='kecap'?'#514f71':milk)+
        flat(type==='telon'?'M80 79Q95 101 86 107Q72 102 80 79M23 103Q28 94 38 103L34 114Q25 115 23 103':'M27 95Q26 113 40 113L35 105L34 96ZM86 95L80 98L77 112Q91 114 86 95',type==='telon'?'#ee913c':k.shade);
      const clothes=outfit&&dressBody(outfit,false,torso);
      body=(clothes||body+line('M39 97l1 11M75 97l-1 11M57 99v12',ink,2.5))+
        anim(path('M36 114Q36 106 46 106T56 114Q56 120 46 120T36 114Z',k.feet)+flat('M38 115Q46 118 54 115Q51 122 38 115','#a88789'),'foot')+
        path('M58 114Q58 106 68 106T78 114Q78 120 68 120T58 114Z',k.feet)+flat('M60 115Q68 118 76 115Q73 122 60 115','#a88789')+(clothes?'':k.neck());
      if(pose==='play')prop=anim(dot(16,107,12,coral)+line('M7 102q12 1 16 12M12 98q10 3 13 10',milk,2.4),'toy');
    }
    if(outfit)body=dressBack(outfit,sleep)+body;
    if(sleep&&outfit==='sayap')prop=move(prop,'translate(-14 -13)');
    // Telapak di depan wajah hanya muncul saat mengusap atau menepuk.
    if(!still&&!sleep&&snowy!=='selimut'){
      prop+=anim(dot(43,108,10,k.feet||k.fur)+line('M39 103v3M45 102v3',ink,1.8),'paw');
    }
    let art=outlined(snowy==='selimut'||k.scene?body:(sleep?'':tail)+body+anim(head,'head')+(sleep?tail:''),ink,3.1);
    if(snowy){
      art=snowGuest(snowy,art,sleep);
      art=move(art,pose==='play'?'translate(10 17) scale(.84)':'translate(5 10) scale(.9)');
    }
    if(guest){
      if(guest==='selancar')art=move(art,'translate(0 19) scale(.84)');
      art+=outlined(beachProp(guest,sleep),ink,3.1);
      art=move(art,pose==='play'?'translate(9 17) scale(.85)':'translate(5 10) scale(.91)');
    }
    return svg('cat'+(still?' art-still':''),120,124,
      path('M11 116a48 6 0 1 0 96 0a48 6 0 1 0-96 0','#422240',' opacity=".18"')+
      anim(anim(art,'breath'),'whole')+outlined(anim(prop,'props'),ink,3),'xMidYMax meet',' data-key="'+(snowy||guest||type)+hat+'" data-mood="'+mood+'" data-pose="'+pose+'"');
  }
  // Plester, panel kayu, lis, aksen dan lantai. Urutan mengikuti lantai hotel.
  const paints=[null,
    ['#fff1cd','#9fceb5','#508e7a','#28665c','#ffd3a1'],
    ['#ffdfc3','#f6a590','#d46a56','#923f46','#ffcc99'],
    ['#e1f4ed','#98cddd','#509cb7','#366488','#eee0bf'],
    ['#fff0b9','#f8bd6b','#e78642','#af5335','#f9cc8c'],
    ['#f2e8f7','#cdbce9','#9979bd','#675484','#eccfae']];
  const wood='#614047',rim='#483342',sun='#ffdc79';
  const shade=(d,a=.13)=>path(d,'#54233b',' opacity="'+a+'"');
  const light=(d,a=.4)=>path(d,'#fffbed',' opacity="'+a+'"');
  const wallColors={
    langit:['#c6e6fa','#99c5dc','#6698ba','#406287'],
    sakura:['#ffdae1','#eeb0bb','#c78094','#854e69'],
    telur:['#ffe795','#efbc65','#ce8848','#895239'],
    malam:['#494679','#938dc4','#696499','#36325c'],
    hutan:['#c1dfbd','#90c3a0','#568c75','#385f54']
  };
  const cloudShape=path('M-9 4Q-15 3-12-2Q-11-4-7-4C-6-12 5-12 6-5C14-6 16 4 9 4Z','#fffdf4');
  function pattern(id,sample=false){
    const motifs={
      langit:cloudShape,
      sakura:path('M0 6Q-10-1-3-8L0-5L3-8Q10-1 0 6','#d57492'),
      telur:dot(0,0,4,'#fffdea')+dot(8,-6,2,'#dc9637'),
      malam:star(0,0,5/4)+dot(9,4,1.5,milk),
      hutan:path('M0-10L-7 1H-4L-10 9H10L4 1H7Z','#518c69')
    };
    if(!Object.hasOwn(motifs,id))return '';
    const spots=sample?[[24,19,1]]:[[24,19,.65],[50,25,.88],[79,18,.61],[102,29,.69],[121,48,.95],[134,31,.42]];
    return group(spots.map(
      ([x,y,k],i)=>cast(motifs[id],x,y,k,id==='sakura'?i%2?38:-42:0)).join(''),
      'opacity="'+(id==='malam'?0.88:id==='langit'?0.66:.34)+'"')+
      (id==='malam'?path('M122 13A8 8 0 1 0 131 24Q120 25 122 13',sun)+
        dot(76,57,46,'#bebef8',' opacity=".16"')+dot(76,57,39,'#dedafa',' opacity=".13"'):'');
  }
  function shell(f,w,id){
    const [wall,panel,trim,deep]=wallColors[id]||paints[f],floor=paints[f][4],r=w-6;
    return box(0,0,w,120,0,wall)+(id?pattern(id):'')+
      path('M0 64H'+w+'V95H0Z',panel)+
      line(repeat(Math.floor(w/15),i=>'M'+(i*15+7)+' 67v23'),trim,1)+
      path('M0 62H'+w+'v4H0ZM0 88H'+w+'v6H0Z',trim)+
      line('M0 62H'+w+'M0 89H'+w, milk,1.6)+
      shade('M0 0H'+w+'V10H9V93H0ZM'+r+' 0h6v94h-6Z')+
      path('M0 94H'+w+'v26H0Z',floor)+
      light('M0 104H'+w+'v12H0Z',.15)+
      line('M0 104H'+w+'M0 116H'+w+'M22 94l-8 10m29 0-6 12M'+(w-23)+' 94l8 10m-25 0 5 12','#bd806a',1.1)+
      light('M0 95H'+w+'v3H0Z')+
      path('M0 0H'+w+'v4H0ZM0 117H'+w+'v3H0Z',deep)+
      shade('M0 93H'+w+'v2H0Z');
  }
  function glow(x,y,r){
    return anim(dot(x,y,r*3,'#ffbf48',' opacity=".18"')+dot(x,y,r*1.8,'#ffe269',' opacity=".4"')+dot(x,y,r,'#fffbbb'),'lit');
  }
  function windowArt(f){
    const [,panel,trim,deep]=paints[f];
    return shade('M9 66V44C9 21 44 21 44 44V66Z')+
      outlined(path('M10 61V42a15 15 0 0 1 30 0V61Z',milk),deep,1.7)+
      path('M14 59V42a11 11 0 0 1 22 0V59Z','#98dada')+
      path('M14 47q8-8 15-3l7-2v14H14Z','#edfff5')+
      path('M14 57q4-12 12-4 3-7 10-5v10H14Z','#73af8a')+
      anim(path('M14 59V42a11 11 0 0 1 22 0V59Z','#434579')+dot(30,39,2,'#fff6aa')+dot(19,49,1,'#fff6aa'),'lit')+
      line('M25 31v27M14 44h22',milk,2.6)+
      outlined(box(6,58,38,5,1.8,milk)+path('M7 38L12 36V57H7Z',trim),deep,1.6)+
      line('M9 41v12',panel,1.5)+light('M13 64L36 64L62 94H39Z',.24);
  }
  /** Sisi depan kardus Lv 1. Digambar lagi di atas kucing supaya dia duduk di dalamnya. */
  function boxFront(){
    return outlined(path('M35 91H115L112 107H38Z','#edaa62')+
      path('M35 91l-9 7 10 3ZM115 91l9 7-11 3Z','#ffc87e'),rim,2.15)+
      path('M66 92H83V106H66Z','#ffcf87')+line('M41 94H107','#ffe3a2',1.8)+
      path('M86 99q5-6 12-1l6-3v9l-6-3q-8 5-12-2','#ad4537')+dot(90,99,1,milk);
  }
  function bed(level){
    const edge=(s)=>outlined(s,rim,2.15);
    let b=shade('M19 105Q19 99 74 99T131 105Q131 111 75 111T19 105Z',.23);
    if(level===1)b+=edge(path('M35 91L42 80H106L115 91L110 107H40Z','#bb7141')+
      path('M42 80H106L116 74H32Z','#ffc280'))+boxFront();
    if(level===2)b+=edge(path('M27 83Q41 88 51 84Q74 78 98 84Q111 88 123 83Q120 91 123 98Q126 105 116 106Q76 111 32 106Q24 105 27 95Z','#56b6c2'))+
      path('M29 87Q47 91 58 85Q76 81 96 85Q105 90 120 87Q118 95 111 97Q75 101 36 97Z','#acf0db')+
      line('M32 99Q74 106 118 99','#ffe7a3',2.5)+
      line('M33 90l5 4m79-4-5 4','#408e9b',2);
    if(level===3)b+=edge(path('M27 106V67Q28 62 34 65Q75 50 116 65Q123 62 123 67V106H115V99H35V106Z','#ad6a45')+
      path('M33 71Q75 55 117 71V89H33Z','#e7a965')+
      path('M32 86Q27 71 42 71H108Q124 71 118 86Z',milk)+box(25,83,100,19,6,'#f39278'))+
      path('M28 89Q28 84 35 84H115Q122 84 122 89L118 91H32Z','#ffd7ab')+
      line('M28 93H122',milk,2)+line('M40 95v5M52 95v5M64 95v5M76 95v5M88 95v5M100 95v5M112 95v5','#ffdbb6',4)+
      edge(dot(30,64,4,gold)+dot(120,64,4,gold));
    if(level===4)b+=edge(path('M26 97H124L119 107H112V102H38V107H31Z','#c28a46')+
      path('M24 91V67Q23 54 40 54Q75 39 110 54Q126 54 126 67V91Z','#af395b'))+
      path('M29 80V67Q29 58 43 58Q75 45 107 58Q121 58 121 67V80Z','#df5571')+
      line('M40 61l14 20M110 61L96 81M45 80l12-21M105 80L93 59','#b43455',1.6)+
      dot(44,68,2.5,sun)+dot(106,68,2.5,sun)+edge(box(26,81,98,20,7,'#c73458')+
      box(32,81,86,13,5,'#ff8190')+path('M22 91C12 77 27 69 35 78Q41 83 38 100H23ZM128 91C138 77 123 69 115 78Q109 83 112 100H127Z','#ed5a70'))+
      line('M40 96H110M24 82q5-4 9 1M126 82q-5-4-9 1',sun,2);
    if(level===5)b+=edge(path('M23 31H29V104H23ZM121 31H127V104H121Z',gold)+
      path('M24 64Q75 40 126 64V95H24Z','#ffe59b')+
      path('M31 69Q75 46 119 69V91H31Z','#fff3d6')+
      path('M25 104V84H125V104H117V99H33V104Z',gold)+box(28,80,94,15,6,'#844f9f'))+
      line('M31 91H118M34 98H116','#ffdf74',2)+
      edge(path('M21 34Q20 56 29 62L20 85Q27 90 39 85L33 62Q46 49 43 34ZM129 34Q130 56 121 62L130 85Q123 90 111 85L117 62Q104 49 107 34Z','#9c5fad'))+
      line('M28 39l3 17M122 39l-3 17M31 66l-2 15M119 66l2 15','#d39dd7',2.5)+
      line('M26 62l10 1M124 62l-10 1',gold,4)+
      edge(path('M17 31Q75 8 133 31V39Q111 53 91 34Q75 46 59 34Q38 53 17 39Z','#80469a'))+
      line('M20 37Q41 49 59 31Q75 43 91 31Q111 49 130 37',gold,2.5)+
      move(edge(path('M65 25l-3-13 8 5 5-10 5 10 8-5-3 13Z',gold))+dot(75,20,2.5,coral),'translate(21 4) scale(.78)')+
      path('M68 94l7-5 7 5-7 6Z',gold);
    return b;
  }
  // ---- Dekorasi. Warnanya sengaja lebih tenang daripada kucing, dan tempatnya di luar siluet kucing.
  const fish=(x,y,k,c)=>path('M-7 0q6-7 12 0l5-4v8l-5-4q-6 7-12 0z',c,' transform="translate('+x+' '+y+') scale('+k+')"');
  const star=(x,y,k)=>path('M0-5l1.5 3.5L5 0 1.5 1.5 0 5l-1.5-3.5L-5 0l3.5-1.5z',sun,' transform="translate('+x+' '+y+') scale('+k+')"');
  const rainbow=['#e58088','#f0ac73','#f6d58c','#93c5a2','#8fb6d3'];
  const rugEdge=outlined(path('M14 97H136L147 116H3Z','none'),rim,1.8);
  /** Alas lantai: `lay` untuk di kamar, `top` tampak atas untuk kartu (kotak 48). */
  const rugs={
    awan:{
      lay:path('M14 97H136L147 116H3Z','#83b9d4')+line('M14 113H136',milk,1.4)+
        repeat(5,i=>move(cloudShape,'translate('+(22+26*i)+' 107) scale(.78 .56)')),
      top:box(6,10,36,28,0,'#83b9d4')+move(cloudShape,'translate(24 25)')+line('M14 33h20',milk)
    },
    tikar:{
      lay:path('M14 97H136L147 116H3Z','#e6c588')+line('M13 101.5H137M9 106.500H141M6 111.500H144','#c99c5c',1.3).replace('<path','<path stroke-dasharray="6 4"')+line('M20 98L11 115M130 98l9 17','#6ba58c',3),
      top:path('M6 10H42V38H6Z','#e6c588')+line('M9 17h30M9 24h30M9 31h30','#c99c5c',2).replace('<path','<path stroke-dasharray="6 4"')+line('M10 11v26M38 11v26','#6ba58c',3.4)
    },
    ikan:{
      lay:path('M14 97H136L147 116H3Z','#e79a7c')+line('M13 100H137M6 113.500H144','#ffdcb8',1.6)+[20,42,64,86,108,130].map(x=>fish(x,107,.72,'#ffe6c8')).join(''),
      top:path('M6 10H42V38H6Z','#e79a7c')+[[16,18],[32,18],[24,24.5],[16,31],[32,31]].map(p=>fish(p[0],p[1],.66,'#ffe6c8')).join('')
    },
    pelangi:{
      lay:rainbow.map((c,i)=>path('M'+(14-i*2.2)+' '+(97+i*3.8)+'H'+(136+i*2.2)+'l2.2 3.8H'+(11.8-i*2.2)+'Z',c)).join(''),
      top:rainbow.map((c,i)=>path('M6 '+(10+i*5.6)+'H42v5.8H6Z',c)).join('')
    }
  };
  /** Barang dinding (x 12-40, y 27-62) dan pojok (x 113-139, y 66-109). */
  const things={
    jam:line('M26 48Q24 63 33 56',rim,5)+line('M26 48Q24 63 33 56','#bd8158',2.5)+
      outlined(path('M14 39L15 28L22 33Q26 32 30 33L37 28L38 40Q41 53 26 53T14 39Z','#c68b61')+
        dot(26,42,9,milk),rim,1.7)+line('M22 39L26 42L31 38',rim,1.9)+dot(26,42,1.5,coral)+
      dot(26,35.5,1,wood)+dot(26,48.5,1,wood),
    jamur:glow(126,90,7)+outlined(path('M122 87L118 102Q118 108 126 108T134 102L130 87Z','#ffdf85')+
      path('M111 88C113 69 139 69 141 88Q141 94 126 94T111 88Z','#d77765'),rim,2)+
      dot(119,85,3,milk)+dot(128,79.5,2.6,milk)+dot(134,87,3.4,milk)+line('M124 97l-1 5',milk,3),
    lampion:dot(26,45,17,sun,' opacity=".32"')+line('M26 8V34',rim,1.6)+line('M26 55v7','#e0a63e',3)+
      outlined(path('M13 45Q13 35 22 34H30Q39 35 39 45T30 56H22Q13 55 13 45Z','#dd625c'),rim,1.8)+
      line('M21 35q-5 10 0 20M31 35q5 10 0 20M26 35v20','#a83f45',1.3)+outlined(box(20,31.500,12,4,1.5,gold)+box(20,54,12,4,1.5,gold),rim,1.6),
    lukisan:line('M16 36L26 27L36 36',rim,1.4)+outlined(box(12,35,28,23,2.5,'#dda757')+box(15.5,38.500,21,16,1,'#cfeaea'),rim,1.7)+
      flat('M16 50q5-4 10-1t10-1v6H16Z','#79aec4')+fish(26,45,.8,'#e8805a'),
    bintang:outlined(dot(26,45,15,milk)+dot(26,45,11.5,'#454d80'),rim,1.7)+flat('M29 37.500a7 7 0 1 0 5 10 6 6 0 0 1-5-10Z','#ffeeb5')+star(20,41,.55)+star(31,41.500,.42),
    tanaman:outlined(path('M126 94Q112 89 113 73Q124 76 126 94ZM126 94Q140 89 139 73Q128 76 126 94Z','#5aa57c')+path('M126 94Q117 80 126 66Q135 80 126 94Z','#79bf8d')+
      path('M118 95H134L131.500 109H120.500Z','#f3e4c4')+box(116,92,20,5,1.8,'#fff6df'),rim,1.7)+line('M121 103h10','#6ba58c',2),
    garuk:outlined(box(123,72,7,33,1,'#e9c791')+box(114,104,25,5,2,'#5d9f97')+box(115,67,23,6,3,'#5d9f97'),rim,1.7)+
      line('M124 80l5 2M124 86l5 2M124 92l5 2M124 98l5 2','#b98a56',1.5)+line('M135 73v9',rim,1.3)+outlined(dot(135,85,3.4,'#e88276'),rim,1.4),
    akuarium:outlined(path('M116 92H136V109H132V105H120V109H116Z','#c58a5b')+box(113,71,26,21,2.5,'#e4f5f3'),rim,1.7)+
      path('M114.500 76q6-3 11.500 0t11.500 0V90H114.500Z','#8fcbd8')+line('M118 89q-3-4 0-8','#5aa57c',2)+fish(128,81,.6,'#ec8a5c')+fish(125,86.500,.45,'#f7cf74')
  };
  // Diperkecil dari titik gantung (dinding) dan titik pijak (pojok) supaya kamar tidak sesak.
  const hung=id=>move(things[id],'translate(5.500 6.500) scale(.82)');
  const placed=id=>move(things[id],'translate(21.500 19) scale(.82)');
  const slotOf=id=>rugs[id]?'lantai':['lampion','lukisan','bintang','jam'].includes(id)?'dinding':'pojok';
  /** Gambar kecil untuk kartu dan buku. */
  function decor(id){
    const slot=slotOf(id);
    if(slot==='lantai')return svg('decor',48,48,rugs[id].top+outlined(path('M6 10H42V38H6Z','none'),rim,2),'xMidYMid meet');
    return svg('decor',48,48,move(things[id],slot==='dinding'?'translate(-7 -29) scale(1.18)':'translate(-116 -76) scale(1.11)'),'xMidYMid meet');
  }
  const cache=new Map();
  /** deco = {lantai,dinding,pojok,cat}. Dekorasi dinding menggantikan jendela dan lampu bawaan. */
  function room(level=1,floor=1,deco={}){
    const l=clamp(level,5),p=beachFloor(floor),g=snowFloor(floor),f=g||p||clamp(floor,5),label=g||p?floor:f,key=['r',l,label,deco.lantai,deco.dinding,deco.pojok,deco.cat].join('/');
    if(cache.has(key))return cache.get(key);
    const [,,trim,deep]=wallColors[deco.cat]||(g?chalet[f]:paints[f]);
    let s=g?logs(f,150,deco.cat):p?bamboo(f,150,deco.cat):shell(f,150,deco.cat);
    if(l!==5&&!deco.dinding)s+=(g?snowWindow(f):p?seaWindow(f):windowArt(f))+(f%2?pot(17,61,.46):'');
    s+=path('M0 4H150V8Q145 8 143 15L139 23V10H11V23L7 15Q5 8 0 8Z',trim)+
      path('M3 7H147V9H3Z',deep)+path('M2 9H9V27L5 31L2 28ZM141 9H148V28L145 31L141 27Z',trim)+light('M2 9H148V10H2Z')+
      repeat(3,i=>move(path('M0-4L3 0L0 4L-3 0Z',trim,' opacity=".24"'),'translate('+(52+i*26)+' 43)'))+
      (l===5||deco.dinding?'':anim(line('M130 8V31',deep,1.8)+dot(130,38,13,'#fff9cd',' opacity=".54"')+
      outlined(dot(130,40,4,'#fff6a6')+path('M121 38Q123 29 130 29T139 38Z',gold),wood,1.6)+
      light('M125 44L118 59H142L135 44Z',.32)+glow(130,41,4),'lamp'))+(deco.lantai?rugs[deco.lantai].lay+rugEdge:'')+
      (l<5&&deco.dinding?hung(deco.dinding):'')+bed(l)+(l===5&&deco.dinding?hung(deco.dinding):'')+(deco.pojok?placed(deco.pojok):'');
    const result=svg('room',150,120,s,'xMidYMax slice',' data-level="'+l+'" data-floor="'+label+'"');
    cache.set(key,result);return result;
  }
  const likeAt={lantai:[75,109],dinding:[19,59],pojok:[132,69]};
  /** Lapisan di depan kucing: kardus, kerusakan, dan tanda hati di slot dekorasi kesukaan. */
  function front(level,broken,liked){
    let s=+level===1?boxFront():'';
    if(broken)s+=line('M74 5l-8 15 11 9-9 13 9 10M77 29l12 5M68 42l-11 5',rim,2.6)+line('M75 8l-6 12M75 32l-5 9','#fff6df',1)+
      outlined(path('M102 105l29-14 4 7-29 14Z','#c58a5b')+path('M108 92l24 15-4 6-24-15Z','#e0a56c'),rim,2)+dot(112,97,1.2,rim)+dot(127,107,1.2,rim);
    if(liked){const [x,y]=likeAt[liked];s+=group(dot(x,y,6.5,'#fffdf4',' stroke="'+rim+'" stroke-width="1.6"')+
      path('M12 20.5C-1.5 11 5 2.5 12 8c7-5.5 13.5 3 0 12.5z',coral,' transform="translate('+(x-4.6)+' '+(y-4.6)+') scale(.38)"'),'class="like"');}
    return svg('front',150,120,s);
  }
  function pot(x,y,z=1){
    return move(outlined(path('M0 0Q-16-2-14-15Q-4-13-2-4Q-9-21 2-24Q8-16 4-6Q9-17 16-15Q17-5 4 0Z','#429a68')+
      path('M-10 0H10L7 13H-7Z','#e6754a')+box(-12,-3,24,5,2,'#ffa962'),wood,1.9)+line('M-5 5h10','#ffce79',2),'translate('+x+' '+y+') scale('+z+')');
  }
  function facility(id,level=1) {
    if(snowFloor(id))return snowFacility(id,clamp(level,3));
    if(beachFloor(id))return beachFacility(id,clamp(level,3));
    const f=({__proto__:null,resepsionis:1,lobi:1,dapur:2,salon:3,mainan:4,klinik:5})[id]||clamp(id,5),l=clamp(level,3),key='f'+f+l;
    if(cache.has(key))return cache.get(key);
    const [,panel,trim,deep]=paints[f],edge=s=>outlined(s,rim,2);
    let s=shell(f,86)+path('M0 23H86V47Q73 32 61 33H25Q12 32 0 47Z',deep)+
      path('M2 27H84V40Q76 32 60 32H26Q10 32 2 40Z',trim)+
      shade('M6 105q37-8 74 0-37 9-74 0',.23);
    if(f===1){
      s+=edge(box(16,36,54,28,4,'#c17b49')+box(20,40,46,20,2,'#81504a'))+
        repeat(3,i=>move(outlined(dot(0,0,3.1,'#754845')+path('M0 3v6h3', 'none'),sun,2.2),'translate('+(29+14*i)+' 46)'))+
        edge(box(10,76,66,33,3,'#aa5342')+box(15,81,56,22,2,'#e89457')+box(5,72,76,8,3,'#ffe2a3')+
        path('M46 71a11 10 0 0 1 22 0Z',gold)+box(44,70,26,3,1,wood)+path('M54 59h6M57 59v3','none'))+
        line('M22 84v16M28 84v16M58 84v16M64 84v16','#ad5740',2.5)+pot(23,65,.63)+
        paw(43,92,1,'#854434')+line('M50 67l4-3',milk,2);
    }
    if(f===2){
      s+=edge(box(9,41,68,5,2,'#df8c50')+box(13,76,60,33,4,'#fff0cc')+
        box(19,86,29,17,3,'#574355')+box(9,74,68,7,2,'#53536b')+
        path('M18 57H53L51 70Q50 74 45 74H26Q20 74 20 70Z','#d84149')+
        path('M16 58Q34 43 55 58Z','#ff7866')+path('M32 50h7M14 62h5M53 62h5','none')+
        box(60,57,10,17,3,'#f7bb3d')+box(61,52,8,6,1,trim))+
        line('M24 63H48M24 90H42',milk,2)+dot(56,89,3,coral)+dot(66,89,3,deep)+line('M54 98h13',wood,2)+
        anim(line('M27 48q-6-5 0-12M41 47q5-5 1-11',milk,3),'steam')+
        path('M54 38h14l-2 4H56Z',deep)+path('M13 38h9v4h-9Z',coral);
    }
    if(f===3){
      s+=edge(path('M15 86V49Q15 38 29 38Q38 38 38 48','none')+path('M27 53Q39 39 49 53Z','#ffb856')+
        box(58,58,13,21,3,'#e97594')+box(60,54,9,5,1,milk))+
        line('M31 58l-2 7M38 58v9M45 58l2 7','#4894be',2.5)+
        outlined(path('M10 82Q5 70 20 72Q26 59 36 73Q45 62 53 73Q65 62 70 76Q80 76 76 85Z','#faffff')+
        dot(54,49,4,'#fff')+dot(68,42,6,'#f6ffff')+dot(23,64,3,milk),'#598cac',1.7)+
        edge(path('M22 101l-3 7M64 101l3 7','none')+path('M10 84H76Q75 105 61 105H25Q11 105 10 84Z','#ef8299')+box(6,79,74,8,4,milk))+
        line('M18 92q2 7 10 7',milk,3)+paw(46,95,.9,milk);
    }
    if(f===4){
      s+=edge(box(16,102,55,7,3,'#d25a4f')+box(34,59,12,43,2,'#efbd76')+box(10,57,47,7,3,'#da6159')+
        path('M14 57V38L22 43Q31 37 41 43L49 38V57Z','#4d9f8c')+box(38,76,37,7,3,'#4d9f8c')+
        path('M65 83V92','none')+dot(65,96,5,gold)+dot(19,96,10,coral))+
        path('M23 57a8 9 0 0 1 16 0Z',wood)+line('M36 67l8 4M36 74l8 4M36 81l8 4M36 88l8 4M36 95l8 4','#bc7d4d',2)+
        line('M13 91Q23 91 25 101M14 99Q20 98 21 88',milk,2)+
        line('M62 46l3 7 7 2-7 2-3 8-2-8-7-2 7-2Z',milk,2.5);
    }
    if(f===5){
      s+=edge(box(20,36,46,28,4,milk)+box(11,84,65,12,4,'#62b5ae')+
        path('M17 95h6v12h-6ZM63 95h6v12h-6Z',gold)+box(12,76,28,9,4,milk)+
        box(53,69,16,15,3,'#ffdda4')+box(56,66,10,5,1,milk))+
        line('M43 42v16M35 50h16',coral,6)+line('M59 77h4M61 75v4',coral,2)+
        line('M18 90h50','#a3efe0',2)+line('M71 37q8 12 0 31',trim,3);
    }
    s+=glow(10,36,3)+glow(76,36,3);
    if(f>1)s+=repeat(3,i=>dot(34+i*9,114,2.6,i<l?deep:milk));
    const result=svg('facility',86,120,s,'xMidYMax slice',' data-floor="'+f+'" data-level="'+l+'"');
    cache.set(key,result);return result;
  }
  function paw(x,y,z,c){
    return move(path('M-6 3Q0-8 6 3Q10 11 0 8Q-10 11-6 3M-9-2a2.4 3 0 1 0 0-6a2.4 3 0 1 0 0 6M-3-5a2.4 3 0 1 0 0-6a2.4 3 0 1 0 0 6M4-5a2.4 3 0 1 0 0-6a2.4 3 0 1 0 0 6M10-2a2.4 3 0 1 0 0-6a2.4 3 0 1 0 0 6',c),'translate('+x+' '+y+') scale('+z+')');
  }
  function roof(place,name) {
    if(place==='gunung')return snowRoof(name);
    if(place==='pantai')return beachRoof(name);
    const edge=s=>outlined(s,rim,2.5);
    let s=line('M34 44V8M22 13h24M27 21h14M284 68V19M356 75V16',ink,3)+
      line('M284 23q35 10 72-3',ink,1.9)+
      anim(edge(path('M292 26l13 1-1 21-14-2Z',sun)+
        path('M312 27l6 1q5 4 9-1l7-1 4 9-6 2 1 14-19 1V38l-6-2Z','#fffbdf')+
        path('M340 24l10-2 4 21-6 1-2-10-1 10-5 1Z','#55afaa'))+line('M316 41h14M316 46h14',coral,2.8),'laundry')+
      edge(box(14,38,43,44,7,'#de6741')+path('M14 44q0-12 22-12t21 12Z','#ffa75d')+box(27,28,18,5,2,wood))+
      line('M18 50h35M18 65h35','#ffb967',3)+line('M21 46v25','#ffab5a',3)+
      pot(337,72,1.07)+pot(308,78,.78)+
      edge(path('M9 81L64 51H304L361 81V108H9Z','#ab4d3b')+
        path('M59 55L96 35H274L310 55Z','#df6240')+
        path('M87 35Q93 38 100 32H270Q277 38 283 35L277 42H93Z','#fc9656'))+
      repeat(3,j=>{
        const y=47+j*13,x=67-j*30,n=16+j*4,w=(370-2*x)/n;
        return outlined(repeat(n,i=>path('M'+(x+i*w).toFixed(1)+' '+y+'l-5 12q'+((w+1)/2).toFixed(1)+' 6 '+(w+1).toFixed(1)+' 0l5-12Z',i%3===1?'#e96540':'#f77e4b')),'#904135',1.4)+
          line('M'+x+' '+y+'H'+(370-x),'#ffb161',2);
      })+
      edge(path('M6 85H364V108H6Z','#2e7771')+box(2,82,366,7,2,'#ffbf74')+box(0,104,370,7,2,'#ffdf98'))+
      line('M9 92H361','#154753',3)+line('M8 102H362','#6dbd9d',2)+
      repeat(2,i=>move(line('M0 85v10',rim,2)+edge(dot(0,98,8,'#ff9d44'))+dot(-2,96,3,'#ffef90')+path('M-5 89h10v4H-5Z',wood),'translate('+(i?339:31)+' 0)'))+
      edge(path('M64 95V56Q64 48 73 48H140L153 22L167 34Q185 29 202 34L218 21L230 48H297Q306 48 306 56V95Q306 104 297 104H73Q64 104 64 95Z','#84383c'))+
      outlined(path('M64 90V54Q64 47 72 47H142L153 18L168 30Q185 25 202 30L217 18L228 47H298Q306 47 306 54V90Q306 98 298 98H72Q64 98 64 90Z','#c13c41'),ink,3)+
      line('M72 56H144L155 30L166 39Q185 34 204 39L215 29L226 56H298V90H72Z','#ffcb68',2.5)+
      dot(171,49,3,milk)+dot(199,49,3,milk)+line('M178 52q3 5 7 0 4 5 7 0',milk,2.5)+
      path('M181 46h8l-4 5Z',sun)+
      line('M162 49l-9-3M162 54l-9 1M208 49l9-3M208 54l9 1',milk,2)+
      glow(31,98,6)+glow(339,98,6)+repeat(6,i=>glow([79,104,129,241,266,291][i],52,2.2))+
      (name?hotelName(name,false):'<text x="185" y="82" text-anchor="middle" font-family="Bungee,Arial Black,Segoe UI,sans-serif" font-weight="900" font-size="22" textLength="209" lengthAdjust="spacingAndGlyphs" fill="#ffeb9d" stroke="#702b36" stroke-width="3" paint-order="stroke">MENARA MEONG</text>');
    return svg('roof',370,112,s,'xMidYMax meet');
  }
  function lot(place) {
    if(place==='gunung')return snowLot();
    if(place==='pantai'){
      const poles='M9 12H351M9 84H351M9 0V94M95 0V94M265 0V94M351 0V94M9 84L95 12M265 12L351 84';
      return svg('lot',360,94,box(5,0,350,94,0,sand,' opacity=".8"')+
        line(poles,wood,9)+line(poles,'#d6b34e',6)+line(poles,'#ffe689',1.5)+
        [9,95,265,351].map(x=>move(repeat(4,j=>move(outlined(box(-5,-3,10,6,1,'#87b559'),wood,1.5)+
          line('M-4-2L4 2M-4 2L4-2',milk,1.3),'translate(0 '+[12,34,58,84][j]+')')),'translate('+x+' 0)')).join('')+
        pot(315,82,1.15)+move(outlined(treasures.bintang(),rim,2.6),'translate(26 57) scale(.65)'),'none');
    }
    const rails='M9 3v88M95 3v88M184 3v88M265 3v88M351 3v88M9 84L94 14M266 14l85 70M4 13H356M4 85H356';
    return svg('lot',360,94,
      box(5,0,350,94,0,'#f8e6bc',' opacity=".82"')+
      path('M0 0H360V10L0 70Z','#fffbdd',' opacity=".45"')+
      line(rails,wood,7)+line(rails,'#e5a15c',4)+
      repeat(5,i=>move(path('M-5 7H5v12H-5ZM-5 79H5v12H-5Z','#845044')+line('M-4 10l8 4m-8 0 8 3M-4 81l8 4m-8 0 8 3','#ffe4a3',1.7),'translate('+[9,95,184,265,351][i]+' 0)'))+
      line('M10 14Q66 44 122 13Q183 43 244 13Q299 44 351 14',wood,1.6)+
      repeat(8,i=>move(path('M-5 0H5L0 10Z',[coral,'#418979',gold][i%3]),'translate('+[26,46,74,96,264,288,317,337][i]+' '+[22,27,28,24,23,27,27,21][i]+')'))+
      outlined(box(15,71,37,11,1,'#e17c4d')+box(21,60,34,11,1,'#f29d61')+path('M277 80l10-26h7l10 26Z','#f07140')+box(274,80,33,4,1,wood),wood,1.8)+
      line('M285 68h11',milk,4)+pot(323,70,1.05),'none');
  }
  function sky(place) {
    if(place==='gunung')return snowSky();
    if(place==='pantai')return beachSky();
    const heights=[9,33,22,-15,13,45,5,17,-21,22,16,40,12,22,0];
    let windows='';
    const skyline=repeat(15,i=>{
      const y=294+heights[i];
      // Jendela yang lebih rendah tertutup pohon dan atap warung.
      if(y<310)windows+=move(line((i%3?'M7 8v5':'M17 8v5')+(y<297?'M17 21v5':''),'#ffdf88',4),'translate('+i*26+' '+y+')');
      return move(path('M0 0h26v100H0Z',i%2?'#94c6bd':'#a5cec2')+line('M7 8v5m10-5v5M7 21v5m10-5v5','#c7dfcf',4),'translate('+i*26+' '+y+')');
    });
    const village=repeat(6,i=>move(path('M0 0h70v73H0Z','#e9d8ad')+path('M-6 1L11-18H55L75 1Z','#c58767')+
      line('M11 16v18m17-18v18m25-18v18','#7da79b',10),'translate('+(i*70-14)+' '+(352+i%3*12)+')'));
    const tree=path('M0 20Q-34 13-19-13Q-21-34 3-34Q21-48 29-21Q55-6 32 17Z','#77ad84')+path('M-16-12Q-9-34 5-27Q22-39 27-17L13-21L-5-9Z','#a5c87c')+line('M9-4v64M-3-3L8 9L24-4','#689474',4);
    const sign='<text x="47" y="39" fill="#ffecb3" font-size="12" font-family="Arial,sans-serif" text-anchor="middle" font-weight="bold">WARUNG</text>';
    return svg('sky',390,520,
      path('M0 0H390V520H0Z','var(--sky)',' class="art-weather"')+
      path('M0 100Q165 50 390 94V520H0Z','var(--haze)',' class="art-weather"')+
      anim(repeat(31,i=>{
        const x=9+i*97%374,y=6+(i*37+i*i*3)%91;
        if(Math.hypot(x-94,y-35)<31)return "";
        return i%4?dot(x,y,1.4,milk):move(path('M0-5L1-1L4 0L1 1L0 5L-1 1L-4 0L-1-1Z',milk),'translate('+x+' '+y+')');
      })+dot(94,35,31,milk,' opacity=".12"')+path('M101 12A23 23 0 1 0 116 44A22 22 0 0 1 101 12Z','#fff3b3'),'lit')+
      anim(anim(dot(93,41,36,'#fff4ab',' opacity=".45"')+dot(93,41,25,'var(--sun)',' class="art-weather"'),'sun')+
      line('M135 73q6-5 12 2 3-7 11-5M161 61q4-4 9 1 3-5 8-4M207 78q5-5 10 2 4-7 10-5','#649fa4',2.2)+
      move(line('M298 100Q277 129 299 152T288 202','#739b94',1.5)+
      outlined(path('M302 47l23 22-27 34-19-35Z','#e26859')+path('M302 47l-4 56-19-35Z',gold),'#634e50',1.8)+
      line('M279 68l46 1','#634e50',1.6)+path('M282 122l8 5 9-5-1 12-8-5-8 4Z',coral),'translate(38 -15) scale(.72)'),'day')+
      move(path('M0 309Q80 264 185 306Q330 242 390 290V720H0Z','#a0cdbd')+
      skyline+village+repeat(7,i=>move(tree,'translate('+(i*65-6)+' '+(363+i%3*17)+') scale(1.18)'))+
      path('M0 412H390V720H0Z','#75a87e')+
      path('M0 394Q89 374 195 390Q313 404 390 390V434H0Z','#85b18b')+
      move(outlined(box(0,0,96,73,2,'#f8daa3')+box(12,18,69,44,2,'#48817a')+path('M-6 22L5-4H93L102 22Z','#dc6650'),'#876356',2)+
      line('M15 1L9 19M38 1L36 19M61 1L63 19M83 1L89 19',milk,10)+
      sign+box(7,59,82,5,1,'#ad6646')+box(15,50,12,9,2,'#ffd879')+box(30,46,6,13,2,'#e38b6b')+path('M60 53H78Q78 60 69 59Q60 60 60 53',milk),'translate(101 335) scale(.85)')+
      path('M76 400Q71 390 86 389Q93 374 102 390Q114 387 117 400ZM168 400Q161 389 174 387Q190 373 192 390Q204 390 203 400Z','#70a476')+
      move(tree,'translate(357 405) scale(1.45)')+
      anim(path('M0 309Q80 264 185 306Q330 242 390 290V720H0Z','var(--town)',' class="art-weather"')+
        repeat(15,i=>box(i*26,294+heights[i],26,80,0,'var(--town)',' class="art-weather"')),'dusk')+
      anim(windows+move(line('M15 25h62','#ffcd6e',3)+glow(16,27,3)+glow(76,27,3)+
        sign,'translate(101 335) scale(.85)'),'lit'),'translate(0 -196)'),'xMidYMin slice');
  }
  /** Awan terpisah dari langit: yang bergerak hanya lapisan ini, langitnya tidak digambar ulang. */
  function clouds(){
    const cloud='M0 0Q-3-12 14-13Q22-37 46-26Q65-24 64-12Q83-14 85 0Z';
    return svg('clouds',390,120,group(move(path(cloud),'translate(12 78) scale(1.1)')+move(path(cloud),'translate(172 41) scale(.62)')+
      move(path(cloud),'translate(302 84) scale(1.1)'),'fill="var(--cloud)" opacity=".91"'),'xMidYMin slice');
  }
  function street(place){
    if(place==='gunung')return snowStreet();
    if(place==='pantai')return beachStreet();
    return svg('street',390,26,path('M0 0H390V26H0Z','var(--road)',' class="art-weather"')+path('M0 0H390V10H0Z','#dba47c')+
      line('M0 1H390M0 11H390',ink,2)+line('M0 4H390','#ffe5b6',3)+
      line(repeat(13,i=>'M'+(15+i*31)+' 3l-3 6'),'#956757',1.6)+
      line(repeat(6,i=>'M'+(29+62*i)+' 20h26'),'#f8e7bc',2.8)+
      path('M8 18q3-7 10-3-4 6-10 3M325 14q3-3 9 1-2 5-9-1M366 21q5-7 11-3-3 5-11 3','#bdd27d')+
      anim(box(0,0,390,12,0,'var(--town)',' class="art-weather"'),'dusk')+
      repeat(6,i=>glow(12+i*73,5,2.3)),'none');
  }

  // Motif kecil yang juga dicetak di kartu dan album. Pusatnya (0,0).
  const mint='#48c6ad', blue='#58c4f4', rose='#ff8696';
  const cast=(s,x,y,k=1,a=0)=>move(s,`translate(${x} ${y}) rotate(${a}) scale(${k})`);
  const gleam=outlined(path('M0-11Q1-1 9 0Q1 1 0 11Q-1 1-9 0Q-1-1 0-11Z','#fff7a0'),'#bb6a2d',1.3);
  const heart=outlined(path('M0 10C-22-4-7-15 0-6C7-15 22-4 0 10Z',coral));
  const moon=dot(0,0,16,'#fff9bd',' opacity=".22"')+dot(0,0,12,'#fff5aa')+dot(-6,3,2.5,'#f7d37b')+dot(2,7,1.6,'#f7d37b')+dot(6,-5,2,'#f7d37b');
  const coin=outlined(dot(0,0,10,'#ffab36'),'#883f2c')+dot(0,-1,8,gold)+line('M-7-3Q-5-9 2-8',milk)+path('M0-6L4 0L0 5L-4 0Z','#bf601f');
  const pillow=outlined(path('M-13-7Q-18-14-8-9Q0-11 8-9Q18-14 13-7Q16 0 13 6Q18 13 8 9Q0 11-8 9Q-18 13-13 6Q-16 0-13-7Z','#ffe2ef'))+line('M-10-4L-7-2M10 4L7 2','#ed8599');
  const snooze=line('M-10 0h7l-7 9h7M0-11h10L0 1h10',ink,3);
  const note=outlined(path('M-4 6V-9L10-12V4Q10 10 3 8Q-2 3 7 1V-6L-1-4V7Q-3 14-10 10Q-13 5-4 6Z',rose));
  const drop=outlined(path('M0-10Q-13 8 0 9Q13 8 0-10Z',blue),'#255481',1.6)+dot(-2,3,2,milk);
  const umbrella=outlined(path('M-14 0Q0-23 14 0Q8-3 6 1Q0-3-6 1Q-8-3-14 0Z',coral))+line('M0 0V8q0 6 6 1M0-11v-2')+path('M-4-2Q-3-9 0-10Q3-9 4-2Z',milk);
  const crown=outlined(path('M-9 8L-13-7L-5-2L0-11L5-2L13-7L9 8Z',gold))+dot(0,2,3,coral);
  const lampion=outlined(box(-7,-11,14,22,2,'#db9040')+box(-10,-8,20,16,6,coral))+line('M-6-4H6M-6 4H6M0 11v5',gold,2.5)+dot(0,0,3,milk);
  const ketupat=line('M-2 8l-4 9M2 8l4 8','#286543',4)+outlined(path('M0-12L12 0L0 12L-12 0Z','#aade63'))+
    cast(box(-7,-7,7,7,0,'#26815e')+box(0,0,7,7,0,'#26815e'),0,0,1,45);
  const flower=repeat(8,i=>cast(dot(0,-8,4,gold),0,0,1,i*45))+dot(0,0,6,'#883e33')+dot(-2,-2,2,'#ed9752');
  const stall=outlined(box(-12,-6,24,17,1,'#bc6340')+box(-10,-4,20,10,0,'#673947'))+
    repeat(5,i=>dot(-8+i*4,4,2.6,i%2?gold:mint))+line('M-12 6h24','#ffcb77')+
    outlined(repeat(5,i=>cast(path('M-2-11h5l1 9q-3 5-6 0Z',i%2?milk:coral),i*6-13,0)),ink,1.2);
  const flag=line('M-9 12V-11',ink,3)+outlined(path('M-9-11L12-6L-9 1Z',coral));
  const koi=outlined(path('M-12 0Q-4-13 8-3L14-7V7L8 3Q-4 13-12 0Z',mint))+dot(-5,-1,2,ink)+line('M1-4Q-2 0 1 4',milk);
  const flash=outlined(path('M0-16L3-5L10-10L6-3L16 0L6 3L10 10L3 6L0 16L-3 6L-10 10L-6 3L-16 0L-6-3L-10-10L-3-5Z',milk),'#d18b2b',1.5);
  const medallion=outlined(dot(0,-3,9,gold))+line('M-2-5l3-2v9',ink,2.5);
  const motifs={
    pertama:path('M-6 0L-9 13L0 9L9 13L6 0Z',coral)+medallion,
    rajin:outlined(path('M-9 1Q0-10 9 1Q16 12 0 9Q-16 12-9 1Z',rose)+repeat(3,i=>dot(i*8-8,i===1?-10:-7,3.4,rose))),
    seratus:pillow, begadang:moon, raja:crown, puncak:flag,
    dekor:outlined(box(-10,-11,20,10,3,coral))+line('M10-6h3v8H0v9',ink,3),
    kolektor:outlined(box(-10,-11,20,22,2,mint))+cast(gleam,1,0,.75),
    geng:cast(heart,-6,3,.75)+cast(heart,6,3,.75)+cast(heart,0,-6,.72),
    jiwa:cast(heart,-5,-2,.85,-15)+cast(heart,5,3,.85,15),
    detektif:line('M1 1L11 11',ink,6)+outlined(dot(-3,-3,9,blue))+dot(-6,-6,3,milk),
    terang:flash, payung:umbrella, pasar:stall, lolong:note, rebahan:snooze,
    sultan:coin, kinclong:gleam+cast(gleam,9,-8,.48),
    rusak:outlined(path('M0-13L-10 2H-2L-5 13L11-4H3L8-13Z',gold)),
    comblang:heart+line('M-12 10L12-10M7-10H12V-5',ink),
    tolak:outlined(dot(0,0,11,coral))+line('M-6 0H6',milk,4),
    dompet:outlined(box(-12,-8,24,17,3,'#cf7652')+box(1,-4,12,8,2,gold))+dot(6,0,2,ink),
    kembar:outlined(box(-12,-12,17,19,2,blue)+box(-5,-6,17,19,2,milk))+dot(3,3,4,coral),
    ngambek:outlined(box(-8,-12,16,24,1,'#d87451'))+dot(4,2,2,gold)+line('M10-5l3-4M11 0h4'),
  };
  function decal(id){
    return svg('decal',80,80,cast(gleam,11,20,.55)+cast(gleam,66,10,.42)+
      cast(motifs[id],id==='raja'?40:65,id==='raja'?9:64,1.05,id==='raja'?0:12),'xMidYMid meet');
  }
  function memory(id){
    const scenes={
      mager:cast(pillow,26,72,.9,-12),
      kenyang:cast(koi,29,24,1,-18)+cast(heart,91,26,.7)+outlined(path('M72 68h37l-6 12H78Z',coral))+line('M77 72h27',milk),
      tersangka:cast(motifs.rusak,23,28,1.1,-15)+cast(motifs.detektif,87,60,1.5),
      gemetar:line('M27 32l-5 9 5 9-5 9 5 9M90 33l5 9-5 9 5 9-5 9',ink,3)+cast(drop,76,23,.75,-18),
      jatuhmiskin:cast(crown,26,27,1,-32)+cast(motifs.dompet,91,71,1,24),
      kembar:cast(heart,58,26,.75)+cast(gleam,40,19,.6)+cast(gleam,76,19,.6),
      sahabat:cast(heart,22,35,.9,-18)+cast(heart,89,23,1,16)+cast(heart,101,44,.55),
      istimewa:repeat(4,i=>cast(gleam,[23,35,83,96][i],[43,20,24,56][i],i%2?.7:1.1)),
      basah:repeat(6,i=>cast(drop,[18,32,46,75,90,99][i],[48,29,14,18,34,54][i],i%2?.83:.61,14)),
      melolong:cast(moon,26,26,1.22)+cast(note,91,31,1.1,16)+cast(note,99,54,.54),
      rebah:cast(pillow,19,69,1.08,-25)+cast(pillow,98,70,1.05,24)+cast(snooze,31,28,.72),
      tenar:cast(flash,24,32,1.2)+cast(flash,94,24)+cast(flash,91,65,.65),
    };
    return svg('memory',116,96,scenes[id],'none');
  }
  const bunting=line('M-50-8Q0 9 50-8')+repeat(7,i=>cast(outlined(path('M-7 0H7L0 15Z',[coral,gold,mint,blue][i%4]),ink,1.3),14*i-42,-((i-3)**2)*.68,1,10-i*3));
  const balloon=outlined(path('M-7 11C-41-23-4-43 14-26Q30-11 7 11Z',coral)+box(-6,17,12,9,2,'#c67b44'))+
    path('M-3 10Q-19-20-1-31Q18-20 3 10Z',gold)+line('M-7 11l2 6M7 11l-2 6')+line('M-14-14q1-6 5-8',milk,3);
  const spinner=repeat(3,i=>cast(cast(koi,0,-13,.8),0,0,1,i*120))+outlined(dot(0,0,5,gold));
  const statue=outlined(box(-20,17,40,7,2,coral)+box(-14,-4,28,22,9,gold)+
    path('M-15-11L-14-23L-5-18Q0-20 5-18L14-23L15-11Q18 1 0 1Q-18 1-15-11Z',gold)+box(-20,-5,8,17,4,gold))+
    line('M-10-9q2-4 5 0M5-9q2-4 5 0M-3-5q3 4 6 0')+line('M-10 2H10',coral,3)+cast(coin,2,10,.65);
  function trophy(id){
    return svg('trophy',64,64,cast({bendera:bunting,kincir:spinner,balon:balloon,patung:statue}[id],32,34,id==='bendera'?.61:1.05),'xMidYMid meet');
  }
  const fireworks=c=>repeat(12,i=>cast(line('M0-8V-21',i%2?c:milk,2.5)+dot(0,-27,2,c),0,0,i%2?.75:1,i*30));
  function festival(...ids){
    const has=id=>ids.includes(id);
    let s='';
    if(has('bendera')) s+=line('M106 86V15M264 86V15',ink,3)+cast(bunting,185,28,1.58);
    if(has('balon')) s+=anim(cast(balloon,324,36,1.08),'float');
    if(has('kincir')) s+=line('M71 109V55',ink,4)+cast(anim(spinner,'spin'),71,54,1.25);
    if(has('patung')) s+=cast(statue,241,72,.82);
    return svg('festival',370,172,s,'xMidYMax meet');
  }
  function trim(season){
    const side=i=>{
      const x=i?339:31;
      const pair=(a,b)=>line(`M${x-14} 65v17M${x+14} 65v17`)+cast(a,x-14,81,.87)+cast(b,x+14,81,.87);
      if(season==='lebaran')return pair(i?lampion:ketupat,i?ketupat:lampion);
      if(season==='kemarau')return line(`M${x} 88l-8-18m8 18l12-14`,'#237568',4)+cast(flower,x-9,70)+cast(flower,x+12,74,.86);
      if(season==='hujan')return cast(umbrella,x,75,1.34,i?18:-18)+cast(drop,x+(i?-19:19),85,.6);
      return '';
    };
    const bulbs=line('M0 0Q44 16 88 0')+repeat(7,i=>cast(outlined(dot(0,3,4,[rose,gold,mint,blue][i%4]),ink,1.4)+dot(-1,2,1.6,milk),8+12*i,8-(i-3)*(i-3)*.6));
    return svg('trim',370,112,season==='tahunbaru'?cast(bulbs,56,39)+cast(bulbs,226,39):side(0)+side(1),'xMidYMax meet');
  }
  const rain=repeat(2,j=>anim(line(repeat(32,i=>`M${(i*73+31*j)%408} ${(i*39+17*j)%174-42}l-5 15`),'#e4f8ff',2),'rain'+j));
  const coins=repeat(4,i=>cast(coin+cast(gleam,10,-8,.62),[30,130,282,356][i],[31,38,28,35][i],i%2?.8:1.08));
  const nap=cast(pillow,313,34,1.45,-12)+cast(anim(snooze,'nap-sky'),351,21);
  const snowFall=repeat(2,j=>anim(repeat(23,i=>{
    const x=(i*73+31*j)%390,y=(i*61+29*j)%175-38;
    return i%3?dot(x,y,j?1.8:2.6,'#fff'):cast(line('M0-7V7M-6-3.5L6 3.5M-6 3.5L6-3.5','#fff',2.5),x,y,j?.66:1,i*17);
  }),'snow'+j));
  const spectrum=['#ff7884','#ffb55c','#ffe577','#65dfad','#65cfff','#b392f7'];
  const puff=path('M-14 6C-24 6-22-8-13-6C-10-18 5-17 8-8C20-11 24 6 14 6Z','#fffaf0')+
    flat('M-16 3Q0 0 16 3Q14 6 11 5H-12Z','#c2e6fc');
  const skyBow=group(spectrum.map((c,i)=>line(`M${45+i*8} 111a${150-i*8} ${99-i*8} 0 0 1 ${300-i*16} 0`,c,8.6)).join(''),'opacity=".78"')+
    cast(puff,64,110,1.8)+cast(puff,325,110,1.65);
  function rainbowBit(){
    return svg('rainbow-bit',48,44,line('M8 30a16 18 0 0 1 32 0',ink,15)+
      [spectrum[0],gold,spectrum[3],spectrum[5]].map((c,i)=>line(`M${4+i*3} 30a${20-i*3} ${22-i*3} 0 0 1 ${40-i*6} 0`,c,3.3)).join('')+
      outlined(cast(puff,11,35,.48)+cast(puff,37,35,.48),ink,5),'xMidYMid meet');
  }
  function levelBadge(tier){
    const t=[1,2,3,4].includes(tier)?tier:0;
    const rimColor=['#b88050','#cc5526','#abc3dd','#ffbd27','#77e1ee'][t];
    const edge='M24 46Q4 41 3 21V13Q4 8 10 8L24 2L38 8Q44 8 45 13V21Q44 41 24 46Z';
    const detail=t===4?repeat(6,i=>cast(path('M-10-14L0-20L10-14L0-10Z',spectrum[i]),24,24,1,i*60)):
      t?flat('M5 16L19 6L30 6L6 25ZM12 36L40 10L43 15L17 40Z',['','#ffa868','#e4f6ff','#ffed83'][t]):
        flat('M20 5L24 3L28 5V43L24 45L20 43Z','#ffe2a5')+line('M7 16l6-5M35 37l5-6','#90502c',2.6);
    return svg('level-badge',48,48,path(edge,rimColor)+detail+outlined(path(edge,'none'),ink,2.7)+
      outlined(dot(24,24,14.6,'#fff9e8'),ink,1.5)+
      (t===4?outlined(path('M17 6L20 2H28L31 6L24 12Z','#9efaff'),ink,2):''),'xMidYMid meet');
  }
  function weather(theme){
    const scene={salju:snowFall,pelangi:skyBow,hujan:rain,purnama:cast(moon,65,39,2.75),pasar:cast(bunting,55,12,1.12)+cast(bunting,335,12,1.12),malas:nap,gajian:anim(coins,'glint')};
    return svg('weather-sky',390,140,(scene[theme]||'')+anim(cast(fireworks(rose),186,31,.96)+cast(fireworks(gold),238,32,.72),'fireworks'),'xMidYMin meet');
  }
  function pavement(theme){
    const scene={
      hujan:cast(umbrella,26,14,.94,-16)+line('M45 23h35m220-7h42m-27 5h37',blue,3)+cast(drop,366,11),
      pasar:repeat(4,i=>cast(stall,[23,57,333,367][i],13,1.05)),
      purnama:cast(moon,30,13,.94)+cast(gleam,53,12,.73)+cast(note,358,13,.82),
      malas:cast(pillow,30,13,1.06)+cast(snooze,57,12,.75)+cast(pillow,352,13),
      gajian:cast(coin,25,13)+cast(coin,45,16,.88)+cast(gleam,63,10,.8)+cast(coin,352,14),
    };
    return svg('pavement',390,26,scene[theme]||'','none');
  }
  function postcard(id){
    const scenes={
      hujan:rain+cast(umbrella,52,87,2.4,-20)+cast(drop,256,89,1.55)+cast(drop,280,69),
      pasar:cast(bunting,64,43,1.45)+cast(bunting,250,43,1.45)+cast(stall,44,128,2.7)+cast(stall,267,132,2.4),
      purnama:cast(moon,62,78,2.9)+cast(note,242,76,1.6,17)+cast(gleam,275,106),
      malas:cast(pillow,71,126,2.6,-14)+cast(pillow,249,127,2.5,18)+cast(snooze,241,65,1.6),
      gajian:cast(coin,60,74,2,-18)+cast(coin,259,106,2.4)+cast(coin,34,119)+cast(gleam,245,56),
      lebaran:line('M53 0V64M258 0V76')+cast(ketupat,53,80,2)+cast(lampion,258,98,2),
      kemarau:cast(flower,49,108,2.5)+cast(flower,265,125,2.1),
      tahunbaru:cast(fireworks(rose),59,81,1.7)+cast(fireworks(gold),254,100,1.45),
    };
    return svg('postcard',314,170,scenes[id]+cast(gleam,20,54,.68)+cast(gleam,289,134,.86),'xMidYMid meet');
  }

  // Kartu pos 160x100. Kucing pengirim mengisi sisi kanan mulai sekitar x=80.
  const miniCat=(x,y,k,c=milk,sleep=false)=>move(
    path('M-11 0L-10-10L-4-6Q0-7 4-6L10-10L11 0Q14 10 0 10T-11 0Z',c)
    +line(sleep?'M-7 1q2 3 4 0M3 1q2 3 4 0':'M-5 0v2M5 0v2')
    +line('M-2 4q2 2 4 0',ink,1.5),'translate('+x+' '+y+') scale('+k+')');
  const gulls=line('M46 13q4-2 7 3q2-5 7-5M65 22q3-2 6 2q2-4 5-4','#475175',1.7);
  const beach=flat('M0 0H160V100H0Z','#84dcf3')+dot(129,18,13,'#ffdf60')
    +flat('M0 21Q4 12 11 15C13 3 29 3 31 15Q39 13 42 21ZM109 28q4-9 11-5q6-11 15 0q10-4 15 5Z',milk)+gulls
    +flat('M0 43Q20 34 35 43T80 43T120 42T160 38V80H0Z','#229dc5')
    +flat('M0 55Q20 47 40 55T80 55T120 55T160 55V80H0Z','#49d9ce')
    +line('M3 47h9m4 0h3M53 51h11m5 0h3M90 46h16m4 0h5M8 60h14m50 3h12','#c7fffa')
    +outlined(path('M94 14L77 35H94ZM97 21V35H108Z',milk)+path('M76 38h34l-6 5H81ZM94 14v7l-6 2Z',coral),ink,1.6)
    +flat('M0 66Q28 72 68 64T160 65V100H0Z','#ffdf99')
    +line('M0 66Q28 72 68 64T160 65',milk,4)
    +line('M9 86h3m4 6h5M60 92h4m6-5h2M37 78h5','#de9858',3)
    +flat('M28 88l4 1 3-4 1 5 5 1-5 2-1 4-3-4-5 1 3-4Z','#ff8560')
    +outlined(line('M151 66q-2-23-10-33','#89503d',6)
      +path('M141 33q-19-4-24 12l19-8q-7 5-6 16l12-16 14 12q-1-9-10-15l18 2q-4-11-18-7l10-15q-14 1-16 14q-7-11-19-8Z','#45bb76')
      +dot(140,36,4,'#b56138')+dot(147,35,3.5,'#df8651'));
  const shore=[
    // Garam tumpah di atas ombak.
    move(path('M-15-12Q-15-17-8-17H8Q15-17 15-12L11 12Q10 17 7 17H-7Q-10 17-11 12Z','#b2f3fe')
      +flat('M-12-7L11-12L8 13H-8Z','white')+box(-10,15,20,8,3,'#8397bf')
      +line('M-5 19h.2M0 19h.2M5 19h.2')+line('M-6-3q2-4 4 0M2-3q2-4 4 0')+dot(0,4,2,coral),'translate(32 36) rotate(-48)')
    +line('M53 54l1 1m4-5h.5M61 57l2 1m-8 3h1',milk,3)
    +path('M3 76Q16 59 33 67Q29 54 40 56Q39 64 50 66Q74 64 78 77Q65 72 58 80Q48 85 37 78Q20 72 3 76Z','#37bddf')
    +line('M10 71q11-9 23-4q-4-11 7-11M49 68q11-3 18 2',milk,4)+dot(21,57,3,milk)+dot(71,59,2,milk),
    // Sang raja mengintip dari balik benteng.
    line('M22 54V27')+path('M22 27l15 5-15 6Z',coral)+miniCat(48,44,1.15,'#ff9a51')
    +path('M39 36l-3-12 8 5 5-9 5 9 7-5-3 12Z',gold)+line('M40 41l5 2m6 0 5-2')
    +path('M19 83V55H75V83Z','#da8942')
    +path('M12 84l3-24-3-2V48h7v5h7v-5h7v10l-3 2 3 24ZM56 84l3-24-3-2V48h7v5h7v-5h7v10l-3 2 3 24Z','#ffc65c')
    +path('M37 83V73a8 8 0 0 1 16 0V83ZM20 65h5v7h-5ZM64 65h5v7h-5Z','#7f4537')
    +line('M10 85h68','#ffbf56',5)+line('M17 58h11M61 58h11M37 59h14',milk),
    // Satu capit terulur ke arah pengirim.
    line('M26 71l-10-10M54 68Q65 67 69 49M25 75l-12 5m15 1-8 6m34-11 13 4m-16 1 9 7',ink,4)
    +path('M24 63Q7 69 9 50l8 6 6-8Q30 56 24 63ZM63 53Q46 42 61 28l5 13 13-10Q85 55 63 53Z','#ff5753')
    +path('M18 73C18 54 60 54 60 73C60 88 18 88 18 73Z','#ff7053')
    +dot(30,60,6,milk)+dot(46,60,6,milk)+line('M32 59v2m16-2v2',ink,3)+line('M34 71q5 7 10 0')
    +line('M51 27l-4-4m26 1 2-5M82 27l4-3',milk,3)
  ];
  const ridge=flat('M0 0H160V100H0Z','#ffbd98')+dot(115,22,16,'#fff09d')
    +flat('M0 19Q10 9 22 16Q31 4 45 17H67L74 21H0ZM91 32l8-4h28q9-10 19-3l14-2v9Z',milk)
    +flat('M0 68L33 28L61 56L87 19L124 59L147 31L173 68V90H0Z','#9c86b1')
    +outlined(path('M39 74L83 12L136 75Z','#6578a5')+path('M65 37L83 12L104 37L92 34L86 42L79 33L74 39Z',milk))
    +flat('M0 61Q22 47 51 60T115 56L160 42V100H0Z','#368477')
    +flat('M0 74Q35 59 86 70T160 59V100H0Z','#94ce77')
    +flat('M85 64Q115 28 160 38V64Z','#368477')
    +outlined(path('M-5 70L4 45L13 70ZM8 73L19 37L30 73ZM124 61L135 33L145 61ZM137 65L152 22L166 65Z','#226558')
      +path('M104 39l13-17 19 17Z','#ffa34f')+path('M109 39l8-12 5 12Z',ink))
    +line('M5 89l4 3 2-6M69 88l2 4 5-5M26 95l-2-4','#39785b',2.5)
    +line('M14 83h1M65 94h1M78 80h1','#ffed89',4);
  const hikes=[
    flat('M0 53Q4 42 18 46Q27 29 45 45Q57 33 71 48Q84 40 94 51Q123 41 160 51V83H0Z','#fffaf0')
    +line('M0 61h23m50-5h36M9 70h26m21-5h24','#c5dae6',4)
    +path('M-5 103L34 72L52 69L87 103Z','#736b8d')+path('M16 86L34 72L52 69L69 85L48 81L36 89L31 82Z',milk)
    +line('M40 72V13',ink,4)+dot(40,12,3,gold)+path('M40 16Q50 9 62 16T85 16L78 28L83 39Q74 44 61 38T40 38Z',coral)
    +plain(miniCat(57,27,.7))+line('M6 78h19M66 76h17M47 94h43',milk,5),
    path('M15 79Q11 32 41 32Q71 30 73 79Z','#e45348')+dot(41,28,10,milk)
    +line('M23 59q2-13 8-17M64 59q-2-13-9-17','#ff9072',4)
    +miniCat(44,55,1.6,'#ffd18b',true)+box(11,66,65,19,8,'#ff7760')
    +line('M19 73v6m9-6v6m9-6v6m9-6v6m9-6v6m9-6v6','#c43e45',3)
    +line('M62 27h8l-8 8h8M48 10h7l-7 7h7',ink,2.5),
    path('M5 80L27 28L41 40L57 29L74 80Z','#9080b6')
    +path('M17 52L27 28L41 40L57 29L65 52L53 46L45 52L31 45Z',milk)
    +line('M28 58q3-6 6 0m12 0q3-6 6 0')+dot(40,66,5,'#ff8691')
    +line('M67 50q7 4 4 12M73 44q11 8 6 20',milk,3)
    +path('M82 44Q78 31 88 31V17l14-3v15q-2 9-10 5q-4-6 6-7v-7l-6 1v13Q91 44 82 44Z',gold)
  ];
  const fair=flat('M0 0H160V100H0Z','#39376e')+dot(126,16,10,'#fff59d')
    +star(106,23,.65)+star(150,10,.85)+star(86,8,.6)
    +flat('M0 58L22 41L43 58L67 41L89 57L111 34L130 51L152 36L170 54V100H0Z','#aa6493')
    +flat('M0 76H160V100H0Z','#67538b')
    +line('M0 3Q48 29 89 14T160 22',ink,2.5)
    +repeat(10,i=>dot(6+i*16,[6,12,16,18,18,15,10,9,12,18][i],3.5,[gold,'#ff8894','#7ff6dc'][i%3]))
    +outlined(path('M90 55h71v22H90Z','#ffdf89')+path('M85 55l8-14h64l8 14Z','#29b4ad')
      +path('M97 55l6-14h10l-3 14ZM123 55V41h10l3 14ZM148 55l-5-14h9l7 14Z',milk)
      +line('M82 62L93 32M82 62L79 35M82 62L70 31',ink,1.5)
      +dot(91,31,7,gold)+dot(70,30,8,coral)+dot(81,25,7,'#66e3df'))
    +line('M10 94h12m41-3h12m-36 5h5M5 82h4M82 83h5','#da8cb1',3);
  const wheel=path('M19 87L43 42L68 87H58L43 58L29 87Z','#59dccc')
    +dot(43,46,31,'none',' stroke="'+ink+'" stroke-width="7"')+line('M43 15v62M12 46h62M21 24l44 44M21 68l44-44','#ffae68',2.5)
    +dot(43,46,31,'none',' stroke="'+gold+'" stroke-width="3"')+dot(43,46,11,coral)+plain(star(43,46,1.5))
    +[[43,15],[65,24],[74,46],[65,68],[43,77],[21,68],[12,46],[21,24]].map(([x,y],i)=>
      (i===7||i===2?miniCat(x,y-3,.52):'')+box(x-7,y,14,9,4,[coral,'#4ee0c9',gold][i%3])).join('');
  const fairStall=box(11,28,66,58,3,'#773e5b')+path('M6 32L12 15H75L82 32Q77 42 67 33Q59 42 51 33Q43 42 35 33Q27 42 19 33Q9 41 6 32Z',coral)
    +flat('M20 32L24 16H35V32Q27 41 20 32ZM52 32L51 16H63L66 32Q59 40 52 32Z',milk)
    +box(8,74,72,13,3,'#ffa84e')+line('M13 79h61',milk);
  const mask=(x,y,k,c,accent)=>move(path('M-13 0L-14-13L-5-8H5L14-13L13 1Q11 10 0 13Q-12 10-13 0Z',c)
    +line('M-9-5l4 2M9-5L5-3M0-7v3',accent,2.8)
    +line('M-9 0q2 5 6 2M9 0Q7 5 3 2',ink,2.5)+line('M-2 6h4',accent,2.5),'translate('+x+' '+y+') scale('+k+')');
  const rides=[
    wheel,
    fairStall+box(38,46,9,28,4,'#79e8db')+box(18,55,7,19,3,milk)+box(63,55,7,19,3,milk)
    +line('M28 55C22 65 68 65 58 53',ink,7)+line('M28 55C22 65 68 65 58 53',gold,3.5)
    +move(path('M-18 0Q-7-16 8-1L18-8V8L8 1Q-7 16-18 0Z','#ff9051')+dot(-9,-1,1.4,ink)+line('M0-4q-4 4 0 8',milk),'translate(42 46) rotate(-9)')
    +plain(star(16,44,1)+star(70,41,1.2)),
    fairStall+mask(25,49,.78,'#ffb344',coral)+mask(61,49,.78,'#8fe3da','#35538f')
    +mask(43,63,1.29,milk,coral)+plain(star(18,66,.9)+star(69,66,.9))
  ];
  const earth=dot(0,0,15,'#5abdee',' stroke="#c5fcff" stroke-width="2"')
    +flat('M-14-3Q-12-13-3-14L2-8L-6-3L-5 3ZM4 14L2 5L8 0L7-7L13-5Q18 7 4 14Z','#7dda8a')
    +line('M-9-6h7M4 7h5',milk,1.4);
  const orbit=flat('M0 0H160V100H0Z','#252251')
    +flat('M-5 53Q40 42 91 8L121 0H155Q70 55 0 65Z','#433374')
    +star(12,19,1)+star(69,9,.8)+star(90,33,1.1)+star(149,12,.7)+star(23,48,.8)
    +line('M9 37h.2M27 8h.2M42 22h.2M58 40h.2M77 24h.2M105 8h.2M152 34h.2M17 59h.2M34 36h.2M63 56h.2',milk,2.5)
    +flat('M0 72Q49 44 160 66V100H0Z','#dedaf5')
    +line('M0 72Q49 44 160 66','#fff8ec',3)
    +flat('M7 89a10 4 0 1 0 20 0a10 4 0 1 0-20 0M62 67a8 3 0 1 0 16 0a8 3 0 1 0-16 0M44 96q17-12 36 0Z','#aba3d1')
    +line('M10 88q6-5 14-1M50 94q12-7 24 0','#837ab0')
    +outlined(move(path('M-6 4L-11 14L0 10L11 14L6 4Z',coral)+path('M-5 10Q-10-7 0-16Q10-7 5 10Z',milk)
      +path('M-5-7L0-16L5-7Z',coral)+dot(0,1,3,'#5adbea')+path('M-3 13L0 22L3 13Z',gold),'translate(144 25) rotate(32)'),ink,1.6);
  const lick=(x,y)=>move(path('M-9 3Q-10-2-2-6Q5-9 8-5Q11 0 2 5Q-6 9-9 3Z','#f596ba')
    +line('M-4 3l5-4','#be588d')+line('M1-4h3',milk),'translate('+x+' '+y+')');
  const lunar=[
    line('M29 55l-5 12m20-10-2 17m13-21 3 10',milk,3)
    +move(path('M-12 5Q-26-8-25 3L-14 16L-16 25Q-12 31-5 22H5Q12 31 16 25L14 16L25 3Q26-8 12 5Z',milk)
      +box(-7,11,14,8,2,coral)+dot(0,-4,19,'#97ecf5',' stroke="#fff6df" stroke-width="4"')
      +miniCat(0,-4,1.16,'#ffad45')+line('M-13-13l3-3',milk,3),'translate(44 31) rotate(17)')
    +path('M31 81q8-14 23 0Z','#c68545')+path('M26 80H59L55 89H30Z',coral)+plain(fish(42,84,.68,milk)),
    move(path('M-17-1L9-13L18-4V10H-17Z',gold)+path('M-17-1L9-13L18-4Z','#fff19c')
      +dot(-9,4,2,'#de853a')+dot(6,3,3,'#de853a')
      +line('M-15-14L16 14M-15 14L16-14',coral,5),'translate(46 30) rotate(-8)')
    +lick(24,72)+lick(48,65)+lick(42,83)+lick(67,81)+plain(star(13,63,1)+star(57,73,.7)),
    move(earth,'translate(44 39) scale(1.62)')
    +path('M29 32V12L38 18H50L59 12V32Z',coral)+box(31,28,26,21,2,'#ffca75')
    +path('M40 49V40Q44 36 48 40V49Z',ink)+line('M36 33h2m5 0h2m5 0h2',ink,3)
    +line('M24 15l-6-4M64 15l5-6M18 23l-6-1',gold,3)
    +path('M31 103Q38 87 32 82C21 70 31 66 38 72C37 60 46 61 47 70Q59 61 57 74Q67 77 52 89L53 103Z',milk)
    +flat('M36 81q6-12 13 0q-4 6-13 0Z','#f68f93')+line('M22 68l-4-4m44 8 5-4',ink,2.5)
  ];
  const placeArt={
    pantai:shore.map(s=>beach+outlined(s)),
    gunung:hikes.map(s=>ridge+outlined(s)),
    malam:rides.map(s=>fair+outlined(s)),
    bulan:lunar.map((s,i)=>orbit+(i===2?'':move(earth,'translate(112 20)'))+outlined(s))
  };
  const place=(id,n=1)=>svg('place',160,100,placeArt[id]?.[n-1]||placeArt.pantai[0],'xMidYMid slice');
  function treat(need) {
    const food=dot(48,88,7,'#bc6741')+dot(60,85,8,'#ee9244')+dot(71,89,7,'#bc6741')
      +path('M35 90H84L78 105H41Z',coral)+line('M40 94H79',milk,3)
      +anim(dot(45,82,3,gold)+dot(73,79,3,gold),'crumb');
    const foam=repeat(7,i=>anim(dot(17+i*14,48+i%3*13,7+i%3,'#b7f3ff')+dot(15+i*14,45+i%3*13,3,'white',' stroke="none"'),'bubble'));
    const ball=dot(24,87,12,coral)+line('M15 82q12 1 16 12M20 78l13 10',milk,2.4);
    return svg('treat',120,124,outlined(need==='main'?ball:need==='bersih'?foam:food,ink,2.5),'xMidYMax meet');
  }
  // Bibir wadah digambar terakhir supaya badan benar-benar terbenam.
  function napping(id,type,warm) {
    if(!Object.hasOwn(breeds,type)) type='oren';
    const k=breeds[type], aqua='#69d7cf', blue='#77bfea', wood='#cb7951';
    let back='',front='',top='';
    const curl='M54 39Q77 39 73 24Q71 19 67 22';
    const tail=line(curl,ink,10)+line(curl,k.tailColor||k.fur,6.6)+(k.stripe?line('M69 28l7 1M67 34l4 4',k.shade,2.6):'');
    switch(id){
      case 'pot':
        back=path('M13 39Q-3 29 6 14Q21 18 17 37M48 31Q39 9 58 7Q64 22 48 31','#55bd78');
        front=path('M13 40H70L64 59Q63 63 57 63H26Q20 63 19 59Z',wood)+box(10,37,63,9,3,'#ff9862')+line('M23 51l6 6 6-6 6 6 6-6 6 6 6-6',milk,3);
        top=path('M30 17Q22 5 36 3Q44 14 30 17Q43 8 50 19Q37 25 30 17','#80d653');
        break;
      case 'laci':
        back=box(4,23,75,30,3,wood)+box(8,28,67,21,2,'#633d46');
        front=path('M4 36L14 45H69L79 36V52L69 62H14L4 52Z',wood)+box(13,43,57,19,2,'#f8b465')+box(31,48,21,6,3,wood);
        top=repeat(2,i=>move(line('M0 0v9h4M0 6h3',ink,5)+line('M0 0v9h4M0 6h3',gold,2)+dot(0,-3,4,gold)+plain(dot(0,-3,1.6,ink)),'translate('+(55+i*11)+' '+(49-i*4)+') rotate('+(i?14:-12)+')'));
        break;
      case 'panci':
        front=box(13,55,59,9,3,'#71849d')+dot(42,60,3,milk)+line('M42 60v-2')+box(2,39,80,6,3,'#65728b')+box(11,36,62,20,7,coral)+box(9,35,66,6,3,milk)+line('M17 45q0 6 7 6',milk,3);
        top=move(path('M4 16V10C-5 8 0-3 6 1C9-6 19-4 18 2C26 0 27 11 20 11V16Z','white')+box(3,14,18,5,1,milk),'translate(55 41) rotate(12 12 9)');
        break;
      case 'karung':
        back=box(9,29,64,20,8,'#ae7247');
        front=path('M12 43L6 33L24 39L35 36L47 42L66 35L77 36L71 43Q85 63 67 63H17Q-1 63 12 43Z','#ffcf80')+line('M12 43Q40 50 71 43',wood,3)+box(25,46,33,16,5,coral)+path('M32 54Q32 47 38 49Q42 44 46 49Q51 48 51 54Z',milk)+path('M31 54H52Q42 68 31 54',aqua);
        break;
      case 'bak':
        front=dot(20,60,4,gold)+dot(65,60,4,gold)+path('M8 41Q10 58 24 58H59Q73 58 76 41Z',blue)+box(4,36,76,8,4,'#dbfaff')+line('M17 48l5 5h10',milk,3);
        top=path('M58 38L51 34L58 32',coral)+path('M59 40C49 24 74 21 70 36L77 33Q80 47 65 47Q52 47 59 40Z',gold)+plain(dot(61,32,1.5,ink))+line('M65 41l5-1','#e78932');
        break;
      case 'handuk':
        front=[aqua,milk,coral].map((c,i)=>move(box(0,0,65,10,5,c)+line('M54 5h7M8 1v8M12 1v8',ink,1.4),'translate('+(i===1?12:6)+' '+(54-i*9)+')')).join('');
        top=move(box(0,0,26,14,7,milk)+dot(19,7,7,aqua)+line('M20 8q-4-2 0-4q5 0 2 6',ink,1.4),'translate(45 30) rotate(8)');
        break;
      case 'bola':
        back=repeat(5,i=>dot(10+i*16,35,8,[blue,gold,aqua,coral,blue][i]));
        front=repeat(5,i=>dot(10+i*16,i===0||i===4?39:47,8,[gold,blue,coral,aqua,gold][i]))+repeat(4,i=>dot(17+i*17,54,9,[coral,aqua,gold,blue][i])+plain(dot(14+i*17,51,2,milk)));
        break;
      case 'perosotan':
        back=line('M7 56L21 12H32M11 42H26M15 30H27M26 13V56',ink,8)+line('M7 56L21 12H32M11 42H26M15 30H27M26 13V56',aqua,4);
        front=path('M16 35C39 33 48 55 77 52Q84 51 81 61C45 70 32 44 16 46Z',gold)+line('M20 41C40 41 48 62 77 58',coral,4);
        break;
      case 'timbangan':
        front=box(14,41,56,22,5,aqua)+path('M29 53Q42 42 55 53L50 60H34Z',milk)+line('M42 58l7-6',coral,2.6);
        top=path('M9 36Q1 53 18 52Q27 52 26 41M59 39Q57 54 70 51Q80 49 74 36',k.fur);
        break;
      case 'tas':
        back=box(30,11,27,17,6,'none',' stroke-width="5"')+box(9,22,65,30,7,'#755366');
        front=path('M11 42L4 35L41 41L78 35L72 42Q85 63 69 63H14Q-2 63 11 38Z','#3e8094')+box(6,40,70,6,3,aqua)+box(15,42,6,12,1,gold)+box(62,42,6,12,1,gold)+dot(41,52,11,milk)+flat('M38 44h6v5h5v6h-5v5h-6v-5h-5v-6h5Z',coral);
        break;
    }
    const quilt=path('M32 36Q48 8 65 23Q74 31 69 45L34 47Z',coral)
      +line('M47 26l4 17M57 21l5 21M44 33l23-5M46 41l22-5','#ffbe82',4)
      +line('M41 35Q49 18 59 21',milk,4);
    const body=path('M10 40C7 16 66 6 71 34Q75 47 53 46H22Z',type==='astro'?milk:type==='sphynx'?'#3494b6':k.fur);
    const head=move(outlined(catHead(type,k,'sleep',''),ink,3.7),'translate(4 3) rotate(-8 25 22) scale(.44)');
    const z='M56 10h6l-6 6h6M68 3h9l-9 10h9';
    const sign=warm?path('M71 16C54 7 66-2 71 5C78-3 86 8 71 16Z',coral):line(z,milk,4.5)+line(z,ink,2.5);
    const sleeper=tail+(id==='bola'?'':body)+(warm?quilt:'')+head;
    const tucked=id==='perosotan'?move(sleeper,'translate(7 9) rotate(10 40 30) scale(.93)'):sleeper;
    return svg('napping',84,66,outlined(back+tucked+front+top+sign,ink,1.8),'xMidYMid meet');
  }

  function neighbor(look) {
    const shy=look==='senyum', home=look==='betah', away=look==='cuek';
    const fur='#a48778', dark='#67515a', cloth='#26978b';
    const tail=anim(line('M79 102Q112 109 105 78',ink,17)+line('M79 102Q112 109 105 78',dark,11),'tail');
    const shoes=[27,68].map(x=>move(box(0,0,26,15,7,'#ed8951')+box(2,-5,22,15,7,milk)+line('M2 8L13 1L24 8',ink,4),'translate('+x+' 103)')).join('');
    const body=path('M32 62Q-1 111 44 108H78Q111 109 87 62Z',fur)+path('M43 72Q22 108 61 107Q98 108 74 72Z',milk);
    const sarong=path('M19 94Q59 85 79 57L94 71Q76 97 40 104L40 114L20 110Z',cloth)
      +line('M27 97l-2 12M40 90l6 10M55 83l7 11M68 74l9 10M80 62l9 11',gold,4)
      +line('M23 102Q64 94 87 67','#a3f2ce',3);
    const eyes=[40,78].map(x=>move(away?path('M-9 0h18Q4 16-6 6Z',ink)+line('M-10 0h19',ink,4):home||shy?line(home?'M-8 3q8-14 16 0':'M-7 1q7 7 14 0',ink,4):dot(0,0,9,milk)+plain(dot(4,0,6,ink)+dot(5,-2,2,'white')),'translate('+x+' 44)')).join('');
    const faceArt=line('M29 34l13-3M73 31l12 3',dark,5)+anim(eyes,'eyes')+
      plain(dot(30,55,5,shy||home?'#ff8784':'#cf9184')+dot(87,55,5,shy||home?'#ff8784':'#cf9184'))+
      (home?path('M48 62H70Q59 84 48 62',coral):line(shy?'M51 65q8 9 16 0':'M54 67h10',ink,3))+
      flat('M59 55C48 43 43 66 30 55Q35 73 59 61Q83 73 88 55C75 66 70 43 59 55',ink)+path('M53 51Q59 47 65 51L59 56Z','#ffab93');
    const head=path('M16 36Q10 17 20 7L42 19Q57 14 76 19L97 8Q106 18 101 36C126 88-5 92 16 36Z',fur)
      +flat('M21 31L21 15L35 23ZM84 23L96 15L96 31Z','#efa58c')+flat('M40 20Q60 13 78 20L69 28L63 22L56 29L51 22L46 27Z',dark)
      +flat('M22 59Q58 37 95 59Q86 75 59 75Q30 75 22 59',milk)+move(faceArt,away?'translate(-11 0)':'translate(0 0)');
    const pillow=move(path('M1 8Q-6-5 7 0Q21-3 33 0Q46-5 39 8V26Q46 39 33 33Q18 37 7 33Q-6 39 1 26Z','#b7eaff')+line('M7 7L10 10M33 26L30 23','#519acd',3)+dot(4,16,7,fur),'translate(70 76) rotate(-10 20 17)');
    return svg('cat art-neighbor',120,124,anim(anim(outlined(tail+body+shoes+sarong+anim(move(head,away?'rotate(-7 58 50)':'rotate(3 58 50)'),'head')+(home?pillow:''),ink,3.1),'breath'),'whole'),'xMidYMax meet',' data-pose="sit" data-mood="'+(home?'happy':away?'meh':'ok')+'"');
  }
  const partyFish=path('M32 17Q43-6 73 14L87 6L85 26L73 19Q45 37 32 17Z','#ff7964')+
    line('M53 9q-6 8 0 15M63 12q-4 6 0 10',milk,4)+plain(dot(42,16,3,ink));
  // Lubang topeng cukup lebar untuk mata miring dan helm Astro.
  const partyMask=path('M9 31Q32 41 57 39Q82 41 105 31Q100 75 66 61L57 56L48 61Q14 75 9 31Z M20 47Q39 36 52 49Q41 68 20 54Z M94 47Q75 36 62 49Q73 68 94 54Z','#ae62d0',' fill-rule="evenodd" stroke-width="2"')+
    path('M50 39l7-9 7 9-7 10Z',gold)+plain(star(18,40,.8)+star(96,40,.8));
  const at=(s,x,y,z=1,r=0)=>move(s,'translate('+x+' '+y+') rotate('+r+') scale('+z+')');
  // Tetapkan ukuran SVG anak agar posisi mulut dan benda tidak bergeser.
  const actor=(type,x,y,z,mood,pose,hat,r=0)=>at(cat(type,{still:true,mood,pose,hat})
    .replace('<svg ','<svg width="120" height="124" '),x,y,z,r);
  const crescent=outlined(path('M4-13A14 14 0 1 0 14 7Q-6 10 4-13Z',gold));
  const ornaments={
    piyama:[crescent,star(0,0,2)], ikan:[at(outlined(partyFish,ink,4),-52,-16,.9),outlined(dot(0,0,7,'#91edff'))+dot(-2,-2,2,'white')],
    dansa:[note,outlined(dot(0,0,13,'#91edff')+line('M-12 0h24M0-12v24M-10-7h20M-10 7h20M-7-10v20M7-10v20','#5685c6',1.6))],
    topeng:[at(outlined(partyMask),-23,-19,.4),heart]
  };
  function fest(id){
    const [type,c]=({piyama:['persia','#58559f'],ikan:['oren','#50cfc5'],dansa:['belang','#fb7788'],topeng:['siam','#9261bf']})[id];
    const sleep=id==='piyama', dance=id==='dansa';
    return svg('fest',112,112,outlined(dot(56,57,49,c))+star(13,58,1.5)+star(93,84,1.8)+
      actor(type,dance?5:10,sleep?9:dance?23:15,.77,'happy',sleep?'sleep':'sit',id,dance?-10:0)+
      at(ornaments[id][0],19,20,1,-20)+at(ornaments[id][1],92,17,1,16)+
      (sleep?at(pillow,73,96,1.22,-6):dance?at(note,20,90,.9,12):id==='ikan'?at(ornaments.ikan[0],57,93,1.2,-8):at(heart,55,92,1.3)));
  }
  function garland(id){
    return svg('garland',370,112,repeat(2,j=>at(line('M12 8Q77 46 142 8',ink,3)+line('M12 8Q77 46 142 8',gold,1)+
      repeat(5,i=>at(ornaments[id][i%2],25+i*26,33-3*(i-2)**2,.68,(2-i)*-10))+
      repeat(4,i=>dot(38+i*26,25-4*(i-1.5)**2,3,milk)),216*j,0)),'xMidYMax meet');
  }

  const letter=outlined(box(-21,-14,42,28,3,milk)+line('M-20-12L0 3L20-12'))+at(heart,0,2,.57);
  const steps=outlined(path('M0 60H160V100H0Z','#d88766')+line('M0 72H160M0 88H160',milk,4));
  const mic=outlined(path('M-3 0H3L2 19H-2Z','#7286bc')+dot(0,-4,7,'#b2deed'))+line('M-5-4H5');
  const feather=outlined(path('M-8 5Q-10-7 9-6Q10 5-8 5Z',milk))+line('M-11 8L3-2',ink,1.4);
  const rays=line('M-7 3l-6-7M0 0v-10M7 3l6-7',gold,4);
  const dish=at(outlined(partyFish,ink,3),-44,-13,.8);
  const morning=outlined(dot(0,0,10,gold))+line('M-16 0h2M14 0h2M0-16v2M0 14v2M-11-11l1 1M10 10l1 1M-11 11l1-1M10-10l1-1','#ed813c',3);
  function drama(id, part, a, b){
    const n=['1','2','3','a','b'].indexOf(String(part)), pick=(...x)=>x[n];
    const night=id==='nyanyi';
    let back=box(0,0,160,100,10,night?'#45406e':'#ffe5b7')+
      box(0,66,160,34,9,night?'#9178ba':'#e9ab77')+line('M1 68H159',milk,3);
    let front='', left=[6,23,.56,'ok'], right=[88,23,.56,'ok'];
    const pair=(ma,mb)=>{left[3]=ma;right[3]=mb;};
    if(id==='ikan'){
      pair(pick('happy','happy','ok','happy','meh'),pick('ok','happy','meh','happy','happy'));
      back+=outlined(box(92,5,60,67,5,'#77cbbd')+dot(143,40,4,gold));
      front=pick(at(note,66,20,.85,12)+at(dish,87,84,1,8),
        at(heart,80,22)+outlined(path('M57 80Q64 65 80 70L76 76L82 81L78 87Q64 91 57 80Z',coral))+dot(65,79,2,ink)+line('M22 56l-4 10M53 56l4 10','#54c6ef',4),
        at(dish,38,61,.93,12)+repeat(3,i=>dot(95+10*i,17,3,ink)),
        outlined(box(48,77,64,18,9,milk))+at(dish,67,83,.62,-15)+at(dish,94,83,.62,15)+at(heart,80,25),
        line('M62 62q14-6 5-15t6-15M74 65q14-6 8-14t5-14','#73983e',3)+at(dish,80,18,.65));
    } else if(id==='bantal'){
      pair(pick('sad','meh','meh','happy','happy'),pick('ok','sad','meh','happy','happy'));
      if(n===0){right=[86,-9,.59,'ok','sleep'];back+=at(pillow,115,84,1.31)+at(pillow,112,68,1.23,-7);}
      if(n===3){left=[24,3,.52,'ok','sleep'];right=[76,3,.52,'ok','sleep'];back+=at(pillow,80,75,1.85);}
      front=pick(at(rays,40,19),
        outlined(path('M4 77Q27 54 64 70L75 93H4Z','#6bcbd6'))+star(32,79,1.5)+line('M86 34l-5 8 6 8-5 8M151 34l5 8-6 8 5 8','#559edd',3),
        at(pillow,57,70,1.2,-36)+at(pillow,99,62,1.2,41),
        at(pillow,20,86,.94,-9)+at(pillow,140,86,.94,9)+at(heart,80,18,.75),
        at(pillow,80,99,2.1)+at(heart,80,33)+at(rays,80,17));
      if(n===2||n===4)front+=repeat(6,i=>at(feather,13+26*i,11+i%3*9,.8,i*47));
    } else if(id==='surat'){
      pair('happy',n>1?'happy':'ok');
      if(n===2||n===3)back+=steps;
      if(n===2){left=[4,2,.55,'meh'];right=[94,37,.48,'ok'];}
      if(n===3){left[0]=19;right[0]=73;back+=at(morning,25,22)+outlined(box(122,6,34,42,3,'#86dfea'))+actor('kecap',122,8,.28,'meh');}
      if(n===4)left=[1,12,.65,'ok','sleep'];
      front=pick(at(letter,111,76,1,9)+at(heart,71,21,.8),
        at(letter,81,73,1.35,-9)+paw(83,74,.96,coral)+paw(42,77,.83,coral),
        at(letter,114,83,.75)+at(crescent,78,19,.83)+line('M60 18h6M57 24h5',ink),
        at(heart,80,20),at(letter,101,75,1,-10)+repeat(3,i=>at(heart,21+20*i,26-i%2*14,.7,i*25)));
    } else if(id==='jendela'){
      back+=outlined(box(40,5,80,62,6,n===2?'#989fb9':'#85dcef')+box(34,61,92,8,3,milk))+
        (n===2?plain(dot(72,29,12,milk)+dot(85,24,14,milk)+box(60,28,44,13,6,milk))+line('M72 45l-3 7M84 45l-3 7M96 45l-3 7','#4678ab',3):at(morning,80,25));
      pair('meh','meh');
      if(n===0)front=at(rays,80,61);
      if(n===1)front=outlined(box(48,53,64,42,4,milk)+box(48,53,64,9,3,coral)+line('M80 62V95'))+at(morning,64,78,.77)+at(morning,96,78,.77);
      if(n===2){left[0]=17;right[0]=76;front=line('M72 53l9 5-6 6 10 5',coral,3);}
      if(n>=3){
        back+=outlined(box(12,48,136,45,12,'#dc6680')+box(6,71,148,22,9,'#ff99a6'));
        left=n===3?[20,21,.5,'happy']:[30,1,.51,'ok','sleep'];
        right=n===3?[81,21,.5,'happy']:[57,18,.57,'ok','sleep'];
      }
    } else if(id==='nyanyi'){
      pair('happy',n===0||n===2?'meh':'happy');
      back+=at(moon,80,18)+repeat(6,i=>star(10+i*28,9+i%2*12,.8));
      front=at(mic,52,62,1,32)+at(note,22,22,.75,-17);
      if(n===0)front+=outlined(box(73,0,14,100,1,'#c48474'))+at(rays,92,49,.7,-90)+
        outlined(dot(80,18,14,milk))+line('M80 7V18L87 14');
      else front+=at(mic,109,62,1,-32)+at(note,133,19,.8,19);
      if(n===2)front+=outlined(box(47,70,66,24,4,milk))+line('M53 77h54M53 85h54M60 73l41 17M60 90l41-17',coral,3);
      if(n===3)front+=outlined(box(61,48,38,52,3,'#999ac1'))+box(66,53,28,47,1,ink)+actor('oren',64,59,.28,'sad')+line('M70 48l10-8 10 8',gold,3);
      if(n===4)front+=repeat(4,i=>actor(['oren','telon','siam','belang'][i],i*39,57,.35,'ok','sleep'));
    } else if(id==='kotak'){
      const carton=outlined(box(14,58,132,36,2,'#e8a55b')+path('M14 58H146L156 70H4Z','#ffd68a'));
      left=[22,8,.52,'ok'];right=[75,8,.52,'ok'];
      front=carton;
      if(n===0){left=[1,1,.53,'ok','sit','',-9];front+=at(rays,107,17,.7);}
      if(n===1)front+=line('M80 59V93',milk,4)+line('M110 65Q91 92 65 77',ink,13)+line('M110 65Q91 92 65 77',breeds[b]?.fur||gold,9);
      if(n===2){pair('meh','meh');front=outlined(path('M5 63L68 74L56 82L72 92H5ZM155 63L91 74L102 83L87 92H155Z','#e8a55b'))+repeat(3,i=>dot(70+i*10,16,2.5,ink));}
      if(n===3){left=[7,14,.45,'happy'];right=[40,12,.47,'happy'];front=at(carton,-10,-5,1.12)+at(heart,44,13,.65);}
      if(n===4){pair('happy','happy');front+=outlined(path('M25 43L41 40L84 79L122 39L136 45L92 85L96 100H73L76 85Z','#ffe88b',' opacity=".88"'))+paw(84,94,.8,coral);}
    }
    return svg('drama',160,100,back+actor(a,...left)+actor(b,...right)+front);
  }
  // Benda permainan bertumpu di tengah bawah kotak gambar.
  function jumpingFish(rare){
    const fin=rare?'#ff8831':'#368ac0';
    return outlined(path('M18 14Q19 3 32 8L37 16M23 29Q29 39 36 27',fin)+
      path('M41 18Q49 10 56 12L53 21L57 30Q49 32 41 25Q21 40 5 24Q1 19 7 15Q24 1 41 18Z',rare?gold:'#65dada')+
      flat('M6 22Q22 27 40 22Q21 38 6 22',milk)+line('M20 13Q25 20 20 28')+
      path('M27 19Q36 16 33 21L28 24',fin)+plain(dot(13,18,3,ink)+dot(14,17,1,'white')),ink,2.6)+
      (rare?outlined(path('M42 1L45 8L52 10L45 13L42 20L39 13L32 10L39 8ZM12 27L14 31L18 33L14 35L12 39L10 35L6 33L10 31Z','#fffbd1'),'#a85319',1.6):'');
  }
  const thong=move(outlined(path('M5 19Q4 7 20 7L44 11Q56 12 56 22Q56 34 42 33L18 35Q4 34 5 19Z','#a93b54')+
    path('M5 17Q6 3 22 5L45 9Q58 11 55 21Q54 29 41 28L19 31Q4 31 5 17Z',coral)+
    line('M33 9Q20 10 16 18Q23 25 34 26',ink,7)+line('M33 9Q20 10 16 18Q23 25 34 26',milk,3.5)+dot(16,18,3,gold),ink,2.6),'rotate(-17 30 20)');
  function catchBowl(oops){
    return outlined(path('M5 39Q10 73 32 74H72Q95 72 99 39Z',coral)+
      flat('M12 52Q27 70 89 59Q82 72 71 72H33Q20 72 12 52','#c53651')+
      box(2,31,100,13,6,milk)+box(8,34,88,6,3,'#78394b')+
      (oops?move(thong,'translate(38 -3) rotate(-36 30 20)'):'' )+
      box(4,39,96,6,3,milk)+
      (oops?dot(37,55,5,'white')+dot(67,55,5,'white')+dot(52,62,4,ink)+plain(dot(37,55,2,ink)+dot(67,55,2,ink)):
        line('M32 56q4-8 8 0M64 56q4-8 8 0M44 59q4 7 8 0q4 7 8 0',ink,3))+
      line('M28 61h6M70 61h6','#ffa695',3),ink,2.6);
  }
  const suds=outlined(path('M12 39C-1 37 0 19 12 20C10 6 28 4 32 16Q47 10 46 26C56 36 41 45 31 39Q20 44 12 39Z','#fff')+
    dot(41,6,4,'#ecffff')+dot(6,10,3,'#fff'),'#438dc3',2.6)+line('M9 30q2 6 9 4m13-2 5 1','#abeafa',4);
  const splat='M11 34C-5 27 6 18 14 20C6 6 22-4 27 14C35 13 40 5 44 14Q47 19 40 24C58 29 47 42 34 36Q21 49 17 34Z';
  function tub(){
    return outlined(box(38,72,27,21,8,gold)+box(195,72,27,21,8,gold)+
      path('M13 22H247L236 60Q229 84 202 84H58Q31 84 24 60Z','#45bac6')+
      flat('M21 32H239L231 54Q223 73 199 73H61Q37 73 29 54Z','#83ebdf')+
      box(3,15,254,21,10,'#fffdf3')+line('M14 30H245','#c3e7f4',5)+line('M40 45q2 10 11 13','#fff',6)+
      dot(130,56,18,'#fff2a4')+plain(paw(130,58,1.14,'#e77439')),ink,3.6)+
      move(suds,'translate(13 -1) scale(.89)')+move(suds,'translate(49 8) scale(.54)')+
      move(suds,'translate(184 6) scale(.65)')+move(suds,'translate(205 -1) scale(.9)');
  }
  function bathDrop(x,y,z=1,a=0){
    return cast(outlined(path('M0-10C-2-5-8 0-7 5C-6 13 7 12 7 4Q7-1 0-10Z','#6edfff'),'#204c81',2.6)+
      line('M-3 2q-2 4 1 5','white',2.6),x,y,z,a);
  }
  function shower(){
    const spray='M22 27L7 39M30 33L20 47M38 39L33 53';
    return line(spray,'#204c81',6)+line(spray,'#87edff',2.8)+
      bathDrop(8,51,.74,35)+bathDrop(19,61,.86,24)+bathDrop(34,63,.57,12)+
      cast(outlined(box(-5,-33,11,26,5,'#78ccfa')+line('M-1-28v8','white',2.5)+
        path('M-15-3Q-14-18 0-18Q14-18 15-3Z','#70d2ff')+
        line('M-9-9q2-4 7-4','white',3)+box(-18,-5,36,9,4,'#c5f6ff')+
        plain(repeat(5,i=>dot(-12+i*6,0,1.6,'#245388'))),ink,2.8),32,29,1,40);
  }
  function bathTowel(){
    return outlined(path('M5 28Q1 43 9 49Q16 54 32 51Q46 48 57 51Q69 52 66 33L58 21Z','#cf405b')+
      line('M12 45Q20 49 36 45T61 45',milk,3)+
      path('M4 15Q6 5 17 6Q30 8 45 5Q63 2 65 13Q69 23 65 34Q62 40 51 38Q43 36 27 39Q6 43 4 33Q1 24 4 15Z','#ff7676')+
      flat('M9 12Q12 9 16 10Q14 22 17 36L10 35Q7 23 9 12M52 8L58 9Q62 21 59 34L53 34Q55 19 52 8',milk)+
      plain(paw(35,24,1.13,milk))+line('M22 12h6','#ffb3a6',3),ink,2.8);
  }
  function wetFur(){
    return outlined(path('M4 8Q12 13 20 5Q25 12 34 7Q32 17 25 21L24 15Q18 23 11 23L13 16Q6 16 4 8Z','#7edcff')+
      line('M13 12l6-2M24 12h4','white',2.5),'#204c81',2.5)+
      bathDrop(41,19,1.08,5)+bathDrop(23,33,.82,-6)+bathDrop(7,32,.55,12);
  }
  function hotelPen(frame,cap,cushion,chosen=false){
    return [140,70,outlined(
      box(2,4,136,64,7,frame)+box(7,7,126,55,5,'#ffefd4')+
      flat('M8 14Q8 9 13 9H127Q132 9 132 14V20Q130 15 125 15H15Q10 15 8 20Z','#efd5b6')+
      box(1.5,1.5,137,8,4,cap)+line('M9 4.5H33M38 4.5H42',milk,2)+
      box(4,57,132,10,5,cushion)+line('M10 60H130',milk,1.5)+
      line('M15 64H21M26 64H32M108 64H114M119 64H125',frame,1.6),ink,2)+
      (chosen?line('M4.5 13V54M135.5 13V54','#fff693',3)+cast(gleam,9,7,.62)+cast(gleam,131,7,.62):'')];
  }
  const TOYS={
    kandang:hotelPen('#de8550','#ffbc77','#ff8e83'),
    kandangpilih:hotelPen('#ffab18','#ffe754','#ffcd39',true),
    kandangbonus:hotelPen('#349e99','#76dfca','#ffe2a3'),
    kandangtutup:[140,70,outlined(
      path('M38 9V58M70 9V58M102 9V58','none',' stroke-width="3.6"')+
      line('M38 9V58M70 9V58M102 9V58',milk,1.6)+
      box(4,55,132,5,2.5,'#85daca')+box(61,51,18,15,5,milk),ink,1.6)+cast(heart,70,58.5,.53)],
    luncur:[104,50,outlined(
      path('M6 8H98L92 33Q89 46 74 46H30Q15 46 12 33Z','#c57942')+
      path('M14 10H90L85 34Q83 40 74 40H30Q21 40 19 34Z','#f2ac59')+
      flat('M23 14H34L36 36L30 33L26 36Z','#ffe09b')+
      path('M4 5Q52 8 100 5L101 12Q52 16 3 12Z','#ffd18a')+
      line('M11 8l22 1M75 9l10-.5',milk,2.5)+dot(74,21,2,ink)+dot(91,19,2,ink),ink,2.6)+
      paw(53,28,.98,'#90442e')+line('M74 21Q85 43 91 19',ink,5)+line('M74 21Q85 43 91 19',coral,2.6)],
    gundukan:[70,46,flat('M2 37Q35 27 68 37Q66 45 34 45T2 37','#96c5ec')+
      outlined(path('M4 36Q3 26 13 24C14 8 35 4 46 14Q56 14 57 25Q66 26 66 37Q42 45 4 36Z','#b5ddff')+
        flat('M7 32Q9 26 16 26C18 8 40 10 45 17Q54 16 54 27Q42 23 37 30Q32 35 26 29Q20 25 7 32','white')+
        path('M19 14Q24 2 38 7L46 13L42 18Z',coral)+path('M17 14Q31 8 46 16L44 21Q30 15 18 20Z',gold)+
        dot(38,5,3.6,milk)+dot(26,26,1.2,ink)+dot(40,26,1.2,ink)+line('M31 28q2 2 4 0'),ink,2.4)+
      line('M20 29h2M44 29h2','#ff95a0',3)],
    lompatan:[92,44,outlined(path('M3 32L19 4H73L89 32V40H3Z','#bd673e')+
      path('M3 32L19 4H73L89 32Z','#37c6aa')+line('M8 36h76','#ffb858',3)+
      path('M19 4h7L14 32H3ZM73 4h-7l12 28h11Z','#ffb858')+
      path('M39 7H53V15H63L46 29L29 15H39Z',gold),ink,2.5)+
      line('M43 10h6M9 28l9-16M83 28l-9-16',milk,2.6)],
    pinus:[70,92,flat('M5 84Q31 76 65 84Q58 94 5 88','#b4d9ef')+
      outlined(box(28,62,14,24,3,'#af6846')+
        path('M35 4L56 39H50L63 57H56L68 74Q35 83 2 74L14 57H7L20 39H14Z','#258a84')+
        path('M17 51L5 68Q6 76 18 70Q27 66 31 72T48 70Q53 66 60 71Q70 72 63 64L53 51Z','#eafaff')+
        path('M20 29L9 55Q35 63 61 55L49 29Z','#46b69e')+
        path('M22 28L10 49Q11 56 23 50T37 51Q43 56 47 51T60 51L48 28Z','white')+
        path('M31 6Q35-1 39 6L55 35Q35 43 15 35Z','#359780')+
        path('M31 6Q35-1 39 6L51 27Q49 32 42 28T31 30Q26 35 18 30Z','white'),ink,2.5)],
    cemara:[70,92,flat('M4 85Q32 77 66 85Q57 94 4 88','#efb8a6')+
      outlined(box(29,64,12,22,3,'#ae6146')+
        path('M35 5L55 36H49L62 55H54L67 74Q35 84 3 74L16 55H8L21 36H15Z','#774260')+
        path('M25 23L10 52Q34 65 60 52L45 23Z','#ad5267')+
        path('M31 7Q35 0 39 7L54 34Q35 44 16 34Z','#de7066')+
        path('M31 6Q35 0 39 6L50 25Q45 29 40 24T30 26Q26 30 20 26Z','#fff1d6')+
        line('M17 43Q35 56 53 43M11 63Q35 76 59 63',ink,2),ink,2.5)+
      outlined(dot(22,47,4,gold)+dot(35,50,4,milk)+dot(48,47,4,gold)+dot(16,66,4,milk)+
        dot(29,70,4,gold)+dot(42,70,4,milk)+dot(55,66,4,gold),ink,1.7)],
    lampion:[70,92,flat('M6 85Q35 76 64 85Q56 94 6 88','#999bdc')+
      dot(35,31,31,'#fff29b',' opacity=".38"')+
      outlined(box(30,40,10,42,3,'#575482')+box(23,75,24,10,3,'#7879ad')+
        path('M15 22H55L49 48H21Z',gold)+flat('M19 26H51L45 40H25Z','#fff6aa')+
        line('M26 24L29 46M44 24L41 46')+box(18,45,34,6,3,'#575482')+
        dot(35,7,5,gold)+path('M11 23L29 9H41L59 23Z','#a56eaa')+
        path('M12 18Q17 14 22 14Q35 0 48 14Q61 16 59 22Q57 27 50 23Q44 20 39 25T28 24Q24 20 17 24Q7 26 12 18Z','white')+
        path('M16 85Q16 78 25 79Q34 69 43 79Q54 76 55 85Z','#edf4ff'),ink,2.5)],
    kristal:[70,92,flat('M2 84Q35 75 68 84Q55 95 2 87','#7bcadf')+
      outlined(path('M25 80L18 28L35 3L50 28L44 80Z','#46dbda')+
        flat('M35 5L32 35L19 28ZM32 35L49 28L43 79L35 79Z','#b3fff6')+
        line('M19 28L32 35L49 28M32 35L35 79','#288fac')+
        path('M20 84L4 58L7 39L24 49L35 84Z','#65b8fc')+
        path('M34 84L46 51L63 35L66 59L51 84Z','#63f1ed')+
        flat('M8 41L17 60L5 58ZM48 52L62 38L54 60L37 82Z','white')+
        line('M5 58L17 60L24 50M17 60L28 83M46 51L54 60L65 59M54 60L44 83','#338ac0'),ink,2.5)+
      line('M29 19l-5 8M24 37l1 6','white',3)+cast(gleam,55,18,.67)],
    lolipop:[70,92,flat('M5 85Q36 78 65 85Q52 94 5 88','#f0b5ce')+
      outlined(box(30,42,10,44,4,milk)+dot(35,30,27,'#ff688e')+
        line('M35 30C29 23 48 21 45 33C42 48 19 43 19 28C19 7 50 5 56 24Q61 44 39 53',milk,6)+
        path('M35 60Q7 39 13 68Q15 75 35 64Q55 75 57 68Q63 39 35 60Z','#59ddc7')+
        dot(35,62,6,'#9ff9db'),ink,2.6)+line('M16 18Q20 11 28 10','white',3)],
    bom:[52,52,dot(23,30,22,'#ff4851',' opacity=".28"')+outlined(dot(23,30,20,'#fff4d8'),'#ff443c',2.8)+
      line('M24 14Q22 0 38 8',ink,6)+line('M24 14Q22 0 38 8','#ffa343',2.5)+
      outlined(move(box(18,8,13,9,2,'#686581'),'rotate(12 24 12)')+dot(23,30,17.5,'#343550'),ink,2.6)+
      flat('M6 30Q17 49 40 30A17 17 0 0 1 6 30',ink)+line('M11 24Q13 19 18 18','#878db2',3.2)+
      line('M13 27l5 2M33 27l-5 2',milk,3.6)+line('M20 34q4 5 8-1',milk,2.4)+
      line('M11 33h3M32 33h3','#ff7575',2.6)+
      outlined(path('M39 6L43 1.5L44 7L50 6L46 11L50 15L44 14L42 20L39 14L33 16L36 11L32 7Z','#ffcf37'),'#df3526',2.2)+
      dot(41,10,3,'#fffde3')+line('M34 3l-1-1M47 21l2 2','#ff4c33',2.5)],
    koin:[48,48,outlined(dot(24,26,20,'#ee8827')+dot(24,22.5,20,'#ffe764'),'#843b25',2.6)+
      outlined(dot(24,22.5,15.5,gold),'#e88a20',2)+line('M8 17Q11 9 19 7','#fffce0',3)+
      line('M32 38l4-3',milk,2.6)+move(dot(-10,-2,3,'#9d481f')+dot(-4,-8,3.4,'#9d481f')+
        dot(4,-8,3.4,'#9d481f')+dot(10,-2,3,'#9d481f')+
        path('M-8 6Q0-8 8 6C11 13 4 10 0 10S-11 13-8 6Z','#9d481f'),'translate(24 23) rotate(-12)')],
    hati:[48,48,outlined(path('M24 13C15-1-2 10 5 25Q9 34 24 44Q39 34 43 25C50 10 33-1 24 13Z','#ff4056'),'white',5)+
      flat('M5 22Q21 43 44 19Q44 31 24 43Q8 32 5 22','#cf2148')+
      line('M24 13C15-1-2 10 5 25Q9 34 24 44Q39 34 43 25C50 10 33-1 24 13Z','#a42343',2.1)+
      line('M10 19Q10 13 16 13','white',3.8)+dot(11,25,1.6,'#ffcaca')+cast(gleam,37,10,.9)],
    mangkukgosong:[104,48,move(outlined(path('M5 39Q10 73 32 74H72Q95 72 99 39Z','#675464')+
      flat('M12 52Q27 70 89 59Q82 72 71 72H33Q20 72 12 52','#423949')+
      flat('M9 45H95L92 54Q84 52 82 48Q78 55 71 47Q61 53 57 48Q51 58 44 48Q38 51 32 47Q26 56 22 50Q18 56 11 52Z','#393342')+
      box(2,31,100,13,6,'#aa8f86')+box(8,34,88,6,3,ink)+box(4,39,96,6,3,'#897677')+
      dot(37,55,6,'white')+dot(67,55,6,'white')+plain(dot(38,55,2.4,ink)+dot(66,55,2.4,ink))+
      path('M47 64C47 55 57 55 57 64Q52 68 47 64Z','#ff8a80')+line('M27 62h6M71 62h6','#ff927d',3)+
      plain(dot(19,49,2,ink)+dot(23,54,1.4,ink)+dot(79,52,2,ink)+dot(83,49,1,ink))+
      path('M26 37Q34 33 25 28C14 29 12 19 17 16C11 6 28 1 31 11C42 7 46 23 35 25Q41 34 26 37Z','#787587')+
      path('M69 37Q78 33 70 28C62 29 60 18 68 17C69 9 82 12 81 19Q91 27 77 29Q80 35 69 37Z','#928d9c')+
      dot(51,12,3,'#777489')+dot(84,6,2,ink)+line('M20 13q1-4 6-3M70 19l3-2','#cbc2c0',2.4),ink,2.6),'translate(0 -28)')],
    duar:[108,80,outlined(path('M22 49L4 32L27 33L19 10L43 22L55 2L62 21L87 9L82 32L104 25L90 47L104 62L72 60L58 77L42 64L11 72Z','#ff9140'),'#a1332b',2.8)+
      outlined(path('M23 60C4 61 3 38 20 36C17 24 32 18 40 26C46 9 69 12 69 29C83 21 93 35 87 43C104 53 87 69 76 62Q67 76 53 65Q33 77 23 60Z',milk),ink,2.8)+
      flat('M12 48Q21 60 31 50Q38 64 53 55Q68 66 75 53Q87 58 92 49Q98 62 76 60Q68 73 53 63Q35 74 24 58Q14 60 12 48','#ffd48a')+
      line('M35 39Q32 31 42 32M66 46Q77 38 80 47','#ec9e58',3)+
      outlined(path('M0-12L4-4L13-3L6 3L8 12L0 7L-8 12L-6 3L-13-3L-4-4Z',gold,' transform="translate(52 42) rotate(10)"')+
        star(14,21,1.9)+star(93,15,2)+star(87,69,1.7),'#92351b',1.7)],
    jejak:[60,16,path('M3 0V16M57 0V16','none',' stroke="#a3cfe8" stroke-width="4" stroke-linecap="butt"')],
    cipratan:[104,56,outlined(path('M13 50Q-3 40 14 35Q-4 11 25 24Q18 2 40 19Q52-14 62 18Q90-1 79 26Q109 13 93 36Q109 48 82 51Q47 57 13 50Z','white')+
      dot(9,10,4,'white')+dot(91,7,3,'white')+dot(99,28,3,'white'),'#629cca',2.5)+
      flat('M9 42Q22 47 22 35Q32 46 40 41Q55 36 63 44Q74 47 81 35Q85 45 96 42Q96 49 72 50Q12 55 9 42','#c0e6ff')+
      line('M33 32l-6-5M52 23V13M70 33l7-6','#9ed5fb',3)],
    semprot:[64,72,shower()], handuk:[70,56,bathTowel()], basah:[52,44,wetFur()],
    bak:[260,96,tub()], busa:[52,44,suds],
    lumpur:[52,44,outlined(path(splat,'#995331'),'#fff1c9',6)+outlined(path(splat,'#995331'),'#4a2935',2.6)+
      line('M17 13l2-3M11 26l4-1','#e39c55',4)+flat('M20 29Q31 34 41 28Q39 35 32 32Q23 40 20 29','#693631')+
      outlined(dot(35,5,3,'#793824')+dot(6,39,3,'#793824'),milk,2)],
    spons:[58,44,move(outlined(box(4,12,49,27,8,'#f28c2b')+box(4,6,49,25,8,'#ffe64d')+
      plain(dot(13,17,3,'#eda523')+dot(22,24,2,'#eda523')+dot(30,15,4,'#eda523')+dot(41,24,2.5,'#eda523'))+
      line('M11 12l5-1',milk,3),ink,2.8),'rotate(-10 29 22)')+move(suds,'translate(32 -1) scale(.49)')],
    kilau:[60,50,outlined(star(22,26,3.5)+star(47,12,1.8)+star(46,38,1.2),'#aa641e',.85)+line('M20 22l1-3','#fff',3)],
    ikan:[60,40,jumpingFish(false)], emas:[60,40,jumpingFish(true)], sandal:[60,40,thong],
    mangkuk:[104,48,move(catchBowl(false),'translate(0 -28)')], mangkuksandal:[104,76,catchBowl(true)],
    kasur:[180,26,outlined(box(2,3,176,21,10,'#299991')+box(2,2,176,14,7,'#8be6cc')+
      repeat(9,i=>line('M'+(14+i*19)+' 6l4 6',milk,4)),ink,2.6)],
    bau:[92,72,group(outlined(path('M17 63C-3 62 0 39 12 39Q4 19 27 20C30 1 60 2 62 19Q86 12 82 37C99 48 84 67 68 62Q53 74 39 63Q26 71 17 63Z','#bbef55'),'#58993e',3),'opacity=".38"')+
      line('M11 52c15-2-5-14 6-21M74 56c-9-12 11-13 2-24M34 15q-5-4 1-11','#659d33',3)+dot(86,21,4,'#9ac843')+dot(6,22,3,'#9ac843')],
  };
  const toy=id=>svg('toy',...TOYS[id]);

  function skyline(){
    const cloud=path('M0 0Q-3-13 15-13C17-39 55-41 59-18Q81-24 84-8Q100-8 99 0Z','#fffdf0');
    return box(-120,-180,540,740,0,'#9de1f3')+dot(238,22,36,'#ffefae')+
      move(cloud,'translate(192 52) scale(1.3)')+move(cloud,'translate(-23 79)')+move(cloud,'translate(246 205) scale(.8)')+
      move(cloud,'translate(-59 237) scale(1.3)')+move(cloud,'translate(67 -42) scale(.7)')+
      line('M67 25q5-4 10 2q6-7 11-4M93 12q4-3 8 2q4-6 9-3','#589ebd',2)+
      repeat(11,i=>move(box(0,0,56,300,4,'#85cadf')+box(8,-12,40,16,2,'#85cadf'),
        'translate('+(-120+i*52)+' '+[307,273,324,345,369,359,340,305,274,296,330][i]+')'))+
      repeat(8,i=>move(path('M0 350V0L18 14H49L66 0V350Z','#69b3ce')+
        dot(21,29,3,milk)+dot(45,29,3,milk)+line('M29 33q2 4 4 0q2 4 4 0',milk)+
        repeat(15,j=>box(10+j%3*18,49+Math.floor(j/3)*25,10,15,3,'#a2dceb')),
        'translate('+(-120+i*69)+' '+[320,281,358,409,390,352,262,322][i]+')'));
  }
  function kitchen(){
    return box(-120,-180,540,740,0,'#ffeaca')+
      repeat(12,i=>line('M-120 '+(-154+i*45)+'h540M'+(-120+i*45)+' -180V340','#f8dcb9',1.5))+
      outlined(box(19,9,262,11,5,'#594456')+path('M42 0H258L250 37Q248 51 231 51H69Q52 51 50 37Z','#e95350')+
        box(36,-5,228,14,7,'#ff8971')+path('M43-5Q46-24 66-18Q83-44 106-20Q121-31 137-16Q158-41 182-19Q205-31 218-16Q245-30 257-5Z',milk),'#713f48',3)+
      line('M51 21H249',milk,5)+paw(150,35,.9,milk)+
      repeat(3,i=>move(line('M0 0C16-13-15-15 1-33','#fffaf0',7),'translate('+(83+i*66)+' -37)'))+
      outlined(box(-122,338,544,226,0,'#d48650')+box(-122,331,544,46,5,'#ffcf85')+
        box(-122,377,544,10,3,'#fff1c8')+repeat(5,i=>box(-118+i*109,395,100,102,7,'#ffe3aa')+box(-86+i*109,406,36,7,3,'#995446')),'#91514a',2.5)+
      line('M-120 344H420M-120 365H420','#f4af68',2);
  }
  function cabin(){
    return box(-120,-180,540,740,0,'#7aa8af')+
      outlined(box(-14,-182,328,528,10,'#d2ede5')+box(12,-182,276,457,6,'#bce1df')+
        box(23,-182,254,449,6,'#d2ede5')+box(-120,130,540,13,6,'#769fa7')+
        box(-120,126,540,10,5,'#f9df99')+box(-120,278,540,285,0,'#91b8c2')+
        path('M12 258H288L420 401V560H-120V401Z','#a6c9ce'),'#597b89',2)+
      line('M-120 359H420M-120 425H420M87 259L-9 560M213 259L309 560','#8ab4bf',2)+
      outlined(box(106,5,88,46,10,'#ffdb89')+box(112,11,76,34,6,'#334355')+
        box(260,21,33,103,8,'#fdf2c8')+repeat(4,i=>dot(276,37+23*i,8,i===1?gold:'#97bbc1')),'#49536a',2.5)+
      path('M120 31L130 19L140 31Z',gold)+line('M151 19h11v8h-11v9h11M170 19h10v17h-10M171 27h8',gold,3)+
      line('M273 60h6M276 57v6',ink,2);
  }
  function bathroom(){
    const trim='#47617a';
    return box(-120,-180,540,740,0,'#def8ef')+
      repeat(12,i=>line('M-120 '+(i*50-180)+'h540M'+(i*50-100)+' -180V320','#bce6df',2))+
      repeat(11,i=>box(i*50-118,87,45,10,5,'#a0dfda'))+
      outlined(box(-122,312,544,250,0,'#ffdbb3')+box(-122,304,544,12,3,'#fff5df'),'#bf8c72',2)+
      repeat(6,i=>line('M-120 '+(342+i*48)+'h540','#f2b98b',2))+
      flat('M16 361a134 14 0 1 0 268 0a134 14 0 1 0-268 0','#d9a17e')+
      outlined(box(29,35,28,34,8,'#ff8791')+box(36,29,14,7,2,milk)+line('M43 29v-6h12',trim,4)+
        plain(paw(43,54,.78,milk))+box(63,44,20,25,6,gold)+box(65,39,16,6,2,'#f78354')+
        box(16,66,82,10,5,'#ffbc78')+line('M23 69h65',milk,2)+
        box(115,32,67,8,4,'#81bace')+box(126,29,44,48,5,'#ff9c88')+
        line('M129 66h38M129 71h38',milk,3)+plain(paw(148,50,.95,milk))+
        line('M278 -20V22Q278 37 262 37H250Q238 37 237 51',trim,13)+
        line('M278 -20V22Q278 37 262 37H250Q238 37 237 51','#abd9ed',8)+
        path('M215 59Q218 42 237 46Q255 50 255 67Z','#79bce1')+
        move(box(211,58,48,10,5,'#f3ffff'),'rotate(12 235 63)'),trim,2.8)+
      line('M219 75l-4 8m17-6-3 12m16-9-2 7','#73cadd',4)+
      outlined(path('M25 305Q16 268 60 268H240Q284 268 275 305Z','#fffdf3')+
        box(36,279,228,28,14,'#69d2ea'),ink,3.6);
  }
  // Jaga bagian tengah lintasan tetap lapang untuk benda yang bergerak.
  function snowField(base,shade){
    return path('M-120 61Q-12 65 68 53T235 55Q318 65 420 47V560H-120Z',base)+
      path('M-120 46Q14 68 49 147Q7 103-120 112ZM420 72Q296 97 251 227Q311 157 420 161ZM-120 187Q8 241 49 364Q-9 285-120 289ZM420 265Q305 308 251 462L420 374Z',shade);
  }
  function snowSlope(tempat='pagi'){
    if(tempat==='senja'){
      const forest=repeat(30,i=>{
        const y=[32,20,36,27,15][i%5];
        return 'M'+(i*19-120)+' 70L'+(i*19-113)+' '+(y+23)+'h-4l7-12h-3l6-11 6 11h-3l7 12h-4L'+(i*19-94)+' 70Z';
      });
      return box(-120,-180,540,740,0,'#fa889d')+
        path('M-120 13Q-10-9 99 9T299 6T420 8V82H-120Z','#ffad78')+
        dot(185,31,24,'#ffd06e')+dot(185,31,17,'#fff3b1')+
        line('M34 14h33M60 19h25M218 18h38M147 31h32','#ffdda3',3)+
        path('M-120 35Q-28 5 70 35T230 31T420 32V78H-120Z','#d87083')+
        flat(forest,'#a05271')+cast(flat(forest,'#694266'),-7,9,1.04)+snowField('#ffe8ce','#ffcea9');
    }
    if(tempat==='malam'){
      const house=outlined(box(0,10,30,20,2,'#745984')+box(21,0,5,12,1,'#875e82')+
        path('M-4 14L15-2L34 14Z','#474479')+line('M-4 12L15-4L34 12','#d6eaff',4)+
        box(4,17,8,9,1,'#ffe373')+box(18,17,8,9,1,'#ffe373'),'#292652',1.8);
      return box(-120,-180,540,740,0,'#202458')+
        path('M-120 7Q15 46 104 23T294 20T420 16V80H-120Z','#6656ae')+
        path('M-120-53Q-21-12 44 12C100 32 117-32 200-5S295 13 420-58V-20C282 86 222-9 157 11S81 59-120-11Z','#257e94')+
        path('M-120-28Q62 52 108 16T238 8Q308 35 420-37C288 57 242 15 184 6S114 50 41 28Z','#66ecc2')+
        flat('M-120 29L-15 5L84 45L125 26L191 42L267 23L356 40L420 14V76H-120Z','#474585')+
        repeat(19,i=>dot(i*27-94,(i*17)%37-4,i%3===0?1.6:1,'#fff8cf'))+
        line('M63 6v8M59 10h8M223 20v6M220 23h6',milk,1.6)+
        cast(house,21,24,1.1)+cast(house,61,32,.74)+cast(house,156,29,.74)+cast(house,188,17,1.16)+
        cast(house,240,32,.83)+snowField('#c6cff9','#a6b4ee');
    }
    if(tempat==='gua'){
      const ice=outlined(path('M0 0L13 49L28 0Z','#59e6df')+
        flat('M4 2L13 43L16 2','#d1ffff'),'#216886',1.8);
      return box(-120,-180,540,740,0,'#16486b')+
        path('M-120 17L5 32L45 6L83 39L143 19L177 36L249 8L307 34L420 3V90H-120Z','#228ea9')+
        path('M-120 55L3 13L22 58L37 35L54 54L66 22L98 59L190 57L220 30L226 52L274 19L287 43L420 27V83H-120Z','#52d5d9')+
        repeat(18,i=>cast(ice,i*31-120,-8,[1.15,.62,.88,.45,1.03,.7][i%6]))+
        flat('M-120-180H420V8L288 4L240 12L186 0L125 7L69 1L14 11L-120 1Z','#237d99')+
        snowField('#c1effa','#93ddf0')+
        flat('M-120 560V0L16 9L31 66L6 144L19 218L-10 317L23 438L7 560ZM420 560V0L281 5L271 98L296 187L280 259L307 379L276 485L289 560Z','#54c6d7')+
        flat('M-120 0L16 9L6 144L-23 77L19 218L-120 427ZM420 0L281 5L296 187L347 82L280 259L420 455Z','#268cac')+
        flat('M10 63l2 9 7 2-7 2-2 9-2-9-7-2 7-2ZM289 232l2 10 7 2-7 2-2 10-2-10-7-2 7-2Z','#eaffff')+
        line('M36 77l-18 61M285 211l-12 46M8 343l16 57','#edffff',3);
    }
    if(tempat==='permen'){
      const scoop=outlined(path('M0 55L15 18H61L76 55Z','#eaa475')+
        line('M17 34l23 19M40 31l20 22M34 32L15 53M56 32L36 53','#ffda93',3)+
        path('M10 27C9-8 66-8 66 27Q76 39 59 37Q50 32 46 41T32 38Q30 31 19 37Q0 41 10 27Z',milk)+
        line('M22 19l4 3M46 12l-3 4M53 25l4-2','#ff6694',3)+dot(37,4,6,coral),'#a95578',2);
      const pop=outlined(line('M0 0V38','#a95578',5)+line('M0 0V38',milk,2)+dot(0,0,12,'#ff739a')+
        line('M0 0q-3-4 3-3C11 6-9 10-8-2Q-6-11 4-8',milk,3),'#a95578',2);
      return box(-120,-180,540,740,0,'#ffafcf')+
        path('M-120 19Q-12-1 73 20T228 17T420 19V82H-120Z','#8de8d1')+
        path('M-120 43Q-38 1 39 40T162 38T284 41T420 27V78H-120Z','#fff8dc')+
        cast(scoop,22,5,1.05)+cast(scoop,93,21,.68)+cast(scoop,195,9,.93)+
        cast(pop,12,27,.85,-12)+cast(pop,168,29,.8,9)+cast(pop,286,18,1,12)+snowField('#ffe5f1','#ffc6dc');
    }
    const lodge=outlined(box(0,9,34,21,2,'#cb7652')+box(24,0,5,10,1,'#b35b4c')+
      path('M-4 13L17-2L38 13Z',coral)+line('M-4 11L17-4L38 11','white',4)+
      box(13,17,8,13,2,'#74465a')+box(4,16,5,6,1,gold)+box(25,16,5,6,1,gold),'#515578',1.6);
    return box(-120,-180,540,740,0,'#a5e2fa')+dot(218,24,15,'#fff2bd')+
      path('M-120 52L-21 11L22 36L62 5L121 44L171 19L207 43L265 8L309 38L376 7L420 34V90H-120Z','#88b5da')+
      path('M30 30L62 5L94 26L68 19L58 25L53 19ZM146 32L171 19L189 30L173 27L164 32L162 28ZM232 28L265 8L295 29L271 20L263 26L254 21Z','white')+
      path('M-120 27Q-12 25 70 45Q141 26 219 46Q306 21 420 43V88H-120Z','#b8dbef')+
      cast(lodge,109,22,.88)+path('M-120 64Q-14 59 77 47T256 52Q326 63 420 49V560H-120Z','#effaff')+
      path('M-120 43Q20 59 61 119Q19 94-120 96ZM420 88Q299 97 232 203Q324 134 420 159ZM-120 201Q31 243 96 357Q16 284-120 278ZM420 299Q306 318 221 438L420 378Z','#e1f3fc');
  }
  function catRoom(){
    return box(-120,-180,540,740,0,'#c6e5df')+
      repeat(14,i=>box(i*40-120,-180,17,510,0,'#d1ebe3')+
        repeat(8,j=>paw(i*40-112,j*68-144+i%2*34,.65,'#b7dcd7')))+
      box(-120,324,540,236,0,'#f6d6b4')+box(-120,313,540,13,0,'#fff0d1')+
      repeat(8,i=>line('M-120 '+(327+i*32)+'h540m'+(-450-i%2*80)+' 0v32m160-32v32m160-32v32','#edc6a1',2))+
      box(24,336,252,66,33,'#f1bca1')+box(30,342,240,54,27,'none',' stroke="#ffdbc0" stroke-width="3"');
  }
  const scenery=(id,tempat)=>svg('scenery',300,380,({kandang:catRoom,cuci:bathroom,menara:skyline,ikan:kitchen,lift:cabin,umpet:storeroom,seluncur:()=>snowSlope(tempat)})[id](),'xMidYMid slice');

  function gamecard(id){
    const face=c=>outlined(path('M4 16L6 2L16 7Q25 4 34 7L44 2L46 16Q47 25 36 25H14Q3 25 4 16Z',c)+
      dot(16,15,1.4,ink)+dot(34,15,1.4,ink)+line('M21 18q2 3 4 0q2 3 4 0'));
    const cards={
      kandang:outlined(box(3,8,44,36,5,'#de8550')+box(6,12,38,28,3,milk)+
        box(1,6,48,7,3,'#ffbc77')+line('M6 9h10',milk))+
        cast(face('#ffad45'),2,17,.46)+cast(face('#ffad45'),25,17,.46)+
        outlined(box(2,31,46,12,4,'#76dfca')+line('M13 32v10M37 32v10'))+cast(heart,25,37,.58),
      cuci:move(face('#ffad45'),'translate(3 4) scale(.88)')+outlined(
        path('M6 30H44L40 43Q39 47 33 47H17Q11 47 10 43Z','#65e1d9')+
        path('M5 32Q-1 30 4 25Q4 18 12 22Q17 18 21 25H30Q32 19 38 22Q42 15 46 24Q52 32 44 32Z','#fff')+
        dot(20,8,4,'#fff')+dot(26,6,5,'#fff')+dot(32,9,3,'#fff'))+paw(25,40,.57,ink),
      umpet:cast(face('#ffaf43'),4,1,.84)+outlined(box(6,23,38,24,2,'#dc9049')+path('M6 23H44L49 32H30L25 24L20 32H1Z',sand))+paw(25,39,.53,milk),
      menara:move(face('#ffb344'),'translate(6 0) scale(.76)')+move(face(milk),'translate(0 17)')+outlined(box(2,42,46,6,3,'#58cfb8')),
      seluncur:outlined(path('M3 35Q-1 21 10 30L42 29Q52 21 47 37Q52 47 25 48Q0 49 3 35Z','#d8f4ff'),'#6098be')+
        move(cast(face('#ffad45'),4,3,.84)+cast(TOYS.luncur[2],2,22,.44),'rotate(-10 25 25)')+dot(4,21,2,'#8ed5fa')+dot(46,16,2.5,'#8ed5fa'),
      ikan:move(TOYS.emas[2],'translate(2 -1) scale(.74)')+move(TOYS.mangkuk[2],'translate(1 27) scale(.46)'),
      lift:outlined(box(4,2,42,46,6,'#79bfcb')+box(9,17,32,31,2,milk)+line('M25 17V47')+
        path('M10 12L16 6L22 12ZM28 6L34 12L40 6Z',gold))+move(face('#ffa750'),'translate(6 27) scale(.76)'),
    };
    return svg('gamecard',50,50,cards[id]);
  }
  function paint(id){
    const [wall,panel,trim,deep]=wallColors[id]||paints[1];
    const sample=id==='malam'?star(14,19,1.1)+star(32,26,.7)+path('M29 10A8 8 0 1 0 37 20Q27 21 29 10',sun):
      id?pattern(id,true):path('M24 10l5 8-5 8-5-8Z',panel);
    return svg('paint',48,48,box(3,4,42,40,4,wall)+sample+
      box(4,30,40,13,3,panel)+line('M14 32v10M24 32v10M34 32v10',trim,1.5)+
      line('M4 31h40',trim,4)+outlined(box(3,4,42,40,4,'none'),deep,2.5),'xMidYMid meet');
  }
  function gift(open){
    const lid=outlined(box(3,15,42,10,2,'#ffc375')+box(19,15,10,10,0,coral)+
      path('M24 15C2 16 10-6 24 12C38-6 46 16 24 15Z',coral),rim,2.6);
    return svg('gift',48,48,outlined(box(7,21,34,23,3,'#eaa059')+box(20,22,8,22,0,coral),rim,2.6)+
      (open?outlined(path('M7 23L12 14H36L41 23Z',wood)+path('M7 23L1 15L6 6L12 14ZM41 23L47 15L42 6L36 14ZM7 23H41L46 31H2Z','#ffd293'),rim,2.4)+star(24,7,1.2):lid),'xMidYMid meet');
  }
  function unbox(kind,id,type='oren'){
    const [wall,,trim]=wallColors[id]||paints[1];
    const can=outlined(path('M-17-10H17V15Q0 24-17 15Z',milk)+
      path('M4-9L14-31L20-28L11-8Z','#be8053')+path('M12-28L16-40L27-35L20-24Z',wall)+
      box(-20,-14,40,7,3,trim)+path('M-17-9H17V1Q13 6 10 1V-3H1V6Q-4 12-8 6V-2H-17Z',wall),rim,2.4);
    const prize=kind==='paint'?cast(can,183,54,1,-12):kind==='decor'?
      cast(decor(id).replace('<svg ','<svg width="48" height="48" '),153,14,1.23,9):
      cast(coin,182,41,1.8,12)+cast(heart,158,21,.86,-14);
    const kitty=cat(type,{mood:'happy',still:true}).replace('<svg ','<svg width="100" height="104" ');
    return svg('unbox',240,170,
      shade('M31 152Q31 143 116 143T207 152T116 162T31 152Z')+
      cast(star(0,0,1.6),39,64)+star(61,25,.95)+star(211,77,1.1)+dot(51,48,3,coral)+dot(207,22,3,gold)+
      outlined(path('M53 104L66 78H154L170 104Z',wood),rim,3)+cast(kitty,61,22)+
      outlined(path('M53 103H170L165 152H58Z','#db9053')+path('M101 103H122V152H101Z',coral)+
        path('M53 103L30 122L82 127L111 103L141 127L193 122L170 103Z','#ffce8e'),rim,3)+
      cast(heart,111,131,.85)+prize,'xMidYMid meet');
  }
  // Potongan statis juga bisa dirender tanpa CSS permainan.
  const snapshot=s=>s.replace(/<g class="art-(?:yawn|lick|lit|dusk)">[\s\S]*?<\/g>/g,'');
  const inside=s=>s.slice(s.indexOf('>')+1,-6);
  function portrait(type){
    const guest=Object.hasOwn(beachCats,type)?type:'', base=guest?beachCats[type]:type;
    const k=customCat(base)||(Object.hasOwn(breeds,base)?breeds[base]:breeds.oren);
    return {k,base,guest};
  }
  function kitten(type,trick=''){
    if(Object.hasOwn(snowCats,type))return kittenSnow(type,trick);
    const {base,k,guest}=portrait(type);
    if(!k.key&&Object.hasOwn(breeds,base)&&(trick==='guling'||trick==='jatuh'))return kittenFloor(type,trick==='guling');
    if(k.scene||k.key||!Object.hasOwn(breeds,base))return '';
    const chase=trick==='kejar', surf=guest==='selancar';
    const baby={...k,eyes:[11,11.5,18,k.eyes[3]]};
    const head=snapshot(catHead(base,baby,'ok','')+swimGear(guest,'',false));
    const coat=base==='astro'?'#e4f6ff':base==='sphynx'?gold:k.fur;
    const tail=chase?'M49 64Q74 69 70 43Q68 30 57 38':'M50 69Q72 75 69 52';
    const foot=dot(0,0,6,k.feet);
    const curl=anim(line(tail,ink,12)+line(tail,k.tailColor||k.fur,6)+(k.stripe?line(chase?'M63 33l2 6M66 46h7':'M66 57h6M65 65l5 3',k.shade,3):''),'tail');
    let s=(chase?'':curl)+
      path('M22 70Q15 46 39 45Q60 44 58 70Q57 79 39 77Q21 79 22 70Z',coat)+
      flat('M29 71Q28 52 39 54Q50 52 49 71Z',milk)+cast(k.neck(),6,6,.58)+
      cast(foot,30,74)+anim(cast(foot,48,74),'foot');
    if(surf)s+=cast(beachProp(guest,false),-7,1,.65);
    s+=anim(cast(head,chase?-2:surf?1:3,chase?10:3,chase?.5:surf?.56:.62),'head');
    if(chase)s+=curl+anim(cast(foot,55,50),'foot');
    if(guest==='pelampung'||guest==='turis')s+=cast(beachProp(guest,false),3,3,.64);
    const pose=chase?'rotate(14 39 45)':'translate(0 0)';
    return svg('kitten',80,84,shade('M9 77a31 5 0 1 0 62 0a31 5 0 1 0-62 0')+
      anim(move(outlined(s,ink,4.2),pose),'whole')+
      (chase?line('M6 65q2 8 10 11M4 74l4 5',wood,2.6):''),'xMidYMax meet');
  }
  function storeroom(){
    const shelf=shade('M-12 0H312V17H-12Z')+
      outlined(box(-10,0,320,10,2,'#da8b56'),wood,2)+line('M0 2H300',sand,3)+
      repeat(2,i=>cast(outlined(path('M0 10h16L0 24Z','#b57051'),wood,1.7),i?268:16,0));
    return box(-150,-180,600,760,0,'#ffedc9')+
      repeat(16,i=>box(i*32-96,-180,13,520,0,'#ffe5be'))+
      box(-150,277,600,74,0,'#edcfa8')+line('M-150 277H450M-150 344H450','#bf815e',5)+
      box(-150,347,600,240,0,'#e7a369')+line('M-150 365H450M-150 390H450M33 347l-8 18M183 365l5 25M244 347l5 18','#c58358',2)+
      cast(shelf,0,140)+cast(shelf,0,250)+
      box(-150,-12,600,24,0,'#af664c')+line('M-150 13H450',wood,3)+
      repeat(3,i=>cast(bunting,50+100*i,21,1.18));
  }
  function hideout(kind,state,type='oren'){
    const found=state==='ketemu', miss=state==='zonk', open=found||miss;
    const {k,base,guest}=portrait(type);
    const dark='#654154', honey='#e59650', teal='#32b9ad', plum='#80539a';
    const sides=s=>s+move(s,'translate(92 0) scale(-1 1)');
    let back='',lid='',front='',lip=53;
    switch(kind){
      case 'pot':
        back=path('M13 50Q46 26 79 50V59H13Z',dark);
        lid=path('M13 52Q46 32 79 52Z','#f48561')+line('M27 47q14-5 25-4',sand,3);
        front=path('M15 55H77L68 89Q67 94 60 94H32Q25 94 24 89Z','#e56d50')+
          flat('M20 59H73L67 88Q66 92 58 92H33Q25 92 25 85H61L66 65H22Z','#ba4d43')+
          box(10,50,72,12,4,'#ff9b67')+line('M16 54h28',sand,3)+plain(paw(45,75,.86,milk));
        break;
      case 'koper':
        back=box(10,open?22:42,72,39,8,teal)+box(15,open?27:46,62,33,5,dark);
        lid=path('M33 42V36Q33 31 38 31H54Q59 31 59 36V42Z',gold)+box(9,39,74,23,7,teal);
        front=box(9,55,74,36,6,teal)+sides(box(19,55,8,36,2,sand)+box(17,53,12,9,2,gold)+box(18,90,10,4,2,ink))+
          cast(outlined(box(-12,-8,24,16,2,milk),ink,2)+plain(fish(0,0,1,coral)),46,73,1,-13);
        lip=55;
        break;
      case 'keranjang':
        back=line('M15 59C13 12 79 12 77 59',ink,10)+line('M15 59C13 12 79 12 77 59',honey,5)+path('M8 54Q46 34 84 54V63H8Z',dark);
        lid=path('M9 57Q10 44 27 46Q40 32 53 44Q78 37 83 57Z','#ffabc3');
        front=path('M10 56H82L76 86Q75 94 66 94H26Q17 94 16 86Z',honey)+
          line('M19 70H73M22 82H70M28 64l3 25M46 64V89M64 64l-3 25','#af593e',3)+
          line('M21 75h14m6 0h10m6 0h14M33 87h8m10 0h8',sand,4)+box(7,54,78,10,4,'#ffc273')+
          path('M28 55H70L65 72L56 68L49 73L40 68L33 72Z','#ff94a7')+line('M36 61h26',milk,3);
        lip=56;
        break;
      case 'tirai':
        back=box(8,24,76,70,3,honey)+box(14,31,64,55,2,dark);
        lid=sides(path('M13 33H46V84Q40 78 34 85Q25 79 14 85Z',plum)+line('M24 41l-3 34M36 44v30','#b282c9',4));
        front=box(5,22,82,12,3,'#ffbe74')+box(7,85,78,9,2,honey)+
          (open?sides(path('M11 34H28Q27 48 16 61L23 84H10Z',plum)+box(9,59,11,5,2,gold)):'')+
          line('M13 27h43',milk,3);
        lip=81;
        break;
      case 'tong':
        back=path('M14 46Q46 22 78 46V56H14Z',dark);
        lid=path('M14 47Q46 28 78 47Z',honey)+line('M28 44l9-4M49 44l7-3',wood,2);
        front=path('M14 47H78Q86 72 76 90Q46 98 16 90Q6 72 14 47Z','#c77a41')+
          line('M26 52Q22 69 28 90M46 54V92M66 52Q70 69 64 90',wood,2.5)+
          repeat(2,i=>cast(box(11,0,70,9,3,'#7995ad')+plain(dot(20,4,2,milk)+dot(72,4,2,milk)),0,i?78:46))+
          plain(fish(46,67,1.1,sand));
        lip=47;
        break;
      default:
        back=path('M11 54L20 36H72L81 54V63H11Z',dark);
        lid=path('M11 54L20 39H72L81 54Z',sand)+path('M39 40H53L55 54H37Z','#ebad63');
        front=box(11,53,70,41,2,honey)+flat('M39 55H53V79L46 74L39 79Z',sand)+
          line('M19 86h13M22 81v-9l-3 4m10 5v-9l-3 4',wood,2.6)+
          (open?sides(path('M11 53H45L36 67L3 64Z','#ffcb80')):'')+
          plain(paw(66,81,.66,wood));
    }
    const curtain=kind==='tirai';
    let sign='';
    if(state==='intip'){
      const d='M0 0Q-2-16 9-19Q17-22 13-28';
      sign=cast(anim(line(d,ink,14)+line(d,k.tailColor||k.fur,9)+
        (k.tailMark?k.pattern==='polos'?'':k.pattern==='loreng'?line('M3-10l-6-3M7-23l2 7',k.tip,4):line('M13-28q4 6-4 9',k.tip,9):k.stripe?line('M3-10l-6-3M7-23l2 7',k.shade,4):''),'tail'),curtain?49:56,curtain?84:kind==='koper'?43:lip-6);
    }
    if(found){
      const board=guest==='selancar'&&!curtain?cast(beachProp(guest,false),17,lip-43,.48):'';
      const ring=guest==='pelampung'?cast(beachProp(guest,false),17,lip-45,.49):'';
      const z=curtain?.49:guest==='selancar'?.5:.55, y=lip-(base==='astro'?84:80)*z;
      sign=board+path('M28 0H64V13H28Z',k.fur,' transform="translate(0 '+(lip-10)+')"')+
        anim(cast(outlined(snapshot(catHead(base,k,'happy','')+swimGear(guest,'',false)),ink,4.5),(guest==='selancar'&&!curtain?38:46)-57*z,y,z),'head');
      front+=ring+dot(31,lip+1,5,k.feet||k.fur)+dot(61,lip+1,5,k.feet||k.fur);
    }
    if(curtain&&found&&guest==='selancar')sign=cast(beachProp(guest,false),14,lip-44,.4)+sign;
    if(miss)sign=cast(line('M-16 0Q-3-1 0-13Q5-3 15 0M-9 0Q-2-1 0-6Q3-1 9 0M0-13V0M-12-8L0 0L12-8',milk,1.6),46,lip-1);
    return svg('hideout',92,96,shade('M4 92a42 4 0 1 0 84 0a42 4 0 1 0-84 0')+
      outlined(back+(!open?lid:'')+sign+front,ink,2.8),'xMidYMax meet');
  }
  const escapeText=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
  function lettering(value,x,y,width,max,fill,title=false,attrs=''){
    const label=String(value);
    const units=Array.from(label).reduce((w,c)=>w+(/[WM@]/.test(c)?1.06:/[ .iIl'!-]/.test(c)?.42:/[a-z0-9]/.test(c)?.68:.82),0);
    const size=Math.min(max,width/Math.max(1,units));
    return '<text x="'+x+'" y="'+(y+size*.35)+'" text-anchor="middle" font-family="'+(title?'Bungee':'Plus Jakarta Sans')+',sans-serif" font-weight="'+(title?400:800)+'" font-size="'+size+'" fill="'+fill+'"'+attrs+'>'+escapeText(label)+'</text>';
  }
  const hotelName=(name,beach)=>lettering(String(name).toUpperCase(),185,beach==='gunung'?63:beach?47:73,beach==='gunung'?204:beach?186:211,23,beach?milk:'#ffeb9d',true,
    beach?'':' stroke="#702b36" stroke-width="3" paint-order="stroke"');

  function showcard({place='kota',name='',floors=1,day=1,happy=0,cats=[],fav='oren',favName=''}={}){
    const sea=place==='pantai', snow=place==='gunung', accent=sea?lagoon:snow?plum:'#8f3049';
    const sky=box(0,0,360,450,0,sea?'#80e2f2':snow?'#b9d8f5':'#9bddf8')+
      dot(298,54,41,milk,' opacity=".36"')+dot(298,54,31,'#ffdc67')+
      repeat(5,i=>cast(cloudShape,[16,93,337,10,359][i],[56,26,88,117,157][i],i%2?1.5:2.8))+
      (sea?box(0,163,360,170,0,foam)+repeat(8,i=>line('M0 '+(183+15*i)+'h360','#85ecdc',3))+
        cast(palm(),2,146,.93)+move(palm(),'translate(359 126) scale(-1 1)'):
        snow?peaks()+repeat(6,i=>cast(fir(),[14,346,4,357,24,336][i],[150,158,196,204,238,244][i],1.5)):
        repeat(12,i=>cast(box(0,0,31,190,0,i%2?'#8cb2cf':'#7c9dc3')+repeat(6,j=>line('M7 '+(12+j*23)+'v7m14-7v7',milk,6)),i*31,144+i*31%64)))+
      path('M0 305Q180 255 360 305V450H0Z',sea?sand:snow?'#e9f5ff':'#a4d779');
    const hotel=outlined(box(30,108,300,184,6,sea?lagoon:snow?plum:wood),ink,3)+
      repeat(4,i=>{
        const x=i%2?183:36,y=i<2?114:204, type=cats[i];
        const roomArt=inside(room(i<2?3:2,sea?(i<2?'p2':'p1'):snow?(i<2?'g2':'g1'):i<2?2:1));
        return move(roomArt,'translate('+x+' '+y+') scale(.94 .7)')+
          (type?actor(type,x+(i<2?35:i%2?62:8),y+4,.6,'happy'):'');
      })+
      outlined(box(26,195,308,9,3,sand)+box(23,286,314,11,4,sand),rim,2.6)+
      cast(inside(roof(place,name||(sea?'CABANG PANTAI':snow?'CABANG GUNUNG':'MENARA MEONG'))),19,18,.87);
    const garden=repeat(2,i=>snow?cast(dot(0,0,30,'#d3e8fb')+dot(33,6,24,milk)+dot(-28,9,22,'#e3f1ff'),i?336:20,303):cast(dot(0,0,30,'#49b88a')+dot(33,6,24,'#69ca87')+dot(-28,9,22,'#77ce8f')+
      cast(flower,13,-14,.8)+cast(flower,-16,2,.55),i?336:20,297))+
      cast(gleam,67,321)+cast(gleam,274,316,.7)+cast(heart,235,215,.88,15)+cast(heart,118,226,.7,-17);
    const hero=actor(fav,110,199,1.18,'happy')+
      outlined(box(85,329,190,34,15,accent)+box(85,325,190,34,15,milk),ink,2.6)+
      paw(103,342,.65,coral)+paw(257,342,.65,coral)+lettering(favName||'Meong',180,342,128,19,accent);
    const stats=box(16,373,328,42,16,accent)+line('M110 383v22M189 383v22',milk,1.5)+
      lettering('Lantai '+floors,63,394,78,15,milk)+lettering('Hari '+day,150,394,66,15,milk)+
      lettering(happy+' tamu bahagia',266,394,139,15,milk)+lettering('menara-kucing.vercel.app',180,429,245,12,ink);
    return svg('showcard',360,450,sky+snapshot(hotel)+garden+snapshot(hero)+stats,'xMidYMid meet');
  }
  // Mimpi tamu. Koordinat kepala berpusat di antara kedua mata.
  function dream(id){
    const pink='#ff96ac', mint='#57d4c1', blue='#5188d0', tan='#eaa960';
    const at=(s,x,y,z=1,a=0)=>move(s,'translate('+x+' '+y+') rotate('+a+') scale('+z+')');
    const head=(type,x,y,z,mood='happy',a=0)=>at(move(outlined(snapshot(catHead(type,breeds[type],mood)),ink,3/z),'translate(-57 -51)'),x,y,z,a);
    const mitt=(x,y,a=0,c=milk)=>at(box(-8,-6,16,13,6,c)+line('M-3 4v2m6-2v2',ink,1.5),x,y,1,a);
    const star=(x,y,z=1,c=milk)=>at(flat('M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10',c),x,y,z);
    const heart=path('M0 8C-19-3-5-13 0-5C6-13 18-3 0 8Z',coral);
    const cloud=flat('M0 0Q1-15 17-14C20-39 55-40 60-19Q80-21 84 0Z','#fff9ed');
    let sky,scene;
    switch(id){
      case 'kardus': {
        sky='#ffc9ad';
        const tower=box(0,0,32,49,2,tan)+flat('M12 1h8v13l-4-3-4 3','#ffe2a4')+
          path('M-3 0v-13h9v6h6v-6h8v6h6v-6h9V0Z','#ffce84')+box(11,20,10,17,5,'#884e49')+
          line('M16-13v-22')+path('M16-35l18 6-18 6Z',coral);
        scene=at(tower,7,54)+at(tower,121,54)+head('oren',80,54,.78,'ok')+
          path('M63 32L58 13L72 21L80 6L89 21L102 13L97 32Z',gold)+dot(80,25,4,coral)+
          box(32,73,96,36,3,tan)+path('M32 73h96l9 12H23Z','#ffd498')+
          flat('M72 75h16l2 8H70Z',milk)+path('M68 109V99a12 12 0 0 1 24 0v10Z','#874d48')+mitt(55,73)+mitt(105,73);
        break;
      }
      case 'bulan':
        sky='#9389d6';
        scene=path('M68 9C-6 14 4 121 78 103Q105 96 108 68C64 103 26 39 68 9Z',gold)+
          line('M37 29Q20 56 39 78',milk,4)+box(53,54,36,23,11,breeds.kecap.fur)+
          line('M76 72Q113 3 134 38','#633b3f',4)+line('M134 38v49',milk,1.8)+
          head('kecap',70,48,.54,'ok',12)+mitt(84,64,30)+at(jumpingFish(false),113,99,.65,-62)+star(103,15)+star(13,46,.7);
        break;
      case 'mochi':
        sky='#f3badb';
        scene=head('belang',78,36,.79,'sleep',-9)+
          path('M44 107C2 109 4 62 35 61Q46 38 70 55Q97 29 120 60C153 56 159 106 120 107Z','#fff7f5')+
          flat('M19 87Q52 102 79 94Q127 104 142 84Q140 105 118 105H43Q23 105 19 87','#ffccd5')+
          plain(dot(65,76,3.5,ink)+dot(95,76,3.5,ink)+dot(55,83,5,pink)+dot(105,83,5,pink))+
          line('M75 81q5 7 10 0')+mitt(40,63,-40)+mitt(118,60,38)+at(heart,131,29,1,15);
        break;
      case 'konser':
        sky='#9b7acb';
        scene=flat('M5 0H36L128 108H60ZM124 0H155L100 108H32Z','#ffdc9480')+
          box(19,93,122,17,8,'#713e86')+repeat(7,i=>plain(dot(32+i*16,101,4,i%2?pink:gold)))+
          path('M55 57L40 94H111L95 57Z',coral)+head('telon',73,46,.81,'happy',-12)+
          line('M90 93l16-31',ink,10)+line('M90 93l16-31',blue,4)+dot(108,60,12,'#bcebf6')+
          line('M102 53l14 12m-17-6 12 10m-9-5 10-10')+mitt(94,80,25)+
          plain(dot(123,36,5,ink)+dot(140,32,5,ink)+dot(20,65,6,ink))+line('M126 36V17l17-4v19M24 65V44l8 5',ink,4);
        break;
      case 'perahu':
        sky='#95dfed';
        scene=line('M104 76V10',ink,4)+path('M105 12Q138 30 144 60L105 57Z',milk)+
          flat('M107 23Q117 32 123 42L107 41Z',coral)+
          path('M17 70Q80 52 143 70Q138 106 80 106T17 70Z','#ff994c')+
          head('siam',66,51,.7,'ok')+plain(dot(117,71,6,mint)+dot(37,73,5,gold))+
          path('M17 70Q80 87 143 70Q134 108 80 108T17 70Z',milk)+line('M25 83Q80 96 135 83',coral,5)+mitt(50,76)+mitt(85,77)+
          repeat(6,i=>at(path('M0 0q14 16 28 0v24H0',mint,' stroke="none"')+line('M0 0q14 16 28 0'),i*28-4,99));
        break;
      case 'bola':
        sky='#ffe29c';
        scene=line('M81 95Q112 115 131 101T151 105',ink,8)+line('M81 95Q112 115 131 101T151 105',coral,3)+
          dot(81,84,30,coral)+line('M54 81Q85 73 90 57M55 92Q89 82 99 64M63 104Q68 84 108 78M73 111Q76 93 108 89M84 111Q86 102 103 101','#ffb0b7',4)+
          line('M64 39Q34 39 39 17',ink,13)+line('M64 39Q34 39 39 17',tan,7)+
          path('M82 32Q66 25 50 49L43 61L69 51L90 55L115 63L104 41Z',tan)+
          mitt(45,58,34)+mitt(114,60,-26)+head('oren',94,32,.58,'happy',11)+line('M15 52h14m-5 12h8M14 76h23',milk,4);
        break;
      case 'super':
        sky='#91c6ff';
        scene=line('M8 80l29-9M27 99l40-12M8 106l7-2',milk,4)+
          path('M90 51C58 9 43 51 9 27Q9 53 24 63L14 71Q48 83 87 72Z',coral)+
          line('M22 41Q41 53 62 43M30 61L68 55M37 45l6 23M54 44l5 19','#ffad89',3)+
          mitt(52,85,21)+path('M98 52Q49 52 52 84Q79 100 110 70Z',blue)+
          path('M74 69l12-3-7 8h6L67 86l6-10h-6Z',gold,' stroke-width="1.8"')+
          line('M109 71l29-22',ink,19)+line('M109 71l29-22',blue,13)+mitt(140,46,-40)+head('oren',99,43,.78,'happy',-16);
        break;
      case 'taman': {
        sky='#b4eac8';
        const bloom=repeat(8,i=>at(dot(0,-16,8,gold),0,0,1,i*45))+at(jumpingFish(false),-19,-13,.64);
        const plant=(x,y,z,a)=>at(line('M0 0V90',ink,6)+line('M0 0V90','#549b69',2)+
          path('M0 52Q-22 51-21 33Q-6 32 0 52Q6 28 21 30Q20 48 0 52Z','#68c675')+bloom,x,y,z,a);
        scene=plant(32,39,1,6)+plant(128,33,1,-5)+head('kecap',81,66,.67)+
          path('M0 104Q43 75 79 97Q118 79 160 100V124H0Z','#8dc95c')+mitt(65,93)+mitt(99,92)+plant(27,93,.75,-4)+plant(135,88,.83,7);
        break;
      }
      case 'kecil':
        sky='#ffbea2';
        scene=box(27,45,106,63,30,breeds.oren.fur)+head('oren',80,46,1.04,'sleep')+
          box(51,71,58,40,2,milk)+path('M43 76l11-16h52l11 16Z','#208d87')+
          repeat(3,i=>box(58+i*17,81,10,10,2,gold))+box(73,96,14,15,3,coral)+
          box(32,77,31,21,10,milk)+box(97,77,31,21,10,milk)+line('M54 91v6m-6-6v6m58-6v6m6-6v6')+at(heart,145,37,.95,15);
        break;
      default: // ikan
        sky='#8bdedc';
        scene=line('M8 56h21M20 95h22M9 102h9',milk,4)+box(56,40,42,28,12,breeds.oren.fur)+head('oren',77,35,.64)+
          move(jumpingFish(false),'translate(158 103) rotate(-7) scale(-2.29 2.1) translate(0 -35)')+
          mitt(65,64,-8)+mitt(96,60,-8);
    }
    return svg('dream',160,120,box(0,0,160,120,0,sky)+
      group(at(cloud,-37,37,.87)+at(cloud,119,66,.88)+at(cloud,-37,124,1.56)+at(cloud,70,123,1.55),'opacity=".65"')+
      star(18,16,.85)+star(143,84,.65)+star(132,14,.55)+outlined(scene,ink,2.8),'xMidYMid slice');
  }
  function dreamBubble(){
    return svg('dream-bubble',48,44,outlined(
      dot(5,39,3,milk)+dot(14,33,4.5,milk)+
      path('M13 29C1 28 1 11 12 10C15 0 30-1 35 8C48 6 51 27 38 29Q26 35 13 29Z',milk)+
      path('M25 7C11 7 12 27 26 25Q32 24 33 19Q20 21 25 7Z',gold),ink,2.4)+
      flat('M33 8l1.6 4L39 14l-4.4 1.5L33 19l-1.5-3.5L28 14l3.5-2Z','#8260bc'),'xMidYMid meet');
  }
  function stamp(day,state){
    const done=state==='sudah', ready=state==='siap', special=+day===7;
    const paper=ready?'#ffe454':done?'#fff8e7':'#f6ecda', tint=done?coral:ready?'#e39930':'#e3d5c4';
    const print=special?path('M14 22L25 30L32 16L39 30L50 22L46 42H18Z',tint)+
      box(18,45,28,4,2,tint)+dot(14,21,3,tint)+dot(50,21,3,tint)+dot(32,15,3,tint)+
      path('M32 28l5 6-5 6-5-6Z',paper):paw(32,34,1.62,tint);
    return svg('stamp',64,64,dot(32,34,29,ready?'#df912f':'#deccb8')+
      outlined(dot(32,31,29,paper),ready?ink:'#dcc5ae',2)+
      dot(32,31,24,'none',' stroke="'+tint+'" stroke-width="2.6"'+(done?'':' stroke-dasharray="4 5"'))+
      move(special?move(print,'translate(4.8 4.8) scale(.85)'):print,done?'rotate(-14 32 32)':'translate(0 -1)')+(ready?line('M14 12l4-3',milk,3):''));
  }
  function stamper(){
    return svg('stamper',110,90,flat('M4 78a51 8 0 1 0 102 0a51 8 0 1 0-102 0','#ddbd97')+
      outlined(box(51,56,57,24,8,'#68769b')+box(51,50,57,23,9,'#fff1ce')+
        box(56,54,47,15,6,'#bc294c')+line('M64 64h32',coral,5)+
        move(box(11,65,43,13,4,'#ae2848')+box(6,55,53,16,5,coral)+
          path('M21 31H44Q37 48 50 55H15Q28 48 21 31Z','#ed913e')+
          path('M11 20L13 6L25 12Q32 10 40 12L52 6L54 20Q60 41 32 41Q5 41 11 20Z',gold)+
          line('M23 23v2m18-2v2',ink,4)+line('M27 29q3 5 5 0q3 5 6 0',ink,2.2)+
          plain(dot(17,29,3,'#ff897b')+dot(47,29,3,'#ff897b'))+line('M13 60h12',milk,3),
          'rotate(-9 32 43)'),ink,3));
  }
  function antic(id,typeA,typeB){
    const kitty=(type,x,y,z,mood='happy',pose='sit',flip=false,r=0)=>{
      const art=snapshot(actor(type,0,0,z,mood,pose)).replace(/<g class="art-zzz">.*?<\/g>/g,'');
      return cast(flip?move(art,'translate('+(120*z)+' 0) scale(-1 1)'):art,x,y,1,r);
    };
    const a=(...p)=>kitty(typeA,...p), b=(...p)=>kitty(typeB,...p);
    let s;
    switch(id){
      case 'tumpuk':
        s=a(20,-6,.82,'happy','sleep')+b(36,-31,.71,'happy','sleep',true)+
          cast(heart,31,28,.74,-18)+cast(crescent,127,24,.69);break;
      case 'kejar':
        s=line('M3 53h16M8 63h16M75 26h13M66 35h16',ink,3)+
          a(15,5,.65,'ok','sit',false,10)+b(88,2,.64,'happy','sit',false,13)+
          outlined(dot(138,83,9,coral),ink,2.6)+line('M132 79q8 1 10 9M135 76q7 1 10 8',milk,2);break;
      case 'jilat':
        s=a(18,0,.76)+b(60,30,.51,'happy','sit',true)+
          outlined(path('M59 50Q61 62 71 56L68 49Z','#ff758e'))+cast(heart,107,19,.97,12);break;
      case 'rebutan':
        s=a(-4,11,.67,'meh','sit',true)+b(73,11,.67,'meh')+
          outlined(path('M49 67Q66 46 90 63L102 57L100 78L90 72Q65 87 49 67Z','#54d7e2')+
            dot(60,66,2,ink)+line('M67 61q5 6 0 12')+dot(49,72,7,milk)+dot(101,72,7,milk),ink,2.6)+
          line('M72 44l6-9-8-1 6-11',ink,6)+line('M72 44l6-9-8-1 6-11',gold,2.8);break;
      case 'kardus':
        s=outlined(box(16,44,118,43,5,'#92503e'))+a(7,5,.62,'ok')+b(67,6,.61,'happy','sit',true)+
          outlined(path('M14 68H136L132 92H18Z','#d38951')+path('M14 67H136L146 80L87 82L76 69L63 82L4 80Z','#ffcb79')+
            box(29,63,17,11,5,milk)+box(104,63,17,11,5,milk),ink,2.8)+paw(75,83,.74,wood);break;
      default:s=a(0,14,.64,'ok','sit',true)+b(73,14,.64);
    }
    return svg('antic',150,96,s,'xMidYMax meet');
  }
  function starKitty(){
    const shape='M-8-9L-3-21Q0-26 4-20L9-9L22-7Q27-6 23-1L14 8L16 20Q16 25 10 22L0 16L-12 22Q-17 24-16 18L-14 7L-24-3Q-27-8-20-8Z';
    return plain(dot(0,0,27,'#ffe67e',' opacity=".2"'))+outlined(path(shape,gold),milk,6)+
      outlined(path(shape,'#ffe35b'),ink,2.7)+flat('M-12 9L0 13L12 9L13 19L0 14L-13 19Z','#ffb231')+
      line('M-12-1q3 5 7 0M5-1q3 5 7 0M-4 6q2 3 4 0q2 3 4 0M-13 4l-6-1m6 4-4 1M13 4l6-1m-6 4 4 1',ink,2.1)+
      dot(0,4,1.7,ink)+dot(-10,6,2.6,'#ff8e68')+dot(10,6,2.6,'#ff8e68')+line('M-1-14l-2 5',milk,3);
  }
  function fallstar(){
    return svg('fallstar',64,60,flat('M23 26Q36 4 61 1L47 15L60 12L41 34Z','#ffb147')+
      cast(starKitty(),29,32,.96)+cast(gleam,54,13,.72)+cast(gleam,7,48,.57),'xMidYMax meet');
  }
  function comet(){
    return svg('comet',120,60,flat('M18 23Q46 2 117 2L82 15L112 14Q77 25 33 52Z','#ff963e')+
      flat('M24 26Q67 6 108 5Q57 20 33 46Z','#ffe461')+line('M37 31Q59 18 81 13',milk,4)+
      cast(starKitty(),29,32,.96)+cast(gleam,99,27,.8)+cast(gleam,65,42,.52),'xMidYMax meet');
  }
  function rasi(id){
    const maps={
      ikan:['M24 49Q55 11 92 41L113 26L111 70L92 56Q55 87 24 49Z',[[24,49],[54,29],[78,32],[92,41],[113,26],[111,70],[92,56],[59,69],[24,49],[46,47]]],
      kardus:['M30 35L70 17L110 35V66L70 81L30 66Z',[[30,35],[70,17],[110,35],[110,66],[70,81],[30,66],[30,35],[70,51],[110,35],null,[70,51],[70,81]]],
      bantal:['M34 33Q21 9 49 22Q69 15 93 22Q120 10 106 34Q114 50 106 65Q119 87 92 74Q69 81 48 74Q20 87 34 63Q25 48 34 33Z',[[30,19],[50,24],[87,22],[110,18],[105,43],[109,76],[82,72],[53,74],[30,78],[35,56],[30,19]]],
      tapak:['M44 64Q70 17 96 64Q109 90 70 77Q33 90 44 64M30 44a9 13 0 1 0 18 0a9 13 0 1 0-18 0M48 27a10 14 0 1 0 20 0a10 14 0 1 0-20 0M72 27a10 14 0 1 0 20 0a10 14 0 1 0-20 0M92 44a9 13 0 1 0 18 0a9 13 0 1 0-18 0',[[39,44],[58,27],[82,27],[101,44],null,[47,71],[70,49],[93,71],[70,75],[47,71]]],
      benang:['M31 48a31 31 0 1 0 62 0a31 31 0 1 0-62 0',[[31,47],[42,24],[65,17],[87,30],[93,50],[78,74],[52,78],[31,47],[65,17],null,[42,24],[93,50],[102,67],[118,58],null,[52,78],[87,30]]],
      kumis:['M34 44L38 16L59 31H81L102 16L106 44Q120 77 70 77T34 44Z',[[34,49],[38,16],[59,31],[81,31],[102,16],[106,49],[93,72],[70,77],[47,72],[34,49],null,[15,46],[48,55],[18,64],null,[125,46],[92,55],[122,64],null,[58,47],[70,57],[82,47]]],
      tikus:['M20 61Q30 41 50 37C48 9 80 12 77 36Q102 42 94 66Q53 77 20 61Z',[[20,61],[42,43],[56,39],[56,22],[71,20],[77,36],[94,53],[94,66],[56,71],[20,61],null,[94,66],[113,61],[119,42],[109,34]]],
      mangkuk:['M25 40Q31 18 70 18T115 40Q106 76 70 76T25 40Z',[[25,40],[45,24],[70,18],[95,24],[115,40],[101,66],[70,76],[39,66],[25,40],[70,47],[115,40]]]
    };
    let s=outlined(box(2,2,136,92,15,'#302d60'),ink,3)+box(6,6,128,84,12,'none',' stroke="#6765ab" stroke-width="1.6"')+
      repeat(24,i=>dot(13+i*37%114,12+i*i*7%72,i%3===0?1.4:.8,'#958fdd'))+cast(gleam,17,20,.58)+cast(gleam,121,76,.6);
    if(Object.hasOwn(maps,id)){
      const [shape,points]=maps[id];
      let d='',start=true;
      for(const p of points){
        if(p)d+=(start?'M':'L')+p.join(' ');
        start=!p;
      }
      s+=path(shape,'#86cffc',' opacity=".22"')+line(d,'#a8eaff',1.9)+points.map(p=>p?
        dot(...p,5.3,'#ffda702e')+dot(...p,3.1,'#ffdf70')+dot(...p,1.8,'white'):'').join('');
    }else s+=cast(gleam,74,37,.95)+cast(gleam,42,65,.55)+cast(gleam,97,60,.52);
    return svg('rasi',140,96,s,'xMidYMid meet');
  }
  function wish(id){
    const fish=path('M-16 0Q-6-14 9-4L16-9V9L9 4Q-6 14-16 0Z','#62dae7')+plain(dot(-8,-1,2,ink))+line('M-2-5q4 5 0 10');
    let s;
    if(id==='ikan')s=cast(fish,36,13,1,7)+cast(fish,22,27,1,-12)+cast(fish,50,29,1,13)+cast(fish,36,39,1,-4)+
      path('M6 42H66Q64 56 36 56T6 42Z',coral)+line('M14 47h44',milk,3);
    else if(id==='peluk')s=box(10,26,52,29,14,'#ffb34e')+box(34,26,28,29,13,milk)+
      cast(outlined(snapshot(catHead('oren',breeds.oren,'happy')),ink,6),4,8,.37,9)+
      cast(outlined(snapshot(catHead('telon',breeds.telon,'happy')),ink,6),26,14,.37,-9)+
      cast(box(-11,-5,22,10,5,milk),38,44,1,-20)+cast(box(-11,-5,22,10,5,'#ffae46'),29,43,1,21)+cast(heart,36,8,.62);
    else s=path('M36 19C3 16 27-10 36 15C45-10 69 16 36 19Z',gold)+box(14,23,44,33,5,coral)+box(11,17,50,12,4,'#ff8696')+
      box(31,17,10,39,2,gold)+cast(gleam,9,11,.72)+cast(gleam,62,38,.93);
    return svg('wish',72,60,outlined(s,ink,2.6),'xMidYMid meet');
  }
  const Art = {antic,fallstar,comet,rasi,wish,stamp,stamper,dream,dreamBubble,kitten,hideout,showcard,find,branch,jar,paint,gift,unbox,toy,scenery,gamecard,fest,garland,drama,napping,neighbor,treat,place,decal,memory,trophy,festival,trim,weather,pavement,postcard,cat,room,front,decor,facility,roof,lot,sky,clouds,street,rainbowBit,levelBadge,fur:type=>(customCat(type)||breeds[beachCats[type]||snowCats[type]||type]||breeds.oren).fur};
  root.Art=Art;
  if(typeof module!=='undefined'&&module.exports)module.exports=Art;
})(globalThis);
