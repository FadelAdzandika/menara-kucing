'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const api = require('../api/akun.js');
const tiruan = require('./redis-tiruan.js');

const siap = () => { const redis = tiruan(); return { redis, panggil: api.buat(redis) }; };
const tolak = (janji, alasan) => assert.rejects(janji, (e) => { assert.equal(e.alasan, alasan); return true; });

test('akun: daftar, simpan, lalu masuk di perangkat lain mendapat hotel yang sama', async () => {
  const { panggil } = siap();
  const a = await panggil({ aksi: 'daftar', nama: 'Ayang_1', sandi: 'kucing123', data: '{"a":1}', cap: 'x' }, 'ip');
  assert.equal(a.rev, 1);
  assert.match(a.kode, /^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.deepEqual(await panggil({ aksi: 'simpan', token: a.token, rev: 1, data: '{"a":2}', cap: 'y' }, 'ip'), { rev: 2 });
  const b = await panggil({ aksi: 'masuk', nama: 'ayang_1', sandi: 'kucing123' }, 'ip2');
  assert.deepEqual([b.nama, b.data, b.rev, b.cap], ['Ayang_1', '{"a":2}', 2, 'y']);
  assert.ok(b.token !== a.token && !b.kode && !b.kunci && !b.garam);
  assert.equal((await panggil({ aksi: 'ambil', token: b.token, rev: 2 }, 'ip')).sama, true);
});

test('akun: perangkat yang ketinggalan tidak menimpa, dan bisa memilih', async () => {
  const { panggil } = siap();
  const a = await panggil({ aksi: 'daftar', nama: 'dua_hp', sandi: 'kucing123', data: '{"a":1}' }, 'ip');
  const b = await panggil({ aksi: 'masuk', nama: 'dua_hp', sandi: 'kucing123' }, 'ip');
  await panggil({ aksi: 'simpan', token: b.token, rev: 1, data: '{"b":2}' }, 'ip');
  await assert.rejects(panggil({ aksi: 'simpan', token: a.token, rev: 1, data: '{"a":9}' }, 'ip'), (e) => e.alasan === 'bentrok' && e.status === 409 && e.isi.data === '{"b":2}' && e.isi.rev === 2);
  assert.deepEqual(await panggil({ aksi: 'simpan', token: a.token, rev: 2, data: '{"a":9}' }, 'ip'), { rev: 3 });
});

test('akun: isian yang salah ditolak, nama tidak bisa direbut, dan tebakan dibatasi', async () => {
  const { panggil, redis } = siap();
  const isi = { aksi: 'daftar', nama: 'Mochi', sandi: 'kucing123', data: '{}' };
  for (const nama of ['ab', 'a'.repeat(17), 'a b c', '<b>x', 'mm:akun', '', null, 5, {}, ['abc']]) await tolak(panggil({ ...isi, nama }, 'ip'), 'nama');
  for (const sandi of ['12345', 'x'.repeat(73), null, 123456]) await tolak(panggil({ ...isi, sandi }, 'ip'), 'sandi');
  for (const data of [null, 'halo', 5]) await tolak(panggil({ ...isi, data }, 'ip'), 'data');
  await tolak(panggil({ ...isi, data: '{' + 'x'.repeat(200001) }, 'ip'), 'besar');
  await panggil(isi, 'ip');
  await tolak(panggil({ ...isi, nama: 'MOCHI', sandi: 'lainlagi' }, 'ip'), 'dipakai');
  await tolak(panggil({ aksi: 'masuk', nama: 'TidakAda', sandi: 'kucing123' }, 'ip'), 'salah');
  for (let i = 0; i < 10; i++) await tolak(panggil({ aksi: 'masuk', nama: 'Mochi', sandi: 'tebak' + i }, 'jahat'), 'salah');
  await tolak(panggil({ aksi: 'masuk', nama: 'Mochi', sandi: 'kucing123' }, 'jahat'), 'batas');
  await panggil({ aksi: 'masuk', nama: 'Mochi', sandi: 'kucing123' }, 'rumah'); // pemiliknya tetap bisa masuk
  for (const x of [null, 5, {}, { aksi: 'constructor' }, { aksi: '__proto__' }, { aksi: 'toString' }]) await tolak(panggil(x, 'ip'), 'aksi');
  for (const token of [undefined, '', 'x'.repeat(43), {}, 'x'.repeat(5000)]) await tolak(panggil({ aksi: 'ambil', token, rev: 1 }, 'ip'), 'sesi');
  const simpanan = JSON.stringify([...redis.isi]);
  assert.ok(!simpanan.includes('kucing123'), 'password tidak pernah disimpan apa adanya');
});

test('akun: kode pemulihan mengganti password, sekali pakai, dan mengeluarkan perangkat lama', async () => {
  const { panggil, redis } = siap();
  const a = await panggil({ aksi: 'daftar', nama: 'Lupa', sandi: 'kucing123', data: '{"a":1}' }, 'ip');
  assert.ok(!JSON.stringify([...redis.isi]).includes(a.kode) && !JSON.stringify([...redis.isi]).includes(a.token));
  await tolak(panggil({ aksi: 'pulih', nama: 'Lupa', kode: 'AAAA-AAAA-AAAA', sandi: 'baru1234' }, 'ip'), 'kode');
  const b = await panggil({ aksi: 'pulih', nama: 'lupa', kode: a.kode.toLowerCase().replace(/-/g, ' '), sandi: 'baru1234' }, 'ip');
  assert.equal(b.data, '{"a":1}');
  await tolak(panggil({ aksi: 'pulih', nama: 'Lupa', kode: a.kode, sandi: 'baru9999' }, 'ip'), 'kode');
  await tolak(panggil({ aksi: 'simpan', token: a.token, rev: 1, data: '{}' }, 'ip'), 'sesi');
  await tolak(panggil({ aksi: 'ambil', token: a.token, rev: 1 }, 'ip'), 'sesi');
  await tolak(panggil({ aksi: 'masuk', nama: 'Lupa', sandi: 'kucing123' }, 'ip'), 'salah');
  await panggil({ aksi: 'masuk', nama: 'Lupa', sandi: 'baru1234' }, 'ip');
});

test('akun: keluar mematikan sesi, hapus akun butuh password', async () => {
  const { panggil } = siap();
  const a = await panggil({ aksi: 'daftar', nama: 'Pergi', sandi: 'kucing123', data: '{}' }, 'ip');
  const b = await panggil({ aksi: 'masuk', nama: 'Pergi', sandi: 'kucing123' }, 'ip');
  await panggil({ aksi: 'keluar', token: a.token }, 'ip');
  await tolak(panggil({ aksi: 'ambil', token: a.token, rev: 1 }, 'ip'), 'sesi');
  await tolak(panggil({ aksi: 'hapus', token: b.token, sandi: 'salah123' }, 'ip'), 'salah');
  await panggil({ aksi: 'hapus', token: b.token, sandi: 'kucing123' }, 'ip');
  await tolak(panggil({ aksi: 'masuk', nama: 'Pergi', sandi: 'kucing123' }, 'ip'), 'salah');
  await panggil({ aksi: 'daftar', nama: 'Pergi', sandi: 'kucing123', data: '{}' }, 'ip');
});

test('akun: alamatnya hanya menerima POST JSON dan diam-diam saja soal kesalahan dalam', async () => {
  const kirim = (req, env = {}) => new Promise((ok) => {
    const lama = { ...process.env };
    Object.assign(process.env, env);
    const res = { setHeader() {}, end(x) { Object.keys(env).forEach((k) => { if (lama[k] === undefined) delete process.env[k]; }); ok([res.statusCode, JSON.parse(x)]); } };
    api({ headers: { 'content-type': 'application/json' }, ...req }, res);
  });
  assert.equal((await kirim({ method: 'PUT' }))[0], 405);
  assert.deepEqual(await kirim({ method: 'GET' }), [503, { gagal: 'server' }]);
  assert.equal((await kirim({ method: 'POST', headers: { 'content-type': 'text/plain' } }))[0], 415);
  assert.deepEqual(await kirim({ method: 'POST', body: {} }), [503, { gagal: 'server' }]);
});

// ---------------------------------------------------------------- Sisi perangkat, memakai server yang sama

const buatAkun = require('../js/akun.js');
function perangkat(panggil) {
  let isi = null;
  const p = { putus: false, hilang: false };
  p.akun = buatAkun({
    ada: true, baca: () => JSON.parse(isi), tulis: (x) => { isi = x && JSON.stringify(x); },
    async kirim(x) {
      if (p.putus) return { gagal: 'internet' };
      let r;
      try { r = await panggil(x, 'ip'); } catch (e) { if (!e.alasan) throw e; r = { gagal: e.alasan, ...e.isi }; }
      return p.hilang ? { gagal: 'internet' } : JSON.parse(JSON.stringify(r)); // hilang = sampai di server, jawabannya tidak kembali
    },
  });
  return p;
}

test('perangkat: main bergantian di dua HP mengalir sendiri, tanpa pertanyaan', async () => {
  const { panggil } = siap();
  const a = perangkat(panggil).akun;
  const b = perangkat(panggil).akun;
  await a.daftar('Gantian', 'kucing123', '{"v":1}');
  await b.masuk('Gantian', 'kucing123');
  assert.equal(b.pakaiAkun(), '{"v":1}');
  for (let i = 2; i < 8; i++) {
    const [main, lain] = i % 2 ? [a, b] : [b, a];
    main.tandai();
    assert.deepEqual(await main.simpan(`{"v":${i}}`), { ok: true });
    assert.deepEqual(await lain.cek(), { muat: true });
    assert.equal(lain.pakaiAkun(), `{"v":${i}}`);
    assert.deepEqual(await lain.cek(), { sama: true });
  }
});

test('perangkat: dua-duanya dimainkan, pemain memilih, dan tidak ada yang tertimpa diam-diam', async () => {
  const { panggil } = siap();
  const A = perangkat(panggil);
  const a = A.akun;
  const b = perangkat(panggil).akun;
  await a.daftar('Bentrok', 'kucing123', '{"v":1}');
  await b.masuk('Bentrok', 'kucing123');
  b.pakaiAkun();
  A.putus = true; // a main tanpa internet
  a.tandai();
  assert.equal((await a.simpan('{"a":2}')).gagal, 'internet');
  b.tandai();
  await b.simpan('{"b":2}');
  A.putus = false;
  assert.equal((await a.cek()).gagal, 'bentrok');
  assert.equal(a.pilihan().data, '{"b":2}');
  assert.deepEqual(await a.simpan('{"a":3}'), { lewat: true }, 'selama belum memilih tidak ada yang dikirim');
  a.pakaiSini();
  assert.deepEqual(await a.simpan('{"a":3}'), { ok: true });
  assert.deepEqual(await b.cek(), { muat: true });
  assert.equal(b.pakaiAkun(), '{"a":3}');
});

test('perangkat: jawaban yang hilang di jalan tidak dikira perangkat lain', async () => {
  const { panggil } = siap();
  const A = perangkat(panggil);
  await A.akun.daftar('Sinyal', 'kucing123', '{"v":1}');
  A.akun.tandai();
  A.hilang = true;
  assert.equal((await A.akun.simpan('{"v":2}')).gagal, 'internet');
  A.hilang = false;
  const hasil = await A.akun.simpan('{"v":3}');
  assert.deepEqual(hasil, { ok: true });
  assert.equal(A.akun.siapa().rev, 3);
});

test('perangkat: perubahan saat sedang menyimpan tetap ditandai, permintaan ganda diabaikan, sesi mati melepas akun', async () => {
  const { panggil } = siap();
  const a = perangkat(panggil).akun;
  const r = await a.daftar('Cepat', 'kucing123', '{"v":1}');
  a.tandai();
  const jalan = a.simpan('{"v":2}');
  a.tandai();
  assert.equal((await a.simpan('{"v":2}')).gagal, 'sibuk');
  assert.deepEqual(await jalan, { ok: true });
  assert.equal(a.siapa().kotor, true);
  await panggil({ aksi: 'pulih', nama: 'Cepat', kode: r.kode, sandi: 'baru1234' }, 'ip');
  assert.equal((await a.simpan('{"v":3}')).gagal, 'sesi');
  assert.equal(a.siapa(), null);
});
