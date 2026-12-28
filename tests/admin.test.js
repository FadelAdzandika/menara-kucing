'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const api = require('../api/akun.js');
const tiruan = require('./redis-tiruan.js');

const tolak = (janji, alasan) => assert.rejects(janji, (e) => { assert.equal(e.alasan, alasan); return true; });
const data = (x) => JSON.stringify({ coins: 120, hearts: 7, level: 4, floors: 6, ...x });
/** Server dengan satu admin yang perannya dipasang langsung di Redis, seperti yang dilakukan pemilik game. */
async function siap() {
  const redis = tiruan();
  const panggil = api.buat(redis);
  const p = (aksi, isi, ip = 'ip') => panggil({ aksi, ...isi }, ip);
  const bos = await p('daftar', { nama: 'Admin', sandi: 'rahasia1', data: data() });
  redis.isi.get('mm:akun:admin').peran = 'admin';
  const { admin } = await p('adminMasuk', { nama: 'admin', sandi: 'rahasia1' });
  return { redis, panggil, p, admin, bos };
}
const SEMUA = ['adminRingkas', 'adminDaftar', 'adminKode', 'adminKirim', 'adminSurat', 'adminTarik', 'adminSaran', 'adminSaranBeres', 'adminSaranHapus', 'adminMasalah', 'adminMasalahBeres'];
const surat = (x) => ({ id: 'surat0001', judul: 'Halo', isi: 'Selamat\nmain', koin: 500, hari: 7, ...x });

test('admin: hanya akun berperan admin yang bisa masuk, dan token game saja tidak cukup', async () => {
  const { p, bos, redis, admin } = await siap();
  const biasa = await p('daftar', { nama: 'Iseng', sandi: 'kucing123', data: data(), peran: 'admin' });
  assert.equal(redis.isi.get('mm:akun:iseng').peran, undefined);
  await tolak(p('adminMasuk', { nama: 'Iseng', sandi: 'kucing123' }), 'salah');
  await tolak(p('adminMasuk', { nama: 'Admin', sandi: 'salah123' }), 'salah');
  for (const aksi of SEMUA) for (const x of [undefined, null, '', {}, 'x'.repeat(43), biasa.token, bos.token, 'x'.repeat(5000)]) await tolak(p(aksi, { ...surat(), nama: 'Iseng', admin: x }), 'izin');
  assert.ok(!JSON.stringify([...redis.isi]).includes(admin), 'token tidak disimpan apa adanya');
  assert.equal((await p('masuk', { nama: 'Admin', sandi: 'rahasia1' })).admin, true);
  assert.equal((await p('masuk', { nama: 'Iseng', sandi: 'kucing123' })).admin, undefined);
  for (let i = 0; i < 8; i++) await p('adminMasuk', { nama: 'Admin', sandi: 'tebak' + i }, 'jahat').catch(() => {});
  await tolak(p('adminMasuk', { nama: 'Admin', sandi: 'rahasia1' }, 'jahat'), 'batas');
});

test('admin: izin langsung mati kalau perannya dicabut, passwordnya diganti, atau keluar', async () => {
  for (const cabut of [
    async ({ redis }) => { delete redis.isi.get('mm:akun:admin').peran; },
    async ({ p, bos }) => { await p('pulih', { nama: 'Admin', kode: bos.kode, sandi: 'baru1234' }); },
    async ({ p, bos }) => { await p('hapus', { token: bos.token, sandi: 'rahasia1' }); await p('daftar', { nama: 'Admin', sandi: 'rahasia1', data: data() }); },
    async ({ p, admin }) => { await p('adminKeluar', { admin }); },
  ]) {
    const s = await siap();
    await s.p('adminRingkas', { admin: s.admin });
    await cabut(s);
    await tolak(s.p('adminRingkas', { admin: s.admin }), 'izin');
  }
});

test('admin: ringkasan dan daftar pemain, termasuk akun yang dibuat sebelum ada panel', async () => {
  const { p, admin, redis } = await siap();
  for (let i = 0; i < 30; i++) await p('daftar', { nama: 'Main_' + i, sandi: 'kucing123', data: data({ level: i }), versi: i % 2 ? '9.2' : '<b>' }, 'ip' + i);
  const lama = redis.isi.get('mm:akun:main_3');
  delete lama.ringkas; // akun lama: belum punya ringkasan dan belum ada di indeks
  lama.at = String(Date.now() - 30 * 864e5);
  lama.data = JSON.stringify({ coins: 9, level: 3, place: 'pantai', floors: 2, others: { kota: { floors: 8 } } });
  delete redis.isi.get('mm:aktif').main_3;
  const r = await p('adminRingkas', { admin });
  assert.deepEqual([r.semua, r.baru, r.seminggu, r.versi['9.2']], [31, 31, 30, 14]);
  const satu = await p('adminDaftar', { admin });
  assert.deepEqual([satu.banyak, satu.pemain.length], [31, 25]);
  const dua = await p('adminDaftar', { admin, dari: 25 });
  assert.equal(new Set([...satu.pemain, ...dua.pemain].map((x) => x.nama)).size, 31);
  const x = dua.pemain.at(-1);
  assert.deepEqual([x.nama, x.level, x.lantai, x.koin], ['Main_3', 3, 8, 9]);
  assert.deepEqual((await p('adminDaftar', { admin, cari: 'N_3' })).pemain.map((y) => y.nama), ['Main_3']);
  assert.ok(!/garam|kunci|kode|token|"data"/.test(JSON.stringify([r, satu])), 'rahasia dan simpanan pemain tidak ikut terkirim');
});

test('admin: daftar mengikuti simpanan terbaru dan akun yang dihapus', async () => {
  const { p, admin } = await siap();
  const a = await p('daftar', { nama: 'Rajin', sandi: 'kucing123', data: data() });
  await new Promise((ok) => setTimeout(ok, 5));
  await p('simpan', { token: a.token, rev: 1, data: data({ level: 9 }), versi: '9.2' });
  const [x] = (await p('adminDaftar', { admin })).pemain;
  assert.deepEqual([x.nama, x.level, x.versi], ['Rajin', 9, '9.2']);
  await p('hapus', { token: a.token, sandi: 'kucing123' });
  assert.deepEqual((await p('adminDaftar', { admin })).pemain.map((y) => y.nama), ['Admin']);
  assert.equal((await p('adminRingkas', { admin })).semua, 1);
});

test('admin: kode pemulihan baru membuka akun yang lupa password tanpa mengganggu yang sedang masuk', async () => {
  const { p, admin } = await siap();
  const a = await p('daftar', { nama: 'Lupa', sandi: 'kucing123', data: data() });
  const { kode } = await p('adminKode', { admin, nama: 'lupa' });
  await tolak(p('adminKode', { admin, nama: 'TidakAda' }), 'takada');
  assert.equal((await p('ambil', { token: a.token, rev: 1 })).sama, true);
  await tolak(p('pulih', { nama: 'Lupa', kode: a.kode, sandi: 'baru1234' }), 'kode');
  await p('pulih', { nama: 'Lupa', kode, sandi: 'baru1234' });
  assert.ok(!JSON.stringify((await p('adminSurat', { admin })).catatan).includes(kode), 'kode tidak dicatat');
});

test('surat: untuk semua atau satu pemain, tidak dobel, bisa ditarik, dan punya masa berlaku', async () => {
  const { p, admin, panggil, redis } = await siap();
  const a = await p('daftar', { nama: 'Dapat', sandi: 'kucing123', data: data() });
  await p('adminKirim', { admin, ...surat() });
  await p('adminKirim', { admin, ...surat() });
  assert.equal((await panggil.surat()).length, 1);
  await p('adminKirim', { admin, ...surat({ id: 'pribadi01', kepada: 'dapat', baju: 'raja', koin: 0 }) });
  await p('adminKirim', { admin, ...surat({ id: 'pribadi01', kepada: 'dapat' }) });
  const r = await p('ambil', { token: a.token, rev: 1 });
  assert.deepEqual([r.sama, r.surat.length, r.surat[0].baju, r.surat[0].koin], [true, 1, 'raja', 0]);
  await tolak(p('adminKirim', { admin, ...surat({ id: 'pribadi02', kepada: 'TidakAda' }) }), 'takada');
  assert.equal((await p('adminSurat', { admin })).catatan.length, 2);
  await p('adminTarik', { admin, id: 'surat0001' });
  assert.deepEqual(await panggil.surat(), []);
  await p('adminKirim', { admin, ...surat({ id: 'basi00001' }) });
  const h = redis.isi.get('mm:surat');
  h.basi00001 = JSON.stringify({ ...JSON.parse(h.basi00001), sampai: Date.now() - 1 });
  assert.deepEqual(await panggil.surat(), []);
  await p('adminKirim', { admin, ...surat({ id: 'baru00001' }) });
  assert.deepEqual(Object.keys(h), ['baru00001'], 'yang basi dibersihkan');
});

test('surat: isian yang aneh dirapikan atau ditolak', async () => {
  const { p, admin, panggil } = await siap();
  for (const id of [undefined, '', 'a', 'A'.repeat(9), '__proto__', {}]) await tolak(p('adminKirim', { admin, ...surat({ id }) }), 'data');
  for (const judul of [undefined, '   ', 5, {}]) await tolak(p('adminKirim', { admin, ...surat({ judul }) }), 'judul');
  await p('adminKirim', { admin, ...surat({ judul: 'x'.repeat(99), isi: 'y'.repeat(999), koin: 1e15, hati: -5, baju: '../x', hari: 999 }) });
  const [s] = await panggil.surat();
  assert.deepEqual([s.judul.length, s.isi.length, s.koin, s.hati, s.baju], [40, 300, 1e6, 0, '']);
  assert.ok(s.sampai <= Date.now() + 30 * 864e5);
  for (let i = 1; i < 20; i++) await p('adminKirim', { admin, ...surat({ id: 'banyak00' + i }) });
  await tolak(p('adminKirim', { admin, ...surat({ id: 'kebanyakan' }) }), 'penuh');
});
