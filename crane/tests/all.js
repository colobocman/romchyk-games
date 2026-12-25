const { check, done } = require('./t.js');
const core = require('../js/core.js'), sim = require('../js/sim.js');
const N = 180, bad = [];
for (let n = 0; n < N; n++) {
  const lv = core.makeLevel(n);
  lv.tasks.forEach((k) => {
    const nums = k.items.map((i) => i.num);
    if (k.items.length > 6) bad.push(n + ' не влізе на склад');
    if (lv.type === 'tower') {
      const row = k.given.concat(k.want), step = row[1] - row[0];
      if (row.some((x, i) => x < 0 || x > 60 || (i && x - row[i - 1] !== step))) bad.push(n + ' ряд ' + row);
      if (k.want.some((x) => nums.filter((y) => y === x).length !== 1)) bad.push(n + ' блоки ряду');
    }
    if (lv.type === 'load' || lv.type === 'bridge') { if (!core.subset(nums, k.need)) bad.push(n + ' не складається ' + k.need); if (nums.includes(k.need)) bad.push(n + ' готова відповідь ' + k.need); if (k.need > 50) bad.push(n + ' понад 50'); }
    if (lv.type === 'bridge' && k.need > 10) bad.push(n + ' задовгий міст');
    if (lv.type === 'smash') {
      if (new Set(k.cols).size !== k.cols.length || !k.cols.includes(k.num) || k.cols.length < 3 || k.cols.length > 4 || k.cols.some((x) => x < 1)) bad.push(n + ' стіни ' + k.cols);
      if (k.kind === 'plus' && k.a + k.b !== k.num || k.kind === 'minus' && k.a - k.b !== k.num) bad.push(n + ' приклад ' + k.text);
    }
    if (lv.type === 'word') { const left = k.items.map((i) => i.label); [...k.word].forEach((l) => { const i = left.indexOf(l); if (i < 0) bad.push(n + ' літера ' + l); left.splice(i, 1); }); }
    if (lv.type === 'sort' && k.items.some((i) => (k.tens ? String(Math.floor(i.num / 10)) : i.label[0]) !== i.bin || !k.bins.includes(i.bin))) bad.push(n + ' ящики');
  });
}
check('рівні правильні: ' + bad.slice(0, 6).join('; '), !bad.length);
check('шість різних місій поспіль', new Set([0, 1, 2, 3, 4, 5].map(core.typeAt)).size === 6);
for (let n = 0; n < 20; n++) check('наступний кран інший', core.makeLevel(n).crane !== core.makeLevel(n + 1).crane);
check('той самий рівень — ті самі завдання', JSON.stringify(core.makeLevel(33)) === JSON.stringify(core.makeLevel(33)));

// --- фізика: проходимо рівні по-справжньому ---
let seed = 11; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const RACK = (i) => [8 + (i % 3 - 1) * 1.62, 0.78 + Math.floor(i / 3) * 1.66];
function play(n, mad) { // mad — стільки секунд дитина тягає що попало, далі кран допомагає сам
  const lv = core.makeLevel(n), s = sim.create(lv), seen = {};
  let t = 0, hold = 0, x = 0, y = 0;
  while (!s.done && t < 400) {
    s.layout({ rack: RACK, jib: lv.type === 'tower' ? Math.max(6.9, s.top() + 3.7) : 6.9 });
    s.step(1 / 60).forEach((e) => { seen[e.type] = (seen[e.type] || 0) + 1; });
    t += 1 / 60;
    if (s.items.some((i) => ![i.x, i.y, i.a].every(isFinite) || i.y < -12)) return { lost: true, s, seen };
    if (t < mad) {
      if (s.held && !s.busy()) { if (R() < 0.05) { x = R() * 12 - 5; y = R() * 7; } s.pull(x, y); if ((hold -= 1 / 60) < 0) s.release(); }
      else if (!s.held && R() < 0.04) { const i = s.items[Math.floor(R() * s.items.length)]; if (i && s.canGrab(i)) { s.grab(i); hold = R() * 2; x = R() * 9 - 4; y = 2 + R() * 5; } }
    } else if (s.held && !s.busy()) s.release();
    else if (!s.held && s.idle > 1.4) { const a = s.answer(); if (a && s.canGrab(a.it)) s.carry(a.it, a.x); }
  }
  return { s, seen, t };
}
for (let n = 0; n < 36; n++) { const r = play(n, 0); check('рівень ' + n + ' проходиться без помилок', r.s.done && r.s.stars() === 3); }
for (let n = 0; n < 18; n++) { const r = play(n, 40); check('навмання рівень ' + n + ' не ламається', !r.lost && r.s.done && r.s.stars() >= 1); }
{ // вежа справді падає, а блоки повертаються на склад
  const s = sim.create(core.makeLevel(0)); s.layout({ rack: RACK, jib: 9 });
  const run = (sec) => { let e = []; for (let i = 0; i < sec * 60; i++) e = e.concat(s.step(1 / 60)); return e.map((q) => q.type); };
  run(0.5); const a = s.answer(); s.carry(a.it, 1.75); const ev = run(6);
  check('скраю не втримається', ev.includes('fell') || ev.includes('crash'));
  check('повернувся на склад', a.it.state === 'rack');
  const w = s.items.filter((i) => i.num !== s.nextNum())[0]; s.carry(w, 0);
  check('чуже число відскакує', run(5).includes('wrong') && w.state === 'rack');
}

check('збереження: зіпсоване', core.load('{oops').level === 0 && core.load(null).level === 0 && core.load('{"level":-3,"stars":{"x":9,"1":7}}').level === 0);
{ const p = core.merge(core.load('{"level":3,"stars":{"0":3,"1":1}}'), '{"level":9,"stars":{"1":2}}'); check('збереження: дві вкладки', p.level === 9 && p.stars[0] === 3 && p.stars[1] === 2); }

// --- голос, кеш, правила ---
const fs = require('fs'), path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const voice = require('../js/voice-data.js'), main = read('js/main.js'), html = read('index.html'), sw = read('sw.js');
[...main.matchAll(/'([А-ЯІЇЄҐ][^']*(?:!|\?|\.\.\.))'/g)].forEach((m) => check('запис: ' + m[1], voice[m[1]]));
const words = core.WORDS.concat(...Object.values(core.PORT)).map((w) => w[0]);
words.forEach((w) => { check('слово ' + w, voice[w[0] + w.slice(1).toLowerCase() + '!']); });
core.WORDS.forEach((w) => [...w[0]].forEach((l) => check('літера ' + l, voice[l])));
core.LETTERS.forEach((l) => check('літера ' + l, voice[l]));
const wait = []; for (let i = 1; i <= 60; i++) if (!voice[i + '!']) wait.push(i);
if (wait.length) console.log('числа без голосу (гра про них мовчить):', wait[0] + '…' + wait[wait.length - 1]);
check('числа до десяти озвучено', !wait.some((i) => i < 11));
[...html.matchAll(/<script src="([^"]+)"/g)].forEach((m) => check('у кеші: ' + m[1], sw.includes("'./" + m[1] + "'")));
[...sw.matchAll(/'\.\/([^']+)'/g)].forEach((m) => check('файл є: ' + m[1], fs.existsSync(path.join(__dirname, '..', m[1]))));
check('чужих кешів не чіпає', /indexOf\('rc-'\)/.test(sw));
check('перша версія окремо: кеш, збереження', sw.includes('v1') && /rc1-/.test(read('v1/sw.js')) && /'rc_progress'/.test(read('v1/js/main.js')) && /'rc2_progress'/.test(main));
check('бере лише зі свого кешу', !/caches\.match/.test(sw));
check('меню не зберігає файлів крана', read('../sw.js').includes('crane\\/'));
check('системного голосу немає', !/speechSynthesis|SpeechSynthesis/.test(main + html + read('js/audio.js')));
check('без мережі', !/fetch\(|XMLHttpRequest|https?:\/\//.test(main + read('js/stats.js') + read('js/core.js') + read('js/sim.js')));
done();
