/* Musik Menara Meong: empat lagu orisinal yang dimainkan langsung oleh kode, tanpa berkas suara. */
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
    song.comp.forEach((i) => chord.forEach((step) => {
      notes.push({ voice: 'chord', at: i * song.beat, hz: hertz(pitch(song.key, root + step) - (root > 4 ? 12 : 0)), len: song.beat * 1.8 });
    }));
    if (song.shaker) for (let i = 0; i < tokens.length; i++) notes.push({ voice: i % 4 === 2 ? 'tock' : 'tick', at: i * song.beat, hz: 0, len: 0.05 });
    return { length: tokens.length * song.beat, notes };
  }

  const LEVEL = { tune: 0.065, bass: 0.075, chord: 0.018, tick: 0.007, tock: 0.016 };
  const AHEAD = 0.7; // detik yang dijadwalkan di muka; panggilan update tiap 0,2 detik

  /** Pemutar di atas satu AudioContext. Panggil update(mood, volume) berkala; mood null = berhenti pelan-pelan. */
  function player(ctx) {
    let out = null; // jalur volume; diganti tiap menyala supaya sisa lagu lama tidak menumpuk
    const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.06), ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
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
    function note({ voice, at, hz, len }, start) {
      const t = start + at;
      if (voice === 'tick' || voice === 'tock') {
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
