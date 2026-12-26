/*
 * Akun Menara Meong: nickname dan password untuk membawa hotel ke perangkat lain.
 * Satu alamat, POST /api/akun dengan { aksi, ... }. Simpanan game disimpan apa adanya; yang memeriksa isinya tetap engine di perangkat pemain.
 * Butuh dua environment variable dari Upstash (atau versi KV_ dari Vercel). Password dan kode pemulihan hanya disimpan sebagai hasil acakan.
 */
'use strict';
const crypto = require('crypto');

const NAMA = /^[A-Za-z0-9_]{3,16}$/;
const SANDI = { min: 6, max: 72 };
const DATA = 200000; // huruf; simpanan hotel penuh jauh di bawah ini
const SESI = 180 * 86400; // detik, diperpanjang tiap kali dipakai
const HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // tanpa I, O, 0, 1 supaya kode tidak salah baca
// [paling banyak, dalam berapa detik]. Batas per alamat dibuat longgar karena satu operator seluler bisa berbagi alamat.
const BATAS = { daftar: [40, 3600], masukNama: [10, 900], masukAlamat: [60, 900], pulihNama: [6, 3600], pulihAlamat: [30, 3600] };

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
const SIMPAN = "local a=redis.call('HMGET',KEYS[1],'gen','rev') if not a[1] or a[1]~=ARGV[1] then return -1 end if a[2]~=ARGV[2] then return 0 end local r=tonumber(a[2])+1 redis.call('HSET',KEYS[1],'data',ARGV[3],'cap',ARGV[4],'at',ARGV[5],'rev',tostring(r)) return r";
const GANTI = "local a=redis.call('HGET',KEYS[1],'gen') if not a or a~=ARGV[1] then return 0 end redis.call('HSET',KEYS[1],'gen',tostring(tonumber(a)+1),'garam',ARGV[2],'kunci',ARGV[3],'kode',ARGV[4]) return tonumber(a)+1";

class Tolak extends Error {
  constructor(alasan, status = 400, isi = {}) { super(alasan); this.alasan = alasan; this.status = status; this.isi = isi; }
}

function upstash(env) {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return async (...perintah) => {
    const r = await fetch(url.trim(), { method: 'POST', headers: { Authorization: `Bearer ${token.trim()}`, 'Content-Type': 'application/json' }, body: JSON.stringify(perintah.map(String)) });
    const isi = await r.json();
    if (!r.ok || isi.error) throw new Error('redis: ' + (isi.error || r.status));
    return isi.result;
  };
}

function buat(redis, awalan = 'mm:') {
  const kAkun = (nama) => awalan + 'akun:' + nama.toLowerCase();
  const kSesi = (token) => awalan + 'sesi:' + sha(token);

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
  const cap = (x) => (typeof x === 'string' ? x.slice(0, 40) : '');

  async function baca(nama) {
    const isi = await redis('HGETALL', kAkun(nama));
    if (!isi || !isi.length) return null;
    const a = {};
    for (let i = 0; i < isi.length; i += 2) a[isi[i]] = isi[i + 1];
    return a;
  }
  const kirim = (a) => ({ nama: a.nama, data: a.data, rev: Number(a.rev), cap: a.cap, at: Number(a.at) });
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
  async function akunDari(token) {
    const { nama, gen } = await pemilik(token);
    const a = await baca(nama);
    if (!a || a.gen !== gen) throw new Tolak('sesi', 401);
    return a;
  }

  const AKSI = {
    async daftar({ nama, sandi, data, cap: c }, alamat) {
      periksaNama(nama); periksaSandi(sandi); periksaData(data);
      await batasi('daftar', alamat);
      const garam = acak(16);
      const kode = kodeBaru();
      const jadi = await redis('EVAL', DAFTAR, 1, kAkun(nama), 'nama', nama, 'garam', garam, 'kunci', await kunci(sandi, garam), 'kode', sha(rapikan(kode)),
        'gen', 1, 'rev', 1, 'cap', cap(c), 'data', data, 'at', Date.now(), 'sejak', Date.now());
      if (!jadi) throw new Tolak('dipakai', 409);
      return { nama, token: await sesiBaru(nama, 1), kode, rev: 1 };
    },
    async masuk({ nama, sandi }, alamat) {
      if (typeof nama !== 'string' || !NAMA.test(nama) || typeof sandi !== 'string' || sandi.length > SANDI.max) throw new Tolak('salah', 401);
      await batasi('masukAlamat', alamat);
      await batasi('masukNama', nama.toLowerCase() + '|' + alamat);
      const a = await baca(nama);
      const coba = await kunci(sandi, a ? a.garam : 'garam-kosong'); // tetap dihitung supaya lamanya tidak membocorkan nama yang ada
      if (!a || !sama(coba, a.kunci)) throw new Tolak('salah', 401);
      return { ...kirim(a), token: await sesiBaru(a.nama, a.gen) };
    },
    async pulih({ nama, kode, sandi }, alamat) {
      periksaSandi(sandi);
      if (typeof nama !== 'string' || !NAMA.test(nama) || typeof kode !== 'string' || kode.length > 40) throw new Tolak('kode', 401);
      await batasi('pulihAlamat', alamat);
      await batasi('pulihNama', nama.toLowerCase());
      const a = await baca(nama);
      if (!a || !sama(sha(rapikan(kode)), a.kode)) throw new Tolak('kode', 401);
      const garam = acak(16);
      const baru = kodeBaru();
      const gen = await redis('EVAL', GANTI, 1, kAkun(nama), a.gen, garam, await kunci(sandi, garam), sha(rapikan(baru)));
      if (!gen) throw new Tolak('kode', 401);
      return { ...kirim(a), token: await sesiBaru(a.nama, gen), kode: baru };
    },
    /** rev = simpanan terakhir yang dikenal perangkat ini. Kalau di akun sudah lebih baru, tidak ada yang ditimpa dan isinya dikirim balik. */
    async simpan({ token, rev, data, cap: c }) {
      periksaData(data);
      if (!Number.isInteger(rev)) throw new Tolak('data');
      const { nama, gen } = await pemilik(token);
      const r = await redis('EVAL', SIMPAN, 1, kAkun(nama), gen, rev, data, cap(c), Date.now());
      if (r === -1) throw new Tolak('sesi', 401);
      if (!r) throw new Tolak('bentrok', 409, kirim(await akunDari(token)));
      return { rev: r };
    },
    async ambil({ token, rev }) {
      const a = await akunDari(token);
      return Number(a.rev) === rev ? { nama: a.nama, rev, sama: true } : kirim(a);
    },
    async keluar({ token }) {
      if (typeof token === 'string') await redis('DEL', kSesi(token));
      return {};
    },
    async hapus({ token, sandi }, alamat) {
      const a = await akunDari(token);
      await batasi('masukNama', a.nama.toLowerCase() + '|' + alamat);
      if (typeof sandi !== 'string' || sandi.length > SANDI.max || !sama(await kunci(sandi, a.garam), a.kunci)) throw new Tolak('salah', 401);
      await redis('DEL', kAkun(a.nama), kSesi(token));
      return {};
    },
  };

  return async (isi, alamat) => {
    if (!isi || typeof isi !== 'object' || !Object.hasOwn(AKSI, isi.aksi)) throw new Tolak('aksi');
    return AKSI[isi.aksi](isi, alamat);
  };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const balas = (status, isi) => { res.statusCode = status; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(isi)); };
  if (req.method !== 'POST') return balas(405, { gagal: 'aksi' });
  if (!/^application\/json/.test(req.headers['content-type'] || '')) return balas(415, { gagal: 'aksi' });
  const redis = upstash(process.env);
  if (!redis) return balas(503, { gagal: 'server' });
  try {
    let isi;
    try { isi = req.body; if (typeof isi === 'string') isi = JSON.parse(isi); } catch (e) { throw new Tolak('data'); }
    const alamat = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '-').split(',')[0].trim();
    // Penyimpanan uji (pratinjau PR) dipisah dari milik pemain.
    return balas(200, await buat(redis, process.env.VERCEL_ENV === 'production' ? 'mm:' : 'mm-uji:')(isi, alamat));
  } catch (e) {
    if (e instanceof Tolak) return balas(e.status, { gagal: e.alasan, ...e.isi });
    console.error('akun', e.message); // tanpa isi permintaan: ada password di dalamnya
    return balas(500, { gagal: 'server' });
  }
};
module.exports.buat = buat;
module.exports.skrip = { DAFTAR, SIMPAN, GANTI };
