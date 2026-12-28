# Status dan rencana

Diperbarui 23 Desember 2026.

## Tahap 1: lolos uji otomatis, belum diunggah
- Gambar baru kucing dan hotel (`js/art.js`) serta UI yang lebih tenang sudah diuji di Edge pada 390x844 dan 360x640: semua lembar, semua kejadian, tap acak, dan simpanan rusak
- Diperbaiki saat uji: papan "Bangun lantai" dan titik tab Bangun tidak lagi menyala bersamaan; teks di lembar Staf dan Bangun tidak lagi terjepit tombol harga
- Belum: coba di HP sungguhan, lalu unggah ke Vercel

## Berikutnya (tahap 2)
1. Selesai: waktu (jam di bawah koin, pagi/siang/sore/malam, lampu, tamu malam). Dihitung dari `s.t`, tidak menambah isi simpanan
2. Selesai: cerita langganan (satu cerita tiap naik tingkat akrab, dibaca ulang di Album) dan kucing misterius (mulai lantai 3, tampil sebagai bayangan, 3 kali pulang bahagia membuka identitasnya)
   - Semua teks ada di `js/stories.js`: 4 cerita per jenis, 3 petunjuk per kucing misterius. Jam datang dan angkanya di `SECRETS` dan `SECRET` di `js/engine.js`
   - Simpanan mendapat dua isi baru, `secrets` dan `secretDay`. Simpanan lama tetap terbuka dan mulai dari nol
3. Selesai: tema hari, musim, stiker, buku tamu, dan foto kenangan
   - Angkanya di `THEMES`, `SEASONS`, `STICKERS`, `ORNAMENTS`, `REVIEW`, `SNAP`, dan `MOMENTS` di `js/engine.js`; teks ulasan dan foto di `js/stories.js`
   - Tema dan musim dihitung dari hari, jadi tidak disimpan. Hari untuk keduanya berganti jam 7 pagi (`shiftDay`)
   - Album sekarang daftar isi. Bagian baru cukup ditambah di `ALBUM` pada `js/ui.js`
4. Selesai: kartu pos. Langganan akrab liburan sendiri dan pemain cukup tap amplopnya (`TRIP`, `POSTCARDS`)
5. Selesai: musik latar (`js/music.js`), empat lagu orisinal mengikuti waktu hari, ditambah lagu pesta dan dua lagu per cabang (`pantai`, `pantaimalam`: `uke` = petikan ukulele, `surf` = ombak pelan; `gunung`, `gunungmalam`: `bell` = denting kotak musik). Lagunya dipilih `tune()` di ui.js. Not ditulis sebagai angka di `SONGS`; saklarnya terpisah dari efek suara
   - Selesai: animasi kucing (`idleRooms`, `reactCat`, `leaveRoom` di `js/ui.js`, gerak berulang di CSS). Hanya transform dan opacity; kelas `art-still` tetap diam
   - Selesai: tamu di lobi lebih sabar (`PATIENCE`, `FULL_PATIENCE` di `js/engine.js`)
   - Selesai: kucing ketiduran (`NAPS`, `tuckIn`) dan kucing tetangga Pak Kumis (`NEIGHBOR`, `greetNeighbor`). Keduanya hanya muncul di kolom fasilitas supaya tidak menutupi kamar; teksnya di `js/stories.js`
   - Selesai: pesta di hari tanpa tema (`FESTS`, `festOffer`, `throwFest`) dan drama antarlangganan (`DRAMAS`, `readDrama`, `endDrama`; ceritanya di `dramas` pada `js/stories.js`)
   - Selesai: minigame di tab Main (`GAMES`, `finishGame` di engine; aturan di `js/games.js`, layar di `js/play.js`). Tiga permainan pertama tiap hari dibayar
   - Selesai: Cabang Pantai (`BRANCHES.pantai`, `visit`, `emptyJar`, `pickWave` di engine). Membukanya butuh 5 lantai Hotel Kota dan 400 hati (tidak dipotong), lalu dibayar 20.000 koin sekali (`branchNeeds`, `branchOpen`, `branchReady`); cabang yang sudah terbuka di simpanan lama tidak membayar lagi. Hotel yang dikunjungi selalu ada di `s.rooms`, `s.floors`, dst.; yang ditinggal dibekukan di `s.others[tempat]`, masing-masing dengan celengan (`jar`) sendiri. Syarat "terbuka di lantai sekian" wajib memakai `grown(s)`, bukan `s.floors`. Di simpanan, Hotel Kota tetap di tempat lamanya dan cabangnya di `beach`
   - Selesai: Cabang Gunung (`BRANCHES.gunung`, simpanan `snow`). Syaratnya Hotel Kota 5 lantai, Cabang Pantai 3 lantai, dan 900 hati, lalu 60.000 koin sekali. Punya 4 tamu, 3 lantai, 6 harta, dan 2 lagu sendiri. Cabang baru cukup ditambah di `BRANCHES` (engine), `PLACES` dan `ALBUM` (ui), teks di stories, gambar di art, dan dua lagu bernama sama dengan tempatnya
   - Selesai: nama hotel (`renameHotel`, tap papan atap), kucingku (`PET`, `PET_LOOK`, `adoptPet`, `petFloor`; jenisnya untuk digambar `milik-bentuk-warna-corak-kalung`), kucing cilik (`KID`, `playKid`, `cat.kid`), minigame Petak Umpet (`HIDE`), dan kartu pamer (`drawShare` di ui.js, gambarnya `Art.showcard`). Nama dari pemain selalu lewat `cleanName`
   - Selesai: mimpi (`DREAMS`, `peekDream`), baju Kucingku (`PET_LOOK.baju`, angka terakhir = level terbukanya), pelangi dan salju (`weatherId`, `catchRainbow`), serta Level dan XP. XP dihitung `xpOf(s)` dari catatan yang sudah ada, jadi yang disimpan hanya `level` (hadiah yang sudah diterima). Sumber XP baru harus angka yang tidak pernah berkurang
   - Selesai: layar muat (`#loading` di index.html, ditutup `hideLoading` di ui.js)
   - Selesai: stempel harian (`STAMP`, `stampCard`, `stampDaily`; memakai tanggal di perangkat, bukan hari hotel; kartu penuh membuka baju lewat angka kelima di `PET_LOOK.baju`), minigame Cuci Kucing (`WASH`), tutorial minigame (`TUTOR` di play.js, pemain contohnya `DEMO` di games.js, tampil sekali lewat `gameNew`), dan Riwayat versi di Menu
   - Selesai: teman Kucingku (`PAL`, `ANTICS`, `anticNow`; disimpan di `s.pal`), bintang jatuh (`STAR`, `WISHES`, `RASI`, `makeWish`, `grantWish`), halaman Minigame (`SHEETS.mini`, dibuka dari satu tombol di Menu), Cuci Kucing tiga tahap (`WASH.steps`, alat menurut `phase`), dan Menara Kucing yang goyang (`lean`, `sway`)
   - Selesai: minigame Kucing Seluncur (`SLIDE`, `seluncur` di games.js). Kucing diam di satu ketinggian dan lerengnya yang bergerak; `pave` membuat baris berikutnya: ikan di jalur aman, ikan emas di luar jalur, gundukan selalu jauh dari jalur. Penunggangnya Kucingku kalau ada (`rider`). Tidak ada batas waktu (permintaan pemain): yang habis adalah `lives`, dan makin jauh makin cepat. Tempat berganti tiap `SLIDE.place`; tempat baru cukup ditambah di `SLIDE.places`, `snowSlope` dan TOYS di art.js, `SAY` dan `SOUND` di play.js, serta `KAMUS`
   - Selesai: minigame Kucing Sekandang (`HOME`, `kandang` di games.js), tanpa waktu. `solve` mencari jalan keluar: kamar baru selalu dipastikan bisa diselesaikan, dan setelah tiap langkah yang membuat buntu, satu kandang bantuan datang dengan bayaran satu nyawa. Paling banyak 10 kandang supaya muat di lapangan
   - Tangkap Ikan: mangkuk digambar di depan ikan supaya ikan hilang di bibirnya. Menara Kucing roboh (`topple`) kalau terlalu miring lebih dari `STACK.tip` detik
   - Selesai: akun nickname dan password (`api/akun.js` di server Vercel, `js/akun.js` di perangkat, layarnya `SHEETS.akun`, `akunKode`, `akunPilih` di ui.js). Datanya di Upstash Redis lewat `UPSTASH_REDIS_REST_URL` dan `UPSTASH_REDIS_REST_TOKEN` di Environment Variables Vercel; pratinjau PR memakai awalan `mm-uji:` supaya terpisah dari pemain. `localStorage` tetap yang utama, akun hanya salinannya. `rev` mencegah dua perangkat saling menimpa: kalau perangkat ini sudah dimainkan sejak simpanan terakhir (`kotor`), pemain yang memilih. Ajakan daftar (`hitungAjakan`) muncul sesudah 5 menit main dan boleh ditolak
   - Selesai: kucing cilik bisa ditekan terus dan bergerak (`KID_ACTS`, `kidAct`, `kidHTML` di ui.js). Hadiah hati tetap sekali per tamu (`playKid`). Jangan ada putaran penuh: pemilik beberapa kali melapor si kecil tampak terbalik
   - Selesai: hadiah album (`ALBUMS`, `albumPrize`, `albumsReady`, `takeAlbum`; yang sudah diambil dicatat di `s.albumGifts`). Album baru yang bisa penuh cukup ditambah di `ALBUMS` (engine) dan `ALBUM` (ui); baju hadiahnya memakai id album sebagai isian keenam di `PET_LOOK.baju`
   - Selesai: berteman (`SHEETS.teman`, `SHEETS.kunjung` di ui.js, `takeFish` dan `peekHotel` di engine.js, aksi `teman*` di api/akun.js)
     - `mm:teman:<nama>` berisi status tiap nama: y berteman, k kuajak, m mengajakku, t kutolak. Pengajak yang ditolak tidak diberi tahu dan ajakannya tidak tampil lagi. `mm:ikan:<penerima>` berisi hari terakhir tiap pengirim, jadi ikan tidak bisa diambil dua kali (`s.fish`)
     - `temanKunjung` hanya mengirim yang terlihat di layar (kamar, nama hotel, Kucingku). Jangan ditambah koin, akun, atau simpanan utuh. Sengaja tanpa chat
     - Adu rekor (`SHEETS.rekor`, `board`, `rivalResult`): rekor ikut di ringkasan akun saat menyimpan. Sengaja hanya antar teman dan tanpa hadiah, karena nilai dari HP pemain bisa dicurangi
     - Link ajakan: `/?teman=<nickname>`, disimpan di `menara-meong-undangan` sampai pemain menjawab
   - Selesai: panel admin (`admin.html`, `js/admin.js`) dan Kotak Surat (`SHEETS.surat` di ui.js, `takeLetter` di engine.js). Sengaja tidak ditulis di `kabar.js`
     - Yang boleh masuk panel hanya akun dengan `peran` = `admin` di Redis. Dipasang sendiri oleh pemilik di console Upstash: `HSET mm:akun:<nickname huruf kecil> peran admin`; dicabut dengan `HDEL mm:akun:<nickname> peran`. Server memeriksa peran di tiap permintaan, dan panel minta password lagi tiap 2 jam
     - Surat untuk semua ada di `mm:surat` dan dibaca lewat `GET /api/akun` (disimpan 60 detik di Vercel); surat pribadi ada di akunnya. Hadiah yang sudah diambil dicatat di `s.letters`, baju dari surat di `s.giftWear`
     - Kirim saran (`SHEETS.saran`): butuh akun, tiga sehari. Server menyimpan isinya di `mm:saran`, urutannya di `mm:saran:baru` dan `mm:saran:beres` (masing-masing paling banyak 300). Membalas dari panel menandainya selesai
     - Polling adalah surat umum yang punya `pilihan`. Suaranya di `mm:polling:<id>` (satu per akun atau perangkat), pertanyaannya di `mm:polling`; pilihan pemain dicatat di `s.votes`
     - Pencatatan (`js/catat.js`, dimuat paling dulu): hitungan per hari (WIB) di `mm:hari:<hari>`, disimpan 100 hari. `aktif`/`baru`/`balik` per perangkat, `g-<id>` minigame dan `h-<id>` halaman (berapa kali dibuka), berawalan `o` = berapa perangkat. Tanpa nickname dan tanpa kode perangkat. Minigame atau halaman baru: tambah di `FITUR` api/akun.js, `HALAMAN` catat.js, dan `NAMA` admin.js; tes memastikan daftarnya sama
     - Laporan error (`masalah`) ada di `mm:masalah`, paling banyak 60. Hanya error yang jejaknya dari berkas game. Error yang ditangkap sendiri dilaporkan lewat `Catat.salah(e)`
     - Skrip uji ke situs live harus memblokir `catat` dan `masalah` supaya angka pemain tidak tercampur
     - Blokir HP: `alat` = kode acak perangkat (`menara-meong-alat`), lima terakhir diingat di akunnya. Yang diblokir ada di `mm:hp`; `perangkat` ditanyakan tiap game dibuka dan layarnya `#kunci` (`tampilKunci` di ui.js, diingat di `menara-meong-kunci`). Perangkat admin (`mm:hp:admin`) selalu dilewati. Menghapus data browser membuat kode baru, jadi ini penghalang saja. Akun baru dibatasi 2 sehari per perangkat
     - Laju koin dan hati (`wajar` di api/akun.js, `growthLimit` di engine.js): kenaikan sejak simpanan terakhir dibandingkan dengan batasnya, kelebihannya ditolak (`cepat`). Mengganti hotel lewat kode pindahan atau memilih hotel perangkat dikirim dengan `ganti: true`, paling banyak 3 kali seminggu. Hadiah tiap surat dicatat di `mm:hadiah`. Sumber koin baru yang besar perlu diperiksa terhadap `GROWTH`
     - Blokir akun (`adminBlokir`): isian `blokir` di akunnya, daftarnya di `mm:blokir`. Yang diblokir tidak bisa menyimpan, berteman, atau masuk, tetapi tetap bisa main di perangkatnya; datanya utuh dan admin tidak bisa diblokir. Siapa pun tetap bisa membuat akun baru
     - Pengaman koin dan hati (`tests/aman.test.js`). Semua hitungan tetap di HP, jadi ini penghalang, bukan jaminan:
       - Simpanan dan kode pindahan (`MEONG2.`) diberi segel di ujung JSON-nya (`seal`, `sealState` di engine.js). Yang diubah diganti salinan `menara-meong-cadangan` (`openSave`). Kode lama `MEONG1.` diterima sampai 1 Februari 2027
       - Koin tidak bisa melebihi `stats.earned` + `gifted`. Sumber koin baru wajib lewat `addCoins` (pendapatan) atau `addGift` (hadiah), kalau tidak koinnya terpotong
       - Jam: `Akun.waktu()` memakai jam server kalau jam HP meleset lebih dari 3 menit; `confirmTime` mengubah waktu yang terlanjur dibayar menjadi utang. Hadiah harian baru harus memakai `waktu()` atau `today()`, bukan `Date.now()`
       - Server menolak simpanan bersegel rusak (`layak` di api/akun.js) dan menghitungnya di isian `tolak` akun; panel menandainya "Perlu dicek"
       - Jangan mengembalikan situs ke versi sebelum segel: versi lama membuang segelnya, lalu versi baru menganggap simpanannya diubah
     - Panel tidak bisa mengubah simpanan atau menghapus akun pemain; jangan ditambah tanpa diminta. `admin.html` tidak masuk `FILES` sw.js
   - Selesai: notifikasi HP (tanpa nomor versi baru). Pengirimnya `api/_notif.js` (Web Push tanpa paket tambahan), jadwalnya `api/jadwal.js` lewat `crons` di vercel.json (05.00 dan 10.00 UTC; paket gratis hanya boleh sekali sehari tiap baris dan bisa meleset satu jam), sisi pemain `js/notif.js` dan `SHEETS.notif`, penerimanya `push` dan `notificationclick` di sw.js
     - Kunci pengirim dibuat sendiri di `mm:notif:kunci`. Jangan dihapus: semua pemain harus menyalakan notif lagi. Perangkat ada di `mm:notif`, catatan kirimnya di `mm:notif:kirim`, kabar teman yang menunggu di `mm:kabar:<nama>`
     - Notif otomatis (`kangen`, `teman`, `ultah`) paling banyak satu sehari tiap perangkat, dan tidak dikirim kalau baru main kurang dari tiga jam. `surat` dikirim langsung kalau admin mencentangnya
     - Hari ulang tahun direncanakan di perangkat (`Notif.ultah`), lalu pestanya dimulai `startBirthday` di engine, supaya isi notifnya benar
     - Hitungan `nk-<jenis>` (terkirim) dan `nt-<jenis>` (ditekan) ada di `mm:hari:<hari>`
   - Selesai: Malam Tahun Baru (tanpa nomor versi baru; `newYear`, `takeNewYear` di engine, `SHEETS.tahunbaru` dan `urusTahun` di ui.js, gambar dan kembang api di `js/tahunbaru.js`). Mengikuti tanggal perangkat dan berulang tiap tahun: 28 Desember hitung mundur, 31 Desember dan 1 Januari ada hadiah. Baju dari acara memakai isian ketujuh di `PET_LOOK.baju`
   - Tiap game dibuka, `perbaruiSaatMuat` di offline.js mencari dan memasang versi baru selagi layar muat tampil (paling lama 4 detik mencari). Halaman dari versi lama yang tidak menjawab `tanya` dimuat ulang oleh sw.js
   - Pembaruan terpasang sendiri saat game sudah terbuka: `perbaruiSendiri` di ui.js memuat ulang halaman saat versi baru siap dan pemain sedang diam (tanpa kartu, lembar, atau minigame yang terbuka). Kartu "Ada versi baru" sudah dihapus
   - Taman atap pernah dibuat lalu dibatalkan atas permintaan pemilik; jangan ditambahkan lagi tanpa diminta
   - Selesai: komik hotel (`COMICS`, `readComic` di engine; gambar dan teks di `js/komik.js`, layarnya `SHEETS.komik` dan `SHEETS.bab`). Tiap bab empat panel; bab baru cukup ditambah di `COMICS`, `NASKAH`, dan CSS `.km-<bab>`. N adalah Nenek, jati dirinya baru dibuka di bab terakhir
   - Selesai: komik bergerak (tanpa nomor versi baru). Bagian gambar yang bergerak dibungkus `K.a('<nama>', gambar, selisih, '--o:titik putar')` di `js/komik.js`; gerakannya `.kg-<nama>` di `index.html`, mati kalau HP memilih kurangi gerakan. Kucing yang memegang barang pakai `K.tenang` supaya tangannya tidak lepas. Panel muncul bergantian (`--mulai`), tap di komik menampilkan semuanya, sampul di daftar bab diam (`K.mati`).
   - Selesai: minigame Mesin Capit (`CLAW`, `capit` di games.js; gambarnya `js/capit.js`). Lapangannya mengikuti layar lewat `size`. Bonekanya (`DOLLS`) dicatat di `s.dolls` dan punya album `boneka`
   - Semua minigame tanpa batas: berakhir hanya karena nyawa habis, dan kesulitannya naik terus lewat `rise` dan `shrink` di games.js. Minigame baru wajib mengikuti aturan ini. Bar waktu layar membaca `status(s).time`
   - Selesai (14.0): minigame Pulang ke Kandang (`WALK`, `pulang` di games.js; gambarnya `js/pulang.js`). `jump` = tap, `move` = geseran; keduanya dibedakan di play.js saat jari bergerak
   - Selesai (14.0): Studio foto (`studio`, `drawPhoto` di ui.js; gambarnya `js/studio.js`), boneka di kamar (`room.doll`, `placeDoll`; satu boneka satu kamar, hanya hiasan), dan Penjaga cabang (`GUARD`, `hireGuard`, `s.guards`)
   - Selesai (15.0): minigame Trampolin Kucing (`BOUNCE`, `trampolin` di games.js; gambarnya `js/trampolin.js`). Waktu dan tempat mendarat dipilih saat memantul (`plan`), supaya dua pendaratan selalu terkejar
   - Selesai (15.0): Dinding foto (`WALL`, `s.wall`, `hangPhoto`, `SHEETS.dinding`; papan dan bingkainya di `js/pesta.js`). Yang disimpan hanya pilihan fotonya, bukan gambarnya; saat dibagikan dicetak sebagai Polaroid, Story, atau Mendatar (`SHAPES`, `StudioArt.bagikan`), dan `toPNG` mencetak ulang kalau hasilnya kosong; `temanKunjung` ikut mengirimnya. Ulang tahun langganan (`BDAY`, `tickBirthday`, `blowCake`): `cake` di data langganan = hari terakhir dirayakan
   - Tampilan 15.0 ada di bagian "Tampilan 15.0" paling bawah CSS `index.html` dan menimpa gaya lama di atasnya
   - Selesai: kucing teman mampir (`visitor` di ui.js, `greetVisitor` di engine, aksi `temanTos`). `mm:tos:<penerima>` berisi hari terakhir tiap penyapa, dan isian `*` hari terakhir pemilik akun menyapa
   - Menu dibagi kelompok (`menuGroups` di ui.js): fitur baru cukup satu `tile(...)` di kelompoknya, dan kelompok kosong tidak tampil
   - Kelancaran minigame: selama permainan terbuka `#app` berkelas `playing`, hotelnya disembunyikan dan animasinya dijeda (jangan pakai `:has()` untuk ini, hotelnya ikut dihitung ulang tiap ada benda baru). `paintScene` memakai ulang gambar yang sudah lewat; id benda jangan berganti di tengah permainan
   - Minigame baru wajib punya aturan di `RULES`, contoh main di `DEMO`, tiga langkah di `TUTOR`, dan latar serta gambar kartu di art.js
   - Nomor versi X.Y: X naik untuk update besar (fitur baru), Y naik untuk perbaikan bug dan peningkatan kecil. Berlaku mulai 3.0
   - Rilis versi baru: (1) tambah versi di urutan teratas `js/kabar.js` (JSON murni, paling banyak 5 butir, isi `tanggal` dan `jenis`), (2) kalau perlu perkenalan, tambah di atas `WHATS_NEW` di ui.js dengan angka `NEWS` baru dan naikkan `NEWS` di engine.js, (3) perbarui `SUM` dan `VERSION` di sw.js. Pemain yang sedang membuka game mendapat kartu "Ada versi baru!" (`offline.js` mencari pembaruan tiap kali game dibuka kembali)
   - Bahasa Inggris (`js/en.js`): game, simpanan, dan aturan tetap berbahasa Indonesia; terjemahan dipasang saat teks akan tampil (`patch()`, `dress()`, dan pengamat DOM untuk minigame dan pesan singkat). Mode Indonesia tidak menjalankan apa pun. Pilihannya di `localStorage['menara-meong-bahasa']`, tombolnya `langLink()` dan baris Bahasa di Pengaturan
   - Setiap teks baru wajib ditambah di `KAMUS` pada `js/en.js`; versi baru di `kabar.js` memakai kolom `en`. `node --test tests/en.test.js` memeriksa cerita dan data; teks layar dicek dengan `Lang.missed = new Set()` lalu memainkan gamenya
6. Pesanan khusus: tamu minta dekorasi atau level kamar tertentu, bayar lebih kalau dituruti, tanpa hukuman

## Main tanpa internet
Selesai: `sw.js` menyimpan seluruh game di perangkat setelah dibuka sekali lewat alamat web. Font sudah ada di `fonts/`.
Setiap kali isi game berubah, jalankan `node --test tests/offline.test.js` dan ganti `SUM`, lalu `VERSION`, di `sw.js` dengan nilai yang diminta. `SUM` membuat unduhan yang tercampur dua versi ditolak (pernah terjadi di 4.0: layar abu-abu tanpa kartu). Kalau game tetap gagal mulai, skrip di `index.html` membuang simpanan berkas dan mengunduh ulang tanpa menyentuh progres. Kalau lupa, pemain lama tidak mendapat versi baru.

## Aturan yang dijaga
- Tetap casual: fitur baru cukup satu tap, tanpa bahan, stok, atau pilihan yang bisa salah.
- Simpanan ada di localStorage `menara-meong-v1` dengan `VERSION = 1`. Simpanan lama harus selalu bisa dibuka; semua data masuk lewat `restore()`.
- Jangan menambah tombol tetap di layar utama. Fitur baru dikenalkan satu per satu.
- Angka di buku panduan diambil dari konstanta engine.
- Teks dari pemain (nama hotel, nama kucing) wajib di-escape dan divalidasi.
- Tanpa `alert`, `confirm`, `prompt`, atau sumber eksternal, termasuk font.
- Target sentuh minimal 44px, tanpa scroll horizontal di 360x640 dan 390x844.
