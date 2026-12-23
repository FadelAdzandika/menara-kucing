# Status dan rencana

Diperbarui 23 Desember 2026.

## Sedang dikerjakan (tahap 1)
Kode di branch ini sudah bisa dimainkan dan unit test lulus, tetapi tahap 1 belum selesai diuji di browser.
- Pemasangan gambar baru kucing dan hotel (`js/art.js`)
- UI lebih tenang: kamar hanya menampilkan nama, mood, dan balon; satu sorotan utama dalam satu waktu; "Hias kamar" terbuka setelah staf pertama
- Setelah lolos uji: unggah ke Vercel

## Berikutnya (tahap 2)
1. Waktu: tanggal dan jam di atas menara, 1 hari sekitar 6 menit main, pagi/siang/sore/malam, lampu menyala, tamu malam berbeda
2. Cerita langganan: satu cerita pendek tiap naik tingkat akrab, bisa dibaca ulang di Album
3. Pesanan khusus: tamu minta dekorasi atau level kamar tertentu, bayar lebih kalau dituruti, tanpa hukuman
4. Buku tamu: ulasan lucu berbintang sesuai kejadian, di Album
5. Nama hotel sendiri (tap papan nama)
6. Kucingku sendiri: nama, bentuk, dan warna; langsung jadi langganan
7. Kartu pamer: satu gambar untuk dibagikan

## Aturan yang dijaga
- Simpanan ada di localStorage `menara-meong-v1` dengan `VERSION = 1`. Simpanan lama harus selalu bisa dibuka; semua data masuk lewat `restore()`.
- Jangan menambah tombol tetap di layar utama. Fitur baru dikenalkan satu per satu.
- Angka di buku panduan diambil dari konstanta engine.
- Teks dari pemain (nama hotel, nama kucing) wajib di-escape dan divalidasi.
- Tanpa `alert`, `confirm`, `prompt`, atau sumber eksternal baru selain font.
- Target sentuh minimal 44px, tanpa scroll horizontal di 360x640 dan 390x844.
