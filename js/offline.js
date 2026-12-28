/* Menara Meong: menyimpan game di perangkat supaya bisa dibuka tanpa internet. Aturannya ada di sw.js. */
(function () {
  'use strict';

  const installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  // cek: selesai saat layar muat boleh dibuka. Kalau ada versi baru, halaman dimuat ulang sebelum itu.
  const offline = { ready: false, fresh: false, installed, cek: Promise.resolve() };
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
  // Dijawab supaya sw.js tahu halaman ini bisa memperbarui dirinya sendiri. Halaman lama tidak menjawab dan dimuat ulang oleh sw.js.
  navigator.serviceWorker.addEventListener('message', (event) => { if (event.data && event.data.tanya === 'versi' && event.ports[0]) event.ports[0].postMessage('sendiri'); });

  const CEK = { kunci: 'menara-meong-muat', jeda: 60e3, cari: 4e3, unduh: 25e3 };
  const termuat = new Promise((ok) => { if (document.readyState === 'complete') ok(); else window.addEventListener('load', ok, { once: true }); });
  const tunggu = (ms) => new Promise((ok) => setTimeout(ok, ms));
  /** Tiap game dibuka: cari versi baru selagi layar muat tampil, pasang, lalu muat ulang. Tanpa internet atau terlalu lama, game dibuka seperti biasa. */
  async function perbaruiSaatMuat() {
    if (!navigator.serviceWorker.controller || navigator.onLine === false) return;
    try { if (Date.now() - Number(sessionStorage.getItem(CEK.kunci)) < CEK.jeda) return; } catch (e) { return; } // baru saja dimuat ulang
    const reg = await Promise.race([navigator.serviceWorker.getRegistration().then((r) => r && r.update().then(() => r)), tunggu(CEK.cari)]);
    const worker = reg && (reg.installing || reg.waiting);
    if (!worker) return;
    const tip = document.getElementById('loading-tip');
    if (tip) tip.textContent = window.Lang && window.Lang.on ? 'Installing the new version. Your hotel is safe.' : 'Memasang versi baru. Hotelmu tetap aman.';
    await termuat; // simpanan lama dibuang saat versi berganti, jadi berkas halaman ini harus sudah lengkap
    const jadi = await Promise.race([new Promise((ok) => {
      const lihat = () => {
        if (worker.state === 'installed') worker.postMessage('ganti');
        else if (worker.state === 'activated') ok(true);
        else if (worker.state === 'redundant') ok(false);
      };
      worker.addEventListener('statechange', lihat);
      lihat();
    }), tunggu(CEK.unduh)]);
    if (!jadi) return;
    sessionStorage.setItem(CEK.kunci, Date.now());
    location.reload();
    await tunggu(8e3); // layar muat tetap menutup sampai halamannya berganti
  }
  offline.cek = perbaruiSaatMuat().catch(() => { /* game tetap dibuka dengan versi yang ada */ });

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
