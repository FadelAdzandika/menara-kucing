# Menara Meong

Game tycoon hotel kucing untuk browser HP. HTML, CSS, dan JavaScript polos: tanpa build, tanpa library.

## Menjalankan
Buka `index.html` langsung di browser, atau `npx serve .` lalu buka alamatnya. Supaya terasa seperti di HP, pakai mode perangkat di DevTools (390x844).

## Tes
`node --test tests/engine.test.js` (Node 20 ke atas)

## Isi
| Berkas | Isi |
|---|---|
| `index.html` | Kerangka halaman dan CSS |
| `js/engine.js` | Aturan permainan, tanpa DOM, bisa dites |
| `js/art.js` | Semua gambar SVG kucing dan hotel |
| `js/ui.js` | Tampilan dan input |
| `tests/engine.test.js` | Unit test dan simulasi ekonomi |

Baca `LANJUTAN.md` untuk status dan rencana berikutnya.
