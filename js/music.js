/* Musik Menara Meong: lagu orisinal yang dimainkan langsung oleh kode, tanpa berkas suara. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Music = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Satu token = satu not seperdelapan. Angka = nada tangga nada mayor, ' = naik satu oktaf, , = turun, titik = diam.
  // Tiap bagian 4 birama; chords = akor tiap biramanya. key = nada dasar (nomor MIDI), beat = lama satu token (detik).
  const SONGS = {
    pagi: {
      key: 67, beat: 0.31, comp: [2, 4], shaker: false, seventh: false,
      A: { chords: [1, 5, 6, 4], tune: ["3 . 5 . 1' .", '7 . 5 . . .', '6 . 5 . 3 .', '4 . . . . .'] },
      Z: { chords: [1, 4, 5, 1], tune: ["3 . 5 . 1' .", '6 . 4 . . .', '2 . 4 . 7, .', '1 . . . . .'] },
      B: { chords: [4, 1, 2, 5], tune: ["4 . 6 . 1' .", '5 . 3 . . .', '4 . 3 . 2 .', '5 . . . . .'] },
    },
    siang: {
      key: 60, beat: 0.27, comp: [2, 6], shaker: true, seventh: false,
      A: { chords: [1, 6, 4, 5], tune: ['5 . 3 5 . 6 5 .', '3 . 1 3 . 5 . .', "4 . 6 1' . 6 4 .", '5 . 4 2 . . . .'] },
      Z: { chords: [1, 4, 5, 1], tune: ['5 . 3 5 . 6 5 .', "4 . 6 4 . 1' 6 .", '5 . 4 2 . 7, 2 .', '1 . 3 . 1 . . .'] },
      B: { chords: [4, 3, 2, 5], tune: ['6 . 6 5 4 . 6 .', '5 . 5 4 3 . . .', '4 . 4 3 2 . 4 .', '5 . 6 . 7 . . .'] },
    },
    sore: {
      key: 65, beat: 0.32, comp: [1, 4, 7], shaker: true, seventh: true,
      A: { chords: [4, 3, 2, 1], tune: [". 1' . 6 5 . 6 .", '. 5 . 3 2 . 3 .', '. 4 . 2 1 . 2 .', '3 . . . . 5 . .'] },
      Z: { chords: [4, 3, 5, 1], tune: [". 1' . 6 5 . 6 .", '. 5 . 3 2 . 3 .', '. 4 . 6 5 . 2 .', '1 . . . . . . .'] },
      B: { chords: [6, 3, 4, 5], tune: ["3 . 6 . 1' . 6 .", '7 . 5 . 3 . . .', "6 . 4 . 1' . 6 .", '5 . . 4 2 . . .'] },
    },
    malam: {
      key: 62, beat: 0.38, comp: [2, 4], shaker: false, seventh: true,
      A: { chords: [1, 4, 6, 5], tune: ['5 . . 3 . .', '4 . . 6 . .', '3 . 1 . . .', '2 . . . . .'] },
      Z: { chords: [1, 4, 5, 1], tune: ['5 . . 3 . .', "4 . . 1' . .", '7 . 5 2 . .', '1 . . . . .'] },
      B: { chords: [4, 1, 2, 5], tune: ['6 . . 5 . .', '3 . . . . .', '4 . . 3 . .', '2 . . . . .'] },
    },
  };
  // Lagu pesta, menggantikan lagu waktu hari selama pestanya berlangsung.
  SONGS.pesta = {
    key: 62, beat: 0.2, comp: [2, 6], shaker: true, seventh: false,
    A: { chords: [1, 4, 1, 5], tune: ["1' . 5 6 5 3 5 .", "6 . 4 6 1' . 6 .", '5 3 . 5 3 1 3 .', '2 . 4 . 7 . 5 .'] },
    Z: { chords: [1, 4, 5, 1], tune: ["1' . 5 6 5 3 5 .", "6 . 4 6 1' . 6 .", '5 . 4 2 . 4 7, .', '1 . 3 5 . . . .'] },
    B: { chords: [6, 4, 2, 5], tune: ["1' . 6 3 . 6 1' .", '6 . 4 1 . 4 6 .', '4 4 . 2 4 . 6 .', '5 . 7 . 5 . . .'] },
  };
  // Lagu Cabang Pantai: petikan ukulele (uke) dan ombak pelan di belakangnya (surf).
  SONGS.pantai = {
    key: 65, beat: 0.26, comp: [2, 3, 6], shaker: true, seventh: false, uke: true, surf: true,
    A: { chords: [1, 1, 4, 5], tune: ['3 . 5 5 . 6 5 .', "1' . 6 5 . 3 . .", '4 . 6 6 . 5 4 .', '2 . 3 4 . 2 . .'] },
    Z: { chords: [1, 4, 5, 1], tune: ['3 . 5 5 . 6 5 .', "1' . 6 4 . 6 . .", '5 . 4 3 . 2 7, .', '1 . . 3 1 . . .'] },
    B: { chords: [4, 1, 2, 5], tune: ["6 . 1' 1' . 6 4 .", '5 . 3 1 . 3 . .', '4 . 2 4 . 6 . .', '5 . 4 2 . . . .'] },
  };
  SONGS.pantaimalam = {
    key: 60, beat: 0.34, comp: [2, 5], shaker: false, seventh: true, uke: true, surf: true,
    A: { chords: [1, 4, 1, 5], tune: ['5 . . 3 . 1 . .', '6 . . 4 . . . .', '5 . 3 . 2 . 3 .', '2 . . . . . . .'] },
    Z: { chords: [1, 4, 5, 1], tune: ['5 . . 3 . 1 . .', "6 . . 1' . 6 . .", '5 . . 4 . 2 . .', '1 . . . . . . .'] },
    B: { chords: [6, 4, 2, 5], tune: ["1' . . 6 . 3 . .", '6 . . 4 . . . .', '4 . 3 . 2 . 4 .', '5 . . . 2 . . .'] },
  };
  // Lagu Cabang Gunung: iringannya denting kotak musik (bell).
  SONGS.gunung = {
    key: 62, beat: 0.29, comp: [1, 2, 4, 5], shaker: false, seventh: false, bell: true,
    A: { chords: [1, 6, 4, 5], tune: ['5 . 3 5 . 1', "6 . 5 3 . .", "4 . 6 1' . 6", '5 . . 2 . .'] },
    Z: { chords: [1, 4, 5, 1], tune: ['5 . 3 5 . 1', "6 . 1' 6 . 4", '3 . 2 4 . 7,', '1 . . . . .'] },
    B: { chords: [4, 1, 2, 5], tune: ["1' . 6 4 . 6", '5 . 1 3 . .', '2 . 4 6 . 4', '5 . 7 5 . .'] },
  };
  SONGS.gunungmalam = {
    key: 57, beat: 0.42, comp: [2, 4], shaker: false, seventh: true, bell: true,
    A: { chords: [1, 3, 4, 1], tune: ['3 . . 5 . .', '7 . . 5 . .', '6 . 4 . . .', '3 . . . . .'] },
    Z: { chords: [6, 4, 5, 1], tune: ["1' . . 6 . .", '4 . . 6 . .', '5 . 2 . . .', '1 . . . . .'] },
    B: { chords: [4, 3, 2, 5], tune: ["6 . . 1' . .", '5 . . . 3 .', '4 . . 2 . .', '5 . . . . .'] },
  };
  const FORM = ['A', 'Z', 'B', 'Z', '-']; // '-' = iringan saja, supaya telinga sempat istirahat
  const BARS = FORM.length * 4;

  const SCALE = [0, 2, 4, 5, 7, 9, 11];
  /** Nomor MIDI dari derajat tangga nada; derajat 8 = derajat 1 satu oktaf di atas. */
  const pitch = (key, degree) => key + SCALE[(degree - 1) % 7] + 12 * Math.floor((degree - 1) / 7);
  const hertz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  /** Satu birama lagu: { length, notes: [{ voice, at, hz, len }] } dalam detik. */
  function bar(mood, index) {
    const song = SONGS[mood];
    const n = index % BARS;
    const part = FORM[Math.floor(n / 4)];
    const { chords, tune } = song[part === '-' ? 'A' : part];
    const root = chords[n % 4];
    const tokens = tune[n % 4].split(' ');
    const notes = [];
    if (part !== '-') {
      tokens.forEach((token, i) => {
        if (token === '.') return;
        const octave = token.endsWith("'") ? 12 : token.endsWith(',') ? -12 : 0;
        notes.push({ voice: 'tune', at: i * song.beat, hz: hertz(pitch(song.key, Number(token[0])) + octave + 12), len: 0.9 });
      });
    }
    const low = 41 + (pitch(song.key, root) - 41) % 12; // 87-165 Hz: masih terdengar di speaker HP
    notes.push({ voice: 'bass', at: 0, hz: hertz(low), len: song.beat * 3 });
    if (tokens.length === 8) notes.push({ voice: 'bass', at: 4 * song.beat, hz: hertz(low + (root === 7 ? 6 : 7)), len: song.beat * 3 });
    const chord = song.seventh ? [2, 4, 6] : [0, 2, 4];
    song.comp.forEach((i) => chord.forEach((step, k) => {
      notes.push({ voice: song.uke ? 'uke' : song.bell ? 'bell' : 'chord', at: i * song.beat + (song.uke ? k * 0.018 : 0), // senar dipetik bergantian
        hz: hertz(pitch(song.key, root + step) - (root > 4 ? 12 : 0)), len: song.beat * 1.8 });
    }));
    if (song.shaker) for (let i = 0; i < tokens.length; i++) notes.push({ voice: i % 4 === 2 ? 'tock' : 'tick', at: i * song.beat, hz: 0, len: 0.05 });
    if (song.surf && n % 2 === 0) notes.push({ voice: 'surf', at: 0, hz: 0, len: tokens.length * song.beat * 1.9 });
    return { length: tokens.length * song.beat, notes };
  }

  const LEVEL = { tune: 0.065, bass: 0.075, chord: 0.018, uke: 0.03, bell: 0.016, surf: 0.022, tick: 0.007, tock: 0.016 };
  const AHEAD = 0.7; // detik yang dijadwalkan di muka; panggilan update tiap 0,2 detik

  /** Pemutar di atas satu AudioContext. Panggil update(mood, volume) berkala; mood null = berhenti pelan-pelan. */
  function player(ctx) {
    let out = null; // jalur volume; diganti tiap menyala supaya sisa lagu lama tidak menumpuk
    const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.06), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const sea = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); // desis panjang untuk ombak
    const water = sea.getChannelData(0);
    for (let i = 0; i < water.length; i++) water[i] = Math.random() * 2 - 1;
    let playing = null;
    let index = 0;
    let next = 0;
    let level = 0;

    function sound(source, t, len, volume, attack) {
      const gain = ctx.createGain();
      gain.gain.value = 0; // tanpa ini contoh pertama lolos dengan volume penuh dan terdengar "tek"
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(volume, t + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
      source.connect(gain).connect(out);
      source.start(t);
      source.stop(t + len + 0.02);
    }
    function tone(type, hz, t, len, volume, attack) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = hz;
      sound(osc, t, len, volume, attack);
    }
    /** Ombak: desis lembut yang datang pelan lalu surut. */
    function wave(t, len) {
      const hiss = ctx.createBufferSource();
      hiss.buffer = sea;
      hiss.loop = true;
      const soft = ctx.createBiquadFilter();
      soft.type = 'lowpass';
      soft.frequency.setValueAtTime(260, t);
      soft.frequency.linearRampToValueAtTime(900, t + len * 0.45);
      soft.frequency.linearRampToValueAtTime(240, t + len);
      const gain = ctx.createGain();
      gain.gain.value = 0;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(LEVEL.surf, t + len * 0.45);
      gain.gain.linearRampToValueAtTime(0, t + len);
      hiss.connect(soft).connect(gain).connect(out);
      hiss.start(t);
      hiss.stop(t + len + 0.02);
    }
    function note({ voice, at, hz, len }, start) {
      const t = start + at;
      if (voice === 'surf') wave(t, len);
      else if (voice === 'uke') tone('triangle', hz, t, 0.42, LEVEL.uke, 0.005);
      else if (voice === 'bell') { // kotak musik: satu oktaf di atas, padam pelan
        tone('sine', hz * 2, t, 0.8, LEVEL.bell, 0.004);
        tone('sine', hz * 4, t, 0.18, LEVEL.bell * 0.3, 0.003);
      } else if (voice === 'tick' || voice === 'tock') {
        const hiss = ctx.createBufferSource();
        hiss.buffer = noise;
        sound(hiss, t, len, LEVEL[voice], 0.004);
      } else if (voice === 'tune') { // kalimba: nada bulat dengan denting pendek di atasnya
        tone('sine', hz, t, len, LEVEL.tune, 0.008);
        tone('sine', hz * 3, t, 0.12, LEVEL.tune * 0.25, 0.004);
      } else tone(voice === 'bass' ? 'triangle' : 'sine', hz, t, len, LEVEL[voice], 0.02);
    }

    function update(mood, volume) {
      const now = ctx.currentTime;
      if (!mood) {
        if (out) out.gain.setTargetAtTime(0, now, 0.15);
        out = playing = null;
        level = 0;
        return;
      }
      if (!out) {
        out = ctx.createGain();
        out.gain.setValueAtTime(0, now);
        out.connect(ctx.destination);
      }
      if (volume !== level) {
        level = volume;
        out.gain.setTargetAtTime(level, now, 0.25);
      }
      if (!playing || next < now) next = now + 0.1; // baru menyala, atau sempat tertidur
      while (next < now + AHEAD) {
        // Lagu berganti di akhir bagian, bukan di tengah kalimat.
        if (playing !== mood && (!playing || index % 4 === 0)) { playing = mood; index = 0; }
        const { length, notes } = bar(playing, index++);
        notes.forEach((n) => note(n, next));
        next += length;
      }
    }
    return { update };
  }

  return { SONGS, FORM, BARS, bar, player };
});
