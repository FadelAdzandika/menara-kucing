/* Redis kecil di memori untuk tes akun: hanya perintah yang dipakai api/akun.js. */
'use strict';
const { skrip } = require('../api/akun.js');

module.exports = function tiruan() {
  const isi = new Map();
  const h = (k) => isi.get(k);
  const punya = (k, awal) => { if (!isi.has(k)) isi.set(k, awal); return isi.get(k); };
  const potong = (x, a, b) => x.slice(Number(a), Number(b) < 0 ? x.length + Number(b) + 1 : Number(b) + 1);
  const urut = (k) => Object.entries(h(k) || {}).sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? 1 : -1)).map((x) => x[0]);
  const redis = async (...p) => {
    const [cmd, ...a] = p.map(String);
    const [k, ...v] = a;
    if (cmd === 'INCR') { const n = Number(isi.get(k) || 0) + 1; isi.set(k, String(n)); return n; }
    if (cmd === 'EXPIRE') return 1;
    if (cmd === 'SET') { if (a.includes('NX') && isi.has(k)) return null; isi.set(k, a[1]); return 'OK'; }
    if (cmd === 'GET' || cmd === 'GETEX') return isi.has(k) ? isi.get(k) : null;
    if (cmd === 'DEL') return a.filter((x) => isi.delete(x)).length;
    if (cmd === 'HGETALL') return h(k) ? Object.entries(h(k)).flat() : [];
    if (cmd === 'HVALS') return Object.values(h(k) || {});
    if (cmd === 'HINCRBY') { const o = punya(k, {}); o[v[0]] = String(Number(o[v[0]] || 0) + Number(v[1])); return Number(o[v[0]]); }
    if (cmd === 'ZSCORE') return (h(k) || {})[v[0]] === undefined ? null : String(h(k)[v[0]]);
    if (cmd === 'HLEN') return Object.keys(h(k) || {}).length;
    if (cmd === 'HGET') return (h(k) || {})[v[0]] ?? null;
    if (cmd === 'HMGET') return v.map((x) => (h(k) || {})[x] ?? null);
    if (cmd === 'HSET') { const o = punya(k, {}); for (let i = 0; i < v.length; i += 2) o[v[i]] = v[i + 1]; return v.length / 2; }
    if (cmd === 'HDEL') { const o = h(k) || {}; v.forEach((x) => delete o[x]); return v.length; }
    if (cmd === 'LPUSH') return punya(k, []).unshift(...v);
    if (cmd === 'LTRIM') { isi.set(k, potong(h(k) || [], ...v)); return 'OK'; }
    if (cmd === 'LRANGE') return potong(h(k) || [], ...v);
    if (cmd === 'ZADD') { const nx = v[0] === 'NX'; const [skor, nama] = nx ? v.slice(1) : v; const o = punya(k, {}); if (!nx || !(nama in o)) o[nama] = Number(skor); return 1; }
    if (cmd === 'ZREM') { v.forEach((x) => delete (h(k) || {})[x]); return v.length; }
    if (cmd === 'ZCARD') return Object.keys(h(k) || {}).length;
    if (cmd === 'ZCOUNT') return Object.values(h(k) || {}).filter((x) => x >= Number(v[0])).length;
    if (cmd === 'ZRANGEBYSCORE') return Object.entries(h(k) || {}).filter((x) => x[1] >= Number(v[0])).sort((x, y) => x[1] - y[1]).flatMap((x) => [x[0], String(x[1])]);
    if (cmd === 'ZREVRANGE') return potong(urut(k), ...v);
    if (cmd === 'SCAN') { const awal = v[1].slice(0, -1); return ['0', [...isi.keys()].filter((x) => x.startsWith(awal))]; }
    if (cmd === 'EVAL') {
      const [teks, banyak, ...sisa] = a;
      const kunci = sisa.slice(0, Number(banyak));
      const g = sisa.slice(Number(banyak));
      const x = h(kunci[0]);
      if (teks === skrip.DAFTAR) { if (x) return 0; const o = {}; for (let i = 0; i < g.length; i += 2) o[g[i]] = g[i + 1]; isi.set(kunci[0], o); return 1; }
      if (teks === skrip.SIMPAN) {
        if (!x || x.gen !== g[0]) return -1;
        if (x.rev !== g[1]) return 0;
        Object.assign(x, { data: g[2], cap: g[3], at: g[4], rev: String(Number(x.rev) + 1), ringkas: g[5] });
        punya(kunci[1], {})[g[6]] = Number(g[4]);
        return Number(x.rev);
      }
      if (teks === skrip.GANTI) { if (!x || x.gen !== g[0]) return 0; Object.assign(x, { gen: String(Number(x.gen) + 1), garam: g[1], kunci: g[2], kode: g[3] }); return Number(x.gen); }
      if (teks === skrip.TITIP) { if (!x) return -1; if ((x.surat || '') !== g[0]) return 0; x.surat = g[1]; return 1; }
      if (teks === skrip.PILIH) { const o = punya(kunci[0], {}); if (g[0] in o) return Number(o[g[0]]); o[g[0]] = g[1]; o['n:' + g[1]] = String(Number(o['n:' + g[1]] || 0) + 1); return Number(g[1]); }
      if (teks === skrip.TAMBAH) { const o = punya(kunci[0], {}); for (let i = 1; i < g.length; i += 2) o[g[i]] = String(Number(o[g[i]] || 0) + Number(g[i + 1])); return 1; }
      if (teks === skrip.KODE) { if (!x) return 0; x.kode = g[0]; return 1; }
    }
    throw new Error('perintah tidak dikenal ' + cmd);
  };
  redis.banyak = (daftar) => Promise.all(daftar.map((p) => redis(...p)));
  redis.isi = isi;
  return redis;
};
