/*
 * Akun Menara Meong: nickname dan password untuk membawa hotel ke perangkat lain.
 * Satu alamat, POST /api/akun dengan { aksi, ... }. Simpanan game disimpan apa adanya sesudah segelnya dan batas koinnya diperiksa (layak).
 * Aksi berawalan "admin" hanya untuk akun yang di Redis punya `peran` = admin (HSET mm:akun:<nama> peran admin); lihat LANJUTAN.md.
 * Butuh dua environment variable dari Upstash (atau versi KV_ dari Vercel). Password dan kode pemulihan hanya disimpan sebagai hasil acakan.
 */
'use strict';
const crypto = require('crypto');
const Notif = require('./_notif.js');
const Engine = require('../js/engine.js');

const NAMA = /^[A-Za-z0-9_]{3,16}$/;
const SANDI = { min: 6, max: 72 };
const DATA = 200000; // huruf; simpanan hotel penuh jauh di bawah ini
const SESI = 180 * 86400; // detik, diperpanjang tiap kali dipakai
const HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // tanpa I, O, 0, 1 supaya kode tidak salah baca
// [paling banyak, dalam berapa detik]. Batas per alamat dibuat longgar karena satu operator seluler bisa berbagi alamat.
const BATAS = { daftar: [40, 3600], masukNama: [10, 900], masukAlamat: [60, 900], pulihNama: [6, 3600], pulihAlamat: [30, 3600], admin: [8, 900], saran: [3, 86400], ganti: [3, 7 * 86400], pilih: [60, 3600], ajak: [30, 86400], kunjung: [120, 3600], catat: [600, 3600], masalah: [40, 3600], notif: [300, 3600] };
const BLOKIR = ['curang', 'nama', 'ganggu', 'lain']; // alasan blokir; kalimatnya di js/admin.js dan js/ui.js
const ALAT = /^[a-z0-9]{12,40}$/; // kode acak satu perangkat, dibuat js/akun.js
const HP = { ingat: 5, akun: 2 }; // perangkat yang diingat tiap akun, dan akun baru per perangkat dalam sehari
const ADMIN = 2 * 3600; // detik; panel admin minta password lagi sesudahnya
const SURAT = { banyak: 20, judul: 40, isi: 300, koin: 1e6, hati: 5000, hari: 30 };
const SARAN = { jenis: ['ide', 'rusak', 'suka'], isi: 300, dari: 3, hp: 80, simpan: 300 }; // simpan = paling banyak per keadaan (belum dan sudah selesai)
const POLLING = { teks: 30, simpan: 20, hari: 60 }; // hasilnya masih bisa dilihat admin selama ini sesudah berakhir
const TEMAN = { banyak: 20, ajakan: 30, ingat: 200 }; // paling banyak teman, ajakan yang menunggu, dan nama yang diingat satu akun
const HALAMAN = 25;
// Hitungan pemakaian per hari (js/catat.js). g = minigame, h = halaman. Nama lain ditolak supaya tidak bisa diisi sembarang.
const FITUR = ['g-menara', 'g-ikan', 'g-lift', 'g-umpet', 'g-cuci', 'g-seluncur', 'g-kandang', 'g-capit', 'g-pulang', 'g-trampolin',
  'h-album', 'h-misi', 'h-kucingku', 'h-bab', 'h-studio', 'h-dinding', 'h-teman', 'h-kunjung', 'h-surat', 'h-cabang', 'h-pamer', 'h-hias', 'h-level', 'h-rekor', 'h-tahunbaru'];
const HARIAN = { tampil: 30, simpan: 100 * 86400, kali: 200 }; // hari di panel, detik disimpan, dan paling banyak satu fitur dalam satu kiriman
const MASALAH = { simpan: 60, pesan: 160, hp: 3 };

const sha = (text) => crypto.createHash('sha256').update(text).digest('hex');
const acak = (n) => crypto.randomBytes(n).toString('base64url');
const kunci = (sandi, garam) => new Promise((ok, no) => {
  crypto.scrypt(sandi.normalize('NFKC'), garam, 32, { N: 16384, r: 8, p: 1 }, (e, out) => (e ? no(e) : ok(out.toString('hex'))));
});
const sama = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const kodeBaru = () => Array.from({ length: 12 }, (_, i) => (i && i % 4 === 0 ? '-' : '') + HURUF[crypto.randomInt(HURUF.length)]).join('');
const rapikan = (kode) => String(kode).toUpperCase().replace(/[^A-Z0-9]/g, '');

// Skrip berjalan utuh di Redis, jadi dua perangkat yang menyimpan bersamaan tidak saling menimpa.
const DAFTAR = "if redis.call('EXISTS',KEYS[1])==1 then return 0 end redis.call('HSET',KEYS[1],unpack(ARGV)) return 1";
const SIMPAN = "local a=redis.call('HMGET',KEYS[1],'gen','rev') if not a[1] or a[1]~=ARGV[1] then return -1 end if a[2]~=ARGV[2] then return 0 end local r=tonumber(a[2])+1 redis.call('HSET',KEYS[1],'data',ARGV[3],'cap',ARGV[4],'at',ARGV[5],'rev',tostring(r),'ringkas',ARGV[6]) redis.call('ZADD',KEYS[2],ARGV[5],ARGV[7]) return r";
// Surat pribadi disimpan di akunnya. Ditulis hanya kalau belum berubah sejak dibaca.
const TITIP = "if redis.call('EXISTS',KEYS[1])==0 then return -1 end local s=redis.call('HGET',KEYS[1],'surat') or '' if s~=ARGV[1] then return 0 end redis.call('HSET',KEYS[1],'surat',ARGV[2]) return 1";
const KODE = "if redis.call('EXISTS',KEYS[1])==0 then return 0 end redis.call('HSET',KEYS[1],'kode',ARGV[1]) return 1";
// Satu suara per pemilih; yang sudah memilih mendapat pilihannya yang dulu.
const PILIH = "local v=redis.call('HGET',KEYS[1],ARGV[1]) if v then return tonumber(v) end redis.call('HSET',KEYS[1],ARGV[1],ARGV[2]) redis.call('HINCRBY',KEYS[1],'n:'..ARGV[2],1) redis.call('EXPIRE',KEYS[1],ARGV[3]) return tonumber(ARGV[2])";
// Beberapa hitungan sekaligus dalam satu perintah.
const TAMBAH = "for i=2,#ARGV,2 do redis.call('HINCRBY',KEYS[1],ARGV[i],ARGV[i+1]) end redis.call('EXPIRE',KEYS[1],ARGV[1]) return 1";
const GANTI = "local a=redis.call('HGET',KEYS[1],'gen') if not a or a~=ARGV[1] then return 0 end redis.call('HSET',KEYS[1],'gen',tostring(tonumber(a)+1),'garam',ARGV[2],'kunci',ARGV[3],'kode',ARGV[4]) return tonumber(a)+1";

class Tolak extends Error {
  constructor(alasan, status = 400, isi = {}) { super(alasan); this.alasan = alasan; this.status = status; this.isi = isi; }
}

function upstash(env) {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  const tanya = async (alamat, isi) => {
    const r = await fetch(alamat, { method: 'POST', headers: { Authorization: `Bearer ${token.trim()}`, 'Content-Type': 'application/json' }, body: JSON.stringify(isi) });
    const jawab = await r.json();
    if (!r.ok || jawab.error) throw new Error('redis: ' + (jawab.error || r.status));
    return jawab;
  };
  const redis = async (...perintah) => (await tanya(url.trim(), perintah.map(String))).result;
  /** Beberapa perintah dalam satu perjalanan. */
  redis.banyak = async (daftar) => (daftar.length ? (await tanya(url.trim().replace(/\/+$/, '') + '/pipeline', daftar.map((p) => p.map(String)))).map((x) => { if (x.error) throw new Error('redis: ' + x.error); return x.result; }) : []);
  return redis;
}

function buat(redis, awalan = 'mm:', luar) {
  const notif = Notif.buat(redis, awalan, luar);
  const kAkun = (nama) => awalan + 'akun:' + nama.toLowerCase();
  const kSesi = (token) => awalan + 'sesi:' + sha(token);
  const kAdmin = (token) => awalan + 'admin:' + sha(token);
  const kAktif = awalan + 'aktif'; // nama akun menurut simpanan terakhirnya
  const kLahir = awalan + 'lahir'; // nama akun menurut hari dibuatnya
  const kBlokir = awalan + 'blokir'; // nama akun yang diblokir, menurut waktunya
  const kHp = awalan + 'hp'; // perangkat yang diblokir -> { sebab, nama, at }
  const kHpAdmin = awalan + 'hp:admin'; // perangkat milik admin, tidak pernah ikut terblokir
  const kHadiah = awalan + 'hadiah'; // id surat -> [koin, hati], untuk memeriksa kenaikan koin
  const kSurat = awalan + 'surat'; // surat untuk semua pemain
  const kSaran = awalan + 'saran'; // isi semua saran
  const kSaranBaru = awalan + 'saran:baru'; // id yang belum selesai, menurut waktunya
  const kSaranBeres = awalan + 'saran:beres';
  const kPolling = awalan + 'polling'; // pertanyaan polling, tetap ada sesudah suratnya berakhir
  const kSuara = (id) => awalan + 'polling:' + id;
  const kCatatan = awalan + 'catatan'; // yang pernah dilakukan admin
  const kHari = (hari) => awalan + 'hari:' + hari; // hitungan pemakaian satu hari
  const kMasalah = awalan + 'masalah'; // error dari perangkat pemain

  const angka = (x, besar = 1e12) => Math.min(besar, Math.max(0, Math.floor(Number(x)) || 0));
  /** Ringkasan kecil untuk panel admin, supaya simpanan penuh pemain tidak perlu dibaca lagi. */
  function ringkas(data, versi) {
    let d = {};
    try { d = JSON.parse(data) || {}; } catch (e) { /* tetap disimpan apa adanya */ }
    const kota = d.place && d.place !== 'kota' && d.others ? d.others.kota : d;
    const rupa = {};
    if (d.pet && d.pet.look && typeof d.pet.look === 'object') Object.entries(d.pet.look).slice(0, 12).forEach(([k, v]) => { if (/^[a-z]{2,12}$/i.test(k) && /^[a-z]{2,20}$/i.test(v)) rupa[k] = v; });
    const rekor = {};
    if (d.games && d.games.best && typeof d.games.best === 'object') Object.entries(d.games.best).slice(0, 20).forEach(([k, v]) => { if (/^[a-z]{2,12}$/.test(k) && angka(v, 1e6)) rekor[k] = angka(v, 1e6); });
    const batas = Engine.wealthLimit(d);
    const janggal = angka(d.hearts) > batas.hearts || angka(d.coins) > batas.coins; // hanya ditandai di panel; bisa juga simpanan lama
    return JSON.stringify({ raih: angka(d.stats && d.stats.earned), diberi: batas.gifted, ...(Engine.sealState(data) === 'sah' ? { segel: 1 } : {}), ...(janggal ? { janggal: 1 } : {}), rekor, ...(Object.keys(rupa).length ? { rupa } : {}), level: angka(d.level, 999), lantai: angka(kota && kota.floors, 99), koin: angka(d.coins), hati: angka(d.hearts), versi: /^\d{1,3}\.\d{1,3}$/.test(versi) ? versi : '' });
  }
  const daftarSurat = (teks) => { try { const x = JSON.parse(teks || '[]'); return Array.isArray(x) ? x : []; } catch (e) { return []; } };
  const berlaku = (surat) => surat.filter((x) => x && x.sampai > Date.now()).sort((x, y) => y.at - x.at);
  const semuaDi = async (k) => daftarSurat(`[${(await redis('HVALS', k) || []).join(',')}]`);
  const teks = (x, n) => (typeof x === 'string' ? x.replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, n) : '');
  const kolomSuara = (x) => x.pilihan.map((_, i) => 'n:' + i);
  /** Menambahkan jumlah suara ke surat yang berisi polling. */
  async function denganHasil(surat) {
    const poll = surat.filter((x) => x.pilihan);
    const suara = await redis.banyak(poll.map((x) => ['HMGET', kSuara(x.id), ...kolomSuara(x)]));
    return surat.map((x) => (x.pilihan ? { ...x, hasil: suara[poll.indexOf(x)].map((n) => angka(n)) } : x));
  }
  const suratSemua = async () => denganHasil(berlaku(await semuaDi(kSurat)));

  async function batasi(jenis, siapa) {
    const [banyak, detik] = BATAS[jenis];
    const k = `${awalan}batas:${jenis}:${sha(siapa).slice(0, 24)}`;
    const n = await redis('INCR', k);
    if (n === 1) await redis('EXPIRE', k, detik);
    if (n > banyak) throw new Tolak('batas', 429);
  }
  const periksaNama = (nama) => { if (typeof nama !== 'string' || !NAMA.test(nama)) throw new Tolak('nama'); };
  const periksaSandi = (sandi) => { if (typeof sandi !== 'string' || sandi.length < SANDI.min || sandi.length > SANDI.max) throw new Tolak('sandi'); };
  const periksaData = (data) => { if (typeof data !== 'string' || data[0] !== '{') throw new Tolak('data'); if (data.length > DATA) throw new Tolak('besar', 413); };
  /**
   * Simpanan yang segelnya rusak atau koinnya melebihi yang pernah didapat ditolak. Yang tanpa segel (versi lama) hanya
   * diterima selama akunnya belum pernah menerima yang bersegel. dulu = ringkasan simpanan sebelumnya.
   */
  const layak = (data, dulu = '') => {
    const segel = Engine.sealState(data);
    if (segel !== 'sah') return segel === 'tanpa' && !dulu.includes('"segel":1');
    try { const d = JSON.parse(data); return angka(d.coins) <= Engine.wealthLimit(d).coins + 1000; } catch (e) { return false; }
  };
  /** Akun yang diblokir admin tidak bisa menyimpan, berteman, atau masuk sampai blokirnya dibuka. Datanya tidak dihapus. */
  const blokir = (teks) => { try { const x = JSON.parse(teks || 'null'); return x && BLOKIR.includes(x.sebab) ? x : null; } catch (e) { return null; } };
  const pastikanBebas = (teks) => { const x = blokir(teks); if (x) throw new Tolak('blokir', 403, { sebab: x.sebab }); };
  const alatSah = (x) => typeof x === 'string' && ALAT.test(x);
  const daftarAlat = (teks) => daftarSurat(teks).filter(alatSah);
  const tolakHp = (teks) => { const x = blokir(teks); if (x) throw new Tolak('hpblokir', 403, { sebab: x.sebab, nama: String(x.nama || '') }); };
  const bebasHp = async (alat) => { if (alatSah(alat)) tolakHp(await redis('HGET', kHp, alat)); };
  /** Mengingat perangkat yang dipakai sebuah akun, yang terbaru di depan. */
  async function catatAlat(a, alat) {
    if (!alatSah(alat)) return;
    const lama = daftarAlat(a.alat);
    if (!lama.includes(alat)) await redis('HSET', kAkun(a.nama), 'alat', JSON.stringify([alat, ...lama].slice(0, HP.ingat)));
    if (a.peran === 'admin') await redis('HSET', kHpAdmin, alat, 1);
  }
  /** Mengunci perangkat. Milik admin dilewati, supaya pemilik game tidak terkunci waktu mencoba-coba. */
  async function kunciHp(alat, sebab, nama) {
    if (!alat.length) return;
    const admin = await redis('HMGET', kHpAdmin, ...alat);
    const kena = alat.filter((_, i) => !admin[i]);
    if (kena.length) await redis('HSET', kHp, ...kena.flatMap((x) => [x, JSON.stringify({ sebab, nama, at: Date.now() })]));
  }
  /** Seperti pastikanBebas, dan kalau blokirnya termasuk HP, perangkat yang sedang dipakai ikut dikunci. */
  async function pastikanBebasHp(teks, nama, alat) {
    const x = blokir(teks);
    if (x && x.hp && alatSah(alat)) { await kunciHp([alat], x.sebab, nama); await bebasHp(alat); }
    pastikanBebas(teks);
  }

  /** Hadiah dari surat yang baru diambil sejak simpanan sebelumnya, menurut catatan server. */
  async function hadiahSurat(nama, d) {
    const [data, pribadi] = await redis('HMGET', kAkun(nama), 'data', 'surat');
    let dulu = [];
    try { dulu = JSON.parse(data).letters || []; } catch (e) { /* belum ada */ }
    const id = [...new Set(Array.isArray(d.letters) ? d.letters : [])].filter((x) => typeof x === 'string' && !dulu.includes(x)).slice(0, 40);
    if (!id.length) return [0, 0];
    const [tercatat, umum] = await redis.banyak([['HMGET', kHadiah, ...id], ['HMGET', kSurat, ...id]]);
    const milik = daftarSurat(pribadi);
    return id.reduce(([koin, hati], x, i) => {
      const [k, h] = tercatat[i] ? JSON.parse(tercatat[i]) : [0, 0];
      const surat = tercatat[i] ? {} : milik.find((y) => y.id === x) || daftarSurat(`[${umum[i] || ''}]`)[0] || {};
      return [koin + k + angka(surat.koin), hati + h + angka(surat.hati)];
    }, [0, 0]);
  }
  /**
   * Koin dan hati tidak boleh naik lebih cepat dari yang mungkin didapat sejak simpanan sebelumnya. Yang ditolak bisa
   * tersimpan lagi sendiri begitu waktunya cukup. ganti = pemain memang mengganti hotelnya (dari kode pindahan atau perangkat lain).
   */
  async function wajar(nama, d, data, dulu, at, ganti) {
    let x = {};
    try { x = JSON.parse(dulu || '{}'); } catch (e) { /* belum ada */ }
    if (x.raih === undefined) return; // simpanan dari sebelum ada pemeriksaan ini
    const batas = Engine.growthLimit(data, (Date.now() - at) / 1000);
    const koin = angka(d.stats && d.stats.earned) + Engine.wealthLimit(d).gifted - x.raih - x.diberi;
    const hati = angka(d.hearts) - x.hati;
    if (koin <= batas.coins && hati <= batas.hearts) return;
    const [dariSurat, hatiSurat] = await hadiahSurat(nama, d);
    if (koin <= batas.coins + dariSurat && hati <= batas.hearts + hatiSurat) return;
    if (ganti === true) { await batasi('ganti', nama); await redis('HINCRBY', kAkun(nama), 'lompat', 1); return; }
    await redis('HINCRBY', kAkun(nama), 'cepat', 1);
    throw new Tolak('cepat');
  }
  const cap = (x) => (typeof x === 'string' ? x.slice(0, 40) : '');

  async function baca(nama) {
    const isi = await redis('HGETALL', kAkun(nama));
    if (!isi || !isi.length) return null;
    const a = {};
    for (let i = 0; i < isi.length; i += 2) a[isi[i]] = isi[i + 1];
    return a;
  }
  const titipan = (a) => ({ surat: berlaku(daftarSurat(a.surat)), ...(a.peran === 'admin' ? { admin: true } : {}) });
  const kirim = (a) => ({ nama: a.nama, data: a.data, rev: Number(a.rev), cap: a.cap, at: Number(a.at), ...titipan(a) });
  async function sesiBaru(nama, gen) {
    const token = acak(32);
    await redis('SET', kSesi(token), `${nama.toLowerCase()}:${gen}`, 'EX', SESI);
    return token;
  }
  /** Nama dan gen pemilik token. Ganti password menaikkan gen, jadi semua sesi lama ikut mati. */
  async function pemilik(token) {
    if (typeof token !== 'string' || token.length < 20 || token.length > 100) throw new Tolak('sesi', 401);
    const isi = await redis('GETEX', kSesi(token), 'EX', SESI);
    if (!isi) throw new Tolak('sesi', 401);
    const [nama, gen] = String(isi).split(':');
    return { nama, gen };
  }
  async function akunDari(token, bebas = true) {
    const { nama, gen } = await pemilik(token);
    const a = await baca(nama);
    if (!a || a.gen !== gen) throw new Tolak('sesi', 401);
    if (bebas) pastikanBebas(a.blokir);
    return a;
  }

  /** Izin panel: token pendek yang dibuat setelah password dicek ulang, dan perannya dibaca lagi tiap kali. */
  async function izin({ admin }) {
    if (typeof admin !== 'string' || admin.length < 20 || admin.length > 100) throw new Tolak('izin', 403);
    const isi = await redis('GET', kAdmin(admin));
    if (!isi) throw new Tolak('izin', 403);
    const [nama, gen] = String(isi).split(':');
    const [punya, peran] = await redis('HMGET', kAkun(nama), 'gen', 'peran');
    if (punya !== gen || peran !== 'admin') throw new Tolak('izin', 403);
    return nama;
  }
  const catat = (siapa, teks) => redis.banyak([['LPUSH', kCatatan, JSON.stringify({ at: Date.now(), siapa, teks })], ['LTRIM', kCatatan, 0, 59]]);

  // Teman. Tiap akun punya daftar nama: y = berteman, k = kuajak, m = mengajakku, t = kutolak (ajakannya tidak tampil lagi, dan dia tidak diberi tahu).
  const kTeman = (nama) => awalan + 'teman:' + nama.toLowerCase();
  const kIkan = (nama) => awalan + 'ikan:' + nama.toLowerCase(); // pengirim -> hari terakhir menitip ikan
  const kTos = (nama) => awalan + 'tos:' + nama.toLowerCase(); // penyapa -> hari terakhir tos; '*' = hari terakhir pemilik akun ini menyapa
  const hariIni = () => Math.floor((Date.now() + 7 * 36e5) / 864e5); // hari menurut WIB
  const pasangan = (isi) => Array.from({ length: isi.length / 2 }, (_, i) => [isi[2 * i], isi[2 * i + 1]]);
  const daftarTeman = async (nama) => pasangan(await redis('HGETALL', kTeman(nama)) || []);
  const banyakTeman = (daftar) => daftar.filter((x) => x[1] === 'y' || x[1] === 'k').length;
  /** Ajakan dan ikan yang menunggu, ikut dikirim waktu game menengok akun. */
  async function kabarTeman(nama) {
    const [teman, ikan, tos] = await redis.banyak([['HGETALL', kTeman(nama)], ['HGETALL', kIkan(nama)], ['HGETALL', kTos(nama)]]);
    const status = Object.fromEntries(pasangan(teman || []));
    const dari = (isi) => pasangan(isi || []).filter(([n]) => status[n] === 'y').map(([n, h]) => [n, angka(h)]);
    const hari = hariIni();
    return { ajakan: Object.values(status).filter((x) => x === 'm').length, ikan: dari(ikan), tos: dari(tos), hari, sudahTos: pasangan(tos || []).some(([n, h]) => n === '*' && angka(h) === hari) };
  }
  /** Kabar untuk notifikasi hanya pelengkap: gagal pun ajakan dan ikannya tetap sampai. */
  const kabari = (...x) => notif.kabari(...x).catch(() => {});
  /** Nama teman yang diminta, sesudah dipastikan memang berteman dari kedua sisi. */
  async function pastikanTeman(aku, nama) {
    periksaNama(nama);
    const [a, b, tutup] = await redis.banyak([['HGET', kTeman(aku), nama.toLowerCase()], ['HGET', kTeman(nama), aku], ['HGET', kAkun(nama), 'blokir']]);
    if (a !== 'y' || b !== 'y' || blokir(tutup)) throw new Tolak('bukanteman', 403);
    return nama.toLowerCase();
  }
  const bacaSaran = async (id) => (typeof id === 'string' && daftarSurat(`[${await redis('HGET', kSaran, id) || ''}]`)[0]) || null;
  /** Saran pindah antara belum dan sudah selesai. Yang paling lama dibuang kalau sudah terlalu banyak. */
  async function pindahSaran(x, beres) {
    const [ke, dari] = beres ? [kSaranBeres, kSaranBaru] : [kSaranBaru, kSaranBeres];
    await redis.banyak([['HSET', kSaran, x.id, JSON.stringify({ ...x, beres })], ['ZADD', ke, x.at, x.id], ['ZREM', dari, x.id]]);
    const basi = await redis('ZREVRANGE', ke, SARAN.simpan, -1);
    if (basi.length) await redis.banyak([['HDEL', kSaran, ...basi], ['ZREM', ke, ...basi]]);
  }

  /** Hitungan tiap hari, dari yang terlama. akun = akun yang dibuat hari itu; hitungan lainnya baru ada sejak game mencatatnya. */
  async function harian() {
    const akhir = hariIni();
    const awal = akhir - HARIAN.tampil + 1;
    const hari = Array.from({ length: HARIAN.tampil }, (_, i) => awal + i);
    const [lahir, ...isi] = await redis.banyak([['ZRANGEBYSCORE', kLahir, awal * 864e5 - 7 * 36e5, '+inf', 'WITHSCORES'], ...hari.map((h) => ['HGETALL', kHari(h)])]);
    const akun = {};
    pasangan(lahir || []).forEach(([, at]) => { const h = Math.floor((Number(at) + 7 * 36e5) / 864e5); akun[h] = (akun[h] || 0) + 1; });
    return hari.map((h, i) => ({ hari: h, akun: akun[h] || 0, ...Object.fromEntries(pasangan(isi[i] || []).map(([k, n]) => [k, angka(n)])) }));
  }
  const semuaMasalah = async () => (await semuaDi(kMasalah)).filter((x) => !x.beres).sort((x, y) => y.at - x.at);
  const nomor = (versi) => { const [a, b] = String(versi || '0.0').split('.').map(Number); return a * 1000 + b; };

  /** Akun yang dibuat sebelum ada panel didaftarkan sekali. */
  async function lengkapi() {
    if (await redis('GET', awalan + 'aktif:siap')) return;
    let c = '0';
    do {
      const [lanjut, isi] = await redis('SCAN', c, 'MATCH', awalan + 'akun:*', 'COUNT', 500);
      c = String(lanjut);
      const waktu = await redis.banyak(isi.map((k) => ['HMGET', k, 'at', 'sejak']));
      await redis.banyak(isi.flatMap((k, i) => { const n = k.slice((awalan + 'akun:').length); return [['ZADD', kAktif, 'NX', angka(waktu[i][0], 1e14), n], ['ZADD', kLahir, 'NX', angka(waktu[i][1], 1e14), n]]; }));
    } while (c !== '0');
    await redis('SET', awalan + 'aktif:siap', 1);
  }
  async function pemain(nama) {
    const isi = await redis.banyak(nama.map((n) => ['HMGET', kAkun(n), 'nama', 'at', 'sejak', 'ringkas', 'tolak', 'blokir', 'peran', 'cepat', 'lompat', 'alat']));
    const kurang = nama.filter((_, i) => isi[i][0] && !isi[i][3]);
    const data = await redis.banyak(kurang.map((n) => ['HGET', kAkun(n), 'data']));
    return nama.map((n, i) => {
      const [asli, at, sejak, r, tolak, tutup, peran, cepat, lompat, alat] = isi[i];
      return asli ? { nama: asli, at: angka(at, 1e14), sejak: angka(sejak, 1e14), ...JSON.parse(r || ringkas(data[kurang.indexOf(n)])), tolak: angka(tolak), blokir: blokir(tutup), admin: peran === 'admin', cepat: angka(cepat), lompat: angka(lompat), hp: daftarAlat(alat).length } : null;
    }).filter(Boolean);
  }

  const AKSI_ADMIN = {
    async adminMasuk({ nama, sandi, alat }, alamat) {
      if (typeof nama !== 'string' || !NAMA.test(nama) || typeof sandi !== 'string' || sandi.length > SANDI.max) throw new Tolak('salah', 401);
      await batasi('admin', alamat);
      const a = await baca(nama);
      const coba = await kunci(sandi, a ? a.garam : 'garam-kosong');
      if (!a || !sama(coba, a.kunci) || a.peran !== 'admin') throw new Tolak('salah', 401); // jawabannya sama, supaya tidak ketahuan nama mana yang admin
      const token = acak(32);
      await redis('SET', kAdmin(token), `${nama.toLowerCase()}:${a.gen}`, 'EX', ADMIN);
      if (alatSah(alat)) await redis.banyak([['HSET', kHpAdmin, alat, 1], ['HDEL', kHp, alat]]);
      return { nama: a.nama, admin: token };
    },
    async adminKeluar({ admin }) {
      if (typeof admin === 'string') await redis('DEL', kAdmin(admin));
      return {};
    },
    async adminRingkas(isi) {
      await izin(isi);
      await lengkapi();
      const kini = Date.now();
      const [semua, baru, sehari, seminggu, akhir, saran, pemberitahuan] = await redis.banyak([['ZCARD', kAktif], ['ZCOUNT', kLahir, kini - 864e5, '+inf'], ['ZCOUNT', kAktif, kini - 864e5, '+inf'], ['ZCOUNT', kAktif, kini - 7 * 864e5, '+inf'], ['ZREVRANGE', kAktif, 0, 99], ['ZCARD', kSaranBaru], ['HLEN', awalan + 'notif']]);
      const [orang, perHari, masalah] = await Promise.all([pemain(akhir), harian(), semuaMasalah()]);
      const versi = {};
      orang.forEach((x) => { const v = x.versi || 'lama'; versi[v] = (versi[v] || 0) + 1; });
      return { semua, baru, sehari, seminggu, saran, notif: angka(pemberitahuan), harian: perHari, masalah: masalah.length, versi, dilihat: orang.length, terbaru: orang.slice(0, 5) };
    },
    async adminDaftar(isi) {
      await izin(isi);
      await lengkapi();
      const dari = angka(isi.dari, 1e6);
      const cari = typeof isi.cari === 'string' ? isi.cari.trim().toLowerCase().slice(0, 16) : '';
      const k = isi.blokir ? kBlokir : kAktif;
      const diblokir = angka(await redis('ZCARD', kBlokir));
      if (!cari) {
        const [nama, banyak] = await redis.banyak([['ZREVRANGE', k, dari, dari + HALAMAN - 1], ['ZCARD', k]]);
        return { pemain: await pemain(nama), banyak, dari, diblokir };
      }
      const cocok = (await redis('ZREVRANGE', k, 0, -1)).filter((n) => n.includes(cari));
      return { pemain: await pemain(cocok.slice(dari, dari + HALAMAN)), banyak: cocok.length, dari, diblokir };
    },
    /** sebab kosong = membuka blokir. Akun admin tidak bisa diblokir, supaya pemilik tidak terkunci sendiri. */
    async adminBlokir(isi) {
      const siapa = await izin(isi);
      periksaNama(isi.nama);
      const [asli, peran, alat] = await redis('HMGET', kAkun(isi.nama), 'nama', 'peran', 'alat');
      if (!asli) throw new Tolak('takada', 404);
      const nama = asli.toLowerCase();
      if (!isi.sebab) {
        await redis.banyak([['HDEL', kAkun(nama), 'blokir', 'tolak', 'cepat', 'lompat'], ['ZREM', kBlokir, nama]]);
        const hp = pasangan(await redis('HGETALL', kHp) || []).filter(([, x]) => (blokir(x) || {}).nama === asli).map((x) => x[0]);
        if (hp.length) await redis('HDEL', kHp, ...hp);
        await catat(siapa, `Membuka blokir ${asli}`);
      } else {
        if (!BLOKIR.includes(isi.sebab)) throw new Tolak('data');
        if (peran === 'admin') throw new Tolak('admin');
        await redis.banyak([['HSET', kAkun(nama), 'blokir', JSON.stringify({ sebab: isi.sebab, at: Date.now(), ...(isi.hp === true ? { hp: 1 } : {}) })], ['ZADD', kBlokir, Date.now(), nama]]);
        if (isi.hp === true) await kunciHp(daftarAlat(alat), isi.sebab, asli);
        await catat(siapa, `Memblokir ${asli}${isi.hp === true ? ' dan HP-nya' : ''}`);
      }
      return { pemain: (await pemain([nama]))[0] };
    },
    /** Kode pemulihan baru untuk pemain yang lupa password. Password lama dan perangkat yang masih masuk tidak terganggu. */
    async adminKode(isi) {
      const siapa = await izin(isi);
      periksaNama(isi.nama);
      const kode = kodeBaru();
      if (!await redis('EVAL', KODE, 1, kAkun(isi.nama), sha(rapikan(kode)))) throw new Tolak('takada', 404);
      await catat(siapa, `Membuat kode pemulihan untuk ${isi.nama}`);
      return { nama: isi.nama, kode };
    },
    /** kepada kosong = semua pemain. id dibuat panel, jadi tombol yang tertekan dua kali tetap mengirim satu surat. */
    async adminKirim(isi) {
      const siapa = await izin(isi);
      const { id, kepada } = isi;
      if (typeof id !== 'string' || !/^[a-z0-9]{8,20}$/.test(id)) throw new Tolak('data');
      const surat = { id, judul: teks(isi.judul, SURAT.judul), isi: teks(isi.isi, SURAT.isi), koin: angka(isi.koin, SURAT.koin), hati: angka(isi.hati, SURAT.hati),
        baju: typeof isi.baju === 'string' && /^[a-z]{2,20}$/.test(isi.baju) ? isi.baju : '', at: Date.now(), sampai: Date.now() + Math.max(1, angka(isi.hari, SURAT.hari)) * 864e5 };
      if (!surat.judul) throw new Tolak('judul');
      if (Array.isArray(isi.pilihan)) {
        surat.pilihan = isi.pilihan.map((x) => teks(x, POLLING.teks)).filter(Boolean);
        if (kepada || surat.pilihan.length < 2 || surat.pilihan.length > 4 || new Set(surat.pilihan.map((x) => x.toLowerCase())).size < surat.pilihan.length) throw new Tolak('pilihan');
      }
      /** Surat yang membalas saran: sarannya ikut selesai, juga kalau kiriman pertamanya terputus di tengah. */
      const selesai = async () => {
        const saran = kepada && await bacaSaran(isi.saran);
        if (saran && saran.nama.toLowerCase() === kepada.toLowerCase()) await pindahSaran({ ...saran, balas: surat.isi || surat.judul }, true);
        return { id };
      };
      const hadiah = [surat.koin && surat.koin + ' koin', surat.hati && surat.hati + ' hati', surat.baju && 'baju ' + surat.baju].filter(Boolean).join(', ') || 'tanpa hadiah';
      if (kepada) {
        periksaNama(kepada);
        await redis('HSET', kHadiah, id, JSON.stringify([surat.koin, surat.hati]));
        for (let kali = 0; ; kali++) {
          const lama = await redis('HGET', kAkun(kepada), 'surat') || '';
          const ada = berlaku(daftarSurat(lama));
          if (ada.some((x) => x.id === id)) return selesai();
          const r = await redis('EVAL', TITIP, 1, kAkun(kepada), lama, JSON.stringify([surat, ...ada].slice(0, SURAT.banyak)));
          if (r === -1) throw new Tolak('takada', 404);
          if (r) break;
          if (kali > 3) throw new Error('surat berebut');
        }
      } else {
        const semua = await semuaDi(kSurat);
        const ada = berlaku(semua);
        if (ada.some((x) => x.id === id)) return { id };
        if (ada.length >= SURAT.banyak) throw new Tolak('penuh');
        const basi = semua.filter((x) => !ada.some((y) => y.id === x.id)).map((x) => x.id);
        if (surat.pilihan) {
          const lama = (await semuaDi(kPolling)).sort((x, y) => y.at - x.at).slice(POLLING.simpan - 1).map((x) => x.id);
          await redis.banyak([['HSET', kPolling, id, JSON.stringify({ id, judul: surat.judul, pilihan: surat.pilihan, at: surat.at, sampai: surat.sampai })], ...(lama.length ? [['HDEL', kPolling, ...lama]] : [])]);
        }
        await redis.banyak([['HSET', kHadiah, id, JSON.stringify([surat.koin, surat.hati])], ['HSET', kSurat, id, JSON.stringify(surat)], ...(basi.length ? [['HDEL', kSurat, ...basi]] : [])]);
      }
      await catat(siapa, `${surat.pilihan ? 'Mengirim polling' : 'Mengirim'} "${surat.judul}" ke ${kepada || 'semua pemain'} (${hadiah})`);
      const jadi = await selesai();
      // Suratnya sudah tersimpan; notif yang gagal tidak boleh membuat admin mengirim ulang.
      return isi.notif === true ? { ...jadi, notif: await notif.surat(surat.judul, kepada).catch((e) => { console.error('notif', e.message); return 0; }) } : jadi;
    },
    async adminSurat(isi) {
      await izin(isi);
      const surat = await suratSemua();
      const lewat = (await semuaDi(kPolling)).filter((x) => !surat.some((y) => y.id === x.id) && x.sampai + POLLING.hari * 864e5 > Date.now()).sort((x, y) => y.at - x.at);
      return { surat, polling: await denganHasil(lewat), catatan: (await redis('LRANGE', kCatatan, 0, 59)).map((x) => JSON.parse(x)) };
    },
    /** Yang sudah mengambil hadiahnya tetap memilikinya. */
    async adminTarik(isi) {
      const siapa = await izin(isi);
      const lama = typeof isi.id === 'string' && daftarSurat(`[${await redis('HGET', kSurat, isi.id) || ''}]`)[0];
      if (!lama) return {};
      await redis('HDEL', kSurat, isi.id);
      await catat(siapa, `Menarik "${lama.judul}"`);
      return {};
    },
    async adminSaran(isi) {
      await izin(isi);
      const dari = angka(isi.dari, 1e6);
      const k = isi.beres ? kSaranBeres : kSaranBaru;
      const [id, baru, beres] = await redis.banyak([['ZREVRANGE', k, dari, dari + HALAMAN - 1], ['ZCARD', kSaranBaru], ['ZCARD', kSaranBeres]]);
      const saran = id.length ? (await redis('HMGET', kSaran, ...id)).filter(Boolean).map((x) => JSON.parse(x)) : [];
      return { saran, baru, beres, dari };
    },
    async adminSaranBeres(isi) {
      await izin(isi);
      const x = await bacaSaran(isi.id);
      if (x) await pindahSaran(x, Boolean(isi.beres));
      return {};
    },
    async adminMasalah(isi) {
      await izin(isi);
      return { masalah: await semuaMasalah() };
    },
    /** Yang sudah dibetulkan hanya muncul lagi kalau terjadi di versi yang lebih baru. */
    async adminMasalahBeres(isi) {
      const siapa = await izin(isi);
      const x = typeof isi.id === 'string' && daftarSurat(`[${await redis('HGET', kMasalah, isi.id) || ''}]`)[0];
      if (!x) return {};
      await redis('HSET', kMasalah, x.id, JSON.stringify({ ...x, beres: true }));
      await catat(siapa, `Menandai error "${x.pesan.slice(0, 60)}" sudah dibetulkan`);
      return {};
    },
    async adminSaranHapus(isi) {
      const siapa = await izin(isi);
      const x = await bacaSaran(isi.id);
      if (!x) return {};
      await redis.banyak([['HDEL', kSaran, x.id], ['ZREM', kSaranBaru, x.id], ['ZREM', kSaranBeres, x.id]]);
      await catat(siapa, `Menghapus saran dari ${x.nama}`);
      return {};
    },
  };

  const AKSI = {
    ...AKSI_ADMIN,
    async daftar({ nama, sandi, data, cap: c, versi, alat }, alamat) {
      periksaNama(nama); periksaSandi(sandi); periksaData(data);
      if (!layak(data)) throw new Tolak('segel');
      await bebasHp(alat);
      const kBaru = alatSah(alat) ? `${awalan}batas:akunbaru:${sha(alat).slice(0, 24)}` : '';
      if (kBaru && angka(await redis('GET', kBaru)) >= HP.akun) throw new Tolak('akunbanyak', 429);
      await batasi('daftar', alamat);
      const garam = acak(16);
      const kode = kodeBaru();
      const jadi = await redis('EVAL', DAFTAR, 1, kAkun(nama), 'nama', nama, 'garam', garam, 'kunci', await kunci(sandi, garam), 'kode', sha(rapikan(kode)),
        'gen', 1, 'rev', 1, 'cap', cap(c), 'data', data, 'at', Date.now(), 'sejak', Date.now(), 'ringkas', ringkas(data, versi));
      if (!jadi) throw new Tolak('dipakai', 409);
      if (kBaru && await redis('INCR', kBaru) === 1) await redis('EXPIRE', kBaru, 86400);
      await catatAlat({ nama }, alat);
      await redis.banyak([['ZADD', kAktif, Date.now(), nama.toLowerCase()], ['ZADD', kLahir, Date.now(), nama.toLowerCase()]]);
      return { nama, token: await sesiBaru(nama, 1), kode, rev: 1 };
    },
    async masuk({ nama, sandi, alat }, alamat) {
      if (typeof nama !== 'string' || !NAMA.test(nama) || typeof sandi !== 'string' || sandi.length > SANDI.max) throw new Tolak('salah', 401);
      await bebasHp(alat);
      await batasi('masukAlamat', alamat);
      await batasi('masukNama', nama.toLowerCase() + '|' + alamat);
      const a = await baca(nama);
      const coba = await kunci(sandi, a ? a.garam : 'garam-kosong'); // tetap dihitung supaya lamanya tidak membocorkan nama yang ada
      if (!a || !sama(coba, a.kunci)) throw new Tolak('salah', 401);
      pastikanBebas(a.blokir);
      await catatAlat(a, alat);
      return { ...kirim(a), token: await sesiBaru(a.nama, a.gen) };
    },
    async pulih({ nama, kode, sandi, alat }, alamat) {
      periksaSandi(sandi);
      await bebasHp(alat);
      if (typeof nama !== 'string' || !NAMA.test(nama) || typeof kode !== 'string' || kode.length > 40) throw new Tolak('kode', 401);
      await batasi('pulihAlamat', alamat);
      await batasi('pulihNama', nama.toLowerCase());
      const a = await baca(nama);
      if (!a || !sama(sha(rapikan(kode)), a.kode)) throw new Tolak('kode', 401);
      pastikanBebas(a.blokir);
      const garam = acak(16);
      const baru = kodeBaru();
      const gen = await redis('EVAL', GANTI, 1, kAkun(nama), a.gen, garam, await kunci(sandi, garam), sha(rapikan(baru)));
      if (!gen) throw new Tolak('kode', 401);
      await notif.lepasAkun(nama).catch(() => {});
      return { ...kirim(a), token: await sesiBaru(a.nama, gen), kode: baru };
    },
    /** rev = simpanan terakhir yang dikenal perangkat ini. Kalau di akun sudah lebih baru, tidak ada yang ditimpa dan isinya dikirim balik. */
    async simpan({ token, rev, data, cap: c, versi, ganti, alat }) {
      periksaData(data);
      if (!Number.isInteger(rev)) throw new Tolak('data');
      const { nama, gen } = await pemilik(token);
      const [[punya, dulu, tutup, at, asli, alatLama, peran], [hp]] = await redis.banyak([['HMGET', kAkun(nama), 'gen', 'ringkas', 'blokir', 'at', 'nama', 'alat', 'peran'], ['HMGET', kHp, alatSah(alat) ? alat : '-']]);
      if (punya !== gen) throw new Tolak('sesi', 401);
      tolakHp(hp);
      await pastikanBebasHp(tutup, asli, alat);
      if (!layak(data, dulu || '')) { await redis('HINCRBY', kAkun(nama), 'tolak', 1); throw new Tolak('segel'); }
      await wajar(nama, JSON.parse(data), data, dulu, Number(at), ganti);
      const r = await redis('EVAL', SIMPAN, 2, kAkun(nama), kAktif, gen, rev, data, cap(c), Date.now(), ringkas(data, versi), nama);
      if (r === -1) throw new Tolak('sesi', 401);
      if (!r) throw new Tolak('bentrok', 409, kirim(await akunDari(token)));
      await catatAlat({ nama, alat: alatLama, peran }, alat);
      return { rev: r };
    },
    /** Ditanyakan tiap game dibuka, juga tanpa akun: apakah perangkat ini diblokir. */
    async perangkat({ alat }) {
      await bebasHp(alat);
      return {};
    },
    async ambil({ token, rev, alat }) {
      const a = await akunDari(token, false);
      await bebasHp(alat);
      await pastikanBebasHp(a.blokir, a.nama, alat);
      await catatAlat(a, alat);
      const teman = await kabarTeman(a.nama);
      return Number(a.rev) === rev ? { nama: a.nama, rev, sama: true, ...titipan(a), teman, jam: Date.now() } : { ...kirim(a), teman, jam: Date.now() };
    },
    async keluar({ token }) {
      if (typeof token === 'string') await redis('DEL', kSesi(token));
      return {};
    },
    async teman({ token }) {
      const aku = (await akunDari(token)).nama.toLowerCase();
      const daftar = (await daftarTeman(aku)).filter((x) => x[1] !== 't');
      const isi = await redis.banyak(daftar.flatMap(([n]) => [['HMGET', kAkun(n), 'nama', 'ringkas', 'blokir'], ['HGET', kIkan(n), aku]]));
      const hari = hariIni();
      // Ringkasan dari versi sebelum adu rekor belum memuat rekornya, jadi diambil dari simpanannya.
      const lama = daftar.map((_, i) => i).filter((i) => daftar[i][1] === 'y' && isi[2 * i][0] && !(isi[2 * i][1] || '').includes('"rekor"'));
      const data = await redis.banyak(lama.map((i) => ['HGET', kAkun(daftar[i][0]), 'data']));
      return { ...await kabarTeman(aku), teman: daftar.map(([, status], i) => {
        const nama = isi[2 * i][0];
        const r = lama.includes(i) ? ringkas(data[lama.indexOf(i)]) : isi[2 * i][1];
        if (!nama || blokir(isi[2 * i][2])) return null;
        if (status !== 'y') return { nama, status };
        const x = JSON.parse(r || '{}');
        return { nama, status, level: angka(x.level, 999), lantai: angka(x.lantai, 99), rupa: x.rupa, rekor: x.rekor, dititipi: angka(isi[2 * i + 1]) === hari };
      }).filter(Boolean) };
    },
    /** Mengajak berteman. Kalau dia sudah mengajak lebih dulu, langsung berteman. */
    async temanAjak({ token, nama }) {
      periksaNama(nama);
      const saya = (await akunDari(token)).nama;
      const aku = saya.toLowerCase();
      const dia = nama.toLowerCase();
      if (dia === aku) throw new Tolak('sendiri');
      const [mereka, daftar, asli] = await Promise.all([daftarTeman(dia), daftarTeman(aku), redis('HMGET', kAkun(dia), 'nama', 'blokir').then(([n, tutup]) => (blokir(tutup) ? null : n))]);
      if (!asli) throw new Tolak('takada', 404);
      const status = Object.fromEntries(daftar)[dia];
      const balik = Object.fromEntries(mereka)[aku];
      if (status === 'y' && balik === 'y') return { nama: asli, status: 'y' };
      if (status !== 'k' && banyakTeman(daftar) >= TEMAN.banyak) throw new Tolak('penuhteman');
      if (balik === 'k' || balik === 'y') {
        await redis.banyak([['HSET', kTeman(aku), dia, 'y'], ['HSET', kTeman(dia), aku, 'y']]);
        return { nama: asli, status: 'y' };
      }
      await batasi('ajak', aku);
      const sampai = balik !== 't' && mereka.length < TEMAN.ingat && mereka.filter((x) => x[1] === 'm').length < TEMAN.ajakan;
      await redis.banyak([['HSET', kTeman(aku), dia, 'k'], ...(sampai ? [['HSET', kTeman(dia), aku, 'm']] : [])]);
      if (sampai && balik !== 'm') await kabari('ajakan', dia, saya);
      return { nama: asli, status: 'k' };
    },
    /** Menolak ajakan, membatalkan ajakan sendiri, atau berhenti berteman. */
    async temanLepas({ token, nama }) {
      periksaNama(nama);
      const aku = (await akunDari(token)).nama.toLowerCase();
      const dia = nama.toLowerCase();
      const [status, balik] = await redis.banyak([['HGET', kTeman(aku), dia], ['HGET', kTeman(dia), aku]]);
      if (status === 'm') await redis('HSET', kTeman(aku), dia, 't');
      else if (status === 'k' || status === 'y') await redis.banyak([['HDEL', kTeman(aku), dia], ['HDEL', kIkan(aku), dia], ['HDEL', kIkan(dia), aku], ['HDEL', kTos(aku), dia], ['HDEL', kTos(dia), aku], ...(balik && balik !== 't' ? [['HDEL', kTeman(dia), aku]] : [])]);
      return {};
    },
    /** Isi Hotel Kota teman untuk digambar. Hanya bagian yang memang terlihat di layarnya. */
    async temanKunjung({ token, nama }) {
      const aku = (await akunDari(token)).nama.toLowerCase();
      const dia = await pastikanTeman(aku, nama);
      await batasi('kunjung', aku);
      const [asli, data, ikan] = await redis.banyak([['HGET', kAkun(dia), 'nama'], ['HGET', kAkun(dia), 'data'], ['HGET', kIkan(dia), aku]]);
      let d = {};
      try { d = JSON.parse(data) || {}; } catch (e) { /* digambar sebagai hotel kosong */ }
      const kamar = (Array.isArray(d.rooms) ? d.rooms : []).slice(0, 40).filter((r) => r && typeof r === 'object').map((r) => ({ id: r.id, floor: r.floor, level: r.level, decor: r.decor, paint: r.paint, doll: r.doll, cat: r.cat && !r.cat.away ? { id: r.cat.id, type: r.cat.type, trait: r.cat.trait, name: r.cat.name } : null }));
      return { nama: asli, dititipi: angka(ikan) === hariIni(), hotel: { level: d.level, floors: d.floors, rooms: kamar, facilities: d.facilities, dolls: d.dolls, wall: Array.isArray(d.wall) ? d.wall.slice(0, 6) : [], wallTop: d.wallTop, names: { kota: d.names && d.names.kota }, pet: d.pet && { name: d.pet.name, look: d.pet.look } } };
    },
    /** Titip ikan: sekali sehari untuk tiap teman. */
    async temanIkan({ token, nama }) {
      const saya = (await akunDari(token)).nama;
      const aku = saya.toLowerCase();
      const dia = await pastikanTeman(aku, nama);
      const hari = hariIni();
      if (angka(await redis('HGET', kIkan(dia), aku)) === hari) return {};
      await redis('HSET', kIkan(dia), aku, hari);
      await kabari('ikan', dia, saya);
      return {};
    },
    /** Tos dengan kucing teman yang mampir: satu teman sehari, dan keduanya dapat hati. */
    async temanTos({ token, nama }) {
      const saya = (await akunDari(token)).nama;
      const aku = saya.toLowerCase();
      const dia = await pastikanTeman(aku, nama);
      const hari = hariIni();
      if (angka(await redis('HGET', kTos(aku), '*')) === hari) return { hari, sudah: true };
      await redis.banyak([['HSET', kTos(aku), '*', hari], ['HSET', kTos(dia), aku, hari]]);
      await kabari('tos', dia, saya);
      return { hari };
    },
    /** Saran untuk pengelola game. id dibuat perangkat, jadi kiriman ulang karena jawabannya tidak sampai tidak dihitung dua kali. */
    async saran({ token, id, jenis, isi, versi, hp }) {
      if (typeof id !== 'string' || !/^[a-z0-9]{8,20}$/.test(id) || !SARAN.jenis.includes(jenis)) throw new Tolak('data');
      const tulisan = teks(isi, SARAN.isi);
      if (tulisan.length < SARAN.dari) throw new Tolak('pendek');
      const a = await akunDari(token);
      if (await bacaSaran(id)) return {};
      await batasi('saran', a.nama.toLowerCase());
      await pindahSaran({ id, nama: a.nama, jenis, isi: tulisan, versi: /^\d{1,3}\.\d{1,3}$/.test(versi) ? versi : '', hp: teks(hp, SARAN.hp).replace(/\n/g, ' '), at: Date.now() }, false);
      return {};
    },
    /** Hitungan pemakaian dari satu perangkat, tanpa nama. */
    async catat({ hari, aktif, baru, balik, n, p }, alamat) {
      const kini = hariIni();
      if (!Number.isInteger(hari) || hari > kini + 1 || hari < kini - 3) throw new Tolak('data');
      const isi = [['aktif', aktif], ['baru', baru], ['balik', balik]].filter((x) => x[1] === 1);
      const kali = n && typeof n === 'object' ? n : {};
      const orang = Array.isArray(p) ? p : [];
      FITUR.forEach((f) => { const x = angka(kali[f], HARIAN.kali); if (x) isi.push([f, x]); if (x && orang.includes(f)) isi.push(['o' + f, 1]); });
      if (!isi.length) return {};
      await batasi('catat', alamat);
      await redis('EVAL', TAMBAH, 1, kHari(Math.min(hari, kini)), HARIAN.simpan, ...isi.flat());
      return {};
    },
    /** Error dari perangkat pemain. Pesan yang sama di berkas yang sama digabung jadi satu. */
    async masalah({ pesan, tempat, versi, hp }, alamat) {
      const p = teks(pesan, MASALAH.pesan).replace(/\n/g, ' ');
      if (!p || typeof tempat !== 'string' || !/^[\w.-]{1,40}:\d{1,7}:\d{1,7}$/.test(tempat)) throw new Tolak('data');
      await batasi('masalah', alamat);
      const v = /^\d{1,3}\.\d{1,3}$/.test(versi) ? versi : '';
      const id = sha(p + '|' + tempat.split(':')[0]).slice(0, 16);
      const lama = daftarSurat(`[${await redis('HGET', kMasalah, id) || ''}]`)[0];
      const lebihBaru = !lama || nomor(v) > nomor(lama.versi);
      if (lama && lama.beres && !lebihBaru) return {};
      const dulu = lama && !lama.beres ? lama : { jumlah: 0, hp: [], pertama: Date.now() };
      const alat = teks(hp, SARAN.hp).replace(/\n/g, ' ');
      const x = { id, pesan: p, tempat: lebihBaru ? tempat : lama.tempat, versi: lebihBaru ? v : lama.versi, jumlah: dulu.jumlah + 1, hp: [...new Set([alat, ...dulu.hp])].filter(Boolean).slice(0, MASALAH.hp), pertama: dulu.pertama, at: Date.now() };
      await redis('HSET', kMasalah, id, JSON.stringify(x));
      if (!lama && await redis('HLEN', kMasalah) > MASALAH.simpan) {
        const basi = (await semuaDi(kMasalah)).sort((a, b) => (b.beres ? 0 : 1) - (a.beres ? 0 : 1) || b.at - a.at).slice(MASALAH.simpan).map((y) => y.id);
        if (basi.length) await redis('HDEL', kMasalah, ...basi);
      }
      return {};
    },
    /** Memilih di polling. Tanpa akun pun boleh; perangkatnya dikenali dari kode acak buatan game. */
    async pilih({ id, pilihan, pemilih, token }, alamat) {
      if (typeof id !== 'string' || !/^[a-z0-9]{8,20}$/.test(id) || !Number.isInteger(pilihan)) throw new Tolak('data');
      const [surat] = berlaku(daftarSurat(`[${await redis('HGET', kSurat, id) || ''}]`));
      if (!surat || !surat.pilihan) throw new Tolak('selesai', 404);
      if (pilihan < 0 || pilihan >= surat.pilihan.length) throw new Tolak('data');
      let siapa = '';
      if (token) { try { siapa = 'a:' + sha((await akunDari(token)).nama.toLowerCase()).slice(0, 24); } catch (e) { if (!(e instanceof Tolak)) throw e; } }
      if (!siapa) {
        if (typeof pemilih !== 'string' || !/^[a-z0-9]{12,40}$/.test(pemilih)) throw new Tolak('data');
        siapa = 't:' + pemilih;
      }
      await batasi('pilih', alamat);
      const jadi = await redis('EVAL', PILIH, 1, kSuara(id), siapa, pilihan, Math.ceil((surat.sampai - Date.now()) / 1000) + POLLING.hari * 86400);
      return { pilihan: jadi, hasil: (await denganHasil([surat]))[0].hasil };
    },
    async notifKunci(isi, alamat) {
      await batasi('notif', alamat);
      return { kunci: (await notif.kunci()).umum };
    },
    /** Menyalakan notif, atau memperbarui pilihan dan waktu main terakhir. Tanpa akun pun bisa. */
    async notifPasang(isi, alamat) {
      await batasi('notif', alamat);
      let siapa = '';
      if (isi.token) { try { siapa = (await akunDari(isi.token)).nama; } catch (e) { if (!(e instanceof Tolak)) throw e; } }
      if (!await notif.pasang(isi, siapa)) throw new Tolak('data');
      return {};
    },
    async notifMati({ endpoint }, alamat) {
      await batasi('notif', alamat);
      await notif.lepas(endpoint);
      return {};
    },
    async notifTekan({ jenis }, alamat) {
      await batasi('notif', alamat);
      if (!await notif.tekan(jenis)) throw new Tolak('data');
      return {};
    },
    async hapus({ token, sandi }, alamat) {
      const a = await akunDari(token, false);
      await batasi('masukNama', a.nama.toLowerCase() + '|' + alamat);
      if (typeof sandi !== 'string' || sandi.length > SANDI.max || !sama(await kunci(sandi, a.garam), a.kunci)) throw new Tolak('salah', 401);
      await redis('DEL', kAkun(a.nama), kSesi(token));
      await redis.banyak([['ZREM', kAktif, a.nama.toLowerCase()], ['ZREM', kLahir, a.nama.toLowerCase()], ['ZREM', kBlokir, a.nama.toLowerCase()]]);
      const kenal = (await daftarTeman(a.nama)).map((x) => x[0]);
      await redis.banyak([...kenal.flatMap((n) => [['HDEL', kTeman(n), a.nama.toLowerCase()], ['HDEL', kIkan(n), a.nama.toLowerCase()], ['HDEL', kTos(n), a.nama.toLowerCase()]]), ['DEL', kTeman(a.nama), kIkan(a.nama), kTos(a.nama)]]);
      await notif.lepasAkun(a.nama);
      const milik = (await semuaDi(kSaran)).filter((x) => x.nama.toLowerCase() === a.nama.toLowerCase()).map((x) => x.id);
      if (milik.length) await redis.banyak([['HDEL', kSaran, ...milik], ['ZREM', kSaranBaru, ...milik], ['ZREM', kSaranBeres, ...milik]]);
      return {};
    },
  };

  const jalan = async (isi, alamat) => {
    if (!isi || typeof isi !== 'object' || !Object.hasOwn(AKSI, isi.aksi)) throw new Tolak('aksi');
    return AKSI[isi.aksi](isi, alamat);
  };
  jalan.surat = suratSemua;
  return jalan;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const balas = (status, isi) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(isi)); };
  if (req.method !== 'POST' && req.method !== 'GET') return balas(405, { gagal: 'aksi' });
  if (req.method === 'POST' && !/^application\/json/.test(req.headers['content-type'] || '')) return balas(415, { gagal: 'aksi' });
  const redis = upstash(process.env);
  if (!redis) return balas(503, { gagal: 'server' });
  const layani = buat(redis, process.env.VERCEL_ENV === 'production' ? 'mm:' : 'mm-uji:'); // penyimpanan uji (pratinjau PR) dipisah dari milik pemain
  try {
    if (req.method === 'GET') { // surat untuk semua pemain; disimpan sebentar di Vercel supaya database tidak ditanya tiap kali game dibuka
      const surat = await layani.surat();
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60');
      return balas(200, { surat, jam: Date.now() });
    }
    let isi;
    try { isi = req.body; if (typeof isi === 'string') isi = JSON.parse(isi); } catch (e) { throw new Tolak('data'); }
    const alamat = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '-').split(',')[0].trim();
    return balas(200, await layani(isi, alamat));
  } catch (e) {
    if (e instanceof Tolak) return balas(e.status, { gagal: e.alasan, ...e.isi });
    console.error('akun', e.message); // tanpa isi permintaan: ada password di dalamnya
    return balas(500, { gagal: 'server' });
  }
};
module.exports.buat = buat;
module.exports.upstash = upstash;
module.exports.skrip = { DAFTAR, SIMPAN, GANTI, TITIP, KODE, PILIH, TAMBAH };
module.exports.FITUR = FITUR;
module.exports.BLOKIR = BLOKIR;
