/*
 * Jadwal notifikasi, dipanggil Vercel dua kali sehari (crons di vercel.json; jamnya bisa meleset sampai satu jam).
 * Alamat ini aman dibuka siapa saja: di luar jamnya tidak berbuat apa-apa, dan tiap waktu hanya jalan sekali sehari.
 */
'use strict';
const { upstash } = require('./akun.js');
const { buat } = require('./_notif.js');

const waktu = (at) => { const j = Math.floor((at / 36e5 + 7) % 24); return j >= 12 && j < 14 ? 'siang' : j >= 17 && j < 19 ? 'sore' : ''; };

module.exports = async (req, res) => {
  const balas = (status, isi) => { res.statusCode = status; res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(isi)); };
  if (req.method !== 'GET') return balas(405, { gagal: 'aksi' });
  const kini = waktu(Date.now());
  if (!kini) return balas(200, { lewat: true });
  const redis = upstash(process.env);
  if (!redis) return balas(503, { gagal: 'server' });
  try {
    await buat(redis, process.env.VERCEL_ENV === 'production' ? 'mm:' : 'mm-uji:').jadwal(kini);
    return balas(200, {}); // jumlahnya hanya ada di panel admin
  } catch (e) {
    console.error('jadwal', e.message);
    return balas(500, { gagal: 'server' });
  }
};
module.exports.waktu = waktu;
