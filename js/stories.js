/*
 * Menara Meong: semua teks cerita. Tidak ada logika di sini, jadi bebas disunting.
 * tales: 4 cerita per jenis, terbuka di tingkat Akrab, Sahabat, Keluarga, lalu Belahan Jiwa. Dua sampai tiga kalimat.
 * clues: 3 petunjuk tiap kucing misterius, satu tiap dia pulang bahagia. reveals: kalimat saat identitasnya terbuka.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Stories = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const tale = (title, text) => ({ title, text });

  const tales = {
    oren: [
      tale('Raja tanpa istana', 'Di gang, semua memanggilku Raja. Tapi raja juga kehujanan kalau atap warungnya bocor.'),
      tale('Mahkota tutup panci', 'Dulu aku punya mahkota dari tutup panci. Hilang waktu dikejar yang punya panci. Jangan bilang siapa-siapa.'),
      tale('Rakyat yang pindah', 'Teman-teman gangku satu per satu diadopsi. Aku pura-pura tidak peduli, lalu duduk di gang itu sampai pagi.'),
      tale('Titah terakhir', 'Hari ini aku turun takhta. Jadi raja itu sepi, jadi langgananmu tidak. Titah terakhirku: tambah makan.'),
    ],
    belang: [
      tale('Cuti pertama', 'Sepuluh tahun aku menjaga pasar dan belum pernah cuti. Hari pertama libur, aku malah menjaga pintu kamarku sendiri.'),
      tale('Pencuri ikan asin', 'Aku pernah mengejar pencuri ikan asin sampai tiga gang. Ternyata dia punya empat anak. Sejak itu ikanku sering hilang satu.'),
      tale('Peluit tua', 'Peluit ini dari Pak Mamat, penjaga pasar sebelum aku. Bunyinya sudah sumbang, tapi aku tidak mau yang baru.'),
      tale('Lapor, aman', 'Tiap malam aku keliling lorong hotelmu sebelum tidur. Tidak ada yang menyuruh. Aku cuma ingin kamu tidur nyenyak.'),
    ],
    kecap: [
      tale('Payung yang tertinggal', 'Orang bilang aku pembawa sial. Padahal waktu itu aku cuma mau mengembalikan payung yang tertinggal.'),
      tale('Bulan yang mampir', 'Dulu aku tidur di atap warung. Lampu hotelmu kukira bulan yang mampir.'),
      tale('Satu suara di gelap', 'Aku tidak takut gelap. Aku cuma takut tidak ada yang mencariku di dalamnya. Lalu kamu memanggil namaku.'),
      tale('Warna yang pas', 'Dulu aku ingin berbulu putih supaya disukai. Sekarang tidak lagi. Kamu selalu menemukanku, padahal aku sewarna malam.'),
    ],
    telon: [
      tale('Rapat tiga warna', 'Yang oren mau makan, yang hitam mau tidur, yang putih mau pulang. Rapatnya alot. Akhirnya kami ke sini.'),
      tale('Suara terbanyak', 'Dulu aku sulit memilih rumah. Tiga kali pindah, tiga kali menyesal. Di hotelmu, hasil suaranya tiga lawan nol.'),
      tale('Kain perca', 'Ibuku bilang aku dijahit dari sisa selimut saudara-saudaraku. Jadi kalau rindu mereka, aku tinggal melihat perutku.'),
      tale('Pendapat keempat', 'Kalau tiga warnaku bertengkar, sekarang aku bertanya padamu. Kamu pendapat keempat, dan biasanya yang benar.'),
    ],
    siam: [
      tale('Bab satu', 'Jadi begini ceritanya. Tapi sebelum itu ada cerita lain dulu. Kamu tidak sedang buru-buru, kan?'),
      tale('Surat tak terkirim', 'Aku menulis surat untuk sahabat lamaku setiap minggu. Tidak pernah kukirim, takut dia sudah lupa. Suratnya ada empat puluh.'),
      tale('Balasan', 'Kemarin satu surat kukirim. Balasannya datang tadi pagi, sembilan halaman! Ternyata dia juga menyimpan surat.'),
      tale('Diam yang enak', 'Aneh ya, denganmu aku bisa diam. Dulu aku bicara terus karena takut ditinggal. Sudah, itu saja ceritaku hari ini.'),
    ],
    persia: [
      tale('Jadwal bulu', 'Senin disisir ke kiri, Selasa ke kanan. Rabu aku menangis karena lupa ini hari apa.'),
      tale('Juara dua', 'Aku pernah ikut lomba kucing cantik dan dapat juara dua. Yang juara satu ternyata boneka. Tidak ada yang mau mengaku.'),
      tale('Rambut kusut', 'Waktu kecil buluku kusut dan tidak ada yang mau menyisir. Makanya sekarang aku cerewet. Aku cuma belum percaya ada yang sabar.'),
      tale('Hari tanpa sisir', 'Hari ini aku datang tanpa sisiran. Berantakan, pesek, apa adanya. Kamu tetap tersenyum, jadi jadwalnya kuhapus.'),
    ],
    sphynx: [
      tale('Sweter nomor tujuh', 'Ini sweter nomor tujuh. Yang enam lagi sedang dicuci, dan aku bersembunyi sampai kering.'),
      tale('Dikira kerupuk', 'Pernah aku tertidur di meja warung. Bangun-bangun aku sudah ditaruh di stoples. Hangat juga, sebenarnya.'),
      tale('Rajutan nenek', 'Semua sweterku dirajut nenek di ujung gang. Matanya sudah rabun, jadi lengannya sering tiga. Aku pakai semuanya.'),
      tale('Tidak kedinginan lagi', 'Tadi malam sweterku tertinggal di lemari dan aku baru sadar waktu pagi. Ternyata hotelmu sudah cukup hangat.'),
    ],
    astro: [
      tale('Batu nomor satu', 'Batu bulan ini untukmu. Kelihatannya seperti batu parkiran, tapi percayalah, ongkos kirimnya beda.'),
      tale('Sinyal dari jauh', 'Di bulan tidak ada suara. Aku bicara dengan bayanganku sendiri, dan dia selalu setuju. Membosankan.'),
      tale('Titik kecil', 'Dari atas sana aku mencari hotelmu. Kecil sekali, satu titik kuning. Aku melambai tiap malam, barangkali kamu lihat.'),
      tale('Pendaratan terakhir', 'Mereka menawariku terbang ke Mars. Kubilang nanti dulu. Aku sudah mendarat di tempat yang benar.'),
    ],
    selancar: [
      tale('Ombak pertama', 'Ombak pertamaku setinggi mata kaki. Aku jatuh, bangun, lalu bercerita ke semua orang bahwa itu badai.'),
      tale('Papan pinjaman', 'Papan ini sebenarnya papan setrika ibuku. Beliau belum tahu. Kalau beliau menelepon, bilang aku sedang rapat.'),
      tale('Lomba tahun lalu', 'Aku ikut lomba dan pulang paling akhir. Penontonnya sudah bubar, tapi satu anak kecil tetap bertepuk tangan.'),
      tale('Tempat mendarat', 'Peselancar selalu mencari ombak berikutnya. Aku sudah berhenti mencari. Teras hotelmu ternyata tempat mendarat paling empuk.'),
    ],
    pelampung: [
      tale('Tiga lapis aman', 'Aku pakai pelampung di pantai, di kamar mandi, dan saat minum. Tidak ada yang tahu kapan air berubah pikiran.'),
      tale('Bak mandi nenek', 'Waktu kecil aku terpeleset ke bak mandi nenek. Dalamnya dua jengkal. Bagiku itu samudra, dan aku selamat.'),
      tale('Satu jari kaki', 'Kemarin aku mencelupkan satu jari kaki ke laut. Cuma satu, cuma sebentar. Tapi itu jari yang paling berani.'),
      tale('Kempis sedikit', 'Hari ini pelampungku kukempiskan sedikit. Bukan karena airnya jadi ramah, tapi karena kamu berdiri di sebelahku.'),
    ],
    turis: [
      tale('Peta terbalik', 'Tiga hari aku mengikuti peta terbalik. Tempat yang kutemukan bagus semua, jadi petanya tidak pernah kubalik lagi.'),
      tale('Album penuh', 'Fotoku ada delapan ribu dan semuanya wajahku. Pemandangannya ada di belakang, tertutup telinga kiri.'),
      tale('Foto yang buram', 'Foto kesukaanku justru yang buram. Waktu itu ada yang membuatku tertawa, jadi kameranya ikut bergoyang.'),
      tale('Foto berdua', 'Aku baru sadar tidak pernah memotret orang lain. Sini, berdiri di sebelahku. Kali ini telingaku kulipat.'),
    ],
    penyelam: [
      tale('Rekor dunia', 'Aku pernah menyelam tiga detik penuh. Saksinya seekor kepiting, sayangnya dia menolak tanda tangan.'),
      tale('Masker berembun', 'Maskerku selalu berembun, jadi aku belum pernah melihat apa pun di bawah sana. Tapi suasananya kudengar bagus.'),
      tale('Yang kucari', 'Dulu ada lonceng kecil di kalungku, jatuh waktu naik perahu. Sejak itu aku belajar menyelam, tiga detik demi tiga detik.'),
      tale('Bunyi lonceng', 'Loncengnya tidak pernah ketemu. Tapi bel meja resepsionismu bunyinya persis sama, jadi aku berhenti mencari.'),
    ],
    kunang: [
      tale('Lampu yang malu', 'Kalau aku senang, buluku makin terang. Maaf ya, semalam lorongmu silau. Itu gara-gara sarapannya.'),
      tale('Teman anak kecil', 'Dulu ada anak yang takut gelap, jadi tiap malam aku duduk di jendelanya. Sekarang dia sudah besar dan berani. Aku bangga, tapi agak kesepian.'),
      tale('Malam mati lampu', 'Waktu satu kampung mati lampu, aku keliling sampai pagi. Itu malam paling lelah dan paling bahagia dalam hidupku.'),
      tale('Jendela yang baru', 'Aku sudah lama mencari jendela berikutnya untuk dijaga. Ternyata jendelanya banyak, bertingkat, dan ada papan namanya.'),
    ],
    kardus: [
      tale('Samudra belakang pasar', 'Kapalku berlayar melewati samudra di belakang pasar. Kata orang itu genangan. Orang memang kurang imajinasi.'),
      tale('Kapal yang karam', 'Kapal pertamaku karam kena hujan. Kapten sejati tidak menangis. Matanya cuma ikut kehujanan.'),
      tale('Peta rahasia', 'Di dasar kardusku ada peta. Semua tempat kucoret karena tidak ada yang cocok untuk berlabuh. Tinggal satu yang belum dicoret.'),
      tale('Berlabuh', 'Hari ini jangkar kuturunkan. Kardusku boleh kamu simpan di gudang. Kalau rindu laut, aku tinggal pinjam sebentar.'),
    ],
    payung: [
      tale('Matahari yang galak', 'Sekali kena matahari, hidungku merah tiga hari. Matahari itu tidak sopan. Dia menyapa semua orang terlalu dekat.'),
      tale('Payung bertambal', 'Payung ini sudah kutambal sebelas kali. Yang memberi dulu bilang, pakai sampai kita bertemu lagi.'),
      tale('Janji di halte', 'Tiap sore aku menunggu di halte yang sama, takut dia tidak mengenaliku tanpa payung. Bertahun-tahun, tapi aku tidak menyesal.'),
      tale('Payung dilipat', 'Tadi sore payungku kulipat dan aku duduk di jendelamu. Mataharinya hangat. Kurasa dia memang ingin aku sampai di sini.'),
    ],
    hantu: [
      tale('Nilai C minus', 'Ujian menakutiku dapat C minus. Pengujinya bilang aku terlalu sopan karena mengetuk pintu dulu.'),
      tale('Tugas praktik', 'Tugasku menakuti satu tamu hotel ini. Aku bilang bu, tamunya malah memberiku selimut. Nilainya jadi D.'),
      tale('Surat dari kantor hantu', 'Mereka bilang aku tidak berbakat dan boleh pulang. Masalahnya, aku tidak tahu pulang itu ke mana.'),
      tale('Pegawai tetap', 'Aku sudah berhenti magang. Sekarang tugasku menjaga supaya tidak ada yang takut malam-malam. Nilaiku sendiri: A.'),
    ],
    pemainski: [
      tale('Rem itu mitos', 'Guruku mengajari tiga hal: berdiri, meluncur, dan minta maaf. Bagian mengerem jatuh di hari libur.'),
      tale('Juara tiga', 'Aku pernah juara tiga lomba ski. Pesertanya tiga, dan satu di antaranya pohon.'),
      tale('Salju pertama', 'Waktu kecil aku kira salju itu langit yang rontok. Aku mengumpulkannya semalaman supaya bisa dikembalikan.'),
      tale('Garis akhir', 'Semua lintasan yang kupilih sekarang berujung di depan hotelmu. Aku tetap belum bisa mengerem, tapi kamu selalu membuka pintu.'),
    ],
    pendaki: [
      tale('Isi ransel', 'Ranselku isinya tuna, tuna cadangan, dan peta menuju tuna. Tendanya tertinggal, tapi itu bukan prioritas.'),
      tale('Puncak yang salah', 'Aku menancapkan bendera di puncak dengan bangga. Ternyata itu atap warung. Pemiliknya baik, aku diberi teh.'),
      tale('Surat dari atas', 'Di setiap puncak aku menulis surat untuk rumah. Tidak pernah kukirim, karena aku selalu pulang lebih dulu.'),
      tale('Dua cangkir', 'Dulu aku mendaki membawa satu cangkir. Sekarang kubawa dua. Pemandangan bagus ternyata lebih hangat kalau ada kamu.'),
    ],
    pemandian: [
      tale('Lima menit lagi', 'Aku bilang lima menit lagi pada hari Selasa. Sekarang hari Jumat, dan airnya masih hangat.'),
      tale('Handuk di kepala', 'Handuk ini bukan gaya. Di bawahnya ada camilan, dan tolong jangan beri tahu yang lain.'),
      tale('Kucing takut air', 'Dulu aku takut air seperti kucing lain. Lalu nenek menaruh kakiku di baskom hangat, dan takutnya larut.'),
      tale('Tempat paling hangat', 'Aku sudah mencoba pemandian di tujuh gunung. Yang membuatku betah ternyata bukan airnya, tapi suaramu menyapa tiap pagi.'),
    ],
    selimut: [
      tale('Kulit kedua', 'Orang bertanya apakah aku pernah melepas selimut ini. Pernah, sekali, waktu dicuci. Kami berdua menangis.'),
      tale('Kaki rahasia', 'Ada yang bertaruh kakiku enam. Ada yang bilang roda. Aku tidak menjawab karena taruhannya sudah besar.'),
      tale('Tambalan biru', 'Tambalan biru ini dari ibuku, yang hijau dari kakakku. Kalau dingin, aku seperti dipeluk satu keluarga.'),
      tale('Muat berdua', 'Selimut ini belum pernah kubuka untuk siapa pun. Malam ini agak dingin. Sini, ujungnya masih muat satu lagi.'),
    ],
  };

  // Harta tiap cabang (finds di BRANCHES, engine.js).
  const findLines = {
    kerang: 'Ditempelkan ke telinga, bunyinya bukan laut. Bunyinya gosip.',
    botol: 'Suratnya hanya satu kalimat: tolong kirim botol lagi.',
    bintang: 'Seharusnya dia pulang ke langit subuh tadi. Alarmnya tidak bunyi.',
    bebek: 'Sudah menyeberangi tiga samudra, dan masih menolak bilang cari siapa.',
    sandal: 'Pasangannya mungkin di pulau lain, sedang mencari juga.',
    mutiara: 'Tiap dilihat dia menutup diri. Tunggu sebentar, nanti mengintip lagi.',
    jamur: 'Topinya sudah dipakai sebelum musim dingin mulai. Perencana yang baik.',
    pinus: 'Jatuh dari pohon, lalu mengaku sedang turun ski.',
    sarung: 'Cuma sebelah. Yang satunya pasti sama dinginnya.',
    kristal: 'Bentuknya tidak ada duanya. Dia sering mengingatkan soal itu.',
    lonceng: 'Berbunyi sendiri tiap ada yang lapar. Jadi berbunyi terus.',
    boneka: 'Hidungnya wortel. Sudah dua kali dicicipi tamu.',
  };

  const clues = {
    kunang: ['Lorong yang dia lewati tetap terang, padahal lampunya mati.', 'Di bantalnya tertinggal sehelai bulu yang masih menyala.', 'Seorang anak bilang, dulu ada cahaya kecil yang menjaga jendelanya.'],
    kardus: ['Dia menolak kasur dan minta kamarnya disebut kabin.', 'Ada jejak lakban di lantai dan coretan gambar jangkar.', 'Sebelum pulang dia berteriak: angkat sauh!'],
    payung: ['Dia berjalan memutar jauh demi tidak kena cahaya jendela.', 'Lantainya basah tetesan air, padahal di luar tidak hujan.', 'Dia minta tirai ditutup, lalu mengucapkan terima kasih dengan sangat anggun.'],
    hantu: ['Terdengar suara pelan: bu. Lalu: maaf, mengganggu ya?', 'Dia lupa cara menembus tembok dan akhirnya mengetuk pintu.', 'Kartu namanya jatuh. Tulisannya: masih belajar.'],
  };

  const reveals = {
    kunang: 'Bulunya menyala dalam gelap. Selama ini dia mencari jendela baru untuk dijaga.',
    kardus: 'Penjelajah tujuh samudra, semuanya dari dalam satu kardus.',
    payung: 'Anggun, selalu membawa payung, dan takut sekali pada matahari.',
    hantu: 'Hantu baru yang belum bisa menakuti siapa pun. Dia malah minta ditemani.',
  };

  // Isi buku tamu menurut kejadiannya (REVIEW_TOPICS di engine.js). Dipakai bergiliran.
  const reviews = {
    bahagia: ['Saya datang untuk satu malam, pulangnya lupa jalan.', 'Pelayanannya cepat. Baru curhat dua kalimat, makanannya sudah datang.', 'Bintang lima. Bintang keenam saya simpan untuk kunjungan berikutnya.', 'Dielus sebelum diminta. Ini hotel atau surga?', 'Saya bilang ke tetangga hotelnya jelek, supaya tetap sepi.'],
    lumayan: ['Bagus. Bintangnya kurang satu karena saya kucing.', 'Lumayan. Saya cari-cari kesalahannya dan hampir ketemu.', 'Enak, tapi tidak ada yang menyapa ekor saya.', 'Boleh juga. Jangan besar kepala.'],
    suka: ['Ada barang kesukaan saya di kamar. Siapa yang membocorkan?', 'Dekorasinya saya pandangi tiga jam. Tidak menyesal.', 'Barang di pojok itu boleh dibawa pulang? Sudah telanjur di tas.'],
    kardus: ['Kamarnya kardus mi. Sempurna, jangan diganti.', 'Kasurnya bertuliskan rasa ayam bawang. Tidurnya jadi lapar.', 'Sederhana, tapi kardusnya asli.'],
    mewah: ['Kamarnya terlalu mewah. Saya jadi menyisir kumis dulu sebelum tidur.', 'Bantalnya lebih empuk dari saya. Tersinggung sedikit.', 'Saya berpura-pura jadi orang kaya. Tidak ada yang curiga.'],
    tetangga: ['Kasurnya empuk, tapi tetangga saya makan tembok.', 'Kamar sebelah latihan perang jam dua siang.', 'Temboknya tipis. Saya jadi tahu semua masalah kamar sebelah.'],
    langganan: ['Datang lagi. Bukan karena rindu, kebetulan lewat. Setiap hari.', 'Mereka hafal nama saya. Saya pura-pura tidak terharu.', 'Sudah seperti rumah, cuma lebih banyak yang mengelus.'],
    rusak: ['Kamarnya punya ventilasi tambahan berbentuk lubang.', 'Pintunya copot. Katanya konsep terbuka.', 'Ada palu di kamar saya. Apakah saya karyawan?'],
    sempit: ['Saya Sultan. Mahkota saya tidak muat di kamar ini.', 'Kamarnya kecil sekali, pelayan saya terpaksa tidur di koper.', 'Karpet merahnya mana?'],
    makan: ['Perut saya berbunyi lebih keras dari bel kamar.', 'Saya memesan makan. Yang datang harapan.', 'Akhirnya saya makan brosur hotelnya.'],
    bersih: ['Masuk warna putih, keluar warna abu-abu.', 'Sampo hanya terlihat di iklan.', 'Kutu saya ikut memberi bintang satu.'],
    main: ['Saking bosannya, saya menghitung bulu sendiri. Ada empat ribu.', 'Hiburannya cuma menatap tembok. Temboknya menang.', 'Bola benangnya dipajang, tidak boleh dimainkan?'],
    hujan: ['Kehujanan di jalan, dihanduki di lobi. Saya hampir menangis, untung sudah basah.', 'Hujan deras, tapi di sini hangat. Payung saya tertinggal dengan sengaja.'],
    pasar: ['Ramai sekali. Saya sempat antre di barisan yang salah dan membeli terong.', 'Datang untuk belanja, malah menginap. Ikannya saya titip di resepsionis.'],
    purnama: ['Semalam semua melolong. Saya ikut, padahal saya kucing.', 'Bulannya bagus. Saya lari keliling kamar delapan puluh kali.'],
    malas: ['Ulasan ini saya tulis sambil tidur. Zzz.', 'Tidak melakukan apa-apa seharian. Capek juga.'],
    gajian: ['Baru gajian, langsung ke sini. Besok makan angin lagi.', 'Semua tamu pakai perhiasan. Saya pakai tutup botol. Tidak ada bedanya.'],
  };

  // Keterangan tiap foto kenangan (MOMENTS di engine.js).
  const photoLines = {
    mager: 'Sudah tiga kali difoto. Belum pernah bangun.', kenyang: 'Bukan gendut. Ini persediaan.', tersangka: 'Katanya kamarnya memang sudah begitu.',
    gemetar: 'Bukan kedinginan. Itu tetangganya lewat.', jatuhmiskin: 'Dia bilang ini cuma sementara.', kembar: 'Yang kiri asli. Atau yang kanan.',
    sahabat: 'Senyum ini tidak diberikan ke sembarang hotel.', istimewa: 'Buktinya ada. Dia memang nyata.', basah: 'Payungnya dipinjam ikan.',
    melolong: 'Tiket habis. Tetangga menangis.', rebah: 'Agenda: tidur. Hasil: disetujui.', tenar: 'Minta difoto dari sisi yang lebih berbulu.',
  };

  // Isi kartu pos: 3 untuk tiap tempat (POSTCARDS di engine.js). Dipakai semua jenis kucing.
  const postcards = {
    pantai1: 'Lautnya luas sekali. Aku minum sedikit, ternyata asin. Siapa yang menumpahkan garam?',
    pantai2: 'Aku membuat istana pasir. Lalu kupakai buang air. Rajanya marah.',
    pantai3: 'Ada kepiting mengajak salaman. Jangan mau. Hidungku masih merah.',
    gunung1: 'Akhirnya sampai puncak! Pemandangannya kabut semua. Bagus, katanya.',
    gunung2: 'Dingin sekali di sini. Aku tidur di dalam topi pendaki. Pendakinya belum sadar.',
    gunung3: 'Aku berteriak meong, gunungnya menjawab meong. Kami sekarang berteman.',
    malam1: 'Naik bianglala dua belas kali. Turunnya jalanku miring sampai sekarang.',
    malam2: 'Aku menang lempar gelang! Hadiahnya ikan. Ikannya sudah tidak ada, jangan tanya.',
    malam3: 'Ada topeng kucing dijual di sini. Kupakai. Tidak ada yang melihat bedanya.',
    bulan1: 'Aku melompat sekali, turunnya tiga hari kemudian. Tolong simpan makan malamku.',
    bulan2: 'Ternyata bulan bukan keju. Sudah kujilat di empat tempat berbeda.',
    bulan3: 'Dari sini hotelmu kelihatan kecil. Aku melambai. Kamu tidak balas. Tidak apa-apa.',
  };

  // Keterangan tiap tempat tidur aneh (NAPS di engine.js).
  const napLines = {
    pot: 'Disiram tiap pagi. Tumbuhnya ke samping.', laci: 'Kunci kamar 2A ada di bawahnya. Semoga tidak ada yang butuh.',
    panci: 'Tenang, kompornya mati. Kokinya yang panik.', karung: 'Beratnya bertambah empat kilo. Tidak ada yang curiga.',
    bak: 'Mandi boleh, asal tidak pakai air.', handuk: 'Lembut, hangat, dan mendengkur. Tamu minta yang ini lagi.',
    bola: 'Satu bola ini napasnya teratur sekali.', perosotan: 'Meluncur setengah jalan, lalu lupa mau ke mana.',
    timbangan: 'Angkanya tidak dibaca. Demi perasaan semua pihak.', tas: 'Pasien pertama hari ini. Keluhannya: mengantuk.',
  };

  // Kucing tetangga (NEIGHBOR di engine.js): satu kalimat tiap kali disapa, lalu hadiah paginya.
  const neighborLines = [
    'Dia melirik sebentar, lalu pura-pura membaca tiang listrik.', 'Kali ini dia mengangguk. Sedikit. Mungkin cuma pegal.',
    'Katanya cuma kebetulan lewat. Tiga hari berturut-turut.', 'Dia duduk di depan pintu. Bukan menunggu kamu, katanya.',
    'Dia membawa bantal sendiri. Untuk jaga-jaga.', 'Katanya cuma mau numpang duduk. Kopernya empat.',
  ];
  const giftLines = [
    'Sandal sebelah kiri. Yang kanan menyusul.', 'Daun paling bagus sekompleks.', 'Tutup botol antik, umur dua hari.',
    'Koran kemarin. Beritanya masih hangat, tadi dia tiduri.', 'Batu. Katanya mirip kamu.', 'Kaus kaki tetangga sebelah. Jangan bilang siapa-siapa.',
  ];

  // Drama antarlangganan (DRAMAS di engine.js). {a} dan {b} diganti nama pemerannya.
  // scenes = tiga adegan; choices = dua tombol penutup; ends = kelanjutan tiap pilihan.
  const dramas = {
    ikan: {
      scenes: ['Tiap pagi ada seekor ikan di depan kamar {b}. Pengirimnya misterius. {a} bersiul terlalu keras.',
        '{b} membalas dengan setengah ikan. Setengahnya lagi dia makan. {a} menangis bahagia.',
        '{a} ingin mengaku, tapi mulutnya penuh ikan. {b} menunggu dengan sabar.'],
      choices: ['Beri tisu', 'Pura-pura lewat'],
      ends: ['Mulut bersih, pengakuan lancar. Sekarang mereka makan ikan berdua. Satu piring, dua ekor.',
        '{b} sudah tahu dari awal. Kumis {a} bau ikan sejak hari pertama.'],
    },
    bantal: {
      scenes: ['Bantal {a} hilang. {b} tidur dengan dua bantal. Katanya bawaan lahir.',
        '{a} membalas dengan mengambil selimut {b}. Sekarang satu kedinginan, satu pegal.',
        'Bulu bantal beterbangan di lorong. Tidak ada yang ingat siapa yang mulai.'],
      choices: ['Beri bantal ketiga', 'Ikut perang'],
      ends: ['Bantal ketiga dipakai bersama. Bantal pertama dan kedua sekarang kesepian.',
        'Kamu kalah telak. Mereka berdamai demi merayakan kemenangan.'],
    },
    surat: {
      scenes: ['{b} mendapat surat: Kamu manis. Tertanda, bukan {a}.',
        'Surat kedua datang. Ada cap kakinya. Ukurannya persis kaki {a}.',
        'Surat ketiga: Temui aku di tangga. {a} sudah menunggu di sana dari kemarin.'],
      choices: ['Antar {b} ke tangga', 'Balas suratnya'],
      ends: ['Mereka duduk di tangga sampai pagi. Tamu lain terpaksa lewat jendela.',
        'Balasannya: Kamu juga manis. {a} pingsan tiga menit, lalu minta dibacakan lagi.'],
    },
    jendela: {
      scenes: ['Sinar matahari paling hangat ada di satu jendela. {a} dan {b} sama-sama merasa punya.',
        'Mereka membuat jadwal. {a} dapat pagi. {b} dapat pagi juga. Jadwalnya gagal.',
        'Hari ini mendung. Dua-duanya tetap berebut jendela, demi harga diri.'],
      choices: ['Geser sofanya', 'Tunggu matahari'],
      ends: ['Sofanya muat untuk dua ekor. Ternyata dari dulu juga muat.',
        'Mataharinya muncul. Mereka sudah tertidur bertumpuk dan tidak melihatnya.'],
    },
    nyanyi: {
      scenes: ['{a} bernyanyi jam dua pagi. {b} mengetuk tembok. {a} mengira itu irama.',
        '{b} ikut bernyanyi supaya {a} berhenti. Malah jadi duet.',
        'Besok mereka mau konser. Nama grupnya belum sepakat.'],
      choices: ['Usul: Dua Meong', 'Usul: Tolong Tidur'],
      ends: ['Dua Meong tampil semalam penuh. Penontonnya satu, dan dia terjebak di lift.',
        'Tolong Tidur langsung terkenal. Semua penonton tertidur. Itu pujian.'],
    },
    kotak: {
      scenes: ['Ada kardus kosong di lobi. {a} masuk duluan. {b} sudah ada di dalam.',
        'Kardusnya dibagi dua dengan garis kapur. Ekor {b} melewati batas negara.',
        'Kardusnya jebol. {a} dan {b} saling menatap. Hening sekali.'],
      choices: ['Cari kardus baru', 'Tempel pakai lakban'],
      ends: ['Kardus barunya lebih besar. Mereka tetap duduk berdesakan di pojok yang sama.',
        'Lakbannya menempel di {a}, {b}, dan kamu. Sekarang kalian keluarga.'],
    },
  };
  /** Teks drama dengan nama pemerannya. part: 1-3 = adegan, 'a' atau 'b' = penutup. */
  function dramaLine(text, a, b) { return text.replace(/\{a\}/g, a).replace(/\{b\}/g, b); }

  /** Kucing cilik: satu kalimat per jenis. */
  const kidLines = {
    oren: 'Baru bisa jalan minggu lalu. Sudah menguasai dua kamar.',
    belang: 'Ikut jaga pos. Tertidur di menit pertama.',
    kecap: 'Bersembunyi di bayangan sendiri, lalu kaget.',
    telon: 'Belum bisa memilih mau jadi warna apa.',
    siam: 'Kosakatanya baru satu, tapi diulang terus.',
    persia: 'Lebih banyak bulunya daripada kucingnya.',
    sphynx: 'Sweternya masih kebesaran. Katanya nanti muat.',
    astro: 'Cita-citanya ke bulan. Untuk sekarang, ke atas lemari.',
    selancar: 'Berlatih ombak di keset kamar mandi.',
    pelampung: 'Pelampungnya dipakai juga waktu minum.',
    turis: 'Memotret kakinya sendiri 14 kali.',
    penyelam: 'Menahan napas tiga detik, lalu minta tepuk tangan.',
    pemainski: 'Meluncur dari bantal ke kasur. Mendarat di mangkuk.',
    pendaki: 'Puncak pertamanya: anak tangga nomor dua.',
    pemandian: 'Bebek mainannya ikut antre handuk.',
    selimut: 'Yang terlihat cuma hidung. Sisanya masih rahasia.',
  };
  /** Mimpi kucing: satu kalimat per mimpi (DREAMS di engine.js). */
  const dreamLines = {
    ikan: 'Tiket pesawat mahal. Ikan ini cuma minta digaruk siripnya.',
    kardus: 'Kerajaannya luas, tiga kardus. Rakyatnya satu, dia sendiri.',
    bulan: 'Umpannya keju. Yang tersangkut malah bintang.',
    mochi: 'Empuk, kenyal, dan sedikit digigit di ujungnya.',
    konser: 'Penontonnya sepuluh ribu. Lagunya cuma satu kata: meong.',
    perahu: 'Ombaknya hangat dan berasa ayam.',
    bola: 'Makin cepat lari, makin besar bolanya. Dia tidak keberatan.',
    super: 'Kekuatannya menyelamatkan camilan yang jatuh.',
    taman: 'Disiram tiap pagi, dipanen tiap jam makan.',
    kecil: 'Hotelnya muat di pelukan. Katanya, memang seharusnya begitu.',
  };
  /** Tingkah Kucingku dan temannya (ANTICS). */
  const anticLines = {
    jilat: 'Gratis, tapi model rambutnya tidak bisa dipilih.',
    kejar: 'Garis finisnya pindah-pindah. Dua-duanya merasa menang.',
    tumpuk: 'Yang di bawah tidak protes. Mungkin sudah kesemutan.',
    rebutan: 'Ikannya mainan. Rebutannya sungguhan.',
    kardus: 'Kardusnya muat satu. Mereka tidak setuju.',
  };
  /** Rasi bintang dari permintaan yang terkabul (RASI). */
  const rasiLines = {
    ikan: 'Terlihat paling jelas saat perut lapar.',
    kardus: 'Kosong di tengahnya. Justru itu yang bagus.',
    bantal: 'Menatapnya sepuluh detik pasti menguap.',
    tapak: 'Jejak kucing pertama yang jalan-jalan di langit.',
    benang: 'Ujungnya belum pernah ditemukan.',
    kumis: 'Bintang di ujungnya sering berkedut.',
    tikus: 'Selalu bersembunyi di balik awan.',
    mangkuk: 'Selalu penuh. Itu sebabnya letaknya di langit.',
  };
  return { anticLines, rasiLines, dreamLines, kidLines, dramas, dramaLine, napLines, neighborLines, giftLines, postcards, photoLines, tales, findLines, clues, reveals, reviews };
});
