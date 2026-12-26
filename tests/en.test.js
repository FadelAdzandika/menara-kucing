'use strict';
// Jalankan: node --test tests/en.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const Lang = require('../js/en.js');
const Engine = require('../js/engine.js');
const Stories = require('../js/stories.js');

const holes = (text) => (text.match(/\{\w*\}/g) || []).length;
/** Semua teks tampil di dalam data: nama, keterangan, dan kalimat. Kunci seperti "makan" dilewati. */
function words(value, out = new Set(), key = '') {
  if (typeof value === 'string') { if (/^[A-Z].*[a-z]|[a-z] [a-z]/.test(value) && !['id', 'art'].includes(key)) out.add(value); } else if (value && typeof value === 'object') Object.entries(value).forEach(([k, v]) => words(v, out, k));
  return out;
}
const missing = (list) => { Lang.missed = new Set(); list.forEach((x) => Lang.t(x)); const out = [...Lang.missed]; Lang.missed = null; return out; };

test('tanpa pilihan Inggris, teks tidak disentuh', () => {
  assert.equal(Lang.on, false);
  assert.equal(Lang.t('Bangun lantai 3: Salon'), 'Bangun lantai 3: Salon');
  Lang.enable();
});

test('lubang di kamus sama banyaknya di kedua bahasa', () => {
  Object.entries(Lang.KAMUS).forEach(([id, en]) => {
    assert.ok(en.trim(), id);
    if (!/\{[ab]\}/.test(id)) assert.equal(holes(en), holes(id), id);
    else assert.deepEqual([...new Set(en.match(/\{\w*\}/g))].sort(), [...new Set(id.match(/\{\w*\}/g))].sort(), id);
  });
});

test('semua cerita dan data game punya terjemahan', () => {
  assert.deepEqual(missing([...words(Stories)].map((x) => x)), []);
  const { CATS, TRAITS, MISSIONS, STICKERS, DECOR, STAFF, FACILITIES, BRANCHES, SECRETS, THEMES, SEASONS, FESTS, GAMES, WISHES, RASI, DREAMS, ANTICS, DRAMAS, MOMENTS, LESSONS, BONDS, PAINTS, NAPS } = Engine;
  const list = [...words({ CATS, TRAITS, MISSIONS, STICKERS, DECOR, STAFF, FACILITIES, BRANCHES, SECRETS, THEMES, SEASONS, FESTS, GAMES, WISHES, RASI, DREAMS, ANTICS, DRAMAS, MOMENTS, LESSONS, BONDS, PAINTS, NAPS })];
  assert.ok(list.length > 150);
  assert.deepEqual(missing(list), []);
});

test('riwayat versi punya bahasa Inggris, dari kamus atau dari kolom "en"', () => {
  const text = fs.readFileSync(path.join(__dirname, '../js/kabar.js'), 'utf8');
  const list = JSON.parse(text.slice(text.indexOf('= [') + 2, text.lastIndexOf(']') + 1));
  list.forEach((k) => { if (k.en) { assert.equal(k.en.isi.length, k.isi.length, k.versi); assert.ok(k.en.nama && k.en.tanggal); } });
  assert.deepEqual(missing(list.filter((k) => !k.en).flatMap((k) => [k.nama, k.tanggal, ...k.isi])), []);
});

test('kalimat rangkaian, nama, jamak, dan nama buatan pemain', () => {
  assert.equal(Lang.t('Mochi lapar. Tap balonnya'), 'Mochi is hungry. Tap the bubble');
  assert.equal(Lang.t('Kurang 1 koin'), 'Need 1 more coin');
  assert.equal(Lang.t('Kurang 1.250 koin'), 'Need 1.250 more coins');
  assert.equal(Lang.t(' lagi.'), '.');
  assert.equal(Lang.t('Ikan'), 'Fish');
  Lang.keep(['Ikan']);
  assert.equal(Lang.t('Ikan'), 'Ikan');
  assert.equal(Lang.t('Ikan suka gaya barunya'), 'Ikan loves the new look');
  Lang.keep([]);
});
