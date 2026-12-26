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
    takada: 'Pemain itu tidak ditemukan.', nama: 'Nickname pemainnya belum benar.', judul: 'Judulnya belum diisi.', penuh: 'Sudah ada 20 surat untuk semua. Tarik salah satu dulu.',
    internet: 'Tidak ada internet. Coba lagi.', server: 'Server sedang bermasalah. Coba lagi sebentar.',
  };
  const IKON = {
    ringkas: 'M4 20V11h4v9zM10 20V4h4v16zM16 20v-6h4v6z', pemain: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-5 4-7 8-7s8 2 8 7z',
    kirim: 'M3 5h18v14H3zM3 6l9 7 9-7', riwayat: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l4 2',
  };

  /** h('div.kelas', { onclick }, ...anak). Anak berupa teks selalu jadi teks biasa. */
  function h(tag, attrs, ...anak) {
    const [nama, ...kelas] = tag.split('.');
    const el = document.createElement(nama);
    if (kelas.length) el.className = kelas.join(' ');
    Object.entries(attrs || {}).forEach(([k, v]) => { if (k in el && k !== 'list') el[k] = v; else if (v !== false) el.setAttribute(k, v); });
    el.append(...anak.flat().filter((x) => x !== null && x !== undefined && x !== false && x !== ''));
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

  const BAGIAN = { ringkas: 'Ringkasan', pemain: 'Pemain', kirim: 'Kirim', riwayat: 'Riwayat' };
  let kini = '';
  let untuk = ''; // penerima yang dipilih dari daftar pemain

  function tampil(...anak) { $('isi').replaceChildren(...anak); }
  function buka(id) {
    kini = id;
    $('menu').hidden = $('keluar').hidden = false;
    $('menu').firstElementChild.replaceChildren(...Object.entries(BAGIAN).map(([k, nama]) => h('button', { onclick: () => { untuk = ''; buka(k); }, ...(k === id ? { 'aria-current': 'page' } : {}) }, ikon(k), nama)));
    window.scrollTo(0, 0);
    HALAMAN[id]();
  }
  /** Halaman yang isinya dari server: tampil setelah datang, kecuali admin sudah pindah bagian. */
  async function muat(id, aksi, susun) {
    tampil(h('h2', null, BAGIAN[id]), h('p.halus', null, 'Memuat...'));
    try {
      const r = await minta(aksi);
      if (kini === id) tampil(h('h2', null, BAGIAN[id]), ...susun(r));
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
    tampil(h('form.kotak.masuk', { onsubmit: kerja(tombol, pesan, async () => { const r = await minta('adminMasuk', { nama: siapa.value.trim(), sandi: sandi.value }); simpanIzin(r.admin); buka('ringkas'); }) },
      kucing('jas'), h('h2', null, 'Khusus admin'), h('p.halus', null, 'Password diminta lagi supaya aman. Berlaku 2 jam.'),
      h('label.isian', null, h('span', null, 'Nickname'), siapa), h('label.isian', null, h('span', null, 'Password'), h('div.sandi', null, sandi, lihat)), pesan, tombol));
  }

  const barisOrang = (x) => h('button.orang', { onclick: () => rincian(x) }, h('b', null, x.nama), h('span.lv', null, `Level ${x.level}`), h('span.isi', null, `${x.lantai} lantai, ${fmt(x.koin)} koin`), h('span.waktu', null, sejak(x.at)));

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
    kotak.replaceChildren(h('h2', null, x.nama), h('dl.rinci', null, butir('Level', x.level), butir('Lantai Hotel Kota', x.lantai), butir('Koin', fmt(x.koin)), butir('Hati', fmt(x.hati)), butir('Terakhir tersimpan', sejak(x.at)), butir('Bergabung', sejak(x.sejak)), butir('Versi game', x.versi || 'Belum tercatat')),
      h('div.tombol', null, h('button.btn', { onclick: () => { kotak.close(); untuk = x.nama; buka('kirim'); } }, 'Kirim surat'), h('button.btn.sepi', { onclick: tanya }, 'Bantu lupa password'), tutup));
    if (!kotak.open) kotak.showModal();
  }

  let draf = null; // surat yang sedang ditulis, supaya tidak hilang kalau pindah bagian
  const drafBaru = () => ({ id: Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => (b % 36).toString(36)).join(''), semua: true, kepada: '', judul: '', isi: '', koin: 0, hati: 0, baju: '', hari: 7 });
  const kartuSurat = (x, kaki) => { const isi = hadiah(x); return h(`article.kotak.surat${isi ? '' : '.biasa'}`, null, h('header', null, x.baju ? kucing(x.baju) : amplop(), h('div', null, h('b', null, x.judul || 'Judul surat'), h('small', null, x.at ? `Terkirim ${sejak(x.at)}, sampai ${new Date(x.sampai).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}` : 'baru saja'))), x.isi && h('p', null, x.isi), (isi || kaki) && h('footer', null, h('span', null, isi || 'Tanpa hadiah'), kaki)); };

  const HALAMAN = {
    ringkas: () => muat('ringkas', 'adminRingkas', (r) => {
      const versi = Object.entries(r.versi).sort((a, b) => b[1] - a[1]);
      const kotak = (n, nama) => h('div.kotak', null, h('b', null, fmt(n)), h('span', null, nama));
      return [h('div.angka', null, kotak(r.semua, 'Punya akun'), kotak(r.baru, 'Akun baru 24 jam'), kotak(r.sehari, 'Main 24 jam ini'), kotak(r.seminggu, 'Main 7 hari ini')),
        h('p.halus', { style: 'margin-top:10px' }, 'Pemain tanpa akun tidak terhitung.'),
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
      const ambil = async (awal) => {
        const giliran = ++urutan;
        const r = await minta('adminDaftar', { cari: cari.value, dari: awal ? 0 : ada });
        if (giliran !== urutan) return; // sudah mengetik yang lain
        if (awal) { daftar.replaceChildren(); ada = 0; }
        daftar.append(...r.pemain.map(barisOrang));
        ada = r.dari + 25;
        daftar.hidden = !r.banyak;
        lagi.hidden = ada >= r.banyak;
        kabar.textContent = r.banyak ? `${fmt(r.banyak)} pemain, yang terakhir main di atas` : 'Tidak ada yang cocok.';
      };
      const salah = (e) => { kabar.textContent = teksGagal(e); };
      let jam = 0;
      cari.oninput = () => { clearTimeout(jam); jam = setTimeout(() => ambil(true).catch(salah), 300); };
      lagi.onclick = kerja(lagi, kabar, () => ambil(false));
      tampil(h('h2', null, 'Pemain'), cari, kabar, daftar, lagi);
      daftar.hidden = true;
      ambil(true).catch(salah);
    },

    kirim() {
      if (!draf) draf = drafBaru();
      if (untuk) { draf.semua = false; draf.kepada = untuk; }
      const d = draf;
      const lihat = h('div');
      const segar = () => { pesan.textContent = ''; lihat.replaceChildren(kartuSurat(d)); siapa.hidden = d.semua; hitungJudul.textContent = `${d.judul.length}/40`; hitungIsi.textContent = `${d.isi.length}/300`; };
      const pilih = (nama, kunci, daftar, kelas = '') => h('fieldset.isian', null, h('legend', null, nama), h(`div.pilih${kelas}`, null, daftar.map(([nilai, teks]) => h('label', null, h('input', { type: 'radio', name: kunci, checked: d[kunci] === nilai, onchange: () => { d[kunci] = nilai; segar(); } }), h('span', null, teks)))));
      const hitungJudul = h('small');
      const hitungIsi = h('small');
      const siapa = h('label.isian', null, h('span', null, 'Nickname pemain'), h('input', { type: 'text', value: d.kepada, maxLength: 16, autocapitalize: 'none', spellcheck: false, oninput: (e) => { d.kepada = e.target.value.trim(); } }));
      const pesan = h('p.pesan', { role: 'alert' });
      const kirim = h('button.btn.penuh', { type: 'submit' }, 'Kirim');
      const periksa = (event) => {
        event.preventDefault();
        pesan.textContent = !d.judul.trim() ? PESAN.judul : !d.semua && !/^[A-Za-z0-9_]{3,16}$/.test(d.kepada) ? PESAN.nama : '';
        if (!pesan.textContent) yakin();
      };
      const yakin = () => {
        const kotak = $('kotak');
        const gagal = h('p.pesan', { role: 'alert' });
        const ya = h('button.btn', null, 'Kirim sekarang');
        ya.onclick = kerja(ya, gagal, async () => {
          await minta('adminKirim', { ...d, kepada: d.semua ? null : d.kepada });
          const ke = d.semua ? 'semua pemain' : d.kepada;
          draf = null;
          untuk = '';
          kotak.replaceChildren(h('h2', null, 'Terkirim!'), h('p', null, `Surat untuk ${ke} muncul saat gamenya dibuka lagi, paling lama sekitar 10 menit.`), h('div.tombol', null, h('button.btn', { onclick: () => { kotak.close(); buka('kirim'); } }, 'Selesai')));
        });
        kotak.replaceChildren(h('h2', null, d.semua ? 'Kirim ke semua pemain?' : `Kirim ke ${d.kepada}?`), h('p.halus', { style: 'margin-bottom:12px' }, d.semua ? 'Termasuk yang main tanpa akun. Hadiah yang sudah diambil tidak bisa ditarik.' : 'Hadiah yang sudah diambil tidak bisa ditarik.'), kartuSurat(d), gagal, h('div.tombol.jajar', null, h('button.btn.sepi', { onclick: () => kotak.close() }, 'Belum'), ya));
        kotak.showModal();
      };
      tampil(h('h2', null, 'Kirim surat'), h('form', { onsubmit: periksa },
        pilih('Untuk', 'semua', [[true, 'Semua pemain'], [false, 'Satu pemain']], '.dua'), siapa,
        h('label.isian', null, h('span', null, 'Judul', hitungJudul), h('input', { type: 'text', value: d.judul, maxLength: 40, placeholder: 'Selamat datang!', oninput: (e) => { d.judul = e.target.value; segar(); } })),
        h('label.isian', null, h('span', null, 'Isi', hitungIsi), h('textarea', { value: d.isi, maxLength: 300, placeholder: 'Boleh dikosongkan', oninput: (e) => { d.isi = e.target.value; segar(); } })),
        pilih('Koin', 'koin', [[0, 'Tanpa'], [500, '500'], [2000, '2.000'], [10000, '10.000'], [50000, '50.000']], '.lima'),
        pilih('Hati', 'hati', [[0, 'Tanpa'], [10, '10'], [50, '50'], [100, '100'], [300, '300']], '.lima'),
        h('fieldset.isian', null, h('legend', null, 'Baju Kucingku'), h('div.pilih.baju', null, BAJU.map(([id, nama]) => h('label', null, h('input', { type: 'radio', name: 'baju', checked: (d.baju || 'polos') === id, onchange: () => { d.baju = id === 'polos' ? '' : id; segar(); } }), h('span', null, kucing(id), nama))))),
        pilih('Berlaku', 'hari', [[3, '3 hari'], [7, '7 hari'], [14, '14 hari'], [30, '30 hari']]),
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
      h('h3', null, 'Yang pernah dilakukan'),
      r.catatan.length ? h('div.kotak.daftar.catatan', null, r.catatan.map((x) => h('div', null, rapikan(x.teks), h('small', null, `${x.siapa}, ${sejak(x.at)}`)))) : h('p.kotak.kosong', null, 'Belum ada catatan.')]),
  };

  $('keluar').onclick = () => { minta('adminKeluar').catch(() => {}); simpanIzin(''); draf = null; tampilMasuk(); };
  $('kotak').addEventListener('click', (e) => { if (e.target === $('kotak')) $('kotak').close(); });
  if (izin) buka('ringkas'); else tampilMasuk();
})();
