'use strict';
// Jalankan: node --test tests/engine.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../js/engine.js');

const calm = () => 0.999; // tidak memicu Barbar merusak kamar
const NOW = 1_800_000_000_000;

/** State dengan n lantai, tanpa antrean dan tanpa kejadian acak. */
function hotel(floors = 1, extra = {}) {
  const s = E.newState(NOW);
  s.hearts = 5000;
  s.coins = 1e6;
  while (s.floors < floors) assert.ok(E.buildFloor(s).ok);
  s.queue = [];
  s.nextGuest = 1e9;
  s.nextEvent = 1e9;
  s.level = E.LEVEL.max; // hadiah naik level diuji sendiri, jadi tidak mengganggu hitungan koin di tes lain
  return Object.assign(s, extra);
}

function checkIn(s, roomId, trait = 'mager', type = 'oren') {
  s.queue.push({ id: s.nextId++, type, trait, name: 'Mochi', patience: 50, maxPatience: 50 });
  const result = E.accept(s, s.queue[s.queue.length - 1].id, roomId);
  assert.ok(result.ok, result.reason);
  return result.room;
}

/** Bolak-balik antara Hotel Kota dan Cabang Pantai. */
const hop = (s) => E.visit(s, s.place === 'kota' ? 'pantai' : 'kota');
const fillNeeds = (room, value) => E.NEEDS.forEach((n) => { room.cat.needs[n] = value; });

// ---------------------------------------------------------------- Pembayaran dan mood

test('mood tinggi membayar lebih dan memberi hati lebih banyak', () => {
  const s = hotel();
  const room = checkIn(s, '1A');
  room.cat.mood = 100;
  assert.equal(E.payout(s, room), 24);
  room.cat.mood = 0;
  assert.equal(E.payout(s, room), 12);
  assert.deepEqual([95, 60, 40, 10].map(E.heartsFor), [3, 2, 1, 0]);
  assert.deepEqual([95, 60, 40, 10].map(E.moodFace), ['happy', 'ok', 'meh', 'sad']);
});

test('level kamar menaikkan bayaran', () => {
  const s = hotel();
  const room = checkIn(s, '1A');
  room.cat.mood = 50;
  const before = E.payout(s, room);
  assert.ok(E.upgradeRoom(s, '1A').ok);
  assert.ok(E.payout(s, room) > before);
});

test('kucing pulang sendiri, uang, hati, dan album bertambah', () => {
  const s = hotel(1, { coins: 0, hearts: 0 });
  const room = checkIn(s, '1A');
  const events = E.tick(s, 25, calm);
  const out = events.find((e) => e.type === 'checkout');
  assert.ok(out);
  assert.equal(out.firstVisit, true);
  assert.equal(room.cat, null);
  assert.equal(s.coins, out.coins);
  assert.equal(s.hearts, out.hearts);
  assert.equal(s.album.oren, 1);
});

test('merawat mengisi kebutuhan, memberi tip hanya saat butuh', () => {
  const s = hotel(1, { coins: 0 });
  const room = checkIn(s, '1A');
  room.cat.needs.makan = 20;
  const first = E.care(s, '1A', 'makan');
  assert.ok(first.ok && first.tip >= 1);
  assert.equal(room.cat.needs.makan, 100);
  assert.equal(E.care(s, '1A', 'makan').ok, false);
  room.cat.needs.bersih = 80;
  assert.equal(E.care(s, '1A', 'bersih').tip, 0);
  assert.equal(E.care(s, '1B', 'makan').ok, false);
  assert.equal(E.care(s, '1A', 'terbang').ok, false);
});

test('kucing terlantar cuma ngambek: tetap membayar dan tidak pernah di bawah nol', () => {
  const s = hotel();
  const room = checkIn(s, '1A', 'rakus', 'astro');
  E.tick(s, 70, calm);
  E.NEEDS.forEach((n) => assert.ok(room.cat.needs[n] >= 0));
  assert.ok(room.cat.mood >= 0);
  assert.ok(E.payout(s, room) > 0);
});

// ---------------------------------------------------------------- Tamu

test('kamar terisi atau rusak menolak tamu', () => {
  const s = hotel();
  checkIn(s, '1A');
  s.queue.push({ id: 99, type: 'oren', trait: 'mager', name: 'Mochi', patience: 50, maxPatience: 50 });
  assert.equal(E.accept(s, 99, '1A').ok, false);
  E.getRoom(s, '1B').broken = true;
  assert.equal(E.accept(s, 99, '1B').ok, false);
  assert.equal(E.accept(s, 99, '9Z').ok, false);
  assert.equal(s.queue.length, 1);
  assert.ok(E.reject(s, 99).ok);
  assert.equal(E.reject(s, 99).ok, false);
});

test('antrean maksimal 3 dan tamu yang bosan pergi', () => {
  const s = E.newState(NOW);
  s.nextEvent = 1e9;
  const rng = E.makeRng(1);
  for (let i = 0; i < 40; i++) { E.tick(s, 1, rng); assert.ok(s.queue.length <= 3); }
  assert.equal(s.queue.length, 3);
  assert.ok(E.tick(s, 60, rng).some((e) => e.type === 'guestLeft'));
});

test('jenis langka baru datang setelah hati cukup', () => {
  const s = E.newState(NOW);
  assert.deepEqual(E.unlockedCats(s).map((c) => c.id), ['oren']);
  s.hearts = E.catType('astro').hearts;
  assert.equal(E.unlockedCats(s).length, 8);
  assert.equal(E.nextCat(s), null);
});

// ---------------------------------------------------------------- Sifat

test('Rakus lebih cepat lapar dan bayar lebih', () => {
  const s = hotel();
  const a = checkIn(s, '1A', 'rakus');
  const b = checkIn(s, '1B', 'penakut');
  assert.ok(E.decayRate(s, a, 'makan') > E.decayRate(s, b, 'makan') * 1.5);
  assert.ok(E.basePay(a.cat) > E.basePay(b.cat));
});

test('Mager jarang minta main', () => {
  const s = hotel();
  const a = checkIn(s, '1A', 'mager');
  const b = checkIn(s, '1B', 'rakus');
  assert.ok(E.decayRate(s, a, 'main') < E.decayRate(s, b, 'main') * 0.5);
});

test('Barbar bisa merusak kamar, sifat lain tidak', () => {
  const s = hotel();
  const a = checkIn(s, '1A', 'barbar');
  const b = checkIn(s, '1B', 'mager');
  const events = E.tick(s, 1, () => 0);
  assert.ok(events.some((e) => e.type === 'broken' && e.roomId === '1A'));
  assert.equal(a.broken, true);
  assert.equal(b.broken, false);
});

test('Sultan bayar mahal dan butuh kamar Lv 3', () => {
  const s = hotel();
  const room = checkIn(s, '1A', 'sultan');
  assert.equal(E.basePay(room.cat), 32);
  fillNeeds(room, 60);
  const low = E.moodTarget(s, room);
  room.level = 2;
  const mid = E.moodTarget(s, room);
  room.level = 3;
  const good = E.moodTarget(s, room);
  assert.ok(low < mid && mid < good);
  assert.equal(E.moodIssues(s, room).length, 0);
});

test('Penakut turun mood hanya bila Barbar ada di sebelah selantai', () => {
  const s = hotel(2);
  const shy = checkIn(s, '1A', 'penakut');
  checkIn(s, '2A', 'barbar');
  fillNeeds(shy, 70);
  const safe = E.moodTarget(s, shy);
  assert.equal(E.barbarNextDoor(s, shy), false);
  checkIn(s, '1B', 'barbar');
  assert.equal(E.barbarNextDoor(s, shy), true);
  assert.ok(E.moodTarget(s, shy) < safe);
});

// ---------------------------------------------------------------- Lantai, kamar, fasilitas

test('membangun lantai butuh koin dan hati, maksimal 5', () => {
  const s = E.newState(NOW);
  const next = E.floorCost(s);
  s.coins = next.cost;
  assert.match(E.buildFloor(s).reason, /hati/);
  s.hearts = next.hearts;
  s.coins = next.cost - 7;
  assert.equal(E.buildFloor(s).reason, 'Kurang 7 koin');
  assert.equal(s.floors, 1);
  s.coins = next.cost;
  assert.ok(E.buildFloor(s).ok);
  assert.equal(s.coins, 0);
  assert.equal(s.rooms.length, 4);
  assert.equal(s.facilities.dapur, 1);

  const full = hotel(5);
  assert.equal(full.rooms.length, 10);
  assert.equal(E.buildFloor(full).ok, false);
});

test('upgrade kamar: harga naik, berhenti di level 5', () => {
  const s = hotel();
  const costs = [];
  while (E.roomUpgradeCost(s.rooms[0]) !== null) {
    costs.push(E.roomUpgradeCost(s.rooms[0]));
    assert.ok(E.upgradeRoom(s, '1A').ok);
  }
  assert.deepEqual(costs, costs.slice().sort((a, b) => a - b));
  assert.equal(s.rooms[0].level, 5);
  assert.equal(E.upgradeRoom(s, '1A').ok, false);
});

test('setiap fasilitas punya efek nyata', () => {
  for (const [id, need] of [['dapur', 'makan'], ['salon', 'bersih'], ['mainan', 'main']]) {
    const s = hotel(5);
    const room = checkIn(s, '1A', 'penakut');
    const before = E.decayRate(s, room, need);
    assert.ok(E.upgradeFacility(s, id).ok);
    assert.ok(E.decayRate(s, room, need) < before, id);
  }
  const s = hotel(5);
  const room = checkIn(s, '1A');
  fillNeeds(room, 40);
  const [mood, pay] = [E.moodTarget(s, room), E.payout(s, room)];
  s.facilities.klinik = 0;
  assert.ok(E.moodTarget(s, room) < mood);
  assert.ok(E.payout(s, room) < pay);
  assert.equal(E.upgradeFacility(hotel(1), 'dapur').ok, false);
});

// ---------------------------------------------------------------- Staf dan gaji

test('perawat dan groomer mengisi kebutuhan, teknisi memperbaiki kamar', () => {
  const s = hotel(3);
  E.STAFF_IDS.forEach((id) => assert.ok(E.hireStaff(s, id).ok));
  const room = checkIn(s, '1A');
  fillNeeds(room, 30);
  room.broken = true;
  E.tick(s, 3, calm);
  assert.ok(room.cat.needs.makan > 90);
  assert.ok(room.cat.needs.bersih > 90);
  assert.ok(room.cat.needs.main < 30, 'main tetap tugas pemain');
  assert.equal(room.broken, false);
});

test('staf naik level bekerja lebih cepat, dan punya syarat lantai', () => {
  assert.equal(E.hireStaff(hotel(1), 'perawat').ok, false);
  const s = hotel(2);
  assert.equal(E.hireStaff(s, 'teknisi').ok, false);
  for (let i = 0; i < E.MAX_STAFF_LEVEL; i++) assert.ok(E.hireStaff(s, 'perawat').ok);
  assert.equal(E.hireStaff(s, 'perawat').ok, false);
  for (let i = 2; i <= 5; i++) assert.ok(E.STAFF_INTERVAL[i] < E.STAFF_INTERVAL[i - 1]);
});

test('gaji dipotong tiap menit; kalau kurang staf istirahat lalu kembali', () => {
  const s = hotel(2);
  E.hireStaff(s, 'perawat');
  s.coins = 20;
  E.tick(s, 60.5, calm);
  assert.equal(s.coins, 6);
  const rest = E.tick(s, 60, calm);
  assert.ok(rest.some((e) => e.type === 'staffRest'));
  assert.equal(s.staff.perawat.resting, true);
  assert.equal(s.coins, 6, 'uang tidak pernah negatif');
  s.coins = 50;
  assert.ok(E.tick(s, 0.5, calm).some((e) => e.type === 'staffBack'));
  assert.equal(s.staff.perawat.resting, false);
  assert.equal(s.coins, 36);
});

test('perbaikan manual gratis dengan 3 ketukan', () => {
  const s = hotel(1, { coins: 0 });
  s.rooms[0].broken = true;
  assert.equal(E.repair(s, '1A').left, 2);
  E.repair(s, '1A');
  assert.equal(E.repair(s, '1A').done, true);
  assert.equal(s.rooms[0].broken, false);
  assert.equal(E.repair(s, '1A').ok, false);
});

// ---------------------------------------------------------------- Kejadian

test('kejadian tidak muncul di menit pertama, lalu muncul', () => {
  for (let seed = 1; seed <= 20; seed++) {
    const s = E.newState(NOW);
    const rng = E.makeRng(seed);
    assert.ok(!E.tick(s, 75, rng).some((e) => e.type === 'event'));
    assert.ok(E.tick(s, 120, rng).some((e) => e.type === 'event'));
  }
});

test('kabur: bersembunyi di lantai lain, dibekukan, ada hadiah saat ketemu', () => {
  const s = hotel(3);
  const room = checkIn(s, '2A');
  assert.ok(E.startEvent(s, 'kabur', E.makeRng(3), []));
  assert.notEqual(s.event.floor, 2);
  const left = room.cat.left;
  E.tick(s, 5, calm);
  assert.equal(room.cat.left, left);
  assert.equal(E.care(s, '2A', 'makan').ok, false);
  const coins = s.coins;
  assert.ok(E.findRunaway(s, calm).ok);
  assert.ok(s.coins > coins);
  assert.equal(room.cat.away, false);
  assert.equal(s.event, null);
});

test('kabur: kalau tidak ketemu, pulang sendiri', () => {
  const s = hotel(2);
  const room = checkIn(s, '1A');
  E.startEvent(s, 'kabur', E.makeRng(1), []);
  E.tick(s, E.EVENT_TIME.kabur + 0.2, calm);
  assert.equal(s.event, null);
  assert.equal(room.cat.away, false);
  assert.equal(E.eventAllowed(hotel(1), 'kabur'), false);
});

test('viral: tamu datang 2x lebih cepat dan bayar lebih', () => {
  const s = hotel();
  const room = checkIn(s, '1A');
  const pay = E.payout(s, room);
  s.nextGuest = 10;
  E.startEvent(s, 'viral', calm, []);
  assert.ok(E.payout(s, room) > pay);
  E.tick(s, 1, calm);
  assert.ok(Math.abs(s.nextGuest - 8) < 1e-6);
  E.tick(s, 60, calm);
  assert.equal(E.isViral(s), false);
});

test('rusuh: mood dan kebersihan turun, bisa ditenangkan 5 ketukan', () => {
  const s = hotel();
  const room = checkIn(s, '1A');
  checkIn(s, '1B');
  assert.ok(E.startEvent(s, 'rusuh', E.makeRng(2), []));
  assert.ok(room.cat.mood < 75 && room.cat.needs.bersih < 78);
  assert.ok(E.moodIssues(s, room).some((i) => i.id === 'rusuh'));
  for (let i = 0; i < 4; i++) assert.equal(E.calmRiot(s, calm).done, false);
  assert.equal(E.calmRiot(s, calm).done, true);
  assert.equal(s.event, null);
  assert.equal(E.calmRiot(s, calm).ok, false);
});

test('inspektur: hadiah bila bersih, denda ringan bila kotor', () => {
  const inspect = (clean, coins) => {
    const s = hotel(1, { coins, hearts: 0 });
    fillNeeds(checkIn(s, '1A', 'mager', 'astro'), clean);
    fillNeeds(checkIn(s, '1B', 'mager', 'astro'), clean);
    E.startEvent(s, 'inspektur', calm, []);
    const report = E.tick(s, E.EVENT_TIME.inspektur + 0.2, calm).find((e) => e.type === 'inspection');
    return { s, report };
  };
  const good = inspect(100, 100);
  assert.equal(good.report.passed, true);
  assert.ok(good.s.coins > 100);
  const bad = inspect(10, 100);
  assert.equal(bad.report.passed, false);
  assert.equal(bad.s.coins, 90);
  assert.equal(inspect(10, 0).s.coins, 0);
});

// ---------------------------------------------------------------- Misi

test('misi berurutan, hadiah sekali, dan tidak pernah habis', () => {
  const s = hotel(1, { coins: 0, hearts: 0 });
  assert.equal(E.claimMission(s).ok, false);
  checkIn(s, '1A');
  assert.equal(E.currentMission(s).done, true);
  assert.ok(E.claimMission(s).ok);
  assert.equal(s.coins, E.MISSIONS[0].reward);
  assert.equal(E.currentMission(s).progress, 0);
  s.mission = 500;
  s.missionBase = s.stats.served;
  assert.equal(E.currentMission(s).goal, 25);
});

// ---------------------------------------------------------------- Offline

test('offline dibatasi 4 jam dan tidak pernah merugikan', () => {
  const s = hotel(2, { coins: 100 });
  E.hireStaff(Object.assign(s, { coins: 1000 }), 'perawat');
  s.coins = 100;
  const room = checkIn(s, '1A');
  const before = JSON.stringify(room.cat);
  s.lastSeen = NOW;
  const four = E.applyOffline(JSON.parse(JSON.stringify(s)), NOW + 4 * 3600e3);
  const report = E.applyOffline(s, NOW + 48 * 3600e3);
  assert.equal(report.capped, true);
  assert.equal(report.seconds, E.OFFLINE_CAP);
  assert.equal(report.coins, four.coins);
  assert.ok(report.coins > 0);
  assert.equal(s.coins, 100 + report.coins);
  assert.equal(JSON.stringify(room.cat), before);
  assert.equal(E.applyOffline(s, NOW).coins, 0, 'jam mundur tidak mengurangi uang');
});

// ---------------------------------------------------------------- Simpan

test('simpan lalu muat menghasilkan state yang sama', () => {
  const s = hotel(3);
  checkIn(s, '2B', 'sultan', 'siam');
  E.hireStaff(s, 'groomer');
  s.nextGuest = 5;
  s.nextEvent = 50;
  const raw = JSON.stringify(E.toSave(s, NOW));
  assert.deepEqual(E.toSave(E.restore(raw, NOW), NOW), JSON.parse(raw));
});

test('save rusak tidak melempar error', () => {
  for (const raw of [null, undefined, '', '{', '[]', '42', '"x"', '{"v":99,"coins":5}', '{"v":1}', '{"v":1,"coins":"banyak"}']) {
    assert.equal(E.restore(raw, NOW), null);
  }
  const odd = E.restore({
    v: 1, coins: -50, hearts: 'x', floors: 99, rooms: [null, 3, { id: '1A', level: 77, cat: { type: 'naga' } },
      { id: '1B', cat: { type: 'oren', trait: 'constructor', name: '<img>' } }],
    queue: [{ type: 'oren', trait: 'mager', name: '<script>' }, 7, { id: 1, type: 'oren', trait: 'mager', name: 'Mochi' },
      { id: 1, type: 'oren', trait: 'mager', name: 'Mochi' }],
    staff: 'hilang', album: [], stats: { served: Infinity }, event: { kind: 'kiamat' }, lastSeen: NOW * 9,
  }, NOW);
  assert.equal(odd.coins, 0);
  assert.equal(odd.hearts, 0);
  assert.equal(odd.floors, 5);
  assert.equal(odd.rooms.length, 10);
  assert.equal(odd.rooms[0].level, 5);
  assert.ok(odd.rooms.every((r) => r.cat === null));
  assert.equal(odd.event, null);
  assert.equal(odd.lastSeen, NOW);
  assert.doesNotThrow(() => E.tick(odd, 200, E.makeRng(1)));
});

test('memuat saat kucing kabur mengembalikannya ke kamar', () => {
  const s = hotel(2);
  checkIn(s, '1A');
  E.startEvent(s, 'kabur', E.makeRng(1), []);
  const loaded = E.restore(E.toSave(s, NOW), NOW);
  assert.equal(loaded.event, null);
  assert.equal(E.getRoom(loaded, '1A').cat.away, false);
});

test('simpanan lama tanpa field baru tetap termuat', () => {
  const old = JSON.parse(JSON.stringify(E.toSave(hotel(3), NOW)));
  delete old.guide;
  delete old.careWait;
  old.mission = 6;
  old.stats.accepted = 20;
  const s = E.restore(old, NOW);
  assert.equal(s.guide, null, 'pemain lama tidak dipandu');
  assert.equal(s.careWait, 0);
  assert.equal(s.floors, 3);
  // Simpanan lama yang belum pernah menerima tamu masih dianggap baru.
  const fresh = JSON.parse(JSON.stringify(E.toSave(E.newState(NOW), NOW)));
  delete fresh.guide;
  assert.equal(E.restore(fresh, NOW).guide, 'sambut');
  // Yang melewati panduan tidak dipandu lagi, langkah aneh diabaikan.
  assert.equal(E.restore({ ...fresh, guide: null }, NOW).guide, null);
  assert.equal(E.restore({ ...fresh, guide: 'naga' }, NOW).guide, null);
  assert.equal(E.restore({ ...fresh, guide: 'misi', careWait: 9999 }, NOW).careWait, E.CARE_ALL_WAIT);
});

// ---------------------------------------------------------------- Rekomendasi kamar

const guestOf = (trait, type = 'oren') => ({ id: 999, type, trait, name: 'Mochi', patience: 50, maxPatience: 50 });

test('rekomendasi: Sultan ke Lv 3, kamar rendah diberi alasan', () => {
  const s = hotel(2);
  E.getRoom(s, '2A').level = 3;
  const list = E.rankRooms(s, guestOf('sultan'));
  assert.deepEqual([list[0].roomId, list[0].best], ['2A', true]);
  assert.ok(list.slice(1).every((r) => !r.best && r.issue.text === 'Butuh Lv 3'));
  E.getRoom(s, '2A').level = 2;
  const none = E.rankRooms(s, guestOf('sultan'));
  assert.equal(none[0].roomId, '2A', 'tetap memilih yang paling mendingan');
  assert.ok(none.every((r) => !r.best));
});

test('rekomendasi: Penakut dan Barbar dijauhkan, dua arah', () => {
  const s = hotel(2);
  E.getRoom(s, '1B').level = 5;
  checkIn(s, '1A', 'barbar');
  let list = E.rankRooms(s, guestOf('penakut'));
  assert.equal(list[0].roomId, '2A');
  assert.equal(list[0].best, true);
  assert.equal(list.find((r) => r.roomId === '1B').issue.text, 'Dekat Barbar');
  E.getRoom(s, '1A').cat.trait = 'penakut';
  list = E.rankRooms(s, guestOf('barbar'));
  assert.equal(list[0].roomId, '2A');
  assert.equal(list.find((r) => r.roomId === '1B').issue.text, 'Dekat Penakut');
  // Tamu biasa mendapat kamar dengan bayaran tertinggi; kamar terisi dan rusak tidak ikut.
  E.getRoom(s, '2A').broken = true;
  assert.deepEqual(E.rankRooms(s, guestOf('mager')).map((r) => r.roomId), ['1B', '2B']);
});

test('kamar penuh: tahu mana yang paling cepat kosong', () => {
  const s = hotel();
  const a = checkIn(s, '1A');
  const b = checkIn(s, '1B');
  a.cat.left = 12.3;
  b.cat.left = 5.2;
  assert.deepEqual(E.rankRooms(s, guestOf('mager')), []);
  assert.deepEqual(E.nextVacancy(s), { kind: 'wait', roomId: '1B', seconds: 6 });
  b.cat.away = true;
  assert.equal(E.nextVacancy(s).roomId, '1A');
  a.cat = null;
  a.broken = true;
  assert.deepEqual(E.nextVacancy(s), { kind: 'repair', roomId: '1A' });
});

// ---------------------------------------------------------------- Mood, tujuan, manfaat

test('sebab mood rendah disebut beserta aksinya', () => {
  const s = hotel(2);
  const room = checkIn(s, '1A');
  fillNeeds(room, 95);
  assert.equal(E.moodCause(s, room), null);
  room.cat.needs = { makan: 40, bersih: 5, main: 60 };
  room.cat.mood = 30;
  assert.deepEqual(E.moodCause(s, room).action, { act: 'care', need: 'bersih' });
  fillNeeds(room, 60);
  room.cat.trait = 'sultan';
  assert.deepEqual(E.moodCause(s, room), { id: 'sultan', text: 'Kamarnya kurang mewah untuk Sultan', action: { act: 'upRoom' } });
  room.level = 2;
  room.cat.needs = { makan: 70, bersih: 80, main: 80 };
  room.cat.mood = 40;
  assert.ok(E.moodTarget(s, room) >= 55);
  room.cat.needs.makan = 90;
  assert.equal(E.moodCause(s, room).id, 'sultan', 'masalah kamar tetap disebut walau mood sedang naik');
  room.cat.trait = 'mager';
  fillNeeds(room, 60);
  room.broken = true;
  assert.equal(E.moodCause(s, room).action.act, 'repair');
  room.broken = false;
  fillNeeds(room, 100);
  assert.equal(E.moodCause(s, room).id, 'pulih');
  assert.equal(E.moodCause(s, E.getRoom(s, '1B')), null);
});

test('tujuan hati terdekat: lantai atau kucing baru', () => {
  const s = E.newState(NOW);
  assert.deepEqual(E.nextGoal(s), { kind: 'cat', at: 8, need: 8 });
  s.hearts = 9;
  assert.deepEqual(E.nextGoal(s), { kind: 'floor', at: 14, floor: 2, need: 5 });
  s.hearts = 14;
  assert.equal(E.nextGoal(s).kind, 'cat', 'syarat hati lantai sudah cukup');
  assert.equal(E.nextGoal(hotel(5)), null);
});

test('manfaat upgrade dihitung relatif terhadap sekarang', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(E.roomGain), [25, 24, 23, 21, 0]);
  assert.deepEqual(E.facilityGain('dapur', 1), { slow: 17 });
  assert.deepEqual(E.facilityGain('klinik', 1), { mood: 4, pay: 5 });
  assert.equal(E.facilityGain('dapur', 3), null);
});

test('tanda di tab: hanya kalau ada yang benar-benar bisa dibeli', () => {
  const s = hotel(1, { coins: 79, hearts: 0 });
  assert.equal(E.affordableUpgrade(s), null);
  assert.deepEqual(E.tabNews(s), []);
  s.coins = 80;
  assert.equal(E.affordableUpgrade(s).id, '1A');
  assert.deepEqual(E.tabNews(s), ['bangun'], 'upgrade kamar terjangkau');
  // Hanya lantai yang tersisa: hati dan koin dua-duanya harus cukup.
  s.rooms.forEach((r) => { r.level = E.MAX_ROOM_LEVEL; });
  Object.assign(s, { coins: 1e6 });
  assert.deepEqual(E.tabNews(s), []);
  s.hearts = 14;
  assert.deepEqual(E.tabNews(s), ['bangun']);
  assert.deepEqual(E.tabNews(hotel(2)), ['bangun', 'staf']);
  const full = hotel(5);
  full.rooms.forEach((r) => { r.level = E.MAX_ROOM_LEVEL; });
  Object.keys(E.FACILITIES).forEach((id) => { full.facilities[id] = E.MAX_FACILITY_LEVEL; });
  E.STAFF_IDS.forEach((id) => { full.staff[id].level = 1; });
  assert.deepEqual(E.tabNews(full), []);
});

test('sorotan: selalu satu, urut panduan, pilih kamar, kejadian, balon, misi, tab', () => {
  const s = hotel(2, { guide: 'taruh' });
  s.queue = [guestOf('mager')];
  s.mission = E.MISSIONS.findIndex((m) => m.go === 'lantai'); // sudah tercapai
  fillNeeds(checkIn(s, '1A'), 30);
  fillNeeds(checkIn(s, '1B'), 20);
  E.startEvent(s, 'viral', calm, []);
  const ctx = { selected: 999 };
  assert.deepEqual(E.spotlight(s, ctx), { kind: 'panduan' });
  s.guide = null;
  assert.deepEqual(E.spotlight(s, { ...ctx, pointing: true }), { kind: 'panduan' }, 'penunjuk dari misi atau buku');
  assert.deepEqual(E.spotlight(s, ctx), { kind: 'pilih' });
  assert.deepEqual(E.spotlight(s, { selected: 12345 }), { kind: 'kejadian' }, 'tamu yang sudah pergi tidak dihitung');
  s.event = null;
  assert.deepEqual(E.spotlight(s), { kind: 'balon', roomId: '1B' }, 'yang paling butuh dulu');
  s.rooms[2].broken = true;
  assert.equal(E.spotlight(s).roomId, '1B', 'kucing sebelum kamar rusak');
  s.rooms[0].cat = s.rooms[1].cat = null;
  assert.equal(E.spotlight(s).roomId, '2A');
  s.rooms[2].broken = false;
  assert.deepEqual(E.spotlight(s), { kind: 'misi' });
  const copy = JSON.stringify(s);
  E.spotlight(s, ctx);
  assert.equal(JSON.stringify(s), copy, 'tidak mengubah state');
  s.mission = E.MISSIONS.length - 1;
  assert.deepEqual(E.spotlight(s), { kind: 'tab', tab: 'bangun' });
  s.coins = 0;
  assert.equal(E.spotlight(s), null);
});

test('antrean pesan: balasan langsung tampil, kabar menunggu, obrolan dibuang saat ramai', () => {
  const add = (list, text, rank) => E.queueToast(list, { text, rank });
  const words = (list) => list.map((x) => x.text).join(' ');
  let q = add([], 'a', 'obrolan');
  assert.equal(words(q), 'a');
  assert.equal(words(add(q, 'b', 'obrolan')), 'a');
  q = add(add(add(q, 'k1', 'kabar'), 'k2', 'kabar'), 'k3', 'kabar');
  assert.equal(words(q), 'a k1 k2', 'antrean pendek');
  assert.equal(words(add(q, 'k1', 'kabar')), 'a k1 k2', 'tidak dobel');
  assert.equal(words(add(q, 'j', 'jawab')), 'j k1 k2');
  assert.equal(words(add([{ text: 'j', rank: 'jawab' }], 'j2', 'jawab')), 'j2');
});

test('hias kamar: terbuka oleh staf pertama, pemain lama tidak kehilangan apa pun', () => {
  const s = hotel(2);
  assert.equal(E.decorOpen(s), false);
  assert.match(E.placeDecor(s, '1A', 'tikar').reason, /staf pertama/);
  assert.equal(E.bookTarget(s, 'hias'), null);
  s.tipAge = 99;
  assert.ok(E.hireStaff(s, 'groomer').ok);
  assert.deepEqual([E.decorOpen(s), s.tipAge], [true, 0]);
  s.tipAge = 99;
  E.hireStaff(s, 'perawat');
  assert.equal(s.tipAge, 99, 'hanya staf pertama yang membuka fitur');
  assert.ok(E.placeDecor(s, '1A', 'tikar').ok);
  const load = (x) => E.restore(E.toSave(x, NOW), NOW);
  assert.equal(E.decorOpen(load(hotel(2, { owned: ['tikar'] }))), true);
  assert.equal(E.decorOpen(load(hotel(3))), true);
  assert.equal(E.decorOpen(load(hotel(2))), false);
});

test('misi tidak pernah meminta fitur yang belum terbuka', () => {
  // Hotel yang hanya berisi hasil misi-misi sebelumnya, tidak lebih.
  const s = hotel(1, { coins: 1e6, hearts: 1000 });
  E.MISSIONS.forEach((m, i) => {
    s.mission = i;
    if (m.go === 'hias') assert.ok(E.decorOpen(s), m.text);
    if (m.go === 'langganan') assert.ok(s.floors >= E.REGULAR.floor, m.text);
    if (E.STAFF[m.go]) assert.ok(s.floors >= E.STAFF[m.go].floor, m.text);
    if (['perawat', 'groomer', 'teknisi', 'hias'].includes(m.go)) assert.notEqual(E.missionTarget(s).sheet, 'bangun', m.text);
    if (m.go === 'lantai') assert.ok(E.buildFloor(s).ok);
    if (E.STAFF[m.go]) assert.ok(E.hireStaff(s, m.go).ok);
  });
});

test('tab Staf dan Album terkunci sampai berguna', () => {
  const s = E.newState(NOW);
  assert.match(E.tabLock(s, 'staf'), /lantai 2/);
  assert.match(E.tabLock(s, 'album'), /tamu pertama/);
  assert.equal(E.tabLock(s, 'bangun'), null);
  s.album.oren = 1;
  assert.equal(E.tabLock(s, 'album'), null);
  assert.equal(E.tabLock(hotel(2), 'staf'), null);
});

test('nama tamu yang sedang ada tidak pernah kembar', () => {
  const s = hotel(5, { nextGuest: 0 });
  const rng = E.makeRng(7);
  for (let i = 0; i < 600; i++) {
    E.tick(s, 1, rng);
    const empty = s.rooms.find((r) => !r.cat && !r.broken);
    if (empty && s.queue.length) E.accept(s, s.queue[0].id, empty.id);
    const names = s.queue.concat(s.rooms.map((r) => r.cat).filter(Boolean)).map((c) => c.name);
    assert.equal(new Set(names).size, names.length);
  }
  // Simpanan lama bisa berisi nama kembar.
  const old = hotel();
  checkIn(old, '1A');
  checkIn(old, '1B');
  const loaded = E.restore(E.toSave(old, NOW), NOW);
  assert.notEqual(loaded.rooms[0].cat.name, loaded.rooms[1].cat.name);
});

test('jenis baru hanya dirayakan saat pertama menginap', () => {
  const s = hotel();
  s.queue = [guestOf('mager', 'siam'), { ...guestOf('mager', 'siam'), id: 998 }];
  assert.equal(E.accept(s, 999, '1A').firstStay, true);
  assert.equal(E.accept(s, 998, '1B').firstStay, false);
});

// ---------------------------------------------------------------- Rawat semua

test('rawat semua: mulai lantai 4, minimal 2 kucing, ada jeda', () => {
  const setup = (floors) => {
    const s = hotel(floors, { coins: 0 });
    [checkIn(s, '1A'), checkIn(s, '1B')].forEach((r) => { r.cat.needs = { makan: 20, bersih: 40, main: 80 }; });
    return s;
  };
  assert.equal(E.careAll(setup(3)).ok, false);
  const s = setup(4);
  assert.equal(E.careAllStatus(s).ready, true);
  const result = E.careAll(s);
  assert.deepEqual([result.ok, result.count, result.cared.length], [true, 2, 4]);
  assert.equal(s.coins, result.tip);
  assert.deepEqual(s.rooms[0].cat.needs, { makan: 100, bersih: 100, main: 80 }, 'yang belum mendesak tidak disentuh');
  s.rooms.slice(0, 2).forEach((r) => { r.cat.needs.makan = 10; });
  assert.match(E.careAll(s).reason, /30 detik/);
  E.tick(s, 10, calm);
  assert.equal(E.careAllStatus(s).wait, 20);
  s.careWait = 0;
  s.rooms[1].cat = null;
  assert.equal(E.careAll(s).ok, false, 'satu kucing cukup lewat balon');
});

// ---------------------------------------------------------------- Panduan

/** Membaca semua kartu dan sorotan yang sedang tampil, seperti pemain yang menekan Lanjut. */
function readAll(s, selected = null) {
  let n = 0;
  while (E.guideCard(s) || E.guideInfo(s, selected)) {
    assert.ok(E.guideNext(s));
    assert.ok(++n < 20);
  }
  return n;
}

test('panduan: tiap langkah maju hanya setelah aksinya dilakukan', () => {
  const s = E.newState(NOW);
  assert.equal(E.guideTarget(s, null), null);
  E.startGuide(s);
  const rng = E.makeRng(1);
  assert.equal(E.guideCard(s), 'sambut');
  assert.equal(readAll(s), 6, 'sambutan dan lima sorotan layar');
  let t = E.guideTarget(s, null);
  assert.equal(t.kind, 'guest');
  assert.equal(E.guideNext(s), false, 'latihan tidak bisa dilompati dengan Lanjut');
  const { patience } = s.queue[0];
  E.tick(s, 120, rng);
  assert.equal(s.guide, 'taruh', 'menunggu tidak memajukan langkah');
  assert.equal(s.queue[0].patience, patience, 'kesabaran tidak berkurang');
  assert.equal(s.event, null);

  E.guidePick(s);
  const picked = t.guestId;
  assert.match(E.guideTarget(s, picked).text, /Mager, bayar sekitar 20 koin/);
  assert.equal(E.guideTarget(s, null).kind, 'guest', 'batal memilih: ditunjuk lagi');
  readAll(s, picked);
  t = E.guideTarget(s, picked);
  assert.equal(t.kind, 'room');
  assert.ok(E.accept(s, s.queue[0].id, t.roomId).ok);
  E.tick(s, 3, rng);
  assert.equal(E.guideTarget(s, null).look, 'bubble', 'arti balon dijelaskan dulu');
  readAll(s);
  t = E.guideTarget(s, null);
  assert.equal(t.kind, 'care', 'kebutuhan pertama muncul dalam 3 detik');
  const left = E.getRoom(s, t.roomId).cat.left;
  E.tick(s, 60, rng);
  assert.equal(E.getRoom(s, t.roomId).cat.left, left, 'tamu menunggu dirawat');

  assert.ok(E.care(s, t.roomId, t.need).ok);
  assert.equal(E.guideTarget(s, null).look, 'mood');
  readAll(s);
  assert.equal(s.guide, 'pulang');
  assert.equal(E.guideTarget(s, null).kind, 'wait');
  const out = E.tick(s, 9, rng).find((e) => e.type === 'checkout');
  assert.equal(out.firstHearts, true);
  assert.equal(E.guideTarget(s, null).kind, 'mission');
  assert.ok(E.claimMission(s).ok);
  t = E.guideTarget(s, null);
  assert.equal(t.kind, 'upgrade', 'koin cukup langsung setelah misi pertama');
  assert.ok(E.upgradeRoom(s, t.roomId).ok);
  assert.equal(E.guideTarget(s, null).look, 'book');
  E.guideNext(s);
  assert.equal(E.guideCard(s), 'tutup');
  E.guideNext(s);
  assert.equal(s.guide, null);
});

test('panduan: teks tiap langkah pendek dan penanda langkah urut', () => {
  const s = E.newState(NOW);
  E.accept(s, s.queue[0].id, '1A');
  s.rooms[0].cat.needs.makan = 10;
  E.TOUR_STEPS.concat(E.PLAY_STEPS).forEach((step) => {
    s.guide = step;
    const t = E.guideTarget(s, s.queue[0].id);
    assert.ok(t.text.split(' ').length <= 12, step + ': ' + t.text);
    const list = E.TOUR_STEPS.includes(step) ? E.TOUR_STEPS : E.PLAY_STEPS;
    const p = E.guideProgress(s);
    assert.deepEqual([p.at, p.of], [list.indexOf(step) + 1, list.length]);
  });
  s.guide = 'sambut';
  assert.equal(E.guideProgress(s), null);
});

test('panduan tidak macet: dimuat ulang di langkah mana pun tetap selesai', () => {
  E.GUIDE_STEPS.forEach((step, n) => {
    const before = E.newState(NOW);
    before.guide = step;
    const s = E.restore(JSON.stringify(E.toSave(before, NOW)), NOW);
    assert.equal(s.guide, step);
    const rng = E.makeRng(n + 1);
    let pickId = null;
    for (let i = 0; i < 600 && s.guide; i++) {
      readAll(s, pickId);
      const t = E.guideTarget(s, pickId);
      if (!t) break;
      if (t.kind === 'guest') { pickId = t.guestId; E.guidePick(s); readAll(s, pickId); }
      if (t.kind === 'room') { E.accept(s, pickId, t.roomId); pickId = null; }
      if (t.kind === 'care') E.care(s, t.roomId, t.need);
      if (t.kind === 'repair') E.repair(s, t.roomId);
      if (t.kind === 'mission') E.claimMission(s);
      if (t.kind === 'upgrade') E.upgradeRoom(s, t.roomId);
      E.tick(s, 0.5, rng);
    }
    assert.equal(s.guide, null, step);
  });
});

test('panduan tidak macet walau pemain menyimpang', () => {
  const s = E.newState(NOW);
  E.startGuide(s);
  readAll(s);
  const rng = E.makeRng(2);
  // Semua tamu ditolak: penunjuk menunggu tamu berikutnya, lalu menunjuk lagi.
  s.queue.slice().forEach((g) => E.reject(s, g.id));
  assert.equal(E.guideTarget(s, 1).kind, 'wait');
  E.tick(s, 15, rng);
  const g = E.guideTarget(s, null);
  assert.equal(g.kind, 'guest');
  E.accept(s, g.guestId, '1B');
  assert.ok(E.claimMission(s).ok, 'hadiah boleh diambil lebih awal');
  E.tick(s, 3, rng);
  E.care(s, '1B', 'makan');
  assert.equal(s.guide, 'mood', 'merawat sebelum membaca arti balon tetap memajukan panduan');
  E.tick(s, 10, rng);
  assert.equal(s.guide, 'upgrade');
  // Koin kurang: diarahkan ke pekerjaan yang menghasilkan koin.
  s.coins = 10;
  assert.ok(['guest', 'care'].includes(E.guideTarget(s, null).kind));
  E.skipGuide(s);
  assert.equal(E.guideTarget(s, null), null);
});

test('panduan bisa diulang di hotel penuh dan tetap selesai', () => {
  const s = hotel(5);
  E.STAFF_IDS.forEach((id) => E.hireStaff(s, id));
  s.rooms.forEach((r) => { checkIn(s, r.id); r.level = 5; });
  s.nextGuest = 1;
  E.startGuide(s);
  readAll(s);
  assert.equal(E.guideTarget(s, null).kind, 'wait');
  const rng = E.makeRng(4);
  let pickId = null;
  for (let i = 0; i < 600 && s.guide; i++) {
    readAll(s, pickId);
    const t = E.guideTarget(s, pickId);
    if (!t) break;
    if (t.kind === 'guest') pickId = t.guestId;
    if (t.kind === 'room') { E.accept(s, pickId, t.roomId); pickId = null; }
    if (t.kind === 'care') E.care(s, t.roomId, t.need);
    if (t.kind === 'repair') E.repair(s, t.roomId);
    if (t.kind === 'mission') E.claimMission(s);
    E.tick(s, 0.5, rng);
  }
  assert.equal(s.guide, null);
});

// ---------------------------------------------------------------- Pelajaran saat pertama kali muncul

/** Hotel yang semua pelajarannya belum pernah muncul dan jedanya sudah lewat. */
const pupil = (floors = 1, extra = {}) => {
  const s = hotel(floors, { seen: { buku: true }, tipAge: 1000, stickers: { pertama: true } });
  return Object.assign(s, extra);
};
const friend = (name, extra = {}) => ({ name, type: 'oren', trait: 'mager', visits: 0, ...extra });
const lessonId = (s, ctx) => (E.nextLesson(s, ctx) || {}).id;

/** Keadaan yang memunculkan tiap pelajaran. Yang lain sengaja ditandai sudah dibaca. */
const SCENES = {
  kabur: () => { const s = pupil(2); checkIn(s, '1A'); E.startEvent(s, 'kabur', E.makeRng(1), []); return [s]; },
  rusuh: () => { const s = pupil(); checkIn(s, '1A'); checkIn(s, '1B'); E.startEvent(s, 'rusuh', E.makeRng(1), []); return [s]; },
  inspektur: () => { const s = pupil(); E.startEvent(s, 'inspektur', calm, []); return [s]; },
  viral: () => { const s = pupil(); E.startEvent(s, 'viral', calm, []); return [s]; },
  rusak: () => { const s = pupil(); s.rooms[0].broken = true; return [s]; },
  sabar: () => { const s = pupil(); s.queue = [{ ...guestOf('mager'), patience: 5 }]; return [s]; },
  offline: () => [pupil(), { offline: true }],
  istirahat: () => { const s = pupil(2); E.hireStaff(s, 'perawat'); s.staff.perawat.resting = true; s.tipAge = 1000; return [s]; },
  rawatSemua: () => { const s = pupil(4); ['1A', '1B'].forEach((id) => fillNeeds(checkIn(s, id), 10)); return [s]; },
  penuh: () => { const s = pupil(); checkIn(s, '1A'); checkIn(s, '1B'); s.queue = [guestOf('mager')]; return [s]; },
  lantai2: () => [pupil()],
  staf: () => [pupil(2)],
  dapur: () => [pupil(2)],
  salon: () => [pupil(3)],
  mainan: () => [pupil(4)],
  klinik: () => [pupil(5)],
  hias: () => { const s = pupil(2); E.hireStaff(s, 'perawat'); s.tipAge = 1000; return [s]; },
  langganan: () => { const s = pupil(); s.regulars = [friend('Mochi')]; s.queue = [guestOf('mager')]; return [s]; },
  misterius: () => { const s = pupil(3); s.queue = [guestOf('mager', 'kunang')]; return [s]; },
  foto: () => { const s = pupil(2); s.snap = { id: 'mager', roomId: '1A', catId: checkIn(s, '1A').cat.id, left: 9 }; return [s]; },
  suka: () => { const s = pupil(3); E.placeDecor(s, '1A', 'tikar'); checkIn(s, '1A'); return [s]; },
  jenis: () => { const s = pupil(); s.album.oren = 1; s.queue = [guestOf('mager', 'belang')]; return [s]; },
  pantai: () => [pupil(5)],
  gunung: () => { const s = pupil(5); hop(s); E.buildFloor(s); E.buildFloor(s); hop(s); s.tipAge = 1000; s.queue = []; return [s]; },
  cilik: () => { const s = pupil(3); checkIn(s, '1A').cat.kid = 'baru'; return [s]; },
  kucingku: () => { const s = pupil(3); s.regulars = [friend('Mochi')]; return [s]; },
  buku: () => [pupil(1, { seen: {} })],
};
E.TRAIT_IDS.forEach((trait) => {
  SCENES[trait] = () => { const s = pupil(); s.queue = [guestOf(trait)]; return [s, { selected: 999 }]; };
});

test('tiap pelajaran muncul saat relevan, tepat sekali', () => {
  assert.deepEqual(E.LESSONS.map((l) => l.id).sort(), Object.keys(SCENES).sort());
  E.LESSONS.forEach((l) => {
    const [s, ctx] = SCENES[l.id]();
    E.LESSONS.forEach((x) => { s.seen[x.id] = x.id !== l.id; });
    assert.equal(lessonId(s, ctx), l.id);
    assert.equal(lessonId(s, ctx), l.id, 'menanyakan saja tidak menandai');
    const target = E.learn(s, l.id, ctx);
    assert.ok(target === null || (target.kind && target.text), l.id);
    s.tipAge = 1000;
    assert.equal(lessonId(s, ctx), undefined, l.id + ' tidak muncul lagi');
    const loaded = E.restore(JSON.stringify(E.toSave(s, NOW)), NOW);
    assert.equal(loaded.seen[l.id], true, l.id + ' diingat setelah dimuat ulang');
    // Tanpa pemicunya, tidak ada kartu.
    if (l.id !== 'buku') {
      const idle = E.newState(NOW);
      Object.assign(idle, { tipAge: 1000, seen: { ...s.seen, [l.id]: false } });
      assert.equal(lessonId(idle), undefined, l.id + ' tidak muncul tanpa sebab');
    }
    const words = (l.title + ' ' + l.text).split(' ').length;
    assert.ok(words <= 32, l.id + ' terlalu panjang: ' + words);
  });
});

test('pelajaran: yang mendesak didahulukan dan ada jeda di antaranya', () => {
  const s = pupil(3);
  checkIn(s, '1A', 'mager');
  s.queue = [guestOf('sultan')];
  assert.equal(lessonId(s, { selected: 999 }), 'sultan');
  s.rooms[1].broken = true;
  assert.equal(lessonId(s, { selected: 999 }), 'rusak');
  E.startEvent(s, 'inspektur', calm, []);
  assert.equal(lessonId(s, { selected: 999 }), 'inspektur');
  E.learn(s, 'inspektur');
  assert.equal(lessonId(s, { selected: 999 }), undefined, 'tidak beruntun');
  E.tick(s, 3.1, calm);
  assert.equal(lessonId(s, { selected: 999 }), 'rusak', 'yang mendesak hanya menunggu sebentar');
  E.learn(s, 'rusak');
  s.rooms[1].broken = false;
  E.tick(s, 5, calm);
  assert.equal(lessonId(s), undefined, 'fasilitas menunggu jeda penuh');
  E.tick(s, E.TIP_GAP, calm);
  assert.equal(lessonId(s), 'dapur');
});

test('pelajaran: diam selama panduan, saat tips mati, dan saat sudah tidak relevan', () => {
  const s = pupil();
  s.rooms[0].broken = true;
  assert.equal(lessonId(s), 'rusak');
  s.tips = false;
  assert.equal(E.nextLesson(s), null);
  assert.equal(E.restore(E.toSave(s, NOW), NOW).tips, false);
  s.tips = true;
  E.startGuide(s);
  assert.equal(E.nextLesson(s), null);
  E.skipGuide(s);
  assert.equal(E.nextLesson(s), null, 'jeda dulu setelah panduan');
  E.tick(s, 4, calm);
  assert.equal(lessonId(s), 'rusak');
  s.rooms[0].broken = false;
  assert.equal(E.nextLesson(s), null);
  assert.equal(E.learn(s, 'rusak'), null, 'sasaran yang sudah hilang tidak ditunjuk');
  assert.equal(E.learn(s, 'naga'), null);
});

test('simpanan lama: hal yang sudah dikenal tidak diajarkan, hanya diberi tahu ada buku', () => {
  const old = JSON.parse(JSON.stringify(E.toSave(hotel(5), NOW)));
  ['seen', 'tips', 'tipAge', 'guide'].forEach((k) => delete old[k]);
  Object.assign(old.stats, { accepted: 90, served: 80, sultan: 6, events: 12 });
  old.lastEvent = 'viral';
  Object.assign(old.album, { oren: 20, belang: 10 });
  old.staff.perawat.level = 2;
  const s = E.restore(old, NOW);
  assert.equal(s.guide, null);
  assert.equal(s.tips, true);
  assert.deepEqual(E.LESSONS.filter((l) => !s.seen[l.id]).map((l) => l.id), ['hias', 'langganan', 'misterius', 'foto', 'suka', 'pantai', 'gunung', 'cilik', 'kucingku', 'buku'], 'fitur baru tetap dikenalkan');
  E.tick(s, 3, calm);
  assert.deepEqual([lessonId(s), E.nextLesson(s).note], ['buku', true]);
  assert.equal(E.learn(s, 'buku').kind, 'book');
  // Pemain lama yang baru di lantai 1 masih boleh belajar yang belum pernah ia temui.
  const early = JSON.parse(JSON.stringify(old));
  Object.assign(early, { floors: 1, lastEvent: null });
  Object.assign(early.stats, { accepted: 3, served: 2, sultan: 0, events: 0 });
  const seen = E.restore(early, NOW).seen;
  assert.ok(!seen.kabur && !seen.lantai2 && !seen.sultan);
  // Langkah panduan versi lama dilanjutkan, progres utuh.
  ['taruh', 'rawat', 'pulang', 'misi', 'upgrade'].forEach((guide) => {
    const back = E.restore({ ...early, guide }, NOW);
    assert.deepEqual([back.guide, back.coins, back.hearts, back.seen.buku], [guide, early.coins, early.hearts, true]);
  });
});

test('data pelajaran rusak tidak merusak permainan', () => {
  const base = JSON.parse(JSON.stringify(E.toSave(hotel(2), NOW)));
  for (const seen of [null, 7, 'x', [], ['rakus'], { naga: true, rakus: 'ya', constructor: true, mager: true }]) {
    const s = E.restore({ ...base, seen, tips: 'mungkin', tipAge: 'lama' }, NOW);
    assert.equal(s.tips, true);
    assert.equal(s.tipAge, 0);
    assert.ok(Object.keys(s.seen).every((id) => E.LESSONS.some((l) => l.id === id) && s.seen[id] === true));
    assert.doesNotThrow(() => { E.tick(s, 30, calm); E.nextLesson(s); });
  }
  assert.deepEqual(E.restore({ ...base, seen: { naga: true, rakus: 'ya', mager: true } }, NOW).seen, { mager: true });
});

test('ulangi panduan memunculkan kembali panduan dan semua pelajaran', () => {
  const s = hotel(3);
  E.LESSONS.forEach((l) => { s.seen[l.id] = true; });
  s.tips = false;
  const { coins, floors } = s;
  E.replayGuide(s);
  assert.equal(s.guide, 'sambut');
  assert.deepEqual([s.coins, s.floors, s.tips], [coins, floors, true]);
  assert.deepEqual(E.LESSONS.filter((l) => s.seen[l.id]).map((l) => l.id), ['buku']);
});

test('buku: saran selalu ada, sasaran bab hanya bila bisa dipraktikkan', () => {
  const s = hotel();
  assert.equal(E.bookTarget(s, 'taruh'), null);
  assert.equal(E.bookTarget(s, 'rawat'), null);
  assert.equal(E.bookTarget(s, 'staf'), null);
  assert.equal(E.bookTarget(s, 'kejadian'), null);
  assert.equal(E.bookTarget(s, 'ditinggal'), null);
  assert.equal(E.bookTarget(s, 'lantai').kind, 'lot');
  s.queue = [guestOf('mager')];
  assert.equal(E.bookTarget(s, 'taruh').guestId, 999);
  checkIn(s, '1A').cat.needs.main = 5;
  assert.equal(E.bookTarget(s, 'rawat').need, 'main');
  E.startEvent(s, 'viral', calm, []);
  assert.ok(E.advice(s).text);
  const rng = E.makeRng(3);
  const run = E.newState(NOW);
  for (let i = 0; i < 400; i++) { E.tick(run, 1, rng); botAct(run, rng); assert.ok(E.advice(run).text); }
});

test('baris misi mengantar ke tempat yang bisa dikerjakan', () => {
  const at = (s, go) => { s.mission = E.MISSIONS.findIndex((m) => m.go === go); return E.missionTarget(s); };
  const s = hotel(1);
  s.queue = [guestOf('sultan')];
  assert.equal(at(s, 'terima').kind, 'guest');
  assert.equal(at(s, 'sultan').guestId, 999);
  assert.deepEqual(at(s, 'lantai'), { kind: 'sheet', sheet: 'bangun', row: 'floor' });
  assert.equal(at(s, 'perawat').sheet, 'bangun', 'lantai dulu, staf kemudian');
  assert.deepEqual(at(hotel(2), 'perawat'), { kind: 'sheet', sheet: 'staf', row: 'perawat' });
  E.getRoom(s, '1B').level = 2;
  assert.equal(at(s, 'kamar').row, '1B');
  s.queue = [];
  assert.equal(at(s, 'album').sheet, 'album');
  const room = checkIn(s, '1A');
  assert.equal(at(s, 'rawat').kind, 'wait');
  room.cat.needs.main = 10;
  assert.deepEqual([at(s, 'rawat').kind, at(s, 'rawat').need], ['care', 'main']);
  E.MISSIONS.concat({}).forEach((m, i) => { s.mission = i; assert.ok(E.missionTarget(s).kind); });
});

// ---------------------------------------------------------------- Simulasi

/** Mengisi slot kosong dengan dekorasi yang sudah dimiliki; tiap kamar kebagian yang berbeda. */
function botDecorate(s) {
  s.rooms.forEach((r, i) => E.SLOT_IDS.forEach((slot) => {
    const have = s.owned.filter((id) => E.getDecor(id).slot === slot);
    const want = have[i % have.length];
    if (want && r.decor[slot] !== want) assert.ok(E.placeDecor(s, r.id, want).ok);
  }));
}

/** Satu keputusan pemain. Urutannya meniru orang yang memperhatikan layar. */
function botAct(s, rng, { careful = true, buys = true, decor = careful } = {}) {
  if (E.guideCard(s) || E.guideInfo(s, null)) { E.guideNext(s); return null; }
  if (E.currentMission(s).done) return E.claimMission(s);
  if (careful && s.event && s.event.kind === 'rusuh') return E.calmRiot(s, rng);
  // Butuh waktu mencari: ketemu setelah kira-kira 10 detik.
  if (careful && s.event && s.event.kind === 'kabur' && s.event.left < 25) return E.findRunaway(s, rng);
  if (careful && E.careAllStatus(s).ready) return E.careAll(s);
  const needy = careful && s.rooms.find((r) => E.urgentNeed(r.cat));
  if (needy) return E.care(s, needy.id, E.urgentNeed(needy.cat));
  const broken = s.rooms.find((r) => r.broken);
  if (broken) return E.repair(s, broken.id);
  const empty = s.rooms.find((r) => !r.cat);
  if (empty && s.queue.length) {
    const guest = s.queue.slice().sort((a, b) => E.basePay(b) - E.basePay(a))[0];
    return E.accept(s, guest.id, decor ? E.rankRooms(s, guest)[0].roomId : empty.id);
  }
  if (decor) botDecorate(s);
  if (!buys) return null;
  const next = E.floorCost(s);
  if (next && s.hearts >= next.hearts && s.coins >= next.cost) return E.buildFloor(s);
  // Setelah hati cukup, menabung untuk lantai; sebelum itu belanja yang termurah.
  const saving = next && s.hearts >= next.hearts && s.coins > next.cost * 0.4;
  if (saving) return null;
  const options = [];
  s.rooms.forEach((r) => options.push([E.roomUpgradeCost(r), () => E.upgradeRoom(s, r.id)]));
  E.STAFF_IDS.forEach((id) => { if (s.floors >= E.STAFF[id].floor) options.push([E.staffCost(s, id), () => E.hireStaff(s, id)]); });
  Object.keys(E.FACILITIES).forEach((id) => options.push([E.facilityCost(s, id), () => E.upgradeFacility(s, id)]));
  if (decor && E.decorOpen(s)) {
    E.DECOR.forEach((d) => { if (E.decorStatus(s, s.rooms[0], d.id) === 'shop') options.push([d.cost, () => E.placeDecor(s, s.rooms[0].id, d.id)]); });
  }
  const cheap = options.filter(([cost]) => cost !== null && cost <= s.coins).sort((a, b) => a[0] - b[0])[0];
  return cheap ? cheap[1]() : null;
}

/** Membaca kartu pelajaran yang muncul, seperti pemain yang menekan Mengerti. */
function botLearn(s, log) {
  if (E.morning(s)) { E.greet(s); return; }
  if (s.mail) { E.openMail(s); log.mail.push(s.t / 60); }
  if (s.snap) { E.takePhoto(s); log.photos.push(s.t / 60); }
  const lesson = E.nextLesson(s);
  if (!lesson) return;
  E.learn(s, lesson.id);
  log.cards.push([lesson.id, s.t]);
}

function simulate(seed, minutes, reaction, options) {
  const rng = E.makeRng(seed);
  const s = E.newState(NOW);
  if (!options || options.careful !== false) E.startGuide(s); // yang tidak merawat dianggap melewati panduan
  const log = { cards: [], hired: null, friends: [], visits: 0, served: 0, happy: 0, soulmate: null, floors: {}, firstUpgrade: null, cats: {}, clues: 0, reveals: [], photos: [], mail: [], state: s, events: {} };
  while (s.t < minutes * 60) {
    E.tick(s, reaction, rng).forEach((e) => {
      if (e.type === 'regular') log.friends.push(s.t / 60);
      if (e.type === 'bond' && e.top && !log.soulmate) log.soulmate = s.t / 60;
      if (e.type === 'guest' && E.regularOf(s, e.guest)) log.visits++;
      if (e.type === 'clue') log.clues++;
      if (e.type === 'reveal') log.reveals.push(s.t / 60);
      if (e.type === 'unlock') log.cats[e.cat.id] = s.t / 60;
      if (e.type === 'event') log.events[e.kind] = (log.events[e.kind] || 0) + 1;
    });
    const floors = s.floors;
    botLearn(s, log);
    botAct(s, rng, options);
    if (!log.hired && E.totalWage(s)) log.hired = s.t;
    assert.ok(s.coins >= 0 && Number.isFinite(s.coins));
    if (s.floors > floors) log.floors[s.floors] = s.t / 60;
    if (!log.firstUpgrade && s.rooms.some((r) => r.level > 1)) log.firstUpgrade = s.t;
  }
  return log;
}

const median = (list) => list.slice().sort((a, b) => a - b)[Math.floor(list.length / 2)];

for (const [who, options] of [['memakai dekorasi', {}], ['mengabaikan dekorasi', { decor: false }]]) test('simulasi: pemain aktif mencapai lantai 5 dalam 20-40 menit, ' + who, (t) => {
  const runs = Array.from({ length: 15 }, (_, i) => simulate(i + 1, 60, 1.8, options));
  const share = runs.map((r) => 100 * r.state.stats.happy / r.state.stats.served);
  const first = runs.map((r) => r.friends[0]);
  t.diagnostic(`tamu bahagia: ${Math.min(...share).toFixed(0)} - ${Math.max(...share).toFixed(0)}%, median ${median(share).toFixed(0)}%`);
  t.diagnostic(`langganan pertama (menit): ${Math.min(...first).toFixed(1)} - ${Math.max(...first).toFixed(1)}, median ${median(first).toFixed(1)}; ke-3 ${median(runs.map((r) => r.friends[2])).toFixed(1)}, ke-8 ${median(runs.map((r) => r.friends[7] || 60)).toFixed(1)}`);
  t.diagnostic('kunjungan langganan per menit: ' + (median(runs.map((r) => r.visits)) / 60).toFixed(1) + ', Belahan Jiwa pertama: ' + median(runs.map((r) => r.soulmate || 60)).toFixed(1));
  t.diagnostic('dekorasi dimiliki: ' + median(runs.map((r) => r.state.owned.length)) + ', jenis langganan: ' + runs.map((r) => new Set(r.state.regulars.map((x) => x.type)).size).join(' '));
  assert.ok(median(first) >= 2 && median(first) <= 6, 'langganan pertama menit ' + median(first));
  const card = (r, id) => (r.cards.find((c) => c[0] === id) || [id, NaN])[1];
  t.diagnostic('urutan seed 1 (detik): ' + runs[0].cards.slice(0, 14).map(([id, at]) => id + ' ' + Math.round(at)).join(', ') + '; staf ' + Math.round(runs[0].hired) + ', langganan ' + Math.round(runs[0].friends[0] * 60));
  const deco = runs.map((r) => card(r, 'hias')).filter(Boolean);
  t.diagnostic('staf pertama (menit): median ' + (median(runs.map((r) => r.hired)) / 60).toFixed(1) + '; kartu Hias kamar: ' + (deco.length ? 'median ' + (median(deco) / 60).toFixed(1) : 'tidak perlu, sudah membeli sendiri'));
  runs.forEach((r) => {
    // Langganan pertama tidak menempel di belakang lantai 2, kartu Dapur, kartu Staf, atau staf pertama.
    [r.floors[2] * 60, card(r, 'dapur'), card(r, 'staf'), r.hired].forEach((at) => {
      const after = r.friends[0] * 60 - at;
      assert.ok(!(after >= 0 && after < E.REGULAR.calm - 2), 'jarak ' + after);
    });
    assert.ok(r.friends[0] > r.floors[2]);
  });
  const upgrade = runs.map((r) => r.firstUpgrade);
  t.diagnostic('upgrade pertama (detik): median ' + median(upgrade).toFixed(0) + ', terlama ' + Math.max(...upgrade).toFixed(0));
  for (let f = 2; f <= 5; f++) {
    const times = runs.map((r) => r.floors[f]);
    t.diagnostic(`lantai ${f} (menit): ${Math.min(...times).toFixed(1)} - ${Math.max(...times).toFixed(1)}, median ${median(times).toFixed(1)}`);
  }
  t.diagnostic('kartu pos dalam 60 menit: ' + runs.map((r) => r.mail.length).join(' ') + ', yang pertama menit ' + median(runs.map((r) => r.mail[0])).toFixed(1));
  t.diagnostic('foto dalam 60 menit: ' + runs.map((r) => r.photos.length).join(' ') + ', yang pertama menit ' + median(runs.map((r) => r.photos[0])).toFixed(1) + '; stiker: ' + runs.map((r) => E.stickerCount(r.state)).join(' '));
  t.diagnostic('misterius dikenal dalam 60 menit: ' + runs.map((r) => r.reveals.length).join(' ') + ', yang pertama menit ' + median(runs.map((r) => r.reveals[0] || 60)).toFixed(1));
  t.diagnostic('jenis terbuka (menit, seed 1): ' + JSON.stringify(runs[0].cats, (k, v) => (typeof v === 'number' ? +v.toFixed(1) : v)));
  t.diagnostic('kejadian 60 menit (seed 1): ' + JSON.stringify(runs[0].events));
  runs.forEach((r) => {
    assert.ok(r.firstUpgrade <= 75, 'upgrade pertama ' + r.firstUpgrade);
    assert.ok(r.floors[5] >= 20 && r.floors[5] <= 40, 'lantai 5 pada menit ' + r.floors[5]);
  });
});

test('simulasi: pemain santai tidak pernah buntu', (t) => {
  // Hanya memasukkan tamu dan membangun, tidak pernah merawat atau mengurus kejadian.
  const runs = Array.from({ length: 5 }, (_, i) => simulate(100 + i, 120, 4, { careful: false }));
  t.diagnostic('tanpa merawat, lantai setelah 120 menit: ' + runs.map((r) => r.state.floors).join(', '));
  runs.forEach((r) => assert.ok(r.state.floors >= 3));
  // Bangkrut total dengan kamar rusak pun tetap bisa bangkit.
  const s = hotel(2, { coins: 0, nextGuest: 1 });
  s.rooms.forEach((r) => { r.broken = true; });
  const rng = E.makeRng(9);
  for (let i = 0; i < 120; i++) { E.tick(s, 1, rng); botAct(s, rng, { buys: false }); }
  assert.ok(s.coins > 0);
});

test('panduan: balon pertama didahulukan walau ada tamu terpilih', () => {
  const s = E.newState(0);
  E.startGuide(s);
  E.accept(s, s.queue[0].id, '1A');
  E.tick(s, 3, E.makeRng(1));
  assert.ok(E.urgentNeed(E.getRoom(s, '1A').cat));
  const target = E.guideTarget(s, s.queue[0].id);
  assert.deepEqual([target.look, target.roomId], ['bubble', '1A']);
  E.guideNext(s);
  assert.deepEqual([E.guideTarget(s, s.queue[0].id).kind, E.guideTarget(s, s.queue[0].id).roomId], ['care', '1A']);
});

test('kejadian menunggu selama panduan diulang, kecuali viral', () => {
  for (const kind of ['inspektur', 'viral']) {
    const s = E.newState(0);
    E.skipGuide(s);
    E.startEvent(s, kind, E.makeRng(1), []);
    E.startGuide(s);
    const left = s.event.left;
    E.tick(s, 3, E.makeRng(2));
    assert.equal(s.event.left < left, kind === 'viral');
  }
});

test('kartu fasilitas tidak langsung menempel pada perayaan lantai baru', () => {
  const s = E.newState(0);
  E.skipGuide(s);
  s.tipAge = 100;
  s.hearts = 1000;
  s.coins = 100000;
  assert.ok(E.buildFloor(s).ok);
  assert.equal(s.tipAge, 0);
});

// ---------------------------------------------------------------- Kucing langganan

/** Memulangkan tamu di kamar 1A dengan mood tertentu dan RNG tertentu. */
function sendHome(s, mood, rng, name = 'Mochi', type = 'oren') {
  s.queue.push({ id: s.nextId++, type, trait: 'mager', name, patience: 50, maxPatience: 50 });
  assert.ok(E.accept(s, s.queue[s.queue.length - 1].id, '1A').ok);
  Object.assign(s.rooms[0].cat, { mood, left: 0.1, needs: { makan: 100, bersih: 100, main: 100 } });
  return E.tick(s, 0.25, rng);
}

test('langganan: hanya tamu yang pulang bahagia, bukan saat panduan atau awal sekali', () => {
  const lucky = () => 0;
  const quiet = (floors, extra) => hotel(floors, { t: 600, tipAge: 600, ...extra });
  assert.ok(E.REGULAR.calm > E.TIP_GAP, 'kartu Dapur dan Staf selalu lewat lebih dulu');
  assert.equal(sendHome(quiet(2), 60, lucky).some((e) => e.type === 'regular'), false);
  assert.equal(sendHome(quiet(1), 95, lucky).some((e) => e.type === 'regular'), false, 'belum di lantai 1');
  assert.equal(sendHome(quiet(2, { tipAge: E.REGULAR.calm - 5 }), 95, lucky).some((e) => e.type === 'regular'), false, 'menunggu kabar lain lewat');
  assert.equal(sendHome(quiet(2, { guide: 'misi' }), 95, lucky).some((e) => e.type === 'regular'), false);
  assert.equal(sendHome(quiet(2), 95, calm).some((e) => e.type === 'regular'), false, 'tidak selalu');
  const s = quiet(2);
  const e = sendHome(s, 95, lucky).find((x) => x.type === 'regular');
  assert.deepEqual(e.regular, { name: 'Mochi', type: 'oren', trait: 'mager', visits: 0 });
  assert.deepEqual(s.regulars, [e.regular]);
  // Jenis yang sudah punya langganan lebih jarang mendapat langganan lagi.
  assert.ok(E.regularChance(s, { type: 'oren' }) < E.regularChance(s, { type: 'siam' }));
});

test('langganan: batas 8, bisa dilepas, lalu ada tempat lagi', () => {
  const s = hotel(1, { t: 600, regulars: E.CAT_NAMES.slice(5, 13).map((n) => friend(n)) });
  assert.equal(s.regulars.length, E.MAX_REGULARS);
  assert.equal(sendHome(s, 95, () => 0).some((e) => e.type === 'regular'), false);
  assert.equal(E.releaseRegular(s, 'Mochi').ok, false);
  const { name } = s.regulars[0];
  assert.ok(E.releaseRegular(s, name).ok);
  assert.ok(!s.regulars.some((r) => r.name === name));
  assert.ok(sendHome(s, 95, () => 0).some((e) => e.type === 'regular'));
});

test('langganan: melepas yang sedang menginap tidak mengusirnya', () => {
  const s = hotel(1, { regulars: [friend('Mochi')] });
  const room = checkIn(s, '1A');
  assert.deepEqual(E.whereIs(s, 'Mochi'), { place: 'room', roomId: '1A' });
  assert.ok(E.releaseRegular(s, 'Mochi').ok);
  assert.equal(room.cat.name, 'Mochi');
  assert.equal(E.regularOf(s, room.cat), null);
  assert.equal(E.whereIs(s, 'Ubi').place, 'away');
});

test('keakraban: naik hanya lewat pulang bahagia, tidak pernah turun, bayaran naik', () => {
  assert.deepEqual(E.BONDS.map((b) => b.name), ['Kenalan', 'Akrab', 'Sahabat', 'Keluarga', 'Belahan Jiwa']);
  const s = hotel(1, { regulars: [friend('Mochi')] });
  const r = s.regulars[0];
  const pays = [];
  const ups = [];
  for (let i = 0; i <= E.BONDS[4].visits; i++) {
    const { level } = E.bondOf(r);
    pays[level] = E.guestPay(s, { ...guestOf('mager'), name: 'Mochi' });
    sendHome(s, 10, calm);
    assert.equal(r.visits, i, 'kunjungan buruk tidak mengubah apa pun');
    ups.push(...sendHome(s, 95, calm).filter((e) => e.type === 'bond'));
  }
  assert.deepEqual(ups.map((e) => [e.level, e.top]), [[2, false], [3, false], [4, false], [5, true]]);
  assert.deepEqual(pays.slice(1), [21, 22, 23, 24, 25]);
  assert.deepEqual(E.bondOf(r).next, null);
  assert.deepEqual(E.bondOf(friend('x', { visits: 2 })), { level: 2, name: 'Akrab', pay: 0.1, next: 'Sahabat', left: 2 });
  // Bonus dipakai juga di tagihan.
  const room = checkIn(s, '1A');
  room.cat.mood = 100;
  assert.equal(E.payout(s, room), 30);
});

test('langganan datang lagi dengan identitas yang sama dan tidak pernah dobel', () => {
  const s = hotel(5, { nextGuest: 0, t: 600 });
  s.regulars = [friend('Ubi', { type: 'siam', trait: 'rakus' }), friend('Keju')];
  const rng = E.makeRng(5);
  let back = 0;
  let fresh = 0;
  for (let i = 0; i < 900; i++) {
    E.tick(s, 1, rng).forEach((e) => {
      if (e.type !== 'guest') return;
      const r = E.regularOf(s, e.guest);
      if (r) { back++; assert.deepEqual([e.guest.type, e.guest.trait], [r.type, r.trait]); } else fresh++;
    });
    const empty = s.rooms.find((r) => !r.cat && !r.broken);
    if (empty && s.queue.length) E.accept(s, s.queue[0].id, empty.id);
    const names = s.queue.concat(s.rooms.map((r) => r.cat).filter(Boolean)).map((c) => c.name);
    assert.equal(new Set(names).size, names.length);
    assert.equal(new Set(s.regulars.map((r) => r.name)).size, s.regulars.length);
  }
  assert.ok(back > 10 && fresh > back, `langganan ${back}, baru ${fresh}`);
});

test('nama cukup walau hotel, lobi, dan langganan penuh', () => {
  assert.equal(new Set(E.CAT_NAMES).size, E.CAT_NAMES.length);
  // Semua hotel penuh, semua antrean penuh, dan semua langganan sedang di luar: masih harus ada nama tersisa.
  const floors = E.MAX_FLOORS + Object.values(E.BRANCHES).reduce((n, b) => n + b.floors.length, 0);
  assert.ok(E.CAT_NAMES.length > 2 * floors + E.MAX_QUEUE * (1 + Object.keys(E.BRANCHES).length) + E.MAX_REGULARS);
});

// ---------------------------------------------------------------- Dekorasi kamar

test('daftar dekorasi: 3 slot berisi 3 yang dijual, kesukaan tiap jenis ada barangnya', () => {
  E.SLOT_IDS.forEach((slot) => {
    const list = E.DECOR.filter((d) => d.slot === slot && !d.box);
    assert.equal(E.DECOR.filter((d) => d.slot === slot && d.box).length, 1);
    assert.equal(list.length, 3);
    assert.deepEqual(list.map((d) => d.cost), list.map((d) => d.cost).sort((a, b) => a - b));
  });
  assert.equal(new Set(E.CATS.map((c) => c.like)).size, E.CATS.length, 'kesukaan tidak ada yang sama');
  // Dekorasi kesukaan sudah terbuka paling lambat saat jenisnya mulai datang.
  E.CATS.forEach((c) => assert.ok(E.getDecor(c.like).hearts <= Math.max(c.hearts, 100), c.id));
});

test('dekorasi: beli sekali, pasang di semua kamar, bisa dilepas', () => {
  const s = hotel(2, { coins: 200, hearts: 0 });
  const [a, b] = s.rooms;
  s.staff.perawat.level = 1;
  assert.equal(E.placeDecor(hotel(1), '1A', 'tikar').reason, 'Hias kamar buka setelah staf pertama direkrut');
  assert.equal(E.decorStatus(s, a, 'tikar'), 'shop');
  assert.deepEqual(E.placeDecor(s, '1A', 'tikar'), { ok: true, bought: true });
  assert.equal(s.coins, 50);
  assert.equal(E.decorStatus(s, a, 'tikar'), 'on');
  assert.equal(E.placeDecor(s, '1A', 'tikar').ok, false);
  assert.equal(E.decorStatus(s, b, 'tikar'), 'owned');
  assert.deepEqual(E.placeDecor(s, '1B', 'tikar'), { ok: true, bought: false });
  assert.equal(s.coins, 50, 'pemasangan berikutnya gratis');
  assert.equal(E.placeDecor(s, '1A', 'ikan').reason, 'Kurang 650 koin');
  assert.equal(a.decor.lantai, 'tikar', 'gagal beli tidak mengubah kamar');
  assert.equal(E.decorStatus(s, a, 'pelangi'), 'locked');
  assert.equal(E.placeDecor(s, '1A', 'pelangi').reason, 'Kurang 220 hati');
  s.coins = 1000;
  assert.ok(E.placeDecor(s, '1A', 'ikan').ok);
  assert.deepEqual([a.decor.lantai, s.owned], ['ikan', ['tikar', 'ikan']], 'yang lama tetap dimiliki');
  assert.ok(E.removeDecor(s, '1A', 'lantai').ok);
  assert.equal(E.removeDecor(s, '1A', 'lantai').ok, false);
  assert.equal(E.placeDecor(s, '1A', 'naga').ok, false);
  assert.equal(E.placeDecor(s, '9Z', 'tikar').ok, false);
});

test('dekorasi menaikkan mood, kesukaan naik lebih banyak', () => {
  const s = hotel(3);
  const room = checkIn(s, '1A');
  fillNeeds(room, 50);
  const base = E.moodTarget(s, room);
  E.placeDecor(s, '1A', 'tanaman');
  assert.equal(E.moodTarget(s, room), base + E.DECOR_MOOD);
  E.placeDecor(s, '1A', 'tikar');
  assert.equal(E.moodTarget(s, room), base + E.DECOR_MOOD + E.LIKE_MOOD);
  assert.equal(E.likedDecor(room, 'oren'), 'tikar');
  assert.equal(E.likedDecor(room, 'siam'), null);
  assert.equal(E.decorMood(room, 'siam'), 2 * E.DECOR_MOOD);
});

test('rekomendasi: kamar berisi kesukaan didahulukan pada level yang sama', () => {
  const s = hotel(3);
  E.placeDecor(s, '2B', 'tikar');
  let list = E.rankRooms(s, guestOf('mager'));
  assert.deepEqual([list[0].roomId, list[0].best, list[0].liked], ['2B', true, true]);
  assert.equal(E.rankRooms(s, guestOf('mager', 'siam'))[0].liked, false);
  E.getRoom(s, '1A').level = 2;
  list = E.rankRooms(s, guestOf('mager'));
  assert.deepEqual([list[0].roomId, list.find((r) => r.roomId === '2B').liked], ['1A', true], 'kamar yang bayarannya lebih tinggi tetap paling cocok');
});

// ---------------------------------------------------------------- Simpanan versi baru dan lama

test('simpan lalu muat menjaga langganan dan dekorasi', () => {
  const s = hotel(3, { regulars: [friend('Mochi', { visits: 5 })], nextGuest: 5, nextEvent: 50 });
  assert.ok(E.placeDecor(s, '1B', 'lampion').ok);
  const raw = JSON.stringify(E.toSave(s, NOW));
  assert.deepEqual(E.toSave(E.restore(raw, NOW), NOW), JSON.parse(raw));
});

test('simpanan lama: misi yang sedang berjalan tetap sama walau ada misi sisipan', () => {
  const legacy = E.MISSIONS.filter((m) => !m.set);
  assert.equal(legacy.length, 20);
  const old = JSON.parse(JSON.stringify(E.toSave(hotel(3), NOW)));
  ['missionSet', 'regulars', 'owned'].forEach((k) => delete old[k]);
  old.rooms.forEach((r) => delete r.decor);
  legacy.forEach((m, i) => {
    const s = E.restore({ ...old, mission: i, missionBase: 3 }, NOW);
    assert.equal(E.currentMission(s).text, m.text);
    assert.deepEqual([s.missionBase, s.regulars, s.owned], [3, [], []]);
    const again = E.restore(JSON.stringify(E.toSave(s, NOW)), NOW);
    assert.equal(again.mission, s.mission, 'migrasi hanya sekali');
  });
  // Misi tanpa akhir tetap misi tanpa akhir, dengan urutan yang sama.
  assert.equal(E.restore({ ...old, mission: 20 }, NOW).mission, E.MISSIONS.length);
  assert.equal(E.restore({ ...old, mission: 25 }, NOW).mission, E.MISSIONS.length + 5);
  assert.deepEqual(E.restore({ ...old, mission: 25 }, NOW).rooms[0].decor, { lantai: null, dinding: null, pojok: null });
});

test('data langganan, dekorasi, dan misi yang rusak dibersihkan', () => {
  const base = JSON.parse(JSON.stringify(E.toSave(hotel(2), NOW)));
  for (const junk of [null, 7, 'x', {}, [null, 3, 'Mochi', []]]) {
    const s = E.restore({ ...base, regulars: junk, owned: junk, missionSet: junk, rooms: base.rooms.map((r) => ({ ...r, decor: junk })) }, NOW);
    assert.deepEqual([s.regulars, s.owned], [[], []]);
    assert.ok(s.rooms.every((r) => E.roomDecor(r).length === 0));
    assert.doesNotThrow(() => { E.tick(s, 30, E.makeRng(1)); E.currentMission(s); E.missionTarget(s); });
  }
  const s = E.restore({
    ...base,
    owned: ['tikar', 'tikar', 'naga', 'lampion'],
    regulars: [friend('Mochi', { visits: -4 }), friend('Mochi'), friend('<b>'), friend('Ubi', { type: 'naga' }), friend('Keju', { trait: 'constructor' }),
      friend('Tahu', { visits: 'banyak' }), ...E.CAT_NAMES.slice(6, 20).map((n) => friend(n))],
    rooms: [{ id: '1A', decor: { lantai: 'lampion', dinding: 'lampion', pojok: 'garuk', atap: 'tikar' } }],
    queue: [{ id: 1, type: 'siam', trait: 'mager', name: 'Mochi' }],
  }, NOW);
  assert.deepEqual(s.owned, ['tikar', 'lampion']);
  assert.deepEqual(s.rooms[0].decor, { lantai: null, dinding: 'lampion', pojok: null }, 'salah slot dan belum dibeli dilepas');
  assert.equal(s.regulars.length, E.MAX_REGULARS);
  assert.deepEqual(s.regulars.slice(0, 2).map((r) => [r.name, r.visits]), [['Mochi', 0], ['Tahu', 0]]);
  assert.notEqual(s.queue[0].name, 'Mochi', 'tamu lain tidak boleh menyamar jadi langganan');
});

test('kartu Hias kamar tidak menempel pada kartu lantai 2, Dapur, dan Staf', () => {
  const s = E.newState(0);
  E.skipGuide(s);
  Object.assign(s, { hearts: 14, coins: 1000, seen: { buku: true, jenis: true, lantai2: true }, nextEvent: 1e9, nextGuest: 1e9, queue: [] });
  assert.ok(E.buildFloor(s).ok);
  const shown = [];
  for (let t = 1; t <= 200; t++) {
    if (t === 100) { assert.equal(E.bookTarget(s, 'hias'), null); assert.ok(E.hireStaff(s, 'perawat').ok); }
    E.tick(s, 1, calm);
    const l = E.nextLesson(s);
    if (l) { shown.push([l.id, t]); E.learn(s, l.id); }
  }
  assert.deepEqual(shown.map((x) => x[0]), ['dapur', 'staf', 'hias']);
  assert.ok(shown[0][1] >= E.TIP_GAP && shown[1][1] - shown[0][1] >= E.TIP_GAP);
  assert.ok(shown[2][1] - 100 >= 35, 'stafnya sempat bekerja dulu');
});

test('misi baru dan bab buku mengantar ke tempatnya', () => {
  const at = (s, go) => { s.mission = E.MISSIONS.findIndex((m) => m.go === go); return E.missionTarget(s); };
  assert.deepEqual(at(hotel(2), 'hias'), { kind: 'sheet', sheet: 'staf', row: 'perawat' });
  const s = hotel(3);
  assert.equal(at(s, 'hias').kind, 'room');
  assert.equal(at(hotel(1), 'hias').row, 'floor');
  assert.equal(E.bookTarget(s, 'langganan'), null);
  assert.equal(E.bookTarget(hotel(1), 'hias'), null);
  assert.equal(E.bookTarget(s, 'hias').kind, 'room');
  s.regulars = [friend('Mochi', { visits: 4 })];
  assert.deepEqual(at(s, 'akrab'), { kind: 'sheet', sheet: 'album', id: 'langganan', row: 'Mochi' });
  assert.equal(E.currentMission(s).done, true);
  s.queue = [guestOf('mager')];
  assert.equal(at(s, 'akrab').guestId, 999);
  checkIn(s, '1A').cat.needs.main = 5;
  assert.deepEqual([at(s, 'akrab').kind, at(s, 'akrab').need], ['care', 'main']);
  s.mission = E.MISSIONS.findIndex((m) => m.go === 'hias');
  assert.equal(E.currentMission(s).done, false);
  E.placeDecor(s, '1B', 'tikar');
  assert.equal(E.currentMission(s).done, true);
});

test('kode pindahan: bolak-balik utuh, kode rusak ditolak tanpa error', () => {
  const s = hotel(3);
  s.guide = null;
  Object.assign(s.stats, { earned: s.coins, served: 1000 });
  const back = E.fromCode('  ' + E.toCode(s, NOW).replace(/(.{40})/g, '$1\n') + ' ', NOW);
  assert.equal(back.floors, 3);
  assert.equal(back.coins, s.coins);
  assert.deepEqual(E.toSave(back, NOW), E.toSave(E.restore(E.toSave(s, NOW), NOW), NOW));
  for (const bad of ['', null, 'halo', 'MEONG1.', 'MEONG1.@@@', E.toCode(s, NOW).slice(0, 60)]) assert.equal(E.fromCode(bad, NOW), null);
});

// ---------------------------------------------------------------- Waktu

test('jam hotel: buka jam 7 pagi, satu hari 6 menit main, tengah malam ganti hari', () => {
  const at = (t) => E.clock({ t });
  const hour = E.DAY_LENGTH / 24;
  assert.equal(E.DAY_LENGTH, 360);
  assert.deepEqual(at(0), { day: 1, hour: 7, minute: 0, phase: 'pagi', name: 'Pagi' });
  assert.deepEqual([3.9, 4, 7.9, 8, 11.4, 11.5, 21.9, 22].map((h) => at(h * hour).phase),
    ['pagi', 'siang', 'siang', 'sore', 'sore', 'malam', 'malam', 'pagi']);
  assert.deepEqual([at(16.9 * hour).day, at(17 * hour).day, at(17 * hour).hour], [1, 2, 0]);
  assert.equal(at(E.DAY_LENGTH * 9).day, 10);
  for (let t = 0; t < 720; t += 0.7) assert.ok(at(t).minute % 10 === 0 && at(t).minute < 60);
});

test('jam hotel sama setelah disimpan dan dimuat, dan tidak maju saat ditinggal', () => {
  const s = hotel(2, { t: 1234 });
  const back = E.restore(JSON.stringify(E.toSave(s, NOW)), NOW + 3600e3);
  E.applyOffline(back, NOW + 3600e3);
  assert.deepEqual(E.clock(back), E.clock(s));
});

test('kucing malam lebih sering datang saat malam, yang lain tetap datang', () => {
  const visits = (t) => {
    const s = hotel(5, { t, secretDay: 1e9 });
    E.CATS.forEach((c) => { s.album[c.id] = 1; });
    const rng = E.makeRng(3);
    const seen = [];
    for (let i = 0; i < 3000; i++) {
      s.t = t; s.queue = []; s.nextGuest = 0;
      E.tick(s, 0.25, rng).forEach((e) => { if (e.type === 'guest') seen.push(e.guest.type); });
    }
    return { share: seen.filter((id) => E.catType(id).night).length / seen.length, kinds: new Set(seen).size };
  };
  const day = visits(0);
  const night = visits(E.DAY_LENGTH / 2);
  assert.ok(night.share > day.share * 1.5, day.share + ' -> ' + night.share);
  assert.equal(night.kinds, E.CATS.length);
});

test('petunjuk misi selalu ada, juga saat album sudah lengkap', () => {
  for (let mission = 0; mission <= E.MISSIONS.length; mission++) {
    const s = hotel(5, { mission });
    E.CATS.forEach((c) => { s.album[c.id] = 1; });
    assert.ok(E.missionTarget(s).kind, 'misi ' + mission);
  }
});

// ---------------------------------------------------------------- Kucing misterius dan cerita

const Stories = require('../js/stories.js');
const HOUR = E.DAY_LENGTH / 24;
/** Detik bermain pada hari ke-n (mulai 0) jam sekian. */
const at = (day, hour) => day * E.DAY_LENGTH + ((hour - 7 + 24) % 24) * HOUR;
/** Waktu tengah-tengah jam datang seekor kucing misterius. */
const middle = (c) => (c.from < c.to ? (c.from + c.to) / 2 : ((c.from + c.to + 24) / 2) % 24);
/** Membuka lobi sekali pada waktu itu, lalu mengembalikan tamu yang datang. */
function nextArrival(s, t, rng = E.makeRng(1)) {
  s.t = t; s.queue = []; s.nextGuest = 0;
  const event = E.tick(s, 0.25, rng).find((e) => e.type === 'guest');
  s.nextGuest = 1e9;
  return event.guest;
}
/** Menginapkan tamu di antrean lalu memulangkannya dengan mood tertentu. */
function stayOver(s, guest, mood) {
  assert.ok(E.accept(s, guest.id, '1A').ok);
  const { cat } = E.getRoom(s, '1A');
  cat.mood = mood;
  cat.left = 0.01;
  return E.tick(s, 0.02, calm);
}
/** Hotel yang sudah mengenal n kucing misterius pertama. */
const knowing = (n, extra) => {
  const s = hotel(3, extra);
  E.SECRETS.slice(0, n).forEach((c) => { s.secrets[c.id] = E.SECRET.visits; });
  return s;
};

test('misterius: mulai lantai 3, hanya pada jamnya, sekali sehari, tidak saat panduan', () => {
  E.SECRETS.forEach((c, i) => {
    const s = knowing(i);
    const strangers = (hour) => { const x = knowing(i); return E.isHidden(x, nextArrival(x, at(0, hour)).type); };
    assert.equal(strangers(middle(c)), true, c.id);
    assert.equal(strangers(c.from + 0.1), true, c.id + ' awal jam');
    assert.equal(strangers((c.from + 23.5) % 24), false, c.id + ' sebelum jamnya');
    assert.equal(strangers(c.to + 0.1), false, c.id + ' setelah jamnya');
    const guest = nextArrival(s, at(0, middle(c)));
    assert.deepEqual([guest.type, guest.name, guest.trait], [c.id, '???', c.trait]);
    assert.notEqual(nextArrival(s, at(0, middle(c)) + 1).type, c.id, 'sekali sehari');
    assert.equal(nextArrival(s, at(1, middle(c))).type, c.id, 'besok datang lagi');
  });
  const night = at(0, 23);
  assert.notEqual(nextArrival(hotel(2), night).type, 'kunang');
  assert.notEqual(nextArrival(hotel(3, { guide: 'misi' }), night).type, 'kunang');
  // Satu malam tetap satu hari walau melewati tengah malam.
  const s = knowing(3);
  assert.equal(nextArrival(s, at(0, 23)).type, 'hantu');
  assert.notEqual(nextArrival(s, at(0, 1)).type, 'hantu');
});

test('misterius: tiga kali bahagia membuka identitas, satu petunjuk tiap kali, tanpa hukuman', () => {
  const s = hotel(3);
  const visit = (day, mood) => stayOver(s, nextArrival(s, at(day, 20)), mood).filter((e) => ['clue', 'reveal', 'regular', 'bond', 'unlock'].includes(e.type));
  const album = JSON.stringify(s.album);
  assert.deepEqual(visit(0, 90), [{ type: 'clue', id: 'kunang', n: 1 }]);
  assert.deepEqual(visit(1, 40), [], 'kurang bahagia tidak memberi petunjuk');
  assert.equal(s.secrets.kunang, 1, 'dan tidak mengurangi yang sudah ada');
  assert.deepEqual(visit(2, 90), [{ type: 'clue', id: 'kunang', n: 2 }]);
  assert.equal(E.friendOf(s, 'Kunang'), null);
  const [e] = visit(3, 90);
  assert.deepEqual([e.type, e.id, e.regular.name, e.regular.visits], ['reveal', 'kunang', 'Kunang', 0]);
  assert.equal(E.isHidden(s, 'kunang'), false);
  assert.equal(E.nextSecret(s).id, 'kardus', 'giliran berikutnya');
  assert.equal(JSON.stringify(s.album), album, 'album jenis tidak tercampur');
  assert.equal(s.regulars.length, 0, 'tidak memakai jatah langganan');
  // Ditolak atau ditinggal bosan juga tidak apa-apa.
  const guest = nextArrival(s, at(4, 12));
  assert.ok(E.reject(s, guest.id).ok);
  assert.equal(nextArrival(s, at(5, 12)).type, 'kardus');
});

test('misterius: setelah dikenal jadi langganan istimewa yang datang pada jamnya', () => {
  const s = knowing(4, { t: at(2, 20) });
  assert.equal(E.nextSecret(s), null);
  const rng = E.makeRng(4);
  const met = (hour) => new Set(Array.from({ length: 200 }, () => nextArrival(s, at(3, hour), rng).name));
  const night = met(20);
  assert.ok(night.has('Kunang') && !night.has('Kapten Kardus') && !night.has('???'));
  const noon = met(12);
  assert.ok(noon.has('Kapten Kardus') && !noon.has('Kunang'));
  // Keakrabannya naik lewat jalur yang sama, dan bayarannya ikut naik.
  const plain = Array.from({ length: 200 }, (_, i) => i + 5).find((d) => !E.themeOn(d + 1) && E.seasonOn(d + 1) === 'kemarau');
  const levels = [];
  for (let i = 0; i < 12; i++) {
    s.t = at(plain, 20);
    s.queue = [{ id: s.nextId++, type: 'kunang', trait: 'mager', name: 'Kunang', patience: 50, maxPatience: 50 }];
    if (i === 0) assert.equal(E.guestPay(s, s.queue[0]), Math.round(E.basePay(s.queue[0]) * 1.05));
    stayOver(s, s.queue[0], 95).forEach((e) => { if (e.type === 'bond') levels.push([i + 1, e.level, e.told]); });
  }
  assert.deepEqual(levels, E.BONDS.slice(1).map((b, i) => [b.visits, i + 2, false]));
  assert.equal(E.releaseRegular(s, 'Kunang').ok, false, 'tidak bisa dilepas');
});

test('misterius: simpan dan muat utuh, data rusak dibersihkan, simpanan lama tetap terbuka', () => {
  const s = knowing(1, { t: at(1, 12) });
  s.secrets.kardus = 2;
  nextArrival(s, at(1, 12));
  const load = (data) => E.restore(JSON.stringify(data), NOW);
  const saved = E.toSave(s, NOW);
  const back = load(saved);
  assert.deepEqual([back.secrets, back.secretDay, back.queue[0].name, back.queue[0].type], [s.secrets, 2, '???', 'kardus']);
  const guest = (type, id) => ({ id, type, trait: 'barbar', name: 'Mochi', patience: 9, maxPatience: 50 });
  // Kembar, yang belum giliran, dan nama palsu.
  const odd = load({ ...saved, queue: [guest('kardus', 5), guest('kardus', 6), guest('hantu', 7)], regulars: [{ ...guest('kunang', 1), visits: 9 }] });
  assert.deepEqual(odd.queue.map((g) => [g.type, g.name, g.trait]), [['kardus', '???', 'rakus']]);
  assert.deepEqual(odd.regulars, []);
  const met = load({ ...saved, queue: [guest('kunang', 5)] });
  assert.equal(met.queue[0].name, 'Kunang');
  // Yang berikutnya tidak mungkin terbuka sebelum yang ini.
  assert.deepEqual(load({ ...saved, secrets: { kunang: 1, kardus: 9, payung: 'x', hantu: -3 } }).secrets, { kunang: 1, kardus: 0, payung: 0, hantu: 0 });
  [null, 7, 'x', [], { kunang: NaN }, { __proto__: { kunang: 9 } }].forEach((secrets) => {
    const x = load({ ...saved, secrets, secretDay: 1e300, queue: [] });
    assert.deepEqual(x.secrets, { kunang: 0, kardus: 0, payung: 0, hantu: 0 });
    assert.ok(x.secretDay <= 2, 'tidak terkunci selamanya');
  });
  const old = { ...saved, queue: [] };
  delete old.secrets; delete old.secretDay;
  assert.equal(nextArrival(load(old), at(2, 20)).type, 'kunang');
});

test('cerita: tidak diulang kalau langganan sejenis sudah menceritakannya', () => {
  const s = hotel(2);
  s.regulars = [friend('Mochi', { visits: 1 }), friend('Cimol', { visits: 1 })];
  const told = ['Mochi', 'Cimol'].map((name) => {
    s.queue = [{ ...guestOf('mager'), id: s.nextId++, name }];
    return stayOver(s, s.queue[0], 95).find((e) => e.type === 'bond').told;
  });
  assert.deepEqual(told, [false, true]);
});

test('cerita: lengkap untuk semua kucing, pendek, dan judulnya tidak kembar', () => {
  const all = E.ALL_CATS.concat(E.SECRETS).map((c) => c.id);
  assert.deepEqual(Object.keys(Stories.tales).sort(), all.slice().sort());
  const titles = [];
  all.forEach((id) => {
    assert.equal(Stories.tales[id].length, E.BONDS.length - 1, id);
    Stories.tales[id].forEach(({ title, text }) => {
      titles.push(title);
      const words = text.split(' ').length;
      assert.ok(words >= 8 && words <= 32, `${title}: ${words} kata`);
      assert.ok(!/[<>&"]/.test(title + text), title);
    });
  });
  assert.equal(new Set(titles).size, titles.length);
  E.SECRETS.forEach((c) => {
    assert.equal(Stories.clues[c.id].length, E.SECRET.visits, c.id);
    assert.ok(Stories.reveals[c.id] && E.getDecor(c.like) && E.TRAITS[c.trait], c.id);
    Stories.clues[c.id].forEach((text) => assert.ok(!text.toLowerCase().includes(c.name.toLowerCase()), 'petunjuk tidak menyebut nama'));
  });
});

// ---------------------------------------------------------------- Tema hari

/** Awal hari yang bertema id, untuk hotel lantai 2 ke atas. */
const dayOf = (id) => Array.from({ length: 200 }, (_, i) => i + 2).find((d) => E.themeOn(d) === id && E.seasonOn(d) === 'kemarau');
const themed = (id, floors = 3) => hotel(floors, { t: (dayOf(id) - 1) * E.DAY_LENGTH + 1, greeted: 1e9, secretDay: 1e9 });

test('tema hari: semua muncul tiap 6 hari, tidak pernah berulang berurutan', () => {
  const days = Array.from({ length: 2000 }, (_, i) => E.themeOn(i + 1));
  assert.equal(days[0], null);
  assert.ok(days[1], 'hari kedua langsung bertema');
  days.forEach((id, i) => assert.ok(!id || id !== days[i + 1], 'hari ' + (i + 1)));
  for (let d = 1; d + 6 <= 2000; d += 6) assert.equal(new Set(days.slice(d, d + 6)).size, 6);
  assert.ok(E.themeOn(3e9) !== undefined, 'hotel yang sangat tua tidak macet');
});

test('tema hari: kartu pagi sekali sehari, tidak saat panduan atau di lantai 1', () => {
  const s = themed('hujan');
  s.greeted = 0;
  assert.deepEqual(E.morning(s), { theme: 'hujan', season: 'kemarau' });
  E.greet(s);
  assert.equal(E.morning(s), null);
  const back = E.restore(JSON.stringify(E.toSave(s, NOW)), NOW);
  assert.equal(E.morning(back), null, 'diingat setelah dimuat');
  assert.ok(E.morning(E.restore({ ...E.toSave(s, NOW), greeted: 1e300 }, NOW)) === null);
  assert.equal(E.themeId({ ...s, guide: 'misi' }), null);
  assert.equal(E.themeId({ ...s, floors: 1 }), null);
});

test('tema hari: tiap tema punya efek nyata', () => {
  const plain = hotel(3);
  const rate = (s, need) => { const room = checkIn(s, '1A'); const r = E.decayRate(s, room, need); room.cat = null; return r; };
  const pay = (s, type) => E.guestPay(s, { type, trait: 'mager', name: 'Mochi' });
  assert.ok(rate(themed('hujan'), 'bersih') > rate(plain, 'bersih') && pay(themed('hujan'), 'oren') > pay(plain, 'oren'));
  assert.ok(rate(themed('purnama'), 'main') > rate(plain, 'main') && pay(themed('purnama'), 'kecap') > pay(plain, 'kecap'));
  assert.equal(pay(themed('purnama'), 'oren'), pay(plain, 'oren'));
  E.NEEDS.forEach((n) => assert.ok(rate(themed('malas'), n) < rate(plain, n)));
  const arrivals = (s) => { s.nextGuest = 5; E.tick(s, 1, calm); return 5 - s.nextGuest; };
  assert.ok(arrivals(themed('pasar')) > arrivals(plain) * 1.4);
  const sultans = (s) => { const rng = E.makeRng(2); const t0 = s.t; let n = 0; for (let i = 0; i < 1000; i++) { s.t = t0; s.queue = []; s.nextGuest = 0; E.tick(s, 0.25, rng); n += s.queue[0].trait === 'sultan'; } return n; };
  assert.ok(sultans(themed('gajian')) > sultans(hotel(3, { t: 100 })) * 1.8);
});

// ---------------------------------------------------------------- Stiker dan buku tamu

const award = (s) => E.tick(s, 0.01, calm).filter((e) => e.type === 'sticker').map((e) => e.id);

test('stiker: 24, bisa didapat, sekali saja, dan membuka hiasan', () => {
  assert.equal(E.STICKERS.length, E.ORNAMENTS[E.ORNAMENTS.length - 1].at);
  assert.equal(new Set(E.STICKERS.map((x) => x.id)).size, E.STICKERS.length);
  const fill = (s, n, extra) => s.rooms.slice(0, n).forEach((r) => Object.assign(checkIn(s, r.id).cat, extra));
  const set = (floors, change) => { const s = hotel(floors, { tipAge: 100, greeted: 1e9 }); change(s); return s; };
  const day = (id, change) => { const s = themed(id, 5); s.tipAge = 100; s.today.day = E.shiftDay(s); change(s); return s; };
  const scenes = {
    pertama: set(2, (s) => { s.stats.served = 1; }), rajin: set(2, (s) => { s.stats.cared = 50; }), seratus: set(2, (s) => { s.stats.served = 100; }),
    begadang: set(2, (s) => { s.today.night = 10; }), raja: set(2, (s) => { s.rooms[0].level = E.MAX_ROOM_LEVEL; }), puncak: set(5, () => {}),
    dekor: set(3, (s) => { s.owned = E.DECOR.slice(0, 5).map((d) => d.id); }), kolektor: set(2, (s) => { E.CATS.forEach((c) => { s.album[c.id] = 1; }); }),
    geng: set(2, (s) => { s.regulars = ['Mochi', 'Cimol', 'Bakso'].map((n) => friend(n, { visits: 4 })); }), jiwa: set(2, (s) => { s.regulars = [friend('Mochi', { visits: 12 })]; }),
    detektif: set(3, (s) => { s.secrets.kunang = 3; }), terang: set(3, (s) => { E.SECRETS.forEach((c) => { s.secrets[c.id] = 3; }); }),
    payung: day('hujan', (s) => { s.today.served = 8; s.today.happy = 8; }), pasar: day('pasar', (s) => { s.today.served = 25; }),
    lolong: day('purnama', (s) => fill(s, 3, { type: 'kecap' })), rebahan: day('malas', (s) => fill(s, 6, {})), sultan: day('gajian', (s) => fill(s, 3, { trait: 'sultan' })),
    kinclong: set(2, (s) => { s.today.inspect = 95; }), rusak: set(3, (s) => { s.rooms.slice(0, 3).forEach((r) => { r.broken = true; }); }),
    comblang: set(2, (s) => { s.today.pair = 1; }), tolak: set(2, (s) => { for (let i = 0; i < 10; i++) { s.queue = [guestOf('mager')]; E.reject(s, 999); } }),
    dompet: set(3, (s) => { s.coins = 4; }), kembar: set(2, (s) => fill(s, 4, {})), ngambek: set(2, (s) => { s.today.sad = 1; }),
  };
  assert.deepEqual(Object.keys(scenes).sort(), E.STICKERS.map((x) => x.id).sort());
  Object.entries(scenes).forEach(([id, s]) => {
    const got = award(s);
    assert.ok(got.includes(id), id + ' tidak didapat');
    assert.ok(!award(s).includes(id), id + ' dua kali');
    assert.equal(E.restore(JSON.stringify(E.toSave(s, NOW)), NOW).stickers[id], true);
  });
  const blank = hotel(2, { tipAge: 100 });
  assert.deepEqual(award(blank), [], 'hotel baru tidak langsung mendapat apa pun');
  const s = hotel(2, { tipAge: 100 });
  E.STICKERS.slice(0, 5).forEach((x) => { s.stickers[x.id] = true; });
  assert.equal(E.ornaments(s).length, 0);
  s.today.sad = 1;
  assert.equal(E.tick(s, 0.01, calm).find((e) => e.type === 'sticker').ornament, 'bendera');
  assert.deepEqual(E.ornaments(s).map((o) => o.id), ['bendera']);
});

test('stiker: catatan harian mulai dari nol tiap pagi dan mencatat kejadian sungguhan', () => {
  const s = hotel(2);
  s.t = at(0, 20);
  const nervous = { ...guestOf('penakut'), id: 50 };
  checkIn(s, '1B', 'barbar');
  s.queue = [nervous];
  stayOver(s, nervous, 95);
  assert.deepEqual([s.today.served, s.today.happy, s.today.night, s.today.pair], [1, 1, 1, 1]);
  const back = E.restore(JSON.stringify(E.toSave(s, NOW)), NOW);
  assert.deepEqual(back.today, s.today);
  s.t = at(1, 7) - 0.01;
  E.tick(s, 0.1, calm);
  assert.deepEqual([s.today.day, s.today.served], [2, 0]);
});

test('stiker: simpanan lama langsung diberi yang pantas, data rusak dibersihkan', () => {
  const old = JSON.parse(JSON.stringify(E.toSave(hotel(5), NOW)));
  old.stats.served = 200;
  ['stickers', 'today', 'reviews', 'rating', 'greeted'].forEach((k) => delete old[k]);
  const s = E.restore(old, NOW);
  assert.deepEqual(Object.keys(s.stickers).sort(), ['pertama', 'puncak', 'seratus']);
  assert.deepEqual(award(s), []);
  [null, 3, [], { pertama: 1, __proto__: { raja: true }, asing: true }].forEach((stickers) => assert.deepEqual(E.restore({ ...old, stickers }, NOW).stickers, {}));
});

test('buku tamu: ulasan sesuai kejadian, dibatasi, dan rata-ratanya benar', () => {
  const s = hotel(3);
  const write = () => 0; // selalu menulis, selalu memilih topik pertama
  const leave = (mood, change = () => {}) => {
    const room = checkIn(s, '1A');
    room.cat.mood = mood; room.cat.left = 0.001;
    change(room);
    s.regulars = [];
    E.tick(s, 0.002, write);
    room.broken = false;
    return s.reviews[0];
  };
  assert.deepEqual([leave(95).stars, s.reviews[0].about], [5, 'bahagia']);
  assert.deepEqual([leave(60).stars, s.reviews[0].about], [4, 'lumayan']);
  assert.deepEqual([leave(10, (r) => { fillNeeds(r, 80); r.cat.needs.makan = 5; }).stars, s.reviews[0].about], [1, 'makan']);
  assert.equal(leave(40, (r) => { r.broken = true; }).about, 'rusak');
  assert.equal(E.rating(s), (5 + 4 + 1 + 2) / 4);
  for (let i = 0; i < 40; i++) leave(95);
  assert.equal(s.reviews.length, E.REVIEW.keep);
  assert.deepEqual(E.restore(JSON.stringify(E.toSave(s, NOW)), NOW).reviews, s.reviews);
  const odd = E.restore({ ...E.toSave(s, NOW), reviews: [null, 5, { ...s.reviews[0], name: '<b>' }, { ...s.reviews[0], about: '__proto__' }, { ...s.reviews[0], stars: 99 }], rating: { sum: 1e9, count: 3 } }, NOW);
  assert.deepEqual([odd.reviews.length, odd.reviews[0].stars, E.rating(odd)], [1, 5, 5]);
  assert.deepEqual(Object.keys(Stories.reviews).sort(), E.REVIEW_TOPICS.slice().sort());
  Object.values(Stories.reviews).flat().forEach((text) => assert.ok(text.length <= 100 && !/[<>&"]/.test(text), text));
});

// ---------------------------------------------------------------- Musim dan foto kenangan

test('musim: berganti tiap 5 hari, diumumkan sekali, efeknya nyata tapi kecil', () => {
  const ids = Object.keys(E.SEASONS);
  for (let d = 1; d <= 60; d++) assert.equal(E.seasonOn(d), ids[Math.floor((d - 1) / 5) % 4], 'hari ' + d);
  const s = hotel(3, { t: 0 });
  const news = [];
  for (let d = 1; d <= 21; d++) {
    s.t = (d - 1) * E.DAY_LENGTH + 1;
    const card = E.morning(s);
    if (card) { if (card.season) news.push([d, card.season]); E.greet(s); assert.equal(E.morning(s), null); }
  }
  assert.deepEqual(news, [[1, 'kemarau'], [6, 'hujan'], [11, 'lebaran'], [16, 'tahunbaru'], [21, 'kemarau']]);
  assert.equal(E.seasonId(hotel(1)), null);
  Object.values(E.SEASONS).forEach((x) => {
    const sizes = [x.pay, x.guests || 1, ...Object.values(x.speed)];
    assert.ok(sizes.some((n) => n !== 1) && sizes.every((n) => n >= 0.8 && n <= 1.2), x.name);
  });
});

test('foto: tiap momen bisa muncul, difoto sekali, dan hilang sendiri tanpa hukuman', () => {
  const put = (s, id, extra) => Object.assign(checkIn(s, id).cat, extra);
  const scenes = {
    mager: [hotel(2), (s) => put(s, '1A', {})], kenyang: [hotel(2), (s) => { put(s, '1A', { trait: 'rakus' }).needs.makan = 95; }],
    tersangka: [hotel(2), (s) => { put(s, '1A', { trait: 'barbar' }); s.rooms[0].broken = true; }],
    gemetar: [hotel(2), (s) => { put(s, '1A', { trait: 'penakut' }); put(s, '1B', { trait: 'barbar' }); }],
    jatuhmiskin: [hotel(2), (s) => put(s, '1A', { trait: 'sultan' })], kembar: [hotel(2), (s) => { put(s, '1A', {}); put(s, '1B', {}); }],
    sahabat: [hotel(2), (s) => { s.regulars = [friend('Mochi', { visits: 4 })]; put(s, '1A', { mood: 95 }); }],
    istimewa: [knowing(1), (s) => put(s, '1A', { type: 'kunang', name: 'Kunang' })],
    basah: [themed('hujan'), (s) => { put(s, '1A', {}).needs.bersih = 60; }],
    melolong: [themed('purnama'), (s) => { s.t += 13 * HOUR; put(s, '1A', {}); }],
    rebah: [themed('malas'), (s) => { put(s, '1A', {}); put(s, '1B', {}); }], tenar: [hotel(2), (s) => { put(s, '1A', {}); E.startEvent(s, 'viral', calm, []); }],
  };
  assert.deepEqual(Object.keys(scenes).sort(), E.MOMENTS.map((m) => m.id).sort());
  Object.entries(scenes).forEach(([id, [s, change]]) => {
    change(s);
    E.MOMENTS.forEach((m) => { if (m.id !== id) s.photos[m.id] = { type: 'oren', name: 'Mochi', floor: 1, level: 1, day: 1 }; });
    s.nextSnap = 0;
    assert.equal(E.tick(s, 0.1, calm).find((e) => e.type === 'snap').id, id);
    const hearts = s.hearts;
    assert.deepEqual([E.takePhoto(s).count, s.hearts - hearts, s.snap], [E.MOMENTS.length, E.SNAP.hearts, null]);
    assert.equal(E.takePhoto(s).ok, false);
    s.nextSnap = 0;
    E.tick(s, 0.1, calm);
    assert.equal(s.snap, null, 'semua sudah difoto');
    const back = E.restore(JSON.stringify(E.toSave(s, NOW)), NOW);
    assert.deepEqual(back.photos, s.photos);
  });
  const s = hotel(2);
  checkIn(s, '1A');
  s.nextSnap = 0;
  E.tick(s, 0.1, calm);
  const before = [s.coins, s.hearts, s.rooms[0].cat.mood > 0];
  E.tick(s, E.SNAP.time, calm);
  assert.deepEqual([s.snap, s.coins, s.hearts, s.rooms[0].cat.mood > 0], [null, ...before]);
  // Tamu yang masih misterius tidak ikut terfoto.
  const m = hotel(3);
  Object.assign(checkIn(m, '1A').cat, { type: 'kunang', name: '???' });
  m.nextSnap = 0;
  E.tick(m, 0.1, calm);
  assert.equal(m.snap, null);
  const odd = E.restore({ ...E.toSave(s, NOW), photos: { mager: { type: 'naga' }, kembar: { type: 'kunang' }, rebah: 5, asing: s.photos, tenar: { type: 'oren', name: 'Mochi', floor: 99, level: -1, day: 'x' } }, snap: { id: 'x' } }, NOW);
  assert.deepEqual([odd.photos, odd.snap], [{ tenar: { type: 'oren', name: 'Mochi', floor: 2, level: 1, day: 1 } }, null]);
});

// ---------------------------------------------------------------- Kartu pos

test('kartu pos: berangkat sendiri, pulang besok pagi, menunggu sampai dibuka, lalu dikoleksi', () => {
  const s = hotel(3, { t: at(2, 9), tripDay: 0, greeted: 1e9 });
  const rng = E.makeRng(1);
  const go = () => E.tick(s, 0.01, rng).find((e) => e.type === 'trip');
  assert.equal(go(), undefined, 'belum ada langganan');
  s.regulars = [friend('Mochi', { visits: 1 })];
  assert.equal(go(), undefined, 'belum akrab');
  s.regulars[0].visits = 2;
  checkIn(s, '1A'); // namanya Mochi, jadi dia sedang menginap
  assert.equal(go(), undefined, 'sedang di hotel');
  s.rooms[0].cat = null;
  assert.equal(go().name, 'Mochi');
  assert.equal(E.whereIs(s, 'Mochi').place, 'trip');
  for (let i = 0; i < 300; i++) assert.notEqual(nextArrival(s, at(2, 12), rng).name, 'Mochi', 'tidak menginap selama liburan');
  s.queue = [];
  assert.deepEqual(E.restore(JSON.stringify(E.toSave(s, NOW)), NOW).trip, s.trip);
  s.t = at(3, 7) + 1;
  assert.equal(E.tick(s, 0.01, rng).find((e) => e.type === 'mail').name, 'Mochi');
  s.t = at(9, 9);
  E.tick(s, 0.01, rng);
  assert.ok(s.mail && !s.trip, 'kartunya tetap menunggu, tidak ada yang berangkat lagi');
  assert.deepEqual(E.restore(JSON.stringify(E.toSave(s, NOW)), NOW).mail, s.mail);
  const [coins, hearts, id] = [s.coins, s.hearts, s.mail.id];
  const result = E.openMail(s);
  assert.deepEqual([result.id, result.count, s.coins > coins, s.hearts - hearts], [id, 1, true, E.TRIP.hearts]);
  assert.equal(E.openMail(s).ok, false);
  // Sampai lengkap tidak ada yang kembar, sesudahnya tetap dapat oleh-oleh.
  for (let d = 20; d < 20 + 2 * E.POSTCARDS.length; d += 2) {
    s.t = at(d, 9); E.tick(s, 0.01, rng); s.t = at(d + 1, 9); E.tick(s, 0.01, rng);
    assert.ok(E.openMail(s).ok);
  }
  assert.equal(Object.keys(s.cards).length, E.POSTCARDS.length);
  assert.deepEqual(E.restore(JSON.stringify(E.toSave(s, NOW)), NOW).cards, s.cards);
});

test('kartu pos: teks lengkap, lepas langganan membatalkan liburan, data rusak dibersihkan', () => {
  assert.deepEqual(Object.keys(Stories.postcards), E.POSTCARDS.map((c) => c.id));
  Object.values(Stories.postcards).forEach((text) => assert.ok(text.length <= 100 && !/[<>&"]/.test(text), text));
  const s = hotel(3, { t: at(2, 9), regulars: [friend('Mochi', { visits: 4 })], trip: { name: 'Mochi', type: 'oren', day: 3 } });
  const load = (extra) => E.restore({ ...E.toSave(s, NOW), ...extra }, NOW);
  [{ name: 'Mochi', type: 'kecap', day: 3 }, { name: 'Bakso', type: 'oren' }, { name: '???', type: 'kunang' }, 5, null].forEach((trip) => assert.equal(load({ trip }).trip, null));
  assert.equal(load({ trip: { ...s.trip, day: 1e300 } }).trip.day, 3, 'tidak pergi selamanya');
  [{ id: 'mars1', name: 'Mochi', type: 'oren' }, { id: 'pantai1', name: '<b>', type: 'oren' }, 'x'].forEach((mail) => assert.equal(load({ trip: null, mail }).mail, null));
  assert.deepEqual(load({ cards: { pantai1: { name: 'Mochi', type: 'oren' }, pantai2: 7, asing: {} } }).cards, { pantai1: { name: 'Mochi', type: 'oren' } });
  E.releaseRegular(s, 'Mochi');
  assert.equal(s.trip, null);
});

test('tamu di lobi cukup sabar, dan lebih sabar lagi saat semua kamar penuh', () => {
  const lost = (full) => {
    const s = E.newState(0);
    s.guide = null;
    s.nextGuest = 60;
    s.queue = [{ ...guestOf('mager'), patience: 90, maxPatience: 90 }];
    s.rooms.forEach((r, i) => { r.cat = full ? { ...guestOf('mager'), id: 500 + i, needs: { makan: 100, bersih: 100, main: 100 }, mood: 100, stay: 500, left: 500 } : null; });
    E.tick(s, 1, () => 0.5);
    return 90 - s.queue[0].patience;
  };
  assert.ok(Math.abs(lost(false) - 1) < 1e-9);
  assert.ok(Math.abs(lost(true) - 1 / 3) < 1e-9);
  const s = E.newState(0);
  s.guide = null;
  s.queue = [];
  s.nextGuest = 0;
  E.tick(s, 0.2, () => 0.5);
  assert.ok(s.queue[0].maxPatience >= 90);
});

const reload = (s) => E.restore(JSON.stringify(E.toSave(s, NOW)), NOW);

test('kucing ketiduran: semua tempat bisa ditemukan, satu tap, dan bangun sendiri tanpa hukuman', () => {
  assert.deepEqual(Object.keys(Stories.napLines), E.NAPS.map((n) => n.id));
  Object.values(Stories.napLines).forEach((text) => assert.ok(text.length <= 100 && !/[<>&"]/.test(text), text));
  const rng = E.makeRng(3);
  const s = hotel(E.MAX_FLOORS);
  E.NAPS.forEach((_, i) => {
    s.event = null;
    s.nextNap = 0;
    const e = E.tick(s, 0.1, rng).find((x) => x.type === 'nap');
    assert.equal(E.NAPS.find((n) => n.id === e.id).floor, e.floor);
    assert.deepEqual(reload(s).naps, s.naps);
    const hearts = s.hearts;
    const r = E.tuckIn(s);
    assert.deepEqual([r.first, r.count, s.hearts - hearts], [true, i + 1, E.NAP.hearts], 'tempat baru didahulukan');
    assert.equal(E.tuckIn(s).ok, false, 'tap ganda tidak menambah hati');
    s.nap.left = 0.01;
    E.tick(s, 0.1, rng);
    assert.equal(s.nap, null);
  });
  s.nextNap = 0;
  E.tick(s, 0.1, rng);
  assert.equal(E.tuckIn(s).first, false);
  s.nap = { id: 'pot', type: 'oren', left: 0.01, warm: false };
  const { hearts, coins } = s;
  s.rooms.forEach((r) => { r.cat = null; });
  E.tick(s, 0.1, rng);
  assert.deepEqual([s.nap, s.hearts, s.coins], [null, hearts, coins], 'terlewat tidak apa-apa');
  const low = hotel(1);
  low.nextNap = 0;
  E.tick(low, 1, rng);
  assert.equal(low.nap, null, 'belum muncul di lantai 1');
});

test('kucing tetangga: sekali sehari, menetap setelah cukup disapa, lalu satu hadiah tiap pagi', () => {
  assert.equal(Stories.neighborLines.length, E.NEIGHBOR.friends);
  assert.equal(Stories.giftLines.length, E.NEIGHBOR.gifts);
  Stories.neighborLines.concat(Stories.giftLines).forEach((text) => assert.ok(text.length <= 100 && !/[<>&"]/.test(text), text));
  const s = hotel(1, { t: 60 });
  const seen = () => E.tick(s, 0.1, calm).some((e) => e.type === 'neighbor');
  assert.equal(seen(), false, 'hari pertama belum');
  assert.equal(E.greetNeighbor(s).ok, false);
  for (let day = 1; day <= E.NEIGHBOR.friends; day++) {
    s.t = day * E.DAY_LENGTH + E.NEIGHBOR.at + 1;
    assert.equal(seen(), true);
    assert.equal(seen(), false);
    assert.deepEqual(reload(s).neighbor, s.neighbor);
    const r = E.greetNeighbor(s);
    assert.deepEqual([r.met, r.home], [day, day === E.NEIGHBOR.friends]);
    if (!r.home) assert.equal(E.greetNeighbor(s).ok, false, 'tap ganda tidak dihitung');
    E.tick(s, E.NEIGHBOR.bye + 1, calm);
    assert.equal(s.neighbor.left, 0);
    assert.equal(seen(), false, 'sekali sehari');
  }
  assert.ok(E.neighborHome(s) && !E.giftReady(s));
  assert.deepEqual(E.greetNeighbor(s), { ok: true, purr: true });
  s.t += E.DAY_LENGTH;
  const coins = s.coins;
  assert.ok(E.giftReady(reload(s)));
  assert.equal(E.greetNeighbor(s).gift, 0);
  assert.ok(s.coins > coins);
  assert.deepEqual(E.greetNeighbor(s), { ok: true, purr: true });
});

test('kucing ketiduran dan tetangga: simpanan lama dan rusak tetap terbuka', () => {
  const raw = E.toSave(hotel(2), NOW);
  ['naps', 'nap', 'nextNap', 'neighbor'].forEach((k) => delete raw[k]);
  const old = E.restore(raw, NOW);
  assert.deepEqual([old.naps, old.nap, old.neighbor.met], [{}, null, 0]);
  const bad = E.restore({ ...raw, naps: { pot: { type: 'kunang' }, bak: { type: 'oren', day: 1 }, panci: { type: 'oren', day: 'x' }, constructor: 1 }, nap: { id: '<b>' }, neighbor: { met: 1e9, day: 1e9, left: 'a', gifts: -4 } }, NOW);
  assert.deepEqual(Object.keys(bad.naps), ['panci'], 'lantai 3 belum ada dan jenis rahasia ditolak');
  assert.deepEqual([bad.nap, bad.neighbor.met, bad.neighbor.gifts, bad.neighbor.left], [null, E.NEIGHBOR.friends, 0, 0]);
  assert.ok(bad.neighbor.day <= E.shiftDay(bad));
});

test('pesta: ditawarkan di hari tanpa tema, dua pilihan berbeda, dan hanya sehari', () => {
  const s = hotel(3, { greeted: 1e9 });
  const seen = new Set();
  let offers = 0;
  for (let day = 1; day <= 180; day++) {
    s.t = (day - 1) * E.DAY_LENGTH + 1;
    const offer = E.festOffer(s);
    assert.equal(Boolean(offer), day >= E.FEST.from && !E.themeOn(day), 'hari ' + day);
    if (!offer) continue;
    offers++;
    assert.ok(offer.length === 2 && offer[0] !== offer[1] && offer.every((id) => E.FESTS[id]));
    offer.forEach((id) => seen.add(id));
    const other = Object.keys(E.FESTS).find((id) => !offer.includes(id));
    assert.equal(E.throwFest(s, other).ok, false, 'hanya yang ditawarkan');
    assert.ok(E.throwFest(s, offers % 5 ? offer[offers % 2] : null).ok);
    assert.equal(E.festOffer(s), null, 'sekali saja');
    assert.deepEqual(reload(s).fest, s.fest);
    s.t += E.DAY_LENGTH;
    assert.equal(E.festId(s), null, 'besok sudah selesai');
    assert.deepEqual(reload(s).fest, { day: 0, id: null });
  }
  assert.equal(seen.size, Object.keys(E.FESTS).length);
  assert.equal(E.festOffer(hotel(2, { t: s.t })), null);
});

test('pesta: tidak ada pilihan yang merugikan', () => {
  const day = Array.from({ length: 12 }, (_, i) => i + E.FEST.from).find((d) => !E.themeOn(d));
  const make = (id) => { const s = hotel(3, { t: (day - 1) * E.DAY_LENGTH + 1, greeted: 1e9 }); s.fest = { day, id }; return s; };
  const plain = make(null);
  Object.keys(E.FESTS).forEach((id) => {
    const s = make(id);
    const room = checkIn(s, '1A');
    const base = checkIn(plain, '1A');
    room.cat.mood = base.cat.mood = 95;
    assert.ok(E.payout(s, room) >= E.payout(plain, base), id);
    room.cat.needs.makan = base.cat.needs.makan = 20;
    assert.ok(E.care(s, '1A', 'makan').tip >= E.care(plain, '1A', 'makan').tip);
    room.cat.left = base.cat.left = 0.01;
    const [h1, h2] = [s, plain].map((x) => E.tick(x, 0.02, calm).find((e) => e.type === 'checkout').hearts);
    assert.equal(h1 - h2, E.FESTS[id].hearts || 0);
    plain.rooms.forEach((r) => { r.cat = null; });
  });
});

test('drama: tiga adegan berjarak, menunggu dibaca, ditutup satu pilihan, lalu masuk album', () => {
  const s = hotel(3, { t: at(3, 9), greeted: 1e9, tripDay: 1e9 });
  const rng = E.makeRng(5);
  const news = () => E.tick(s, 0.01, rng).find((e) => e.type === 'drama');
  s.regulars = [friend('Mochi', { visits: 2 })];
  assert.equal(news(), undefined, 'perlu dua langganan');
  s.regulars.push(friend('Cimol', { visits: 1 }));
  assert.equal(news(), undefined, 'keduanya harus akrab');
  s.regulars[1].visits = 2;
  E.DRAMAS.forEach((_, i) => {
    for (let step = 1; step <= E.DRAMA.scenes; step++) {
      const e = news();
      assert.equal(e.step, step);
      assert.equal(news(), undefined);
      assert.notEqual(s.drama.a.name, s.drama.b.name);
      assert.deepEqual(reload(s).drama, s.drama);
      if (step < E.DRAMA.scenes) assert.equal(E.endDrama(s, 0).ok, false, 'belum adegan terakhir');
      const r = E.readDrama(s);
      assert.deepEqual([r.step, r.last], [step, step === E.DRAMA.scenes]);
      s.t += E.DAY_LENGTH;
      assert.equal(news(), undefined, 'ada jeda');
      s.t += E.DAY_LENGTH;
    }
    assert.ok(s.drama.ready, 'adegan terakhir menunggu pilihan');
    assert.equal(E.endDrama(s, 7).ok, false);
    const hearts = s.hearts;
    const end = E.endDrama(s, i % 2);
    assert.deepEqual([end.count, s.hearts - hearts, s.drama], [i + 1, E.DRAMA.hearts, null], 'cerita baru didahulukan');
    assert.equal(E.endDrama(s, 0).ok, false);
    assert.deepEqual(reload(s).dramas, s.dramas);
    s.t += E.DRAMA.every * E.DAY_LENGTH;
  });
  assert.ok(news(), 'cerita lama boleh terulang dengan pemeran lain');
});

test('drama dan pesta: teks lengkap, data rusak dibersihkan', () => {
  assert.deepEqual(Object.keys(Stories.dramas).sort(), E.DRAMAS.map((d) => d.id).sort());
  Object.values(Stories.dramas).forEach((d) => {
    assert.deepEqual([d.scenes.length, d.choices.length, d.ends.length], [E.DRAMA.scenes, 2, 2]);
    d.scenes.concat(d.ends).forEach((text) => assert.ok(text.length <= 110 && !/[<>&"]/.test(text), text));
    d.choices.forEach((text) => assert.ok(text.length <= 24, text));
    assert.ok(!/[{}]/.test(Stories.dramaLine(d.scenes.concat(d.ends, d.choices).join(' '), 'Mochi', 'Cimol')));
  });
  const raw = E.toSave(hotel(3, { t: at(3, 9) }), NOW);
  const who = { name: 'Mochi', type: 'oren' };
  const bad = E.restore({ ...raw, fest: { day: 4, id: 'constructor' }, drama: { id: 'ikan', a: who, b: { name: '<b>', type: 'oren' } }, dramas: { ikan: { a: who, b: who, end: 9 }, surat: 5, __x: 1 }, dramaDay: 1e9 }, NOW);
  assert.deepEqual([bad.fest.id, bad.drama, Object.keys(bad.dramas), bad.dramas.ikan.end], [null, null, ['ikan'], 0]);
  assert.ok(bad.dramaDay <= E.shiftDay(bad));
});

// ---------------------------------------------------------------- Kotak kejutan dan cat dinding

test('kotak kejutan: satu tiap hari, tidak hangus, kotak pertama berisi barang', () => {
  assert.equal(E.boxReady(hotel(2)), false, 'menunggu sampai Hias kamar terbuka');
  const s = hotel(3, { t: at(4, 9) });
  assert.ok(E.boxReady(s));
  const { coins, hearts } = s;
  const first = E.openBox(s, () => 0.99);
  assert.notEqual(first.kind, 'coin');
  assert.deepEqual([s.coins - coins, s.hearts - hearts], [first.coins, E.BOX.hearts]);
  assert.ok(first.coins > 0);
  assert.equal(E.openBox(s, () => 0).ok, false, 'sekali sehari');
  assert.equal(E.boxReady(E.restore(E.toSave(s, NOW), NOW)), false, 'memuat ulang tidak memberi kotak baru');
  s.t += 5 * E.DAY_LENGTH;
  assert.ok(E.openBox(s, () => 0.99).ok);
  assert.equal(E.boxReady(s), false, 'kotak tidak menumpuk');
});

test('kotak kejutan: barang tidak pernah kembar dan semuanya bisa terkumpul walau selalu sial', () => {
  const s = hotel(3, { t: at(1, 9) });
  const total = E.boxPool(s).length;
  const got = [];
  for (let i = 0; i < total * E.BOX.dry; i++) {
    const r = E.openBox(s, () => 0.99);
    assert.ok(r.coins > 0);
    if (r.id) got.push(r.id);
    s.t += E.DAY_LENGTH;
  }
  assert.deepEqual([got.length, new Set(got).size, E.boxPool(s).length], [total, total, 0]);
  const last = E.openBox(s, () => 0);
  assert.deepEqual([last.ok, last.kind], [true, 'coin'], 'tetap berisi koin setelah semuanya terkumpul');
});

test('cat dinding: beli sekali, tidak mengubah mood, yang langka hanya dari kotak', () => {
  const s = hotel(3);
  const [a, b] = s.rooms;
  const p = E.PAINTS[0];
  const coins = s.coins;
  assert.deepEqual([E.paintRoom(s, a.id, p.id).bought, E.paintRoom(s, b.id, p.id).bought, coins - s.coins], [true, false, p.cost]);
  assert.equal(E.decorMood(a, 'oren'), 0);
  assert.equal(E.roomDecor(a).length, 0);
  assert.equal(E.paintRoom(s, a.id, p.id).ok, false);
  assert.ok(E.paintRoom(s, a.id, null).ok);
  assert.equal(a.paint, null);
  const rare = E.PAINTS.find((x) => x.box);
  assert.equal(E.paintRoom(s, a.id, rare.id).reason, E.BOX_ONLY);
  assert.equal(E.placeDecor(s, a.id, E.DECOR.find((d) => d.box).id).reason, E.BOX_ONLY);
  assert.equal(E.paintRoom(s, a.id, 'emas').ok, false);
  s.coins = 0;
  assert.equal(E.paintRoom(s, a.id, E.PAINTS[1].id).ok, false);
  assert.deepEqual([s.coins, s.paints], [0, [p.id]]);
});

test('kotak dan cat: simpanan lama dan rusak tetap terbuka', () => {
  const s = hotel(3, { t: at(4, 9) });
  E.paintRoom(s, '1A', 'sakura');
  E.openBox(s, () => 0);
  const raw = E.toSave(s, NOW);
  const back = E.restore(raw, NOW);
  assert.deepEqual([back.paints.sort(), back.box, back.rooms[0].paint, back.owned], [s.paints.sort(), s.box, 'sakura', s.owned]);
  const old = JSON.parse(JSON.stringify(raw));
  delete old.paints; delete old.box; old.rooms.forEach((r) => delete r.paint);
  const o = E.restore(old, NOW);
  assert.deepEqual([o.paints, o.rooms[0].paint, E.boxReady(o)], [[], null, true]);
  [null, 5, 'x', [], { day: 1e300, n: -4, dry: 'a' }].forEach((junk) => {
    const x = E.restore({ ...raw, box: junk, paints: junk, rooms: raw.rooms.map((r) => ({ ...r, paint: 'constructor' })) }, NOW);
    assert.deepEqual([x.paints, x.rooms[0].paint], [[], null]);
    assert.ok(x.box.day <= E.shiftDay(x) && x.box.n >= 0);
    x.t += E.DAY_LENGTH;
    assert.ok(E.openBox(x, () => 0.5).ok);
  });
});

// ---------------------------------------------------------------- Cabang Pantai

/** Hotel lima lantai yang sudah berpindah ke Cabang Pantai. */
function seaside(extra = {}) {
  const s = hotel(5, extra);
  assert.ok(hop(s).ok);
  s.nextGuest = 1e9;
  s.nextWave = 1e9;
  return s;
}

test('pantai: terbuka setelah lima lantai, dan kunjungan pertama membuka hotelnya', () => {
  const small = hotel(4);
  assert.equal(E.branchOpen(small, 'pantai'), false);
  const before = small.coins;
  assert.match(hop(small).reason, /5 lantai/);
  assert.equal(small.coins, before, 'yang ditolak tidak membayar');
  assert.equal(small.place, 'kota');
  const s = hotel(5);
  const coins = s.coins;
  const r = hop(s);
  assert.deepEqual([r.ok, r.first, r.place, r.coins], [true, true, 'pantai', 0]);
  assert.equal(s.coins, coins - E.BRANCHES.pantai.cost, 'dibayar koin');
  assert.equal(s.hearts, 5000, 'hati tidak dipotong');
  assert.deepEqual([s.floors, s.rooms.length, s.rooms[0].place], [1, 2, 'pantai']);
  assert.equal(hop(s).first, false);
  assert.deepEqual([s.place, s.floors, s.rooms.length, s.rooms[0].place], ['kota', 5, 10, undefined]);
});

test('nama hotel: dibersihkan, per hotel, dan bisa dikembalikan', () => {
  const s = hotel(5);
  assert.equal(E.renameHotel(s, '  Istana   <b>Meong</b> / "&; Pakde Jaya ').name, 'Istana bMeongb P');
  assert.equal(E.renameHotel(s, 'Kafé Oyén').name, 'Kafe Oyen');
  assert.equal(E.renameHotel(s, '🐱').ok, false);
  assert.equal(s.names.kota, 'Kafe Oyen', 'nama yang ditolak tidak mengubah apa pun');
  hop(s);
  E.renameHotel(s, 'Pantai Oyen');
  assert.deepEqual(reload(s).names, { kota: 'Kafe Oyen', pantai: 'Pantai Oyen' });
  assert.ok(E.fromCode(E.toCode(s, NOW), NOW).names.kota);
  E.renameHotel(s, '');
  assert.deepEqual(s.names, { kota: 'Kafe Oyen' });
  assert.deepEqual(E.restore({ ...E.toSave(s, NOW), names: { kota: '<img src=x>', pantai: 7, lain: 'x' } }, NOW).names, { kota: 'img srcx' });
});

test('kucingku: dibuat gratis, dielus sekali sehari, dan bisa didandani lagi', () => {
  assert.equal(E.adoptPet(hotel(1), 'Oyen', {}).ok, false);
  const s = hotel(3);
  assert.equal(E.adoptPet(s, ' ', {}).ok, false);
  assert.equal(E.patPet(s).ok, false);
  const { coins, hearts } = s;
  assert.ok(E.adoptPet(s, 'Oyen', { warna: 'pink', corak: 'xxx' }).first);
  assert.equal(E.petType(s.pet.look), 'milik-bulat-pink-polos-merah');
  assert.equal(E.patPet(s).hearts, E.PET.hearts);
  assert.equal(E.patPet(s).hearts, 0);
  assert.deepEqual([s.coins, s.hearts], [coins, hearts + E.PET.hearts]);
  assert.equal(E.adoptPet(s, 'Oyen Jr.', { warna: 'abu' }).first, false);
  assert.equal(E.petReady(s), false, 'ganti baju tidak memberi hati lagi');
  assert.deepEqual(reload(s).pet, s.pet);
  s.t += E.DAY_LENGTH;
  assert.equal(E.petReady(s), true);
  assert.equal(E.restore({ ...E.toSave(s, NOW), pet: { name: '<>', look: 3 } }, NOW).pet, null);
  assert.equal(E.restore({ ...E.toSave(s, NOW), pet: { name: 'A', look: null, day: 1e15 } }, NOW).pet.look.bentuk, 'bulat');
});

test('kucingku berjalan lantai demi lantai dan tidak menutupi kucing lain', () => {
  for (let floors = 1; floors <= 5; floors++) {
    const s = hotel(floors);
    s.pet = { name: 'A', look: E.petLook({}), day: 0, pats: 0 };
    const seen = new Set();
    let last = null;
    for (let i = 0; i < 20; i++, s.t += E.PET.stroll) {
      const f = E.petFloor(s);
      assert.ok(f >= 1 && f <= floors && (last === null || Math.abs(f - last) <= 1));
      seen.add(last = f);
    }
    assert.equal(seen.size, floors);
  }
  const s = hotel(2);
  s.pet = { name: 'A', look: E.petLook({}), day: 0, pats: 0 };
  s.t = 0;
  s.nap = { id: E.NAPS.find((n) => n.floor === 1)?.id || E.NAPS[0].id };
  const at = E.NAPS.find((n) => n.id === s.nap.id).floor;
  s.t = (at - 1) * E.PET.stroll;
  assert.equal(E.petFloor(s), null);
});

test('kucing cilik: datang bersama tamu biasa, satu tap, dan tersimpan', () => {
  const s = hotel(3);
  const room = checkIn(s, '1A');
  assert.equal(E.playKid(s, '1A').ok, false);
  room.cat.kid = 'baru';
  assert.equal(reload(s).rooms[0].cat.kid, 'baru');
  const { hearts } = s;
  const r = E.playKid(s, '1A');
  assert.deepEqual([r.type, r.first, r.count, r.trick, s.hearts - hearts], ['oren', true, 1, E.TRICKS[0], E.KID.hearts]);
  assert.equal(E.playKid(s, '1A').ok, false, 'sekali per tamu');
  assert.deepEqual([reload(s).kids, reload(s).rooms[0].cat.kid], [{ oren: 1 }, E.TRICKS[0]]);
  const raw = E.toSave(s, NOW);
  raw.rooms[0].cat.kid = '<b>';
  raw.kids = { oren: -4, hantu: 3, x: 1 };
  assert.deepEqual([E.restore(raw, NOW).rooms[0].cat.kid, E.restore(raw, NOW).kids], [undefined, {}]);
  // Dari tamu yang datang sendiri: cukup sering, dan tidak pernah dari kucing misterius.
  let kids = 0;
  let all = 0;
  const wild = hotel(5, { nextGuest: 0 });
  const rng = E.makeRng(4);
  for (let i = 0; i < 3000; i++) {
    E.tick(wild, 1, rng);
    wild.queue.forEach((g) => { all++; if (g.kid) { kids++; assert.ok(E.ALL_CATS.some((c) => c.id === g.type)); } });
    wild.queue = [];
  }
  assert.ok(kids / all > 0.08 && kids / all < 0.25, kids + '/' + all);
  const small = hotel(2, { nextGuest: 0 });
  for (let i = 0; i < 1000; i++) { E.tick(small, 1, rng); assert.ok(small.queue.every((g) => !g.kid)); small.queue = []; }
});

test('pantai: syarat dan bayaran diperiksa, dan hanya dibayar sekali', () => {
  const s = hotel(5, { hearts: E.BRANCHES.pantai.hearts - 1 });
  assert.deepEqual(E.branchNeeds(s, 'pantai').map((n) => n.ok), [true, false]);
  assert.equal(E.nextGoal(s).kind, 'branch');
  assert.match(hop(s).reason, /1 hati/);
  s.hearts++;
  s.coins = E.BRANCHES.pantai.cost - 1;
  assert.deepEqual([E.branchOpen(s, 'pantai'), E.branchReady(s, 'pantai')], [true, false]);
  assert.match(hop(s).reason, /1 koin/);
  assert.deepEqual([s.place, s.others, s.coins], ['kota', {}, E.BRANCHES.pantai.cost - 1]);
  s.coins++;
  assert.equal(E.branchReady(s, 'pantai'), true);
  assert.ok(hop(s).first);
  assert.equal(s.coins, 0);
  assert.ok(hop(s).ok && hop(s).ok, 'pindah berikutnya gratis');
  assert.equal(E.branchReady(s, 'pantai'), false);
  assert.ok(reload(Object.assign(s, { hearts: 0 })).others.kota || reload(s).others.pantai, 'cabang yang sudah dibuka tidak terkunci lagi');
});

test('pantai: hotel yang ditinggal dibekukan dan kembali persis seperti semula', () => {
  const s = hotel(5);
  const room = checkIn(s, '3A', 'sultan', 'siam');
  E.placeDecor(s, '2B', 'tikar');
  s.rooms[4].broken = true;
  s.queue = [{ id: s.nextId++, type: 'oren', trait: 'mager', name: 'Bakso', patience: 40, maxPatience: 90 }];
  const before = JSON.stringify([s.rooms, s.queue, s.facilities, s.floors]);
  hop(s);
  const events = E.tick(s, 400, calm);
  assert.ok(!events.some((e) => e.type === 'checkout' && e.cat === room.cat));
  hop(s);
  assert.equal(JSON.stringify([s.rooms, s.queue, s.facilities, s.floors]), before);
});

test('pantai: tiga lantai, lalu tidak bisa dibangun lagi', () => {
  const s = seaside();
  assert.equal(E.floorCost(s).name, 'Warung Kelapa');
  assert.ok(E.buildFloor(s).ok);
  assert.equal(E.facilityName(s, 'dapur'), 'Warung Kelapa');
  assert.ok(E.buildFloor(s).ok);
  assert.equal(s.facilities.mainan, 1);
  assert.equal(E.floorCost(s), null);
  assert.equal(E.buildFloor(s).ok, false);
  assert.ok(s.rooms.every((r) => r.place === 'pantai') && s.rooms.length === 6);
  const cost = E.roomUpgradeCost(s.rooms[0]);
  assert.ok(cost > 0 && E.upgradeRoom(s, '1A').cost === cost);
  hop(s);
  assert.equal(E.getRoom(s, '1A').level, 1, 'kamar kota tidak ikut naik');
  assert.equal(E.facilityName(s, 'dapur'), 'Dapur');
});

test('pantai: yang sudah terbuka di kota tetap terbuka, misi dan staf ikut', () => {
  const s = hotel(5);
  E.hireStaff(s, 'perawat');
  E.getRoom(s, '1A').level = 5;
  s.mission = E.MISSIONS.findIndex((m) => m.text.includes('lantai 5'));
  hop(s);
  assert.equal(E.currentMission(s).done, true);
  assert.equal(E.careAllStatus(s).unlocked, true);
  assert.equal(E.tabLock(s, 'staf'), null);
  assert.equal(E.hireStaff(s, 'teknisi').ok, true);
  assert.equal(E.themeId({ ...s, t: 0 }), E.themeId({ ...s, place: 'kota', floors: 5, t: 0 }));
  s.mission = E.MISSIONS.findIndex((m) => m.text.includes('Ranjang Sultan'));
  assert.equal(E.currentMission(s).done, true, 'kamar terbaik di kota tetap dihitung');
});

test('pantai: celengan terisi, ada batasnya, dan diterima saat diambil atau saat datang', () => {
  const s = hotel(5);
  assert.equal(E.emptyJar(s, 'pantai').ok, false);
  hop(s);
  E.tick(s, 100, calm);
  const full = Math.floor(s.others.kota.jar);
  assert.ok(full > 0);
  let coins = s.coins;
  assert.equal(E.emptyJar(s, 'kota').coins, full);
  assert.equal(s.coins, coins + full);
  assert.equal(E.emptyJar(s, 'kota').ok, false);
  E.applyOffline(s, NOW + 1e9);
  assert.equal(Math.ceil(s.others.kota.jar), E.jarLimit(s, 'kota'));
  E.tick(s, 100, calm);
  assert.ok(s.others.kota.jar <= E.jarLimit(s, 'kota'));
  coins = s.coins;
  const back = hop(s);
  assert.ok(back.coins > 0 && s.coins === coins + back.coins && E.jarTotal(s) === 0);
});

test('pantai: tamu pantai hanya datang di sana, dan masuk album sendiri', () => {
  const beach = E.BRANCHES.pantai.cats.map((c) => c.id);
  const visitors = (s) => {
    const rng = E.makeRng(5);
    const types = new Set();
    for (let i = 0; i < 300; i++) { s.queue = []; s.nextGuest = 0; E.tick(s, 0.25, rng); s.queue.forEach((g) => types.add(g.type)); }
    return types;
  };
  assert.ok(!beach.some((id) => visitors(hotel(5)).has(id)));
  const seen = visitors(seaside());
  assert.ok(beach.every((id) => seen.has(id)));
  assert.ok(E.CATS.some((c) => seen.has(c.id)), 'tamu kota juga berlibur');
  const s = seaside();
  const count = E.albumCount(s);
  checkIn(s, '1A', 'mager', 'turis');
  assert.ok(E.tick(s, 60, calm).some((e) => e.type === 'checkout' && e.firstVisit));
  assert.equal(s.album.turis, 1);
  assert.equal(E.albumCount(s), count, 'album delapan jenis tidak berubah');
  E.BRANCHES.pantai.cats.forEach((c) => assert.ok(E.getDecor(c.like) && !E.getDecor(c.like).box, c.id));
});

test('pantai: nama tidak kembar di kedua hotel dan langganan tidak ada di dua tempat', () => {
  const s = hotel(5, { regulars: [friend('Mochi')] });
  checkIn(s, '1A');
  hop(s);
  assert.equal(E.whereIs(s, 'Mochi').place, 'branch');
  const rng = E.makeRng(9);
  for (let i = 0; i < 400; i++) { s.queue = []; s.nextGuest = 0; E.tick(s, 0.25, rng); assert.ok(!s.queue.some((g) => g.name === 'Mochi')); }
});

test('pantai: titipan ombak datang bergantian, boleh terlewat, dan tidak pernah merugikan', () => {
  const s = seaside();
  assert.equal(E.pickWave(s).ok, false);
  const rng = E.makeRng(3);
  const got = new Set();
  for (let i = 0; i < E.BRANCHES.pantai.finds.length; i++) {
    s.nextWave = 0;
    assert.ok(E.tick(s, 0.25, rng).some((e) => e.type === 'wave'));
    const { coins, hearts } = s;
    const r = E.pickWave(s);
    assert.ok(r.ok && r.first && s.coins === coins + r.coins && s.hearts === hearts + r.hearts);
    got.add(r.id);
  }
  assert.equal(got.size, E.BRANCHES.pantai.finds.length, 'yang belum punya didahulukan');
  s.nextWave = 0;
  E.tick(s, 0.25, rng);
  const kept = [s.coins, s.hearts];
  E.tick(s, E.WAVE.time + 1, calm);
  assert.equal(s.wave, null);
  assert.deepEqual([s.coins, s.hearts], kept);
  s.nextWave = 0;
  hop(s);
  assert.ok(!E.tick(s, 5, calm).some((e) => e.type === 'wave'), 'tidak ada ombak di kota');
});

test('pantai: bolak-balik pindah hotel tidak memanggil ombak lebih sering', () => {
  const s = seaside();
  s.nextWave = 60;
  for (let i = 0; i < 20; i++) { hop(s); hop(s); }
  assert.equal(s.nextWave, 60);
});

test('pantai: pindah saat ada kejadian tidak meninggalkan kucing hilang', () => {
  const s = hotel(5);
  const room = checkIn(s, '1A');
  E.startEvent(s, 'kabur', E.makeRng(1), []);
  assert.equal(room.cat.away, true);
  hop(s);
  assert.equal(s.event, null);
  hop(s);
  assert.equal(E.getRoom(s, '1A').cat.away, false);
});

test('pantai: simpan lalu muat dari kedua hotel, dan Hotel Kota tetap di tempat lamanya', () => {
  const s = seaside();
  E.buildFloor(s);
  checkIn(s, '2A', 'mager', 'penyelam');
  s.nextGuest = 5;
  s.nextWave = 20;
  s.nextEvent = 50;
  s.others.kota.nextGuest = 5;
  s.finds = { kerang: 2 };
  E.tick(s, 1, calm);
  const saved = JSON.parse(JSON.stringify(E.toSave(s, NOW)));
  assert.deepEqual([saved.floors, saved.rooms.length, saved.beach.floors, saved.place], [5, 10, 2, 'pantai']);
  const back = reload(s);
  assert.deepEqual([back.place, back.floors, back.others.kota.floors, back.rooms[2].cat.type], ['pantai', 2, 5, 'penyelam']);
  assert.deepEqual(E.toSave(back, NOW), saved);
  hop(s);
  assert.deepEqual(E.toSave(reload(s), NOW), JSON.parse(JSON.stringify(E.toSave(s, NOW))));
  assert.ok(E.fromCode(E.toCode(s, NOW), NOW).others.pantai, 'ikut dalam kode pindahan');
});

test('pantai: simpanan lama tanpa cabang tetap terbuka, dan simpanan aneh tidak merusak kota', () => {
  const old = JSON.parse(JSON.stringify(E.toSave(hotel(5), NOW)));
  ['beach', 'place', 'jar', 'wave', 'nextWave', 'finds'].forEach((k) => delete old[k]);
  E.BRANCHES.pantai.cats.forEach((c) => delete old.album[c.id]);
  const s = E.restore(old, NOW);
  assert.deepEqual([s.floors, s.rooms.length, s.place, s.others], [5, 10, 'kota', {}]);
  assert.equal(E.branchOpen(s, 'pantai'), true);
  [7, 'x', [], {}, { floors: 99, rooms: [null, { id: '1A', cat: 5 }], queue: [3], facilities: null }].forEach((beach) => {
    const odd = E.restore({ ...old, beach, place: 'pantai', jar: 1e300, finds: { kerang: 'x', naga: 4 } }, NOW);
    assert.ok(odd);
    assert.equal(E.grown(odd), 5);
    assert.ok(E.jarTotal(odd) <= Math.max(E.jarLimit(odd, 'kota'), E.jarLimit(odd, 'pantai')));
    assert.deepEqual(odd.finds, {});
    E.tick(odd, 30, E.makeRng(2));
    if (odd.others.kota) hop(odd);
    assert.equal(odd.rooms.length, 10);
  });
  assert.equal(E.restore({ ...old, floors: 2, beach: { floors: 1 }, place: 'pantai' }, NOW).place, 'kota');
});

test('simpanan versi dua hotel: cabang dan celengannya terbaca di tempat yang benar', () => {
  const s = seaside();
  E.tick(s, 60, calm);
  const old = JSON.parse(JSON.stringify(E.toSave(s, NOW)));
  delete old.jars;
  delete old.snow;
  old.jar = 77;
  assert.equal(E.restore(old, NOW).others.kota.jar, 77);
  assert.equal(E.restore({ ...old, place: 'kota' }, NOW).others.pantai.jar, 77);
});

/** Cabang Gunung yang sudah dibuka, dengan dua cabang lain di belakangnya. */
const summit = () => {
  const s = hotel(5);
  hop(s);
  E.buildFloor(s);
  E.buildFloor(s);
  assert.ok(E.visit(s, 'gunung').first);
  Object.assign(s, { queue: [], nextGuest: 1e9, nextWave: 1e9 });
  return s;
};

test('gunung: butuh pantai yang lengkap, hati, dan koin; dibayar sekali', () => {
  const s = hotel(5);
  assert.equal(E.nextBranch(s), 'pantai');
  assert.match(E.visit(s, 'gunung').reason, /Cabang Pantai 3 lantai/);
  hop(s);
  E.buildFloor(s);
  assert.match(E.visit(s, 'gunung').reason, /Cabang Pantai 3 lantai/);
  E.buildFloor(s);
  assert.equal(E.nextBranch(s), 'gunung');
  s.hearts = E.BRANCHES.gunung.hearts - 1;
  assert.match(E.visit(s, 'gunung').reason, /1 hati/);
  assert.equal(E.nextGoal(s).branch || E.nextGoal(s).kind, 'gunung');
  s.hearts++;
  s.coins = E.BRANCHES.gunung.cost;
  assert.equal(E.branchReady(s, 'gunung'), true);
  assert.ok(E.visit(s, 'gunung').first);
  assert.deepEqual([s.coins, s.place, Object.keys(s.others).sort(), s.rooms[0].place], [0, 'gunung', ['kota', 'pantai'], 'gunung']);
  assert.equal(E.nextBranch(s), null);
  for (const to of ['pantai', 'kota', 'gunung']) assert.deepEqual([E.visit(s, to).ok, s.place], [true, to]);
  assert.equal(E.visit(s, 'gunung').ok, false);
  assert.equal(E.visit(s, 'bulan').ok, false);
});

test('gunung: tamu, harta, celengan, dan simpanannya sendiri', () => {
  const s = summit();
  E.buildFloor(s);
  E.buildFloor(s);
  assert.equal(E.buildFloor(s).ok, false);
  assert.deepEqual([s.facilities.dapur, s.facilities.salon, E.facilityName(s, 'salon')], [1, 1, 'Pemandian Air Panas']);
  const seen = new Set();
  const rng = E.makeRng(9);
  s.nextGuest = 0;
  for (let i = 0; i < 4000; i++) { E.tick(s, 1, rng); s.queue.forEach((g) => seen.add(g.type)); s.queue = []; if (s.wave) E.pickWave(s); s.event = null; s.nextWave = Math.min(s.nextWave, 5); }
  assert.ok(E.BRANCHES.gunung.cats.every((c) => seen.has(c.id)) && !E.BRANCHES.pantai.cats.some((c) => seen.has(c.id)));
  assert.equal(E.findCount(s, 'gunung'), E.BRANCHES.gunung.finds.length);
  assert.equal(E.findCount(s, 'pantai'), 0);
  assert.ok(s.others.kota.jar > 0 && s.others.pantai.jar > 0);
  const beach = s.others.pantai.jar;
  assert.ok(E.emptyJar(s, 'kota').ok);
  assert.equal(s.others.pantai.jar, beach, 'celengan lain tidak ikut terbuka');
  s.nextGuest = 5;
  s.nextEvent = 50;
  s.queue = [];
  s.others.kota.nextGuest = s.others.pantai.nextGuest = 5;
  const saved = JSON.parse(JSON.stringify(E.toSave(s, NOW)));
  assert.deepEqual([saved.floors, saved.beach.floors, saved.snow.floors, saved.place], [5, 3, 3, 'gunung']);
  assert.deepEqual(JSON.parse(JSON.stringify(E.toSave(reload(s), NOW))), saved);
  assert.deepEqual(E.restore({ ...saved, beach: null }, NOW).others, {}, 'gunung tidak ada tanpa pantai');
  E.replayGuide(s);
  assert.equal(s.place, 'kota');
});

test('pantai: mengulang panduan membawa pemain kembali ke Hotel Kota', () => {
  const s = seaside();
  E.replayGuide(s);
  assert.deepEqual([s.place, s.guide, s.rooms.length], ['kota', E.GUIDE_STEPS[0], 10]);
  assert.equal(hop(s).ok, false, 'tidak bisa pindah di tengah panduan');
});

test('cabang: teks harta lengkap', () => {
  assert.deepEqual(Object.keys(Stories.kidLines).sort(), E.ALL_CATS.map((c) => c.id).sort());
  assert.deepEqual(Object.keys(Stories.findLines).sort(), E.BRANCH_IDS.flatMap((id) => E.BRANCHES[id].finds.map((f) => f.id)).sort());
});

// ---------------------------------------------------------------- Mimpi, baju, pelangi, dan level

test('mimpi: semua bisa diintip, yang baru didahulukan, dan terlewat tanpa hukuman', () => {
  const s = hotel(2);
  const rng = E.makeRng(5);
  checkIn(s, '1A').cat.left = 1e6;
  E.DREAMS.forEach((d, i) => {
    s.rooms[0].cat.needs = { makan: 100, bersih: 100, main: 100 };
    s.nextDream = 0;
    assert.ok(E.tick(s, 0.1, rng).some((e) => e.type === 'dream' && e.roomId === '1A'));
    const { hearts } = s;
    const r = E.peekDream(s);
    assert.deepEqual([r.ok, r.first, r.count, s.hearts - hearts, s.dream], [true, true, i + 1, E.DREAM.hearts, null]);
    assert.equal(E.peekDream(s).ok, false, 'tap ganda tidak menambah hati');
  });
  assert.deepEqual(E.restore(JSON.stringify(E.toSave(s, NOW)), NOW).dreams, s.dreams);
  s.nextDream = 0;
  s.rooms[0].cat.needs = { makan: 100, bersih: 100, main: 100 };
  E.tick(s, 0.1, rng);
  assert.ok(s.dream);
  const kept = [s.hearts, s.coins];
  E.tick(s, E.DREAM.time + 0.5, calm);
  assert.deepEqual([s.dream, s.hearts, s.coins], [null, ...kept]);
  s.dream = { id: 'ikan', roomId: '1A', catId: s.rooms[0].cat.id, left: 9 };
  s.rooms[0].cat = null;
  E.tick(s, 0.1, calm);
  assert.equal(s.dream, null, 'pulang berarti bangun');
});

test('cuaca: pelangi sekali tiap Hari Hujan, dan gunung mendapat salju', () => {
  const s = hotel(5);
  while (E.themeId(s) !== 'hujan') s.t += E.DAY_LENGTH;
  const at = (hour) => { s.t = Math.floor(s.t / E.DAY_LENGTH) * E.DAY_LENGTH + ((hour - 7) / 24) * E.DAY_LENGTH; };
  at(9);
  assert.deepEqual([E.weatherId(s), E.rainbowReady(s), E.catchRainbow(s).ok], ['hujan', false, false]);
  at(15);
  assert.equal(E.weatherId(s), 'pelangi');
  const { coins, hearts } = s;
  const r = E.catchRainbow(s);
  assert.deepEqual([r.ok, s.coins - coins, s.hearts - hearts], [true, r.coins, E.RAINBOW.hearts]);
  assert.equal(E.catchRainbow(s).ok, false, 'sekali sehari');
  assert.equal(E.restore(JSON.stringify(E.toSave(s, NOW)), NOW).rainbow, s.rainbow);
  E.visit(s, 'pantai');
  while (s.floors < 3) E.buildFloor(s);
  assert.ok(E.visit(s, 'gunung').ok);
  assert.deepEqual([E.weatherId(s), E.rainbowReady(s)], ['salju', false]);
});

test('level: naik satu per satu, hadiahnya sekali, dan simpanan lama langsung pantas', () => {
  for (let i = 1; i < E.LEVEL.max; i++) assert.ok(E.xpFor(i + 1) > E.xpFor(i));
  const s = hotel(1, { level: 1, hearts: 0 });
  s.stats.served = Math.ceil((E.xpFor(4) + 1) / 4);
  const got = [];
  for (let i = 0; i < 6; i++) {
    const { coins } = s;
    const e = E.tick(s, 0.1, calm).find((x) => x.type === 'level');
    if (e) { got.push([e.level, e.wear]); assert.equal(s.coins - coins, e.coins); } else assert.equal(s.coins, coins);
  }
  assert.deepEqual(got, [[2, 'pita'], [3, 'topi'], [4, 'kacamata']]);
  const save = E.toSave(s, NOW);
  assert.equal(E.restore(JSON.stringify(save), NOW).level, 4);
  delete save.level;
  const old = E.restore(JSON.stringify(save), NOW);
  assert.equal(old.level, 4);
  assert.ok(!E.tick(old, 1, calm).some((e) => e.type === 'level'), 'tanpa rentetan kartu');
  assert.equal(E.restore(JSON.stringify({ ...save, level: 'rusak' }), NOW).level, 4);
  const info = E.levelInfo(s);
  assert.ok(info.have >= 0 && info.have < info.need && info.gift[0] === 'jashujan');
});

test('baju: terbuka menurut level, dan yang belum terbuka dilepas', () => {
  const s = hotel(3, { level: 5 });
  assert.ok(E.adoptPet(s, 'Oyen', { baju: 'kacamata' }).ok);
  assert.equal(E.petType(s.pet.look), 'milik-bulat-oranye-polos-merah-kacamata');
  E.adoptPet(s, 'Oyen', { baju: 'mahkota' });
  assert.equal(s.pet.look.baju, 'polos');
  assert.equal(E.petType(s.pet.look), 'milik-bulat-oranye-polos-merah');
  const levels = E.PET_LOOK.baju.list.slice(1).filter((x) => !x[4] && !x[5] && !x[6]).map((x) => x[3]);
  assert.deepEqual(levels, levels.slice().sort((a, b) => a - b));
  assert.ok(levels.every((n) => n > 1 && n <= E.LEVEL.max));
});

// ---------------------------------------------------------------- Malam Tahun Baru

test('Tahun Baru: hitung mundur 28 Desember sampai 1 Januari, berulang tiap tahun', () => {
  const at = (...a) => E.newYear(new Date(...a).getTime());
  assert.equal(at(2026, 11, 27, 23, 59), null);
  assert.deepEqual(at(2026, 11, 28, 0, 0), { year: 2027, phase: 'tunggu', left: 4 * 864e5 });
  assert.equal(at(2026, 11, 30, 23, 59).phase, 'tunggu');
  assert.deepEqual(at(2026, 11, 31, 23, 59, 50), { year: 2027, phase: 'malam', left: 10e3 });
  assert.deepEqual(at(2027, 0, 1), { year: 2027, phase: 'baru', left: 0 });
  assert.equal(at(2027, 0, 2), null);
  assert.equal(at(2027, 11, 31, 12).year, 2028);
});

test('hadiah Tahun Baru: sekali tiap tahun, bajunya hanya dari acara, dan ikut tersimpan', () => {
  const malam = new Date(2026, 11, 31, 20).getTime();
  const s = hotel(3);
  assert.equal(E.clothesOpen(s, 'kembang'), false);
  E.adoptPet(s, 'Oyen', { baju: 'kembang' });
  assert.equal(s.pet.look.baju, 'polos');
  assert.equal(E.takeNewYear(s, new Date(2026, 11, 30).getTime()).ok, false, 'belum waktunya');
  const { coins, hearts } = s;
  const got = E.takeNewYear(s, malam);
  assert.ok(got.ok && got.wear === 'kembang');
  assert.deepEqual([s.coins - coins, s.hearts - hearts], [2027, 27]);
  assert.ok(E.clothesOpen(s, 'kembang'));
  const back = E.restore(JSON.stringify(E.toSave(s, malam)), malam);
  assert.equal(E.newYearGift(back, new Date(2027, 0, 1, 9).getTime()), false, '1 Januari tidak dobel');
  assert.equal(E.takeNewYear(back, malam).ok, false);
  assert.ok(E.clothesOpen(back, 'kembang'));
  const depan = E.takeNewYear(back, new Date(2027, 11, 31).getTime());
  assert.ok(depan.ok && depan.wear === null && depan.coins === 2028);
});

test('bentuk kembang api tidak keluar dari bingkainya', () => {
  const T = require('../js/tahunbaru.js');
  T.LENGKAP.forEach((id) => {
    const titik = T.BENTUK[id].flat();
    assert.ok(titik.length > 20 && titik.length < 70, id);
    assert.ok(titik.every(([x, y]) => Math.abs(x) <= 1.1 && Math.abs(y) <= 1.1), id);
  });
});

// ---------------------------------------------------------------- Stempel harian dan riwayat versi

test('stempel: sekali sehari, tidak hangus walau bolong, dan jam yang salah tidak mengunci', () => {
  const s = hotel(1);
  assert.equal(E.stampReady(s, 100), false, 'menunggu lantai 2');
  assert.equal(E.stampDaily(s, 100).ok, false);
  const h = hotel(3);
  const { coins, hearts } = h;
  assert.deepEqual([E.stampCard(h, 100).filled, E.stampCard(h, 100).card], [0, 1]);
  const first = E.stampDaily(h, 100);
  assert.ok(first.ok && h.coins === coins + first.coins && h.hearts === hearts + first.hearts);
  assert.equal(E.stampDaily(h, 100).ok, false, 'sekali sehari');
  assert.equal(h.stamp.n, 1);
  assert.equal(E.stampCard(h, 100).filled, 1);
  assert.ok(E.stampDaily(h, 160).ok, 'dua bulan bolong tetap lanjut');
  assert.equal(E.stampCard(h, 160).filled, 2);
  assert.equal(E.stampReady(h, 101), false, 'tanggal yang dimundurkan tidak memberi stempel lagi');
  E.confirmTime(h, 101 * 864e5, 101);
  assert.ok(!E.stampReady(h, 101) && E.stampReady(h, 102), 'sesudah jamnya dipastikan server, besok bisa lagi');
  h.guide = 'terima';
  assert.equal(E.stampReady(h, 200), false, 'tidak memotong panduan');
});

test('stempel: kartu penuh membuka baju, lalu kartu berikutnya mulai kosong', () => {
  const s = hotel(3);
  const size = E.STAMP.coins.length;
  assert.equal(E.STAMP.hearts.length, size);
  const cards = E.PET_LOOK.baju.list.filter((x) => x[4]);
  assert.deepEqual(cards.map((x) => x[4]), cards.map((_, i) => i + 1));
  E.adoptPet(s, 'Oyen', { baju: cards[0][0] });
  assert.equal(s.pet.look.baju, 'polos', 'level setinggi apa pun tidak membuka baju stempel');
  let day = 500;
  for (let card = 1; card <= cards.length + 1; card++) {
    for (let i = 0; i < size; i++) {
      const before = E.xpOf(s);
      const r = E.stampDaily(s, ++day);
      assert.deepEqual([r.slot, r.full, r.wear], [i, i === size - 1, i === size - 1 && cards[card - 1] ? cards[card - 1][0] : null]);
      assert.ok(E.xpOf(s) > before);
    }
    assert.deepEqual([E.stampCard(s, day).filled, E.stampCard(s, day).card], [size, card], 'kartu penuhnya masih terlihat hari itu');
    assert.deepEqual([E.stampCard(s, day + 1).filled, E.stampCard(s, day + 1).card], [0, card + 1]);
    cards.forEach((x, i) => assert.equal(E.clothesOpen(s, x[0]), i < card));
  }
  E.adoptPet(s, 'Oyen', { baju: cards[3][0] });
  const back = E.restore(JSON.stringify(E.toSave(s, 0)), 0);
  assert.deepEqual([back.stamp, back.pet.look.baju], [s.stamp, cards[3][0]]);
});

test('stempel: simpanan lama mulai dari nol, simpanan rusak tetap terbuka', () => {
  const s = hotel(3);
  const old = E.toSave(s, 0);
  delete old.stamp;
  assert.deepEqual(E.restore(old, 0).stamp, { day: 0, n: 0 });
  ['x', null, [], { day: 'a', n: -4 }, { day: 1e99, n: 1e99 }, { n: NaN }].forEach((stamp) => {
    const r = E.restore({ ...E.toSave(s, 0), stamp }, 0);
    assert.ok(Number.isSafeInteger(r.stamp.n) && r.stamp.n >= 0 && Number.isSafeInteger(r.stamp.day), JSON.stringify(stamp));
    assert.ok(E.stampDaily(r, 777).ok);
  });
});

test('riwayat versi: urut, lengkap, dan bisa dibaca versi lama sebagai JSON', () => {
  const text = require('node:fs').readFileSync(require('node:path').join(__dirname, '../js/kabar.js'), 'utf8');
  const list = JSON.parse(text.slice(text.indexOf('= [') + 2, text.lastIndexOf(']') + 1)); // cara offerUpdate() membacanya
  const rank = (v) => { const [a, b] = v.split('.').map(Number); return a * 1000 + b; };
  list.forEach((k, i) => {
    assert.match(k.versi, /^\d+\.\d+$/);
    assert.ok(k.nama && k.tanggal && ['besar', 'kecil'].includes(k.jenis) && k.isi.length >= 1 && k.isi.length <= 5, k.versi);
    if (i) assert.ok(rank(k.versi) < rank(list[i - 1].versi), k.versi);
    if (rank(k.versi) >= 3000) assert.equal(k.jenis, k.versi.endsWith('.0') ? 'besar' : 'kecil', 'X.0 update besar, X.1 dan seterusnya perbaikan');
  });
  assert.equal(list[list.length - 1].versi, '1.0');
});

// ---------------------------------------------------------------- Teman Kucingku, dan bintang jatuh

test('teman: datang di levelnya, tingkahnya berganti dan terkumpul, hatinya sekali sehari', () => {
  const s = hotel(3);
  s.level = 1;
  assert.equal(E.adoptPet(s, 'Moci', {}, 'pal').ok, false, 'Kucingku dulu');
  E.adoptPet(s, 'Oyen', {});
  assert.equal(E.adoptPet(s, 'Moci', {}, 'pal').ok, false, 'menunggu level');
  assert.equal(E.anticNow(s), null);
  s.level = E.PAL.level;
  assert.equal(E.adoptPet(s, '  ', {}, 'pal').ok, false);
  assert.ok(E.adoptPet(s, 'Moci', { warna: 'krem', baju: 'mahkota' }, 'pal').first);
  assert.deepEqual([s.pal.name, s.pal.look.baju, s.pet.name], ['Moci', 'polos', 'Oyen']);
  assert.equal(E.patPet(s).hearts, E.PET.hearts + E.PAL.hearts);
  for (let i = 0; i < E.ANTICS.length; i++) {
    s.t += E.PAL.act;
    const r = E.patPet(s);
    assert.ok(r.ok && r.hearts <= E.PET.hearts + E.PAL.hearts);
  }
  assert.equal(Object.keys(s.antics).length, E.ANTICS.length);
  assert.deepEqual([reload(s).pal, reload(s).antics], [s.pal, s.antics]);
});

test('bintang jatuh: satu permintaan, terkabul besok, semua rasi terkumpul', () => {
  const s = hotel(3);
  const rng = E.makeRng(9);
  const night = () => { while (!E.starReady(s)) s.t += 15; };
  const kinds = Object.keys(E.WISHES);
  let seen = 0;
  for (let i = 0; i < E.RASI.length + 1; i++) {
    night();
    assert.ok(E.isNight(s));
    assert.equal(E.makeWish(s, '__proto__').ok, false);
    assert.ok(E.makeWish(s, kinds[i % 3]).ok);
    assert.equal(E.starReady(s), false, 'satu permintaan tiap bintang');
    assert.equal(E.grantWish(s, rng).ok, false, 'belum pagi');
    assert.equal(reload(s).star.wish, kinds[i % 3]);
    s.t += E.DAY_LENGTH;
    const { coins, hearts } = s;
    const r = E.grantWish(s, rng);
    assert.ok(r.ok && s.coins === coins + r.coins && s.hearts === hearts + r.hearts && r.coins > 0 && r.hearts > 0);
    assert.equal(E.wishReady(s), false);
    if (r.rasi) seen++;
  }
  assert.deepEqual([seen, Object.keys(s.rasi).length], [E.RASI.length, E.RASI.length]);
  assert.deepEqual(reload(s).rasi, s.rasi);
});

test('simpanan lama dan rusak: teman dan bintang tetap aman', () => {
  const s = hotel(3);
  E.adoptPet(s, 'Oyen', {});
  const old = E.toSave(s, 0);
  ['pal', 'antics', 'star', 'rasi'].forEach((k) => delete old[k]);
  const r = E.restore(old, 0);
  assert.deepEqual([r.pal, r.antics, r.rasi, r.star], [null, {}, {}, { day: 0, wish: null }]);
  const odd = [null, -1, 1e308, 'x', '__proto__', [], {}, true, { id: 'tapak', day: 1e99 }, { name: '<b>', look: 7 }, [{ id: 'tapak' }, { id: 'x' }, 5, 6, 7], { tapak: 'a', ikan: -3, wish: 'constructor' }];
  odd.forEach((x) => {
    const b = E.restore({ ...E.toSave(s, 0), pal: x, antics: x, rasi: x, star: x }, 0);
    assert.ok(E.xpOf(b) >= 0 && b.star.wish === null);
    E.patPet(b);
    assert.doesNotThrow(() => E.tick(b, 1, E.makeRng(1)));
  });
});

// ---------------------------------------------------------------- Hadiah album

/** Mengisi satu album sampai penuh. */
function fillAlbum(s, id) {
  const all = (list, owned, make = () => 1) => list.forEach((x) => { owned[x.id] = make(x); });
  ({
    jenis: () => all(E.CATS, s.album),
    pantai: () => { all(E.BRANCHES.pantai.cats, s.album); all(E.BRANCHES.pantai.finds, s.finds); },
    gunung: () => { all(E.BRANCHES.gunung.cats, s.album); all(E.BRANCHES.gunung.finds, s.finds); },
    mimpi: () => all(E.DREAMS, s.dreams), berdua: () => all(E.ANTICS, s.antics), rasi: () => all(E.RASI, s.rasi), cilik: () => all(E.ALL_CATS, s.kids),
    langganan: () => { s.regulars = Array.from({ length: E.MAX_REGULARS }, (_, i) => ({ name: 'L' + i, type: 'oren', trait: 'ramah', visits: 3 })); },
    misterius: () => all(E.SECRETS, s.secrets, () => E.SECRET.visits), stiker: () => all(E.STICKERS, s.stickers), pos: () => all(E.POSTCARDS, s.cards),
    foto: () => all(E.MOMENTS, s.photos), drama: () => all(E.DRAMAS, s.dramas), tidur: () => all(E.NAPS, s.naps), boneka: () => all(E.DOLLS, s.dolls),
  })[id]();
}

test('album: tiap album yang penuh berhadiah tepat sekali', () => {
  Object.keys(E.ALBUMS).forEach((id) => {
    const s = E.newState(0);
    s.guide = null;
    const before = E.albumPrize(s, id);
    assert.deepEqual([before.have, before.ready, E.takeAlbum(s, id).ok], [0, false, false], id);
    fillAlbum(s, id);
    assert.ok(E.albumsReady(s).includes(id), id);
    const { coins, hearts } = s;
    const got = E.takeAlbum(s, id);
    assert.ok(got.ok && got.coins > 0 && got.hearts > 0, id);
    assert.deepEqual([s.coins, s.hearts], [coins + got.coins, hearts + got.hearts]);
    assert.ok(!E.takeAlbum(s, id).ok && !E.albumsReady(s).includes(id));
    assert.equal(E.restore(JSON.parse(JSON.stringify(E.toSave(s))), 0).albumGifts[id], 1, 'tidak bisa diambil lagi setelah dibuka ulang');
  });
  const s = E.newState(0);
  ['tetangga', 'tamu', 'toString', undefined].forEach((id) => assert.ok(E.albumPrize(s, id) === null && !E.takeAlbum(s, id).ok));
});

test('album: baju hadiahnya hanya terbuka lewat album, dan bertahan di simpanan', () => {
  const wears = E.PET_LOOK.baju.list.filter((x) => x[5]);
  assert.equal(new Set(wears.map((x) => x[5])).size, wears.length);
  wears.forEach(([id, , , , , album]) => {
    const s = E.newState(0);
    Object.assign(s, { guide: null, floors: 5, level: 30, hearts: 900 });
    s.stamp.n = 700;
    assert.ok(Object.hasOwn(E.ALBUMS, album) && !E.clothesOpen(s, id), id);
    fillAlbum(s, album);
    assert.ok(!E.clothesOpen(s, id), 'terbuka setelah diambil, bukan saat penuh');
    assert.equal(E.takeAlbum(s, album).wear, id);
    s.pet = { name: 'Oyen', look: E.petLook({ baju: id }), day: 0, pats: 0 };
    assert.equal(E.restore(JSON.parse(JSON.stringify(E.toSave(s))), 0).pet.look.baju, id);
    s.albumGifts = {};
    assert.equal(E.restore(JSON.parse(JSON.stringify(E.toSave(s))), 0).pet.look.baju, 'polos');
  });
});

test('album: hadiah tetap sekali walau isinya bertambah, dan simpanan lama atau rusak aman', () => {
  const s = E.newState(0);
  s.guide = null;
  fillAlbum(s, 'langganan');
  E.takeAlbum(s, 'langganan');
  s.regulars.pop();
  assert.ok(E.albumPrize(s, 'langganan').taken);
  fillAlbum(s, 'langganan');
  assert.ok(!E.takeAlbum(s, 'langganan').ok);
  const old = JSON.parse(JSON.stringify(E.toSave(s)));
  delete old.albumGifts;
  assert.deepEqual(E.restore(old, 0).albumGifts, {});
  [null, 5, 'x', [1], { ngawur: 1, foto: 0 }].forEach((bad) => assert.deepEqual(E.restore({ ...old, albumGifts: bad }, 0).albumGifts, {}));
});

// ---------------------------------------------------------------- Komik dan boneka

test('komik: bab terbuka mengikuti lantai tiap hotel, hatinya sekali', () => {
  const s = E.newState(0);
  s.guide = null;
  const buka = (x) => E.COMICS.filter((c) => E.comicOpen(x, c.id)).map((c) => c.id);
  assert.deepEqual(buka(s), ['kota1']);
  s.floors = 5;
  assert.deepEqual(buka(s), ['kota1', 'kota2', 'kota3']);
  assert.equal(E.readComic(s, 'pantai1').ok, false);
  assert.equal(E.readComic(s, 'x').ok, false);
  const { hearts } = s;
  assert.deepEqual([E.readComic(s, 'kota1').hearts, E.readComic(s, 'kota1').hearts, s.hearts - hearts], [E.COMIC.hearts, 0, E.COMIC.hearts]);
  assert.deepEqual([E.photoParts(s), E.newComics(s).map((c) => c.id)], [1, ['kota2', 'kota3']]);
  Object.assign(s, { coins: 1e6, hearts: 5000 });
  assert.ok(E.visit(s, 'pantai').ok);
  assert.deepEqual(buka(s), ['kota1', 'kota2', 'kota3', 'pantai1'], 'cabang yang baru dibuka langsung punya bab, dan bab Kota tetap terbuka dari cabang');
  const back = E.restore(JSON.stringify(E.toSave(s, 0)), 0);
  assert.deepEqual(back.comics, { kota1: 1 });
  [null, 5, [], { x: 1, __proto__: { kota2: 1 } }].forEach((bad) => assert.deepEqual(E.restore({ ...E.toSave(s, 0), comics: bad, dolls: bad }, 0).comics, {}));
});

test('Mesin Capit: boneka baru dicatat sekali dan hanya dari permainannya', () => {
  const s = E.newState(0);
  s.guide = null;
  assert.deepEqual(E.finishGame(s, 'ikan', 3, ['tikus']).dolls, []);
  assert.deepEqual(E.finishGame(s, 'capit', 3, ['tikus', 'tikus', 'emas', '__proto__', 'x']).dolls, ['tikus', 'emas']);
  assert.deepEqual(E.finishGame(s, 'capit', 1, ['tikus']).dolls, []);
  assert.deepEqual(E.finishGame(s, 'capit', 1).dolls, []);
  assert.deepEqual(E.restore(JSON.stringify(E.toSave(s, 0)), 0).dolls, { tikus: 1, emas: 1 });
});

test('boneka: satu boneka satu kamar, bisa dilepas, dan simpanan rusak tidak menggandakannya', () => {
  const s = E.newState(0);
  s.guide = null;
  assert.equal(E.placeDoll(s, '1A', 'tikus').ok, false, 'belum punya');
  s.dolls.tikus = 1; s.dolls.emas = 1;
  assert.equal(E.placeDoll(s, '9Z', 'tikus').ok, false);
  assert.equal(E.placeDoll(s, '1A', '__proto__').ok, false);
  assert.deepEqual(E.placeDoll(s, '1A', 'tikus'), { ok: true, on: true, moved: false });
  assert.deepEqual(E.placeDoll(s, '1B', 'tikus'), { ok: true, on: true, moved: true });
  assert.deepEqual(s.rooms.map((r) => r.doll), [null, 'tikus']);
  E.placeDoll(s, '1B', 'emas');
  assert.deepEqual(E.restore(JSON.stringify(E.toSave(s, 0)), 0).rooms.map((r) => r.doll), [null, 'emas']);
  assert.equal(E.placeDoll(s, '1B', 'emas').on, false);
  const bad = E.toSave(s, 0);
  bad.rooms[0].doll = 'tikus'; bad.rooms[1].doll = 'tikus';
  assert.deepEqual(E.restore(bad, 0).rooms.map((r) => r.doll), ['tikus', null]);
  bad.rooms[0].doll = 'roket'; bad.rooms[1].doll = { x: 1 };
  assert.deepEqual(E.restore(bad, 0).rooms.map((r) => r.doll), [null, null]);
  delete bad.rooms[0].doll; delete bad.dolls;
  assert.deepEqual(E.restore(bad, 0).rooms.map((r) => r.doll), [null, null], 'simpanan lama');
  assert.equal(E.peekHotel({ floors: 1, rooms: [{ id: '1A', doll: 'emas' }], dolls: { emas: 1 } }, 0).rooms[0].doll, 'emas');
});

test('penjaga cabang: dibayar sekali, celengan terisi lebih cepat dan muat lebih lama', () => {
  const s = E.newState(0);
  s.guide = null;
  assert.equal(E.hireGuard(s, 'pantai').ok, false, 'cabangnya belum ada');
  while (s.floors < 5) { s.coins = 1e6; s.hearts = 1e4; assert.ok(E.buildFloor(s).ok); }
  s.coins = 1e6;
  assert.ok(E.visit(s, 'pantai').ok);
  const slow = [E.jarRate(s, 'kota'), E.jarLimit(s, 'kota')];
  assert.ok(slow[0] > 0);
  s.coins = E.GUARD.cost.kota - 1;
  assert.equal(E.hireGuard(s, 'kota').ok, false);
  s.coins = E.GUARD.cost.kota;
  assert.ok(E.hireGuard(s, 'kota').ok);
  assert.equal(s.coins, 0);
  assert.equal(E.hireGuard(s, 'kota').ok, false, 'tidak bisa dua kali');
  assert.equal(E.jarRate(s, 'kota'), slow[0] * E.GUARD.rate);
  assert.ok(Math.abs(E.jarLimit(s, 'kota') - slow[1] * 4) < 5);
  const back = E.restore(JSON.stringify(E.toSave(s, 0)), 0);
  assert.deepEqual(back.guards, { kota: 1 });
  E.applyOffline(back, 6 * 3600 * 1000);
  assert.ok(Math.abs(back.others.kota.jar - E.jarRate(back, 'kota') * 6 * 3600) < 5, 'enam jam terisi semua');
  E.applyOffline(back, 60 * 3600 * 1000);
  assert.equal(back.others.kota.jar, E.jarLimit(back, 'kota'));
  assert.deepEqual(E.restore({ ...E.toSave(s, 0), guards: { kota: 0, x: 1, __proto__: { pantai: 1 } } }, 0).guards, {});
});

test('dinding foto: pajang, favorit, turunkan, ganti saat penuh, dan data rusak dibersihkan', () => {
  const s = E.newState(0);
  const foto = (i) => ({ latar: E.WALL.latar[i % 6], pose: i % 4, hari: '2026-12-26', a: { name: 'Milo', look: E.petLook({}) }, b: i % 2 ? { name: 'teman_' + i, look: E.petLook({ warna: 'krem' }) } : null });
  for (let i = 0; i < E.WALL.max; i++) assert.equal(E.hangPhoto(s, foto(i)).ok, true);
  assert.equal(E.hangPhoto(s, foto(9)).ok, false);
  assert.equal(E.hangPhoto(s, foto(9), 2).ok, true);
  assert.equal(s.wall[2].b.name, 'teman_9');
  assert.equal(E.starPhoto(s, 3).ok, true);
  E.dropPhoto(s, 1);
  assert.equal(s.wallTop, 2, 'favoritnya tetap foto yang sama');
  E.dropPhoto(s, 2);
  assert.equal(s.wallTop, 0);
  assert.equal(E.dropPhoto(s, 99).ok, false);
  assert.equal(E.starPhoto(s, undefined).ok, false);
  const again = E.restore(JSON.stringify(E.toSave(s, 0)), 0);
  assert.deepEqual(again.wall, s.wall);
  const save = E.toSave(s, 0);
  const bad = E.restore(JSON.stringify({ ...save, wallTop: 50, wall: [null, 5, { latar: '<img>' }, { ...foto(0), a: { name: '<b>x</b>"', look: 'x' }, pose: 99, hari: '"><script>' }, ...Array(20).fill(foto(1))] }), 0);
  assert.ok(bad.wall.length <= E.WALL.max && bad.wallTop < bad.wall.length);
  assert.deepEqual([bad.wall[0].a.name, bad.wall[0].pose, bad.wall[0].hari], ['bxb', 3, '']);
  assert.deepEqual(E.restore(JSON.stringify({ ...save, wall: 'x' }), 0).wall, []);
  assert.deepEqual(E.peekHotel({ level: 3, floors: 1, rooms: [], wall: s.wall, wallTop: 1 }, 0).wall, s.wall);
  assert.deepEqual(E.peekHotel({ level: 3 }, 0).wall, [], 'hotel dari versi lama belum punya dinding');
});

test('ulang tahun: hanya langganan yang menginap, sekali tap, dan tidak berulang terlalu cepat', () => {
  const rng = E.makeRng(7);
  const s = E.newState(0);
  Object.assign(s, { guide: null, floors: 2, nextEvent: 1e9, nextSnap: 1e9, nextDream: 1e9, nextBirthday: 0 });
  const room = s.rooms[0];
  room.cat = { id: 900, type: 'oren', trait: 'mager', name: 'Bakso', mood: 90, stay: 300, left: 300 };
  room.cat.needs = { makan: 100, bersih: 100, main: 100 };
  E.tick(s, 1, rng);
  assert.equal(s.birthday, null, 'bukan langganan');
  s.regulars = [{ name: room.cat.name, type: room.cat.type, trait: room.cat.trait, visits: 3 }];
  s.nextBirthday = 0;
  const news = E.tick(s, 1, rng).filter((e) => e.type === 'birthday');
  assert.equal(news.length, 1);
  assert.equal(s.birthday.roomId, room.id);
  const { hearts } = s;
  const r = E.blowCake(s);
  assert.deepEqual([r.ok, r.name, s.hearts - hearts], [true, room.cat.name, E.BDAY.hearts]);
  assert.equal(E.blowCake(s).ok, false, 'tap kedua tidak dibayar');
  s.nextBirthday = 0;
  E.tick(s, 1, rng);
  assert.equal(s.birthday, null, 'baru saja berulang tahun');
  assert.equal(E.restore(JSON.stringify(E.toSave(s, 0)), 0).regulars[0].cake, s.regulars[0].cake);
});

test('ulang tahun yang sudah dikabarkan: langganan datang ke lobi, lalu pestanya mulai di kamarnya', () => {
  const s = E.newState(0);
  Object.assign(s, { floors: 3, guide: null, event: null });
  s.regulars = [{ name: 'Oyen', type: 'oren', trait: 'mager', visits: 3 }];
  assert.equal(E.startBirthday(s, 'Siapa'), 'tunggu');
  s.trip = { name: 'Oyen', type: 'oren', day: 1 };
  assert.equal(E.startBirthday(s, 'Oyen'), 'datang');
  assert.equal(s.trip, null);
  assert.equal(E.startBirthday(s, 'Oyen'), 'tunggu', 'tidak datang dua kali');
  assert.equal(s.queue.filter((g) => g.name === 'Oyen').length, 1);
  const room = s.rooms[0];
  assert.ok(E.accept(s, s.queue.find((g) => g.name === 'Oyen').id, room.id).ok);
  room.cat.left = 3;
  assert.equal(E.startBirthday(s, 'Oyen'), 'pesta');
  assert.ok(room.cat.left > 30, 'sempat dirayakan');
  assert.equal(E.blowCake(s).name, 'Oyen');
  room.cat = null;
  s.queue = [1, 2, 3].map((id) => ({ id, type: 'belang', trait: 'mager', name: 'x' + id }));
  assert.equal(E.startBirthday(s, 'Oyen'), 'datang', 'lobi penuh pun kebagian tempat');
  assert.deepEqual(s.queue.map((g) => g.name), ['x1', 'x2', 'Oyen']);
  s.regulars.push(...[1, 2, 3].map((id) => ({ name: 'x' + id, type: 'belang', trait: 'mager', visits: 1 })));
  s.queue = [1, 2, 3].map((id) => ({ id, type: 'belang', trait: 'mager', name: 'x' + id }));
  assert.equal(E.startBirthday(s, 'Oyen'), 'tunggu', 'langganan lain tidak diusir');
});
