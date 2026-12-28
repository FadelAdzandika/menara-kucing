'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const api = require('../api/akun.js');
const Notif = require('../api/_notif.js');
const { waktu } = require('../api/jadwal.js');
const buatKlien = require('../js/notif.js');
const tiruan = require('./redis-tiruan.js');

const JAM = 36e5;
const data = JSON.stringify({ coins: 1, level: 2, floors: 3 });
/** HP pemain: bisa membuka pesan yang diterimanya, seperti browser. */
function hp(nama) {
  const e = crypto.createECDH('prime256v1');
  e.generateKeys();
  const auth = crypto.randomBytes(16);
  const alat = { endpoint: 'https://fcm.googleapis.com/fcm/send/' + nama, keys: { p256dh: e.getPublicKey('base64url'), auth: auth.toString('base64url') } };
  const buka = (b) => {
    const garam = b.subarray(0, 16);
    const dia = b.subarray(21, 86);
    const h = (r, s, i, n) => Buffer.from(crypto.hkdfSync('sha256', r, s, i, n));
    const ikm = h(e.computeSecret(dia), auth, Buffer.concat([Buffer.from('WebPush: info\0'), e.getPublicKey(), dia]), 32);
    const d = crypto.createDecipheriv('aes-128-gcm', h(ikm, garam, 'Content-Encoding: aes128gcm\0', 16), h(ikm, garam, 'Content-Encoding: nonce\0', 12));
    d.setAuthTag(b.subarray(-16));
    const isi = Buffer.concat([d.update(b.subarray(86, -16)), d.final()]);
    assert.equal(isi[isi.length - 1], 2);
    return JSON.parse(isi.subarray(0, -1));
  };
  return { alat, buka };
}
/** Server dengan jam yang bisa dimajukan. masuk = notif yang diterima tiap HP. */
function siap() {
  const redis = tiruan();
  const st = { kini: Math.floor(Date.now() / 864e5) * 864e5 + 5 * JAM, masuk: [], status: {}, hp: {} }; // jam 12.00 WIB
  const ambil = async (alamat, o) => {
    const nama = alamat.split('/').pop();
    if (st.status[nama] === 'putus') throw new Error('putus');
    if (st.status[nama]) return { status: st.status[nama] };
    st.masuk.push([nama, st.hp[nama].buka(o.body), o]);
    return { status: 201 };
  };
  const luar = { ambil, jam: () => st.kini };
  const panggil = api.buat(redis, 'mm:', luar);
  const p = (aksi, isi, ip = 'ip') => panggil({ aksi, ...isi }, ip);
  const baru = (nama) => { st.hp[nama] = hp(nama); return st.hp[nama].alat; };
  const kabar = () => st.masuk.splice(0).map(([n, x]) => `${n}:${x.jenis}`).sort();
  return Object.assign(st, { redis, p, baru, kabar, server: Notif.buat(redis, 'mm:', luar) });
}
const tolak = (janji, alasan) => assert.rejects(janji, (e) => { assert.equal(e.alasan, alasan); return true; });

test('notif: isi pesan sama dengan contoh resmi RFC 8291', () => {
  const b = (x) => Buffer.from(x, 'base64url');
  const hasil = Notif.bungkus('When I grow up, I want to be a watermelon', 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', 'BTBZMqHH6r4Tts7J_aSIgg', b('DGv6ra1nlYgDCS1FRnbzlw'), b('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'));
  assert.equal(hasil.toString('base64url'), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});

test('notif: tanda pengirim sah, dan kuncinya tetap sama', async () => {
  const s = siap();
  const { kunci } = await s.p('notifKunci');
  assert.equal((await s.p('notifKunci')).kunci, kunci);
  assert.equal(Buffer.from(kunci, 'base64url').length, 65);
  await s.p('notifPasang', { alat: s.baru('a') });
  await s.server.surat('Halo');
  const { headers } = s.masuk[0][2];
  const [, jwt, k] = /^vapid t=(.+), k=(.+)$/.exec(headers.Authorization);
  assert.equal(k, kunci);
  const [a, b, c] = jwt.split('.');
  const titik = Buffer.from(k, 'base64url');
  const umum = crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: titik.subarray(1, 33).toString('base64url'), y: titik.subarray(33).toString('base64url') } });
  assert.ok(crypto.verify('sha256', Buffer.from(`${a}.${b}`), { key: umum, dsaEncoding: 'ieee-p1363' }, Buffer.from(c, 'base64url')));
  assert.equal(JSON.parse(Buffer.from(b, 'base64url')).aud, 'https://fcm.googleapis.com');
});

test('notif: alamat yang bukan layanan notifikasi browser ditolak', async () => {
  const s = siap();
  const { keys } = s.baru('a');
  for (const endpoint of ['http://fcm.googleapis.com/x', 'https://127.0.0.1/x', 'https://evil.com/fcm.googleapis.com', 'https://fcm.googleapis.com.evil.com/x', 'https://fcm.googleapis.com:8443/x', 'https://a@fcm.googleapis.com/x', 'https://fcm.googleapis.com/' + 'x'.repeat(1000), '', null, 5]) await tolak(s.p('notifPasang', { alat: { endpoint, keys } }), 'data');
  for (const k of [null, {}, { p256dh: 'x', auth: keys.auth }, { p256dh: keys.p256dh, auth: 'x' }, { p256dh: Buffer.concat([Buffer.from([4]), Buffer.alloc(64, 7)]).toString('base64url'), auth: keys.auth }]) await tolak(s.p('notifPasang', { alat: { endpoint: 'https://fcm.googleapis.com/x', keys: k } }), 'data');
  await tolak(s.p('notifPasang', {}), 'data');
  await tolak(s.p('notifTekan', { jenis: 'jahat' }), 'data');
  for (const h of ['web.push.apple.com', 'updates.push.services.mozilla.com', 'wns2-sg2p.notify.windows.com']) await s.p('notifPasang', { alat: { endpoint: `https://${h}/a`, keys } });
  assert.equal(await s.server.banyak(), 3);
});

test('notif: kucing kangen dikirim setelah 1, 3, dan 7 hari, lalu berhenti sampai pemain kembali', async () => {
  const s = siap();
  const alat = s.baru('a');
  await s.p('notifPasang', { alat, kucing: 'Mochi' });
  const maju = async (hari) => { const dapat = []; for (let i = 0; i < hari; i++) { for (const [w, j] of [['siang', 0], ['sore', 5]]) { const awal = s.kini; s.kini += j * JAM; await s.server.jadwal(w); s.kini = awal; s.masuk.splice(0).forEach((x) => dapat.push([Math.floor((s.kini - mulai) / 864e5), x[1].judul])); } s.kini += 864e5; } return dapat; };
  let mulai = s.kini;
  const satu = await maju(20);
  assert.deepEqual(satu.map((x) => x[0]), [1, 3, 7]);
  assert.ok(satu.every((x) => x[1].includes('Mochi')));
  await s.p('notifPasang', { alat, bhs: 'en' });
  mulai = s.kini;
  const dua = await maju(9);
  assert.deepEqual(dua.map((x) => x[0]), [1, 3, 7]);
  assert.equal(dua[0][1], 'Your cat is waiting in the lobby');
});

test('notif: kabar teman, paling banyak satu sehari, dan tidak untuk yang sudah main lagi', async () => {
  const s = siap();
  const a = await s.p('daftar', { nama: 'Andi', sandi: 'kucing123', data });
  const b = await s.p('daftar', { nama: 'Budi', sandi: 'kucing123', data });
  s.redis.isi.set('mm:aktif', {});
  await s.p('notifPasang', { alat: s.baru('budi'), token: b.token });
  await s.p('notifPasang', { alat: s.baru('andi'), token: a.token });
  s.kini += 4 * JAM;
  await s.p('temanAjak', { token: a.token, nama: 'budi' });
  s.kini += JAM;
  await s.server.jadwal('sore');
  assert.equal(s.masuk[0][1].isi, 'Andi mau main ke hotelmu.');
  assert.deepEqual(s.kabar(), ['budi:teman']);
  s.kini += JAM;
  await s.p('temanAjak', { token: b.token, nama: 'Andi' });
  await s.p('temanIkan', { token: a.token, nama: 'Budi' });
  await s.server.jadwal('lain');
  assert.deepEqual(s.kabar(), [], 'sudah dikabari hari ini');
  s.kini += 18 * JAM;
  await s.server.jadwal('siang');
  assert.equal(s.masuk.find((x) => x[0] === 'budi')[1].isi, 'Andi menitipkan ikan. Ambil, yuk!');
  s.kabar();
  // Titipan yang sama tidak dikabarkan lagi, dan ikan kedua di hari yang sama tidak menghitung ulang.
  await s.p('notifPasang', { alat: s.hp.budi.alat, token: b.token });
  s.kini += 24 * JAM;
  await s.server.jadwal('siang');
  assert.deepEqual(s.kabar().filter((x) => x === 'budi:teman'), []);
  // Sudah berhenti berteman: kabarnya tidak dikirim.
  await s.p('temanIkan', { token: a.token, nama: 'Budi' });
  await s.p('temanTos', { token: a.token, nama: 'Budi' });
  await s.p('temanLepas', { token: b.token, nama: 'Andi' });
  s.kini += 24 * JAM;
  await s.server.jadwal('siang');
  assert.ok(!s.kabar().includes('budi:teman'));
});

test('notif: ulang tahun hanya sore di harinya, dan jadwal yang dibuka berkali-kali hanya jalan sekali', async () => {
  const s = siap();
  const hari = Math.floor((s.kini + 7 * JAM) / 864e5);
  await s.p('notifPasang', { alat: s.baru('a'), ultah: { nama: 'Oyen', hari }, jenis: { kangen: false } });
  await s.p('notifPasang', { alat: s.baru('mati'), ultah: { nama: 'Oyen', hari }, jenis: { ultah: false } });
  await s.p('notifPasang', { alat: s.baru('besok'), ultah: { nama: 'Oyen', hari: hari + 1 } });
  s.kini += 5 * JAM;
  await s.server.jadwal('siang');
  assert.deepEqual(s.kabar(), []);
  await Promise.all([s.server.jadwal('sore'), s.server.jadwal('sore'), s.server.jadwal('sore')]);
  assert.equal(s.masuk[0][1].judul, 'Hari ini Oyen ulang tahun!');
  assert.deepEqual(s.kabar(), ['a:ultah']);
});

test('notif: yang baru saja main tidak diganggu, juga kalau mainnya di HP lain', async () => {
  const s = siap();
  const a = await s.p('daftar', { nama: 'Andi', sandi: 'kucing123', data });
  await s.p('notifPasang', { alat: s.baru('lama'), token: a.token });
  s.kini += 5 * 864e5;
  await s.p('notifPasang', { alat: s.baru('baru'), token: a.token });
  s.kini += JAM;
  await s.server.jadwal('siang');
  assert.deepEqual(s.kabar(), []);
});

test('notif: surat dari admin hanya dikirim kalau dicentang, ke penerima yang benar', async () => {
  const s = siap();
  await s.p('daftar', { nama: 'Admin', sandi: 'rahasia1', data });
  s.redis.isi.get('mm:akun:admin').peran = 'admin';
  const { admin } = await s.p('adminMasuk', { nama: 'Admin', sandi: 'rahasia1' });
  const a = await s.p('daftar', { nama: 'Andi', sandi: 'kucing123', data });
  await s.p('notifPasang', { alat: s.baru('andi'), token: a.token });
  await s.p('notifPasang', { alat: s.baru('tamu') });
  await s.p('notifPasang', { alat: s.baru('tidakmau'), jenis: { surat: false } });
  await s.p('notifPasang', { alat: s.baru('hilang') });
  await s.p('notifPasang', { alat: s.baru('putus') });
  Object.assign(s.status, { hilang: 410, putus: 'putus' });
  const isi = { admin, judul: 'Selamat akhir pekan', koin: 500, hari: 7 };
  const salah = console.error;
  console.error = () => {};
  try {
    assert.equal((await s.p('adminKirim', { ...isi, id: 'surat0001' })).notif, undefined);
    assert.deepEqual(s.kabar(), []);
    assert.equal((await s.p('adminKirim', { ...isi, id: 'surat0002', notif: true })).notif, 2);
    assert.equal(s.masuk[0][1].isi, 'Selamat akhir pekan');
    assert.deepEqual(s.kabar(), ['andi:surat', 'tamu:surat']);
    await s.p('adminKirim', { ...isi, id: 'surat0002', notif: true });
    assert.deepEqual(s.kabar(), [], 'tombol yang tertekan dua kali tidak mengirim dua notif');
    assert.equal((await s.p('adminKirim', { ...isi, id: 'surat0003', kepada: 'andi', notif: true })).notif, 1);
    assert.deepEqual(s.kabar(), ['andi:surat']);
  } finally { console.error = salah; }
  await s.p('notifTekan', { jenis: 'surat' });
  const r = await s.p('adminRingkas', { admin });
  assert.equal(r.notif, 4, 'yang sudah tidak menerima dihapus, yang putus sementara tidak');
  const hari = s.redis.isi.get('mm:hari:' + Math.floor((s.kini + 7 * JAM) / 864e5));
  assert.deepEqual([hari['nk-surat'], hari['nt-surat']], ['3', '1']);
  assert.ok(!JSON.stringify(r).includes('fcm.googleapis'), 'alamat perangkat tidak dikirim ke panel');
});

test('notif: mematikan, menghapus akun, dan ganti password melepas perangkatnya', async () => {
  const s = siap();
  const a = await s.p('daftar', { nama: 'Andi', sandi: 'kucing123', data });
  const siapa = () => Object.values(s.redis.isi.get('mm:notif')).map((x) => JSON.parse(x).siapa);
  await s.p('notifPasang', { alat: s.baru('a'), token: a.token });
  assert.deepEqual(siapa(), ['andi']);
  const b = await s.p('pulih', { nama: 'Andi', kode: a.kode, sandi: 'baru1234' });
  assert.deepEqual(siapa(), ['']);
  await s.p('notifPasang', { alat: s.hp.a.alat, token: a.token });
  assert.deepEqual(siapa(), [''], 'token lama tidak berlaku');
  await s.p('notifPasang', { alat: s.hp.a.alat, token: b.token });
  assert.deepEqual(siapa(), ['andi']);
  await s.p('hapus', { token: b.token, sandi: 'baru1234' });
  assert.deepEqual(siapa(), ['']);
  await s.p('notifMati', { endpoint: s.hp.a.alat.endpoint });
  assert.equal(await s.server.banyak(), 0);
});

test('notif: jadwal hanya bekerja sekitar jam 12 siang dan 5 sore WIB', () => {
  const di = (j) => waktu(Date.UTC(2026, 11, 28, j - 7, 30));
  assert.deepEqual(Array.from({ length: 24 }, (_, j) => j).filter((j) => di(j)).map((j) => [j, di(j)]), [[12, 'siang'], [13, 'siang'], [17, 'sore'], [18, 'sore']]);
  const crons = require('../vercel.json').crons.map((x) => x.schedule);
  crons.forEach((c) => { const [m, j, ...sisa] = c.split(' '); assert.equal(sisa.join(' '), '* * *', 'paket gratis Vercel hanya boleh sekali sehari'); assert.ok(waktu(Date.UTC(2026, 0, 1, +j, +m)) && waktu(Date.UTC(2026, 0, 1, +j, 59))); });
});

/** Browser tiruan untuk js/notif.js. */
function klien(x = {}) {
  const st = { simpan: null, izin: 'default', jawab: 'granted', alat: null, terkirim: [], kini: 1e12, balas: {}, ...x };
  const alat = { endpoint: 'https://fcm.googleapis.com/x', unsubscribe: async () => { st.alat = null; } };
  st.buka = () => buatKlien({ ada: true, luar: false, ios: false, terpasang: () => false, dukung: () => true, izin: () => st.izin, minta: async () => (st.izin = st.jawab), baca: () => JSON.parse(st.simpan), tulis: (y) => { st.simpan = JSON.stringify(y); },
    langganan: async () => st.alat, pasang: async () => (st.alat = alat), kirim: async (isi) => { st.terkirim.push(isi); return isi.aksi === 'notifKunci' ? { kunci: 'k' } : st.balas; }, jam: () => st.kini, acak: () => 0, lama: 50, ...x.luar });
  return st;
}
test('klien notif: status sesuai browsernya', () => {
  const status = (luar, izin) => klien({ luar, izin }).buka().status();
  assert.equal(status({ ada: false }), 'tidak');
  assert.equal(status({ luar: true }), 'luar');
  assert.equal(status({ ios: true, dukung: () => false }), 'pasang');
  assert.equal(status({ ios: true, terpasang: () => true }), 'mati');
  assert.equal(status({ dukung: () => false }), 'tidak');
  assert.equal(status({}, 'denied'), 'blokir');
  assert.equal(status({}, 'granted'), 'mati', 'izin saja belum berarti pemain mau');
});
test('klien notif: menyalakan, memilih jenis, dan mematikan', async () => {
  const st = klien();
  const n = st.buka();
  assert.deepEqual(await n.nyalakan({ kucing: 'Mochi' }), { ok: true });
  assert.equal(n.status(), 'nyala');
  assert.equal(st.terkirim[1].kucing, 'Mochi');
  await n.ganti('teman', {});
  assert.equal(st.terkirim[2].jenis.teman, false);
  st.balas = { gagal: 'internet' };
  assert.equal((await n.ganti('kangen', {})).gagal, 'internet');
  assert.ok(n.mau('kangen'), 'pilihan yang gagal terkirim dikembalikan');
  st.balas = {};
  assert.ok(!st.buka().mau('teman'), 'pilihannya diingat');
  await n.matikan();
  assert.equal(n.status(), 'mati');
  assert.equal(st.alat, null);
  assert.ok(st.buka().pernah(), 'tidak ditawari lagi');
  const tidak = klien({ jawab: 'denied' });
  assert.equal((await tidak.buka().nyalakan({})).gagal, 'izin');
  const macet = klien({ luar: { langganan: () => new Promise(() => {}) } }).buka();
  assert.equal((await macet.nyalakan({})).gagal, 'server');
  assert.ok(!macet.sibuk());
});
test('klien notif: laporan main dijeda, dan yang berbarengan tidak hilang', async () => {
  const st = klien();
  const n = st.buka();
  await n.segar({});
  assert.equal(st.terkirim.length, 0);
  await n.nyalakan({});
  st.terkirim.length = 0;
  await n.segar({});
  assert.equal(st.terkirim.length, 0);
  const ganti = n.ganti('teman', {});
  await n.segar({}, true);
  await ganti;
  await n.segar({});
  assert.equal(st.terkirim.length, 2);
  st.kini += 31 * 6e4;
  await n.segar({});
  assert.equal(st.terkirim.length, 3);
});
test('klien notif: ulang tahun direncanakan, dirayakan sekali, lalu bergilir', async () => {
  const st = klien();
  const n = st.buka();
  assert.deepEqual(n.ultah(['Oyen', 'Mimi']), { siapa: '', baru: false });
  await n.nyalakan({});
  assert.equal(n.ultah([]).baru, false);
  assert.equal(n.ultah(['Oyen', 'Mimi']).baru, true);
  const { nama, hari } = JSON.parse(st.simpan).ultah;
  assert.equal(nama, 'Oyen');
  st.kini = (hari * 24 - 7 + 10) * JAM;
  assert.equal(n.ultah(['Oyen', 'Mimi']).siapa, 'Oyen');
  n.ultahSelesai();
  assert.deepEqual(st.buka().ultah(['Oyen', 'Mimi']), { siapa: '', baru: false });
  st.kini += 864e5;
  assert.equal(n.ultah(['Oyen', 'Mimi']).baru, true);
  assert.equal(JSON.parse(st.simpan).ultah.nama, 'Mimi');
  assert.equal(n.ultah(['Oyen']).baru, true, 'langganan yang dilepas diganti');
});
