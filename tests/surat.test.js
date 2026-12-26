'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/engine.js');
const buatAkun = require('../js/akun.js');

const baru = (x) => E.restore(JSON.stringify({ ...E.toSave(E.newState(0), 0), ...x }), 0);
const surat = (x) => ({ id: 'surat0001', judul: 'Halo', koin: 500, hati: 20, baju: 'mahkota', ...x });

test('surat: hadiahnya masuk sekali, tetap tercatat sesudah dimuat ulang, dan bajunya bisa dipakai', () => {
  const s = baru();
  const [coins, hearts, earned] = [s.coins, s.hearts, s.stats.earned];
  assert.equal(E.clothesOpen(s, 'mahkota'), false);
  assert.deepEqual(E.takeLetter(s, surat()), { ok: true, coins: 500, hearts: 20, wear: 'mahkota' });
  assert.equal(E.takeLetter(s, surat()).ok, false);
  const t = E.restore(JSON.stringify(E.toSave(s, 0)), 0);
  assert.equal(E.takeLetter(t, surat()).ok, false);
  assert.deepEqual([t.coins, t.hearts, t.stats.earned], [coins + 500, hearts + 20, earned]);
  assert.equal(E.clothesOpen(t, 'mahkota'), true);
  assert.equal(E.wearable(t, { baju: 'mahkota' }).baju, 'mahkota');
});

test('surat: isi yang rusak tidak merusak hotel', () => {
  const s = baru();
  for (const x of [null, undefined, {}, { id: 5 }, { id: '__proto__' }, { id: 'A'.repeat(9) }]) assert.equal(E.takeLetter(s, x).ok, false);
  const awal = s.coins;
  assert.deepEqual(E.takeLetter(s, surat({ koin: 'banyak', hati: -9, baju: '__proto__' })), { ok: true, coins: 0, hearts: 0, wear: null });
  E.takeLetter(s, surat({ id: 'surat0002', koin: 1e15, hati: NaN, baju: 'polos' }));
  assert.ok(Number.isInteger(s.coins) && s.coins <= awal + 1e6 && Number.isInteger(s.hearts));
  for (const letters of [null, 5, {}, 'surat0001', [null, {}, 'x', '<b>aaaaaaa']]) assert.deepEqual(baru({ letters }).letters, []);
  for (const giftWear of [null, 5, [], 'mahkota', { __proto__: 1, polos: 1, aneh: 1 }]) assert.deepEqual(baru({ giftWear }).giftWear, {});
  assert.equal(baru({ letters: Array.from({ length: 999 }, (_, i) => 'surat' + (1000 + i)) }).letters.length, E.LETTER.keep);
});

test('surat: klien menggabungkan surat umum dan pribadi, membuang yang basi dan yang aneh', async () => {
  let isi = null;
  const kini = Date.now();
  const x = (id, at, lain) => ({ id, judul: 'Judul', isi: 'Isi', koin: 1, hati: 0, baju: '', at, sampai: kini + 1e6, ...lain });
  let umum = [x('umum00001', 5), x('umum00002', 9, { sampai: kini - 1 }), { id: '<b>' }, null, x('umum00003', 1, { judul: {} })];
  const akun = buatAkun({ ada: true, baca: () => isi, tulis: (y) => { isi = y; }, umum: async () => umum,
    kirim: async (y) => (y.aksi === 'masuk' ? { nama: 'Mochi', token: 't', rev: 1, data: '{}', surat: [x('pribadi01', 7)], admin: true } : { sama: true, surat: [] }) });
  await akun.tengok();
  assert.deepEqual(akun.surat().map((y) => y.id), ['umum00001']);
  await akun.masuk('Mochi', 'kucing123');
  assert.deepEqual([akun.surat().map((y) => y.id), akun.siapa().admin], [['pribadi01', 'umum00001'], true]);
  akun.pakaiAkun();
  umum = null; // server tidak menjawab: surat yang sudah ada tetap tampil
  await akun.tengok();
  await akun.cek();
  assert.deepEqual([akun.surat().map((y) => y.id), akun.siapa().admin], [['umum00001'], false]);
  await akun.keluar();
  assert.equal(akun.siapa(), null);
});
