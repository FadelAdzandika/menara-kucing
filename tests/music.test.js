'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../js/music.js');
const E = require('../js/engine.js');

test('setiap waktu hari punya lagu', () => {
  assert.deepEqual(Object.keys(M.SONGS).sort(), E.PHASES.map((p) => p.id).concat('pesta', 'pantai', 'pantaimalam', 'gunung', 'gunungmalam').sort());
});

test('semua birama utuh dan nadanya di rentang yang enak didengar', () => {
  Object.entries(M.SONGS).forEach(([mood, song]) => {
    const sizes = new Set();
    ['A', 'Z', 'B'].forEach((part) => {
      assert.equal(song[part].chords.length, 4);
      assert.equal(song[part].tune.length, 4);
      song[part].tune.forEach((line) => {
        assert.match(line, /^([1-7][',]?|\.)( ([1-7][',]?|\.))*$/, mood + part);
        sizes.add(line.split(' ').length);
      });
    });
    assert.equal(sizes.size, 1, mood + ': panjang birama berbeda');
    for (let i = 0; i < M.BARS * 2; i++) {
      const { length, notes } = M.bar(mood, i);
      assert.ok(length > 1 && length < 4 && notes.length);
      notes.forEach((n) => {
        assert.ok(n.at >= 0 && n.at < length && n.len > 0);
        if (n.hz) assert.ok(n.hz > 80 && n.hz < 2400, `${mood} ${i} ${n.voice} ${n.hz}`);
      });
    }
  });
});

test('lagu ditutup di nada dasar dan punya bagian istirahat', () => {
  Object.keys(M.SONGS).forEach((mood) => {
    assert.match(M.SONGS[mood].Z.tune[3], /^1 /);
    assert.equal(M.SONGS[mood].Z.chords[3], 1);
    assert.ok(!M.bar(mood, M.BARS - 1).notes.some((n) => n.voice === 'tune'));
  });
});

test('ukulele dan ombak hanya di pantai, denting kotak musik hanya di gunung', () => {
  Object.keys(M.SONGS).forEach((mood) => {
    const voices = new Set(Array.from({ length: M.BARS }, (_, i) => M.bar(mood, i).notes).flat().map((n) => n.voice));
    const beach = mood.startsWith('pantai');
    const snow = mood.startsWith('gunung');
    assert.deepEqual([voices.has('surf'), voices.has('uke'), voices.has('bell'), voices.has('chord')], [beach, beach, snow, !beach && !snow], mood);
  });
});

test('pengaturan musik tersimpan; simpanan lama yang bisu tetap bisu', () => {
  const at = (data) => E.restore(Object.assign(JSON.parse(JSON.stringify(E.toSave(E.newState(0), 0))), data), 0);
  assert.equal(E.newState(0).music, true);
  assert.equal(at({ music: false }).music, false);
  assert.equal(at({ music: true, mute: true }).music, true);
  assert.equal(at({ music: undefined, mute: true }).music, false);
  assert.equal(at({ music: 'rusak', mute: false }).music, true);
});
