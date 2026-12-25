/*
 * Main tanpa internet: seluruh game disimpan sekaligus saat pertama dibuka, lalu selalu dibaca dari simpanan itu.
 * Satu versi disimpan utuh atau tidak sama sekali, jadi berkas lama dan baru tidak pernah tercampur.
 * VERSION harus berubah setiap isi game berubah: `node --test tests/offline.test.js` memberi tahu nilainya.
 * Progres pemain ada di localStorage dan tidak disentuh berkas ini.
 */
'use strict';

const VERSION = '84fee2e8f3b8';
const PREFIX = 'menara-meong-';
const CACHE = PREFIX + VERSION;
const FILES = [
  './',
  'js/engine.js',
  'js/stories.js',
  'js/art.js',
  'js/kabar.js',
  'js/music.js',
  'js/games.js',
  'js/play.js',
  'js/ui.js',
  'js/offline.js',
  'fonts/bungee.woff2',
  'fonts/plus-jakarta-sans.woff2',
  'manifest.webmanifest',
  'icons/180.png',
  'icons/192.png',
  'icons/512.png',
  'icons/maskable-512.png',
];

self.addEventListener('install', (event) => {
  // 'reload' melewati cache HTTP supaya versi baru tidak berisi berkas lama.
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Dikirim halaman setelah semua berkasnya termuat, jadi pergantian versi aman. Versi baru tampil saat dibuka lagi.
self.addEventListener('message', (event) => { if (event.data === 'ganti') self.skipWaiting(); });

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const wanted = request.mode === 'navigate' ? './' : request;
  event.respondWith(caches.open(CACHE)
    .then((cache) => cache.match(wanted, { ignoreSearch: true }))
    .then((hit) => hit || fetch(request)));
});
