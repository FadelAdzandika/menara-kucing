/*
 * Panel admin (admin.html). Halaman ini terbuka untuk siapa saja, tapi isinya hanya diberikan server kepada akun berperan admin.
 * Semua teks dipasang sebagai teks, bukan HTML; yang lewat innerHTML hanya gambar dari art.js dan ikon di bawah.
 */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const KEY = 'menara-meong-admin';
  const BAJU = Engine.PET_LOOK.baju.list;
  const namaBaju = (id) => (BAJU.find((x) => x[0] === id) || [])[1];
  const fmt = (n) => Number(n).toLocaleString('id-ID');
  const PESAN = {
    salah: 'Nickname atau password salah, atau akun ini bukan admin.', batas: 'Terlalu sering mencoba. Tunggu 15 menit.', izin: 'Waktunya habis. Masuk lagi, ya.',
    admin: 'Akun admin tidak bisa diblokir.', takada: 'Pemain itu tidak ditemukan.', nama: 'Nickname pemainnya belum benar.', judul: 'Judulnya belum diisi.', pilihan: 'Isi 2 sampai 4 pilihan yang berbeda.', penuh: 'Sudah ada 20 surat untuk semua. Tarik salah satu dulu.',
    internet: 'Tidak ada internet. Coba lagi.', server: 'Server sedang bermasalah. Coba lagi sebentar.',
  };
  const IKON = {
    ringkas: 'M4 20V11h4v9zM10 20V4h4v16zM16 20v-6h4v6z', pemain: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-5 4-7 8-7s8 2 8 7z',
    masalah: 'M12 4L2.500 20h19zM12 10v4M12 17v.1',
    saran: 'M8 16c-3-2-4-4-4-6.500a8 8 0 0116 0c0 2.500-1 4.500-4 6.500v1.500H8zM9 21h6', kirim: 'M3 5h18v14H3zM3 6l9 7 9-7', riwayat: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l4 2',
  };

  /** h('div.kelas', { onclick }, ...anak). Anak berupa teks selalu jadi teks biasa. */
  function h(tag, attrs, ...anak) {
    const [nama, ...kelas] = tag.split('.');
    const el = document.createElement(nama);
    if (kelas.length) el.className = kelas.join(' ');
    Object.entries(attrs || {}).forEach(([k, v]) => { if (k in el && k !== 'list') el[k] = v; else if (v !== false) el.setAttribute(k, v); });
    el.append(...anak.flat(2).filter((x) => x !== null && x !== undefined && x !== false && x !== ''));
    return el;
  }
  const gambar = (svg) => { const t = document.createElement('template'); t.innerHTML = svg; return t.content.firstElementChild; };
  const ikon = (id) => gambar(`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="${IKON[id]}"/></svg>`);
  const kucing = (baju) => gambar(Art.cat(Engine.petType(Engine.petLook({ baju })), { mood: 'happy', still: true }));
  const amplop = () => gambar('<svg viewBox="0 0 24 24" aria-hidden="true" stroke="#25263c" stroke-width="1.6" stroke-linejoin="round"><path d="M2.5 5.500h19v14h-19z" fill="#fff6df"/><path d="M3 6l9 7.500L21 6" fill="none"/><path d="M12 17.500c-4-2.500-2-5 0-3.300 2-1.700 4 .8 0 3.300z" fill="#eb5260" stroke="none"/></svg>');
  const sejak = (at) => {
    const m = Math.floor((Date.now() - at) / 6e4);
    if (m < 2) return 'baru saja';
    if (m < 60) return `${m} menit lalu`;
    if (m < 1440) return `${Math.floor(m / 60)} jam lalu`;
    return m < 43200 ? `${Math.floor(m / 1440)} hari lalu` : new Date(at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  const hadiah = (x) => [x.koin && `${fmt(x.koin)} koin`, x.hati && `${fmt(x.hati)} hati`, x.baju && namaBaju(x.baju) && `Baju ${namaBaju(x.baju)}`].filter(Boolean).join(', ');

  /** Catatan server menulis angka polos dan id baju di dalam kurung terakhir. */
  const rapikan = (teks) => teks.replace(/\([^()]*\)$/, (x) => x.replace(/\d{4,}/g, fmt).replace(/baju ([a-z]+)/, (y, id) => `Baju ${namaBaju(id) || id}`));

  // ---------------------------------------------------------------- Server

  let izin = '';
  try { izin = sessionStorage.getItem(KEY) || ''; } catch (e) { /* berlaku sampai halaman ditutup */ }
  const simpanIzin = (x) => { izin = x; try { if (x) sessionStorage.setItem(KEY, x); else sessionStorage.removeItem(KEY); } catch (e) { /* tidak wajib */ } };

  async function minta(aksi, isi) {
    let r = null;
    let status = 0;
    try {
      const jawab = await fetch('api/akun', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ aksi, admin: izin, ...isi }), cache: 'no-store' });
      status = jawab.status;
      r = await jawab.json().catch(() => null);
    } catch (e) { throw new Error('internet'); }
    if (status === 200 && r) return r;
    const alasan = (r && r.gagal) || 'server';
    if (alasan === 'izin') { simpanIzin(''); tampilMasuk(PESAN.izin); }
    throw new Error(alasan);
  }
  const teksGagal = (e) => PESAN[e.message] || PESAN.server;

  /** Tombol yang bekerja: tidak bisa ditekan dua kali, dan kegagalannya ditulis di pesan. */
  function kerja(tombol, pesan, fn) {
    return async (event) => {
      if (event) event.preventDefault();
      if (tombol.disabled) return;
      const lama = tombol.textContent;
      tombol.disabled = true;
      tombol.textContent = 'Sebentar...';
      pesan.textContent = '';
      try { await fn(); } catch (e) { pesan.textContent = teksGagal(e); }
      tombol.disabled = false;
      tombol.textContent = lama;
    };
  }

  // ---------------------------------------------------------------- Halaman

  const BAGIAN = { ringkas: 'Ringkas', pemain: 'Pemain', saran: 'Saran', masalah: 'Error', kirim: 'Kirim', riwayat: 'Riwayat' };
  let kini = '';
  let untuk = ''; // penerima yang dipilih dari daftar pemain
  let balasan = null; // surat yang membalas sebuah saran; terpisah supaya surat yang sedang ditulis tidak tertimpa
  const tanda = { saran: 0, masalah: 0 }; // yang belum selesai
  function tandai(id, n) {
    tanda[id] = n;
    const tab = $('menu').querySelector(`[data-id=${id}]`);
    if (!tab) return;
    if (tab.querySelector('i')) tab.querySelector('i').remove();
    if (n) tab.append(h('i', { 'aria-label': `${n} belum selesai` }, n > 99 ? '99+' : n));
  }

  function tampil(...anak) { $('isi').replaceChildren(...anak.filter(Boolean)); }
  function buka(id) {
    kini = id;
    $('menu').hidden = $('keluar').hidden = false;
    $('menu').firstElementChild.replaceChildren(...Object.entries(BAGIAN).map(([k, nama]) => h('button', { 'data-id': k, onclick: () => { untuk = ''; balasan = null; buka(k); }, ...(k === id ? { 'aria-current': 'page' } : {}) }, ikon(k), nama)));
    Object.keys(tanda).forEach((k) => tandai(k, tanda[k]));
    window.scrollTo(0, 0);
    HALAMAN[id]();
  }
  /** Halaman yang isinya dari server: tampil setelah datang, kecuali admin sudah pindah bagian. */
  async function muat(id, aksi, susun) {
    tampil(h('h2', null, BAGIAN[id]), h('p.halus', null, 'Memuat...'));
    try {
      const r = await minta(aksi);
      if (kini === id) tampil(h('div.kepala', null, h('h2', null, BAGIAN[id]), h('button', { onclick: () => buka(id) }, 'Muat ulang')), ...susun(r));
    } catch (e) {
      if (kini === id && izin) tampil(h('h2', null, BAGIAN[id]), h('p.pesan', { role: 'alert' }, teksGagal(e)), h('button.btn.sepi', { onclick: () => buka(id) }, 'Coba lagi'));
    }
  }

  function tampilMasuk(teks) {
    kini = '';
    $('menu').hidden = $('keluar').hidden = true;
    if ($('kotak').open) $('kotak').close();
    let nama = '';
    try { nama = JSON.parse(localStorage.getItem('menara-meong-akun')).nama || ''; } catch (e) { /* diketik sendiri */ }
    const siapa = h('input', { type: 'text', value: nama, maxLength: 16, autocomplete: 'username', autocapitalize: 'none', spellcheck: false, required: true });
    const sandi = h('input', { type: 'password', maxLength: 72, autocomplete: 'current-password', required: true });
    const pesan = h('p.pesan', { role: 'alert' }, teks || '');
    const tombol = h('button.btn.penuh', { type: 'submit' }, 'Masuk');
    const lihat = h('button.btn.sepi', { type: 'button', onclick: () => { const x = sandi.type === 'password'; sandi.type = x ? 'text' : 'password'; lihat.textContent = x ? 'Tutup' : 'Lihat'; } }, 'Lihat');
    tampil(h('form.kotak.masuk', { onsubmit: kerja(tombol, pesan, async () => { const r = await minta('adminMasuk', { alat: alatIni(), nama: siapa.value.trim(), sandi: sandi.value }); simpanIzin(r.admin); buka('ringkas'); }) },
      kucing('jas'), h('h2', null, 'Khusus admin'), h('p.halus', null, 'Password diminta lagi supaya aman. Berlaku 2 jam.'),
      h('label.isian', null, h('span', null, 'Nickname'), siapa), h('label.isian', null, h('span', null, 'Password'), h('div.sandi', null, sandi, lihat)), pesan, tombol));
  }

  // Alasan yang dibaca pemain: SEBAB di js/ui.js. Kuncinya sama dengan BLOKIR di api/akun.js.
  const SEBAB = { curang: 'Curang', nama: 'Nickname tidak pantas', ganggu: 'Mengganggu pemain', lain: 'Lainnya' };
  /** Perangkat admin dikenali, supaya tidak pernah ikut terblokir. */
  const alatIni = () => { try { return localStorage.getItem('menara-meong-alat') || ''; } catch (e) { return ''; } };
  let segarkan = null; // memuat ulang daftar pemain yang sedang tampil
  const curiga = (x) => [x.janggal && 'Koin atau hatinya lebih banyak dari yang mungkin didapat', x.cepat && `Koin atau hatinya naik terlalu cepat, ditolak ${fmt(x.cepat)} kali`, x.lompat && `Mengganti hotelnya dengan yang jauh lebih kaya ${fmt(x.lompat)} kali`, x.tolak && `${fmt(x.tolak)} simpanan yang diubah dari luar game ditolak`].filter(Boolean).join('. ');
  const barisOrang = (x) => h('button.orang', { onclick: () => rincian(x) }, h('b', null, x.nama, x.blokir ? h('strong.cek.tutup', null, 'Diblokir') : curiga(x) ? h('strong.cek', null, 'Perlu dicek') : null), h('span.lv', null, `Level ${x.level}`), h('span.isi', null, `${x.lantai} lantai, ${fmt(x.koin)} koin`), h('span.waktu', null, sejak(x.at)));

  function rincian(x) {
    const pesan = h('p.pesan', { role: 'alert' });
    const kotak = $('kotak');
    const tutup = h('button.btn.sepi', { onclick: () => kotak.close() }, 'Tutup');
    const butir = (nama, isi) => h('div', null, h('dt', null, nama), h('dd', null, isi));
    const tanya = () => {
      const ya = h('button.btn', null, 'Buat kode');
      ya.onclick = kerja(ya, pesan, async () => {
        const { kode } = await minta('adminKode', { nama: x.nama });
        const salin = h('button.btn', { onclick: async () => { try { await navigator.clipboard.writeText(kode); salin.textContent = 'Tersalin'; } catch (e) { salin.textContent = 'Salin sendiri, ya'; } } }, 'Salin kode');
        kotak.replaceChildren(h('h2', null, 'Kode pemulihan'), h('p', null, 'Kirim kode ini ke ', h('b', null, x.nama), '. Di game: Akun, Masuk, Lupa password, lalu buat password baru.'), h('output.kode', null, kode), h('p.halus', null, 'Kode hanya tampil sekali. Kode lamanya tidak berlaku lagi.'), h('div.tombol', null, salin, tutup));
      });
      kotak.replaceChildren(h('h2', null, 'Bantu lupa password?'), h('p', null, 'Pastikan yang meminta memang ', h('b', null, x.nama), '. Siapa pun yang memegang kodenya bisa membuka akun ini.'), pesan, h('div.tombol.jajar', null, h('button.btn.sepi', { onclick: () => rincian(x) }, 'Kembali'), ya));
    };
    const berubah = (r) => { rincian(r.pemain); if (kini === 'pemain' && segarkan) segarkan(); else buka(kini); };
    const tanyaBlokir = () => {
      let sebab = curiga(x) ? 'curang' : '';
      let hp = false;
      const catatan = h('p.halus', { style: 'margin-top:8px;min-height:4.4em' });
      const jelaskan = () => { catatan.textContent = !hp ? 'Ia masih bisa main tanpa akun, atau membuat akun baru.' : `${x.hp ? `Game terkunci di ${x.hp} HP yang ia pakai` : 'HP-nya terkunci begitu ia membuka game'}, dan tidak bisa dipakai membuat akun lain. Orang serumah yang memakai HP itu ikut terkunci.`; };
      jelaskan();
      const ya = h('button.btn.merah', { disabled: !sebab }, 'Blokir');
      ya.onclick = kerja(ya, pesan, async () => berubah(await minta('adminBlokir', { nama: x.nama, sebab, hp })));
      kotak.replaceChildren(h('h2', null, `Blokir ${x.nama}?`), h('p', null, 'Akunnya tidak bisa menyimpan hotel, berteman, atau dipakai masuk. Datanya tidak dihapus dan blokirnya bisa dibuka kapan saja.'),
        h('fieldset.isian', null, h('legend', null, 'Yang diblokir'), h('div.pilih.dua', null, [[false, 'Akun saja'], [true, 'Akun dan HP']].map(([nilai, teks]) => h('label', null, h('input', { type: 'radio', name: 'hp', checked: nilai === hp, onchange: () => { hp = nilai; jelaskan(); } }), h('span', null, teks)))), catatan),
        h('fieldset.isian', null, h('legend', null, 'Alasan yang dibaca pemain'), h('div.pilih.sebab', null, Object.entries(SEBAB).map(([id, teks]) => h('label', null, h('input', { type: 'radio', name: 'sebab', checked: id === sebab, onchange: () => { sebab = id; ya.disabled = false; } }), h('span', null, teks))))),
        pesan, h('div.tombol.jajar', null, h('button.btn.sepi', { onclick: () => rincian(x) }, 'Kembali'), ya));
    };
    const buka2 = h('button.btn', null, 'Buka blokir');
    buka2.onclick = kerja(buka2, pesan, async () => berubah(await minta('adminBlokir', { nama: x.nama })));
    kotak.replaceChildren(h('h2', null, x.nama), h('dl.rinci', null, butir('Level', x.level), butir('Lantai Hotel Kota', x.lantai), butir('Koin', fmt(x.koin)), butir('Hati', fmt(x.hati)), butir('Terakhir tersimpan', sejak(x.at)), butir('Bergabung', sejak(x.sejak)), butir('Versi game', x.versi || 'Belum tercatat')), ...[x.blokir && h('p.cek-isi', null, h('b', null, `${x.blokir.hp ? 'Akun dan HP diblokir' : 'Diblokir'} ${sejak(x.blokir.at)}. `), `Alasan: ${SEBAB[x.blokir.sebab]}.`), curiga(x) && h('p.cek-isi', null, h('b', null, 'Perlu dicek. '), curiga(x) + '.'), pesan].filter(Boolean),
      x.blokir ? h('div.tombol', null, buka2, tutup)
        : h('div.tombol', null, h('button.btn', { onclick: () => { kotak.close(); untuk = x.nama; buka('kirim'); } }, 'Kirim surat'), h('button.btn.sepi', { onclick: tanya }, 'Bantu lupa password'), h(`div.jajar${x.admin ? '.satu' : ''}`, null, !x.admin && h('button.btn.sepi.awas', { onclick: tanyaBlokir }, 'Blokir akun'), tutup)));
    if (!kotak.open) kotak.showModal();
  }

  let draf = null; // surat yang sedang ditulis, supaya tidak hilang kalau pindah bagian
  const drafBaru = () => ({ id: Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join(''), semua: true, kepada: '', poll: false, pilihan: ['', '', '', ''], judul: '', isi: '', koin: 0, hati: 0, baju: '', hari: 7, notif: false });
  const isiPilihan = (d) => d.pilihan.map((x) => x.trim()).filter(Boolean);
  /** Pilihan polling: dengan batang kalau sudah ada hitungannya. */
  function hasilPolling(x) {
    if (!x.hasil) return h('div.polling', null, x.pilihan.map((p) => h('div', null, h('span', null, p))));
    const semua = x.hasil.reduce((a, b) => a + b, 0);
    const juara = Math.max(...x.hasil);
    return [h('div.polling', null, x.pilihan.map((p, i) => h(`div${juara && x.hasil[i] === juara ? '.juara' : ''}`, null, h('i', { style: `width:${semua ? (x.hasil[i] / semua) * 100 : 0}%` }), h('span', null, p), h('b', null, `${fmt(x.hasil[i])} (${semua ? Math.round((x.hasil[i] / semua) * 100) : 0}%)`)))), h('small', null, semua ? `${fmt(semua)} pemain sudah memilih` : 'Belum ada yang memilih')];
  }
  const kartuSurat = (x, kaki) => { const isi = hadiah(x); return h(`article.kotak.surat${isi ? '' : '.biasa'}`, null, h('header', null, x.baju ? kucing(x.baju) : amplop(), h('div', null, h('b', null, x.judul || 'Judul surat'), h('small', null, x.at ? `Terkirim ${sejak(x.at)}, sampai ${new Date(x.sampai).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}` : 'baru saja'))), x.isi && h('p', null, x.isi), x.pilihan && hasilPolling(x), (isi || kaki) && h('footer', null, h('span', null, isi || 'Tanpa hadiah'), kaki)); };

  const JENIS = { ide: ['Ide', 'kuning'], rusak: ['Ada yang rusak', 'merah'], suka: ['Suka banget', 'hijau'] };

  // ---------------------------------------------------------------- Grafik pemakaian

  const NAMA = { ...Object.fromEntries(Engine.GAMES.map((g) => ['g-' + g.id, g.name])), 'h-album': 'Album', 'h-misi': 'Misi', 'h-kucingku': 'Kucingku', 'h-bab': 'Komik', 'h-studio': 'Studio foto', 'h-dinding': 'Dinding foto', 'h-teman': 'Teman', 'h-kunjung': 'Kunjungi hotel teman', 'h-surat': 'Kotak surat', 'h-cabang': 'Cabang', 'h-pamer': 'Kartu pamer', 'h-hias': 'Hias kamar', 'h-level': 'Level hotel', 'h-rekor': 'Adu rekor', 'h-tahunbaru': 'Tahun Baru' };
  const tanggal = (hari, gaya) => new Date(hari * 864e5).toLocaleDateString('id-ID', { timeZone: 'UTC', ...gaya });
  const NOTIF = { kangen: 'Kucing kangen', teman: 'Kabar teman', ultah: 'Ulang tahun langganan', surat: 'Surat' };
  const jumlah = (daftar, k) => daftar.reduce((n, x) => n + (x[k] || 0), 0);
  let rentang = 30;
  let jenisFitur = 'g';
  let semuaFitur = false; // awalnya lima teratas saja

  /** Angka teratas sumbu: bulat dan sedikit di atas nilai terbesar. */
  function puncak(n) {
    const besar = 10 ** Math.floor(Math.log10(Math.max(n, 4)));
    return [1, 1.2, 1.6, 2, 3, 4, 5, 6, 8, 10].map((x) => Math.round(x * besar)).find((x) => x >= n && x % 2 === 0) || 10 * besar;
  }
  /** Satu batang per hari. Angka hari yang disentuh tampil di atasnya; mulai = hari pertama yang ada catatannya. */
  function grafik(judul, k, hari, mulai) {
    const kini = hari[hari.length - 1].hari;
    const besar = puncak(Math.max(...hari.map((x) => x[k] || 0)));
    const angka = h('b');
    const teks = h('span');
    const batang = hari.map((x) => h(`i${x.hari < mulai ? '.belum' : ''}${x.hari === kini ? '.kini' : ''}`, { style: `--t:${((x[k] || 0) / besar) * 100}%` }));
    let di = -1;
    const lengkap = hari.filter((x) => x.hari >= mulai && x.hari < kini);
    const baca = (i) => {
      if (di >= 0) batang[di].classList.remove('pilihan');
      di = i;
      if (i < 0) {
        const rata = lengkap.length ? jumlah(lengkap, k) / lengkap.length : hari[hari.length - 1][k] || 0;
        angka.textContent = fmt(rata < 10 ? Math.round(rata * 10) / 10 : Math.round(rata));
        teks.textContent = lengkap.length ? 'rata-rata per hari' : 'hari ini';
        return;
      }
      batang[i].classList.add('pilihan');
      const x = hari[i];
      angka.textContent = x.hari < mulai ? '-' : fmt(x[k] || 0);
      teks.textContent = tanggal(x.hari, { weekday: 'long', day: 'numeric', month: 'short' }) + (x.hari < mulai ? ', belum dicatat' : x.hari === kini ? ', masih berjalan' : '');
    };
    const plot = h('div.plot', { tabIndex: 0, role: 'img', 'aria-label': `${judul}, ${hari.length} hari. Pakai panah kiri dan kanan untuk membaca tiap hari.` },
      [besar, besar / 2].map((n) => h('div.garis', { style: `bottom:${(n / besar) * 100}%` }, h('em', null, fmt(n)))), h('div.batang', null, batang));
    const sentuh = (e) => { const r = plot.getBoundingClientRect(); const i = Math.min(hari.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * hari.length))); if (i !== di) baca(i); };
    plot.onpointerdown = plot.onpointermove = sentuh;
    plot.onpointerleave = (e) => { if (e.pointerType === 'mouse') baca(-1); };
    plot.onblur = () => baca(-1);
    plot.onkeydown = (e) => { const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (n) { e.preventDefault(); baca(di < 0 ? hari.length - 1 : Math.min(hari.length - 1, Math.max(0, di + n))); } };
    baca(-1);
    return h('article.kotak.grafik', null, h('h4', null, judul), h('p.baca', { 'aria-live': 'polite' }, angka, teks), plot,
      h('div.sumbu', { 'aria-hidden': 'true' }, [0, Math.floor((hari.length - 1) / 2), hari.length - 1].map((i) => h('span', null, i === hari.length - 1 ? 'Hari ini' : tanggal(hari[i].hari, { day: 'numeric', month: 'short' })))));
  }

  /** Dari 100 pemain baru, berapa yang main lagi besoknya. Hanya hari yang besoknya sudah lewat penuh. */
  function balikMain(hari) {
    let baru = 0;
    let balik = 0;
    hari.slice(0, -2).forEach((x, i) => { baru += x.baru || 0; balik += Math.min(x.baru || 0, hari[i + 1].balik || 0); });
    return h('div.kotak.balik', null, h('b', null, baru ? `${Math.round((balik / baru) * 100)}%` : '-'), h('div', null, h('strong', null, 'Balik main besoknya'), h('span', null, baru ? `${fmt(balik)} dari ${fmt(baru)} pemain baru` : 'Muncul setelah ada pemain baru dan lewat dua hari')));
  }

  function pilihan(nama, daftar, nilai, ganti) {
    return h('div.pilih', { role: 'radiogroup', 'aria-label': nama }, daftar.map(([x, teks]) => h('label', null, h('input', { type: 'radio', name: nama, checked: x === nilai, onchange: () => ganti(x) }), h('span', null, teks))));
  }

  /** Berapa notif yang terkirim dan berapa yang ditekan, menurut rentang yang dipilih. */
  function pemberitahuan(hari, menyala) {
    const baris = Object.entries(NOTIF).map(([id, nama]) => [nama, jumlah(hari, 'nk-' + id), jumlah(hari, 'nt-' + id)]);
    return [h('h3', null, 'Notifikasi'), h('div.kotak.balik', null, h('b', null, fmt(menyala)), h('div', null, h('strong', null, 'HP menyalakan notif'), h('span', null, 'Yang memblokir atau menghapus game keluar sendiri'))),
      baris.some((x) => x[1]) ? h('div.kotak.fitur', { style: 'margin-top:10px' }, baris.map(([nama, kirim, tekan]) => { const p = kirim ? Math.min(100, (tekan / kirim) * 100) : 0; return h('div', null, h('span', null, nama), h('b', null, kirim ? `${Math.round(p)}% ditekan ` : '- ', h('small', null, `${fmt(tekan)} dari ${fmt(kirim)}`)), h('i', { style: `--p:${p}%` })); })) : h('p.halus', { style: 'margin-top:8px' }, 'Belum ada notif yang terkirim. Yang otomatis dikirim sekitar jam 12 siang dan 5 sore.')];
  }

  function pemakaian(semua, menyala) {
    const isi = h('div');
    const kabar = h('div');
    const daftar = h('div.kotak.fitur');
    const pertama = semua.find((x) => x.aktif);
    const mulai = pertama ? pertama.hari : semua[semua.length - 1].hari;
    const fitur = () => {
      const hari = semua.slice(-rentang);
      const aktif = jumlah(hari, 'aktif');
      const urut = Object.keys(NAMA).filter((k) => k[0] === jenisFitur).map((k) => [NAMA[k], jumlah(hari, 'o' + k), jumlah(hari, k)]).sort((a, b) => b[1] - a[1] || b[2] - a[2]);
      const persen = (n) => (aktif ? Math.min(100, (n / aktif) * 100) : 0);
      daftar.replaceChildren(...(aktif ? (semuaFitur ? urut : urut.slice(0, 5)).map(([nama, orang, kali]) => h('div', null, h('span', null, nama), h('b', null, `${Math.round(persen(orang))}% `, h('small', null, `${fmt(kali)} kali`)), h('i', { style: `--p:${persen(orang)}%` }))) : [h('p.kosong', null, 'Belum ada catatan.')]));
      if (aktif) daftar.append(h('button.semua', { onclick: () => { semuaFitur = !semuaFitur; fitur(); } }, semuaFitur ? 'Tampilkan lima teratas' : `Lihat semua (${urut.length})`));
    };
    const susun = () => {
      const hari = semua.slice(-rentang);
      isi.replaceChildren(h('div.sejajar', null, grafik('Pemain per hari', 'aktif', hari, mulai), grafik('Akun baru per hari', 'akun', hari, 0)), balikMain(hari),
        h('details.angka-tabel', null, h('summary', null, 'Lihat dalam tabel'), h('div.kotak', null, h('table', null, h('tr', null, ['Tanggal', 'Pemain', 'Akun baru'].map((x) => h('th', { scope: 'col' }, x))), hari.slice().reverse().map((x) => h('tr', null, h('td', null, tanggal(x.hari, { day: 'numeric', month: 'short' })), h('td', null, x.hari < mulai ? '-' : fmt(x.aktif || 0)), h('td', null, fmt(x.akun))))))));
      kabar.replaceChildren(...pemberitahuan(hari, menyala).flat());
      fitur();
    };
    susun();
    return [h('div.saring', null, h('h3', null, 'Perkembangan'), pilihan('Rentang', [[7, '7 hari'], [30, '30 hari']], rentang, (x) => { rentang = x; susun(); })), isi,
      h('p.halus', { style: 'margin-top:4px' }, `Pemain dihitung per perangkat, termasuk yang tanpa akun. Dicatat sejak ${tanggal(mulai, { day: 'numeric', month: 'long' })}.`),
      h('div.saring', null, h('h3', null, 'Paling sering dibuka'), pilihan('Fitur', [['g', 'Minigame'], ['h', 'Halaman']], jenisFitur, (x) => { jenisFitur = x; fitur(); })), daftar,
      h('p.halus', { style: 'margin-top:8px' }, 'Persen = bagian dari pemain harian yang membukanya.'), kabar];
  }

  const HALAMAN = {
    ringkas: () => muat('ringkas', 'adminRingkas', (r) => {
      tandai('saran', r.saran);
      tandai('masalah', r.masalah);
      const versi = Object.entries(r.versi).sort((a, b) => b[1] - a[1]);
      const kotak = (n, nama, kecil) => h('div.kotak', null, h('b', null, fmt(n)), h('span', null, nama), h('small', null, kecil));
      const [kemarin, sekarang] = r.harian.slice(-2);
      const perlu = [[r.masalah, 'masalah', 'error di HP pemain', '.merah'], [r.saran, 'saran', 'saran belum selesai', '']].filter((x) => x[0]);
      return [h('div.angka', null, kotak(sekarang.aktif || 0, 'Main hari ini', kemarin.aktif ? `Kemarin ${fmt(kemarin.aktif)}` : 'Kemarin belum dicatat'), kotak(sekarang.akun, 'Akun baru hari ini', `Kemarin ${fmt(kemarin.akun)}`), kotak(r.semua, 'Semua akun', `${fmt(r.seminggu)} main minggu ini`)),
        perlu.length > 0 && h('div.perlu', null, perlu.map(([n, id, teks, warna]) => h(`button${warna}`, { onclick: () => buka(id) }, ikon(id), h('span', null, `${fmt(n)} ${teks}`), h('em', null, 'Lihat')))),
        ...pemakaian(r.harian, r.notif),
        h('h3', null, 'Terakhir main'), h('div.kotak.daftar', null, r.terbaru.map(barisOrang)),
        h('h3', null, `Versi game (${fmt(r.dilihat)} pemain terakhir)`), h('div.kotak.versi', null, versi.map(([v, n]) => h('div', null, h('span', null, v === 'lama' ? 'Belum tahu' : `Versi ${v}`), h('i', { style: `width:${(n / versi[0][1]) * 100}%` }), h('span', null, fmt(n)))))];
    }),

    pemain() {
      const cari = h('input', { type: 'search', placeholder: 'Cari nickname', 'aria-label': 'Cari nickname', maxLength: 16, autocapitalize: 'none', spellcheck: false });
      const daftar = h('div.kotak.daftar', { style: 'margin-top:12px' });
      const kabar = h('p.halus', { style: 'margin:10px 0', role: 'status' }, 'Memuat...');
      const lagi = h('button.btn.sepi.penuh', { hidden: true }, 'Tampilkan lagi');
      let urutan = 0;
      let ada = 0;
      let blokir = false;
      const namaSaring = h('span', null, 'Diblokir');
      const saring = h('div.pilih.dua', { role: 'radiogroup', 'aria-label': 'Tampilkan', style: 'margin-bottom:12px' }, [[false, h('span', null, 'Semua')], [true, namaSaring]].map(([nilai, el]) => h('label', null, h('input', { type: 'radio', name: 'saring', checked: nilai === blokir, onchange: () => { blokir = nilai; ambil(true).catch(salah); } }), el)));
      const ambil = async (awal) => {
        const giliran = ++urutan;
        const r = await minta('adminDaftar', { blokir, cari: cari.value, dari: awal ? 0 : ada });
        if (giliran !== urutan) return; // sudah mengetik yang lain
        if (awal) { daftar.replaceChildren(); ada = 0; }
        daftar.append(...r.pemain.map(barisOrang));
        ada = r.dari + 25;
        daftar.hidden = !r.banyak;
        lagi.hidden = ada >= r.banyak;
        namaSaring.textContent = `Diblokir (${fmt(r.diblokir)})`;
        kabar.textContent = r.banyak ? `${fmt(r.banyak)} pemain, yang terakhir ${blokir ? 'diblokir' : 'main'} di atas` : blokir && !cari.value ? 'Tidak ada yang diblokir.' : 'Tidak ada yang cocok.';
      };
      const salah = (e) => { kabar.textContent = teksGagal(e); };
      let jam = 0;
      cari.oninput = () => { clearTimeout(jam); jam = setTimeout(() => ambil(true).catch(salah), 300); };
      lagi.onclick = kerja(lagi, kabar, () => ambil(false));
      segarkan = () => ambil(true).catch(salah);
      tampil(h('h2', null, 'Pemain'), saring, cari, kabar, daftar, lagi);
      daftar.hidden = true;
      ambil(true).catch(salah);
    },

    saran() {
      let beres = false;
      let ada = 0;
      let urutan = 0;
      const daftar = h('div.tumpuk', { style: 'margin-top:14px' });
      const kabar = h('p.halus', { style: 'margin:12px 0', role: 'status' });
      const lagi = h('button.btn.sepi.penuh', { hidden: true, style: 'margin-top:12px' }, 'Tampilkan lagi');
      const saring = [[false, 'Belum selesai'], [true, 'Selesai']].map(([nilai, teks]) => [nilai, teks, h('span', null, teks), nilai]);
      const hitung = (r) => { tandai('saran', r.baru); saring.forEach(([nilai, teks, el]) => { el.textContent = `${teks} (${fmt(nilai ? r.beres : r.baru)})`; }); };
      const ambil = async (awal) => {
        const giliran = ++urutan;
        const r = await minta('adminSaran', { beres, dari: awal ? 0 : ada });
        if (giliran !== urutan) return;
        if (awal) { daftar.replaceChildren(); ada = 0; }
        ada += r.saran.length;
        daftar.append(...r.saran.map(kartu));
        lagi.hidden = !r.saran.length || ada >= (beres ? r.beres : r.baru);
        hitung(r);
        kabar.textContent = ada ? '' : beres ? 'Belum ada yang selesai.' : 'Tidak ada saran baru.';
        kabar.hidden = Boolean(ada);
      };
      const salah = (e) => { kabar.hidden = false; kabar.textContent = teksGagal(e); };
      const kartu = (x) => {
        const gagal = h('p.pesan', { role: 'alert', hidden: true });
        const ubah = (tombol, aksi, isi) => kerja(tombol, gagal, async () => { gagal.hidden = false; await minta(aksi, { id: x.id, ...isi }); await ambil(true); });
        const selesai = h('button.btn.sepi', null, x.beres ? 'Buka lagi' : 'Selesai');
        selesai.onclick = ubah(selesai, 'adminSaranBeres', { beres: !x.beres });
        const hapus = h('button.btn.sepi', null, 'Hapus');
        let yakin = false;
        const jalan = ubah(hapus, 'adminSaranHapus');
        hapus.onclick = () => { if (yakin) jalan(); else { yakin = true; hapus.textContent = 'Yakin?'; hapus.className = 'btn merah'; } };
        const balas = h('button.btn', { onclick: () => { balasan = { ...drafBaru(), semua: false, kepada: x.nama, judul: 'Balasan saranmu', saran: x }; buka('kirim'); } }, x.balas ? 'Balas lagi' : 'Balas');
        const [nama, warna] = JENIS[x.jenis];
        return h('article.kotak.saran', null, h('header', null, h('b', null, x.nama), h(`span.jenis.${warna}`, null, nama)), h('p', null, x.isi), h('small', null, [sejak(x.at), x.versi && `Versi ${x.versi}`, x.hp].filter(Boolean).join(' · ')),
          x.balas && h('blockquote', null, h('b', null, 'Balasanmu'), x.balas), gagal, h('div.aksi', null, balas, selesai, hapus));
      };
      lagi.onclick = kerja(lagi, kabar, () => ambil(false).catch(salah));
      tampil(h('h2', null, 'Saran pemain'), h('div.pilih.dua', { role: 'radiogroup', 'aria-label': 'Tampilkan' }, saring.map(([nilai, , el]) => h('label', null, h('input', { type: 'radio', name: 'saring', checked: nilai === beres, onchange: () => { beres = nilai; ambil(true).catch(salah); } }), el))), kabar, daftar, lagi);
      kabar.textContent = 'Memuat...';
      ambil(true).catch(salah);
    },

    masalah: () => muat('masalah', 'adminMasalah', (r) => {
      tandai('masalah', r.masalah.length);
      const kartu = (x) => {
        const gagal = h('p.pesan', { role: 'alert', hidden: true });
        const salin = h('button.btn.sepi', { onclick: async () => {
          const isi = `Error di Menara Meong\n${x.pesan}\nDi: ${x.tempat}\nVersi: ${x.versi || 'belum tahu'}\nTerjadi: ${x.jumlah} kali\nHP: ${x.hp.join(' | ') || 'belum tahu'}`;
          try { await navigator.clipboard.writeText(isi); salin.textContent = 'Tersalin'; } catch (e) { salin.textContent = 'Gagal menyalin'; }
        } }, 'Salin');
        const beres = h('button.btn', null, 'Sudah dibetulkan');
        beres.onclick = kerja(beres, gagal, async () => { gagal.hidden = false; await minta('adminMasalahBeres', { id: x.id }); buka('masalah'); });
        const butir = (nama, isi) => isi && [h('dt', null, nama), h('dd', null, isi)];
        return h('article.kotak.masalah', null, h('header', null, h('b', null, x.pesan), h('span.jenis.merah', null, `${fmt(x.jumlah)} kali`)),
          h('p.kapan', null, `Terakhir ${sejak(x.at)}, pertama ${sejak(x.pertama)}`),
          h('dl', null, butir('Versi', x.versi), butir('Tempat', x.tempat), butir('HP', x.hp.join('\n') && x.hp.map((y) => h('div', null, y)))), gagal, h('div.tombol.jajar', null, salin, beres));
      };
      return [h('p.halus', { style: 'margin-bottom:12px' }, 'Terkirim otomatis saat game bermasalah di HP pemain. Tekan Salin, lalu tempel ke Claude untuk dibetulkan.'),
        r.masalah.length ? h('div.tumpuk', null, r.masalah.map(kartu)) : h('p.kotak.kosong', null, 'Tidak ada error. Aman!')];
    }),

    kirim() {
      if (!draf) draf = drafBaru();
      if (untuk) { draf.semua = false; draf.poll = false; draf.kepada = untuk; }
      const d = balasan || draf;
      const jadi = () => ({ ...d, semua: d.semua || d.poll, pilihan: d.poll ? isiPilihan(d) : undefined });
      const lihat = h('div');
      const segar = () => { pesan.textContent = ''; lihat.replaceChildren(kartuSurat(jadi())); kepada.hidden = d.poll || Boolean(d.saran); siapa.hidden = d.semua || kepada.hidden; opsi.hidden = !d.poll; namaJudul.textContent = d.poll ? 'Pertanyaan' : 'Judul'; judul.placeholder = d.poll ? 'Mau minigame apa lagi?' : 'Selamat datang!'; hitungJudul.textContent = `${d.judul.length}/40`; hitungIsi.textContent = `${d.isi.length}/300`; };
      const pilih = (nama, kunci, daftar, kelas = '') => h('fieldset.isian', null, h('legend', null, nama), h(`div.pilih${kelas}`, null, daftar.map(([nilai, teks]) => h('label', null, h('input', { type: 'radio', name: kunci, checked: d[kunci] === nilai, onchange: () => { d[kunci] = nilai; segar(); } }), h('span', null, teks)))));
      const namaJudul = h('span');
      const judul = h('input', { type: 'text', value: d.judul, maxLength: 40, oninput: (e) => { d.judul = e.target.value; segar(); } });
      const kepada = pilih('Untuk', 'semua', [[true, 'Semua pemain'], [false, 'Satu pemain']], '.dua');
      const opsi = h('fieldset.isian.opsi', null, h('legend', null, 'Pilihan'), d.pilihan.map((x, i) => h('input', { type: 'text', value: x, maxLength: 30, placeholder: `Pilihan ${i + 1}${i > 1 ? ' (boleh kosong)' : ''}`, 'aria-label': `Pilihan ${i + 1}`, oninput: (e) => { d.pilihan[i] = e.target.value; segar(); } })), h('p.halus', null, 'Pemain cukup tap satu. Hasilnya ada di Riwayat.'));
      const hitungJudul = h('small');
      const hitungIsi = h('small');
      const siapa = h('label.isian', null, h('span', null, 'Nickname pemain'), h('input', { type: 'text', value: d.kepada, maxLength: 16, autocapitalize: 'none', spellcheck: false, oninput: (e) => { d.kepada = e.target.value.trim(); } }));
      const pesan = h('p.pesan', { role: 'alert' });
      const kirim = h('button.btn.penuh', { type: 'submit' }, 'Kirim');
      const periksa = (event) => {
        event.preventDefault();
        const opsiku = isiPilihan(d).map((x) => x.toLowerCase());
        pesan.textContent = !d.judul.trim() ? (d.poll ? 'Pertanyaannya belum diisi.' : PESAN.judul) : d.poll ? (opsiku.length < 2 || new Set(opsiku).size < opsiku.length ? PESAN.pilihan : '') : !d.semua && !/^[A-Za-z0-9_]{3,16}$/.test(d.kepada) ? PESAN.nama : '';
        if (!pesan.textContent) yakin();
      };
      const yakin = () => {
        const x = jadi();
        const kotak = $('kotak');
        const gagal = h('p.pesan', { role: 'alert' });
        const ya = h('button.btn', null, 'Kirim sekarang');
        ya.onclick = kerja(ya, gagal, async () => {
          const hasil = await minta('adminKirim', { ...x, kepada: x.semua ? null : d.kepada, saran: d.saran && d.saran.id });
          const ke = x.semua ? 'semua pemain' : d.kepada;
          if (d.saran) balasan = null; else draf = null;
          untuk = '';
          kotak.replaceChildren(h('h2', null, 'Terkirim!'), h('p', null, `${d.poll ? 'Polling' : 'Surat'} untuk ${ke} muncul saat gamenya dibuka lagi, paling lama sekitar 10 menit.`), x.notif && h('p', null, hasil.notif ? `Notif terkirim ke ${fmt(hasil.notif)} HP.` : 'Notif tidak terkirim: belum ada HP penerima yang menyalakannya.'), h('div.tombol', null, h('button.btn', { onclick: () => { kotak.close(); buka(d.saran ? 'saran' : 'kirim'); } }, 'Selesai')));
        });
        kotak.replaceChildren(h('h2', null, x.semua ? 'Kirim ke semua pemain?' : `Kirim ke ${d.kepada}?`), h('p.halus', { style: 'margin-bottom:12px' }, x.semua ? 'Termasuk yang main tanpa akun. Hadiah yang sudah diambil tidak bisa ditarik.' : 'Hadiah yang sudah diambil tidak bisa ditarik.', x.notif && ' Notifnya langsung terkirim ke HP.'), kartuSurat(x), gagal, h('div.tombol.jajar', null, h('button.btn.sepi', { onclick: () => kotak.close() }, 'Belum'), ya));
        kotak.showModal();
      };
      tampil(h('h2', null, d.saran ? `Balas ${d.saran.nama}` : 'Kirim surat'), d.saran && h('article.kotak.saran', null, h('p', null, d.saran.isi)), h('form', { onsubmit: periksa },
        !d.saran && pilih('Jenis', 'poll', [[false, 'Surat biasa'], [true, 'Polling']], '.dua'), kepada, siapa,
        h('label.isian', null, h('span', null, namaJudul, hitungJudul), judul), opsi,
        h('label.isian', null, h('span', null, 'Isi', hitungIsi), h('textarea', { value: d.isi, maxLength: 300, placeholder: 'Boleh dikosongkan', oninput: (e) => { d.isi = e.target.value; segar(); } })),
        pilih('Koin', 'koin', [[0, 'Tanpa'], [500, '500'], [2000, '2.000'], [10000, '10.000'], [50000, '50.000']], '.lima'),
        pilih('Hati', 'hati', [[0, 'Tanpa'], [10, '10'], [50, '50'], [100, '100'], [300, '300']], '.lima'),
        h('fieldset.isian', null, h('legend', null, 'Baju Kucingku'), h('div.pilih.baju', null, BAJU.map(([id, nama]) => h('label', null, h('input', { type: 'radio', name: 'baju', checked: (d.baju || 'polos') === id, onchange: () => { d.baju = id === 'polos' ? '' : id; segar(); } }), h('span', null, kucing(id), nama))))),
        pilih('Berlaku', 'hari', [[3, '3 hari'], [7, '7 hari'], [14, '14 hari'], [30, '30 hari']]),
        h('label.isian.centang', null, h('input', { type: 'checkbox', checked: d.notif, onchange: (e) => { d.notif = e.target.checked; } }), h('span', null, h('b', null, 'Kirim notif juga'), h('small', null, 'Langsung muncul di HP yang menyalakan notif. Judul suratnya ikut terbaca.'))),
        h('h3', null, 'Yang dilihat pemain'), lihat, pesan, h('div.kirim', null, kirim)));
      segar();
    },

    riwayat: () => muat('riwayat', 'adminSurat', (r) => [
      h('h3', { style: 'margin-top:0' }, 'Surat untuk semua yang masih berlaku'),
      r.surat.length ? h('div.tumpuk', null, r.surat.map((x) => {
        const gagal = h('p.pesan', { role: 'alert', hidden: true });
        let yakin = false;
        const tarik = h('button.btn.sepi', null, 'Tarik');
        const jalan = kerja(tarik, gagal, async () => { gagal.hidden = false; await minta('adminTarik', { id: x.id }); buka('riwayat'); });
        tarik.onclick = () => { if (yakin) jalan(); else { yakin = true; tarik.textContent = 'Yakin tarik?'; tarik.className = 'btn merah'; } };
        return h('div', null, kartuSurat(x, tarik), gagal);
      })) : h('p.kotak.kosong', null, 'Belum ada surat.'),
      r.polling.length > 0 && h('h3', null, 'Polling yang sudah berakhir'), r.polling.length > 0 && h('div.tumpuk', null, r.polling.map((x) => kartuSurat(x))),
      h('h3', null, 'Yang pernah dilakukan'),
      r.catatan.length ? h('div.kotak.daftar.catatan', null, r.catatan.map((x) => h('div', null, rapikan(x.teks), h('small', null, `${x.siapa}, ${sejak(x.at)}`)))) : h('p.kotak.kosong', null, 'Belum ada catatan.')]),
  };

  $('keluar').onclick = () => { minta('adminKeluar').catch(() => {}); simpanIzin(''); draf = balasan = null; tanda.saran = tanda.masalah = 0; tampilMasuk(); };
  $('kotak').addEventListener('click', (e) => { if (e.target === $('kotak')) $('kotak').close(); });
  if (izin) buka('ringkas'); else tampilMasuk();
})();
