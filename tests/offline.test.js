'use strict';
// Jalankan: node --test tests/offline.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f));
const text = (f) => read(f).toString('utf8').replace(/\r\n/g, '\n');
const sw = text('sw.js');
const files = [...sw.match(/const FILES = \[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => (m[1] === './' ? 'index.html' : m[1]));

test('sidik jari berkas cocok, supaya unduhan campuran dua versi ditolak', () => {
  const sha = (data) => createHash('sha256').update(data).digest('hex');
  const want = sha(files.map((f) => sha(/\.(png|woff2)$/.test(f) ? read(f) : text(f))).join('')).slice(0, 12);
  assert.equal(sw.match(/const SUM = '([^']*)'/)[1], want, `ganti SUM di sw.js menjadi '${want}', lalu perbarui VERSION`);
});

test('versi offline mengikuti isi game', () => {
  const hash = createHash('sha256').update(sw.replace(/const VERSION = '[^']*'/, ''));
  files.forEach((f) => hash.update(f + '\0').update(/\.(png|woff2)$/.test(f) ? read(f) : text(f)));
  const want = hash.digest('hex').slice(0, 12);
  assert.equal(sw.match(/const VERSION = '([^']*)'/)[1], want, `ganti VERSION di sw.js menjadi '${want}'`);
});

test('semua berkas yang dipakai halaman ikut tersimpan, tanpa sumber luar', () => {
  const html = text('index.html');
  const icons = JSON.parse(text('manifest.webmanifest')).icons.map((i) => i.src);
  const used = [...html.matchAll(/(?:src|href)="([^"]+)"|url\("?([^")]+)"?\)/g)].map((m) => m[1] || m[2])
    .filter((u) => !/^(data:|#)/.test(u)).concat(icons);
  assert.ok(used.includes('js/ui.js') && used.includes('fonts/bungee.woff2'));
  used.forEach((u) => assert.ok(files.includes(u), u + ' tidak ada di FILES sw.js'));
});

test('riwayat versi: JSON murni, lengkap, dan terurut dari yang terbaru', () => {
  const kabar = text('js/kabar.js');
  const list = JSON.parse(kabar.slice(kabar.indexOf('= [') + 2, kabar.lastIndexOf(']') + 1));
  list.forEach((k) => assert.ok(/^\d+\.\d+$/.test(k.versi) && k.nama && k.isi.length >= 1 && k.isi.length <= 5, k.versi));
  const order = list.map((k) => k.versi.split('.').reduce((a, n) => a * 1000 + Number(n), 0));
  assert.deepEqual(order, order.slice().sort((a, b) => b - a));
});
