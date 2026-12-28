'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const api = require('../api/akun.js');
const buat = require('../js/catat.js');
const Engine = require('../js/engine.js');
const tiruan = require('./redis-tiruan.js');

const HARI = 864e5;
const kini = () => Math.floor((Date.now() + 7 * 36e5) / HARI);
const tolak = (janji, alasan) => assert.rejects(janji, (e) => { assert.equal(e.alasan, alasan); return true; });
async function siap() {
  const redis = tiruan();
  const panggil = api.buat(redis);
  const p = (aksi, isi, ip = 'ip') => panggil({ aksi, ...isi }, ip);
  await p('daftar', { nama: 'Admin', sandi: 'rahasia1', data: '{"coins":1}' });
  redis.isi.get('mm:akun:admin').peran = 'admin';
  return { redis, p, admin: (await p('adminMasuk', { nama: 'Admin', sandi: 'rahasia1' })).admin };
}
/** Satu perangkat dengan jam yang bisa dimajukan. */
function hp(p, isi) {
  const d = { t: Date.now(), simpanan: null, hidup: true, kiriman: [] };
  d.buka = () => buat({ ada: true, asal: 'https://game', versi: () => '15.0', jam: () => d.t, baca: () => JSON.parse(d.simpanan), tulis: (x) => { d.simpanan = JSON.stringify(x); return true; }, perangkat: async () => 'HP uji',
    kirim: async (x) => { if (!d.hidup) return 0; d.kiriman.push(x); try { await p(x.aksi, x); return 200; } catch (e) { return e.status; } }, ...isi });
  return d;
}

test('catat: semua minigame dan halaman yang dihitung game dikenal server', () => {
  assert.deepEqual(api.FITUR.slice().sort(), [...Engine.GAMES.map((g) => 'g-' + g.id), ...buat.HALAMAN.map((x) => 'h-' + x)].sort());
});

test('catat: satu perangkat dihitung sekali sehari, fiturnya berkali-kali', async () => {
  const { p, admin } = await siap();
  const d = hp(p);
  const c = d.buka();
  await c.kirim();
  c.main('ikan'); c.main('ikan'); c.buka('studio'); c.buka('bangun');
  await c.kirim(); // terlalu cepat, menunggu
  assert.equal(d.kiriman.length, 1);
  d.t += 6 * 60e3;
  await c.kirim();
  c.main('ikan');
  d.t += 6 * 60e3;
  await d.buka().kirim(); // game dibuka lagi di hari yang sama
  await d.buka().kirim();
  const hari = (await p('adminRingkas', { admin })).harian;
  assert.equal(hari.length, 30);
  assert.deepEqual(hari[29], { hari: kini(), akun: 1, aktif: 1, baru: 1, 'g-ikan': 3, 'og-ikan': 1, 'h-studio': 1, 'oh-studio': 1 });
  assert.ok(!/HP uji|token|nama/.test(JSON.stringify(d.kiriman)));
});

test('catat: kembali besoknya terhitung sekali, pemain lama tidak dianggap baru', async () => {
  const { p, redis } = await siap();
  const d = hp(p);
  d.t -= HARI;
  await d.buka().kirim();
  d.t += HARI;
  await d.buka().kirim();
  d.t += 6 * 60e3;
  await d.buka().kirim();
  await hp(p, { lama: true }).buka().kirim();
  assert.deepEqual({ ...redis.isi.get('mm:hari:' + (kini() - 1)) }, { aktif: '1', baru: '1' });
  assert.deepEqual({ ...redis.isi.get('mm:hari:' + kini()) }, { aktif: '2', balik: '1' });
});

test('catat: tanpa internet disimpan dulu, lalu masuk ke hari yang benar', async () => {
  const { p, redis } = await siap();
  const d = hp(p);
  d.t -= HARI;
  d.hidup = false;
  const c = d.buka();
  c.main('capit');
  await c.kirim();
  d.t += HARI;
  d.hidup = true;
  await d.buka().kirim();
  assert.equal(redis.isi.get('mm:hari:' + (kini() - 1))['g-capit'], '1');
  assert.equal(redis.isi.get('mm:hari:' + kini()).balik, '1');
  assert.deepEqual(JSON.parse(d.simpanan).antre, []);
});

test('catat: penyimpanan diblokir atau server menolak tidak mengganggu dan tidak menghitung dobel', async () => {
  const { p } = await siap();
  const d = hp(p, { baca: () => null, tulis: () => false });
  const c = d.buka();
  c.main('ikan');
  await c.kirim();
  assert.equal(d.kiriman.length, 0);
});

test('catat: isi yang aneh ditolak atau dibatasi', async () => {
  const { p, redis } = await siap();
  for (const hari of [undefined, 'x', 1.5, kini() - 9, kini() + 5]) await tolak(p('catat', { hari, aktif: 1 }), 'data');
  await p('catat', { hari: kini(), aktif: 500, baru: '1', n: { 'g-ikan': 1e9, jahat: 5, __proto__: 1, 'g-menara': -4 }, p: ['g-ikan', 'jahat'] });
  assert.deepEqual({ ...redis.isi.get('mm:hari:' + kini()) }, { 'g-ikan': '200', 'og-ikan': '1' });
  await p('catat', { hari: kini(), n: null, p: 'x' });
});

test('masalah: error yang sama digabung, dan yang sudah dibetulkan hanya muncul lagi di versi lebih baru', async () => {
  const { p, admin } = await siap();
  const e = { pesan: 'rusak', tempat: 'ui.js:10:2', versi: '15.0', hp: 'A' };
  await p('masalah', e);
  await p('masalah', { ...e, tempat: 'ui.js:99:1', versi: '14.1', hp: 'B' });
  await p('masalah', { ...e, pesan: 'lain\n<b>' });
  const semua = async () => (await p('adminMasalah', { admin })).masalah;
  const x = (await semua()).find((y) => y.pesan === 'rusak');
  assert.deepEqual([x.jumlah, x.versi, x.tempat, x.hp], [2, '15.0', 'ui.js:10:2', ['B', 'A']]);
  assert.equal((await p('adminRingkas', { admin })).masalah, 2);
  await p('adminMasalahBeres', { admin, id: x.id });
  await p('masalah', e);
  assert.equal((await semua()).length, 1);
  await p('masalah', { ...e, versi: '15.1' });
  assert.equal((await semua()).find((y) => y.pesan === 'rusak').jumlah, 1);
  for (const salah of [{ pesan: '' }, { tempat: '' }, { tempat: 'a b:1:1' }, { tempat: { x: 1 } }]) await tolak(p('masalah', { ...e, ...salah }), 'data');
  for (let i = 0; i < 90; i++) await p('masalah', { ...e, pesan: 'beda ' + i }, 'ip' + i);
  assert.equal((await semua()).length, 60);
});

test('masalah: hanya error dari game sendiri yang dilaporkan, sekali saja', async () => {
  const kirim = [];
  const c = buat({ ada: true, asal: 'https://game', versi: () => '15.0', baca: () => null, tulis: () => true, kirim: async (x) => { kirim.push(x); return 200; } });
  const err = (stack, message = 'rusak di https://game/?teman=budi') => ({ message, stack });
  await c.salah(err('TypeError\n    at f (https://game/js/ui.js:12:3)\n    at g (https://game/js/ui.js:1:1)'));
  await c.salah(err('TypeError\n    at f (https://game/js/ui.js:12:3)'));
  await c.salah(err('f@https://game/js/art.js:7:9\n', 'gaya Safari'));
  await c.salah(err('at x (chrome-extension://abc/isi.js:1:1)'));
  await c.salah('Script error.', ':0:0');
  await c.salah(undefined);
  await c.salah('dari peristiwa', 'https://game/js/play.js:5:6');
  assert.deepEqual(kirim.map((x) => x.tempat), ['ui.js:12:3', 'art.js:7:9', 'play.js:5:6']);
  assert.equal(kirim[0].pesan, 'rusak di alamat');
});
