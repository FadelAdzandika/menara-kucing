/* Menara Meong: menyimpan game di perangkat supaya bisa dibuka tanpa internet. Aturannya ada di sw.js. */
(function () {
  'use strict';

  const installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const offline = { ready: false, fresh: false, installed };
  window.Offline = offline;
  // Hanya di alamat web sendiri: berkas lokal sudah offline, dan game yang ditanam di halaman lain ikut halamannya.
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol) || window.top !== window) return;

  /** Versi baru langsung menggantikan yang lama di belakang layar, lalu halaman memuat ulang dirinya saat pemain sedang diam (perbaruiSendiri di ui.js). */
  const swap = (worker) => {
    if (!worker) return;
    const done = () => { if (worker.state === 'activated') offline.fresh = true; };
    worker.addEventListener('statechange', done);
    worker.postMessage('ganti');
  };
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').then((reg) => {
      if (reg.active) swap(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const worker = reg.installing;
        worker.addEventListener('statechange', () => { if (worker.state === 'installed' && reg.active) swap(worker); });
      });
      // Aplikasi yang terpasang sering dibangunkan tanpa dimuat ulang, jadi versi baru dicari tiap kali dibuka lagi.
      let checked = Date.now();
      const look = () => {
        if (document.hidden || Date.now() - checked < 60e3) return;
        checked = Date.now();
        reg.update().catch(() => { /* sedang tanpa internet */ });
      };
      document.addEventListener('visibilitychange', look);
      setInterval(look, 15 * 60e3);
      return navigator.serviceWorker.ready;
    }).then(() => { offline.ready = true; }).catch(() => { /* tanpa simpanan offline, game tetap jalan seperti biasa */ });
  });
  // Dari ikon layar utama: minta browser tidak membuang progres saat memori penuh.
  if (installed && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
})();
