'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/engine.js');
const api = require('../api/akun.js');
const buatAkun = require('../js/akun.js');
const tiruan = require('./redis-tiruan.js');

const NOW = Date.UTC(2026, 11, 28, 5);
const JAM = 3600e3;
const HARI = Math.floor(NOW / 864e5);
const hotel = (coins = 5000) => { const s = E.newState(NOW); s.guide = null; s.floors = 1; s.stats.earned = coins; s.stats.served = 100; s.coins = coins; s.hearts = 200; return s; };
const ubah = (text, isi) => JSON.stringify({ ...JSON.parse(text), ...isi });
const tolak = (janji, alasan) => assert.rejects(janji, (e) => { assert.equal(e.alasan, alasan); return true; });

test('segel: simpanan utuh diterima, satu huruf berubah pun ketahuan, dan tetap JSON biasa', () => {
  const text = E.toText(hotel(), NOW);
  assert.equal(E.sealState(text), 'sah');
  assert.equal(JSON.parse(text).coins, 5000);
  assert.equal(E.sealState(text.replace('"coins":5000', '"coins":5001')), 'rusak');
  assert.equal(E.sealState(ubah(text, { coins: 1 })), 'rusak');
  assert.equal(E.sealState(text + ' '), 'rusak');
  assert.equal(E.sealState(JSON.stringify(E.toSave(hotel(), NOW))), 'tanpa');
  for (const x of [null, undefined, '', 'halo', 5, '{}']) assert.equal(E.sealState(x), 'tanpa');
});

test('segel: simpanan yang diubah diganti salinan terakhir, dan yang lama tetap terbuka', () => {
  const asli = E.toText(hotel(), NOW);
  const curang = ubah(asli, { coins: 9e9, hearts: 9e9 });
  const lama = JSON.stringify(E.toSave(hotel(700), NOW));
  assert.deepEqual([E.openSave(asli, null, NOW).state.coins, E.openSave(asli, null, NOW).changed], [5000, false]);
  assert.deepEqual([E.openSave(curang, asli, NOW).state.coins, E.openSave(curang, asli, NOW).changed], [5000, true]);
  assert.equal(E.openSave(ubah(lama, { coins: 9e9 }), asli, NOW).state.coins, 5000, 'membuang segelnya tidak menolong');
  const tanpaSalinan = E.openSave(curang, curang, NOW);
  assert.ok(tanpaSalinan.changed && tanpaSalinan.state.coins <= 40 && tanpaSalinan.state.hearts < 1e4);
  assert.deepEqual([E.openSave(lama, null, NOW).state.coins, E.openSave(lama, null, NOW).changed], [700, false]);
  assert.equal(E.openSave(ubah(lama, { coins: 9e9 }), null, NOW).state.coins, 740, 'yang lama dipotong sampai pendapatannya');
  assert.equal(E.openSave(null, null, NOW).state, null);
  assert.equal(E.openSave(null, asli, NOW).state.coins, 5000);
  assert.equal(E.openSave('bukan json', asli, NOW).state.coins, 5000);
});

test('batas: hadiah surat dan tahun baru tidak pernah ikut terpotong', () => {
  const s = hotel();
  E.takeLetter(s, { id: 'surat00001', koin: 900000, hati: 5000 });
  E.takeNewYear(s, new Date(2027, 0, 1, 9).getTime());
  const { coins, hearts } = s;
  assert.equal(E.trimWealth(s), false);
  const lama = E.toSave(s, NOW);
  delete lama.gifted; // simpanan sebelum koin hadiah dicatat
  const r = E.openSave(JSON.stringify(lama), null, NOW).state;
  assert.deepEqual([r.coins, r.hearts, r.gifted], [coins, hearts, coins - 5040]);
});

test('batas: bermain lama tidak pernah melewati batas koin dan hati', () => {
  for (let seed = 1; seed <= 3; seed++) {
    const rng = E.makeRng(seed);
    const s = E.newState(NOW);
    s.guide = null;
    for (let i = 0; i < 20000; i++) {
      E.tick(s, 1, rng);
      if (s.queue.length) { const room = s.rooms.find((r) => !r.cat && !r.broken); if (room) E.accept(s, s.queue[0].id, room.id); }
      s.rooms.forEach((r) => { if (r.broken) E.repair(s, r.id); else if (r.cat) E.NEEDS.forEach((n) => { if (r.cat && r.cat.needs[n] < 60) E.care(s, r.id, n); }); });
      E.claimMission(s);
      if (E.nextGoal(s) === null || i % 50 === 0) { E.buildFloor(s); s.rooms.forEach((r) => E.upgradeRoom(s, r.id)); }
      if (i % 3600 === 0) E.stampDaily(s, i);
      if (i % 1000 === 0) assert.equal(E.trimWealth(s), false, `benih ${seed} detik ${i}`);
    }
    assert.ok(s.stats.served > 100 && s.stats.earned > 5000);
  }
});

test('jam: memajukan lalu memundurkan jam tidak dibayar dua kali', () => {
  const s = hotel();
  E.applyOffline(s, NOW + 4 * JAM);
  const sekali = s.coins;
  for (let i = 0; i < 10; i++) { E.applyOffline(s, NOW); E.applyOffline(s, NOW + 4 * JAM); }
  assert.equal(s.coins, sekali);
  const back = E.restore(E.toText(s, NOW), NOW);
  E.applyOffline(back, NOW + 4 * JAM);
  assert.equal(back.coins, sekali, 'juga sesudah game ditutup');
});

test('jam: yang dibayar karena jam dimajukan dipotong dari kepergian berikutnya', () => {
  const jujur = hotel();
  E.confirmTime(jujur, NOW, HARI);
  const curang = hotel();
  E.confirmTime(curang, NOW, HARI);
  for (let i = 1; i <= 5; i++) E.applyOffline(curang, NOW + i * 4 * JAM); // jam HP maju lima kali
  E.confirmTime(curang, NOW + 60e3, HARI);
  assert.ok(curang.debt > 19 * 3600 && curang.lastSeen === NOW + 60e3);
  let t = NOW + 60e3;
  for (let i = 0; i < 6; i++) { t += 4 * JAM; E.applyOffline(jujur, t); E.confirmTime(jujur, t, HARI + 1); E.applyOffline(curang, t); E.confirmTime(curang, t, HARI + 1); }
  assert.ok(curang.coins <= jujur.coins * 1.01, `${curang.coins} dan ${jujur.coins}`);
  assert.equal(jujur.debt, 0, 'yang jujur tidak pernah berutang');
});

test('jam: dimajukan berulang sambil online paling banyak dibayar dua kali', () => {
  const s = hotel();
  E.confirmTime(s, NOW, HARI);
  E.applyOffline(s, NOW + 4 * JAM);
  const sekali = s.coins - 5000;
  for (let i = 1; i <= 20; i++) { E.confirmTime(s, NOW + i * 1000, HARI); E.applyOffline(s, NOW + (4 + 4 * i) * JAM); }
  assert.ok(sekali > 0 && s.coins - 5000 <= sekali * 2 + 5, `${s.coins - 5000} dari ${sekali}`);
});

test('jam: jam yang tidak sengaja salah tidak mengunci hadiah harian', () => {
  const s = hotel();
  s.floors = 3;
  E.confirmTime(s, NOW, HARI);
  E.applyOffline(s, NOW + 4 * 365 * 24 * JAM);
  assert.ok(E.stampDaily(s, HARI + 1460).ok);
  E.confirmTime(s, NOW + JAM, HARI);
  assert.ok(E.stampReady(s, HARI + 1));
  for (let i = 1; i <= 8; i++) E.stampDaily(s, HARI + i); // delapan hari dalam sekejap
  E.confirmTime(s, NOW + 2 * JAM, HARI);
  assert.ok(!E.stampReady(s, HARI + 5) && E.stampReady(s, HARI + 9));
});

test('kode pindahan: yang diubah ditolak, yang lama masih diterima sementara', () => {
  const s = hotel();
  const kode = E.toCode(s, NOW);
  assert.equal(E.fromCode(kode, NOW).coins, 5000);
  const isi = ubah(atob(kode.slice(7)), { coins: 9e9 });
  assert.equal(E.fromCode('MEONG2.' + btoa(isi), NOW), null);
  assert.equal(E.fromCode('MEONG1.' + btoa(isi), NOW), null, 'segel rusak tidak bisa menyamar jadi kode lama');
  const lama = 'MEONG1.' + btoa(JSON.stringify({ ...E.toSave(s, NOW), coins: 9e9 }));
  assert.equal(E.fromCode(lama, NOW).coins, 5040);
  assert.equal(E.fromCode(lama, Date.UTC(2027, 1, 2)), null);
});

test('engine: isinya tidak bisa diganti dari konsol', () => {
  assert.throws(() => { E.tick = () => []; }, TypeError);
  assert.throws(() => { E.STAMP.coins[0] = 1e9; }, TypeError);
});

test('server: simpanan yang diubah ditolak dan ditandai untuk admin, akunnya tidak tersentuh', async () => {
  const redis = tiruan();
  const panggil = api.buat(redis);
  const data = E.toText(hotel(), NOW);
  const polos = JSON.stringify(E.toSave(hotel(), NOW));
  await tolak(panggil({ aksi: 'daftar', nama: 'Curang', sandi: 'kucing123', data: ubah(data, { coins: 9e9 }) }, 'ip'), 'segel');
  const a = await panggil({ aksi: 'daftar', nama: 'Mochi', sandi: 'kucing123', data: polos }, 'ip'); // versi lama tetap bisa
  assert.equal((await panggil({ aksi: 'simpan', token: a.token, rev: 1, data }, 'ip')).rev, 2);
  const s = hotel(); s.coins = 9e9;
  for (const x of [ubah(data, { coins: 9e9 }), polos, E.toText(s, NOW)]) await tolak(panggil({ aksi: 'simpan', token: a.token, rev: 2, data: x }, 'ip'), 'segel');
  const isi = await panggil({ aksi: 'ambil', token: a.token, rev: 0 }, 'ip');
  assert.ok(isi.data === data && isi.rev === 2 && Math.abs(isi.jam - Date.now()) < 5000);
  await redis('HSET', 'mm:akun:mochi', 'peran', 'admin');
  const { admin } = await panggil({ aksi: 'adminMasuk', nama: 'Mochi', sandi: 'kucing123' }, 'ip');
  const [x] = (await panggil({ aksi: 'adminDaftar', admin }, 'ip')).pemain;
  assert.deepEqual([x.tolak, x.janggal], [3, undefined]);
});

test('klien: jam server dipakai kalau jam HP meleset jauh, dan diabaikan kalau hanya beda sedikit', async () => {
  let hp = NOW + 9 * 24 * JAM;
  const akun = buatAkun({ ada: true, baca: () => null, tulis() {}, kirim: async () => ({}), umum: async () => ({ surat: [], jam: NOW }), jam: () => hp });
  assert.deepEqual([akun.waktu(), akun.jamPasti()], [hp, false]);
  await akun.tengok();
  assert.deepEqual([akun.waktu(), akun.jamPasti()], [NOW, true]);
  hp = NOW + 60e3;
  await akun.tengok();
  assert.equal(akun.waktu(), hp);
});

test('blokir: akun tertutup sampai dibuka lagi, datanya utuh, dan admin tidak bisa diblokir', async () => {
  const redis = tiruan();
  const panggil = api.buat(redis);
  const data = E.toText(hotel(), NOW);
  const masuk = {};
  for (const nama of ['Bos', 'Nakal', 'Kawan']) masuk[nama] = await panggil({ aksi: 'daftar', nama, sandi: 'kucing123', data }, 'ip');
  await redis('HSET', 'mm:akun:bos', 'peran', 'admin');
  const { admin } = await panggil({ aksi: 'adminMasuk', nama: 'Bos', sandi: 'kucing123' }, 'ip');
  const token = masuk.Nakal.token;
  const kawan = masuk.Kawan.token;
  await panggil({ aksi: 'temanAjak', token, nama: 'Kawan' }, 'ip');
  await panggil({ aksi: 'temanAjak', token: kawan, nama: 'Nakal' }, 'ip');
  await tolak(panggil({ aksi: 'adminBlokir', admin: 'x'.repeat(43), nama: 'Nakal', sebab: 'curang' }, 'ip'), 'izin');
  await tolak(panggil({ aksi: 'adminBlokir', admin, nama: 'Bos', sebab: 'curang' }, 'ip'), 'admin');
  await tolak(panggil({ aksi: 'adminBlokir', admin, nama: 'Nakal', sebab: '<b>' }, 'ip'), 'data');
  await tolak(panggil({ aksi: 'adminBlokir', admin, nama: 'Hantu', sebab: 'curang' }, 'ip'), 'takada');
  assert.equal((await panggil({ aksi: 'adminBlokir', admin, nama: 'NAKAL', sebab: 'curang' }, 'ip')).pemain.blokir.sebab, 'curang');
  for (const x of [{ aksi: 'simpan', token, rev: 1, data }, { aksi: 'ambil', token, rev: 1 }, { aksi: 'teman', token }, { aksi: 'temanIkan', token, nama: 'Kawan' }, { aksi: 'masuk', nama: 'Nakal', sandi: 'kucing123' }, { aksi: 'pulih', nama: 'Nakal', kode: masuk.Nakal.kode, sandi: 'baru1234' }]) {
    await assert.rejects(panggil(x, 'ip'), (e) => e.alasan === 'blokir' && e.isi.sebab === 'curang', x.aksi);
  }
  await tolak(panggil({ aksi: 'masuk', nama: 'Nakal', sandi: 'salah123' }, 'ip'), 'salah'); // orang lain tidak tahu akunnya diblokir
  assert.deepEqual((await panggil({ aksi: 'teman', token: kawan }, 'ip')).teman, []);
  await tolak(panggil({ aksi: 'temanIkan', token: kawan, nama: 'Nakal' }, 'ip'), 'bukanteman');
  let d = await panggil({ aksi: 'adminDaftar', admin, blokir: true }, 'ip');
  assert.deepEqual([d.banyak, d.diblokir, d.pemain[0].nama], [1, 1, 'Nakal']);
  assert.equal((await panggil({ aksi: 'adminDaftar', admin }, 'ip')).banyak, 3);
  assert.equal((await panggil({ aksi: 'adminBlokir', admin, nama: 'Nakal' }, 'ip')).pemain.blokir, null);
  assert.equal((await panggil({ aksi: 'simpan', token, rev: 1, data }, 'ip')).rev, 2, 'sesi lamanya langsung jalan lagi');
  assert.equal((await panggil({ aksi: 'teman', token: kawan }, 'ip')).teman.length, 1);
  d = await panggil({ aksi: 'adminDaftar', admin, blokir: true }, 'ip');
  assert.deepEqual([d.banyak, d.diblokir], [0, 0]);
});

test('blokir: alasannya sama di server, panel, dan game; klien mengingat lalu melupakannya', async () => {
  const fs = require('node:fs');
  for (const f of ['admin', 'ui']) {
    const isi = /const SEBAB = \{([^}]*)\}/.exec(fs.readFileSync(`${__dirname}/../js/${f}.js`, 'utf8'))[1];
    assert.deepEqual([...isi.matchAll(/(\w+): '/g)].map((x) => x[1]), api.BLOKIR, f);
  }
  let isi = { nama: 'Nakal', token: 't', rev: 1, kotor: true };
  let jawab = { gagal: 'blokir', sebab: 'nama' };
  const akun = buatAkun({ ada: true, baca: () => isi, tulis: (x) => { isi = x; }, kirim: async () => jawab });
  assert.equal((await akun.cek()).gagal, 'blokir');
  assert.deepEqual([isi.blokir, isi.token], ['nama', 't']);
  jawab = { gagal: 'internet' };
  await akun.cek();
  assert.equal(isi.blokir, 'nama');
  jawab = { sama: true };
  await akun.cek();
  assert.equal(isi.blokir, '');
});

const HP1 = 'a'.repeat(20);
const HP2 = 'b'.repeat(20);
async function panel() {
  const redis = tiruan();
  const panggil = api.buat(redis);
  await panggil({ aksi: 'daftar', nama: 'Bos', sandi: 'kucing123', data: E.toText(hotel(), NOW), alat: 'z'.repeat(20) }, 'ip');
  await redis('HSET', 'mm:akun:bos', 'peran', 'admin');
  const { admin } = await panggil({ aksi: 'adminMasuk', nama: 'Bos', sandi: 'kucing123', alat: 'z'.repeat(20) }, 'ip');
  return { redis, panggil, admin };
}

test('laju: koin dan hati yang melompat ditolak, lalu boleh lagi sesudah waktunya cukup', async () => {
  const { redis, panggil } = await panel();
  const s = hotel();
  const { token } = await panggil({ aksi: 'daftar', nama: 'Mochi', sandi: 'kucing123', data: E.toText(s, NOW) }, 'ip');
  const simpan = (rev, x) => panggil({ aksi: 'simpan', token, rev, data: E.toText(s, NOW), ...x }, 'ip');
  s.coins += 9000; s.stats.earned += 9000; s.hearts += 60;
  assert.equal((await simpan(1)).rev, 2, 'main biasa');
  s.coins += 5e6; s.stats.earned += 5e6;
  await tolak(simpan(2), 'cepat');
  s.coins -= 5e6; s.stats.earned -= 5e6; s.hearts += 5000; s.stats.served += 5000;
  await tolak(simpan(2), 'cepat');
  s.hearts -= 5000; s.gifted += 5e6; s.coins += 5e6;
  await tolak(simpan(2), 'cepat'); // hadiah karangan
  s.letters = ['karangan001'];
  await tolak(simpan(2), 'cepat');
  await redis('HSET', 'mm:akun:mochi', 'at', Date.now() - 30 * 864e5);
  assert.equal((await simpan(2)).rev, 3, 'sesudah sebulan, kenaikannya masuk akal');
});

test('laju: hadiah surat dari admin tidak dikira curang, juga sesudah suratnya ditarik', async () => {
  const { panggil, admin } = await panel();
  const s = hotel();
  const { token } = await panggil({ aksi: 'daftar', nama: 'Mochi', sandi: 'kucing123', data: E.toText(s, NOW) }, 'ip');
  await panggil({ aksi: 'adminKirim', admin, id: 'hadiah0001', judul: 'Hai', koin: 900000, hati: 4000 }, 'ip');
  await panggil({ aksi: 'adminTarik', admin, id: 'hadiah0001' }, 'ip');
  await panggil({ aksi: 'adminKirim', admin, id: 'hadiah0002', kepada: 'Mochi', judul: 'Hai', koin: 800000 }, 'ip');
  E.takeLetter(s, { id: 'hadiah0001', koin: 900000, hati: 4000 });
  E.takeLetter(s, { id: 'hadiah0002', koin: 800000 });
  assert.equal((await panggil({ aksi: 'simpan', token, rev: 1, data: E.toText(s, NOW) }, 'ip')).rev, 2);
});

test('laju: mengganti hotel boleh tiga kali seminggu dan terlihat admin', async () => {
  const { panggil, admin } = await panel();
  const { token } = await panggil({ aksi: 'daftar', nama: 'Mochi', sandi: 'kucing123', data: E.toText(hotel(), NOW) }, 'ip');
  for (let i = 1; i <= 4; i++) {
    const kirim = panggil({ aksi: 'simpan', token, rev: i, data: E.toText(hotel(i * 1e7), NOW), ganti: true }, 'ip');
    if (i < 4) assert.equal((await kirim).rev, i + 1); else await tolak(kirim, 'batas');
  }
  assert.equal((await panggil({ aksi: 'adminDaftar', admin, cari: 'mochi' }, 'ip')).pemain[0].lompat, 3);
});

test('laju: pemain otomatis yang tidak pernah berhenti tetap jauh di bawah batas', () => {
  const rng = E.makeRng(5);
  const s = hotel();
  let dulu = { e: s.stats.earned, h: s.hearts };
  for (let i = 1; i <= 7200; i++) {
    E.tick(s, 1, rng);
    if (s.queue.length) { const room = s.rooms.find((r) => !r.cat && !r.broken); if (room) E.accept(s, s.queue[0].id, room.id); }
    s.rooms.forEach((r) => { if (r.broken) E.repair(s, r.id); else if (r.cat) E.NEEDS.forEach((n) => { if (r.cat && r.cat.needs[n] < 75) E.care(s, r.id, n); }); });
    E.claimMission(s);
    if (i % 600) continue;
    const batas = E.growthLimit(E.toSave(s, NOW), 600);
    assert.ok(s.stats.earned - dulu.e < batas.coins / 2 && s.hearts - dulu.h < batas.hearts / 2, `detik ${i}`);
    dulu = { e: s.stats.earned, h: s.hearts };
  }
});

test('perangkat: blokir akun beserta HP menutup akun lain di HP itu, lalu bisa dibuka', async () => {
  const { panggil, admin } = await panel();
  const data = E.toText(hotel(), NOW);
  const a = await panggil({ aksi: 'daftar', nama: 'Nakal', sandi: 'kucing123', data, alat: HP1 }, 'ip');
  const blokir = (x) => panggil({ aksi: 'adminBlokir', admin, nama: 'Nakal', ...x }, 'ip');
  await blokir({ sebab: 'curang' });
  assert.deepEqual(await panggil({ aksi: 'perangkat', alat: HP1 }, 'ip'), {}, 'akun saja: HP-nya bebas');
  await blokir({});
  assert.equal((await blokir({ sebab: 'curang', hp: true })).pemain.hp, 1);
  for (const x of [{ aksi: 'perangkat' }, { aksi: 'daftar', nama: 'Baru1', sandi: 'kucing123', data }, { aksi: 'masuk', nama: 'Bos', sandi: 'kucing123' }, { aksi: 'simpan', token: a.token, rev: 1, data }, { aksi: 'ambil', token: a.token, rev: 1 }]) {
    await assert.rejects(panggil({ ...x, alat: HP1 }, 'ip'), (e) => e.alasan === 'hpblokir' && e.isi.nama === 'Nakal' && e.isi.sebab === 'curang', x.aksi);
  }
  await panggil({ aksi: 'perangkat', alat: HP2 }, 'ip');
  await tolak(panggil({ aksi: 'ambil', token: a.token, rev: 1, alat: HP2 }, 'ip'), 'hpblokir'); // HP kedua yang masih masuk ikut terkunci
  await tolak(panggil({ aksi: 'perangkat', alat: HP2 }, 'ip'), 'hpblokir');
  await tolak(panggil({ aksi: 'ambil', token: a.token, rev: 1, alat: 'z'.repeat(20) }, 'ip'), 'blokir'); // HP admin tidak pernah terkunci
  await panggil({ aksi: 'perangkat', alat: 'z'.repeat(20) }, 'ip');
  await blokir({});
  for (const alat of [HP1, HP2]) await panggil({ aksi: 'perangkat', alat }, 'ip');
  assert.equal((await panggil({ aksi: 'ambil', token: a.token, rev: 1, alat: HP1 }, 'ip')).sama, true);
  for (const alat of [undefined, {}, '<b>', 'x'.repeat(500)]) assert.deepEqual(await panggil({ aksi: 'perangkat', alat }, 'ip'), {});
});

test('perangkat: dua akun baru sehari, dan percobaan yang gagal tidak dihitung', async () => {
  const { panggil } = await panel();
  const buat = (nama, alat = HP1) => panggil({ aksi: 'daftar', nama, sandi: 'kucing123', data: '{}', alat }, 'ip');
  await buat('Satu');
  for (let i = 0; i < 3; i++) await tolak(buat('Satu'), 'dipakai');
  await buat('Dua');
  await tolak(buat('Tiga'), 'akunbanyak');
  await buat('Tiga', HP2);
});
