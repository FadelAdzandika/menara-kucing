/*
 * Menara Meong: logika permainan murni (tanpa DOM).
 * - Semua keacakan lewat fungsi `rng()` yang disuntikkan, waktu nyata lewat `now` (ms).
 * - Aksi pemain mengembalikan { ok: true, ... } atau { ok: false, reason: '...' }.
 * - tick() mengembalikan daftar kejadian supaya UI bisa memberi umpan balik.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.Engine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // ---------------------------------------------------------------- Data

  const VERSION = 1;
  const MAX_FLOORS = 5;
  const MAX_QUEUE = 3;
  const PATIENCE = [90, 120]; // detik tamu biasa mau menunggu di lobi
  const FULL_PATIENCE = 1 / 3; // saat semua kamar terisi sabarnya berkurang lebih pelan: pemain memang tidak bisa apa-apa
  const MAX_ROOM_LEVEL = 5;
  const MAX_FACILITY_LEVEL = 3;
  const MAX_STAFF_LEVEL = 5;
  const START_COINS = 40;
  const MAX_COINS = 1e12;
  const OFFLINE_CAP = 4 * 3600; // detik
  const OFFLINE_EFFICIENCY = 0.15;
  const URGENT = 45; // di bawah ini kebutuhan muncul sebagai balon
  const WAGE_PERIOD = 60; // detik
  const REPAIR_TAPS = 3;
  const RIOT_TAPS = 5;
  const FIRST_EVENT_AT = 80; // detik, jadi menit pertama selalu tenang
  const NEEDS = ['makan', 'bersih', 'main'];
  const CARE_ALL_FLOOR = 4; // "Rawat semua" terbuka mulai lantai ini
  const CARE_ALL_MIN = 2; // jumlah kucing yang butuh supaya tombolnya muncul
  const CARE_ALL_WAIT = 30; // detik, supaya perawat dan groomer tetap berguna
  // Langkah panduan pemain baru. null = panduan selesai atau dilewati.
  // 'sambut' dan 'tutup' berupa kartu; sisanya menunjuk sesuatu di layar.
  const TOUR_STEPS = ['lihatKoin', 'lihatHati', 'lihatMisi', 'lihatLobi', 'lihatKamar'];
  const PLAY_STEPS = ['taruh', 'sifat', 'kamar', 'balon', 'rawat', 'mood', 'pulang', 'misi', 'upgrade', 'buku'];
  const GUIDE_STEPS = ['sambut', ...TOUR_STEPS, ...PLAY_STEPS, 'tutup'];
  // Langkah yang hanya dibaca: maju dengan guideNext(), bukan dengan aksi permainan.
  const READ_STEPS = ['sambut', ...TOUR_STEPS, 'sifat', 'balon', 'mood', 'buku', 'tutup'];

  // night = lebih sering datang malam hari
  // hearts = total hati agar jenis ini mulai datang; stay = lama menginap (detik); like = dekorasi kesukaan
  const CATS = [
    { id: 'oren', name: 'Oren', hearts: 0, pay: 20, stay: 24, weight: 10, like: 'tikar', blurb: 'Raja gang. Merasa hotel ini miliknya.' },
    { id: 'belang', name: 'Abu Belang', hearts: 8, pay: 30, stay: 30, weight: 9, like: 'garuk', blurb: 'Satpam pasar yang sedang ambil cuti.' },
    { id: 'kecap', name: 'Hitam Kecap', hearts: 32, pay: 46, stay: 36, weight: 8, like: 'ikan', night: true, blurb: 'Manis, pekat, hilang kalau lampu mati.' },
    { id: 'telon', name: 'Telon', hearts: 80, pay: 70, stay: 44, weight: 7, like: 'akuarium', blurb: 'Tiga warna, tiga pendapat, semua benar.' },
    { id: 'siam', name: 'Siam', hearts: 155, pay: 105, stay: 52, weight: 6, like: 'lukisan', blurb: 'Curhat dari check-in sampai check-out.' },
    { id: 'persia', name: 'Persia Pesek', hearts: 270, pay: 160, stay: 60, weight: 5, like: 'pelangi', blurb: 'Bulunya punya jadwal sendiri.' },
    { id: 'sphynx', name: 'Sphynx Kerupuk', hearts: 420, pay: 240, stay: 70, weight: 4, like: 'lampion', blurb: 'Tidak berbulu, jadi selalu bawa sweter.' },
    { id: 'astro', name: 'Astronot', hearts: 620, pay: 400, stay: 80, weight: 3, like: 'bintang', night: true, blurb: 'Pulang dari bulan, oleh-olehnya batu.' },
  ];

  // Tamu Cabang Pantai: hanya datang di sana, dan tercatat di halaman Album yang terpisah dari CATS.
  const BEACH_CATS = [
    { id: 'selancar', name: 'Selancar', pay: 180, stay: 44, weight: 14, like: 'tikar', blurb: 'Ombaknya kecil, gayanya setinggi atap.' },
    { id: 'pelampung', name: 'Pelampung', pay: 200, stay: 48, weight: 13, like: 'lampion', blurb: 'Takut air, tapi bahagia kalau kuahnya banyak.' },
    { id: 'turis', name: 'Turis', pay: 260, stay: 54, weight: 12, like: 'lukisan', blurb: 'Sudah foto 80 kali, semuanya swafoto.' },
    { id: 'penyelam', name: 'Penyelam', pay: 320, stay: 60, weight: 11, like: 'akuarium', blurb: 'Menyelam tiga detik, menagih tuna sejam.' },
  ];
  const SNOW_CATS = [
    { id: 'pemainski', name: 'Pemain Ski', pay: 300, stay: 50, weight: 14, like: 'garuk', blurb: 'Jago meluncur. Mengerem belum dipelajari.' },
    { id: 'pendaki', name: 'Pendaki', pay: 340, stay: 54, weight: 13, like: 'tikar', blurb: 'Ranselnya berisi camilan, dan camilan cadangan.' },
    { id: 'pemandian', name: 'Tukang Rendam', pay: 420, stay: 60, weight: 12, like: 'akuarium', blurb: 'Berendam sampai keriput, padahal berbulu.' },
    { id: 'selimut', name: 'Gulung Selimut', pay: 500, stay: 66, weight: 11, like: 'lampion', blurb: 'Belum pernah ada yang melihat kakinya.' },
  ];
  const ALL_CATS = CATS.concat(BEACH_CATS, SNOW_CATS);

  // Waktu hotel dihitung dari s.t, jadi ikut berhenti saat dijeda dan tidak menambah isi simpanan.
  const DAY_LENGTH = 360; // detik bermain untuk satu hari
  const OPENING_HOUR = 7; // jam saat hotel pertama kali buka
  const PHASES = [ // from = jam mulai; sebelum yang pertama masih malam
    { id: 'pagi', name: 'Pagi', from: 5 },
    { id: 'siang', name: 'Siang', from: 11 },
    { id: 'sore', name: 'Sore', from: 15 },
    { id: 'malam', name: 'Malam', from: 18.5 },
  ];
  const NIGHT_PULL = 2.5; // pengali peluang jenis kucing malam pada malam hari

  // Tema hari: berganti saat hotel buka. Urutannya tetap untuk semua pemain, jadi tidak perlu disimpan.
  // speed = pengali cepatnya kebutuhan turun, pay = pengali bayaran, guests = pengali cepatnya tamu datang.
  const THEME_FLOOR = 2; // tema mulai berlaku di lantai ini, dan mulai hari kedua
  const SULTAN_PULL = 4; // pengali peluang sifat Sultan di Hari Gajian
  const THEMES = {
    hujan: { name: 'Hari Hujan', short: 'Hujan', speed: { bersih: 1.4 }, pay: 1.15 },
    pasar: { name: 'Hari Pasar', short: 'Pasar', speed: {}, pay: 1, guests: 1.5 },
    purnama: { name: 'Bulan Purnama', short: 'Purnama', speed: { main: 1.4 }, pay: 1, nightPay: 1.3 },
    malas: { name: 'Hari Malas', short: 'Malas', speed: { makan: 0.65, bersih: 0.65, main: 0.65 }, pay: 1 },
    gajian: { name: 'Hari Gajian', short: 'Gajian', speed: {}, pay: 1 },
  };
  const THEME_IDS = Object.keys(THEMES);

  // Pesta: di hari tanpa tema (sekali tiap 6 hari) pemain memilih satu dari dua. Semuanya menguntungkan, jadi tidak ada pilihan salah.
  // tip = pengali tip perawatan, hearts = hati tambahan tiap tamu yang pulang membawa hati. Isian lain sama dengan tema.
  const FEST = { floor: 3, from: 6 };
  const FESTS = {
    piyama: { name: 'Pesta Piyama', short: 'Piyama', speed: { makan: 0.5, bersih: 0.5, main: 0.5 }, pay: 1.05 },
    ikan: { name: 'Pesta Ikan', short: 'Ikan', speed: {}, pay: 1.1, tip: 3 },
    dansa: { name: 'Pesta Dansa', short: 'Dansa', speed: { main: 1.25 }, pay: 1.25 },
    topeng: { name: 'Pesta Topeng', short: 'Topeng', speed: {}, pay: 1, guests: 1.25, hearts: 1 },
  };
  const FEST_IDS = Object.keys(FESTS);

  const SULTAN_LEVEL = 3;

  // Musim: berganti tiap beberapa hari dan menghias menara. Efeknya kecil, memakai isian yang sama dengan tema.
  const SEASON_DAYS = 5;
  const SEASONS = {
    kemarau: { name: 'Musim Kemarau', speed: { bersih: 0.85 }, pay: 1 },
    hujan: { name: 'Musim Hujan', speed: {}, pay: 1.05 },
    lebaran: { name: 'Lebaran Kucing', speed: {}, pay: 1.1 },
    tahunbaru: { name: 'Tahun Baru', speed: {}, pay: 1, guests: 1.15 },
  };
  const SEASON_IDS = Object.keys(SEASONS);

  // Foto kenangan: kamera muncul sebentar saat ada momen yang belum pernah difoto. find mengembalikan kamarnya.
  const SNAP = { floor: 2, first: 150, every: [60, 110], time: 10, hearts: 1 };
  const shown = (s) => s.rooms.filter((r) => isHome(r) && !isHidden(s, r.cat.type));
  const beside = (s, room, test) => shown(s).some((r) => r !== room && r.floor === room.floor && test(r.cat));
  // Kucing ketiduran: jenis yang sudah dikenal tertidur di tempat aneh di ruang fasilitas. Satu tap menyelimutinya.
  const NAP = { floor: 2, first: 60, every: [70, 120], time: 30, warm: 6, hearts: 1 }; // warm = detik tetap terlihat setelah diselimuti
  const NAPS = [
    { id: 'pot', floor: 1, name: 'Tanaman Baru' }, { id: 'laci', floor: 1, name: 'Laci Kunci' },
    { id: 'panci', floor: 2, name: 'Menu Hari Ini' }, { id: 'karung', floor: 2, name: 'Beras Berbulu' },
    { id: 'bak', floor: 3, name: 'Mandi Kering' }, { id: 'handuk', floor: 3, name: 'Handuk Nomor Tiga' },
    { id: 'bola', floor: 4, name: 'Bola yang Bernapas' }, { id: 'perosotan', floor: 4, name: 'Macet Total' },
    { id: 'timbangan', floor: 5, name: 'Berat Ideal' }, { id: 'tas', floor: 5, name: 'Tas Dokter' },
  ];

  // Kucing tetangga: lewat sekali sehari. Setelah cukup sering disapa dia menetap dan membawa hadiah tiap pagi.
  const NEIGHBOR = { name: 'Pak Kumis', from: 2, at: 25, time: 45, bye: 5, friends: 6, hearts: 1, gift: 1, gifts: 6 }; // from = hari, at = detik setelah buka, gift = kali bayaran rata-rata

  // Mimpi: gelembung di atas kucing yang tidur. Satu tap mengintip mimpinya.
  // Ulang tahun langganan: kuenya ada di kamar selama dia menginap. Terlewat tidak apa-apa. rest = hari sampai langganan yang sama bisa berulang tahun lagi.
  const BDAY = { floor: 2, first: 150, every: [420, 780], stay: 22, hearts: 5, rest: 4 };
  // Dinding foto: hasil Studio foto yang dipajang. Yang disimpan hanya pilihannya, gambarnya disusun ulang. latar dan poses sama dengan PHOTO di ui.js.
  const WALL = { max: 6, latar: ['lobi', 'pantai', 'salju', 'bintang', 'sakura', 'konser'], poses: 4 };
  const DREAM = { floor: 2, first: 100, every: [55, 95], time: 16, hearts: 1 };
  const DREAMS = [
    { id: 'ikan', name: 'Terbang Naik Ikan' }, { id: 'kardus', name: 'Raja Kardus' }, { id: 'bulan', name: 'Memancing Bulan' },
    { id: 'mochi', name: 'Awan Mochi' }, { id: 'konser', name: 'Konser Besar' }, { id: 'perahu', name: 'Berlayar di Sup' },
    { id: 'bola', name: 'Dunia Benang' }, { id: 'super', name: 'Pahlawan Selimut' }, { id: 'taman', name: 'Kebun Ikan' },
    { id: 'kecil', name: 'Hotel Mungil' },
  ];

  const NEWS = 11; // naikkan satu setiap ada isi "Yang baru" di ui.js; pemain lama melihatnya sekali setelah pembaruan

  // Pelangi: muncul saat hujan reda, sekali tiap Hari Hujan. Di gunung yang turun salju, jadi tidak ada pelangi.
  const RAINBOW = { from: 14, to: 18.5, hearts: 2, coins: 1 }; // jam, dan coins = kali bayaran rata-rata

  // Stempel harian: sekali tiap hari sungguhan (bukan hari hotel). Hari yang terlewat tidak menghanguskan apa pun.
  // Kotak ketujuh menutup satu kartu; beberapa kartu pertama juga membuka baju (angka kelima di PET_LOOK.baju).
  const STAMP = { floor: 2, coins: [1, 1.5, 2, 2.5, 3, 4, 8], hearts: [1, 1, 2, 2, 3, 3, 8] }; // coins = kali bayaran rata-rata

  // Teman untuk Kucingku: kucing kedua yang jalan bersama, dan tingkah berdua yang bisa dikumpulkan.
  const PAL = { level: 8, hearts: 1, act: 12 }; // hearts = tambahan elusan harian, act = detik tiap tingkah
  const ANTICS = [
    { id: 'jilat', name: 'Salon Dadakan' }, { id: 'kejar', name: 'Lomba Lari' }, { id: 'tumpuk', name: 'Tidur Bertumpuk' },
    { id: 'rebutan', name: 'Rebutan Ikan' }, { id: 'kardus', name: 'Satu Kardus Berdua' },
  ];

  // Bintang jatuh: tiap malam kedua, menunggu di depan hotel sampai pagi. Satu permintaan, dan besoknya terkabul.
  const STAR = { floor: 3, every: 2 };
  const WISHES = { // coins = kali bayaran rata-rata
    ikan: { name: 'Ikan yang banyak', coins: 3, hearts: 1 }, peluk: { name: 'Dielus sepanjang hari', coins: 0.5, hearts: 5 }, kejutan: { name: 'Kejutan saja', coins: 1.5, hearts: 3 },
  };
  const RASI = [
    { id: 'ikan', name: 'Rasi Ikan Goreng' }, { id: 'kardus', name: 'Rasi Kardus Besar' }, { id: 'bantal', name: 'Rasi Bantal' }, { id: 'tapak', name: 'Rasi Tapak' },
    { id: 'benang', name: 'Rasi Bola Benang' }, { id: 'kumis', name: 'Rasi Kumis Panjang' }, { id: 'tikus', name: 'Rasi Tikus Kecil' }, { id: 'mangkuk', name: 'Rasi Mangkuk Penuh' },
  ];

  // Level pemilik hotel. XP dihitung dari catatan yang sudah ada (xpOf), jadi simpanan lama langsung mendapat level yang pantas.
  const LEVEL = { max: 50, step: 20, grow: 45, coins: 20 }; // XP ke level berikutnya = step + grow x level; hadiah = coins x level
  const TITLES = [
    { from: 1, name: 'Penjaga Kardus' }, { from: 5, name: 'Pengurus Kamar' }, { from: 10, name: 'Manajer Meong' },
    { from: 18, name: 'Juragan Kucing' }, { from: 30, name: 'Legenda Meong' },
  ];

  // Drama: dua langganan akrab punya cerita bersambung. Adegan terakhir ditutup dengan satu dari dua pilihan.
  const DRAMA = { floor: 3, bond: 2, every: 2, scenes: 3, hearts: 3 }; // every = jarak hari antaradegan
  const DRAMAS = [
    { id: 'ikan', name: 'Ikan di Depan Pintu' }, { id: 'bantal', name: 'Perang Bantal' }, { id: 'surat', name: 'Surat Tanpa Nama' },
    { id: 'jendela', name: 'Rebutan Jendela' }, { id: 'nyanyi', name: 'Duet Tengah Malam' }, { id: 'kotak', name: 'Kardus Keramat' },
  ];

  // Minigame (aturannya di js/games.js): bebas dimainkan, tapi hanya beberapa pertama tiap hari yang dibayar.
  // coins dan max = kali bayaran rata-rata; target = nilai yang membayar dua kali coins.
  const GAME = { paid: 3, hearts: 1, coins: 0.5, max: 1.5, tip: 0.04, tips: 10 }; // tip = nilai satu koin yang tertangkap di Tangkap Ikan, paling banyak tips keping
  const GAMES = [
    { id: 'menara', name: 'Menara Kucing', how: 'Tumpuk kucing tidur setinggi mungkin', unit: 'tingkat', target: 12 },
    { id: 'ikan', name: 'Tangkap Ikan', how: 'Tadah ikan dan koin, hindari bomnya', unit: 'poin', target: 75 },
    { id: 'lift', name: 'Siapa yang Kentut?', how: 'Cari pelakunya sebelum lift terbuka', unit: 'pelaku', target: 12 },
    { id: 'umpet', name: 'Petak Umpet', how: 'Cari kucing dari ekor dan telinganya', unit: 'kucing', target: 35 },
    { id: 'cuci', name: 'Cuci Kucing', how: 'Gosok, bilas, lalu lap sampai kinclong', unit: 'kucing', target: 16 },
    { id: 'seluncur', name: 'Kucing Seluncur', how: 'Meluncur sejauh mungkin, ambil ikannya', unit: 'poin', target: 100 },
    { id: 'kandang', name: 'Kucing Sekandang', how: 'Kumpulkan kucing yang sama', unit: 'poin', target: 24 },
    { id: 'capit', name: 'Mesin Capit', how: 'Jepit boneka pakai capit kaki kucing', unit: 'poin', target: 20 },
    { id: 'pulang', name: 'Pulang ke Kandang', how: 'Antar kucing pulang, hindari rintangan', unit: 'poin', target: 30 },
    { id: 'trampolin', name: 'Trampolin Kucing', how: 'Pantulkan kucing yang jatuh', unit: 'poin', target: 60 },
  ];
  const DOLLS = [ // boneka Mesin Capit; id sama dengan DOLLS di games.js
    { id: 'sarden', name: 'Ikan sarden' }, { id: 'tikus', name: 'Tikus kain' }, { id: 'onigiri', name: 'Onigiri kucing' }, { id: 'benang', name: 'Bola benang' },
    { id: 'kepiting', name: 'Kepiting' }, { id: 'salju', name: 'Boneka salju' }, { id: 'kerang', name: 'Kerang' }, { id: 'cupcake', name: 'Cupcake' },
    { id: 'roket', name: 'Roket' }, { id: 'hantu', name: 'Hantu kecil' }, { id: 'kaktus', name: 'Kaktus' }, { id: 'emas', name: 'Kucing emas' },
  ];

  // Kucing milik pemain: tinggal di hotel, jalan-jalan antarlantai, dan dielus sekali sehari untuk hati.
  const PET = { floor: 2, hearts: 2, letters: 12, stroll: 24 }; // stroll = detik di satu lantai
  const PET_LOOK = { // [id, nama, warna petak, level terbukanya, atau kartu stempel ke berapa]
    bentuk: { name: 'Bentuk', list: [['bulat', 'Bulat'], ['lancip', 'Langsing'], ['lebat', 'Lebat'], ['lipat', 'Kuping lipat']] },
    warna: { name: 'Warna', list: [['oranye', 'Oranye', '#ffad45'], ['putih', 'Putih', '#fff6df'], ['abu', 'Abu', '#9aa3b5'], ['hitam', 'Hitam', '#3c3a4f'], ['cokelat', 'Cokelat', '#a9704a'], ['krem', 'Krem', '#f1d3a0'], ['biru', 'Biru', '#86b8dc'], ['pink', 'Pink', '#f5a9bd']] },
    corak: { name: 'Corak', list: [['polos', 'Polos'], ['loreng', 'Loreng'], ['bercak', 'Bercak'], ['sepatu', 'Kaus kaki'], ['topeng', 'Topeng']] },
    kalung: { name: 'Kalung', list: [['merah', 'Merah'], ['kuning', 'Kuning'], ['hijau', 'Hijau'], ['pita', 'Pita'], ['syal', 'Syal']] },
    baju: { name: 'Baju', list: [['polos', 'Tanpa baju'], ['pita', 'Pita besar', '', 2], ['topi', 'Topi jerami', '', 3], ['kacamata', 'Kacamata', '', 4], ['jashujan', 'Jas hujan', '', 6], ['koki', 'Topi koki', '', 8],
      ['sweter', 'Sweter', '', 10], ['bajak', 'Bajak laut', '', 12], ['sayap', 'Sayap', '', 15], ['jas', 'Jas pesta', '', 18], ['helm', 'Astronot', '', 22], ['jubah', 'Jubah', '', 26], ['mahkota', 'Raja', '', 30],
      ['piyama', 'Piyama', '', 0, 1], ['lebah', 'Lebah', '', 0, 2], ['dino', 'Dino', '', 0, 3], ['hiu', 'Hiu', '', 0, 4],
      ['fotografer', 'Fotografer', '', 0, 0, 'foto'], ['turis', 'Turis', '', 0, 0, 'pos'], ['bebek', 'Bebek', '', 0, 0, 'pantai'], ['detektif', 'Detektif', '', 0, 0, 'misterius'],
      ['awan', 'Awan', '', 0, 0, 'mimpi'], ['penyihir', 'Penyihir', '', 0, 0, 'rasi'], ['kembang', 'Kembang Api', '', 0, 0, '', 'Tahun Baru']] }, // isian ketujuh: nama acara yang memberikannya
  };
  const PET_PARTS = Object.keys(PET_LOOK);
  const HOTEL_LETTERS = 16;

  // Kucing cilik: kadang tamu membawa anaknya. Tap sekali untuk melihat tingkahnya.
  const KID = { floor: 3, chance: 0.18, hearts: 1 };
  const TRICKS = ['guling', 'kejar', 'jatuh'];

  const MOMENTS = [
    { id: 'mager', name: 'Tidur Siang Abadi', how: 'Tamu Mager sedang menginap', find: (s) => shown(s).find((r) => r.cat.trait === 'mager') },
    { id: 'kenyang', name: 'Perut Bulat', how: 'Tamu Rakus yang kenyang', find: (s) => shown(s).find((r) => r.cat.trait === 'rakus' && r.cat.needs.makan > 80) },
    { id: 'tersangka', name: 'Tersangka Utama', how: 'Barbar di kamar yang rusak', find: (s) => shown(s).find((r) => r.cat.trait === 'barbar' && r.broken) },
    { id: 'gemetar', name: 'Gemetar Berjamaah', how: 'Penakut di sebelah Barbar', find: (s) => shown(s).find((r) => r.cat.trait === 'penakut' && barbarNextDoor(s, r)) },
    { id: 'jatuhmiskin', name: 'Sultan Jatuh Miskin', how: 'Sultan di kamar di bawah Lv ' + SULTAN_LEVEL, find: (s) => shown(s).find((r) => r.cat.trait === 'sultan' && r.level < SULTAN_LEVEL) },
    { id: 'kembar', name: 'Cermin Hidup', how: 'Dua kucing sejenis bersebelahan', find: (s) => shown(s).find((r) => beside(s, r, (c) => c.type === r.cat.type)) },
    { id: 'sahabat', name: 'Senyum Langganan', how: 'Langganan setingkat Sahabat yang bahagia', find: (s) => shown(s).find((r) => { const f = regularOf(s, r.cat); return f && bondOf(f).level >= 3 && moodFace(r.cat.mood) === 'happy'; }) },
    { id: 'istimewa', name: 'Tertangkap Kamera', how: 'Kucing misterius yang sudah dikenal', find: (s) => shown(s).find((r) => secretType(r.cat.type)) },
    { id: 'basah', name: 'Basah Kuyup', how: 'Seekor tamu di Hari Hujan', find: (s) => (themeId(s) === 'hujan' ? shown(s).find((r) => r.cat.needs.bersih < 70) : null) },
    { id: 'melolong', name: 'Konser Tengah Malam', how: 'Malam hari saat Bulan Purnama', find: (s) => (themeId(s) === 'purnama' && isNight(s) ? shown(s)[0] : null) },
    { id: 'rebah', name: 'Rapat Bantal', how: 'Dua tamu selantai di Hari Malas', find: (s) => (themeId(s) === 'malas' ? shown(s).find((r) => beside(s, r, () => true)) : null) },
    { id: 'tenar', name: 'Artis Dadakan', how: 'Saat hotel sedang viral', find: (s) => (isViral(s) ? shown(s)[0] : null) },
  ];

  // Kartu pos: langganan yang sudah akrab sesekali liburan sendiri, lalu besok paginya kartu posnya menunggu dibuka.
  // Pemain tidak mengatur apa pun, dan kartu yang belum dibuka tidak pernah hilang.
  const TRIP = { floor: 3, bond: 2, every: 2, coins: 1.5, hearts: 2 }; // every = jarak hari, coins = kali bayaran rata-rata
  const PLACES = { pantai: 'Pantai', gunung: 'Gunung', malam: 'Pasar Malam', bulan: 'Bulan' };
  const POSTCARDS = Object.keys(PLACES).flatMap((place) => [1, 2, 3].map((n) => ({ id: place + n, place })));

  // Ulasan di buku tamu. Hanya hiburan: bintangnya tidak mengubah bayaran.
  const REVIEW = { chance: 0.3, keep: 20 }; // peluang tamu menulis, dan jumlah ulasan yang disimpan
  const REVIEW_TOPICS = ['bahagia', 'lumayan', 'suka', 'kardus', 'mewah', 'tetangga', 'langganan', 'rusak', 'sempit', 'makan', 'bersih', 'main',
    'hujan', 'pasar', 'purnama', 'malas', 'gajian'];
  const STARS = { happy: 5, ok: 4, meh: 2, sad: 1 };

  const TRAITS = {
    rakus: { name: 'Rakus', desc: 'Cepat lapar, tapi bayar 25% lebih.', pay: 1.25, need: 'makan', speed: 1.7 },
    mager: { name: 'Mager', desc: 'Jarang minta main. Tamu paling santai.', pay: 1, need: 'main', speed: 0.35 },
    barbar: { name: 'Barbar', desc: 'Kadang merusak kamar. Bayar 15% lebih.', pay: 1.15 },
    sultan: { name: 'Sultan', desc: 'Bayar 60% lebih, ngambek kalau kamar di bawah Lv 3.', pay: 1.6 },
    penakut: { name: 'Penakut', desc: 'Mood turun kalau kamar sebelah berisi Barbar.', pay: 1 },
  };
  const TRAIT_IDS = Object.keys(TRAITS);

  const CAT_NAMES = [
    'Mochi', 'Cimol', 'Bakso', 'Tahu', 'Tempe', 'Onde', 'Klepon', 'Cilok', 'Gembul', 'Ucok', 'Jaka', 'Sari',
    'Bolu', 'Kopi', 'Susu', 'Pempek', 'Rendang', 'Siomay', 'Lemper', 'Nastar', 'Dodol', 'Kerak', 'Bejo', 'Ningsih',
    'Ubi', 'Keju', 'Gemoy', 'Cireng', 'Bakwan', 'Serabi', 'Kencur', 'Timun', 'Molen', 'Donat', 'Combro', 'Wajik', 'Pisang', 'Markisa',
    'Getuk', 'Lupis', 'Cenil', 'Risol', 'Perkedel', 'Lumpia', 'Martabak', 'Rengginang',
  ];

  // Langganan: tamu yang identitasnya tetap dan datang lagi. visits = jumlah pulang bahagia sejak kenal.
  const MAX_REGULARS = 8;
  const REGULAR = {
    floor: 2, // langganan pertama baru mungkin muncul mulai lantai ini
    calm: 30, // dan setelah sekian detik tanpa kabar besar (lantai, staf, kartu pelajaran). Harus di atas TIP_GAP.
    first: 0.5, // peluang tiap tamu bahagia menjadi langganan pertama
    chance: 0.12, // peluang untuk langganan berikutnya
    sameKind: 0.25, // pengali peluang kalau sudah punya langganan sejenis, supaya koleksinya beragam
    back: 0.25, // peluang tamu yang datang adalah langganan
  };
  // Indeks + 1 = tingkat. visits = kunjungan bahagia yang dibutuhkan, pay = tambahan bayaran.
  const BONDS = [
    { name: 'Kenalan', visits: 0, pay: 0.05 },
    { name: 'Akrab', visits: 2, pay: 0.1 },
    { name: 'Sahabat', visits: 4, pay: 0.15 },
    { name: 'Keluarga', visits: 8, pay: 0.2 },
    { name: 'Belahan Jiwa', visits: 12, pay: 0.25 },
  ];

  // Kucing misterius: datang satu per satu sesuai urutan, paling banyak sekali sehari, dan hanya pada jamnya.
  // Selama belum dikenal dia tampil sebagai bayangan. Setelah dikenal dia jadi langganan istimewa di luar MAX_REGULARS.
  // from sampai to = jam datang (boleh melewati tengah malam); when = petunjuk waktunya.
  const SECRET = {
    floor: 3, // mulai datang di lantai ini
    visits: 3, // kunjungan bahagia sampai identitasnya terbuka; tiap kunjungan memberi satu petunjuk
    patience: 150, // lebih sabar dari tamu biasa, supaya masih sempat menunggu kamar kosong
    name: '???',
  };
  const SECRETS = [
    { id: 'kunang', name: 'Kunang', trait: 'mager', pay: 120, stay: 40, like: 'lampion', from: 18.5, to: 5, when: 'malam hari' },
    { id: 'kardus', name: 'Kapten Kardus', trait: 'rakus', pay: 130, stay: 40, like: 'tikar', from: 11, to: 15, when: 'siang hari' },
    { id: 'payung', name: 'Nyonya Payung', trait: 'sultan', pay: 140, stay: 40, like: 'tanaman', from: 15, to: 18.5, when: 'sore hari' },
    { id: 'hantu', name: 'Hantu Magang', trait: 'penakut', pay: 180, stay: 40, like: 'lukisan', from: 22, to: 2, when: 'sekitar tengah malam' },
  ];

  // Stiker: penghargaan yang ditempel di Album. when hanya membaca state; s.today berisi catatan hari ini.
  // rare = rahasia, syaratnya baru terlihat setelah didapat.
  const homes = (s) => s.rooms.filter(isHome).map((r) => r.cat);
  const STICKERS = [
    { id: 'pertama', name: 'Tamu Pertama', how: 'Satu tamu pulang', when: (s) => s.stats.served >= 1 },
    { id: 'rajin', name: 'Tangan Sibuk', how: '50 kali merawat', when: (s) => s.stats.cared >= 50 },
    { id: 'seratus', name: 'Seratus Bantal', how: '100 tamu pulang', when: (s) => s.stats.served >= 100 },
    { id: 'begadang', name: 'Begadang', how: '10 tamu pulang dalam satu malam', when: (s) => s.today.night >= 10 },
    { id: 'raja', name: 'Kamar Raja', how: 'Satu kamar level tertinggi', when: (s) => maxRoomLevel(s) >= MAX_ROOM_LEVEL },
    { id: 'puncak', name: 'Puncak Menara', how: 'Bangun semua lantai', when: (s) => grown(s) >= MAX_FLOORS },
    { id: 'dekor', name: 'Tukang Dekor', how: 'Punya 5 dekorasi', when: (s) => s.owned.length >= 5 },
    { id: 'kolektor', name: 'Kolektor Kumis', how: 'Album jenis lengkap', when: (s) => albumCount(s) >= CATS.length },
    { id: 'geng', name: 'Geng Setia', how: '3 langganan setingkat Sahabat', when: (s) => s.regulars.filter((r) => bondOf(r).level >= 3).length >= 3 },
    { id: 'jiwa', name: 'Dua Hati', how: 'Satu Belahan Jiwa', when: (s) => topBond(s) >= BONDS.length },
    { id: 'detektif', name: 'Detektif Kumis', how: 'Buka satu identitas misterius', when: (s) => secretFriends(s).length >= 1 },
    { id: 'terang', name: 'Tidak Ada Rahasia', how: 'Kenali semua kucing misterius', when: (s) => !nextSecret(s) },
    { id: 'payung', name: 'Payung Kolektif', how: 'Hari Hujan: 8 tamu pulang, semuanya bahagia', when: (s) => themeId(s) === 'hujan' && s.today.happy >= 8 && s.today.happy === s.today.served },
    { id: 'pasar', name: 'Pasar Tumpah', how: 'Hari Pasar: 25 tamu pulang', when: (s) => themeId(s) === 'pasar' && s.today.served >= 25 },
    { id: 'lolong', name: 'Melolong Bersama', how: 'Bulan Purnama: 3 kucing malam menginap bersamaan', when: (s) => themeId(s) === 'purnama' && homes(s).filter((c) => catType(c.type).night).length >= 3 },
    { id: 'rebahan', name: 'Rebahan Massal', how: 'Hari Malas: 6 kamar terisi bersamaan', when: (s) => themeId(s) === 'malas' && homes(s).length >= 6 },
    { id: 'sultan', name: 'Arisan Sultan', how: 'Hari Gajian: 3 Sultan menginap bersamaan', when: (s) => themeId(s) === 'gajian' && homes(s).filter((c) => c.trait === 'sultan').length >= 3 },
    { id: 'kinclong', name: 'Kinclong', how: 'Lulus inspeksi dengan nilai 90%', when: (s) => s.today.inspect >= 90 },
    { id: 'rusak', rare: true, name: 'Bukan Salah Saya', how: '3 kamar rusak bersamaan', when: (s) => s.rooms.filter((r) => r.broken).length >= 3 },
    { id: 'comblang', rare: true, name: 'Mak Comblang', how: 'Penakut pulang bahagia di sebelah Barbar', when: (s) => s.today.pair > 0 },
    { id: 'tolak', rare: true, name: 'Hotel Pilih-Pilih', how: 'Menolak 10 tamu dalam sehari', when: (s) => s.today.rejected >= 10 },
    { id: 'dompet', rare: true, name: 'Dompet Berdebu', how: 'Sisa paling banyak 10 koin di lantai 3 ke atas', when: (s) => grown(s) >= 3 && s.coins <= 10 },
    { id: 'kembar', rare: true, name: 'Fotokopi', how: '4 kucing sejenis menginap bersamaan', when: (s) => CATS.some((c) => homes(s).filter((x) => x.type === c.id).length >= 4) },
    { id: 'ngambek', rare: true, name: 'Pintu Dibanting', how: 'Seekor tamu pulang ngambek', when: (s) => s.today.sad > 0 },
  ];
  // Hiasan menara yang terbuka dari jumlah stiker.
  const ORNAMENTS = [
    { id: 'bendera', name: 'Bendera Warna-warni', at: 6 },
    { id: 'kincir', name: 'Kincir Ikan', at: 12 },
    { id: 'balon', name: 'Balon Udara', at: 18 },
    { id: 'patung', name: 'Patung Kucing Emas', at: 24 },
  ];
  const TODAY = ['served', 'happy', 'sad', 'night', 'rejected', 'inspect', 'pair'];
  const newToday = (day) => ({ day, ...Object.fromEntries(TODAY.map((k) => [k, 0])) });

  // Dekorasi: beli sekali, lalu bisa dipasang di semua kamar. Satu barang per slot.
  const DECOR_FLOOR = 3; // "Hias kamar" terbuka setelah staf pertama direkrut, atau paling lambat di lantai ini
  const DECOR_MOOD = 2; // tambahan mood tiap dekorasi yang terpasang
  const LIKE_MOOD = 8; // tambahan mood kalau dekorasinya kesukaan tamu di kamar itu
  const SLOTS = { lantai: 'Lantai', dinding: 'Dinding', pojok: 'Pojok' };
  const SLOT_IDS = Object.keys(SLOTS);
  const DECOR = [
    { id: 'tikar', slot: 'lantai', name: 'Tikar Pandan', cost: 150, hearts: 0 },
    { id: 'ikan', slot: 'lantai', name: 'Karpet Ikan', cost: 700, hearts: 0 },
    { id: 'pelangi', slot: 'lantai', name: 'Karpet Pelangi', cost: 5000, hearts: 220 },
    { id: 'lampion', slot: 'dinding', name: 'Lampion', cost: 300, hearts: 0 },
    { id: 'lukisan', slot: 'dinding', name: 'Lukisan Ikan', cost: 1500, hearts: 0 },
    { id: 'bintang', slot: 'dinding', name: 'Jendela Bintang', cost: 9000, hearts: 450 },
    { id: 'tanaman', slot: 'pojok', name: 'Tanaman', cost: 200, hearts: 0 },
    { id: 'garuk', slot: 'pojok', name: 'Tiang Garuk', cost: 450, hearts: 0 },
    { id: 'akuarium', slot: 'pojok', name: 'Akuarium', cost: 2800, hearts: 100 },
    // box = tidak dijual, hanya dari kotak kejutan
    { id: 'awan', slot: 'lantai', name: 'Karpet Awan', box: true, hearts: 0 },
    { id: 'jam', slot: 'dinding', name: 'Jam Kucing', box: true, hearts: 0 },
    { id: 'jamur', slot: 'pojok', name: 'Lampu Jamur', box: true, hearts: 0 },
  ];

  // Cat dinding murni hiasan: tidak mengubah mood maupun bayaran, jadi tidak ada pilihan yang salah.
  const PAINTS = [
    { id: 'langit', name: 'Biru Langit', cost: 300 },
    { id: 'sakura', name: 'Merah Muda', cost: 800 },
    { id: 'telur', name: 'Kuning Telur', cost: 1800 },
    { id: 'malam', name: 'Malam Bintang', box: true },
    { id: 'hutan', name: 'Hutan Pagi', box: true },
  ];

  // Kotak kejutan: satu tiap hari, menunggu sampai dibuka. chance = peluang berisi barang, dry = paling lama sekian kotak tanpa barang.
  const BOX = { chance: 0.35, dry: 3, coins: 1.5, hearts: 2 };

  // Indeks = level kamar
  const ROOM_LEVELS = [
    null,
    { name: 'Kardus Mi', pay: 1, cost: 0 },
    { name: 'Bantal Empuk', pay: 1.25, cost: 80 },
    { name: 'Kasur Kapuk', pay: 1.55, cost: 240 },
    { name: 'Sofa Beludru', pay: 1.9, cost: 640 },
    { name: 'Ranjang Sultan', pay: 2.3, cost: 1600 },
  ];
  const ROOM_FLOOR_FACTOR = [0, 1, 1.5, 2.5, 4, 6];

  // Indeks = nomor lantai
  const FLOORS = [
    null,
    { facility: null, name: 'Resepsionis', cost: 0, hearts: 0 },
    { facility: 'dapur', name: 'Dapur', cost: 380, hearts: 14 },
    { facility: 'salon', name: 'Salon', cost: 1800, hearts: 70 },
    { facility: 'mainan', name: 'Ruang Main', cost: 5500, hearts: 170 },
    { facility: 'klinik', name: 'Klinik Sultan', cost: 13500, hearts: 320 },
  ];

  // Cabang Pantai: hotel kedua. Fasilitasnya memakai aturan yang sama, hanya nama dan ruangannya berbeda.
  const BEACH_FLOORS = [
    null,
    { facility: null, name: 'Lobi Pantai', cost: 0, hearts: 0 },
    { facility: 'dapur', name: 'Warung Kelapa', cost: 9000, hearts: 0 },
    { facility: 'mainan', name: 'Kolam Kecil', cost: 24000, hearts: 0 },
  ];
  const SNOW_FLOORS = [
    null,
    { facility: null, name: 'Lobi Perapian', cost: 0, hearts: 0 },
    { facility: 'dapur', name: 'Dapur Sup', cost: 24000, hearts: 0 },
    { facility: 'salon', name: 'Pemandian Air Panas', cost: 52000, hearts: 0 },
  ];
  // Titipan ombak: harta yang terdampar di pasir. coins = kali bayaran rata-rata. Terlewat tidak apa-apa.
  const WAVE = { first: 15, every: [60, 110], time: 45, coins: 0.7, hearts: 1 };
  const FINDS = [
    { id: 'kerang', name: 'Kerang Cerewet' }, { id: 'botol', name: 'Surat dalam Botol' }, { id: 'bintang', name: 'Bintang Kesiangan' },
    { id: 'bebek', name: 'Bebek Pelaut' }, { id: 'sandal', name: 'Sandal Sebelah' }, { id: 'mutiara', name: 'Mutiara Pemalu' },
  ];

  const SNOW_FINDS = [
    { id: 'jamur', name: 'Jamur Bertopi' }, { id: 'pinus', name: 'Pinus Bersisik' }, { id: 'sarung', name: 'Sarung Tangan Sebelah' },
    { id: 'kristal', name: 'Kristal Es' }, { id: 'lonceng', name: 'Lonceng Kecil' }, { id: 'boneka', name: 'Boneka Salju Mini' },
  ];
  /**
   * Cabang hotel, sesuai urutan terbukanya. Syaratnya lantai Hotel Kota, lantai cabang sebelumnya (after), dan hati (tidak dipotong),
   * lalu dibayar koin sekali. factor = pengali harga kamar per lantai; save = kuncinya di simpanan.
   */
  const BRANCHES = {
    pantai: { name: 'Cabang Pantai', from: 5, hearts: 400, cost: 20000, floors: BEACH_FLOORS, factor: [0, 4, 5, 6], cats: BEACH_CATS, finds: FINDS, save: 'beach' },
    gunung: { name: 'Cabang Gunung', from: 5, after: { id: 'pantai', floors: 3 }, hearts: 900, cost: 60000, floors: SNOW_FLOORS, factor: [0, 7, 9, 11], cats: SNOW_CATS, finds: SNOW_FINDS, save: 'snow' },
  };
  const BRANCH_IDS = Object.keys(BRANCHES);
  /** Penjaga cabang: dibayar sekali tiap hotel. Selama hotel itu ditinggal, celengannya terisi rate kali lebih cepat dan muat sampai cap detik. */
  const GUARD = { rate: 2, cap: 8 * 3600, cost: { kota: 40000, pantai: 30000, gunung: 60000 } };
  const PLACE_IDS = ['kota', ...BRANCH_IDS];

  // slow = pengurangan laju turunnya kebutuhan, per level
  const FACILITIES = {
    dapur: { name: 'Dapur', need: 'makan', slow: [0, 0.25, 0.38, 0.5], cost: [0, 0, 500, 1800] },
    salon: { name: 'Salon', need: 'bersih', slow: [0, 0.25, 0.38, 0.5], cost: [0, 0, 1600, 5000] },
    mainan: { name: 'Ruang Main', need: 'main', slow: [0, 0.25, 0.38, 0.5], cost: [0, 0, 5000, 14000] },
    klinik: { name: 'Klinik Sultan', mood: [0, 8, 12, 16], pay: [0, 0.1, 0.15, 0.2], cost: [0, 0, 14000, 32000] },
  };

  const STAFF = {
    perawat: { name: 'Perawat', job: 'Memberi makan kucing yang mulai lapar.', need: 'makan', floor: 2, cost: 260, wage: 14 },
    groomer: { name: 'Groomer', job: 'Memandikan kucing yang mulai kusam.', need: 'bersih', floor: 2, cost: 600, wage: 18 },
    teknisi: { name: 'Teknisi', job: 'Memperbaiki kamar rusak.', need: null, floor: 3, cost: 1200, wage: 24 },
  };
  const STAFF_IDS = Object.keys(STAFF);
  const STAFF_INTERVAL = [0, 6, 4.5, 3.4, 2.5, 1.8]; // detik per pekerjaan

  const NEED_DECAY = { makan: 1.7, bersih: 1.3, main: 1.5 }; // poin per detik

  const EVENT_NAMES = ['kabur', 'viral', 'rusuh', 'inspektur'];
  const EVENT_TIME = { kabur: 35, viral: 45, rusuh: 25, inspektur: 15 };
  const VIRAL_PAY = 1.5;
  const VIRAL_SPEED = 2; // kali kedatangan tamu
  const EVENT_HEARTS = 2; // hadiah menemukan yang kabur atau menenangkan rusuh
  const INSPECT = { pass: 60, hearts: 3, reward: 3, fine: 0.1 }; // reward = kali bayaran rata-rata

  // Mood dari yang terbaik. at = batas bawah, hearts = hati saat pulang.
  const MOODS = [
    { id: 'happy', at: 80, hearts: 3 },
    { id: 'ok', at: 55, hearts: 2 },
    { id: 'meh', at: 30, hearts: 1 },
    { id: 'sad', at: 0, hearts: 0 },
  ];

  // stat = penghitung yang diukur sejak misi dimulai; value = nilai absolut
  // go = tempat mengerjakannya, dipakai missionTarget()
  // set = angkatan misi. Simpanan menyimpan indeks, jadi misi yang disisipkan belakangan WAJIB diberi
  // set baru dan MISSION_SET dinaikkan; readMission() lalu menggeser indeks simpanan lama.
  const MISSION_SET = 2;
  const MISSIONS = [
    { text: 'Pilih tamu di lobi, lalu taruh di kamar kosong', stat: 'accepted', goal: 1, reward: 20, go: 'terima' },
    { text: 'Rawat kucing 3 kali lewat balon di kamar', stat: 'cared', goal: 3, reward: 20, go: 'rawat' },
    { text: 'Antar 2 tamu sampai pulang', stat: 'served', goal: 2, reward: 25, go: 'layani' },
    { text: 'Naikkan satu kamar ke Lv 2', value: (s) => maxRoomLevel(s), goal: 2, reward: 40, go: 'kamar' },
    { text: 'Kumpulkan 14 hati', value: (s) => s.hearts, goal: 14, reward: 60, go: 'layani' },
    { text: 'Bangun lantai 2: Dapur', value: (s) => grown(s), goal: 2, reward: 100, go: 'lantai' },
    { text: 'Rekrut Perawat di tab Staf', value: (s) => s.staff.perawat.level, goal: 1, reward: 80, go: 'perawat' },
    { text: 'Pulangkan 5 tamu dengan mood bahagia', stat: 'happy', goal: 5, reward: 150, go: 'layani' },
    { set: 2, text: 'Punya 1 kucing langganan', value: (s) => s.regulars.length, goal: 1, reward: 150, go: 'langganan' },
    { text: 'Isi album dengan 3 jenis kucing', value: (s) => albumCount(s), goal: 3, reward: 200, go: 'album' },
    { set: 2, text: 'Pasang 1 dekorasi di kamar', value: (s) => decorCount(s), goal: 1, reward: 200, go: 'hias' },
    { text: 'Rekrut Groomer di tab Staf', value: (s) => s.staff.groomer.level, goal: 1, reward: 200, go: 'groomer' },
    { text: 'Naikkan satu kamar ke Lv 3', value: (s) => maxRoomLevel(s), goal: 3, reward: 250, go: 'kamar' },
    { text: 'Bangun lantai 3: Salon', value: (s) => grown(s), goal: 3, reward: 500, go: 'lantai' },
    { text: 'Terima 2 tamu Sultan', stat: 'sultan', goal: 2, reward: 500, go: 'sultan' },
    { text: 'Rekrut Teknisi di tab Staf', value: (s) => s.staff.teknisi.level, goal: 1, reward: 600, go: 'teknisi' },
    { text: 'Isi album dengan 5 jenis kucing', value: (s) => albumCount(s), goal: 5, reward: 900, go: 'album' },
    { set: 2, text: 'Punya 1 langganan Sahabat', value: (s) => topBond(s), goal: 3, reward: 1000, go: 'akrab' },
    { text: 'Bangun lantai 4: Ruang Main', value: (s) => grown(s), goal: 4, reward: 1800, go: 'lantai' },
    { text: 'Layani 30 tamu lagi', stat: 'served', goal: 30, reward: 2000, go: 'layani' },
    { text: 'Bangun lantai 5: Klinik Sultan', value: (s) => grown(s), goal: 5, reward: 4000, go: 'lantai' },
    { text: 'Punya satu kamar Ranjang Sultan (Lv 5)', value: (s) => maxRoomLevel(s), goal: 5, reward: 4000, go: 'kamar' },
    { text: 'Lengkapi album 8 jenis kucing', value: (s) => albumCount(s), goal: 8, reward: 10000, go: 'album' },
  ];
  const ENDLESS_MISSION = { text: 'Layani 25 tamu lagi', stat: 'served', goal: 25, reward: 5000, go: 'layani' };

  const STAT_KEYS = ['accepted', 'cared', 'served', 'happy', 'sultan', 'rejected', 'earned', 'events'];

  // ---------------------------------------------------------------- Bantuan kecil

  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const fail = (reason) => ({ ok: false, reason });
  const pick = (list, rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
  const between = (lo, hi, rng) => lo + (hi - lo) * rng();
  const secretType = (id) => SECRETS.find((c) => c.id === id);
  const catType = (id) => ALL_CATS.find((c) => c.id === id) || secretType(id);
  const catRank = (id) => CATS.findIndex((c) => c.id === id);
  const getRoom = (s, id) => s.rooms.find((r) => r.id === id);
  const albumCount = (s) => CATS.filter((c) => s.album[c.id] > 0).length;
  const atBranch = (s) => s.place !== 'kota';
  /** Hotel di sebuah tempat: yang sedang dikunjungi adalah state itu sendiri. undefined = belum dibuka. */
  const hotelAt = (s, place) => (s.place === place ? s : s.others[place]);
  const resting = (s) => Object.values(s.others);
  /** Lantai Hotel Kota, dipakai semua syarat "terbuka di lantai sekian". Cabang baru ada setelah kotanya penuh. */
  const grown = (s) => hotelAt(s, 'kota').floors;
  const floorList = (s) => (atBranch(s) ? BRANCHES[s.place].floors : FLOORS);
  const facilityName = (s, id) => (floorList(s).find((f) => f && f.facility === id) || FACILITIES[id]).name;
  /** Kamar di semua hotel. */
  const allRooms = (s) => s.rooms.concat(...resting(s).map((h) => h.rooms));
  const maxRoomLevel = (s) => Math.max(...allRooms(s).map((r) => r.level));
  const isHome = (room) => Boolean(room.cat && !room.cat.away);
  const getDecor = (id) => DECOR.find((d) => d.id === id) || null;
  const secretKnown = (s, id) => s.secrets[id] >= SECRET.visits;
  /** Kucing misterius yang identitasnya belum terbuka. */
  const isHidden = (s, type) => Boolean(secretType(type)) && !secretKnown(s, type);
  /** Kucing misterius yang sudah dikenal, dalam bentuk yang sama dengan langganan biasa. Salinan, bukan isi state. */
  const secretFriend = (s, c) => ({ name: c.name, type: c.id, trait: c.trait, visits: s.secrets[c.id] - SECRET.visits });
  const secretFriends = (s) => SECRETS.filter((c) => secretKnown(s, c.id)).map((c) => secretFriend(s, c));
  const friendOf = (s, name) => s.regulars.concat(secretFriends(s)).find((r) => r.name === name) || null;
  const regularOf = (s, guest) => friendOf(s, guest.name); // nama selalu unik
  const roomDecor = (room) => SLOT_IDS.map((slot) => room.decor[slot]).filter(Boolean);
  const decorCount = (s) => allRooms(s).reduce((n, r) => n + roomDecor(r).length, 0);
  const topBond = (s) => Math.max(0, ...s.regulars.concat(secretFriends(s)).map((r) => bondOf(r).level));

  /** RNG berbenih (mulberry32) untuk tes dan simulasi. */
  function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function addCoins(s, n) {
    s.coins = clamp(Math.round(s.coins + n), 0, MAX_COINS);
    if (n > 0) s.stats.earned += Math.round(n);
  }
  /** Koin hadiah: tidak dihitung sebagai pendapatan hotel, tetapi tetap dicatat asalnya. */
  function addGift(s, n) {
    s.coins = clamp(s.coins + n, 0, MAX_COINS);
    s.gifted += n;
  }

  // ---------------------------------------------------------------- State

  /** place = kamar di sebuah cabang: hanya memengaruhi harga dan gambarnya. */
  const makeRoom = (floor, pos, place = 'kota') => ({
    ...(place === 'kota' ? {} : { place }),
    id: floor + (pos === 0 ? 'A' : 'B'),
    floor,
    pos,
    level: 1,
    broken: false,
    repair: 0,
    cat: null,
    decor: { lantai: null, dinding: null, pojok: null },
    paint: null, // null = warna asli lantainya
    doll: null, // boneka Mesin Capit yang dipajang
  });

  function newState(now) {
    const s = {
      v: VERSION,
      t: 0,
      lastSeen: now || 0,
      sure: 0, // waktu terakhir yang dipastikan server; 0 = belum pernah
      paid: 0, // detik ditinggal yang sudah dihitung sejak itu
      debt: 0, // detik yang terlanjur dibayar karena jam HP dimajukan, dipotong dari kepergian berikutnya
      sureStamp: 0, // banyak stempel waktu itu
      gifted: 0, // koin hadiah yang tidak dihitung sebagai pendapatan
      coins: START_COINS,
      hearts: 0,
      place: 'kota', // hotel yang sedang dikunjungi: 'kota' atau id cabang
      others: {}, // hotel lain yang sudah dibuka, dibekukan menurut tempatnya: { floors, rooms, facilities, queue, nextGuest, jar: isi celengan }
      wave: null, // harta yang sedang terdampar: { id, left }
      nextWave: WAVE.first,
      names: {}, // nama hotel dari pemain, menurut tempatnya; kosong = nama bawaan
      pet: null, // kucing milik pemain: { name, look: { bentuk, warna, corak, kalung }, day: hari terakhir dielus, pats }
      kids: {}, // berapa kali tiap jenis kucing cilik diajak main
      finds: {}, // berapa kali tiap harta ditemukan
      floors: 1,
      rooms: [makeRoom(1, 0), makeRoom(1, 1)],
      facilities: { dapur: 0, salon: 0, mainan: 0, klinik: 0 },
      staff: {},
      queue: [],
      nextGuest: 9,
      nextId: 1,
      event: null,
      nextEvent: FIRST_EVENT_AT + 15,
      lastEvent: null,
      mission: 0,
      missionBase: 0,
      missionSet: MISSION_SET,
      regulars: [],
      secrets: {}, // kunjungan bahagia tiap kucing misterius
      stickers: {}, // id stiker yang sudah didapat
      today: newToday(1),
      reviews: [], // ulasan terbaru lebih dulu
      rating: { sum: 0, count: 0 },
      trip: null, // langganan yang sedang liburan: { name, type, day }
      mail: null, // kartu pos yang belum dibuka: { id, name, type }
      cards: {}, // kartu pos yang sudah dikoleksi
      albumGifts: {}, // album penuh yang hadiahnya sudah diambil
      letters: [], // id surat dari pengelola game yang sudah diambil
      votes: [], // [id surat, pilihan ke berapa] untuk polling yang sudah dijawab
      fish: [], // [nama teman, hari] ikan titipan terakhir yang sudah diambil
      tos: [], // [nama teman, hari] tos terakhir dari teman yang hatinya sudah diambil
      tosDay: 0, // hari terakhir menyapa kucing teman yang mampir
      dolls: {}, // boneka Mesin Capit yang sudah didapat
      guards: {}, // hotel yang sudah punya penjaga cabang
      comics: {}, // bab komik yang sudah dibaca
      giftWear: {}, // baju yang didapat dari surat dan acara
      newYear: 0, // tahun terakhir yang hadiah Tahun Barunya sudah diambil
      tripDay: 0, // hari liburan terakhir
      photos: {}, // foto kenangan menurut momennya
      snap: null, // kamera yang sedang muncul
      nextSnap: SNAP.first,
      nap: null, // kucing yang sedang ketiduran: { id, type, left, warm }
      nextNap: NAP.first,
      dream: null, // mimpi yang sedang terlihat: { id, roomId, catId, left }
      nextDream: DREAM.first,
      birthday: null, // langganan yang sedang berulang tahun: { roomId, catId }
      nextBirthday: BDAY.first,
      wall: [], // dinding foto: { latar, pose, hari, a: { name, look }, b } dengan b = null kalau sendirian
      wallTop: 0, // foto yang dibingkai di lobi
      dreams: {}, // berapa kali tiap mimpi diintip
      pal: null, // teman Kucingku: { name, look }
      antics: {}, // tingkah berdua yang sudah dilihat
      star: { day: 0, wish: null }, // day = hari permintaan terakhir, wish = yang belum terkabul
      rasi: {}, // rasi bintang yang sudah ditemukan
      stamp: { day: 0, n: 0 }, // day = tanggal stempel terakhir (hari sungguhan), n = jumlah stempel
      rainbow: 0, // hari terakhir pelanginya ditap
      news: NEWS, // pembaruan terakhir yang sudah diperkenalkan
      level: 1, // level yang hadiahnya sudah diterima
      naps: {}, // tempat tidur aneh yang sudah ditemukan: { type, day }
      neighbor: { met: 0, day: 0, left: 0, hi: false, gifts: 0 }, // day = hari terakhir datang, atau hari hadiah terakhir setelah menetap
      seasonSeen: 0, // musim terakhir yang sudah diumumkan
      fest: { day: 0, id: null }, // pesta yang dipilih; id null berarti dilewati
      drama: null, // cerita yang sedang berjalan: { id, a, b, step, ready, day }
      dramas: {}, // cerita yang sudah tamat: { a, b, end }
      dramaDay: 0, // hari terakhir sebuah cerita tamat
      games: { day: 0, played: 0, best: Object.fromEntries(GAMES.map((g) => [g.id, 0])), seen: {} }, // played = permainan yang sudah dibayar hari itu, seen = tutorial yang sudah dilihat
      greeted: 0, // hari terakhir kartu paginya dibaca
      secretDay: 0, // hari terakhir kucing misterius datang
      owned: [], // id dekorasi yang sudah dibeli
      paints: [], // id cat dinding yang sudah dimiliki
      box: { day: 0, n: 0, dry: 0 }, // day = hari kotak terakhir dibuka, n = jumlah kotak, dry = kotak berturut-turut tanpa barang
      album: {},
      stats: {},
      mute: false, // efek suara
      music: true,
      guide: null,
      careWait: 0,
      tips: true, // saklar "Tips saat main"
      tipAge: 0, // detik bermain sejak kartu pelajaran terakhir
      seen: { buku: true }, // pelajaran yang sudah dibaca; pemberitahuan buku hanya untuk simpanan lama
    };
    STAFF_IDS.forEach((id) => { s.staff[id] = { level: 0, resting: false, wageIn: WAGE_PERIOD, workIn: 0 }; });
    ALL_CATS.forEach((c) => { s.album[c.id] = 0; });
    SECRETS.forEach((c) => { s.secrets[c.id] = 0; });
    STAT_KEYS.forEach((k) => { s.stats[k] = 0; });
    // Dua tamu pertama selalu kalem supaya pemain baru tidak kaget.
    s.queue.push(makeGuest(s, 'oren', 'mager', 'Mochi', 90));
    s.queue.push(makeGuest(s, 'oren', 'rakus', 'Cimol', 90));
    return s;
  }

  function makeGuest(s, type, trait, name, patience) {
    return { id: s.nextId++, type, trait, name, patience, maxPatience: patience };
  }

  /** Hari dan jam hotel sekarang. minute dibulatkan ke 10 menit supaya jamnya tidak berkedip. */
  function clock(s) {
    const hours = OPENING_HOUR + s.t / DAY_LENGTH * 24;
    const hour = hours % 24;
    const phase = PHASES.filter((p) => hour >= p.from).pop() || PHASES[PHASES.length - 1];
    return { day: Math.floor(hours / 24) + 1, hour: Math.floor(hour), minute: Math.floor(hour % 1 * 6) * 10, phase: phase.id, name: phase.name };
  }
  const isNight = (s) => clock(s).phase === 'malam';

  /** Hari untuk jadwal kucing misterius: berganti saat hotel buka, supaya satu malam tidak terhitung dua hari. */
  const shiftDay = (s) => Math.floor(s.t / DAY_LENGTH) + 1;

  /** Urutan 6 hari dalam satu pekan: lima tema dan satu hari biasa, dikocok. Ada 100 pekan berbeda. */
  const themeWeeks = [];
  function themeWeek(week) {
    const n = week % 100;
    if (!themeWeeks[n]) {
      const rng = makeRng(n + 11);
      const order = [null, ...THEME_IDS];
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      themeWeeks[n] = order;
    }
    return themeWeeks[n];
  }

  /** Tema untuk hari ke-n, atau null untuk hari biasa. */
  function themeOn(day) {
    if (day < 2) return null;
    const week = Math.floor((day - 2) / 6);
    const order = themeWeek(week);
    const i = (day - 2) % 6;
    // Dua hari pertama ditukar kalau sama dengan hari terakhir pekan lalu, atau kalau tema pertama belum terasa.
    const swap = i < 2 && (week ? order[0] === themeWeek(week - 1)[5] : !order[0]);
    return order[swap ? 1 - i : i];
  }
  const themeId = (s) => (s.guide || grown(s) < THEME_FLOOR ? null : themeOn(shiftDay(s)));
  const seasonTurn = (day) => Math.floor((day - 1) / SEASON_DAYS);
  const seasonOn = (day) => SEASON_IDS[seasonTurn(day) % SEASON_IDS.length];
  const seasonId = (s) => (s.guide || grown(s) < THEME_FLOOR ? null : seasonOn(shiftDay(s)));

  const festId = (s) => (s.fest.day === shiftDay(s) ? s.fest.id : null);
  /** Dua pesta yang ditawarkan hari ini, atau null. Urutannya tetap menurut hari, dan tiap pekan pasangannya berganti. */
  function festOffer(s) {
    const day = shiftDay(s);
    if (s.guide || grown(s) < FEST.floor || day < FEST.from || themeOn(day) || s.fest.day === day) return null;
    const week = Math.floor(day / 6);
    const first = week % FEST_IDS.length;
    return [FEST_IDS[first], FEST_IDS[(first + 1 + Math.floor(week / FEST_IDS.length) % (FEST_IDS.length - 1)) % FEST_IDS.length]];
  }
  /** Memulai pesta sampai hotel tutup hari ini. id null = tanpa pesta. */
  function throwFest(s, id) {
    const offer = festOffer(s);
    if (!offer || (id !== null && !offer.includes(id))) return fail('Pestanya sudah lewat');
    s.fest = { day: shiftDay(s), id };
    s.tipAge = 0;
    return { ok: true, id };
  }

  /** Gabungan efek tema, musim, dan pesta hari ini: pengali untuk kebutuhan, bayaran, dan kedatangan tamu. */
  const moods = (s) => [THEMES[themeId(s)], SEASONS[seasonId(s)], FESTS[festId(s)]].filter(Boolean);
  const daySpeed = (s, need) => moods(s).reduce((x, m) => x * (m.speed[need] || 1), 1);
  const dayGuests = (s) => moods(s).reduce((x, m) => x * (m.guests || 1), 1);
  const dayPay = (s, type) => moods(s).reduce((x, m) => x * m.pay * (m.nightPay && catType(type).night ? m.nightPay : 1), 1);

  /** Kartu pagi yang belum dibaca: { theme, season } atau null. season hanya terisi saat musimnya baru berganti. */
  function morning(s) {
    const day = shiftDay(s);
    if (s.greeted >= day || !seasonId(s)) return null;
    const season = s.seasonSeen === seasonTurn(day) + 1 ? null : seasonId(s);
    return themeId(s) || season ? { theme: themeId(s), season } : null;
  }
  function greet(s) {
    s.greeted = shiftDay(s);
    s.seasonSeen = seasonTurn(s.greeted) + 1;
    s.tipAge = 0; // kartu lain tidak langsung menyusul
  }

  function inHours(s, c) {
    const hour = (OPENING_HOUR + s.t / DAY_LENGTH * 24) % 24;
    return c.from < c.to ? hour >= c.from && hour < c.to : hour >= c.from || hour < c.to;
  }

  /** Kucing misterius yang sedang dicari, atau null kalau semua sudah dikenal. */
  const nextSecret = (s) => SECRETS.find((c) => !secretKnown(s, c.id)) || null;

  /** Kucing misterius yang datang sekarang, atau null. */
  function secretDue(s) {
    const c = nextSecret(s);
    if (!c || s.guide || grown(s) < SECRET.floor || s.secretDay >= shiftDay(s) || !inHours(s, c)) return null;
    return allCats(s).some((x) => x.type === c.id) ? null : c;
  }

  const unlockedCats = (s) => CATS.filter((c) => s.hearts >= c.hearts);
  const nextCat = (s) => CATS.find((c) => s.hearts < c.hearts) || null;

  /** Tujuan hati terdekat: lantai berikutnya atau kucing baru, mana yang lebih dulu. */
  function nextGoal(s) {
    const goals = [];
    const floor = floorCost(s);
    if (floor && s.hearts < floor.hearts) goals.push({ kind: 'floor', at: floor.hearts, floor: s.floors + 1 });
    const branch = nextBranch(s);
    if (branch && s.hearts < BRANCHES[branch].hearts && branchNeeds(s, branch).every((n) => n.ok || n.id === 'hearts')) goals.push({ kind: 'branch', at: BRANCHES[branch].hearts, branch });
    const cat = nextCat(s);
    if (cat) goals.push({ kind: 'cat', at: cat.hearts });
    const goal = goals.sort((a, b) => a.at - b.at)[0];
    return goal ? { ...goal, need: goal.at - s.hearts } : null;
  }

  /** Semua kucing di kedua hotel, termasuk yang menunggu di hotel yang sedang ditinggal. */
  const allCats = (s) => s.queue.concat(...resting(s).map((h) => h.queue), allRooms(s).map((r) => r.cat).filter(Boolean));

  /** Nama yang belum dipakai tamu lain atau langganan. Jumlah nama selalu melebihi keduanya. */
  function freeNames(s) {
    const used = new Set(allCats(s).concat(s.regulars).map((c) => c.name));
    return CAT_NAMES.filter((n) => !used.has(n));
  }

  function randomGuest(s, rng) {
    const patience = () => Math.round(between(PATIENCE[0], PATIENCE[1], rng));
    const present = new Set(allCats(s).map((c) => c.name));
    const friends = s.regulars.concat(secretFriends(s).filter((r) => inHours(s, secretType(r.type)))).filter((r) => !present.has(r.name) && !(s.trip && s.trip.name === r.name));
    if (friends.length && rng() < REGULAR.back) {
      const r = pick(friends, rng);
      return makeGuest(s, r.type, r.trait, r.name, patience());
    }
    const types = unlockedCats(s).concat(atBranch(s) ? BRANCHES[s.place].cats : []);
    // Jenis yang belum pernah menginap diutamakan supaya hadiah hati cepat terasa.
    const night = isNight(s);
    const weights = types.map((c, i) => (c.weight + i * 2) * (s.album[c.id] ? 1 : 3) * (night && c.night ? NIGHT_PULL : 1));
    let roll = rng() * weights.reduce((a, b) => a + b, 0);
    let type = types[types.length - 1];
    for (let i = 0; i < types.length; i++) {
      roll -= weights[i];
      if (roll < 0) { type = types[i]; break; }
    }
    const pool = s.t < 60 ? ['mager', 'rakus', 'penakut'] : TRAIT_IDS.slice();
    if (themeId(s) === 'gajian') for (let i = 1; i < SULTAN_PULL; i++) pool.push('sultan');
    const guest = makeGuest(s, type.id, pick(pool, rng), pick(freeNames(s), rng), patience());
    if (!s.guide && grown(s) >= KID.floor && rng() < KID.chance) guest.kid = true;
    return guest;
  }

  // ---------------------------------------------------------------- Rumus

  /** Perkiraan bayaran dasar tamu sebelum bonus kamar dan mood. */
  const basePay = (guest) => Math.round(catType(guest.type).pay * TRAITS[guest.trait].pay);

  /** Bayaran dasar ditambah bonus keakraban kalau dia langganan, dan bonus tema hari ini. */
  function guestPay(s, guest) {
    const regular = regularOf(s, guest);
    return Math.round(basePay(guest) * (1 + (regular ? bondOf(regular).pay : 0)) * dayPay(s, guest.type));
  }

  const moodMultiplier = (mood) => 0.6 + 0.6 * clamp(mood, 0, 100) / 100;

  function payout(s, room) {
    const cat = room.cat;
    const klinik = 1 + FACILITIES.klinik.pay[s.facilities.klinik];
    const viral = isViral(s) ? VIRAL_PAY : 1;
    return Math.max(1, Math.round(guestPay(s, cat) * ROOM_LEVELS[room.level].pay * klinik * viral * moodMultiplier(cat.mood)));
  }

  const moodStep = (mood) => MOODS.find((m) => mood >= m.at) || MOODS[MOODS.length - 1];
  const heartsFor = (mood) => moodStep(mood).hearts;
  const moodFace = (mood) => moodStep(mood).id;

  const isViral = (s) => Boolean(s.event && s.event.kind === 'viral');

  /** Kucing Barbar di kamar sebelah (selantai, kiri atau kanan). */
  const barbarNextDoor = (s, room) =>
    s.rooms.some((r) => r.floor === room.floor && Math.abs(r.pos - room.pos) === 1 && isHome(r) && r.cat.trait === 'barbar');

  function decayRate(s, room, need) {
    const cat = room.cat;
    let rate = NEED_DECAY[need] * (1 - 0.06 * (room.level - 1));
    const trait = TRAITS[cat.trait];
    if (trait.need === need) rate *= trait.speed;
    rate *= daySpeed(s, need);
    for (const id of Object.keys(FACILITIES)) {
      const f = FACILITIES[id];
      if (f.need === need) rate *= 1 - f.slow[s.facilities[id]];
    }
    // Tamu yang menginap lama lebih sabar, supaya pemain tidak kewalahan.
    return rate * (30 / (18 + catType(cat.type).stay * 0.5));
  }

  /** Hal yang menurunkan mood di luar kebutuhan, dengan penjelasan untuk UI. */
  function moodIssues(s, room) {
    const issues = [];
    const cat = room.cat;
    if (cat.trait === 'sultan' && room.level < SULTAN_LEVEL) {
      issues.push({ id: 'sultan', amount: 14 * (SULTAN_LEVEL - room.level), text: 'Kamarnya kurang mewah untuk Sultan' });
    }
    if (cat.trait === 'penakut' && barbarNextDoor(s, room)) {
      issues.push({ id: 'penakut', amount: 35, text: 'Takut sama Barbar di sebelah' });
    }
    if (room.broken) issues.push({ id: 'rusak', amount: 25, text: 'Kamarnya rusak' });
    if (s.event && s.event.kind === 'rusuh' && s.event.rooms.includes(room.id)) {
      issues.push({ id: 'rusuh', amount: 20, text: 'Terseret kerusuhan' });
    }
    return issues;
  }

  /** Dekorasi kesukaan jenis ini yang terpasang di kamar, atau null. */
  const likedDecor = (room, type) => roomDecor(room).find((id) => catType(type).like === id) || null;

  /** Tambahan mood dari dekorasi kamar untuk jenis kucing ini. */
  const decorMood = (room, type) =>
    roomDecor(room).reduce((sum, id) => sum + (catType(type).like === id ? LIKE_MOOD : DECOR_MOOD), 0);

  function moodTarget(s, room) {
    const n = room.cat.needs;
    const average = (n.makan + n.bersih + n.main) / 3;
    const lowest = Math.min(n.makan, n.bersih, n.main);
    const penalty = moodIssues(s, room).reduce((sum, i) => sum + i.amount, 0);
    // +18: perawatan wajar sudah cukup untuk mood bahagia, tidak harus sempurna.
    return clamp(average * 0.7 + lowest * 0.3 + 18 + FACILITIES.klinik.mood[s.facilities.klinik] + decorMood(room, room.cat.type) - penalty, 0, 100);
  }

  function urgentNeed(cat) {
    if (!cat || cat.away) return null;
    const lowest = NEEDS.reduce((a, b) => (cat.needs[b] < cat.needs[a] ? b : a));
    return cat.needs[lowest] < URGENT ? lowest : null;
  }

  /** Sebab utama mood rendah dan aksi yang memperbaikinya, atau null kalau mood baik-baik saja. */
  function moodCause(s, room) {
    const cat = room.cat;
    if (!isHome(room)) return null;
    const target = moodTarget(s, room);
    if (cat.mood >= 55 && target >= 55) return null;
    if (target >= 55 && !moodIssues(s, room).length) return { id: 'pulih', text: 'Moodnya sedang membaik', action: null };
    const lowest = NEEDS.reduce((a, b) => (cat.needs[b] < cat.needs[a] ? b : a));
    const careLowest = cat.needs[lowest] <= 92 ? { act: 'care', need: lowest } : null;
    const fixes = { sultan: { act: 'upRoom' }, rusak: { act: 'repair' }, rusuh: { act: 'calm' }, penakut: careLowest };
    const causes = moodIssues(s, room).map((i) => ({ id: i.id, text: i.text, amount: i.amount, action: fixes[i.id] }));
    const words = { makan: 'Perutnya lapar', bersih: 'Badannya kusam', main: 'Dia bosan' };
    NEEDS.forEach((need) => {
      const gap = 100 - cat.needs[need];
      causes.push({ id: need, text: words[need], amount: gap * (need === lowest ? 0.7 / 3 + 0.3 : 0.7 / 3), action: { act: 'care', need } });
    });
    const { id, text, action } = causes.sort((a, b) => b.amount - a.amount)[0];
    return { id, text, action };
  }

  // ---------------------------------------------------------------- Rekomendasi kamar

  /** Kucing bersifat tertentu di kamar sebelah, termasuk yang sedang kabur karena nanti pulang. */
  const neighborWith = (s, room, trait) =>
    s.rooms.find((r) => r.floor === room.floor && r !== room && r.cat && r.cat.trait === trait) || null;

  /** Alasan sebuah kamar kurang cocok untuk tamu ini, atau null. */
  function roomIssue(s, guest, room) {
    if (guest.trait === 'sultan' && room.level < SULTAN_LEVEL) return { id: 'sultan', text: 'Butuh Lv ' + SULTAN_LEVEL };
    if (guest.trait === 'penakut' && neighborWith(s, room, 'barbar')) return { id: 'penakut', text: 'Dekat Barbar' };
    if (guest.trait === 'barbar' && neighborWith(s, room, 'penakut')) return { id: 'barbar', text: 'Dekat Penakut' };
    return null;
  }

  /** Kamar yang bisa ditempati, paling cocok dulu. best hanya untuk kamar tanpa masalah. */
  function rankRooms(s, guest) {
    const list = s.rooms.filter((r) => !r.cat && !r.broken).map((room, order) => {
      const issue = roomIssue(s, guest, room);
      const loss = issue && issue.id === 'sultan' ? 14 * (SULTAN_LEVEL - room.level) : issue && issue.id === 'penakut' ? 35 : 0;
      const score = ROOM_LEVELS[room.level].pay * moodMultiplier(85 - loss + decorMood(room, guest.type));
      return { roomId: room.id, level: room.level, issue, score, order, liked: Boolean(likedDecor(room, guest.type)) };
    });
    list.sort((a, b) => Boolean(a.issue) - Boolean(b.issue) || b.score - a.score || a.order - b.order);
    return list.map((r, i) => ({ roomId: r.roomId, level: r.level, issue: r.issue, liked: r.liked, best: i === 0 && !r.issue }));
  }

  /** Cara tercepat mendapat kamar kosong saat penuh. */
  function nextVacancy(s) {
    const broken = s.rooms.find((r) => r.broken && !r.cat);
    if (broken) return { kind: 'repair', roomId: broken.id };
    const soon = s.rooms.filter((r) => isHome(r) && !r.broken).sort((a, b) => a.cat.left - b.cat.left)[0];
    if (soon) return { kind: 'wait', roomId: soon.id, seconds: Math.max(1, Math.ceil(soon.cat.left)) };
    return null;
  }

  function averageClean(s) {
    const scores = s.rooms.map((r) => {
      const base = isHome(r) ? r.cat.needs.bersih : 90;
      return r.broken ? Math.min(base, 40) : base;
    });
    return scores.reduce((a, b) => a + b, 0) / scores.length;
  }

  /** Ukuran hadiah kejadian: kira-kira satu bayaran tamu rata-rata saat ini. */
  function eventUnit(s) {
    const types = unlockedCats(s);
    const avg = types.reduce((a, c) => a + c.pay, 0) / types.length;
    return Math.round(avg * ROOM_LEVELS[maxRoomLevel(s)].pay);
  }

  // ---------------------------------------------------------------- Aksi: tamu dan perawatan

  function accept(s, guestId, roomId) {
    const guest = s.queue.find((g) => g.id === guestId);
    const room = getRoom(s, roomId);
    if (!guest) return fail('Tamunya sudah pergi');
    if (!room) return fail('Kamar tidak ada');
    if (room.cat) return fail('Kamar ' + roomId + ' masih terisi');
    if (room.broken) return fail('Kamar ' + roomId + ' rusak, perbaiki dulu');
    s.queue = s.queue.filter((g) => g !== guest);
    const stay = catType(guest.type).stay;
    // Pertama kali jenis ini menginap: belum ada di album dan tidak ada yang sejenis di kamar lain.
    const firstStay = isNewKind(s, guest);
    room.cat = {
      id: guest.id,
      type: guest.type,
      trait: guest.trait,
      name: guest.name,
      needs: { makan: 62, bersih: 78, main: 70 },
      mood: 75,
      left: stay,
      stay,
      away: false,
      ...(guest.kid ? { kid: 'baru' } : {}), // 'baru' sampai di-tap, lalu nama tingkahnya
    };
    s.stats.accepted++;
    if (guest.trait === 'sultan') s.stats.sultan++;
    if (s.guide && GUIDE_STEPS.indexOf(s.guide) <= GUIDE_STEPS.indexOf('kamar')) {
      // Kebutuhan pertama dibuat cepat muncul supaya pemain baru tidak menunggu.
      room.cat.needs[s.staff.perawat.level ? 'main' : 'makan'] = URGENT + 1;
      s.guide = 'balon';
    }
    return { ok: true, room, firstStay };
  }

  function reject(s, guestId) {
    const before = s.queue.length;
    s.queue = s.queue.filter((g) => g.id !== guestId);
    if (s.queue.length === before) return fail('Tamunya sudah pergi');
    s.stats.rejected++;
    s.today.rejected++;
    return { ok: true };
  }

  /** Pemain merawat langsung: kebutuhan penuh, dan dapat tip kalau memang sedang butuh. */
  function care(s, roomId, need) {
    const room = getRoom(s, roomId);
    if (!room || !room.cat) return fail('Kamarnya kosong');
    if (room.cat.away) return fail('Kucingnya lagi kabur, cari dulu');
    if (!NEEDS.includes(need)) return fail('Perawatan tidak dikenal');
    const cat = room.cat;
    if (cat.needs[need] > 92) return fail('Masih penuh, nanti saja');
    const tip = cat.needs[need] < 60 ? Math.max(1, Math.round(basePay(cat) * 0.05 * (festId(s) ? FESTS[festId(s)].tip || 1 : 1))) : 0;
    cat.needs[need] = 100;
    cat.mood = clamp(cat.mood + 5, 0, 100);
    s.stats.cared++;
    addCoins(s, tip);
    if (s.guide === 'balon' || s.guide === 'rawat') {
      s.guide = 'mood';
      cat.left = Math.min(cat.left, GUIDE_LAST_STAY);
    }
    return { ok: true, tip };
  }

  const careAllCount = (s) => s.rooms.filter((r) => urgentNeed(r.cat)).length;

  function careAllStatus(s) {
    const unlocked = grown(s) >= CARE_ALL_FLOOR;
    const count = careAllCount(s);
    return { unlocked, count, wait: Math.ceil(s.careWait), ready: unlocked && count >= CARE_ALL_MIN && s.careWait <= 0 };
  }

  /** Mengisi semua kebutuhan yang sudah mendesak di setiap kamar, lalu masuk jeda. */
  function careAll(s) {
    const status = careAllStatus(s);
    if (!status.unlocked) return fail('Rawat semua buka di lantai ' + CARE_ALL_FLOOR);
    if (status.wait > 0) return fail('Bisa dipakai lagi ' + status.wait + ' detik lagi');
    if (!status.ready) return fail('Belum ada yang butuh');
    const cared = [];
    let tip = 0;
    s.rooms.forEach((room) => {
      if (!urgentNeed(room.cat)) return;
      NEEDS.filter((need) => room.cat.needs[need] < URGENT).forEach((need) => {
        tip += care(s, room.id, need).tip;
        cared.push({ roomId: room.id, need });
      });
    });
    s.careWait = CARE_ALL_WAIT;
    return { ok: true, count: status.count, tip, cared };
  }

  /** Perbaikan manual selalu gratis supaya pemain tidak pernah buntu. */
  function repair(s, roomId) {
    const room = getRoom(s, roomId);
    if (!room || !room.broken) return fail('Kamar ini baik-baik saja');
    room.repair++;
    const done = room.repair >= REPAIR_TAPS;
    if (done) { room.broken = false; room.repair = 0; }
    return { ok: true, done, left: done ? 0 : REPAIR_TAPS - room.repair };
  }

  // ---------------------------------------------------------------- Aksi: belanja

  const roomUpgradeCost = (room) =>
    room.level >= MAX_ROOM_LEVEL ? null : Math.round(ROOM_LEVELS[room.level + 1].cost * (room.place ? BRANCHES[room.place].factor : ROOM_FLOOR_FACTOR)[room.floor]);

  const floorCost = (s) => floorList(s)[s.floors + 1] || null;

  const relative = (now, next) => Math.round(Math.abs(next / now - 1) * 100);

  /** Kenaikan bayaran dari level sekarang ke level berikutnya, dalam persen terhadap sekarang. */
  const roomGain = (level) =>
    level >= MAX_ROOM_LEVEL ? 0 : relative(ROOM_LEVELS[level].pay, ROOM_LEVELS[level + 1].pay);

  /** Efek naik level fasilitas dibanding sekarang: { slow } persen lebih lambat, atau { mood, pay } untuk klinik. */
  function facilityGain(id, level) {
    const f = FACILITIES[id];
    if (level < 1 || level >= MAX_FACILITY_LEVEL) return null;
    if (f.need) return { slow: relative(1 - f.slow[level], 1 - f.slow[level + 1]) };
    return { mood: f.mood[level + 1] - f.mood[level], pay: relative(1 + f.pay[level], 1 + f.pay[level + 1]) };
  }

  /** Kamar yang upgradenya paling murah, atau null kalau semua sudah maksimal. */
  function cheapestUpgrade(s) {
    return s.rooms.filter((r) => roomUpgradeCost(r) !== null)
      .sort((a, b) => roomUpgradeCost(a) - roomUpgradeCost(b))[0] || null;
  }

  /** Kamar termurah yang bisa dinaikkan dengan koin sekarang, atau null. */
  function affordableUpgrade(s) {
    const room = cheapestUpgrade(s);
    return room && roomUpgradeCost(room) <= s.coins ? room : null;
  }

  function facilityCost(s, id) {
    const level = s.facilities[id];
    return level < 1 || level >= MAX_FACILITY_LEVEL ? null : FACILITIES[id].cost[level + 1];
  }

  function staffCost(s, id) {
    const level = s.staff[id].level;
    return level >= MAX_STAFF_LEVEL ? null : Math.round(STAFF[id].cost * Math.pow(2.4, level));
  }

  const staffWage = (id, level) => STAFF[id].wage * level;

  const totalWage = (s) => STAFF_IDS.reduce((sum, id) => sum + staffWage(id, s.staff[id].level), 0);

  function spend(s, cost) {
    if (s.coins < cost) return fail('Kurang ' + (cost - s.coins) + ' koin');
    s.coins -= cost;
    return { ok: true, cost };
  }

  function upgradeRoom(s, roomId) {
    const room = getRoom(s, roomId);
    if (!room) return fail('Kamar tidak ada');
    const cost = roomUpgradeCost(room);
    if (cost === null) return fail('Kamar sudah level tertinggi');
    const paid = spend(s, cost);
    if (!paid.ok) return paid;
    room.level++;
    if (s.guide === 'upgrade') s.guide = 'buku';
    return paid;
  }

  function buildFloor(s) {
    const next = floorCost(s);
    if (!next) return fail('Menara sudah setinggi mungkin');
    if (s.hearts < next.hearts) return fail('Kurang ' + (next.hearts - s.hearts) + ' hati');
    const paid = spend(s, next.cost);
    if (!paid.ok) return paid;
    s.floors++;
    s.tipAge = 0; // perayaan lantai sudah menjelaskan banyak, kartu berikutnya menunggu
    s.rooms.push(makeRoom(s.floors, 0, s.place), makeRoom(s.floors, 1, s.place));
    s.facilities[next.facility] = 1;
    return paid;
  }

  function upgradeFacility(s, id) {
    if (!FACILITIES[id]) return fail('Fasilitas tidak dikenal');
    if (s.facilities[id] < 1) return fail('Fasilitas ini belum dibangun');
    const cost = facilityCost(s, id);
    if (cost === null) return fail('Fasilitas sudah level tertinggi');
    const paid = spend(s, cost);
    if (paid.ok) s.facilities[id]++;
    return paid;
  }

  function hireStaff(s, id) {
    if (!STAFF[id]) return fail('Staf tidak dikenal');
    if (grown(s) < STAFF[id].floor) return fail('Butuh lantai ' + STAFF[id].floor);
    const cost = staffCost(s, id);
    if (cost === null) return fail('Staf sudah level tertinggi');
    const paid = spend(s, cost);
    if (!paid.ok) return paid;
    const member = s.staff[id];
    if (!anyStaff(s)) s.tipAge = 0; // membuka "Hias kamar"; kartu berikutnya menunggu
    member.level++;
    if (member.level === 1) { member.wageIn = WAGE_PERIOD; member.resting = false; member.workIn = 2; }
    return paid;
  }

  // ---------------------------------------------------------------- Dekorasi kamar

  const anyStaff = (s) => STAFF_IDS.some((id) => s.staff[id].level > 0);

  /** Yang sudah punya dekorasi tidak pernah terkunci lagi. */
  const decorOpen = (s) => anyStaff(s) || s.owned.length > 0 || grown(s) >= DECOR_FLOOR;

  /** Keadaan satu dekorasi untuk satu kamar: 'on' terpasang, 'owned' dimiliki, 'box' hanya dari kotak, 'locked' kurang hati, 'shop' dijual. */
  function decorStatus(s, room, id) {
    const d = getDecor(id);
    if (room.decor[d.slot] === id) return 'on';
    if (s.owned.includes(id)) return 'owned';
    if (d.box) return 'box';
    return s.hearts < d.hearts ? 'locked' : 'shop';
  }

  const BOX_ONLY = 'Hanya dari kado gratis';

  /** Memasang dekorasi, sekaligus membelinya kalau belum punya. Barang lama di slot itu tetap dimiliki. */
  function placeDecor(s, roomId, id) {
    const room = getRoom(s, roomId);
    const d = getDecor(id);
    if (!room) return fail('Kamar tidak ada');
    if (!d) return fail('Dekorasi tidak dikenal');
    if (!decorOpen(s)) return fail('Hias kamar buka setelah staf pertama direkrut');
    const status = decorStatus(s, room, id);
    if (status === 'on') return fail('Sudah terpasang');
    if (status === 'box') return fail(BOX_ONLY);
    if (status === 'locked') return fail('Kurang ' + (d.hearts - s.hearts) + ' hati');
    if (status === 'shop') {
      const paid = spend(s, d.cost);
      if (!paid.ok) return paid;
      s.owned.push(id);
    }
    room.decor[d.slot] = id;
    return { ok: true, bought: status === 'shop' };
  }

  /** Boneka hanya hiasan dan tiap boneka cuma satu: dipajang di kamar lain berarti pindah ke sana. Boneka yang sama = dilepas. */
  function placeDoll(s, roomId, id) {
    const room = getRoom(s, roomId);
    if (!room) return fail('Kamar tidak ditemukan');
    if (!Object.hasOwn(s.dolls, id)) return fail('Bonekanya belum kamu punya');
    const off = room.doll === id;
    const from = allRooms(s).find((r) => r.doll === id && r !== room) || null;
    if (from) from.doll = null;
    room.doll = off ? null : id;
    return { ok: true, on: !off, moved: Boolean(from) };
  }

  function removeDecor(s, roomId, slot) {
    const room = getRoom(s, roomId);
    if (!room || !SLOT_IDS.includes(slot) || !room.decor[slot]) return fail('Tidak ada yang dilepas');
    room.decor[slot] = null;
    return { ok: true };
  }

  const getPaint = (id) => PAINTS.find((p) => p.id === id) || null;

  /** Seperti decorStatus, untuk cat dinding. id null = warna asli, selalu dimiliki. */
  function paintStatus(s, room, id) {
    if (room.paint === id) return 'on';
    if (id === null || s.paints.includes(id)) return 'owned';
    return getPaint(id).box ? 'box' : 'shop';
  }

  /** Mengecat kamar, sekaligus membeli catnya kalau belum punya. id null = kembali ke warna asli. */
  function paintRoom(s, roomId, id) {
    const room = getRoom(s, roomId);
    if (!room) return fail('Kamar tidak ada');
    if (id !== null && !getPaint(id)) return fail('Cat tidak dikenal');
    if (!decorOpen(s)) return fail('Hias kamar buka setelah staf pertama direkrut');
    const status = paintStatus(s, room, id);
    if (status === 'on') return fail('Sudah dipakai');
    if (status === 'box') return fail(BOX_ONLY);
    if (status === 'shop') {
      const paid = spend(s, getPaint(id).cost);
      if (!paid.ok) return paid;
      s.paints.push(id);
    }
    room.paint = id;
    return { ok: true, bought: status === 'shop' };
  }

  // ---------------------------------------------------------------- Kotak kejutan

  const boxReady = (s) => !s.guide && decorOpen(s) && s.box.day < shiftDay(s);

  /** Barang yang masih bisa keluar dari kotak: semua cat dan dekorasi khusus kotak yang belum dimiliki. */
  const boxPool = (s) => PAINTS.filter((p) => !s.paints.includes(p.id)).map((p) => ({ kind: 'paint', id: p.id }))
    .concat(DECOR.filter((d) => d.box && !s.owned.includes(d.id)).map((d) => ({ kind: 'decor', id: d.id })));

  /** Membuka kotak hari ini. Isinya selalu koin dan hati, kadang ditambah barang baru; kotak pertama pasti berisi barang. */
  function openBox(s, rng) {
    if (!boxReady(s)) return fail(`Kado berikutnya datang jam 0${OPENING_HOUR}.00`);
    const pool = boxPool(s);
    const lucky = pool.length > 0 && (s.box.n === 0 || s.box.dry + 1 >= BOX.dry || rng() < BOX.chance);
    const item = lucky ? pick(pool, rng) : null;
    const coins = Math.round(eventUnit(s) * BOX.coins);
    if (item) (item.kind === 'paint' ? s.paints : s.owned).push(item.id);
    s.box = { day: shiftDay(s), n: s.box.n + 1, dry: item ? 0 : s.box.dry + 1 };
    addCoins(s, coins);
    s.hearts += BOX.hearts;
    return { ok: true, kind: item ? item.kind : 'coin', id: item && item.id, coins, hearts: BOX.hearts, left: boxPool(s).length };
  }

  /** Kamar yang disarankan untuk dihias: berpenghuni dulu, yang masih punya tempat, dari lantai bawah. */
  const roomToDecorate = (s) => {
    const free = s.rooms.filter((r) => roomDecor(r).length < SLOT_IDS.length);
    return free.find(isHome) || free[0] || s.rooms[0];
  };

  // ---------------------------------------------------------------- Kucing langganan

  /** Tingkat keakraban: { level 1-5, name, pay, left: kunjungan bahagia menuju tingkat berikutnya, next } */
  function bondOf(regular) {
    let i = 0;
    while (i < BONDS.length - 1 && regular.visits >= BONDS[i + 1].visits) i++;
    const next = BONDS[i + 1] || null;
    return { level: i + 1, name: BONDS[i].name, pay: BONDS[i].pay, next: next && next.name, left: next ? next.visits - regular.visits : 0 };
  }

  function regularChance(s, cat) {
    if (s.guide || s.regulars.length >= MAX_REGULARS) return 0;
    if (!s.regulars.length) return grown(s) >= REGULAR.floor && s.tipAge >= REGULAR.calm ? REGULAR.first : 0;
    return REGULAR.chance * (s.regulars.some((r) => r.type === cat.type) ? REGULAR.sameKind : 1);
  }

  /** Dipanggil saat tamu pulang bahagia: menambah keakraban langganan, atau mungkin jadi langganan baru. */
  function befriend(s, cat, rng, out) {
    const secret = secretType(cat.type);
    if (secret && !secretKnown(s, secret.id)) {
      const n = ++s.secrets[secret.id];
      s.tipAge = 0;
      if (n < SECRET.visits) out.push({ type: 'clue', id: secret.id, n });
      else out.push({ type: 'reveal', id: secret.id, regular: secretFriend(s, secret) });
      return;
    }
    const known = regularOf(s, cat);
    if (known) {
      const before = bondOf(known).level;
      known.visits++;
      if (secret) s.secrets[secret.id]++;
      const { level } = bondOf(known);
      if (level <= before) return;
      // Cerita milik jenisnya: kalau langganan sejenis sudah menceritakannya, tidak diulang.
      const told = s.regulars.some((r) => r !== known && r.type === known.type && bondOf(r).level >= level);
      out.push({ type: 'bond', regular: known, level, top: level === BONDS.length, told });
      return;
    }
    const chance = regularChance(s, cat);
    if (!chance || rng() >= chance) return;
    const regular = { name: cat.name, type: cat.type, trait: cat.trait, visits: 0 };
    s.regulars.push(regular);
    s.tipAge = 0; // perayaannya sudah menjelaskan, kartu lain menunggu
    out.push({ type: 'regular', regular });
  }

  /** Melepas langganan. Kalau dia sedang di hotel, dia tetap menginap sebagai tamu biasa. */
  function releaseRegular(s, name) {
    const before = s.regulars.length;
    s.regulars = s.regulars.filter((r) => r.name !== name);
    if (s.trip && s.trip.name === name) s.trip = null;
    return s.regulars.length < before ? { ok: true } : fail('Dia bukan langganan');
  }

  /** Di mana langganan ini sekarang: { place: 'room' | 'lobby' | 'trip' | 'branch' | 'away', roomId? }. 'branch' = di hotel lain (at) */
  function whereIs(s, name) {
    const room = s.rooms.find((r) => r.cat && r.cat.name === name);
    if (room) return { place: 'room', roomId: room.id };
    if (s.queue.some((g) => g.name === name)) return { place: 'lobby' };
    const away = Object.keys(s.others).find((at) => s.others[at].queue.concat(s.others[at].rooms.map((r) => r.cat).filter(Boolean)).some((c) => c.name === name));
    if (away) return { place: 'branch', at: away };
    return { place: s.trip && s.trip.name === name ? 'trip' : 'away' };
  }

  // ---------------------------------------------------------------- Misi

  const missionAt = (index) => MISSIONS[index] || ENDLESS_MISSION;

  function currentMission(s) {
    const m = missionAt(s.mission);
    const raw = m.stat ? s.stats[m.stat] - s.missionBase : m.value(s);
    const progress = clamp(raw, 0, m.goal);
    return { index: s.mission, text: m.text, goal: m.goal, reward: m.reward, progress, done: progress >= m.goal };
  }

  function claimMission(s) {
    const m = currentMission(s);
    if (!m.done) return fail('Misi belum selesai');
    addCoins(s, m.reward);
    s.mission++;
    const next = missionAt(s.mission);
    s.missionBase = next.stat ? s.stats[next.stat] : 0;
    if (s.guide === 'misi') s.guide = 'upgrade';
    return { ok: true, reward: m.reward };
  }

  // ---------------------------------------------------------------- Petunjuk: apa yang harus di-tap

  const GUIDE_LAST_STAY = 8; // detik; tamu panduan pulang tidak lama setelah dirawat
  const NEED_PLEA = { makan: 'lapar', bersih: 'mau mandi', main: 'bosan' };

  /** Pekerjaan paling berguna sekarang: balon, palu, tamu yang menunggu, atau memang tinggal menunggu. */
  function nextChore(s) {
    const needy = s.rooms.filter((r) => urgentNeed(r.cat))
      .sort((a, b) => a.cat.needs[urgentNeed(a.cat)] - b.cat.needs[urgentNeed(b.cat)])[0];
    if (needy) {
      const need = urgentNeed(needy.cat);
      return { kind: 'care', roomId: needy.id, need, text: needy.cat.name + ' ' + NEED_PLEA[need] + '. Tap balonnya' };
    }
    const broken = s.rooms.find((r) => r.broken);
    if (broken) return { kind: 'repair', roomId: broken.id, text: 'Kamar rusak. Tap palunya 3 kali' };
    if (s.queue.length && s.rooms.some((r) => !r.cat)) return { kind: 'guest', guestId: s.queue[0].id, text: 'Tap tamu ini' };
    const soon = nextVacancy(s);
    if (soon) {
      return { kind: 'wait', roomId: soon.roomId, text: getRoom(s, soon.roomId).cat.name + ' pulang ' + soon.seconds + ' detik lagi' };
    }
    return { kind: 'wait', roomId: null, text: 'Tunggu tamu datang' };
  }

  const TOUR_TEXT = {
    lihatKoin: ['coins', 'Ini koinmu, untuk naik level, membangun, dan menggaji staf.'],
    lihatHati: ['hearts', 'Ini hati dari tamu bahagia. Hati membuka lantai dan kucing baru.'],
    lihatMisi: ['mission', 'Ini misi sekarang. Selesaikan untuk dapat hadiah koin.'],
    lihatLobi: ['lobby', 'Ini lobi. Kucing yang mau menginap menunggu di sini.'],
    lihatKamar: ['room', 'Ini kamar kosong. Satu kamar untuk satu kucing.'],
  };

  /** Kamar berisi yang paling cepat pulang, dipakai langkah mood. */
  const soonHome = (s) => s.rooms.filter(isHome).sort((a, b) => a.cat.left - b.cat.left)[0] || null;

  /**
   * Sorotan yang hanya dibaca (kind 'look'), atau null bila langkah ini butuh aksi atau sasarannya belum ada.
   * Permainan dijeda selama sorotan ini tampil.
   */
  function guideInfo(s, selected) {
    const look = (spot, text, extra) => ({ kind: 'look', look: spot, text, info: true, ...extra });
    if (TOUR_TEXT[s.guide]) {
      const [spot, text] = TOUR_TEXT[s.guide];
      if (spot !== 'room') return look(spot, text);
      const room = s.rooms.find((r) => !r.cat && !r.broken) || s.rooms[0];
      return look(spot, room.cat ? 'Ini kamar. Satu kamar untuk satu kucing.' : text, { roomId: room.id });
    }
    if (s.guide === 'sifat') {
      const guest = s.queue.find((g) => g.id === selected);
      return guest ? look('guest', guest.name + ' sifatnya ' + TRAITS[guest.trait].name + ', bayar sekitar ' + basePay(guest) + ' koin.') : null;
    }
    if (s.guide === 'balon') {
      const room = s.rooms.find((r) => urgentNeed(r.cat) && !r.broken);
      return room ? look('bubble', 'Balon muncul saat kucing butuh sesuatu.', { roomId: room.id, legend: true }) : null;
    }
    if (s.guide === 'mood') {
      const room = soonHome(s);
      return room ? look('mood', 'Wajah ini moodnya. Makin bahagia, makin banyak koin dan hati.', { roomId: room.id }) : null;
    }
    if (s.guide === 'buku') return look('book', 'Lupa caranya? Buku Panduan selalu ada di tombol ini.');
    return null;
  }

  /** Kartu besar milik panduan: 'sambut', 'tutup', atau null. */
  const guideCard = (s) => (s.guide === 'sambut' || s.guide === 'tutup' ? s.guide : null);

  /** Maju dari langkah yang hanya dibaca. Langkah latihan tidak bisa dilompati lewat sini. */
  function guideNext(s) {
    if (!READ_STEPS.includes(s.guide)) return false;
    s.guide = GUIDE_STEPS[GUIDE_STEPS.indexOf(s.guide) + 1] || null;
    return true;
  }

  /** Dipanggil saat tamu dipilih: pertama kali, sifat dan bayarannya dijelaskan dulu. */
  function guidePick(s) {
    if (s.guide === 'taruh') s.guide = 'sifat';
  }

  /** Penanda langkah: { part, at, of } atau null. */
  function guideProgress(s) {
    const list = TOUR_STEPS.includes(s.guide) ? TOUR_STEPS : PLAY_STEPS.includes(s.guide) ? PLAY_STEPS : null;
    return list && { part: list === TOUR_STEPS ? 'Kenalan' : 'Latihan', at: list.indexOf(s.guide) + 1, of: list.length };
  }

  /**
   * Sasaran penunjuk panduan: { kind, text, roomId?, guestId?, need?, info? } atau null.
   * kind 'wait' berarti tidak ada yang perlu di-tap. selected = id tamu yang sedang dipilih.
   */
  function guideTarget(s, selected) {
    if (!s.guide || guideCard(s)) return null;
    const info = guideInfo(s, selected);
    if (info) return info;
    const guest = s.queue.find((g) => g.id === selected);
    // Balon pertama didahulukan: hotel menunggu balon itu di-tap walau ada tamu terpilih.
    if (guest && !guideHolds(s)) {
      const top = rankRooms(s, guest)[0];
      if (top) return { kind: 'room', roomId: top.roomId, text: 'Tap kamar ini untuk memasukkan ' + guest.name };
    }
    const chore = nextChore(s);
    if (chore.kind === 'guest' && ['taruh', 'sifat', 'kamar'].includes(s.guide)) chore.text = 'Tap kucing ini untuk memilihnya';
    if (s.guide === 'taruh' && chore.kind === 'wait' && chore.roomId) chore.text = 'Kamar penuh. ' + chore.text;
    if (s.guide === 'misi' && currentMission(s).done) return { kind: 'mission', text: 'Misi beres. Tap untuk ambil hadiahnya' };
    if (s.guide === 'upgrade') {
      const room = cheapestUpgrade(s);
      if (room && s.coins >= roomUpgradeCost(room)) {
        return { kind: 'upgrade', roomId: room.id, text: 'Koinmu cukup. Buka tab Bangun' };
      }
      if (currentMission(s).done) return { kind: 'mission', text: 'Misi beres. Tap untuk ambil hadiahnya' };
      if (chore.kind === 'wait' && room) chore.text += '. Kumpulkan ' + roomUpgradeCost(room) + ' koin';
    }
    if ((s.guide === 'balon' || s.guide === 'rawat') && chore.kind !== 'care') {
      const home = s.rooms.find(isHome);
      if (home) return { kind: 'wait', roomId: home.id, text: 'Lihat, sebentar lagi ' + home.cat.name + ' minta sesuatu' };
    }
    if (s.guide === 'pulang' && chore.kind !== 'care') {
      const soon = nextVacancy(s);
      if (soon && soon.kind === 'wait') {
        return { kind: 'wait', roomId: soon.roomId, text: getRoom(s, soon.roomId).cat.name + ' pulang dan bayar ' + soon.seconds + ' detik lagi' };
      }
    }
    return chore;
  }

  /** Melewati langkah yang sudah tidak punya aksi, supaya panduan tidak pernah macet. */
  function syncGuide(s) {
    if (s.guide === 'mood' && !soonHome(s)) s.guide = 'pulang';
    if (s.guide === 'misi' && !currentMission(s).done) s.guide = 'upgrade';
    if (s.guide === 'upgrade') {
      const room = cheapestUpgrade(s);
      // Pemain yang mengulang panduan di hotel besar tidak disuruh menabung lama.
      if (!room || (maxRoomLevel(s) > 1 && s.coins < roomUpgradeCost(room))) s.guide = 'buku';
    }
  }

  function startGuide(s) { s.guide = GUIDE_STEPS[0]; }
  function skipGuide(s) { s.guide = null; s.tipAge = 0; }

  /** "Ulangi panduan": panduan awal dari nol dan semua pelajaran muncul lagi. */
  function replayGuide(s) {
    if (atBranch(s)) visit(s, 'kota'); // panduannya berlangsung di Hotel Kota
    startGuide(s);
    s.seen = { buku: true };
    s.tips = true;
  }

  /** Selama balon pertama menunggu di-tap, tamu di kamar ikut menunggu. */
  const guideHolds = (s) => (s.guide === 'balon' || s.guide === 'rawat') && s.rooms.some((r) => urgentNeed(r.cat));

  /** Tempat mengerjakan misi yang sedang berjalan. kind 'sheet' membuka lembar dan menyorot barisnya. */
  function missionTarget(s) {
    const go = missionAt(s.mission).go;
    if (go === 'lantai') return { kind: 'sheet', sheet: 'bangun', row: 'floor' };
    if (go === 'kamar') {
      const top = s.rooms.slice().sort((a, b) => b.level - a.level || a.floor - b.floor)[0];
      return { kind: 'sheet', sheet: 'bangun', row: top.id };
    }
    if (STAFF[go]) {
      return grown(s) >= STAFF[go].floor ? { kind: 'sheet', sheet: 'staf', row: go } : { kind: 'sheet', sheet: 'bangun', row: 'floor' };
    }
    if (go === 'sultan' || go === 'album') {
      const wanted = s.queue.find((g) => (go === 'sultan' ? g.trait === 'sultan' : !s.album[g.type]));
      if (wanted) return { kind: 'guest', guestId: wanted.id, text: go === 'sultan' ? 'Ini tamu Sultan. Tap dia' : 'Jenis ini belum ada di album. Tap dia' };
      if (go === 'album') {
        const missing = CATS.find((c) => !s.album[c.id]);
        return { kind: 'sheet', sheet: 'album', id: 'jenis', row: (missing || CATS[0]).id };
      }
      return { kind: 'wait', roomId: null, text: 'Tunggu tamu Sultan datang ke lobi' };
    }
    if (go === 'hias') {
      if (!decorOpen(s)) return grown(s) >= STAFF.perawat.floor ? { kind: 'sheet', sheet: 'staf', row: 'perawat' } : { kind: 'sheet', sheet: 'bangun', row: 'floor' };
      return { kind: 'room', roomId: roomToDecorate(s).id, text: 'Tap kamar ini, lalu Hias kamar' };
    }
    if (go === 'akrab' && s.regulars.length) {
      const guest = s.queue.find((g) => regularOf(s, g));
      const room = s.rooms.find((r) => urgentNeed(r.cat) && regularOf(s, r.cat));
      if (room) return { kind: 'care', roomId: room.id, need: urgentNeed(room.cat), text: 'Rawat ' + room.cat.name + ' supaya pulang bahagia' };
      if (guest && freeRoom(s)) return { kind: 'guest', guestId: guest.id, text: 'Ini langgananmu. Tap dia' };
      const closest = s.regulars.slice().sort((a, b) => b.visits - a.visits)[0];
      return { kind: 'sheet', sheet: 'album', id: 'langganan', row: closest.name };
    }
    if (go === 'rawat') {
      const chore = nextChore(s);
      const home = s.rooms.find(isHome);
      if (chore.kind !== 'care' && home) return { kind: 'wait', roomId: home.id, text: 'Tunggu balon muncul, lalu tap' };
      return chore;
    }
    return nextChore(s);
  }

  // ---------------------------------------------------------------- Pelajaran saat pertama kali muncul

  /** Sasaran untuk kejadian yang sedang berlangsung, atau null. */
  function eventTarget(s) {
    if (!s.event) return null;
    if (s.event.kind === 'kabur') return { kind: 'runaway', floor: s.event.floor, text: 'Tangkap kucing yang kabur ini' };
    if (s.event.kind === 'rusuh') return { kind: 'calm', text: 'Tap Tenangkan ' + (RIOT_TAPS - s.event.taps) + ' kali' };
    if (s.event.kind === 'inspektur') {
      const dirty = s.rooms.filter((r) => isHome(r) && r.cat.needs.bersih <= 92).sort((a, b) => a.cat.needs.bersih - b.cat.needs.bersih)[0];
      return dirty ? { kind: 'room', roomId: dirty.id, text: 'Tap kamar ini, lalu mandikan ' + dirty.cat.name } : null;
    }
    const chore = nextChore(s);
    return chore.kind === 'guest' ? chore : null;
  }

  const freeRoom = (s) => s.rooms.find((r) => !r.cat && !r.broken) || null;
  const pct = (n) => Math.round(n * 100) + '%';
  const chosenGuest = (s, ctx) => s.queue.find((g) => g.id === ctx.selected) || null;

  function traitLesson(trait, title, text) {
    return {
      id: trait, gap: 4, title, text,
      when: (s, ctx) => { const g = chosenGuest(s, ctx); return Boolean(g && g.trait === trait); },
      target: (s, ctx) => {
        const top = rankRooms(s, chosenGuest(s, ctx))[0];
        return top && !top.issue ? { kind: 'room', roomId: top.roomId, text: 'Kamar ini cocok untuknya' } : null;
      },
    };
  }

  function facilityLesson(id, title) {
    const floor = FLOORS.findIndex((f) => f && f.facility === id);
    const f = FACILITIES[id];
    const word = { dapur: 'lapar', salon: 'kusam', mainan: 'bosan' }[id];
    const effect = f.need ? 'Semua kucing jadi ' + word + ' ' + pct(f.slow[1]) + ' lebih lambat.' : 'Mood semua tamu +' + f.mood[1] + ' dan bayaran +' + pct(f.pay[1]) + '.';
    return {
      id, gap: TIP_GAP, title, text: effect + ' Tap ruangannya untuk menaikkan levelnya.',
      when: (s) => !atBranch(s) && s.facilities[id] >= 1,
      target: () => ({ kind: 'fac', floor, text: FACILITIES[id].name + ' ada di sini' }),
    };
  }

  const TIP_GAP = 20; // detik bermain di antara dua kartu biasa
  const MAX_TIP_AGE = 3600;
  const LOW_PATIENCE = 0.4;

  /**
   * Urut dari yang paling mendesak. gap = jeda minimal sejak kartu sebelumnya,
   * when = sedang relevan, target = yang ditunjuk setelah "Mengerti".
   */
  const LESSONS = [
    ['kabur', 'Ada yang kabur!', 'Seekor kucing bersembunyi di lantai lain. Cari dan tap dia sebelum ' + EVENT_TIME.kabur + ' detik habis. Hadiahnya koin dan ' + EVENT_HEARTS + ' hati.'],
    ['rusuh', 'Kerusuhan!', 'Kucing berantem, mood dan kebersihannya turun. Tap tombol Tenangkan ' + RIOT_TAPS + ' kali.'],
    ['inspektur', 'Inspektur datang', 'Dia menilai kebersihan dalam ' + EVENT_TIME.inspektur + ' detik. Jaga rata-rata seluruh hotel minimal ' + INSPECT.pass + '%: mandikan yang kusam, perbaiki kamar rusak.'],
    ['viral', 'Hotelmu viral!', 'Selama ' + EVENT_TIME.viral + ' detik, tamu datang ' + VIRAL_SPEED + ' kali lebih cepat dan bayar ' + pct(VIRAL_PAY - 1) + ' lebih. Isi semua kamar kosong!'],
  ].map(([id, title, text]) => ({ id, title, text, gap: 1.5, when: (s) => Boolean(s.event && s.event.kind === id), target: eventTarget })).concat([
    {
      id: 'rusak', gap: 3, title: 'Kamar rusak',
      text: 'Kamar rusak bikin mood turun dan tidak bisa diisi tamu baru. Tap palunya ' + REPAIR_TAPS + ' kali, gratis.',
      when: (s) => s.rooms.some((r) => r.broken),
      target: (s) => ({ kind: 'repair', roomId: s.rooms.find((r) => r.broken).id, text: 'Tap palunya ' + REPAIR_TAPS + ' kali' }),
    },
    traitLesson('rakus', 'Tamu Rakus', 'Cepat sekali lapar, tapi bayar ' + pct(TRAITS.rakus.pay - 1) + ' lebih. Siap-siap sering memberi makan.'),
    traitLesson('mager', 'Tamu Mager', 'Jarang minta main dan paling santai. Cocok ditaruh di kamar mana saja.'),
    traitLesson('barbar', 'Tamu Barbar', 'Bayar ' + pct(TRAITS.barbar.pay - 1) + ' lebih, tapi kadang merusak kamar. Jangan taruh di sebelah Penakut.'),
    traitLesson('sultan', 'Tamu Sultan', 'Bayar ' + pct(TRAITS.sultan.pay - 1) + ' lebih, tapi ngambek di kamar bawah Lv ' + SULTAN_LEVEL + '. Pilih kamar terbagus atau tolak saja.'),
    traitLesson('penakut', 'Tamu Penakut', 'Moodnya turun kalau di sebelahnya ada Barbar. Taruh dia di lantai lain dari si Barbar.'),
    {
      id: 'sabar', gap: 6, title: 'Tamu mulai bosan',
      text: 'Garis di bawah kartu tamu adalah sisa sabarnya. Kalau habis dia pergi, tapi kamu tidak didenda.',
      when: (s) => Boolean(freeRoom(s)) && s.queue.some((g) => g.patience < g.maxPatience * LOW_PATIENCE),
      target: (s) => ({ kind: 'guest', guestId: s.queue.slice().sort((a, b) => a.patience / a.maxPatience - b.patience / b.maxPatience)[0].id, text: 'Dahulukan tamu ini' }),
    },
    {
      id: 'offline', gap: 0, title: 'Hotel jalan terus',
      text: 'Saat kamu pergi, hotel tetap menabung koin sampai ' + OFFLINE_CAP / 3600 + ' jam. Kucing tetap aman dan gaji staf tidak dipotong.',
      when: (s, ctx) => Boolean(ctx.offline),
      target: () => null,
    },
    {
      id: 'istirahat', gap: 6, title: 'Staf istirahat',
      text: 'Koinmu kurang untuk gajinya, jadi dia berhenti dulu. Kumpulkan koin, nanti dia kerja lagi sendiri.',
      when: (s) => STAFF_IDS.some((id) => s.staff[id].resting),
      target: (s) => { const chore = nextChore(s); return chore.kind === 'wait' ? null : chore; },
    },
    {
      id: 'rawatSemua', gap: 6, title: 'Rawat semua',
      text: 'Satu tap merawat semua kucing yang balonnya muncul. Setelah dipakai, tunggu ' + CARE_ALL_WAIT + ' detik.',
      when: (s) => careAllStatus(s).ready,
      target: () => ({ kind: 'careall', text: 'Tap untuk merawat semuanya' }),
    },
    {
      id: 'penuh', gap: TIP_GAP, title: 'Hotel penuh',
      text: 'Semua kamar terisi. Tunggu satu tamu pulang. Kalau garis kuning di bawah kamar sudah penuh, kamarnya kosong lagi.',
      when: (s) => s.queue.length > 0 && !s.rooms.some((r) => r.broken) && s.rooms.every((r) => r.cat),
      target: (s) => { const soon = nextVacancy(s); return soon ? { kind: 'wait', roomId: soon.roomId, text: 'Ini yang paling cepat kosong' } : null; },
    },
    {
      id: 'lantai2', gap: TIP_GAP, title: 'Lantai 2 bisa dibangun',
      text: 'Hati dan koinmu sudah cukup. Lantai baru memberi 2 kamar, Dapur, dan membuka tab Staf.',
      when: (s) => grown(s) === 1 && s.hearts >= FLOORS[2].hearts && s.coins >= FLOORS[2].cost,
      target: () => ({ kind: 'lot', text: 'Tap untuk membangun lantai 2' }),
    },
    facilityLesson('dapur', 'Dapur sudah buka'),
    {
      id: 'staf', gap: TIP_GAP, title: 'Saatnya punya staf',
      text: 'Perawat memberi makan otomatis. Biayanya ' + STAFF.perawat.cost + ' koin, lalu gaji ' + STAFF.perawat.wage + ' koin tiap menit.',
      when: (s) => grown(s) >= STAFF.perawat.floor && !totalWage(s),
      target: () => ({ kind: 'tab', tab: 'staf', text: 'Rekrut staf di sini' }),
    },
    {
      // Terbuka oleh staf pertama; jedanya panjang supaya stafnya sempat terlihat bekerja dulu.
      id: 'hias', gap: 40, title: 'Kamar bisa dihias',
      text: 'Tiap dekorasi menaikkan mood tamu di kamar itu. Beli sekali, lalu pasang di semua kamar.',
      when: (s) => decorOpen(s) && !s.owned.length && DECOR.some((d) => d.cost <= s.coins && d.hearts <= s.hearts),
      target: (s) => ({ kind: 'room', roomId: roomToDecorate(s).id, text: 'Tap kamar ini, lalu Hias kamar' }),
    },
    {
      id: 'langganan', gap: 12, title: 'Langganan datang!',
      text: 'Tanda tapak berarti dia langganan. Buat dia pulang bahagia supaya makin akrab dan bayar lebih banyak.',
      when: (s) => Boolean(freeRoom(s)) && s.queue.some((g) => regularOf(s, g)),
      target: (s) => { const g = s.queue.find((x) => regularOf(s, x)); return { kind: 'guest', guestId: g.id, text: 'Ini ' + g.name + '. Tap dia' }; },
    },
    {
      id: 'misterius', gap: 6, title: 'Siapa itu?',
      text: 'Tamu ini tidak mau menyebut namanya. Buat dia pulang bahagia ' + SECRET.visits + ' kali supaya rahasianya terbuka. Dia datang sekali sehari.',
      when: (s) => Boolean(freeRoom(s)) && s.queue.some((g) => isHidden(s, g.type)),
      target: (s) => ({ kind: 'guest', guestId: s.queue.find((g) => isHidden(s, g.type)).id, text: 'Tap tamu misterius ini' }),
    },
    {
      id: 'foto', gap: 1, title: 'Ada momen lucu!',
      text: 'Kamera muncul sebentar di kamar tamu. Tap kameranya sebelum hilang, fotonya tersimpan di Album.',
      when: (s) => Boolean(s.snap),
      target: (s) => ({ kind: 'snap', roomId: s.snap.roomId, text: 'Tap kameranya' }),
    },
    {
      id: 'suka', gap: 12, title: 'Dia suka ini!',
      text: 'Tanda hati berarti dekorasi itu kesukaannya. Moodnya naik lebih banyak dari dekorasi biasa.',
      when: (s) => s.rooms.some(likesHere),
      target: (s) => ({ kind: 'look', look: 'like', roomId: s.rooms.find(likesHere).id, text: 'Ini tanda sukanya' }),
    },
    facilityLesson('salon', 'Salon sudah buka'),
    facilityLesson('mainan', 'Ruang Main sudah buka'),
    facilityLesson('klinik', 'Klinik Sultan sudah buka'),
    {
      id: 'jenis', gap: TIP_GAP, title: 'Kucing jenis baru!',
      text: 'Jenis ini belum pernah menginap. Terima dia supaya masuk Album; makin banyak hati, makin banyak jenis yang datang.',
      when: (s) => albumCount(s) > 0 && Boolean(freeRoom(s)) && s.queue.some((g) => isNewKind(s, g)),
      target: (s) => ({ kind: 'guest', guestId: s.queue.find((g) => isNewKind(s, g)).id, text: 'Ini tamu jenis baru' }),
    },
    {
      id: 'pantai', gap: TIP_GAP, title: 'Cabang Pantai menunggu!',
      text: 'Syaratnya sudah lengkap dan koinmu cukup. Buka hotel kedua di tepi laut dari tab Menu.',
      when: (s) => branchReady(s, 'pantai'),
      target: () => ({ kind: 'tab', tab: 'lain', text: 'Cabang Pantai ada di sini' }),
    },
    {
      id: 'gunung', gap: TIP_GAP, title: 'Cabang Gunung menunggu!',
      text: 'Syaratnya sudah lengkap dan koinmu cukup. Buka penginapan bersalju dari tab Menu.',
      when: (s) => branchReady(s, 'gunung'),
      target: () => ({ kind: 'tab', tab: 'lain', text: 'Cabang Gunung ada di sini' }),
    },
    {
      id: 'cilik', gap: 12, title: 'Ada yang bawa anak!',
      text: 'Kadang tamu datang bersama anaknya. Tap si kecil untuk melihat tingkahnya. Dia masuk Album dan memberi hati.',
      when: (s) => s.rooms.some(kidHere),
      target: (s) => ({ kind: 'kid', roomId: s.rooms.find(kidHere).id, text: 'Tap si kecil' }),
    },
    {
      id: 'kucingku', gap: TIP_GAP, title: 'Mau punya kucing sendiri?',
      text: 'Pilih bentuk, warna, dan namanya. Dia tinggal di hotelmu dan bisa dielus tiap hari.',
      when: (s) => petOpen(s) && !s.pet && grown(s) >= 3 && s.regulars.length > 0, // tidak menyela kenalan dengan langganan
      target: () => ({ kind: 'tab', tab: 'lain', text: 'Kucingku ada di sini' }),
    },
    // Bukan kartu: hanya penunjuk kecil untuk pemain lama bahwa bukunya sekarang ada.
    { id: 'buku', gap: 2, note: true, title: 'Buku Panduan', text: '', when: () => true, target: () => ({ kind: 'book', text: 'Baru: Buku Panduan. Semua penjelasan ada di sini' }) },
  ]);

  const likesHere = (room) => isHome(room) && Boolean(likedDecor(room, room.cat.type));
  const isNewKind = (s, g) => !secretType(g.type) && !s.album[g.type] && !s.rooms.some((r) => r.cat && r.cat.type === g.type);

  /**
   * Pelajaran yang pantas tampil sekarang, atau null. Fungsi murni: tidak mengubah state.
   * ctx: { selected: id tamu terpilih, offline: baru kembali dan mendapat koin }
   */
  function nextLesson(s, ctx = {}) {
    if (s.guide || !s.tips) return null;
    const l = LESSONS.find((x) => !s.seen[x.id] && s.tipAge >= x.gap && x.when(s, ctx));
    return l ? { id: l.id, title: l.title, text: l.text, note: Boolean(l.note) } : null;
  }

  /** Menandai sudah dibaca dan mengembalikan sasaran yang ditunjuk, atau null kalau tidak ada lagi. */
  function learn(s, id, ctx = {}) {
    const l = LESSONS.find((x) => x.id === id);
    if (!l) return null;
    s.seen[id] = true;
    s.tipAge = 0;
    return l.when(s, ctx) ? l.target(s, ctx) : null;
  }

  /** Pelajaran yang jelas sudah dikenal pemain lama, dibaca dari progresnya. */
  function knownLessons(s) {
    const seen = {};
    const know = (yes, ...ids) => { if (yes) ids.forEach((id) => { seen[id] = true; }); };
    know(s.stats.served >= 5, 'sabar', 'penuh', 'offline');
    know(s.stats.served >= 12, 'rakus', 'mager', 'barbar', 'penakut', 'rusak');
    know(s.stats.sultan > 0, 'sultan');
    know(Boolean(s.lastEvent), s.lastEvent);
    know(s.stats.events >= 5, 'rusuh', 'inspektur', 'viral');
    know(s.stats.events >= 5 && s.floors >= 2, 'kabur');
    know(s.floors >= 2, 'lantai2');
    know(totalWage(s) > 0 || s.floors >= 3, 'staf');
    know(s.floors >= 3, 'istirahat');
    know(s.floors >= CARE_ALL_FLOOR, 'rawatSemua');
    know(albumCount(s) >= 2, 'jenis');
    Object.keys(FACILITIES).forEach((id) => know(s.facilities[id] > 0, id));
    return seen;
  }

  // ---------------------------------------------------------------- Buku Panduan

  /** Jawaban untuk "Bingung harus apa?": satu saran paling berguna sekarang, selalu ada teksnya. */
  function advice(s) {
    const event = eventTarget(s);
    if (event) return event;
    if (currentMission(s).done) return { kind: 'mission', text: 'Ambil hadiah misimu' };
    const chore = nextChore(s);
    if (chore.kind === 'care' || chore.kind === 'repair') return chore;
    const floor = floorCost(s);
    if (floor && s.hearts >= floor.hearts && s.coins >= floor.cost) return { kind: 'lot', text: 'Bangun lantai ' + (s.floors + 1) + ', kamu sudah mampu' };
    if (chore.kind === 'guest') return { ...chore, text: 'Masukkan tamu ke kamar kosong' };
    const room = affordableUpgrade(s);
    if (room) return { kind: 'sheet', sheet: 'bangun', row: room.id, text: 'Naikkan kamar ' + room.id };
    return chore;
  }

  /** Tempat mempraktikkan sebuah bab, atau null kalau sekarang tidak ada sasarannya. */
  function bookTarget(s, chapter) {
    const chore = nextChore(s);
    if (chapter === 'taruh') {
      return s.queue.length && freeRoom(s) ? { kind: 'guest', guestId: s.queue[0].id, text: 'Tap kucing ini, lalu pilih kamar' } : null;
    }
    if (chapter === 'rawat') return chore.kind === 'care' ? chore : null;
    if (chapter === 'mood') {
      const room = soonHome(s);
      return room ? { kind: 'look', look: 'mood', roomId: room.id, text: 'Ini mood ' + room.cat.name } : null;
    }
    if (chapter === 'sifat') return s.queue.length ? { kind: 'look', look: 'trait', guestId: s.queue[0].id, text: 'Sifatnya tertulis di sini' } : null;
    if (chapter === 'kamar') return { kind: 'tab', tab: 'bangun', text: 'Naikkan kamar dari tab ini' };
    if (chapter === 'lantai') return floorCost(s) ? { kind: 'lot', text: 'Lantai berikutnya dibangun di sini' } : null;
    if (chapter === 'staf') return tabLock(s, 'staf') ? null : { kind: 'tab', tab: 'staf', text: 'Rekrut dan latih staf di sini' };
    if (chapter === 'langganan') {
      return s.regulars.length ? { kind: 'sheet', sheet: 'album', id: 'langganan', row: s.regulars[0].name } : null;
    }
    if (chapter === 'hias') return decorOpen(s) ? { kind: 'room', roomId: roomToDecorate(s).id, text: 'Tap kamar ini, lalu Hias kamar' } : null;
    if (chapter === 'kejadian') return eventTarget(s);
    if (chapter === 'misi') return { kind: 'mission', text: currentMission(s).done ? 'Tap untuk ambil hadiahnya' : 'Tap misi untuk ditunjukkan tempatnya' };
    if (chapter === 'tips') return advice(s);
    return null;
  }

  /** Syarat tab yang belum berguna, atau null kalau sudah terbuka. */
  function tabLock(s, id) {
    if (id === 'staf' && grown(s) < STAFF.perawat.floor) return 'Staf buka setelah lantai ' + STAFF.perawat.floor + ' dibangun';
    if (id === 'main' && s.guide) return 'Menu buka setelah panduan selesai';
    if (id === 'album' && !albumCount(s)) return 'Album buka setelah tamu pertama pulang';
    return null;
  }

  // ---------------------------------------------------------------- Satu sorotan dalam satu waktu

  /** Tab yang isinya bisa dibeli sekarang, yang paling penting dulu. */
  function tabNews(s) {
    const floor = floorCost(s);
    const build = (floor && s.hearts >= floor.hearts && s.coins >= floor.cost) || affordableUpgrade(s)
      || Object.keys(FACILITIES).some((id) => facilityCost(s, id) !== null && facilityCost(s, id) <= s.coins);
    const hire = STAFF_IDS.some((id) => !s.staff[id].level && grown(s) >= STAFF[id].floor && s.coins >= staffCost(s, id));
    return [build && 'bangun', hire && 'staf'].filter(Boolean);
  }

  /**
   * Satu-satunya hal yang boleh tampil mencolok sekarang, atau null. Sisanya tetap bisa di-tap, tapi tenang.
   * Urutan: panduan, tamu yang sedang dipilihkan kamar, kejadian, balon, misi selesai, tab.
   * ctx: { selected: id tamu terpilih, pointing: ada penunjuk yang sedang tampil }
   */
  function spotlight(s, ctx = {}) {
    if (s.guide || ctx.pointing) return { kind: 'panduan' };
    if (chosenGuest(s, ctx)) return { kind: 'pilih' };
    if (s.event) return { kind: 'kejadian' };
    const lowest = (r) => Math.min(...NEEDS.map((n) => r.cat.needs[n]));
    const room = s.rooms.filter((r) => !r.broken && urgentNeed(r.cat)).sort((a, b) => lowest(a) - lowest(b))[0] || s.rooms.find((r) => r.broken);
    if (room) return { kind: 'balon', roomId: room.id };
    if (currentMission(s).done) return { kind: 'misi' };
    const tab = tabNews(s)[0];
    return tab ? { kind: 'tab', tab } : null;
  }

  const MAX_WAITING = 2; // pesan yang boleh menunggu di belakang pesan yang tampil

  /**
   * Antrean pesan singkat. list[0] sedang tampil, sisanya menunggu; hasilnya antrean baru.
   * rank: 'jawab' = balasan atas tap, langsung tampil; 'kabar' = penting, boleh menunggu; 'obrolan' = dibuang kalau ramai.
   */
  function queueToast(list, item) {
    if (item.rank === 'jawab') {
      const waiting = list.filter((x) => x.rank === 'kabar' && x.text !== item.text);
      return [item].concat(waiting.slice(0, MAX_WAITING));
    }
    if (list.some((x) => x.text === item.text)) return list;
    if (!list.length) return [item];
    if (item.rank !== 'kabar' || list.length > MAX_WAITING) return list;
    return list.concat(item);
  }

  // ---------------------------------------------------------------- Kejadian acak

  function eventAllowed(s, kind) {
    const home = s.rooms.filter(isHome).length;
    if (kind === 'kabur') return s.floors >= 2 && home >= 1;
    if (kind === 'rusuh') return home >= 2;
    return true;
  }

  function startEvent(s, kind, rng, out) {
    if (s.event || !eventAllowed(s, kind)) return false;
    const event = { kind, left: EVENT_TIME[kind] };
    const home = s.rooms.filter(isHome);
    if (kind === 'kabur') {
      const room = pick(home, rng);
      const others = [];
      for (let f = 1; f <= s.floors; f++) if (f !== room.floor) others.push(f);
      room.cat.away = true;
      event.room = room.id;
      event.floor = pick(others, rng);
      event.spot = Math.floor(rng() * 3) % 3; // 0 fasilitas, 1 kamar A, 2 kamar B
    }
    if (kind === 'rusuh') {
      const pool = home.slice();
      event.rooms = [];
      event.taps = 0;
      while (pool.length && event.rooms.length < 3) {
        const room = pool.splice(Math.floor(rng() * pool.length) % pool.length, 1)[0];
        event.rooms.push(room.id);
        room.cat.needs.bersih = clamp(room.cat.needs.bersih - 35, 0, 100);
        room.cat.mood = clamp(room.cat.mood - 15, 0, 100);
      }
    }
    s.event = event;
    s.lastEvent = kind;
    s.stats.events++;
    out.push({ type: 'event', kind, event });
    return true;
  }

  function endEvent(s, rng) {
    s.event = null;
    s.nextEvent = between(75, 130, rng);
  }

  function findRunaway(s, rng) {
    const e = s.event;
    if (!e || e.kind !== 'kabur') return fail('Tidak ada yang kabur');
    const room = getRoom(s, e.room);
    const coins = eventUnit(s);
    if (room && room.cat) {
      room.cat.away = false;
      room.cat.mood = clamp(room.cat.mood + 15, 0, 100);
    }
    addCoins(s, coins);
    s.hearts += EVENT_HEARTS;
    endEvent(s, rng);
    return { ok: true, coins, hearts: EVENT_HEARTS, roomId: e.room };
  }

  function calmRiot(s, rng) {
    const e = s.event;
    if (!e || e.kind !== 'rusuh') return fail('Tidak ada kerusuhan');
    e.taps++;
    if (e.taps < RIOT_TAPS) return { ok: true, done: false, left: RIOT_TAPS - e.taps };
    const coins = eventUnit(s);
    e.rooms.forEach((id) => {
      const room = getRoom(s, id);
      if (room && room.cat) room.cat.mood = clamp(room.cat.mood + 12, 0, 100);
    });
    addCoins(s, coins);
    s.hearts += EVENT_HEARTS;
    endEvent(s, rng);
    return { ok: true, done: true, coins, hearts: EVENT_HEARTS };
  }

  function finishInspection(s) {
    const score = Math.round(averageClean(s));
    if (score >= INSPECT.pass) s.today.inspect = Math.max(s.today.inspect, score);
    if (score >= INSPECT.pass) {
      const coins = eventUnit(s) * INSPECT.reward;
      addCoins(s, coins);
      s.hearts += INSPECT.hearts;
      return { type: 'inspection', passed: true, score, coins, hearts: INSPECT.hearts };
    }
    // Denda ringan: paling banyak 10% uang dan tidak lebih dari satu bayaran tamu.
    const coins = Math.min(Math.floor(s.coins * INSPECT.fine), eventUnit(s));
    addCoins(s, -coins);
    return { type: 'inspection', passed: false, score, coins, hearts: 0 };
  }

  function tickEvent(s, dt, rng, out) {
    if (!s.event) {
      if (s.guide) return; // panduan tidak diganggu kejadian
      s.nextEvent -= dt;
      if (s.nextEvent > 0 || s.t < FIRST_EVENT_AT) return;
      const allowed = EVENT_NAMES.filter((k) => eventAllowed(s, k));
      const fresh = allowed.filter((k) => k !== s.lastEvent);
      startEvent(s, pick(fresh.length ? fresh : allowed, rng), rng, out);
      return;
    }
    const e = s.event;
    // Saat panduan diulang, kejadian ikut menunggu. Viral tetap berjalan supaya bonusnya tidak bisa ditahan.
    if (s.guide && e.kind !== 'viral') return;
    e.left -= dt;
    if (e.left > 0) return;
    if (e.kind === 'kabur') {
      const room = getRoom(s, e.room);
      if (room && room.cat) {
        room.cat.away = false;
        room.cat.mood = clamp(room.cat.mood - 15, 0, 100);
      }
    }
    if (e.kind === 'inspektur') out.push(finishInspection(s));
    else out.push({ type: 'eventEnd', kind: e.kind });
    endEvent(s, rng);
  }

  // ---------------------------------------------------------------- Waktu berjalan

  const GUEST_INTERVAL = [0, 6, 5, 4.4, 3.9, 3.5];

  function tickQueue(s, dt, rng, out) {
    // Tamu tidak keburu pergi selama pemain masih belajar.
    const wait = dt * (s.rooms.some((r) => !r.cat) ? 1 : FULL_PATIENCE);
    if (!s.guide) s.queue.forEach((g) => { g.patience -= wait; });
    const gone = s.queue.filter((g) => g.patience <= 0);
    if (gone.length) {
      s.queue = s.queue.filter((g) => g.patience > 0);
      gone.forEach((g) => out.push({ type: 'guestLeft', guest: g }));
    }
    if (s.queue.length >= MAX_QUEUE) return;
    s.nextGuest -= dt * (isViral(s) ? VIRAL_SPEED : 1) * dayGuests(s);
    if (s.nextGuest > 0) return;
    const secret = secretDue(s);
    if (secret) s.secretDay = shiftDay(s);
    const guest = secret ? makeGuest(s, secret.id, secret.trait, SECRET.name, SECRET.patience) : randomGuest(s, rng);
    s.queue.push(guest);
    s.nextGuest = GUEST_INTERVAL[s.floors] * between(0.7, 1.3, rng);
    out.push({ type: 'guest', guest });
  }

  function tickRoom(s, room, dt, rng, out) {
    if (!isHome(room)) return;
    const cat = room.cat;
    NEEDS.forEach((need) => {
      cat.needs[need] = clamp(cat.needs[need] - decayRate(s, room, need) * dt, 0, 100);
    });
    const gap = moodTarget(s, room) - cat.mood;
    cat.mood = clamp(cat.mood + clamp(gap, -3 * dt, 4 * dt), 0, 100);

    if (cat.trait === 'barbar' && !room.broken && rng() < 0.012 * dt) {
      room.broken = true;
      room.repair = 0;
      out.push({ type: 'broken', roomId: room.id, name: cat.name });
    }

    cat.left -= dt;
    if (cat.left <= 0) checkout(s, room, rng, out);
  }

  /** Hal yang mungkin ditulis tamu ini, sesuai yang benar-benar terjadi. Isinya kunci teks di stories.js. */
  function reviewAbout(s, room, face) {
    const { cat } = room;
    const glad = face === 'happy' || face === 'ok';
    if (glad) {
      const list = [face === 'happy' ? 'bahagia' : 'lumayan'];
      if (likedDecor(room, cat.type)) list.push('suka');
      if (room.level === 1) list.push('kardus');
      if (room.level >= MAX_ROOM_LEVEL) list.push('mewah');
      if (barbarNextDoor(s, room)) list.push('tetangga');
      if (regularOf(s, cat)) list.push('langganan');
      if (themeId(s)) list.push(themeId(s));
      return list;
    }
    if (room.broken) return ['rusak'];
    if (cat.trait === 'penakut' && barbarNextDoor(s, room)) return ['tetangga'];
    if (cat.trait === 'sultan' && room.level < SULTAN_LEVEL) return ['sempit'];
    return [NEEDS.reduce((a, b) => (cat.needs[b] < cat.needs[a] ? b : a))];
  }

  function writeReview(s, cat, face, about) {
    const stars = STARS[face];
    s.reviews.unshift({ type: cat.type, name: cat.name, stars, about, line: s.rating.count, day: clock(s).day });
    s.reviews.length = Math.min(s.reviews.length, REVIEW.keep);
    s.rating.sum += stars;
    s.rating.count++;
  }
  const rating = (s) => (s.rating.count ? s.rating.sum / s.rating.count : 0);

  function checkout(s, room, rng, out) {
    const cat = room.cat;
    const coins = payout(s, room);
    const base = heartsFor(cat.mood);
    const hearts = base > 0 && festId(s) ? base + (FESTS[festId(s)].hearts || 0) : base;
    const known = unlockedCats(s).length;
    const face = moodFace(cat.mood);
    const words = reviewAbout(s, room, face);
    const brave = cat.trait === 'penakut' && face === 'happy' && barbarNextDoor(s, room);
    const firstHearts = s.hearts === 0 && hearts > 0;
    const firstVisit = !secretType(cat.type) && !s.album[cat.type];
    room.cat = null;
    addCoins(s, coins);
    s.hearts += hearts;
    if (!secretType(cat.type)) s.album[cat.type]++;
    s.stats.served++;
    if (s.guide === 'mood' || s.guide === 'pulang') s.guide = 'misi';
    out.push({ type: 'checkout', roomId: room.id, cat, coins, hearts, firstVisit, firstHearts });
    s.today.served++;
    if (isNight(s)) s.today.night++;
    if (brave) s.today.pair++;
    if (face === 'sad') s.today.sad++;
    if (!s.guide && grown(s) >= 2 && rng() < REVIEW.chance) writeReview(s, cat, face, pick(words, rng));
    if (face === 'happy') {
      s.stats.happy++;
      s.today.happy++;
      befriend(s, cat, rng, out);
    }
    unlockedCats(s).slice(known).forEach((c) => out.push({ type: 'unlock', cat: c }));
  }

  function staffJob(s, id) {
    if (id === 'teknisi') return s.rooms.find((r) => r.broken) || null;
    const need = STAFF[id].need;
    const hungry = s.rooms.filter((r) => isHome(r) && r.cat.needs[need] < 65);
    return hungry.sort((a, b) => a.cat.needs[need] - b.cat.needs[need])[0] || null;
  }

  function tickStaff(s, dt, out) {
    STAFF_IDS.forEach((id) => {
      const m = s.staff[id];
      if (!m.level) return;
      const wage = staffWage(id, m.level);
      if (!m.resting) m.wageIn -= dt;
      if (m.resting || m.wageIn <= 0) {
        if (s.coins < wage) {
          if (!m.resting) out.push({ type: 'staffRest', id });
          m.resting = true;
          return;
        }
        s.coins -= wage;
        m.wageIn = WAGE_PERIOD;
        out.push({ type: m.resting ? 'staffBack' : 'wage', id, wage });
        m.resting = false;
      }
      m.workIn -= dt;
      if (m.workIn > 0) return;
      m.workIn = 0;
      const room = staffJob(s, id);
      if (!room) return;
      if (id === 'teknisi') { room.broken = false; room.repair = 0; } else room.cat.needs[STAFF[id].need] = 100;
      m.workIn = STAFF_INTERVAL[m.level];
      out.push({ type: 'staffWork', id, roomId: room.id });
    });
  }

  /** Berangkat dan pulang liburan. Hanya satu langganan sekali jalan, dan tidak ada yang berangkat selama kartunya belum dibuka. */
  function tickTrip(s, rng, out) {
    const today = shiftDay(s);
    if (s.trip) {
      if (today <= s.trip.day) return;
      const { name, type, day } = s.trip;
      const fresh = POSTCARDS.filter((c) => !s.cards[c.id]);
      s.mail = { id: pick(fresh.length ? fresh : POSTCARDS, rng).id, name, type };
      s.trip = null;
      s.tripDay = day;
      out.push({ type: 'mail', name });
      return;
    }
    if (s.mail || s.guide || grown(s) < TRIP.floor || today - s.tripDay < TRIP.every) return;
    const ready = s.regulars.concat(secretFriends(s)).filter((r) => bondOf(r).level >= TRIP.bond && whereIs(s, r.name).place === 'away');
    if (!ready.length) return;
    const { name, type } = pick(ready, rng);
    s.trip = { name, type, day: today };
    out.push({ type: 'trip', name });
  }

  /** Menjalankan cerita: adegan berikutnya siap setelah beberapa hari, dan menunggu sampai dibaca. */
  function tickDrama(s, rng, out) {
    const today = shiftDay(s);
    if (s.guide || grown(s) < DRAMA.floor) return;
    if (s.drama) {
      if (s.drama.ready || today - s.drama.day < DRAMA.every) return;
      Object.assign(s.drama, { step: s.drama.step + 1, ready: true, day: today });
    } else {
      const cast = s.regulars.filter((r) => bondOf(r).level >= DRAMA.bond);
      if (cast.length < 2 || today - s.dramaDay < DRAMA.every) return;
      const fresh = DRAMAS.filter((d) => !s.dramas[d.id]);
      const a = pick(cast, rng);
      const b = pick(cast.filter((r) => r !== a), rng);
      s.drama = { id: pick(fresh.length ? fresh : DRAMAS, rng).id, a: { name: a.name, type: a.type }, b: { name: b.name, type: b.type }, step: 1, ready: true, day: today };
    }
    out.push({ type: 'drama', id: s.drama.id, step: s.drama.step });
  }

  /** Membaca adegan yang siap. Adegan terakhir tetap siap sampai penutupnya dipilih lewat endDrama. */
  function readDrama(s) {
    const d = s.drama;
    if (!d || !d.ready) return fail('Belum ada kabar baru');
    if (d.step < DRAMA.scenes) d.ready = false;
    return { ok: true, id: d.id, step: d.step, a: d.a, b: d.b, last: d.step >= DRAMA.scenes };
  }
  function endDrama(s, end) {
    const d = s.drama;
    if (!d || !d.ready || d.step < DRAMA.scenes || (end !== 0 && end !== 1)) return fail('Ceritanya sudah selesai');
    s.dramas[d.id] = { a: d.a, b: d.b, end };
    s.drama = null;
    s.dramaDay = shiftDay(s);
    s.hearts += DRAMA.hearts;
    return { ok: true, id: d.id, a: d.a, b: d.b, end, hearts: DRAMA.hearts, count: Object.keys(s.dramas).length };
  }

  /** Tutorial minigame tampil sekali. Yang sudah punya rekor dianggap sudah tahu caranya. */
  const gameNew = (s, id) => !s.games.seen[id] && !s.games.best[id];
  /** Sisa permainan yang masih dibayar hari ini. */
  const gamesPaid = (s) => (s.games.day === shiftDay(s) ? Math.max(0, GAME.paid - s.games.played) : GAME.paid);
  /** got = boneka yang terjepit di Mesin Capit, atau jumlah koin yang tertadah di Tangkap Ikan. */
  function finishGame(s, id, score, got) {
    const game = GAMES.find((g) => g.id === id);
    if (!game) return fail('Permainan tidak dikenal');
    const paid = gamesPaid(s) > 0;
    const coins = paid ? Math.max(1, Math.round(eventUnit(s) * Math.min(GAME.max, GAME.coins * (1 + score / game.target)))) : 0;
    const hearts = paid ? GAME.hearts : 0;
    const tips = paid && id === 'ikan' && Number.isFinite(got) ? Math.ceil(eventUnit(s) * GAME.tip * Math.min(GAME.tips, Math.max(0, got))) : 0;
    if (s.games.day !== shiftDay(s)) Object.assign(s.games, { day: shiftDay(s), played: 0 });
    if (paid) s.games.played++;
    const record = score > s.games.best[id];
    if (record) s.games.best[id] = score;
    addCoins(s, coins + tips);
    s.hearts += hearts;
    const dolls = DOLLS.filter((d) => id === 'capit' && Array.isArray(got) && got.includes(d.id) && !s.dolls[d.id]).map((d) => d.id);
    dolls.forEach((d) => { s.dolls[d] = 1; });
    return { ok: true, id, score, coins, tips, hearts, record, best: s.games.best[id], left: gamesPaid(s), dolls };
  }

  function openMail(s) {
    if (!s.mail) return fail('Belum ada kartu pos');
    const { id, name, type } = s.mail;
    const coins = Math.round(eventUnit(s) * TRIP.coins);
    s.mail = null;
    if (!s.cards[id]) s.cards[id] = { name, type };
    addCoins(s, coins);
    s.hearts += TRIP.hearts;
    return { ok: true, id, name, type, coins, hearts: TRIP.hearts, count: Object.keys(s.cards).length };
  }

  const newMoments = (s) => MOMENTS.map((m) => (s.photos[m.id] ? null : { id: m.id, room: m.find(s) })).filter((m) => m && m.room);

  /** Kamera muncul di kamar yang momennya belum difoto, lalu hilang sendiri. Tidak ada hukuman kalau terlewat. */
  function tickSnap(s, dt, rng, out) {
    if (s.guide || atBranch(s) || s.floors < SNAP.floor) return;
    if (s.snap) {
      const room = getRoom(s, s.snap.roomId);
      s.snap.left -= dt;
      if (s.snap.left <= 0 || !isHome(room) || room.cat.id !== s.snap.catId) s.snap = null;
      return;
    }
    s.nextSnap -= dt;
    if (s.nextSnap > 0 || (s.event && !isViral(s))) return;
    const found = newMoments(s);
    if (!found.length) { s.nextSnap = 5; return; }
    const { id, room } = pick(found, rng);
    s.snap = { id, roomId: room.id, catId: room.cat.id, left: SNAP.time };
    s.nextSnap = between(...SNAP.every, rng);
    out.push({ type: 'snap', id, roomId: room.id });
  }

  function takePhoto(s) {
    const room = s.snap && getRoom(s, s.snap.roomId);
    if (!room || !isHome(room)) return fail('Momennya sudah lewat');
    const { id } = s.snap;
    const { type, name } = room.cat;
    s.photos[id] = { type, name, floor: room.floor, level: room.level, day: clock(s).day };
    s.snap = null;
    s.hearts += SNAP.hearts;
    return { ok: true, id, hearts: SNAP.hearts, count: MOMENTS.filter((m) => s.photos[m.id]).length };
  }

  // ---------------------------------------------------------------- Mimpi, pelangi, dan level

  /** Gelembung mimpi muncul di kamar yang tenang. Mimpi yang belum pernah dilihat diutamakan. */
  function tickDream(s, dt, rng, out) {
    if (s.guide || grown(s) < DREAM.floor) return;
    if (s.dream) {
      const room = getRoom(s, s.dream.roomId);
      s.dream.left -= dt;
      if (s.dream.left <= 0 || !room || !isHome(room) || room.cat.id !== s.dream.catId || room.broken) s.dream = null;
      return;
    }
    s.nextDream -= dt;
    if (s.nextDream > 0 || (s.event && !isViral(s))) return;
    const quiet = shown(s).filter((r) => !r.broken && !r.cat.kid && !urgentNeed(r.cat) && r.cat.left > DREAM.time && moodFace(r.cat.mood) !== 'sad' && !(s.snap && s.snap.roomId === r.id));
    if (!quiet.length) { s.nextDream = 5; return; }
    const room = pick(quiet, rng);
    const fresh = DREAMS.filter((d) => !s.dreams[d.id]);
    s.dream = { id: pick(fresh.length ? fresh : DREAMS, rng).id, roomId: room.id, catId: room.cat.id, left: DREAM.time };
    s.nextDream = between(...DREAM.every, rng);
    out.push({ type: 'dream', id: s.dream.id, roomId: room.id });
  }

  /** Sesekali langganan yang sedang menginap berulang tahun. Kuenya menunggu sampai dia pulang. */
  function tickBirthday(s, dt, rng, out) {
    if (s.guide || grown(s) < BDAY.floor) return;
    if (s.birthday) {
      const room = getRoom(s, s.birthday.roomId);
      if (!room || !isHome(room) || room.cat.id !== s.birthday.catId || room.broken) s.birthday = null;
      return;
    }
    s.nextBirthday -= dt;
    if (s.nextBirthday > 0 || (s.event && !isViral(s))) return;
    const due = (cat) => { const r = s.regulars.find((x) => x.name === cat.name); return r && (!r.cake || Math.abs(shiftDay(s) - r.cake) >= BDAY.rest); };
    const party = shown(s).filter((r) => !r.broken && !r.cat.kid && r.cat.left > BDAY.stay && moodFace(r.cat.mood) !== 'sad' && due(r.cat)
      && !(s.snap && s.snap.roomId === r.id) && !(s.dream && s.dream.roomId === r.id));
    if (!party.length) { s.nextBirthday = 5; return; }
    const room = pick(party, rng);
    s.birthday = { roomId: room.id, catId: room.cat.id };
    s.nextBirthday = between(...BDAY.every, rng);
    out.push({ type: 'birthday', roomId: room.id, name: room.cat.name });
  }
  /** Pesta untuk langganan yang ulang tahunnya sudah dijadwalkan. Hasilnya 'pesta', 'datang' (baru sampai di lobi), atau 'tunggu'. */
  function startBirthday(s, name) {
    const friend = s.regulars.find((r) => r.name === name);
    if (!friend || s.guide || (s.event && !isViral(s))) return 'tunggu';
    const at = whereIs(s, name);
    if (at.place === 'trip') s.trip = null; // pulang khusus untuk pestanya
    if (at.place === 'trip' || at.place === 'away') {
      if (s.queue.length >= MAX_QUEUE) { // lobi penuh: tamu biasa yang paling akhir datang memberi tempat
        const at2 = s.queue.map((g) => !regularOf(s, g) && !secretType(g.type)).lastIndexOf(true);
        if (at2 < 0) return 'tunggu';
        s.queue.splice(at2, 1);
      }
      s.queue.push(makeGuest(s, friend.type, friend.trait, name, PATIENCE[1]));
      return 'datang';
    }
    const room = at.place === 'room' && getRoom(s, at.roomId);
    if (!room || !isHome(room) || room.broken || (s.snap && s.snap.roomId === room.id) || (s.dream && s.dream.roomId === room.id)) return 'tunggu';
    room.cat.left = Math.max(room.cat.left, BDAY.stay * 3);
    room.cat.mood = Math.max(room.cat.mood, 75);
    s.birthday = { roomId: room.id, catId: room.cat.id };
    return 'pesta';
  }
  function blowCake(s) {
    const room = s.birthday && getRoom(s, s.birthday.roomId);
    if (!room || !isHome(room) || room.cat.id !== s.birthday.catId) return fail('Pestanya sudah selesai');
    const friend = s.regulars.find((x) => x.name === room.cat.name);
    if (friend) friend.cake = shiftDay(s);
    s.birthday = null;
    s.hearts += BDAY.hearts;
    room.cat.mood = 100;
    return { ok: true, name: room.cat.name, cat: room.cat.type, hearts: BDAY.hearts };
  }

  // ---------------------------------------------------------------- Dinding foto

  const photoName = (raw) => (typeof raw === 'string' ? raw : '').replace(/[^A-Za-z0-9 ._-]/g, '').trim().slice(0, 16); // nama kucing atau nickname teman
  /** Satu foto dari luar jadi bentuk yang aman, atau null. */
  function readPhoto(raw) {
    const p = obj(raw);
    const who = (x) => { const c = obj(x); const name = photoName(c.name); return name ? { name, look: petLook(c.look) } : null; };
    const a = who(p.a);
    if (!a || !WALL.latar.includes(p.latar)) return null;
    return { latar: p.latar, pose: int(p.pose, 0, WALL.poses - 1, 0), hari: /^\d{4}-\d\d-\d\d$/.test(p.hari) ? p.hari : '', a, b: who(p.b) };
  }
  /** Memajang foto. at = foto yang digantikan, dipakai saat dindingnya penuh. */
  function hangPhoto(s, raw, at) {
    const p = readPhoto(raw);
    if (!p) return fail('Fotonya belum siap');
    if (s.wall[at]) { s.wall[at] = p; return { ok: true, at }; }
    if (s.wall.length >= WALL.max) return fail('Dindingnya penuh');
    s.wall.push(p);
    return { ok: true, at: s.wall.length - 1 };
  }
  function starPhoto(s, at) {
    if (!s.wall[at]) return fail('Fotonya sudah diturunkan');
    s.wallTop = at;
    return { ok: true };
  }
  function dropPhoto(s, at) {
    if (!s.wall[at]) return fail('Fotonya sudah diturunkan');
    s.wall.splice(at, 1);
    if (at === s.wallTop) s.wallTop = 0; else if (at < s.wallTop) s.wallTop--;
    return { ok: true };
  }

  const dreamCount = (s) => DREAMS.filter((d) => s.dreams[d.id]).length;
  function peekDream(s) {
    const room = s.dream && getRoom(s, s.dream.roomId);
    if (!room || !isHome(room)) return fail('Dia sudah bangun');
    const { id } = s.dream;
    const first = !s.dreams[id];
    s.dreams[id] = (s.dreams[id] || 0) + 1;
    s.dream = null;
    s.hearts += DREAM.hearts;
    return { ok: true, id, first, name: room.cat.name, hearts: DREAM.hearts, count: dreamCount(s) };
  }

  /** Cuaca untuk digambar: tema hari, kecuali hujan yang menjadi salju di gunung atau pelangi saat reda. */
  function weatherId(s) {
    const theme = themeId(s);
    if (theme !== 'hujan') return theme;
    if (s.place === 'gunung') return 'salju';
    const { hour, minute } = clock(s);
    const now = hour + minute / 60;
    return now >= RAINBOW.from && now < RAINBOW.to ? 'pelangi' : 'hujan';
  }
  const rainbowReady = (s) => weatherId(s) === 'pelangi' && s.rainbow < shiftDay(s);
  function catchRainbow(s) {
    if (!rainbowReady(s)) return fail('Pelanginya sudah pudar');
    const coins = Math.max(1, Math.round(eventUnit(s) * RAINBOW.coins));
    s.rainbow = shiftDay(s);
    addCoins(s, coins);
    s.hearts += RAINBOW.hearts;
    return { ok: true, coins, hearts: RAINBOW.hearts };
  }

  /** XP dari semua yang pernah dilakukan. Tiap sumbernya hanya bisa bertambah, jadi level tidak pernah turun. */
  function xpOf(s) {
    const { served, happy, cared, events } = s.stats;
    const found = [s.stickers, s.photos, s.naps, s.dreams, s.cards, s.kids, s.finds, s.dramas, s.antics, s.rasi].reduce((n, x) => n + Object.keys(x).length, 0);
    const floors = s.floors + resting(s).reduce((n, h) => n + h.floors, 0);
    return served * 4 + happy * 4 + cared + events * 10 + s.hearts + found * 15 + (floors - 1) * 40 + s.stamp.n * 10;
  }
  /** Total XP untuk mencapai sebuah level. */
  const xpFor = (level) => (level - 1) * LEVEL.step + (LEVEL.grow * level * (level - 1)) / 2;
  const levelFor = (xp) => { let n = 1; while (n < LEVEL.max && xp >= xpFor(n + 1)) n++; return n; };
  function levelInfo(s) {
    const { level } = s;
    const tier = TITLES.reduce((n, t, i) => (level >= t.from ? i : n), 0);
    const top = level >= LEVEL.max;
    const need = top ? 0 : xpFor(level + 1) - xpFor(level);
    const have = top ? 0 : clamp(xpOf(s) - xpFor(level), 0, need);
    return { level, tier, title: TITLES[tier].name, top, have, need, part: top ? 1 : have / need, gift: PET_LOOK.baju.list.find((x) => x[3] > level) || null };
  }
  // ---------------------------------------------------------------- Bintang jatuh

  /** Malam kedua tiap dua hari, kecuali saat hujan karena langitnya tertutup. */
  const starReady = (s) => !s.guide && grown(s) >= STAR.floor && !s.star.wish && isNight(s) && shiftDay(s) % STAR.every === 0 && shiftDay(s) > s.star.day && themeId(s) !== 'hujan';
  function makeWish(s, id) {
    if (!starReady(s)) return fail('Bintangnya sudah pulang ke langit');
    if (!Object.hasOwn(WISHES, id)) return fail('Pilih satu permintaan');
    s.star = { day: shiftDay(s), wish: id };
    return { ok: true, id };
  }
  const wishReady = (s) => Boolean(s.star.wish) && shiftDay(s) > s.star.day;
  /** Permintaan terkabul besok paginya, dan rasi baru muncul di langit. */
  function grantWish(s, rng) {
    if (!wishReady(s)) return fail('Belum ada yang terkabul');
    const id = s.star.wish;
    const coins = Math.max(1, Math.round(eventUnit(s) * WISHES[id].coins));
    const { hearts } = WISHES[id];
    const fresh = RASI.filter((r) => !s.rasi[r.id]);
    const rasi = fresh.length ? pick(fresh, rng).id : null;
    if (rasi) s.rasi[rasi] = 1;
    s.star.wish = null;
    addCoins(s, coins);
    s.hearts += hearts;
    return { ok: true, id, coins, hearts, rasi, count: Object.keys(s.rasi).length };
  }

  // ---------------------------------------------------------------- Hadiah album

  const found = (list, owned) => [list.filter((x) => owned[x.id]).length, list.length];
  const branchFound = (id) => (s) => found(BRANCHES[id].cats, s.album).map((n, i) => n + found(BRANCHES[id].finds, s.finds)[i]);
  /** Album yang bisa penuh: tally = [terkumpul, seluruhnya]. coins = kali bayaran rata-rata. Baju hadiahnya ditandai id album di PET_LOOK.baju. */
  const ALBUMS = {
    jenis: { coins: 15, hearts: 10, tally: (s) => found(CATS, s.album) },
    pantai: { coins: 10, hearts: 8, tally: branchFound('pantai') },
    gunung: { coins: 25, hearts: 15, tally: branchFound('gunung') },
    mimpi: { coins: 10, hearts: 8, tally: (s) => found(DREAMS, s.dreams) },
    berdua: { coins: 15, hearts: 10, tally: (s) => found(ANTICS, s.antics) },
    rasi: { coins: 10, hearts: 8, tally: (s) => found(RASI, s.rasi) },
    // Anak tamu cabang baru dihitung setelah cabangnya terbuka. Hadiah yang sudah diambil tetap diambil walau isinya bertambah.
    cilik: { coins: 20, hearts: 12, tally: (s) => found(CATS.concat(...BRANCH_IDS.filter((id) => owns(s, id)).map((id) => BRANCHES[id].cats)), s.kids) },
    langganan: { coins: 15, hearts: 10, tally: (s) => [s.regulars.length, MAX_REGULARS] },
    misterius: { coins: 10, hearts: 8, tally: (s) => [secretFriends(s).length, SECRETS.length] },
    stiker: { coins: 30, hearts: 20, tally: (s) => found(STICKERS, s.stickers) },
    pos: { coins: 10, hearts: 8, tally: (s) => found(POSTCARDS, s.cards) },
    foto: { coins: 10, hearts: 8, tally: (s) => found(MOMENTS, s.photos) },
    drama: { coins: 20, hearts: 12, tally: (s) => found(DRAMAS, s.dramas) },
    tidur: { coins: 15, hearts: 10, tally: (s) => found(NAPS, s.naps) },
    boneka: { coins: 15, hearts: 10, tally: (s) => found(DOLLS, s.dolls) },
  };
  /** Hadiah satu album, atau null kalau album itu tidak punya akhir (tetangga, buku tamu). */
  function albumPrize(s, id) {
    if (!Object.hasOwn(ALBUMS, id)) return null;
    const [have, all] = ALBUMS[id].tally(s);
    const taken = Boolean(s.albumGifts[id]);
    return { have, all, taken, ready: !taken && have >= all, coins: Math.max(1, Math.round(eventUnit(s) * ALBUMS[id].coins)), hearts: ALBUMS[id].hearts, wear: (PET_LOOK.baju.list.find((x) => x[5] === id) || [null])[0] };
  }
  const albumsReady = (s) => (s.guide ? [] : Object.keys(ALBUMS).filter((id) => { if (s.albumGifts[id]) return false; const [have, all] = ALBUMS[id].tally(s); return have >= all; }));
  function takeAlbum(s, id) {
    const prize = albumPrize(s, id);
    if (!prize) return fail('Album ini tidak punya hadiah');
    if (prize.taken) return fail('Hadiahnya sudah diambil');
    if (!prize.ready) return fail(`Kurang ${prize.all - prize.have} lagi`);
    s.albumGifts[id] = 1;
    addCoins(s, prize.coins);
    s.hearts += prize.hearts;
    return { ok: true, id, coins: prize.coins, hearts: prize.hearts, wear: prize.wear };
  }

  // ---------------------------------------------------------------- Kotak Surat

  // Malam Tahun Baru, menurut tanggal di perangkat dan berulang tiap tahun. from = tanggal di Desember saat hitung mundurnya mulai.
  const NEW_YEAR = { from: 28, hearts: 27, wear: 'kembang' };
  /** { year: tahun yang dituju, phase: 'tunggu' (sebelum 31), 'malam' (31 Desember), atau 'baru' (1 Januari), left: milidetik lagi }, atau null di luar acaranya. */
  function newYear(now) {
    const d = new Date(now);
    const month = d.getMonth();
    const day = d.getDate();
    if (month === 0 && day === 1) return { year: d.getFullYear(), phase: 'baru', left: 0 };
    if (month !== 11 || day < NEW_YEAR.from) return null;
    const year = d.getFullYear() + 1;
    return { year, phase: day === 31 ? 'malam' : 'tunggu', left: Math.max(0, new Date(year, 0, 1).getTime() - now) };
  }
  const newYearGift = (s, now) => { const x = newYear(now); return Boolean(x && !s.guide && x.phase !== 'tunggu' && s.newYear < x.year); };
  /** Hadiahnya sekali tiap tahun: koin sebanyak tahunnya, hati, dan baju. */
  function takeNewYear(s, now) {
    const x = newYear(now);
    if (!x || x.phase === 'tunggu') return fail('Hadiahnya dibuka 31 Desember');
    if (!newYearGift(s, now)) return fail('Hadiah tahun ini sudah diambil');
    s.newYear = x.year;
    addGift(s, x.year);
    s.hearts += NEW_YEAR.hearts;
    const wear = s.giftWear[NEW_YEAR.wear] ? null : NEW_YEAR.wear;
    s.giftWear[NEW_YEAR.wear] = 1;
    return { ok: true, year: x.year, coins: x.year, hearts: NEW_YEAR.hearts, wear };
  }

  const LETTER = { coins: 1e6, hearts: 5000, keep: 150, votes: 40 }; // batas satu surat, dan berapa surat lama yang diingat
  const letterId = (x) => typeof x === 'string' && /^[a-z0-9]{8,20}$/.test(x);
  const letterTaken = (s, id) => s.letters.includes(id);
  /** Surat dari pengelola game: hadiahnya masuk sekali. Koinnya tidak dihitung sebagai pendapatan hotel supaya misi tidak melompat. */
  function takeLetter(s, letter) {
    if (!letter || !letterId(letter.id)) return fail('Suratnya tidak terbaca');
    if (letterTaken(s, letter.id)) return fail('Surat ini sudah diambil');
    const coins = int(letter.koin, 0, LETTER.coins, 0);
    const hearts = int(letter.hati, 0, LETTER.hearts, 0);
    const wear = PET_LOOK.baju.list.slice(1).some((x) => x[0] === letter.baju) ? letter.baju : null;
    s.letters = [letter.id, ...s.letters].slice(0, LETTER.keep);
    addGift(s, coins);
    s.hearts += hearts;
    if (wear) s.giftWear[wear] = 1;
    return { ok: true, coins, hearts, wear };
  }

  /** Pilihan pemain di sebuah polling (0 = yang pertama), atau -1 kalau belum memilih. */
  const voteOf = (s, id) => { const v = s.votes.find((x) => x[0] === id); return v ? v[1] : -1; };
  /** Mencatat pilihan, lalu mengambil hadiah suratnya kalau ada. Penghitungan suaranya di server. */
  function vote(s, letter, choice) {
    if (!letter || !letterId(letter.id) || !Array.isArray(letter.pilihan) || !(Number.isInteger(choice) && choice >= 0 && choice < letter.pilihan.length)) return fail('Pollingnya tidak terbaca');
    if (voteOf(s, letter.id) >= 0) return fail('Kamu sudah memilih');
    s.votes = [[letter.id, choice], ...s.votes].slice(0, LETTER.votes);
    return letterTaken(s, letter.id) ? { ok: true, coins: 0, hearts: 0, wear: null } : takeLetter(s, letter);
  }

  // ---------------------------------------------------------------- Teman

  const FISH = { hearts: 2, keep: 60 }; // hati untuk satu ikan titipan, dan berapa teman yang diingat
  const fishFrom = (x) => typeof x === 'string' && /^[a-z0-9_]{3,16}$/.test(x);
  /** key = 'fish' untuk ikan titipan, 'tos' untuk tos dari kucing teman. Aturannya sama: sekali sehari untuk tiap teman. */
  const fishReady = (s, name, day, key = 'fish') => fishFrom(name) && Number.isInteger(day) && day > 0 && day < 1e6 && !s[key].some((x) => x[0] === name && x[1] >= day);
  /** Mengambil semua kiriman teman. list = [[nama, hari], ...] dari server; hari yang sudah diambil dilewati. */
  function takeFish(s, list, key = 'fish') {
    const fresh = (Array.isArray(list) ? list : []).filter((x, i, all) => Array.isArray(x) && fishReady(s, x[0], x[1], key) && all.findIndex((y) => Array.isArray(y) && y[0] === x[0]) === i);
    if (!fresh.length) return fail(key === 'tos' ? 'Belum ada tos baru' : 'Belum ada ikan titipan');
    const names = fresh.map((x) => x[0]);
    s[key] = [...fresh.map((x) => [x[0], x[1]]), ...s[key].filter((x) => !names.includes(x[0]))].slice(0, FISH.keep);
    const hearts = fresh.length * FISH.hearts;
    s.hearts += hearts;
    return { ok: true, count: fresh.length, hearts };
  }
  /** Menyapa kucing teman yang mampir: sekali sehari. day = hari menurut server. */
  function greetVisitor(s, day) {
    if (!Number.isInteger(day) || day <= 0 || day >= 1e6 || day <= s.tosDay) return fail('Besok ada yang mampir lagi');
    s.tosDay = day;
    s.hearts += FISH.hearts;
    return { ok: true, hearts: FISH.hearts };
  }

  // ---------------------------------------------------------------- Komik hotel

  /** Bab komik. at = lantai yang dibutuhkan di hotel itu. photo = bab ini menyimpan satu potongan foto. Gambar dan teksnya di komik.js. */
  const COMICS = [
    { id: 'kota1', place: 'kota', at: 1, name: 'Kunci di Bawah Keset', photo: true }, { id: 'kota2', place: 'kota', at: 3, name: 'Foto yang Sobek' }, { id: 'kota3', place: 'kota', at: 5, name: 'Papan Nama Baru' },
    { id: 'pantai1', place: 'pantai', at: 1, name: 'Surat dalam Botol', photo: true }, { id: 'pantai2', place: 'pantai', at: 2, name: 'Kepiting Penagih' }, { id: 'pantai3', place: 'pantai', at: 3, name: 'Lampu Mercusuar' },
    { id: 'gunung1', place: 'gunung', at: 1, name: 'Teh yang Masih Hangat' }, { id: 'gunung2', place: 'gunung', at: 2, name: 'Resep Sup N' }, { id: 'gunung3', place: 'gunung', at: 3, name: 'Tamu Pertama', photo: true },
  ];
  const COMIC = { hearts: 3 }; // sekali untuk tiap bab
  const comicOpen = (s, id) => { const c = COMICS.find((x) => x.id === id); const h = c && hotelAt(s, c.place); return Boolean(h && h.floors >= c.at); };
  /** Bab yang sudah terbuka tapi belum dibaca. */
  const newComics = (s) => (s.guide ? [] : COMICS.filter((c) => !s.comics[c.id] && comicOpen(s, c.id)));
  const photoParts = (s) => COMICS.filter((c) => c.photo && s.comics[c.id]).length;
  function readComic(s, id) {
    if (!comicOpen(s, id)) return fail('Bab ini belum terbuka');
    const first = !s.comics[id];
    s.comics[id] = 1;
    if (first) s.hearts += COMIC.hearts;
    return { ok: true, first, hearts: first ? COMIC.hearts : 0 };
  }

  /** Hotel teman untuk dilihat saja. Isinya dari server, jadi dibersihkan seperti simpanan. */
  function peekHotel(data, now) {
    const d = obj(data);
    try { return restore(JSON.stringify({ ...toSave(newState(now), now), level: d.level, floors: d.floors, rooms: d.rooms, facilities: d.facilities, names: obj(d.names), pet: d.pet, dolls: obj(d.dolls), wall: d.wall, wallTop: d.wallTop, queue: [], guide: null }), now); } catch (e) { return null; }
  }

  // ---------------------------------------------------------------- Stempel harian

  const stampOpen = (s) => !s.guide && grown(s) >= STAMP.floor;
  /** today = nomor hari menurut tanggal di perangkat. Jam yang pernah maju dibetulkan confirmTime() begitu ada internet. */
  const stampReady = (s, today) => stampOpen(s) && today > s.stamp.day;
  /** Kartu yang sedang diisi: berapa kotak yang sudah dicap, dan baju di ujungnya kalau ada. */
  function stampCard(s, today) {
    const size = STAMP.coins.length;
    const { n } = s.stamp;
    const filled = stampReady(s, today) || !n ? n % size : ((n - 1) % size) + 1;
    const card = Math.floor((n - filled) / size) + 1;
    return { card, filled, size, wear: (PET_LOOK.baju.list.find((x) => x[4] === card) || [null])[0] };
  }
  function stampDaily(s, today) {
    if (!stampOpen(s)) return fail(`Terbuka di lantai ${STAMP.floor}`);
    if (!stampReady(s, today)) return fail('Stempel berikutnya besok');
    const slot = s.stamp.n % STAMP.coins.length;
    const coins = Math.max(1, Math.round(eventUnit(s) * STAMP.coins[slot]));
    const hearts = STAMP.hearts[slot];
    s.stamp = { day: today, n: s.stamp.n + 1 };
    addCoins(s, coins);
    s.hearts += hearts;
    const full = slot === STAMP.coins.length - 1;
    return { ok: true, coins, hearts, slot, full, wear: full ? stampCard(s, today).wear : null };
  }

  /** Satu level sekali jalan, supaya kabarnya bergantian. */
  function tickLevel(s, out) {
    if (s.guide || s.level >= LEVEL.max || xpOf(s) < xpFor(s.level + 1)) return;
    s.level++;
    const coins = s.level * LEVEL.coins;
    addCoins(s, coins);
    const wear = PET_LOOK.baju.list.find((x) => x[3] === s.level);
    out.push({ type: 'level', level: s.level, coins, wear: wear ? wear[0] : null, title: (TITLES.find((t) => t.from === s.level) || {}).name || null });
  }

  /** Seekor kucing tertidur di tempat aneh, lalu bangun dan pergi sendiri kalau tidak dilihat. */
  function tickNap(s, dt, rng, out) {
    if (s.guide || atBranch(s) || s.floors < NAP.floor) return;
    if (s.nap) {
      s.nap.left -= dt;
      if (s.nap.left <= 0) s.nap = null;
      return;
    }
    s.nextNap -= dt;
    if (s.nextNap > 0 || (s.event && !isViral(s))) return;
    const spots = NAPS.filter((n) => n.floor <= s.floors);
    const fresh = spots.filter((n) => !s.naps[n.id]);
    const known = CATS.filter((c) => s.album[c.id] > 0);
    const spot = pick(fresh.length ? fresh : spots, rng);
    s.nap = { id: spot.id, type: known.length ? pick(known, rng).id : CATS[0].id, left: NAP.time, warm: false };
    s.nextNap = between(...NAP.every, rng);
    out.push({ type: 'nap', id: spot.id, floor: spot.floor });
  }

  function tuckIn(s) {
    if (!s.nap) return fail('Dia sudah bangun');
    if (s.nap.warm) return fail('Sst, dia masih tidur');
    const { id, type } = s.nap;
    const first = !s.naps[id];
    if (first) s.naps[id] = { type, day: clock(s).day };
    s.nap.warm = true;
    s.nap.left = NAP.warm;
    s.hearts += NAP.hearts;
    return { ok: true, id, type, first, hearts: NAP.hearts, count: Object.keys(s.naps).length };
  }

  const neighborHome = (s) => s.neighbor.met >= NEIGHBOR.friends;
  const giftReady = (s) => neighborHome(s) && s.neighbor.day < shiftDay(s);

  function tickNeighbor(s, dt, out) {
    const n = s.neighbor;
    if (s.guide || atBranch(s) || neighborHome(s)) return;
    if (n.left > 0) { n.left = Math.max(0, n.left - dt); return; }
    const today = shiftDay(s);
    if (today < NEIGHBOR.from || n.day >= today || s.t % DAY_LENGTH < NEIGHBOR.at) return;
    Object.assign(n, { day: today, left: NEIGHBOR.time, hi: false });
    out.push({ type: 'neighbor', met: n.met });
  }

  /** Menyapa tetangga. Setelah menetap, tap pertama tiap hari mengambil hadiahnya. */
  function greetNeighbor(s) {
    const n = s.neighbor;
    if (neighborHome(s)) {
      if (!giftReady(s)) return { ok: true, purr: true };
      const coins = Math.round(eventUnit(s) * NEIGHBOR.gift);
      const gift = n.gifts % NEIGHBOR.gifts;
      n.gifts++;
      n.day = shiftDay(s);
      addCoins(s, coins);
      return { ok: true, gift, coins };
    }
    if (n.left <= 0) return fail('Dia sudah lewat');
    if (n.hi) return fail('Besok dia lewat lagi');
    n.met++;
    n.hi = true;
    n.left = Math.min(n.left, NEIGHBOR.bye);
    s.hearts += NEIGHBOR.hearts;
    if (neighborHome(s)) n.left = 0;
    return { ok: true, met: n.met, home: neighborHome(s), hearts: NEIGHBOR.hearts };
  }

  const stickerCount = (s) => STICKERS.filter((x) => s.stickers[x.id]).length;
  const ornaments = (s) => ORNAMENTS.filter((o) => stickerCount(s) >= o.at);

  /** Menempel stiker yang syaratnya baru terpenuhi. Yang pertama menunggu sampai tidak ada kabar besar lain. */
  function tickStickers(s, out) {
    if (s.guide || grown(s) < 2 || (!stickerCount(s) && s.tipAge < TIP_GAP)) return;
    STICKERS.forEach((x) => {
      if (s.stickers[x.id] || !x.when(s)) return;
      s.stickers[x.id] = true;
      const count = stickerCount(s);
      const ornament = ORNAMENTS.find((o) => o.at === count) || null;
      if (count === 1 || ornament) s.tipAge = 0;
      out.push({ type: 'sticker', id: x.id, count, ornament: ornament && ornament.id });
    });
  }

  // ---------------------------------------------------------------- Milik pemain: nama hotel, kucingku, dan kucing cilik

  /** Hanya huruf, angka, spasi, titik, dan strip: aman untuk HTML, penanda gambar, dan kode pindahan. */
  const cleanName = (raw, max) => (typeof raw === 'string' ? raw : '').normalize('NFD').replace(/[^A-Za-z0-9 .-]/g, '').replace(/ +/g, ' ').trim().slice(0, max).trim();

  /** Nama kosong mengembalikan nama bawaan. */
  function renameHotel(s, raw) {
    const name = cleanName(raw, HOTEL_LETTERS);
    if (!name && String(raw).trim()) return fail('Pakai huruf atau angka, ya');
    if (name) s.names[s.place] = name; else delete s.names[s.place];
    return { ok: true, name };
  }

  const petOpen = (s) => !s.guide && grown(s) >= PET.floor;
  const petLook = (raw) => Object.fromEntries(PET_PARTS.map((part) => {
    const list = PET_LOOK[part].list;
    return [part, (list.find(([id]) => id === obj(raw)[part]) || list[0])[0]];
  }));
  /** Jenis untuk digambar, misalnya 'milik-bulat-oranye-loreng-merah', ditambah bajunya kalau dipakai. */
  const petType = (look) => ['milik', ...PET_PARTS.filter((part) => part !== 'baju' || (look.baju && look.baju !== 'polos')).map((part) => look[part])].join('-');
  const clothes = (id) => PET_LOOK.baju.list.find((x) => x[0] === id);
  const clothesOpen = (s, id) => { const [, , , level, card, album, event] = clothes(id); if (s.giftWear[id]) return true; if (event) return false; return album ? Boolean(s.albumGifts[album]) : card ? s.stamp.n >= card * STAMP.coins.length : s.level >= (level || 1); };
  /** Tampilan yang boleh dipakai: baju yang levelnya belum tercapai dilepas. */
  const wearable = (s, raw) => { const look = petLook(raw); return clothesOpen(s, look.baju) ? look : { ...look, baju: 'polos' }; };

  const palOpen = (s) => Boolean(s.pet) && (Boolean(s.pal) || s.level >= PAL.level);
  /** Membawa pulang kucing baru, atau mendandani yang sudah ada. Selalu gratis. who = 'pal' untuk temannya. */
  function adoptPet(s, rawName, look, who = 'pet') {
    if (!petOpen(s)) return fail('Kucingku buka di lantai ' + PET.floor);
    if (who === 'pal' && !palOpen(s)) return fail(s.pet ? `Temannya datang di Level ${PAL.level}` : 'Bawa pulang Kucingku dulu');
    const name = cleanName(rawName, PET.letters);
    if (!name) return fail('Kasih nama dulu, ya');
    if (who === 'pal') {
      const first = !s.pal;
      s.pal = { name, look: wearable(s, look) };
      return { ok: true, first };
    }
    const first = !s.pet;
    s.pet = { day: 0, pats: 0, ...s.pet, name, look: wearable(s, look) };
    return { ok: true, first };
  }
  const petReady = (s) => Boolean(s.pet) && s.pet.day < shiftDay(s);

  /** Elusan pertama tiap hari memberi hati; selebihnya dia tetap senang. */
  function patPet(s) {
    if (!s.pet) return fail('Belum punya kucing');
    const hearts = petReady(s) ? PET.hearts + (s.pal ? PAL.hearts : 0) : 0;
    if (hearts) { s.pet.day = shiftDay(s); s.pet.pats++; }
    s.hearts += hearts;
    const antic = anticNow(s);
    const first = Boolean(antic) && !s.antics[antic];
    if (antic) s.antics[antic] = (s.antics[antic] || 0) + 1;
    return { ok: true, hearts, antic, first, count: Object.keys(s.antics).length };
  }
  /** Yang sedang mereka lakukan berdua, berganti sendiri. null kalau belum punya teman. */
  const anticNow = (s) => (s.pet && s.pal ? ANTICS[Math.floor(s.t / PAL.act) % ANTICS.length].id : null);

  /** Lantai tempat dia sekarang: naik turun satu per satu. null kalau tempatnya sedang dipakai kucing lain. */
  function petFloor(s) {
    if (!s.pet || s.guide) return null;
    const turn = Math.max(1, 2 * (s.floors - 1));
    const step = Math.floor(s.t / PET.stroll) % turn;
    const floor = 1 + Math.min(step, turn - step);
    const at = s.floors === 1 ? 1 : floor;
    const nap = s.nap && NAPS.find((n) => n.id === s.nap.id);
    return (nap && nap.floor === at) || (s.event && s.event.kind === 'kabur' && s.event.floor === at) ? null : at;
  }

  const kidHere = (room) => isHome(room) && room.cat.kid === 'baru';
  function playKid(s, roomId) {
    const room = getRoom(s, roomId);
    if (!room || !kidHere(room)) return fail('Si kecil sudah capek main');
    const { type } = room.cat;
    const first = !s.kids[type];
    s.kids[type] = (s.kids[type] || 0) + 1;
    room.cat.kid = TRICKS[(s.kids[type] - 1) % TRICKS.length];
    s.hearts += KID.hearts;
    return { ok: true, type, trick: room.cat.kid, first, hearts: KID.hearts, count: Object.keys(s.kids).length };
  }

  // ---------------------------------------------------------------- Cabang

  /** Syarat membuka cabang. Hati cukup dicapai, koinnya dibayar sekali. */
  function branchNeeds(s, id) {
    const { from, after, hearts } = BRANCHES[id];
    const before = after && hotelAt(s, after.id);
    return [
      { id: 'floors', have: grown(s), need: from },
      ...(after ? [{ id: 'after', at: after.id, have: before ? before.floors : 0, need: after.floors }] : []),
      { id: 'hearts', have: s.hearts, need: hearts },
    ].map((n) => ({ ...n, have: Math.min(n.have, n.need), ok: n.have >= n.need }));
  }
  const owns = (s, id) => Boolean(hotelAt(s, id));
  /** Cabang berikutnya yang belum dibuka, atau null. */
  const nextBranch = (s) => BRANCH_IDS.find((id) => !owns(s, id)) || null;
  const branchOpen = (s, id) => !s.guide && branchNeeds(s, id).every((n) => n.ok);
  /** Belum dibuka, padahal syarat dan koinnya sudah cukup. */
  const branchReady = (s, id) => !owns(s, id) && branchOpen(s, id) && s.coins >= BRANCHES[id].cost;
  const HOTEL_KEYS = ['floors', 'rooms', 'facilities', 'queue', 'nextGuest'];
  const hotelOf = (s) => Object.fromEntries(HOTEL_KEYS.map((k) => [k, s[k]]));
  const newBranch = (id) => ({ floors: 1, rooms: [makeRoom(1, 0, id), makeRoom(1, 1, id)], facilities: { dapur: 0, salon: 0, mainan: 0, klinik: 0 }, queue: [], nextGuest: 1.5, jar: 0 });
  /** Isi celengan per detik di hotel yang sedang ditinggal. */
  const jarRate = (s, place) => (s.others[place] ? roomRate(s, s.others[place].rooms) * (s.guards[place] ? GUARD.rate : 1) : 0);
  const jarLimit = (s, place) => Math.floor(jarRate(s, place) * (s.guards[place] ? GUARD.cap : OFFLINE_CAP));
  const fillJars = (s, seconds) => Object.keys(s.others).forEach((place) => {
    const h = s.others[place];
    h.jar = Math.min(jarLimit(s, place), h.jar + seconds * jarRate(s, place));
  });
  const jarTotal = (s) => resting(s).reduce((n, h) => n + Math.floor(h.jar), 0);

  function hireGuard(s, place) {
    if (!owns(s, place) || !Object.hasOwn(GUARD.cost, place)) return fail('Cabangnya belum dibuka');
    if (s.guards[place]) return fail('Sudah ada penjaganya');
    const paid = spend(s, GUARD.cost[place]);
    if (!paid.ok) return paid;
    s.guards[place] = 1;
    return { ok: true, place };
  }

  /** Mengambil isi celengan satu hotel yang sedang ditinggal. Sisa pecahannya tetap di dalam. */
  function emptyJar(s, place) {
    const h = s.others[place];
    const coins = h ? Math.floor(h.jar) : 0;
    if (coins < 1) return fail('Celengannya masih kosong');
    h.jar -= coins;
    addCoins(s, coins);
    return { ok: true, coins };
  }

  /**
   * Pindah ke hotel lain; kunjungan pertama sekaligus membuka cabangnya. Hotel yang ditinggal dibekukan,
   * jadi tidak ada kucing yang kelaparan, dan isi celengannya langsung diterima saat datang.
   */
  function visit(s, place) {
    if (!PLACE_IDS.includes(place)) return fail('Hotel tidak dikenal');
    if (place === s.place) return fail('Kamu sudah di sini');
    const first = !owns(s, place);
    if (s.guide) return fail('Selesaikan panduannya dulu');
    if (first) {
      const branch = BRANCHES[place];
      const miss = branchNeeds(s, place).find((n) => !n.ok);
      if (miss && miss.id === 'floors') return fail(branch.name + ' butuh Hotel Kota ' + miss.need + ' lantai');
      if (miss && miss.id === 'after') return fail(branch.name + ' butuh ' + BRANCHES[miss.at].name + ' ' + miss.need + ' lantai');
      if (miss) return fail('Kurang ' + (miss.need - miss.have) + ' hati');
      const paid = spend(s, branch.cost);
      if (!paid.ok) return paid;
    }
    // Kejadian yang belum selesai bubar tanpa denda.
    if (s.event) s.nextEvent = Math.max(s.nextEvent, FIRST_EVENT_AT);
    s.event = null;
    s.rooms.forEach((r) => { if (r.cat) r.cat.away = false; });
    s.snap = null;
    s.nap = null;
    s.dream = null;
    s.birthday = null;
    s.wave = null;
    const jar = emptyJar(s, place);
    const next = s.others[place] || newBranch(place);
    delete s.others[place];
    s.others[s.place] = { ...hotelOf(s), jar: 0 };
    HOTEL_KEYS.forEach((k) => { s[k] = next[k]; });
    s.place = place;
    if (first) s.nextWave = WAVE.first; // selebihnya tidak disetel ulang, supaya bolak-balik tidak memanggil ombak
    s.tipAge = 0;
    return { ok: true, place: s.place, first, coins: jar.ok ? jar.coins : 0 };
  }

  /** Harta muncul di depan cabang (dari ombak, atau dari salju), lalu hilang lagi kalau tidak diambil. */
  function tickWave(s, dt, rng, out) {
    if (!atBranch(s)) return;
    if (s.wave) {
      s.wave.left -= dt;
      if (s.wave.left <= 0) s.wave = null;
      return;
    }
    s.nextWave -= dt;
    if (s.nextWave > 0) return;
    const { finds } = BRANCHES[s.place];
    const fresh = finds.filter((f) => !s.finds[f.id]);
    s.wave = { id: pick(fresh.length ? fresh : finds, rng).id, left: WAVE.time };
    s.nextWave = between(...WAVE.every, rng);
    out.push({ type: 'wave', id: s.wave.id });
  }

  const findCount = (s, place) => BRANCHES[place].finds.filter((f) => s.finds[f.id]).length;
  function pickWave(s) {
    if (!s.wave) return fail('Hartanya keburu hilang');
    const { id } = s.wave;
    const coins = Math.max(1, Math.round(eventUnit(s) * WAVE.coins));
    const first = !s.finds[id];
    s.finds[id] = (s.finds[id] || 0) + 1;
    s.wave = null;
    addCoins(s, coins);
    s.hearts += WAVE.hearts;
    return { ok: true, id, coins, hearts: WAVE.hearts, first, count: findCount(s, s.place) };
  }

  function tick(s, dt, rng) {
    const out = [];
    let left = Math.max(0, Number.isFinite(dt) ? dt : 0);
    while (left > 1e-9) {
      const step = Math.min(left, 0.25);
      left -= step;
      s.t += step;
      if (s.today.day !== shiftDay(s)) s.today = newToday(shiftDay(s));
      s.careWait = Math.max(0, s.careWait - step);
      s.tipAge = s.guide ? 0 : Math.min(MAX_TIP_AGE, s.tipAge + step);
      tickQueue(s, step, rng, out);
      if (!guideHolds(s)) s.rooms.forEach((room) => tickRoom(s, room, step, rng, out));
      tickStaff(s, step, out);
      tickEvent(s, step, rng, out);
      tickSnap(s, step, rng, out);
      tickNap(s, step, rng, out);
      tickDream(s, step, rng, out);
      tickBirthday(s, step, rng, out);
      tickNeighbor(s, step, out);
      tickWave(s, step, rng, out);
      fillJars(s, step);
      syncGuide(s);
    }
    tickTrip(s, rng, out);
    tickDrama(s, rng, out);
    tickStickers(s, out);
    tickLevel(s, out);
    return out;
  }

  // ---------------------------------------------------------------- Offline

  /** Koin per detik saat ditinggal. Kucing dan gaji dibekukan, jadi tidak mungkin rugi. */
  const offlineRate = (s) => roomRate(s, s.rooms);
  function roomRate(s, rooms) {
    const types = unlockedCats(s);
    const perRoom = types.reduce((a, c) => a + c.pay / (c.stay + 8), 0) / types.length;
    return rooms.reduce((a, r) => a + ROOM_LEVELS[r.level].pay, 0) * perRoom * OFFLINE_EFFICIENCY;
  }

  function applyOffline(s, now) {
    const away = Math.max(0, (now - s.lastSeen) / 1000 || 0);
    const credit = Math.min(away, GUARD.cap);
    const paid = Math.max(0, credit - s.debt);
    s.debt = Math.max(0, s.debt - credit);
    s.paid += credit; // termasuk yang dipotong utang, supaya utang tidak bisa dilunasi dengan memajukan jam lagi
    const seconds = Math.min(paid, OFFLINE_CAP);
    const coins = Math.floor(seconds * offlineRate(s));
    s.lastSeen = Math.max(s.lastSeen, now); // jam yang dimundurkan tidak membuat waktu yang sama dibayar lagi
    const before = jarTotal(s);
    fillJars(s, paid); // yang tanpa penjaga tetap berhenti di batas celengannya
    addCoins(s, coins);
    return { away, seconds, coins, jar: jarTotal(s) - before, capped: away > OFFLINE_CAP };
  }

  /**
   * Dipanggil saat waktu yang sebenarnya diketahui dari server. Waktu yang terlanjur dibayar karena jam HP
   * dimajukan menjadi utang, jadi memajukan jam tidak menguntungkan dan jam yang tidak sengaja salah tidak mengunci apa pun.
   */
  const SURE = { slack: 600, debt: 30 * 86400, stamps: 30 };
  function confirmTime(s, now, today) {
    let over = 0;
    if (s.sure) {
      const passed = Math.max(0, (now - s.sure) / 1000);
      over = Math.max(0, s.paid - passed);
      if (over > SURE.slack) { s.debt = Math.min(SURE.debt, s.debt + over); over = 0; }
      const extra = s.stamp.n - s.sureStamp - Math.floor(passed / 86400) - 2;
      if (s.stamp.day > today) s.stamp.day = today + clamp(extra, 0, SURE.stamps);
    } else if (s.stamp.day > today) s.stamp.day = today;
    s.newYear = Math.min(s.newYear, new Date(now).getFullYear() + 1);
    s.sure = now;
    s.paid = over; // selisih kecil dibawa terus, supaya tidak bisa dicicil
    s.sureStamp = s.stamp.n;
    s.lastSeen = Math.min(s.lastSeen, now);
  }

  // ---------------------------------------------------------------- Segel simpanan

  // Segel membuat simpanan yang diubah dari luar game ketahuan. Kuncinya ikut di kode game, jadi ini penghalang, bukan jaminan.
  const SEAL_KEY = 'mm|bantal-hangat|9f3c61';
  const SEAL_END = /,"segel":"([0-9a-z]{28})"\}$/;
  function digest(text) {
    const h = [0x9e3779b9, 0x243f6a88, 0xb7e15162, 0x71374491];
    const p = [0x85ebca6b, 0xc2b2ae35, 0x27d4eb2f, 0x165667b1];
    const all = SEAL_KEY + text.length + '|' + text + '|' + SEAL_KEY;
    for (let i = 0; i < all.length; i++) {
      const c = all.charCodeAt(i);
      for (let k = 0; k < 4; k++) { h[k] = Math.imul(h[k] ^ c, p[k]); h[k] ^= h[k] >>> 13; }
    }
    for (let k = 0; k < 8; k++) { const a = k % 4; h[a] = Math.imul(h[a] ^ h[(a + 3) % 4] ^ (h[a] >>> 16), p[a]); h[a] ^= h[a] >>> 15; }
    return h.map((x) => (x >>> 0).toString(36).padStart(7, '0')).join('');
  }
  /** Menambahkan segel di ujung teks JSON. Isinya tetap JSON biasa. */
  const seal = (text) => text.slice(0, -1) + ',"segel":"' + digest(text) + '"}';
  /** 'sah', 'rusak' (isinya diubah), atau 'tanpa' (dari versi sebelum ada segel). */
  function sealState(text) {
    if (typeof text !== 'string') return 'tanpa';
    const m = SEAL_END.exec(text);
    if (!m) return /"segel"\s*:/.test(text) ? 'rusak' : 'tanpa';
    return digest(text.slice(0, m.index) + '}') === m[1] ? 'sah' : 'rusak';
  }
  const toText = (s, now) => seal(JSON.stringify(toSave(s, now)));

  /** Paling banyak koin dan hati yang mungkin dimiliki sebuah simpanan, menurut catatannya sendiri. Hati dibuat longgar. */
  function wealthLimit(data) {
    const d = obj(data);
    const stats = obj(d.stats);
    const letters = Array.isArray(d.letters) ? Math.min(d.letters.length, LETTER.keep) : 0;
    const known = START_COINS + int(stats.earned, 0, MAX_COINS, 0);
    // Simpanan lama belum mencatat koin hadiah: dihitung dari surat dan hadiah tahun yang pernah diambil.
    const gifted = d.gifted === undefined ? clamp(int(d.coins, 0, MAX_COINS, 0) - known, 0, letters * LETTER.coins + int(d.newYear, 0, 9999, 0)) : int(d.gifted, 0, MAX_COINS, 0);
    return {
      gifted,
      coins: Math.min(MAX_COINS, known + gifted),
      hearts: 1500 + int(stats.served, 0, MAX_COINS, 0) * 8 + Math.floor(num(d.t, 0, 1e12, 0) / 10) + int(obj(d.stamp).n, 0, 1e6, 0) * 100 + letters * LETTER.hearts,
    };
  }
  /**
   * Paling banyak kenaikan koin dan hati selama sekian detik di hotel ini. Diukur dari pemain otomatis yang tidak pernah
   * berhenti: koin paling cepat 5,6 kali laju kamar penuh, hati 0,1 per kamar per detik. Batasnya sekitar tiga kali itu.
   */
  const GROWTH = { coins: 15, hearts: 0.4, slack: 900, flat: 25000, gift: 500 };
  function growthLimit(data, seconds) {
    const s = restore(data, Date.now());
    if (!s) return { coins: 0, hearts: 0 };
    const time = Math.max(0, seconds) + GROWTH.slack;
    const rooms = allRooms(s);
    return { coins: Math.floor((roomRate(s, rooms) / OFFLINE_EFFICIENCY) * GROWTH.coins * time + GROWTH.flat), hearts: Math.floor(rooms.length * GROWTH.hearts * time + GROWTH.gift) };
  }
  /** Memotong koin dan hati yang tidak mungkin didapat dari bermain. */
  function trimWealth(s) {
    const most = wealthLimit(s);
    const cut = s.coins > most.coins || s.hearts > most.hearts;
    s.coins = Math.min(s.coins, most.coins);
    s.hearts = Math.min(s.hearts, most.hearts);
    return cut;
  }

  /**
   * Memilih simpanan yang dipakai saat game dibuka. spare = salinan bersegel terakhir di perangkat yang sama.
   * Hasil: { state, changed }; changed = simpanannya diubah dari luar game.
   */
  function openSave(text, spare, now) {
    const kind = sealState(text);
    if (kind === 'sah') return { state: restore(text, now), changed: false };
    const good = sealState(spare) === 'sah' ? restore(spare, now) : null;
    if (good) return { state: good, changed: Boolean(text) };
    const s = restore(text, now);
    if (!s) return { state: null, changed: false };
    trimWealth(s);
    if (kind === 'rusak') s.coins = Math.min(s.coins, START_COINS);
    return { state: s, changed: kind === 'rusak' };
  }

  // ---------------------------------------------------------------- Simpan dan muat

  function toSave(s, now) {
    const copy = JSON.parse(JSON.stringify(s));
    // Hotel Kota selalu ditulis di tempat yang sama seperti dulu, dan tiap cabang di bagian sendiri.
    const hotels = { ...copy.others, [s.place]: hotelOf(copy) };
    delete copy.others;
    BRANCH_IDS.forEach((id) => { copy[BRANCHES[id].save] = hotels[id] || null; });
    HOTEL_KEYS.forEach((k) => { copy[k] = hotels.kota[k]; });
    copy.jars = Object.fromEntries(PLACE_IDS.filter((id) => s.others[id]).map((id) => [id, s.others[id].jar]));
    copy.lastSeen = Math.max(s.lastSeen, now);
    return copy;
  }

  const num = (value, lo, hi, fallback) =>
    typeof value === 'number' && Number.isFinite(value) ? clamp(value, lo, hi) : fallback;
  const int = (value, lo, hi, fallback) => Math.floor(num(value, lo, hi, fallback));
  const obj = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});

  function readGuest(raw) {
    const g = obj(raw);
    const secret = secretType(g.type);
    if (secret) return { id: int(g.id, 1, 1e12, 1), type: secret.id, trait: secret.trait, name: SECRET.name };
    if (!catType(g.type) || !Object.hasOwn(TRAITS, g.trait) || !CAT_NAMES.includes(g.name)) return null;
    return { id: int(g.id, 1, 1e12, 1), type: g.type, trait: g.trait, name: g.name, ...(g.kid === true ? { kid: true } : {}) };
  }

  function readCat(raw) {
    const cat = readGuest(raw);
    if (!cat) return null;
    const needs = obj(raw.needs);
    const stay = catType(cat.type).stay;
    cat.needs = {};
    NEEDS.forEach((n) => { cat.needs[n] = num(needs[n], 0, 100, 70); });
    cat.mood = num(raw.mood, 0, 100, 70);
    cat.left = num(raw.left, 0, stay, stay);
    cat.stay = stay;
    cat.away = false;
    delete cat.kid;
    if (!secretType(cat.type) && (raw.kid === 'baru' || TRICKS.includes(raw.kid))) cat.kid = raw.kid;
    return cat;
  }

  function readRegulars(raw) {
    const names = new Set();
    return (Array.isArray(raw) ? raw : []).map((item) => {
      const r = readGuest(item);
      if (!r || secretType(r.type) || names.has(r.name)) return null;
      names.add(r.name);
      return { name: r.name, type: r.type, trait: r.trait, visits: int(item.visits, 0, 1e6, 0), ...(int(item.cake, 0, 1e9, 0) ? { cake: int(item.cake, 0, 1e9, 0) } : {}) };
    }).filter(Boolean).slice(0, MAX_REGULARS);
  }

  /** Indeks misi dari simpanan yang mungkin dibuat sebelum ada misi sisipan. Misi yang sama tetap terpilih. */
  function readMission(data) {
    const index = int(data.mission, 0, 1e9, 0);
    const known = MISSIONS.filter((m) => (m.set || 1) <= int(data.missionSet, 1, MISSION_SET, 1));
    return index < known.length ? MISSIONS.indexOf(known[index]) : index + MISSIONS.length - known.length;
  }

  /**
   * Membangun state bersih dari data tersimpan (objek atau teks JSON).
   * Data rusak tidak pernah melempar error: bagian yang aneh diganti nilai wajar,
   * dan null dikembalikan kalau memang tidak bisa dipakai sama sekali.
   */
  function restore(raw, now) {
    let data = raw;
    if (typeof raw === 'string') {
      try { data = JSON.parse(raw); } catch (e) { return null; }
    }
    data = obj(data);
    if (data.v !== VERSION || typeof data.coins !== 'number') return null;

    const s = newState(now);
    s.t = num(data.t, 0, 1e12, 0);
    s.lastSeen = num(data.lastSeen, 0, 1e15, now);
    if (s.lastSeen > now + 366 * 864e5) s.lastSeen = now;
    s.sure = num(data.sure, 0, 1e15, 0);
    s.paid = num(data.paid, 0, 1e12, 0);
    s.debt = num(data.debt, 0, SURE.debt, 0);
    s.gifted = wealthLimit(data).gifted;
    s.coins = int(data.coins, 0, MAX_COINS, START_COINS);
    s.hearts = int(data.hearts, 0, MAX_COINS, 0);
    s.floors = int(data.floors, 1, MAX_FLOORS, 1);
    s.mission = readMission(data);
    s.missionBase = int(data.missionBase, 0, MAX_COINS, 0);
    s.nextGuest = num(data.nextGuest, 0, 60, 5);
    s.nextEvent = num(data.nextEvent, 0, 300, 60);
    s.lastEvent = EVENT_NAMES.includes(data.lastEvent) ? data.lastEvent : null;
    s.mute = data.mute === true;
    // Simpanan lama belum punya musik; yang memilih bisu tidak dikagetkan lagu.
    s.music = typeof data.music === 'boolean' ? data.music : !s.mute;

    const album = obj(data.album);
    const stats = obj(data.stats);
    ALL_CATS.forEach((c) => { s.album[c.id] = int(album[c.id], 0, 1e9, 0); });
    STAT_KEYS.forEach((k) => { s.stats[k] = int(stats[k], 0, MAX_COINS, 0); });

    const facilities = obj(data.facilities);
    for (let f = 2; f <= s.floors; f++) {
      const id = FLOORS[f].facility;
      s.facilities[id] = int(facilities[id], 1, MAX_FACILITY_LEVEL, 1);
    }
    const staff = obj(data.staff);
    STAFF_IDS.forEach((id) => {
      const m = obj(staff[id]);
      s.staff[id] = {
        level: int(m.level, 0, MAX_STAFF_LEVEL, 0),
        resting: m.resting === true,
        wageIn: num(m.wageIn, 0, WAGE_PERIOD, WAGE_PERIOD),
        workIn: num(m.workIn, 0, 10, 0),
      };
    });

    s.regulars = readRegulars(data.regulars);
    const secrets = obj(data.secrets);
    for (const c of SECRETS) { // berurutan: yang berikutnya baru dicari setelah yang ini dikenal
      s.secrets[c.id] = int(secrets[c.id], 0, 1e6, 0);
      if (!secretKnown(s, c.id)) break;
    }
    const today = obj(data.today);
    s.today = newToday(shiftDay(s));
    if (today.day === s.today.day) TODAY.forEach((k) => { s.today[k] = int(today[k], 0, 1e6, 0); });
    s.reviews = (Array.isArray(data.reviews) ? data.reviews : []).map((raw2) => {
      const r = obj(raw2);
      const g = readGuest({ ...r, trait: 'mager' });
      if (!g || !REVIEW_TOPICS.includes(r.about)) return null;
      return { type: g.type, name: secretType(g.type) && r.name === secretType(g.type).name ? r.name : g.name, stars: int(r.stars, 1, 5, 5), about: r.about, line: int(r.line, 0, 1e9, 0), day: int(r.day, 1, 1e9, 1) };
    }).filter(Boolean).slice(0, REVIEW.keep);
    const rated = obj(data.rating);
    s.rating.count = int(rated.count, 0, 1e9, 0);
    s.rating.sum = int(rated.sum, s.rating.count, s.rating.count * 5, s.rating.count * 5);
    const photos = obj(data.photos);
    MOMENTS.forEach((m) => {
      const p = Object.hasOwn(photos, m.id) ? obj(photos[m.id]) : {};
      const g = readGuest({ ...p, trait: 'mager' });
      if (!g || isHidden(s, g.type)) return;
      const secret = secretType(g.type);
      s.photos[m.id] = { type: g.type, name: secret ? secret.name : g.name, floor: int(p.floor, 1, s.floors, 1), level: int(p.level, 1, MAX_ROOM_LEVEL, 1), day: int(p.day, 1, 1e9, 1) };
    });
    s.nextSnap = num(data.nextSnap, 0, SNAP.first, SNAP.first);
    const naps = obj(data.naps);
    NAPS.forEach((n) => {
      const p = Object.hasOwn(naps, n.id) ? obj(naps[n.id]) : {};
      if (n.floor <= s.floors && CATS.some((c) => c.id === p.type)) s.naps[n.id] = { type: p.type, day: int(p.day, 1, 1e9, 1) };
    });
    s.nextDream = num(data.nextDream, 0, DREAM.first, DREAM.first);
    s.nextBirthday = num(data.nextBirthday, 0, BDAY.every[1], BDAY.first);
    s.wall = (Array.isArray(data.wall) ? data.wall : []).slice(0, WALL.max).map(readPhoto).filter(Boolean);
    s.wallTop = int(data.wallTop, 0, Math.max(0, s.wall.length - 1), 0);
    const dreams = obj(data.dreams);
    DREAMS.forEach((d) => { const n = Object.hasOwn(dreams, d.id) ? int(dreams[d.id], 0, 1e9, 0) : 0; if (n) s.dreams[d.id] = n; });
    const counts = (raw, list) => { const from = obj(raw); return Object.fromEntries(list.map(({ id }) => [id, Object.hasOwn(from, id) ? int(from[id], 0, 1e9, 0) : 0]).filter(([, n]) => n)); };
    s.antics = counts(data.antics, ANTICS);
    s.rasi = counts(data.rasi, RASI);
    const star = obj(data.star);
    s.star = { day: int(star.day, 0, shiftDay(s), 0), wish: typeof star.wish === 'string' && Object.hasOwn(WISHES, star.wish) ? star.wish : null };
    const stamp = obj(data.stamp);
    s.stamp = { day: stamp.day < 1e6 ? int(stamp.day, 0, 1e6, 0) : 0, n: int(stamp.n, 0, 1e6, 0) };
    s.sureStamp = int(data.sureStamp, 0, s.stamp.n, s.stamp.n);
    s.rainbow = Math.min(shiftDay(s), int(data.rainbow, 0, 1e12, 0));
    s.nextNap = num(data.nextNap, 0, NAP.every[1], NAP.first);
    const pal = obj(data.neighbor);
    s.neighbor.met = int(pal.met, 0, NEIGHBOR.friends, 0);
    s.neighbor.day = Math.min(shiftDay(s), int(pal.day, 0, 1e12, 0));
    s.neighbor.gifts = int(pal.gifts, 0, 1e9, 0);
    if (!neighborHome(s)) {
      s.neighbor.left = num(pal.left, 0, NEIGHBOR.time, 0);
      s.neighbor.hi = pal.hi === true;
    }
    s.seasonSeen = int(data.seasonSeen, 0, 1e12, 0);
    s.greeted = Math.min(shiftDay(s), int(data.greeted, 0, 1e12, 0));
    s.secretDay = Math.min(shiftDay(s), int(data.secretDay, 0, 1e12, 0));
    s.owned = DECOR.map((d) => d.id).filter((id) => Array.isArray(data.owned) && data.owned.includes(id));
    s.paints = PAINTS.map((p) => p.id).filter((id) => Array.isArray(data.paints) && data.paints.includes(id));
    const box = obj(data.box);
    s.box = { day: Math.min(shiftDay(s), int(box.day, 0, 1e12, 0)), n: int(box.n, 0, 1e9, 0), dry: int(box.dry, 0, BOX.dry, 0) };

    const shown = new Set(); // boneka yang sudah punya tempat
    const guards = obj(data.guards);
    Object.keys(GUARD.cost).forEach((id) => { if (Object.hasOwn(guards, id) && guards[id]) s.guards[id] = 1; });
    const readRooms = (list, floors, place) => Array.from({ length: floors * 2 }, (_, i) => {
        const room = makeRoom(Math.floor(i / 2) + 1, i % 2, place);
        const saved = obj((Array.isArray(list) ? list : []).map(obj).find((r) => r.id === room.id));
        room.level = int(saved.level, 1, MAX_ROOM_LEVEL, 1);
        room.broken = saved.broken === true;
        room.repair = int(saved.repair, 0, REPAIR_TAPS - 1, 0);
        room.cat = readCat(saved.cat);
        const decor = obj(saved.decor);
        SLOT_IDS.forEach((slot) => {
          const d = getDecor(decor[slot]);
          if (d && d.slot === slot && s.owned.includes(d.id)) room.decor[slot] = d.id;
        });
        room.paint = s.paints.includes(saved.paint) ? saved.paint : null;
        if (Object.hasOwn(obj(data.dolls), saved.doll) && DOLLS.some((d) => d.id === saved.doll) && !shown.has(saved.doll)) { room.doll = saved.doll; shown.add(saved.doll); }
        return room;
    });
    const readQueue = (list) => (Array.isArray(list) ? list : []).slice(0, MAX_QUEUE).map((raw2) => {
      const g = readGuest(raw2);
      if (!g) return null;
      g.maxPatience = num(raw2.maxPatience, 1, SECRET.patience, PATIENCE[0]);
      g.patience = num(raw2.patience, 1, g.maxPatience, g.maxPatience);
      return g;
    }).filter(Boolean);
    s.rooms = readRooms(data.rooms, s.floors, 'kota');
    s.queue = readQueue(data.queue);
    BRANCH_IDS.forEach((place) => {
      const { save, from, after, floors } = BRANCHES[place];
      const raw2 = data[save];
      // Hati bisa turun batasnya di versi lain, jadi yang diperiksa hanya hotel pendahulunya.
      if (!raw2 || typeof raw2 !== 'object' || Array.isArray(raw2) || s.floors < from || (after && !s.others[after.id])) return;
      const branch = newBranch(place);
      branch.floors = int(raw2.floors, 1, floors.length - 1, 1);
      branch.rooms = readRooms(raw2.rooms, branch.floors, place);
      branch.queue = readQueue(raw2.queue);
      branch.nextGuest = num(raw2.nextGuest, 0, 60, 1.5);
      for (let f = 2; f <= branch.floors; f++) {
        const id = floors[f].facility;
        branch.facilities[id] = int(obj(raw2.facilities)[id], 1, MAX_FACILITY_LEVEL, 1);
      }
      s.others[place] = branch;
    });
    const names = obj(data.names);
    PLACE_IDS.forEach((place) => { const name = cleanName(Object.hasOwn(names, place) ? names[place] : '', HOTEL_LETTERS); if (name) s.names[place] = name; });
    const pet = obj(data.pet);
    const petName = cleanName(pet.name, PET.letters);
    if (petName) s.pet = { name: petName, look: petLook(pet.look), // bajunya diperiksa setelah levelnya terbaca
      day: int(pet.day, 0, shiftDay(s), 0), pats: int(pet.pats, 0, 1e9, 0) };
    const kids = obj(data.kids);
    ALL_CATS.forEach((c) => { const n = Object.hasOwn(kids, c.id) ? int(kids[c.id], 0, 1e9, 0) : 0; if (n) s.kids[c.id] = n; });
    const finds = obj(data.finds);
    BRANCH_IDS.flatMap((id) => BRANCHES[id].finds).forEach((f) => { const n = Object.hasOwn(finds, f.id) ? int(finds[f.id], 0, 1e9, 0) : 0; if (n) s.finds[f.id] = n; });
    s.nextWave = num(data.nextWave, 0, WAVE.every[1], WAVE.first);

    // Kucing misterius hanya ada satu, dan yang belum gilirannya tidak mungkin sedang di hotel.
    const here = new Set();
    const realCat = (c) => {
      const secret = c && secretType(c.type);
      if (!secret) return c;
      if (here.has(c.type) || (!secretKnown(s, c.type) && nextSecret(s) !== secret)) return null;
      here.add(c.type);
      c.name = secretKnown(s, c.type) ? secret.name : SECRET.name;
      return c;
    };
    allRooms(s).forEach((room) => { room.cat = realCat(room.cat); });
    s.queue = s.queue.filter(realCat);
    resting(s).forEach((h) => { h.queue = h.queue.filter(realCat); });

    // Kejadian yang belum selesai dilanjutkan hanya bila sederhana; sisanya dianggap bubar.
    const event = obj(data.event);
    if (event.kind === 'viral' || event.kind === 'inspektur') {
      s.event = { kind: event.kind, left: num(event.left, 1, EVENT_TIME[event.kind], 10) };
    }
    // Id harus unik karena dipakai UI untuk mengenali kucing.
    const used = new Set();
    s.nextId = int(data.nextId, 1, 1e12, 1);
    allCats(s).forEach((c) => {
      s.nextId = Math.max(s.nextId, c.id + 1);
      if (used.has(c.id)) c.id = s.nextId++;
      used.add(c.id);
    });
    const taken = new Set();
    allCats(s).forEach((c) => {
      const r = regularOf(s, c);
      const stranger = r && (r.type !== c.type || r.trait !== c.trait);
      if (taken.has(c.name) || stranger) c.name = freeNames(s)[0];
      taken.add(c.name);
    });

    // Hotel lama langsung mendapat stiker yang sudah pantas, tanpa rentetan pengumuman.
    const got = obj(data.stickers);
    STICKERS.forEach((x) => { if (data.stickers === undefined ? s.floors >= 2 && x.when(s) : Object.hasOwn(got, x.id) && got[x.id] === true) s.stickers[x.id] = true; });

    // Pengirim kartu pos: jenis dan namanya harus cocok, dan kucing misterius hanya yang sudah dikenal.
    const sender = (raw2) => {
      const g = readGuest({ ...obj(raw2), trait: 'mager' });
      if (!g || isHidden(s, g.type)) return null;
      return { name: secretType(g.type) ? secretType(g.type).name : g.name, type: g.type };
    };
    const trip = sender(data.trip);
    const traveler = trip && friendOf(s, trip.name);
    if (traveler && traveler.type === trip.type && whereIs(s, trip.name).place === 'away') s.trip = { ...trip, day: int(data.trip.day, 0, shiftDay(s), 0) };
    const mail = sender(data.mail);
    if (mail && !s.trip && POSTCARDS.some((c) => c.id === data.mail.id)) s.mail = { id: data.mail.id, ...mail };
    const cards = obj(data.cards);
    POSTCARDS.forEach((c) => { const from = Object.hasOwn(cards, c.id) && sender(cards[c.id]); if (from) s.cards[c.id] = from; });
    s.tripDay = int(data.tripDay, 0, shiftDay(s), 0);

    const fest = obj(data.fest);
    if (int(fest.day, 0, 1e12, 0) === shiftDay(s) && (fest.id === null || FEST_IDS.includes(fest.id))) s.fest = { day: shiftDay(s), id: fest.id };
    const story = (id) => DRAMAS.some((d) => d.id === id);
    const drama = obj(data.drama);
    const [castA, castB] = [sender(drama.a), sender(drama.b)];
    if (story(drama.id) && castA && castB) {
      s.drama = { id: drama.id, a: castA, b: castB, step: int(drama.step, 1, DRAMA.scenes, 1), ready: drama.ready !== false, day: int(drama.day, 0, shiftDay(s), 0) };
      if (s.drama.step === DRAMA.scenes) s.drama.ready = true;
    }
    const dramas = obj(data.dramas);
    DRAMAS.forEach(({ id }) => {
      const d = Object.hasOwn(dramas, id) ? obj(dramas[id]) : {};
      const [a, b] = [sender(d.a), sender(d.b)];
      if (a && b) s.dramas[id] = { a, b, end: d.end === 1 ? 1 : 0 };
    });
    s.dramaDay = int(data.dramaDay, 0, shiftDay(s), 0);
    const games = obj(data.games);
    const best = obj(games.best);
    s.games.day = int(games.day, 0, shiftDay(s), 0);
    s.games.played = int(games.played, 0, GAME.paid, 0);
    GAMES.forEach((g) => { s.games.best[g.id] = int(best[g.id], 0, 1e6, 0); });
    const taught = obj(games.seen);
    GAMES.forEach((g) => { if (Object.hasOwn(taught, g.id) && taught[g.id] === true) s.games.seen[g.id] = true; });

    s.careWait = num(data.careWait, 0, CARE_ALL_WAIT, 0);
    // Simpanan versi lama tidak punya panduan: hanya yang belum pernah menerima tamu yang dipandu.
    if (data.guide === undefined) s.guide = s.mission === 0 && s.stats.accepted === 0 ? GUIDE_STEPS[0] : null;
    else s.guide = GUIDE_STEPS.includes(data.guide) ? data.guide : null;
    s.tips = data.tips !== false;
    s.tipAge = num(data.tipAge, 0, MAX_TIP_AGE, 0);
    if (data.seen && typeof data.seen === 'object' && !Array.isArray(data.seen)) {
      s.seen = {};
      LESSONS.forEach((l) => { if (Object.hasOwn(data.seen, l.id) && data.seen[l.id] === true) s.seen[l.id] = true; });
    } else {
      // Simpanan lama: yang sudah dikenal tidak diajarkan lagi, cukup diberi tahu bahwa bukunya ada.
      s.seen = knownLessons(s);
      if (s.guide) s.seen.buku = true;
    }
    if (typeof data.place === 'string' && Object.hasOwn(s.others, data.place) && !s.guide) {
      const here2 = s.others[data.place];
      delete s.others[data.place];
      s.others.kota = { ...hotelOf(s), jar: 0 };
      HOTEL_KEYS.forEach((k) => { s[k] = here2[k]; });
      s.place = data.place;
    }
    // Simpanan versi dua hotel hanya punya satu celengan: milik hotel yang sedang ditinggal.
    const jars = data.jars === undefined ? { [atBranch(s) ? 'kota' : 'pantai']: data.jar } : obj(data.jars);
    Object.keys(s.others).forEach((place) => { s.others[place].jar = num(Object.hasOwn(jars, place) ? jars[place] : 0, 0, jarLimit(s, place), 0); });
    s.news = int(data.news, 0, NEWS, 0);
    const gifts = obj(data.albumGifts);
    Object.keys(ALBUMS).forEach((id) => { if (Object.hasOwn(gifts, id) && gifts[id]) s.albumGifts[id] = 1; });
    s.letters = [...new Set((Array.isArray(data.letters) ? data.letters : []).filter(letterId))].slice(0, LETTER.keep);
    const voted = new Set();
    s.votes = (Array.isArray(data.votes) ? data.votes : []).filter((x) => Array.isArray(x) && letterId(x[0]) && [0, 1, 2, 3].includes(x[1]) && !voted.has(x[0]) && voted.add(x[0])).map((x) => [x[0], x[1]]).slice(0, LETTER.votes);
    ['fish', 'tos'].forEach((key) => { s[key] = (Array.isArray(data[key]) ? data[key] : []).filter((x, i, all) => Array.isArray(x) && fishFrom(x[0]) && Number.isInteger(x[1]) && x[1] > 0 && x[1] < 1e6 && all.findIndex((y) => Array.isArray(y) && y[0] === x[0]) === i).map((x) => [x[0], x[1]]).slice(0, FISH.keep); });
    s.tosDay = int(data.tosDay, 0, 1e6, 0);
    [['dolls', DOLLS], ['comics', COMICS]].forEach(([key, list]) => { const had = obj(data[key]); list.forEach((x) => { if (Object.hasOwn(had, x.id) && had[x.id]) s[key][x.id] = 1; }); });
    s.newYear = int(data.newYear, 0, 9999, 0);
    const worn = obj(data.giftWear);
    PET_LOOK.baju.list.slice(1).forEach(([id]) => { if (Object.hasOwn(worn, id) && worn[id]) s.giftWear[id] = 1; });
    // Simpanan sebelum ada level langsung berdiri di level yang pantas, tanpa rentetan kartu.
    const earned = levelFor(xpOf(s));
    s.level = data.level === undefined ? earned : int(data.level, 1, LEVEL.max, earned);
    if (s.pet) s.pet.look = wearable(s, s.pet.look);
    const mate = obj(data.pal);
    const palName = s.pet ? cleanName(mate.name, PET.letters) : '';
    if (palName) s.pal = { name: palName, look: wearable(s, mate.look) };
    return s;
  }

  // ---------------------------------------------------------------- Kode pindahan

  const CODE_MARK = 'MEONG2.';
  const OLD_CODE = { mark: 'MEONG1.', until: Date.UTC(2027, 1, 1) }; // kode tanpa segel masih diterima sampai tanggal ini

  /** Simpanan sebagai satu baris teks yang bisa disalin ke perangkat lain. */
  const toCode = (s, now) => CODE_MARK + btoa(toText(s, now));

  /** Kebalikan toCode. Kode apa pun yang tidak utuh menghasilkan null, tidak pernah melempar error. */
  function fromCode(code, now) {
    const text = String(code || '').replace(/\s+/g, '');
    const old = text.startsWith(OLD_CODE.mark) && now < OLD_CODE.until;
    if (!old && !text.startsWith(CODE_MARK)) return null;
    try {
      const inside = atob(text.slice(CODE_MARK.length));
      if (sealState(inside) !== (old ? 'tanpa' : 'sah')) return null;
      const s = restore(inside, now);
      if (s) trimWealth(s);
      return s;
    } catch (e) { return null; }
  }

  /** Isi engine tidak bisa diganti dari luar, misalnya lewat konsol browser. */
  const lock = (x) => { if (x && typeof x === 'object' && !Object.isFrozen(x)) { Object.freeze(x); Object.values(x).forEach(lock); } return x; };

  return lock({
    BRANCHES, BRANCH_IDS, PLACE_IDS, ALL_CATS, WAVE, atBranch, hotelAt, owns, nextBranch, grown, floorList, facilityName, branchNeeds, branchOpen, branchReady, visit, emptyJar, jarLimit, jarTotal, findCount, pickWave,
    PET, PET_LOOK, PET_PARTS, HOTEL_LETTERS, KID, TRICKS, cleanName, renameHotel, petOpen, petLook, petType, adoptPet, petReady, patPet, petFloor, playKid,
    PAL, ANTICS, palOpen, anticNow, STAR, WISHES, RASI, starReady, makeWish, wishReady, grantWish, STAMP, stampOpen, stampReady, stampCard, stampDaily, ALBUMS, albumPrize, albumsReady, takeAlbum, LETTER, letterTaken, takeLetter, NEW_YEAR, newYear, newYearGift, takeNewYear, voteOf, vote, FISH, fishReady, takeFish, greetVisitor, COMICS, COMIC, comicOpen, newComics, photoParts, readComic, DOLLS, peekHotel, NEWS, BDAY, blowCake, startBirthday, WALL, hangPhoto, starPhoto, dropPhoto, DREAM, DREAMS, peekDream, dreamCount, RAINBOW, weatherId, rainbowReady, catchRainbow, LEVEL, TITLES, xpOf, xpFor, levelFor, levelInfo, clothes, clothesOpen, wearable,
    toCode, fromCode,
    VERSION, MAX_FLOORS, MAX_QUEUE, MAX_ROOM_LEVEL, MAX_FACILITY_LEVEL, MAX_STAFF_LEVEL, OFFLINE_CAP, URGENT,
    WAGE_PERIOD, REPAIR_TAPS, RIOT_TAPS, FIRST_EVENT_AT, SULTAN_LEVEL, NEEDS, CATS, TRAITS, TRAIT_IDS, ROOM_LEVELS,
    FLOORS, FACILITIES, STAFF, STAFF_IDS, STAFF_INTERVAL, MISSIONS, EVENT_NAMES, EVENT_TIME, VIRAL_PAY, CAT_NAMES,
    CARE_ALL_FLOOR, CARE_ALL_MIN, CARE_ALL_WAIT, GUIDE_STEPS, TOUR_STEPS, PLAY_STEPS,
    ROOM_FLOOR_FACTOR, MOODS, EVENT_HEARTS, INSPECT, VIRAL_SPEED, LESSONS, TIP_GAP,
    MAX_REGULARS, REGULAR, BONDS, SEASONS, SEASON_DAYS, seasonOn, seasonId, SNAP, MOMENTS, takePhoto, NAP, NAPS, tuckIn, NEIGHBOR, neighborHome, giftReady, greetNeighbor, GAME, GAMES, gameNew, gamesPaid, finishGame, FEST, FESTS, festId, festOffer, throwFest, DRAMA, DRAMAS, readDrama, endDrama, TRIP, PLACES, POSTCARDS, openMail, STICKERS, ORNAMENTS, stickerCount, ornaments, REVIEW, REVIEW_TOPICS, rating, THEMES, THEME_FLOOR, themeOn, themeId, morning, greet, shiftDay, SECRET, SECRETS, isHidden, nextSecret, secretFriends, friendOf, DECOR, DECOR_FLOOR, DECOR_MOOD, LIKE_MOOD, SLOTS, SLOT_IDS, MISSION_SET,
    getDecor, regularOf, roomDecor, bondOf, regularChance, releaseRegular, whereIs, guestPay,
    likedDecor, decorMood, decorOpen, decorStatus, placeDecor, removeDecor, placeDoll, allRooms, GUARD, hireGuard, jarRate, PAINTS, getPaint, paintStatus, paintRoom, BOX, BOX_ONLY, boxReady, boxPool, openBox,
    makeRng, newState, tick, catType, catRank, getRoom, isHome, albumCount, unlockedCats, nextCat, missionAt,
    basePay, moodMultiplier, payout, heartsFor, moodFace, isViral, barbarNextDoor, decayRate, moodIssues, moodTarget,
    urgentNeed, averageClean, eventUnit, moodCause, nextGoal, roomIssue, rankRooms, nextVacancy,
    roomGain, facilityGain, cheapestUpgrade, affordableUpgrade, careAllStatus, careAll,
    nextChore, guideTarget, startGuide, skipGuide, replayGuide, guideInfo, guideCard, guideNext, guidePick, guideProgress,
    nextLesson, learn, eventTarget, advice, bookTarget, missionTarget, tabLock,
    tabNews, spotlight, queueToast, clock, isNight, DAY_LENGTH, PHASES,
    accept, reject, care, repair, upgradeRoom, buildFloor, upgradeFacility, hireStaff,
    roomUpgradeCost, floorCost, facilityCost, staffCost, staffWage, totalWage,
    currentMission, claimMission, eventAllowed, startEvent, findRunaway, calmRiot,
    offlineRate, applyOffline, toSave, restore,
    confirmTime, seal, sealState, toText, wealthLimit, growthLimit, trimWealth, openSave,
  });
});
