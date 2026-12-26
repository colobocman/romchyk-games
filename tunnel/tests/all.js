const fs = require('fs'), path = require('path');
const { check, done } = require('./t.js');
const core = require('../js/core.js'), sim = require('../js/sim.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SCREENS = { сторч: 390 / 664, лежачи: 750 / 340, планшет: 1024 / 768 };

// --- завдання ---
const bad = []; let big = 0, seen = 0;
for (let n = 0; n < 240; n++) for (let ease = 0; ease < 4; ease++) core.makeLevel(n, ease).tasks.forEach((q) => {
  const lv = core.makeLevel(n, ease), no = (why) => bad.push(n + '/' + ease + ' ' + why), nums = (q.type === 'collect' ? q.pockets : q.type === 'sum' ? q.trucks.map(Number) : q.type === 'order' && !q.word ? q.items.map(Number) : []);
  nums.forEach((x) => { seen++; if (x > 10) big++; if (x < 1 || x > 30) no('число ' + x); });
  if (q.type === 'word') { if (q.word[q.at] !== q.answer || !q.trucks.includes(q.answer) || new Set(q.trucks).size !== q.trucks.length) no('літера'); if (q.word !== 'РОМЧИК' && (q.word.length < 3 || q.word.length > 4)) no('довге слово'); if (q.trucks.some((l) => l !== q.answer && core.WORDS.some((w) => w[0] === q.word.slice(0, q.at) + l + q.word.slice(q.at + 1)))) no('дві відповіді'); }
  if (q.type === 'sum') { if (!q.trucks.includes(q.answer) || new Set(q.trucks).size !== q.trucks.length) no('відповідь'); if (!q.next) { const [l, r] = q.full.replace(/−/g, '-').split(' = '); if (eval(l) !== Number(r)) no('приклад ' + q.full); if (q.full.match(/\d+/g).some((x) => x > 10)) no('понад десять ' + q.full); if (lv.hard < 3 && q.full.match(/\d+/g).length > 3) no('три числа зарано'); } }
  if (q.type === 'collect') { const p = core.subset(q.pockets, q.need); if (!p || p.length !== q.count || q.pockets.includes(q.need) || q.need > 10) no('набрати ' + q.need + ' з ' + q.pockets); if (lv.hard < 2 && q.count > 2) no('три доданки зарано'); }
  if (q.type === 'sort' && q.pockets.some((p) => p.word[0] !== p.key || !q.trucks.includes(p.key))) no('перша літера');
});
check('завдання правильні: ' + bad.slice(0, 5).join('; '), !bad.length);
check('числа понад десять — зрідка: ' + Math.round(big / seen * 100) + '%', big / seen < 0.15);
check('починаємо з ТАТО, МАМА, БАБА, РОМЧИК', core.makeLevel(0).tasks.concat(core.makeLevel(6).tasks).map((q) => q.word).slice(0, 4).join() === 'ТАТО,МАМА,БАБА,РОМЧИК');
for (let n = 0; n < 20; n++) check('наступна машина інша', core.makeLevel(n).car !== core.makeLevel(n + 1).car);

// --- граємо по-справжньому: риємо за підказкою; mad — стільки секунд риємо навмання ---
let seed = 7; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
function play(q, m, mad) {
  const s = sim.create(q, m); if (q.type === 'find') s.startFind([1.6, m.w / 2, m.w - 1.6].map((x, i) => ({ x, y: m.sky + 1.4 + i * 0.3 }))); let t = 0, path = null, i = 0, cur = null;
  // Стеля для кульок −2.5; повертаючись додому дугою, кулька здіймається ще на 1.2.
  while (!s.done && t < 130) {
    if (s.finds && s.found === s.finds.length) { s.done = true; break; }
    s.step(1 / 60); t += 1 / 60;
    if (s.balls.some((b) => !isFinite(b.x + b.y) || b.y > m.h + 2 || b.y < (b.mode === 'fly' ? -4 : -3) || b.x < -1 || b.x > m.w + 1)) return { s, t, lost: true };
    if (path && (s.phase === 'play' || s.phase === 'find')) {
      const p = path[i], dx = p[0] - cur[0], dy = p[1] - cur[1], l = Math.hypot(dx, dy), n = l < 0.13 ? p : [cur[0] + dx / l * 0.13, cur[1] + dy / l * 0.13];
      s.dig(cur[0], cur[1], n[0], n[1]); cur = n; if (l < 0.13 && ++i >= path.length) path = null;
    } else if (s.phase !== 'play' && s.phase !== 'find') path = null;
    else if (t < mad) { cur = [R() * m.w, m.sky + R() * (m.deep - m.sky)]; path = [cur, [R() * m.w, m.sky + R() * (m.deep - m.sky + 0.5)]]; i = 1; }
    else if (s.idle > 1.2 && (path = s.answer())) { i = 1; cur = path[0].slice(); }
  }
  return { s, t };
}
const from = Number(process.argv[2]) || 0, to = Number(process.argv[3]) || 36;
Object.keys(SCREENS).forEach((k) => { for (let n = from; n < to; n++) { const lv = core.makeLevel(n); lv.tasks.concat(core.finale(lv)).forEach((q, i, all) => {
  const map = () => core.makeMap(q, core.size(SCREENS[k]), n * 10 + (i === all.length - 1 ? 7 : i), i === all.length - 1 ? q.hard : lv.hard), m = map();
  check(k + ' ' + n + '.' + i + ' ' + q.type + ': план складено', !m.failed);
  const folk = core.critters(m, q.type, n); check(k + ' ' + n + '.' + i + ' мешканці землі не заважають', folk.length <= 4 && folk.every((z) => m.pockets.every((p) => core.pocketGap(p, z.x, z.y) >= 0.8) && m.gems.every((g) => Math.hypot(g.x - z.x, g.y - z.y) >= 1.6)));
  const a = play(q, m, 0); check(k + ' ' + n + '.' + i + ' ' + q.type + ': проходиться за підказкою без помилок', a.s.done && !a.lost && (a.s.misses === 0 || q.type === 'order'));
  if (n < 18 && (i === 0 || i === all.length - 1)) { const b = play(q, map(), 25); check(k + ' ' + n + '.' + i + ' ' + q.type + ': навмання не ламається', b.s.done && !b.lost); }
}); } });

check('шість різних фінішів', new Set([0, 1, 2, 3, 4, 5].map((n) => { const q = core.finale(core.makeLevel(n)); return q.type + !!q.stones; })).size === 6);

// --- прогрес і файли ---
const p = core.load('{"level":14,"ease":0}'); core.adapt(p, 1, 0); check('важко — легше', p.ease === 1); core.adapt(p, 3, 0); check('легко — назад', p.ease === 0);
check('зіпсоване збереження', core.load('{').level === 0 && core.load(null).level === 0);
check('дві вкладки', core.merge(core.load('{"level":3,"stars":{"1":2}}'), '{"level":5,"stars":{"1":3}}').stars[1] === 3);
const sw = read('sw.js');
[...sw.matchAll(/'\.\/([^']+)'/g)].forEach((f) => check('файл із кешу є: ' + f[1], fs.existsSync(path.join(__dirname, '..', f[1]))));
check('чужих кешів не чіпає', sw.includes("indexOf('rd-')"));
check('без системного голосу й мережі', !/speechSynthesis|https?:\/\/|fetch\(|XMLHttpRequest/.test(['main', 'core', 'sim', 'art', 'audio', 'stats'].map((f) => read('js/' + f + '.js')).join('')));
check('ім’я дитини не звучить', !/"Ромчик!"/.test(read('js/voice-data.js')));
done();
