'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/engine.js');
const api = require('../api/akun.js');
const tiruan = require('./redis-tiruan.js');

const tolak = (janji, alasan) => assert.rejects(janji, (e) => { assert.equal(e.alasan, alasan); return true; });
async function siap(...nama) {
  const redis = tiruan();
  const panggil = api.buat(redis);
  const p = (aksi, isi, ip = 'ip') => panggil({ aksi, ...isi }, ip);
  const token = {};
  for (const n of nama) token[n] = (await p('daftar', { nama: n, sandi: 'kucing123', data: JSON.stringify({ level: 7, floors: 3, coins: 99, pet: { name: 'Oyen', look: { warna: 'krem', '<b>': 'x', corak: '<i>' } }, rooms: [{ id: '1A', floor: 1, level: 2 }], names: { kota: 'Istana' }, letters: ['rahasia01'] }) })).token;
  const aku = (n) => (aksi, lain) => p(aksi, { token: token[n], ...lain });
  return { redis, p, token, aku };
}
const status = async (f) => Object.fromEntries((await f('teman')).teman.map((x) => [x.nama, x.status]));

test('teman: ajak lalu diterima, dan hotelnya baru bisa dilihat sesudah berteman', async () => {
  const { aku, p } = await siap('Mochi', 'Rara', 'Budi');
  const [m, r] = [aku('Mochi'), aku('Rara')];
  for (const aksi of ['teman', 'temanAjak', 'temanLepas', 'temanKunjung', 'temanIkan', 'temanTos']) await tolak(p(aksi, { nama: 'Rara', token: 'x'.repeat(43) }).then((x) => x), 'sesi');
  await tolak(m('temanAjak', { nama: 'mochi' }), 'sendiri');
  await tolak(m('temanAjak', { nama: 'TidakAda' }), 'takada');
  await tolak(m('temanAjak', { nama: '<b>' }), 'nama');
  assert.deepEqual(await m('temanAjak', { nama: 'rara' }), { nama: 'Rara', status: 'k' });
  for (const aksi of ['temanKunjung', 'temanIkan', 'temanTos']) for (const f of [m, r]) await tolak(f(aksi, { nama: f === m ? 'Rara' : 'Mochi' }), 'bukanteman');
  assert.equal((await r('ambil', { rev: 1 })).teman.ajakan, 1);
  assert.equal((await r('temanAjak', { nama: 'Mochi' })).status, 'y');
  assert.deepEqual([await status(m), await status(r)], [{ Rara: 'y' }, { Mochi: 'y' }]);
  const x = await m('temanKunjung', { nama: 'Rara' });
  assert.deepEqual([x.nama, x.hotel.names.kota, x.hotel.rooms.length], ['Rara', 'Istana', 1]);
  assert.ok(!/coins|letters|token|kunci|garam|99/.test(JSON.stringify(x)), 'hanya yang terlihat di layar');
  assert.deepEqual((await m('teman')).teman[0].rupa, { warna: 'krem' });
  await m('temanAjak', { nama: 'Rara' });
  assert.deepEqual(await status(r), { Mochi: 'y' }, 'mengajak teman yang sudah ada tidak mengubah apa pun');
  await tolak(aku('Budi')('temanKunjung', { nama: 'Rara' }), 'bukanteman');
});

test('teman: yang ditolak tidak bisa mengganggu lagi, dan tidak tahu kalau ditolak', async () => {
  const { aku } = await siap('Mochi', 'Rara');
  const [m, r] = [aku('Mochi'), aku('Rara')];
  await m('temanAjak', { nama: 'Rara' });
  await r('temanLepas', { nama: 'Mochi' });
  assert.deepEqual([await status(m), await status(r)], [{ Rara: 'k' }, {}]);
  await m('temanLepas', { nama: 'Rara' });
  await m('temanAjak', { nama: 'Rara' });
  assert.deepEqual([await status(m), await status(r)], [{ Rara: 'k' }, {}]);
  await r('temanAjak', { nama: 'Mochi' }); // berubah pikiran
  assert.deepEqual([await status(m), await status(r)], [{ Rara: 'y' }, { Mochi: 'y' }]);
  await m('temanLepas', { nama: 'Rara' });
  assert.deepEqual([await status(m), await status(r)], [{}, {}]);
});

test('teman: ikan sekali sehari, dan hatinya masuk sekali', async () => {
  const { aku } = await siap('Mochi', 'Rara');
  const [m, r] = [aku('Mochi'), aku('Rara')];
  await m('temanAjak', { nama: 'Rara' });
  await r('temanAjak', { nama: 'Mochi' });
  for (let i = 0; i < 3; i++) await m('temanIkan', { nama: 'Rara' });
  assert.deepEqual([(await m('teman')).teman[0].dititipi, (await r('teman')).teman[0].dititipi], [true, false]);
  const { ikan } = await r('teman');
  assert.deepEqual([ikan.length, ikan[0][0]], [1, 'mochi']);
  const s = E.newState(0);
  const awal = s.hearts;
  assert.deepEqual(E.takeFish(s, [...ikan, ...ikan]), { ok: true, count: 1, hearts: E.FISH.hearts });
  const t = E.restore(JSON.stringify(E.toSave(s, 0)), 0);
  assert.equal(E.takeFish(t, ikan).ok, false);
  assert.equal(t.hearts, awal + E.FISH.hearts);
  assert.equal(E.takeFish(t, [[ikan[0][0], ikan[0][1] + 1]]).ok, true);
  await m('temanLepas', { nama: 'Rara' });
  assert.deepEqual((await r('teman')).ikan, []);
});

test('teman: rekor minigame ikut tampil, juga dari akun yang terakhir menyimpan di versi lama', async () => {
  const { aku, redis, token, p } = await siap('Mochi', 'Rara', 'Budi');
  const [m, r] = [aku('Mochi'), aku('Rara')];
  const best = { ikan: 58, menara: '7', lift: -3, cuci: 1e99, umpet: 0, '<b>': 5, __proto__: null };
  await p('simpan', { token: token.Rara, rev: 1, data: JSON.stringify({ games: { best } }), versi: '12.0' });
  await m('temanAjak', { nama: 'Rara' });
  assert.equal((await m('teman')).teman[0].rekor, undefined, 'belum berteman, belum kelihatan');
  await r('temanAjak', { nama: 'Mochi' });
  const rekor = async () => (await m('teman')).teman[0].rekor;
  assert.deepEqual(await rekor(), { ikan: 58, menara: 7, cuci: 1e6 });
  const a = redis.isi.get('mm:akun:rara');
  const ringkas = JSON.parse(a.ringkas);
  delete ringkas.rekor;
  a.ringkas = JSON.stringify(ringkas);
  assert.equal((await rekor()).ikan, 58);
  a.data = '{"games":{"best":5}}';
  assert.deepEqual(await rekor(), {});
});

test('teman: batas jumlah, dan akun yang dihapus hilang dari daftar temannya', async () => {
  const nama = Array.from({ length: 22 }, (_, i) => 'kucing' + i);
  const { aku, token, p } = await siap('Mochi', ...nama);
  const m = aku('Mochi');
  for (const n of nama.slice(0, 20)) await m('temanAjak', { nama: n });
  await tolak(m('temanAjak', { nama: nama[20] }), 'penuhteman');
  await aku(nama[21])('temanAjak', { nama: 'Mochi' });
  await tolak(m('temanAjak', { nama: nama[21] }), 'penuhteman');
  await aku(nama[0])('temanAjak', { nama: 'Mochi' });
  await p('hapus', { token: token.Mochi, sandi: 'kucing123' });
  for (const n of [nama[0], nama[1], nama[21]]) assert.deepEqual(await status(aku(n)), {});
});

test('teman: hotel kiriman server yang rusak tetap bisa dibuka', () => {
  const s = E.newState(0);
  for (const fish of [null, 5, {}, 'x', [null, [], ['x', 1], ['mochi', '1'], ['mochi', -1], ['<b>', 5]]]) assert.deepEqual(E.restore(JSON.stringify({ ...E.toSave(s, 0), fish }), 0).fish, []);
  for (const x of [null, 5, [], {}, [['mochi']], [['mochi', 1.5]], [null]]) assert.equal(E.takeFish(E.newState(0), x).ok, false);
  for (const x of [null, 5, 'x', [], {}, { rooms: 5, floors: 'x', pet: 5, names: 5 }, { rooms: [null, { id: '__proto__' }, { id: '9Z', floor: 99 }], floors: 1e9, level: -5, pet: { name: '<b>', look: { warna: '<i>' } } }]) {
    const t = E.peekHotel(x, 0);
    assert.ok(t && t.rooms.length >= 2 && t.floors >= 1 && t.floors <= E.MAX_FLOORS, JSON.stringify(x));
  }
  const asal = E.newState(0);
  asal.names.kota = 'Istana Meong';
  assert.equal(E.peekHotel(E.toSave(asal, 0), 0).names.kota, 'Istana Meong');
});

test('teman: tos sekali sehari untuk satu teman, keduanya dapat hati sekali', async () => {
  const { aku } = await siap('Mochi', 'Rara', 'Budi');
  const [m, r, b] = [aku('Mochi'), aku('Rara'), aku('Budi')];
  for (const x of ['Rara', 'Budi']) await m('temanAjak', { nama: x });
  for (const f of [r, b]) await f('temanAjak', { nama: 'Mochi' });
  assert.equal((await m('teman')).sudahTos, false);
  const satu = await m('temanTos', { nama: 'Rara' });
  assert.ok(satu.hari > 0 && !satu.sudah);
  assert.ok((await m('temanTos', { nama: 'Budi' })).sudah, 'teman kedua menunggu besok');
  assert.deepEqual([(await m('teman')).sudahTos, (await r('teman')).sudahTos], [true, false], 'yang disapa masih boleh menyapa');
  const { tos } = await r('teman');
  assert.deepEqual([tos, (await b('teman')).tos, (await m('teman')).tos], [[['mochi', satu.hari]], [], []]);
  const s = E.newState(0);
  const awal = s.hearts;
  assert.ok(E.takeFish(s, tos, 'tos').ok && E.greetVisitor(s, satu.hari).ok);
  const t = E.restore(JSON.stringify(E.toSave(s, 0)), 0);
  assert.deepEqual([E.takeFish(t, tos, 'tos').ok, E.greetVisitor(t, satu.hari).ok, t.hearts], [false, false, awal + 2 * E.FISH.hearts]);
  assert.ok(E.takeFish(t, tos).ok, 'ikan dan tos dicatat terpisah');
  assert.ok(E.greetVisitor(t, satu.hari + 1).ok);
  [NaN, -1, 1e9, '5', null].forEach((x) => assert.equal(E.greetVisitor(t, x).ok, false));
  await m('temanLepas', { nama: 'Rara' });
  assert.deepEqual((await r('teman')).tos, []);
});
