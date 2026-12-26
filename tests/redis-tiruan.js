/* Redis kecil di memori untuk tes akun: hanya perintah yang dipakai api/akun.js. */
'use strict';
const { skrip } = require('../api/akun.js');

module.exports = function tiruan() {
  const isi = new Map();
  const h = (k) => isi.get(k);
  const redis = async (...p) => {
    const [cmd, ...a] = p.map(String);
    if (cmd === 'INCR') { const n = Number(isi.get(a[0]) || 0) + 1; isi.set(a[0], String(n)); return n; }
    if (cmd === 'EXPIRE') return 1;
    if (cmd === 'SET') { isi.set(a[0], a[1]); return 'OK'; }
    if (cmd === 'GETEX') return isi.has(a[0]) ? isi.get(a[0]) : null;
    if (cmd === 'DEL') return a.filter((k) => isi.delete(k)).length;
    if (cmd === 'HGETALL') return h(a[0]) ? Object.entries(h(a[0])).flat() : [];
    if (cmd === 'EVAL') {
      const [teks, , k, ...v] = a;
      const x = h(k);
      if (teks === skrip.DAFTAR) { if (x) return 0; const o = {}; for (let i = 0; i < v.length; i += 2) o[v[i]] = v[i + 1]; isi.set(k, o); return 1; }
      if (teks === skrip.SIMPAN) {
        if (!x || x.gen !== v[0]) return -1;
        if (x.rev !== v[1]) return 0;
        Object.assign(x, { data: v[2], cap: v[3], at: v[4], rev: String(Number(x.rev) + 1) });
        return Number(x.rev);
      }
      if (teks === skrip.GANTI) { if (!x || x.gen !== v[0]) return 0; Object.assign(x, { gen: String(Number(x.gen) + 1), garam: v[1], kunci: v[2], kode: v[3] }); return Number(x.gen); }
    }
    throw new Error('perintah tidak dikenal ' + cmd);
  };
  redis.isi = isi;
  return redis;
};
