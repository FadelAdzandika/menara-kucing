/*
 * Notifikasi ke HP pemain (Web Push), tanpa paket tambahan. Berkas berawalan garis bawah tidak menjadi alamat di Vercel.
 * mm:notif = perangkat yang menyalakan notif, mm:notif:kirim = kapan terakhir dikabari, mm:notif:kunci = kunci pengirim (dibuat sendiri sekali).
 * Yang otomatis paling banyak satu sehari untuk tiap perangkat; surat dari admin tidak dihitung karena admin yang memilihnya.
 */
'use strict';
const crypto = require('crypto');

const JENIS = ['kangen', 'teman', 'ultah', 'surat'];
const NOTIF = { banyak: 5000, diam: 3 * 36e5, kangen: [20, 68, 164], kabar: 3 * 86400, sekaligus: 40, tunggu: 8000 }; // diam = baru saja main, jangan diganggu; kangen = jam tidak main
// Alamat perangkat datang dari luar, jadi server hanya mau mengirim ke layanan notifikasi milik browser.
const LAYANAN = /^(fcm\.googleapis\.com|jmt17\.google\.com|web\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9-]+\.notify\.windows\.com)$/;
const b64 = (x) => Buffer.from(x).toString('base64url');
const angka = (x) => Math.max(0, Math.floor(Number(x)) || 0);
const nama = (x) => (typeof x === 'string' ? x.replace(/[^A-Za-z0-9 ._-]/g, '').trim().slice(0, 16) : '');
const kunciEC = (umum, d) => crypto.createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b64(umum.subarray(1, 33)), y: b64(umum.subarray(33, 65)), d } });

/** Isi pesan yang hanya bisa dibuka perangkat tujuan (RFC 8291, aes128gcm). garam dan milik hanya diisi oleh tes. */
function bungkus(teks, p256dh, auth, garam = crypto.randomBytes(16), milik = null) {
  const dia = Buffer.from(p256dh, 'base64url');
  const ecdh = crypto.createECDH('prime256v1');
  if (milik) ecdh.setPrivateKey(milik); else ecdh.generateKeys();
  const aku = ecdh.getPublicKey();
  const turunan = (rahasia, asin, info, n) => Buffer.from(crypto.hkdfSync('sha256', rahasia, asin, info, n));
  const ikm = turunan(ecdh.computeSecret(dia), Buffer.from(auth, 'base64url'), Buffer.concat([Buffer.from('WebPush: info\0'), dia, aku]), 32);
  const sandi = crypto.createCipheriv('aes-128-gcm', turunan(ikm, garam, 'Content-Encoding: aes128gcm\0', 16), turunan(ikm, garam, 'Content-Encoding: nonce\0', 12));
  const kepala = Buffer.alloc(21);
  garam.copy(kepala);
  kepala.writeUInt32BE(4096, 16);
  kepala[20] = aku.length;
  return Buffer.concat([kepala, aku, sandi.update(Buffer.concat([Buffer.from(teks), Buffer.from([2])])), sandi.final(), sandi.getAuthTag()]);
}

/** Tanda pengenal pengirim (VAPID). */
function cap(kunci, asal, situs) {
  const badan = `${b64(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))}.${b64(JSON.stringify({ aud: asal, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: situs }))}`;
  const tanda = crypto.sign('sha256', Buffer.from(badan), { key: kunciEC(Buffer.from(kunci.umum, 'base64url'), kunci.rahasia), dsaEncoding: 'ieee-p1363' });
  return `vapid t=${badan}.${b64(tanda)}, k=${kunci.umum}`;
}

const TEKS = {
  id: {
    kangen: [(k) => [`${k} nungguin kamu di lobi`, 'Tamu-tamu juga sudah kangen. Mampir sebentar, yuk!'], (k) => [`${k} duduk di depan pintu`, 'Sudah tiga hari dia menunggu Bos pulang.'], (k) => [`Kabar dari ${k}`, 'Hotelmu aman dan tamunya baik-baik. Mampir kapan saja, ya.']],
    kucing: 'Kucingmu',
    ajakan: (d) => ['Ada yang mengajak berteman', `${d} mau main ke hotelmu.`],
    ikan: (d) => ['Ada ikan buat kucingmu', `${d} menitipkan ikan. Ambil, yuk!`],
    tos: (d) => ['Ada tos buat kucingmu', `Kucing ${d} mampir dan mengajak tos.`],
    ultah: (k) => [`Hari ini ${k} ulang tahun!`, 'Kuenya sudah siap. Datang ke pestanya, yuk!'],
    surat: (j) => ['Ada surat dari Menara Meong', j],
  },
  en: {
    kangen: [(k) => [`${k} is waiting in the lobby`, 'The guests miss you too. Drop by for a bit!'], (k) => [`${k} is sitting by the door`, 'Three days of waiting for the boss to come home.'], (k) => [`News from ${k}`, 'Your hotel is safe and the guests are fine. Come back anytime.']],
    kucing: 'Your cat',
    ajakan: (d) => ['New friend request', `${d} wants to visit your hotel.`],
    ikan: (d) => ['Fish for your cat', `${d} left you a fish. Go get it!`],
    tos: (d) => ['A high five for your cat', `${d}'s cat came by for a high five.`],
    ultah: (k) => [`It's ${k}'s birthday today!`, 'The cake is ready. Come to the party!'],
    surat: (j) => ['A letter from Meong Tower', j],
  },
};

/** alat dari browser: { endpoint, keys: { p256dh, auth } }. Kosong kalau bentuknya salah. */
function periksa(alat) {
  try {
    const u = new URL(alat.endpoint);
    const { p256dh, auth } = alat.keys;
    if (u.protocol !== 'https:' || u.port || u.username || !LAYANAN.test(u.hostname) || alat.endpoint.length > 1000) return null;
    const titik = Buffer.from(p256dh, 'base64url');
    if (titik.length !== 65 || titik[0] !== 4 || Buffer.from(auth, 'base64url').length !== 16) return null;
    crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b64(titik.subarray(1, 33)), y: b64(titik.subarray(33)) } });
    return { endpoint: u.href, p256dh: b64(titik), auth: b64(Buffer.from(auth, 'base64url')) };
  } catch (e) { return null; }
}

function buat(redis, awalan = 'mm:', { ambil = (...x) => fetch(...x), situs = 'https://menara-kucing.vercel.app', jam = Date.now } = {}) {
  const kAlat = awalan + 'notif';
  const kKirim = awalan + 'notif:kirim';
  const kKunci = awalan + 'notif:kunci';
  const kKabar = (siapa) => awalan + 'kabar:' + siapa.toLowerCase(); // ajakan, ikan, dan tos terakhir untuk akun ini
  const kHari = (hari) => awalan + 'hari:' + hari;
  const hariIni = () => Math.floor((jam() + 7 * 36e5) / 864e5); // WIB
  const id = (endpoint) => crypto.createHash('sha256').update(endpoint).digest('hex').slice(0, 24);
  const isiHash = (x) => Object.fromEntries(Array.from({ length: (x || []).length / 2 }, (_, i) => [x[2 * i], x[2 * i + 1]]));
  const urai = (x) => { try { return JSON.parse(x) || null; } catch (e) { return null; } };
  const semua = async () => Object.entries(isiHash(await redis('HGETALL', kAlat))).map(([k, x]) => ({ ...urai(x), id: k })).filter((x) => x.endpoint);

  /** Kunci pengirim dibuat sekali lalu tetap: kalau berganti, semua pemain harus menyalakan notif lagi. */
  async function kunci() {
    let isi = urai(await redis('GET', kKunci));
    if (!isi) {
      const ecdh = crypto.createECDH('prime256v1');
      ecdh.generateKeys();
      await redis('SET', kKunci, JSON.stringify({ umum: b64(ecdh.getPublicKey()), rahasia: b64(Buffer.concat([Buffer.alloc(32), ecdh.getPrivateKey()]).subarray(-32)) }), 'NX');
      isi = urai(await redis('GET', kKunci));
    }
    return isi;
  }

  /** pesan = [{ alat, jenis, judul, isi }]. Perangkat yang sudah tidak menerima notif dihapus. Hasilnya jumlah yang terkirim. */
  async function kirim(pesan) {
    if (!pesan.length) return 0;
    const k = await kunci();
    const tanda = {};
    const mati = [];
    const jadi = {};
    const satu = async ({ alat, jenis, judul, isi }) => {
      try {
        const asal = new URL(alat.endpoint).origin;
        tanda[asal] = tanda[asal] || cap(k, asal, situs);
        const r = await ambil(alat.endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(NOTIF.tunggu),
          headers: { Authorization: tanda[asal], TTL: String(jenis === 'surat' ? 3 * 86400 : 12 * 3600), Topic: jenis, Urgency: 'normal', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream' },
          body: bungkus(JSON.stringify({ jenis, judul, isi }), alat.p256dh, alat.auth) });
        if (r.status === 404 || r.status === 410) mati.push(alat.id);
        else if (r.status >= 200 && r.status < 300) jadi[jenis] = (jadi[jenis] || 0) + 1;
        else console.error('notif', new URL(alat.endpoint).hostname, r.status);
      } catch (e) { console.error('notif', e.name); }
    };
    for (let i = 0; i < pesan.length; i += NOTIF.sekaligus) await Promise.all(pesan.slice(i, i + NOTIF.sekaligus).map(satu));
    const h = kHari(hariIni());
    await redis.banyak([...(mati.length ? [['HDEL', kAlat, ...mati], ['HDEL', kKirim, ...mati]] : []), ...Object.entries(jadi).map(([j, n]) => ['HINCRBY', h, 'nk-' + j, n]), ...(Object.keys(jadi).length ? [['EXPIRE', h, 100 * 86400]] : [])]);
    return Object.values(jadi).reduce((a, b) => a + b, 0);
  }

  return {
    kunci,
    banyak: () => redis('HLEN', kAlat),
    /** siapa = nickname kalau perangkatnya sedang masuk akun. Hasilnya false kalau isinya salah atau sudah penuh. */
    async pasang({ alat, jenis, bhs, kucing, ultah }, siapa) {
      const a = periksa(alat || {});
      if (!a) return false;
      const k = id(a.endpoint);
      if (!await redis('HGET', kAlat, k) && await redis('HLEN', kAlat) >= NOTIF.banyak) return false;
      const mau = jenis && typeof jenis === 'object' ? jenis : {};
      const u = ultah && typeof ultah === 'object' && nama(ultah.nama) && Number.isInteger(ultah.hari) ? { nama: nama(ultah.nama), hari: ultah.hari } : null;
      await redis('HSET', kAlat, k, JSON.stringify({ ...a, jenis: JENIS.filter((j) => mau[j] !== false), bhs: bhs === 'en' ? 'en' : 'id', kucing: nama(kucing), ultah: u, siapa: siapa ? siapa.toLowerCase() : '', main: jam() }));
      return true;
    },
    async lepas(endpoint) {
      if (typeof endpoint !== 'string' || endpoint.length > 1000) return;
      await redis.banyak([['HDEL', kAlat, id(endpoint)], ['HDEL', kKirim, id(endpoint)]]);
    },
    /** Akun dihapus atau passwordnya diganti: perangkatnya tidak lagi menerima kabar milik akun itu. */
    async lepasAkun(siapa) {
      const n = siapa.toLowerCase();
      const punya = (await semua()).filter((x) => x.siapa === n);
      await redis.banyak([...punya.map(({ id: k, ...x }) => ['HSET', kAlat, k, JSON.stringify({ ...x, siapa: '' })]), ['DEL', kKabar(n)]]);
    },
    async tekan(jenis) {
      if (!JENIS.includes(jenis)) return false;
      const h = kHari(hariIni());
      await redis.banyak([['HINCRBY', h, 'nt-' + jenis, 1], ['EXPIRE', h, 100 * 86400]]);
      return true;
    },
    /** Dicatat dulu, dikirim di jadwal berikutnya. apa = ajakan, ikan, atau tos. */
    kabari: (apa, dia, dari) => redis.banyak([['HSET', kKabar(dia), apa, JSON.stringify({ dari, at: jam() })], ['EXPIRE', kKabar(dia), NOTIF.kabar]]),
    /** kepada kosong = semua yang menyalakan notif surat. */
    async surat(judul, kepada) {
      const n = kepada ? kepada.toLowerCase() : '';
      const daftar = (await semua()).filter((x) => x.jenis.includes('surat') && (!n || x.siapa === n));
      return kirim(daftar.map((alat) => { const [j, isi] = TEKS[alat.bhs].surat(judul); return { alat, jenis: 'surat', judul: j, isi }; }));
    },

    /** Dipanggil dua kali sehari. waktu = siang atau sore; tiap waktu hanya jalan sekali walaupun alamatnya dibuka berkali-kali. */
    async jadwal(waktu) {
      const kini = jam();
      const hari = hariIni();
      if (await redis('SET', `${awalan}notif:jadwal:${hari}:${waktu}`, 1, 'NX', 'EX', 2 * 86400) !== 'OK') return { lewat: true };
      const daftar = await semua();
      if (!daftar.length) return { terkirim: 0 };
      const akun = [...new Set(daftar.map((x) => x.siapa).filter(Boolean))];
      const [riwayat, ...isi] = await redis.banyak([['HGETALL', kKirim], ...akun.flatMap((n) => [['HGETALL', kKabar(n)], ['HGETALL', awalan + 'teman:' + n], ['ZSCORE', awalan + 'aktif', n]])]);
      const lalu = isiHash(riwayat);
      const orang = Object.fromEntries(akun.map((n, i) => [n, { kabar: isiHash(isi[3 * i]), teman: isiHash(isi[3 * i + 1]), main: angka(isi[3 * i + 2]) }]));
      daftar.forEach((x) => { if (x.siapa) orang[x.siapa].main = Math.max(orang[x.siapa].main, x.main); }); // main di perangkat lain juga dihitung
      const pesan = [];
      const catatan = [];
      for (const alat of daftar) {
        const t = TEKS[alat.bhs];
        const aku = orang[alat.siapa];
        const main = aku ? aku.main : alat.main;
        const dulu = { hari: 0, tahap: 0, teman: 0, ...urai(lalu[alat.id]) };
        if (dulu.hari === hari || kini - main < NOTIF.diam) continue;
        if (main > angka(dulu.main)) dulu.tahap = 0; // sudah main lagi sejak dikabari
        let pilih = null;
        if (aku && alat.jenis.includes('teman')) {
          const baru = ['ajakan', 'ikan', 'tos'].map((apa) => ({ apa, ...urai(aku.kabar[apa]) }))
            .find((x) => x.dari && x.at > main && x.at > dulu.teman && aku.teman[x.dari.toLowerCase()] === (x.apa === 'ajakan' ? 'm' : 'y'));
          if (baru) { pilih = ['teman', t[baru.apa](baru.dari)]; dulu.teman = kini; }
        }
        if (!pilih && waktu === 'sore' && alat.ultah && alat.ultah.hari === hari && alat.jenis.includes('ultah')) pilih = ['ultah', t.ultah(alat.ultah.nama)];
        const tidak = (kini - main) / 36e5;
        const tahap = NOTIF.kangen.filter((x) => tidak >= x).length;
        if (!pilih && tahap > dulu.tahap && alat.jenis.includes('kangen')) pilih = ['kangen', t.kangen[tahap - 1](alat.kucing || t.kucing)];
        if (!pilih) continue;
        catatan.push(['HSET', kKirim, alat.id, JSON.stringify({ hari, tahap: Math.max(tahap, dulu.tahap), teman: dulu.teman, main })]);
        pesan.push({ alat, jenis: pilih[0], judul: pilih[1][0], isi: pilih[1][1] });
      }
      await redis.banyak(catatan); // dicatat sebelum dikirim: lebih baik terlewat satu daripada dikabari dua kali
      return { terkirim: await kirim(pesan) };
    },
  };
}

module.exports = { buat, bungkus, cap, periksa, JENIS, TEKS };
