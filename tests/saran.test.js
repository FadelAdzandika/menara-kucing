'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/engine.js');
const api = require('../api/akun.js');
const buatAkun = require('../js/akun.js');
const tiruan = require('./redis-tiruan.js');

const tolak = (janji, alasan) => assert.rejects(janji, (e) => { assert.equal(e.alasan, alasan); return true; });
async function siap() {
  const redis = tiruan();
  const panggil = api.buat(redis);
  const p = (aksi, isi, ip = 'ip') => panggil({ aksi, ...isi }, ip);
  await p('daftar', { nama: 'Admin', sandi: 'rahasia1', data: '{}' });
  redis.isi.get('mm:akun:admin').peran = 'admin';
  const { admin } = await p('adminMasuk', { nama: 'admin', sandi: 'rahasia1' });
  const { token } = await p('daftar', { nama: 'Mochi', sandi: 'kucing123', data: '{}' });
  return { redis, panggil, p, admin, token };
}
const saran = (x) => ({ id: 'saran0001', jenis: 'ide', isi: 'Tambah kolam renang', versi: '10.0', hp: 'Android 14', ...x });
const poll = (x) => ({ id: 'polling01', judul: 'Mau apa?', pilihan: ['Capit', 'Balapan', ' '], hari: 3, ...x });

test('saran: butuh akun, tiga sehari, dan kiriman ulang tidak dihitung dua kali', async () => {
  const { p, admin, token } = await siap();
  await tolak(p('saran', saran()), 'sesi');
  for (const x of [{ jenis: 'lain' }, { jenis: '__proto__' }, { id: '<b>' }, { id: null }]) await tolak(p('saran', saran({ token, ...x })), 'data');
  for (const isi of ['', '  a ', null, {}, 5]) await tolak(p('saran', saran({ token, isi })), 'pendek');
  for (let i = 0; i < 5; i++) await p('saran', saran({ token }));
  await p('saran', saran({ token, id: 'saran0002', isi: 'x'.repeat(999), versi: '<b>', hp: 'y'.repeat(999) }));
  await p('saran', saran({ token, id: 'saran0003' }));
  await tolak(p('saran', saran({ token, id: 'saran0004' })), 'batas');
  await p('saran', saran({ token })); // yang sudah sampai tetap dijawab beres
  const r = await p('adminSaran', { admin });
  assert.deepEqual([r.baru, r.beres, r.saran.length], [3, 0, 3]);
  const panjang = r.saran.find((x) => x.id === 'saran0002');
  assert.deepEqual([panjang.isi.length, panjang.versi, panjang.hp.length, panjang.nama], [300, '', 80, 'Mochi']);
  assert.equal((await p('adminRingkas', { admin })).saran, 3);
});

test('saran: admin bisa menyelesaikan, membalas dengan hadiah, dan menghapus', async () => {
  const { p, admin, token } = await siap();
  for (const id of ['saran0001', 'saran0002', 'saran0003']) await p('saran', saran({ token, id }));
  await p('adminSaranBeres', { admin, id: 'saran0001', beres: true });
  await p('adminKirim', { admin, id: 'balas0001', kepada: 'mochi', judul: 'Makasih', isi: 'Segera dibuat', koin: 500, saran: 'saran0002' });
  await p('adminKirim', { admin, id: 'balas0002', kepada: 'Admin', judul: 'Salah orang', saran: 'saran0003' });
  let r = await p('adminSaran', { admin, beres: true });
  assert.deepEqual([r.baru, r.beres, r.saran.find((x) => x.id === 'saran0002').balas], [1, 2, 'Segera dibuat']);
  assert.equal((await p('ambil', { token })).surat[0].koin, 500);
  await p('adminSaranBeres', { admin, id: 'saran0001', beres: false });
  await p('adminSaranHapus', { admin, id: 'saran0002' });
  await p('adminSaranHapus', { admin, id: 'tidakada1' });
  r = await p('adminSaran', { admin });
  assert.deepEqual([r.baru, r.beres], [2, 0]);
  await p('hapus', { token, sandi: 'kucing123' });
  assert.deepEqual((await p('adminSaran', { admin })).saran, [], 'saran ikut hilang bersama akunnya');
});

test('saran: yang terlama dibuang kalau sudah terlalu banyak', async () => {
  const { p, admin, token, redis } = await siap();
  for (let i = 0; i < 305; i++) { redis.isi.forEach((_, k) => { if (k.startsWith('mm:batas:saran')) redis.isi.delete(k); }); await p('saran', saran({ token, id: 'saran' + (1000 + i) })); }
  const r = await p('adminSaran', { admin });
  assert.deepEqual([r.baru, r.saran.length, Object.keys(redis.isi.get('mm:saran')).length], [300, 25, 300]);
});

test('polling: satu suara per akun atau perangkat, dan hasilnya tetap ada sesudah berakhir', async () => {
  const { p, panggil, admin, token, redis } = await siap();
  for (const x of [{ pilihan: ['a'] }, { pilihan: ['a', 'A'] }, { pilihan: ['a', 'b', 'c', 'd', 'e'] }, { pilihan: [] }, { kepada: 'Mochi' }]) await tolak(p('adminKirim', { admin, ...poll(x) }), 'pilihan');
  await p('adminKirim', { admin, ...poll() });
  await p('adminKirim', { admin, ...poll() });
  assert.deepEqual((await panggil.surat()).map((x) => [x.pilihan, x.hasil]), [[['Capit', 'Balapan'], [0, 0]]]);
  const pilih = (x) => p('pilih', { id: 'polling01', pilihan: 0, ...x });
  const alat = 'a'.repeat(20);
  assert.deepEqual(await pilih({ pemilih: alat }), { pilihan: 0, hasil: [1, 0] });
  assert.deepEqual(await pilih({ pemilih: alat, pilihan: 1 }), { pilihan: 0, hasil: [1, 0] });
  assert.deepEqual(await pilih({ token, pilihan: 1 }), { pilihan: 1, hasil: [1, 1] });
  assert.deepEqual(await pilih({ token, pilihan: 0, pemilih: 'b'.repeat(20) }), { pilihan: 1, hasil: [1, 1] });
  assert.deepEqual(await pilih({ token: 'x'.repeat(43), pemilih: 'c'.repeat(20) }), { pilihan: 0, hasil: [2, 1] }, 'sesi mati dihitung sebagai perangkat');
  for (const x of [{ pilihan: 2 }, { pilihan: -1 }, { pilihan: '0' }, { pilihan: 0.5 }, {}, { pemilih: 'n:0' }]) await tolak(pilih({ pemilih: undefined, ...x }), 'data');
  await tolak(pilih({ id: 'tidakada1', pemilih: alat }), 'selesai');
  assert.ok(!JSON.stringify(redis.isi.get('mm:polling:polling01')).toLowerCase().includes('mochi'), 'pilihan orang tidak bisa dibaca dari namanya');
  await p('adminKirim', { admin, id: 'biasa0001', judul: 'Halo' });
  await tolak(pilih({ id: 'biasa0001', pemilih: alat }), 'selesai');
  await p('adminTarik', { admin, id: 'polling01' });
  await tolak(pilih({ pemilih: 'd'.repeat(20) }), 'selesai');
  const r = await p('adminSurat', { admin });
  assert.deepEqual([r.surat.length, r.polling.map((x) => x.hasil)], [1, [[2, 1]]]);
  for (let i = 0; i < 80; i++) await pilih({ pemilih: alat }).catch(() => {});
});

test('polling: di hotel tercatat sekali, hadiahnya sekali, dan simpanan rusak tetap aman', () => {
  const baru = (x) => E.restore(JSON.stringify({ ...E.toSave(E.newState(0), 0), ...x }), 0);
  const s = baru();
  const x = { id: 'polling01', pilihan: ['a', 'b'], koin: 100 };
  for (const [y, i] of [[null, 0], [{ id: 'polling01' }, 0], [x, 2], [x, -1], [x, '0'], [x, undefined]]) assert.equal(E.vote(s, y, i).ok, false);
  const koin = s.coins;
  assert.equal(E.vote(s, x, 1).coins, 100);
  assert.equal(E.vote(s, x, 0).ok, false);
  const t = E.restore(JSON.stringify(E.toSave(s, 0)), 0);
  assert.deepEqual([E.voteOf(t, 'polling01'), E.voteOf(t, 'polling02'), t.coins], [1, -1, koin + 100]);
  const u = baru({ letters: ['polling01'] }); // hadiahnya sudah diambil lewat versi lama
  assert.deepEqual(E.vote(u, x, 0), { ok: true, coins: 0, hearts: 0, wear: null });
  for (const votes of [null, 5, {}, 'x', [null, [], ['x', 0], ['polling01', 4], ['polling01', '1'], [{}, 1]]]) assert.deepEqual(baru({ votes }).votes, []);
  assert.deepEqual(baru({ votes: [['polling01', 1, 9], ['polling01', 0]] }).votes, [['polling01', 1]]);
});

test('polling: perangkat memakai satu kode acak dan merapikan pilihan yang aneh', async () => {
  const kini = Date.now();
  const x = (id, lain) => ({ id, judul: 'J', at: 1, sampai: kini + 1e6, ...lain });
  const dikirim = [];
  let simpan = null;
  let internet = true;
  const akun = buatAkun({ ada: true, baca: () => null, tulis() {}, baruId: () => 'k'.repeat(20), alat: { baca: () => simpan, tulis: (y) => { simpan = y; } },
    umum: async () => [x('polling01', { pilihan: ['a', 'b'], hasil: [3, 'x'] }), x('polling02', { pilihan: ['a'] }), x('polling03', { pilihan: [1, 2] }), x('polling04', { pilihan: 'ab' })],
    kirim: async (y) => { dikirim.push(y); return internet ? { pilihan: 1, hasil: [3, 5] } : { gagal: 'internet' }; } });
  await akun.tengok();
  const ambil = (id) => akun.surat().find((y) => y.id === id);
  assert.deepEqual([ambil('polling01').hasil, ambil('polling02').pilihan, ambil('polling03').pilihan, ambil('polling04').pilihan], [[3, 0], undefined, undefined, undefined]);
  await akun.pilih('polling01', 1);
  assert.deepEqual([ambil('polling01').hasil, dikirim[0].pemilih, simpan], [[3, 5], 'k'.repeat(20), 'k'.repeat(20)]);
  internet = false;
  assert.equal((await akun.pilih('polling01', 1)).gagal, 'internet');
  assert.equal((await akun.saran({ isi: 'halo' })).gagal, 'sesi');
});
