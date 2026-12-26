/*
 * Akun: membawa hotel ke perangkat lain lewat nickname dan password. Servernya api/akun.js, layarnya di ui.js.
 * Game tetap jalan penuh tanpa akun dan tanpa internet; akun hanya salinan dari simpanan di perangkat.
 * rev = simpanan akun terakhir yang dikenal perangkat ini. kotor = pemain sudah bermain sejak itu.
 */
(function (root, factory) {
  const buat = factory();
  if (typeof module === 'object' && module.exports) { module.exports = buat; return; }
  const web = /^https?:$/.test(location.protocol) && window.top === window; // game yang ditanam di halaman lain tidak punya servernya
  const KEY = 'menara-meong-akun';
  root.Akun = buat({
    ada: web,
    baca() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } },
    tulis(isi) { try { if (isi) localStorage.setItem(KEY, JSON.stringify(isi)); else localStorage.removeItem(KEY); } catch (e) { /* penyimpanan diblokir: akun hanya berlaku sampai halaman ditutup */ } },
    async kirim(isi) {
      const body = JSON.stringify(isi);
      const batal = new AbortController();
      const jam = setTimeout(() => batal.abort(), 15e3);
      try {
        // keepalive: tetap terkirim walaupun gamenya langsung ditutup. Browser membatasinya 64 KB.
        const r = await fetch('api/akun', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, signal: batal.signal, keepalive: body.length < 60000, cache: 'no-store' });
        const jawab = await r.json().catch(() => null);
        if (!jawab) return { gagal: 'server' };
        return r.ok || jawab.gagal ? jawab : { gagal: 'server' };
      } catch (e) { return { gagal: 'internet' }; } finally { clearTimeout(jam); }
    },
  });
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  return function buat({ ada, baca, tulis, kirim, jam = Date.now }) {
    let diingat = null; // cadangan kalau browser memblokir penyimpanan
    let sibuk = false;
    let ganti = 0; // bertambah tiap kali pemain berbuat sesuatu
    let pilihan = null; // isi akun yang menunggu diputuskan: { data, rev, at }

    const siapa = () => {
      const isi = baca() || diingat;
      return isi && typeof isi.token === 'string' && /^[A-Za-z0-9_]{3,16}$/.test(isi.nama) ? isi : null;
    };
    const catat = (isi) => { diingat = isi; tulis(isi); };
    const ubah = (bagian) => { const isi = siapa(); if (isi) catat({ ...isi, ...bagian }); };
    const capBaru = () => jam().toString(36) + Math.random().toString(36).slice(2, 10);
    const masih = (token) => { const isi = siapa(); return Boolean(isi && isi.token === token); };
    const lepas = () => { pilihan = null; catat(null); };

    /** Satu permintaan dalam satu waktu; yang kedua diabaikan, bukan diantre. */
    const sendiri = (kerja) => async (...isi) => {
      if (sibuk) return { gagal: 'sibuk' };
      sibuk = true;
      try { return await kerja(...isi); } finally { sibuk = false; }
    };

    const terima = (r) => {
      catat({ nama: r.nama, token: r.token, rev: 0, kotor: true, cap: [], at: 0 });
      pilihan = { data: r.data, rev: r.rev, at: r.at };
      return r;
    };

    async function simpan(data, ulang = true) {
      const isi = siapa();
      if (!isi || pilihan) return { lewat: true };
      const lama = isi.cap || []; // tanda kiriman perangkat ini yang belum pasti sampai
      const cap = capBaru();
      const saat = ganti;
      ubah({ cap: [...lama, cap].slice(-8) });
      const r = await kirim({ aksi: 'simpan', token: isi.token, rev: isi.rev, data, cap });
      if (!masih(isi.token)) return { lewat: true };
      if (r.rev && !r.gagal) { ubah({ rev: r.rev, at: jam(), kotor: ganti !== saat, cap: [cap] }); return { ok: true }; }
      if (r.gagal === 'sesi') { lepas(); return r; }
      if (r.gagal !== 'bentrok') { ubah({ kotor: true }); return r; }
      // Simpanan terakhir di akun ternyata kiriman perangkat ini juga, hanya jawabannya yang tidak sempat sampai.
      if (lama.includes(r.cap) && ulang) { ubah({ rev: r.rev, cap: lama }); return simpan(data, false); }
      pilihan = { data: r.data, rev: r.rev, at: r.at };
      ubah({ cap: lama });
      return r;
    }

    return {
      ada,
      siapa,
      sibuk: () => sibuk,
      pilihan: () => pilihan,
      /** Pemain berbuat sesuatu: ada yang perlu disimpan ke akun. */
      tandai() { ganti++; const isi = siapa(); if (isi && !isi.kotor) ubah({ kotor: true }); },
      daftar: sendiri(async (nama, sandi, data) => {
        const cap = capBaru();
        const r = await kirim({ aksi: 'daftar', nama, sandi, data, cap });
        if (!r.gagal) { pilihan = null; catat({ nama: r.nama, token: r.token, rev: r.rev, kotor: false, cap: [cap], at: jam() }); }
        return r;
      }),
      masuk: sendiri(async (nama, sandi) => { const r = await kirim({ aksi: 'masuk', nama, sandi }); return r.gagal ? r : terima(r); }),
      pulih: sendiri(async (nama, kode, sandi) => { const r = await kirim({ aksi: 'pulih', nama, kode, sandi }); return r.gagal ? r : terima(r); }),
      simpan: sendiri((data) => simpan(data)),
      /** Melihat apakah perangkat lain sudah menyimpan. Hasil: { sama } atau { muat } (aman langsung dipakai) atau { gagal: 'bentrok' }. */
      cek: sendiri(async () => {
        const isi = siapa();
        if (!isi) return { lewat: true };
        if (pilihan) return { gagal: 'bentrok' };
        const r = await kirim({ aksi: 'ambil', token: isi.token, rev: isi.rev });
        if (!masih(isi.token)) return { lewat: true };
        if (r.gagal === 'sesi') lepas();
        if (r.gagal) return r;
        if (r.sama) return { sama: true };
        if ((isi.cap || []).includes(r.cap)) { ubah({ rev: r.rev }); return { sama: true }; }
        pilihan = { data: r.data, rev: r.rev, at: r.at };
        return isi.kotor ? { gagal: 'bentrok' } : { muat: true };
      }),
      /** Hotel di akun menggantikan yang di perangkat ini. */
      pakaiAkun() {
        const p = pilihan;
        if (!p) return null;
        pilihan = null;
        ubah({ rev: p.rev, kotor: false, cap: [], at: p.at || jam() });
        return p.data;
      },
      /** Hotel di perangkat ini yang menang; panggil simpan() sesudahnya. */
      pakaiSini() {
        if (!pilihan) return;
        ubah({ rev: pilihan.rev, kotor: true, cap: [] });
        pilihan = null;
      },
      async keluar() {
        const isi = siapa();
        lepas();
        if (isi) await kirim({ aksi: 'keluar', token: isi.token });
      },
      hapus: sendiri(async (sandi) => {
        const isi = siapa();
        if (!isi) return { gagal: 'sesi' };
        const r = await kirim({ aksi: 'hapus', token: isi.token, sandi });
        if (!r.gagal || r.gagal === 'sesi') lepas();
        return r;
      }),
    };
  };
});
