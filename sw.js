/*
 * Main tanpa internet: seluruh game disimpan sekaligus saat pertama dibuka, lalu selalu dibaca dari simpanan itu.
 * Satu versi disimpan utuh atau tidak sama sekali. SUM memastikan unduhan saat situs sedang berganti versi tidak tercampur.
 * SUM lalu VERSION harus berubah setiap isi game berubah: `node --test tests/offline.test.js` memberi tahu nilainya.
 * Progres pemain ada di localStorage dan tidak disentuh berkas ini.
 */
'use strict';

const VERSION = '5eb3af92d75f';
// Sidik jari seluruh berkas di FILES. Kalau unduhannya tidak cocok, versi itu ditolak dan dicoba lagi nanti.
const SUM = '6f5a3fb83b99';
const PREFIX = 'menara-meong-';
const CACHE = PREFIX + VERSION;
const FILES = [
  './',
  'js/catat.js',
  'js/en.js',
  'js/engine.js',
  'js/stories.js',
  'js/art.js',
  'js/capit.js',
  'js/komik.js',
  'js/pulang.js',
  'js/studio.js',
  'js/trampolin.js',
  'js/pesta.js',
  'js/tahunbaru.js',
  'js/kabar.js',
  'js/music.js',
  'js/games.js',
  'js/play.js',
  'js/akun.js',
  'js/notif.js',
  'js/ui.js',
  'js/offline.js',
  'fonts/bungee.woff2',
  'fonts/plus-jakarta-sans.woff2',
  'manifest.webmanifest',
  'icons/180.png',
  'icons/192.png',
  'icons/512.png',
  'icons/maskable-512.png',
  'icons/lencana.png',
];

self.addEventListener('install', (event) => {
  // 'reload' melewati cache HTTP supaya versi baru tidak berisi berkas lama.
  event.waitUntil(download());
});

async function download() {
  const got = await Promise.all(FILES.map((f) => fetch(new Request(f, { cache: 'reload' }))));
  if (got.some((r) => !r.ok)) throw new Error('unduhan tidak lengkap');
  if (await fingerprint(got) !== SUM) throw new Error('berkasnya campuran dua versi');
  const cache = await caches.open(CACHE);
  await Promise.all(FILES.map((f, i) => cache.put(f, got[i])));
}

/** Sama dengan hitungan di tests/offline.test.js: sha256 tiap berkas, lalu sha256 dari gabungannya. */
async function fingerprint(got) {
  const sha = async (bytes) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const encode = (s) => new TextEncoder().encode(s);
  const each = await Promise.all(got.map(async (r, i) => sha(/\.(png|woff2)$/.test(FILES[i])
    ? await r.clone().arrayBuffer() : encode((await r.clone().text()).replace(/\r\n/g, '\n')))));
  return (await sha(encode(each.join('')))).slice(0, 12);
}

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())
    .then(() => { segarkanLama(); })); // tidak ditunggu: halaman baru dimuat hanya setelah aktivasi ini selesai
});

/** Halaman dari versi yang belum bisa memperbarui dirinya tidak menjawab, jadi dimuat ulang dari sini. Progresnya disimpan saat halaman ditutup. */
async function segarkanLama() {
  const semua = await self.clients.matchAll({ type: 'window' });
  semua.filter((c) => !/\/admin(\.html)?$/.test(new URL(c.url).pathname)).forEach((c) => {
    const jalur = new MessageChannel();
    const lama = setTimeout(() => c.navigate(c.url).catch(() => {}), 1500);
    jalur.port1.onmessage = () => clearTimeout(lama);
    c.postMessage({ tanya: 'versi' }, [jalur.port2]);
  });
}

// Dikirim halaman setelah semua berkasnya termuat, jadi pergantian versi aman. Versi baru tampil saat dibuka lagi.
self.addEventListener('message', (event) => { if (event.data === 'ganti') self.skipWaiting(); });

// Notifikasi dari api/_notif.js: { jenis, judul, isi }. Yang sejenis menggantikan yang lama supaya tidak menumpuk.
self.addEventListener('push', (event) => {
  let x = {};
  try { x = event.data.json() || {}; } catch (e) { /* tetap harus menampilkan sesuatu */ }
  const jenis = /^[a-z]{2,10}$/.test(x.jenis) ? x.jenis : 'surat';
  event.waitUntil(self.registration.showNotification(String(x.judul || 'Menara Meong'), { body: String(x.isi || ''), icon: 'icons/192.png', badge: 'icons/lencana.png', tag: 'meong-' + jenis, data: { jenis } }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const jenis = (event.notification.data || {}).jenis || 'surat';
  const hitung = fetch('api/akun', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ aksi: 'notifTekan', jenis }) }).catch(() => {});
  const buka = self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((semua) => {
    const game = semua.find((c) => c.url.startsWith(self.registration.scope) && !/\/admin(\.html)?$/.test(new URL(c.url).pathname));
    if (!game) return self.clients.openWindow('./?notif=' + jenis);
    game.postMessage({ notif: jenis });
    return game.focus();
  });
  event.waitUntil(Promise.all([buka, hitung]));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (/\/admin(\.html)?$/.test(new URL(request.url).pathname)) return; // panel admin selalu dari server
  const wanted = request.mode === 'navigate' ? './' : request;
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(wanted, { ignoreSearch: true }))
    .then((hit) => hit || fetch(request)));
});
