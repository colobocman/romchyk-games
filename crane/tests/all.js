const { check, done } = require('./t.js');
const core = require('../js/core.js'), sim = require('../js/sim.js');
const N = 360, bad = [];
let big = 0, seen = 0;
for (let n = 0; n < N; n++) for (let ease = 0; ease < 4; ease++) {
  const lv = core.makeLevel(n, ease), k = Math.floor(n / 8);
  lv.tasks.forEach((q) => {
    const nums = q.items.map((i) => i.num), no = (why) => bad.push(n + '/' + ease + ' ' + why);
    if (q.items.length > 6 && lv.type !== 'stack') no('не влізе на склад');
    if (!ease) { nums.concat(q.cols || []).forEach((x) => { if (x !== undefined) { seen++; if (x > 10) big++; } }); if (n < 16 && nums.concat(q.cols || []).some((x) => x > 10)) no('рано для великих чисел'); }
    if (lv.type === 'tower') {
      const row = q.given.concat(q.want), step = row[1] - row[0];
      if (row.some((x, i) => x < 1 || x > 50 || (i && x - row[i - 1] !== step)) || q.want.length < (step === 10 ? 3 : 4)) no('ряд ' + row);
      if (q.want.some((x) => nums.filter((y) => y === x).length !== 1)) no('блоки ряду');
      if (nums.length <= q.want.length) no('немає зайвих');
    }
    if (lv.type === 'load' || lv.type === 'bridge') {
      const pick = core.subset(nums, q.need);
      if (!pick || pick.length !== q.count) no('не складається ' + q.need);
      if (nums.includes(q.need)) no('готова відповідь ' + q.need);
      if (q.need > (lv.type === 'bridge' || k < 7 ? 10 : 20)) no('завелика сума ' + q.need);
      if (k < 2 && q.count > 2) no('три числа зарано');
    }
    if (lv.type === 'smash' && q.kind === 'free') { if (q !== lv.tasks[lv.tasks.length - 1]) no('розвага не в кінці'); }
    else if (lv.type === 'smash') {
      if (new Set(q.cols).size !== q.cols.length || !q.cols.includes(q.num) || q.cols.length < 3 || q.cols.length > 4 || q.cols.some((x) => x < 1)) no('стіни ' + q.cols);
      if (q.kind !== 'next') {
        const t = q.text.replace(/−/g, '-'), parts = t.match(/\d+/g).map(Number);
        if (q.kind === 'gap' ? parts[0] + q.num !== parts[1] : eval(t) !== q.num) no('приклад ' + q.text);
        if (parts.concat(q.cols).some((x) => x > 10) || (k < 3 && parts.length > 2)) no('заскладно ' + q.text);
      }
    }
    if (lv.type === 'puzzle') {
      if (q.parts.length < 4 || q.parts.length !== q.items.length) no('картинка ' + q.name);
      if (q.parts.some((x) => x.y - x.h / 2 < -0.05 || x.y + x.h / 2 > 4.9 || Math.abs(x.x) + x.w / 2 > 2.4)) no('картинка завелика ' + q.name);
    }
    if (lv.type === 'stack' && (q.floors < 6 || q.floors > 10 || q.items.length !== q.floors)) no('поверхи');
    if (lv.type === 'word') {
      const left = q.items.map((i) => i.label);
      (q.row ? q.row.slice(q.given) : [...q.word]).forEach((l) => { const i = left.indexOf(l); if (i < 0) no('літера ' + l); left.splice(i, 1); });
      if (q.word && q.word !== 'РОМЧИК' && (q.word.length < 3 || q.word.length > 4)) no('довге слово ' + q.word);
    }
    if (lv.type === 'sort' && q.items.some((i) => (q.tens ? String(Math.floor(i.num / 10)) : q.sums ? String(eval(i.label.replace('−', '-'))) : i.label[0]) !== i.bin || !q.bins.includes(i.bin))) no('ящики');
  });
}
{ // великі числа приходять потроху й не купою
  const top = (n) => Math.max(0, ...core.makeLevel(n).tasks.flatMap((q) => q.items.map((i) => i.num || 0).concat(q.cols || [], q.need || 0)));
  let hard = 0; for (let n = 0; n < 160; n++) { if (top(n) > 30) hard++; let near = 0; for (let i = n; i < n + 8; i++) if (top(i) > 14) near++; if (near > 2) bad.push(n + ' купа великих чисел: ' + near); }
  check('великі числа не купою: ' + bad.slice(0, 5).join('; '), !bad.length); check('понад 30 — рідкість: ' + hard, hard <= 5);
}
check('числа понад десять — зрідка: ' + Math.round(big / seen * 100) + '%', big / seen < 0.3);
check('починаємо з ТАТО, МАМА, БАБА, РОМЧИК', [3, 11].map((n) => core.makeLevel(n).tasks.map((q) => q.word).filter(Boolean)).join() === 'ТАТО,МАМА,БАБА,РОМЧИК');
check('рівні правильні: ' + bad.slice(0, 6).join('; '), !bad.length);
check('вісім різних місій поспіль', new Set([0, 1, 2, 3, 4, 5, 6, 7].map(core.typeAt)).size === 8);
for (let n = 0; n < 20; n++) check('наступний кран інший', core.makeLevel(n).crane !== core.makeLevel(n + 1).crane);
check('той самий рівень — ті самі завдання', JSON.stringify(core.makeLevel(33)) === JSON.stringify(core.makeLevel(33)));

// --- фізика: проходимо рівні по-справжньому ---
let seed = 11; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const RACK = (i) => [8 + (i % 3 - 1) * 1.62, 0.78 + Math.floor(i / 3) * 1.66];
const TALL = (i) => [(i % 3 - 1) * 3, -2.75 - Math.floor(i / 3) * 2.1]; // телефон сторч: склад під майданчиком
function play(n, mad, tall) { // mad — стільки секунд дитина тягає що попало, далі кран допомагає сам
  const lv = core.makeLevel(n), s = sim.create(lv), seen = {};
  let t = 0, hold = 0, x = 0, y = 0;
  while (!s.done && t < 400) {
    s.layout({ rack: tall ? TALL : RACK, jib: lv.type === 'tower' ? Math.max(6.9, s.top() + 3.7) : 6.9 });
    s.step(1 / 60).forEach((e) => { seen[e.type] = (seen[e.type] || 0) + 1; });
    t += 1 / 60;
    if (s.items.some((i) => ![i.x, i.y, i.a].every(isFinite) || i.y < -14)) return { lost: true, s, seen };
    if (t < mad) {
      if (s.held && !s.busy()) { if (R() < 0.05) { x = R() * 12 - 5; y = R() * 7; } s.pull(x, y); if ((hold -= 1 / 60) < 0) s.release(); }
      else if (!s.held && R() < 0.04) { const i = s.items[Math.floor(R() * s.items.length)]; if (i && s.canGrab(i)) { s.grab(i); hold = R() * 2; x = R() * 9 - 4; y = 2 + R() * 5; } }
    } else if (s.held && !s.busy()) s.release();
    else if (!s.held && s.idle > 1.4) { const a = s.answer(); if (a && s.canGrab(a.it)) s.carry(a.it, a.x); }
  }
  return { s, seen, t };
}
for (let n = 0; n < 64; n++) { const r = play(n, 0); check('рівень ' + n + ' проходиться без помилок', r.s.done && r.s.stars() === 3); }
for (let n = 0; n < 48; n++) { const r = play(n, 0, true); check('сторч рівень ' + n + ' проходиться без помилок', r.s.done && r.s.stars() === 3); }
for (let n = 0; n < 24; n++) { const r = play(n, 40); check('навмання рівень ' + n + ' не ламається', !r.lost && r.s.done && r.s.stars() >= 1); }
{ // вагонам, вагам і складності
  const p = core.load('{"level":14,"ease":0}'); core.adapt(p, 1, 0); check('важко — легше', p.ease === 1); core.adapt(p, 3, 0); check('легко — назад', p.ease === 0);
  check('гості й ніч зберігаються', (() => { const q = core.load('{"guests":["🦋","x"],"night":true}'); return q.guests.join() === '🦋' && q.night && core.merge(q, '{"guests":["🐦"]}').guests.length === 2; })());
  check('прикраси: три різні', new Set(core.giftsFor(7)).size === 3);
  check('прикраси зберігаються', core.load(JSON.stringify({ level: 2, gifts: { 1: core.GIFTS[0], 5: '<b>' } })).gifts[1] === core.GIFTS[0] && !core.load('{"gifts":{"5":"<b>"}}').gifts[5]);
}
for (const n of [2, 10, 18, 26, 34]) for (const wrong of [0, 1]) for (const pace of [0.02, 0.06]) { // кулю повільно тягнуть просто на стіну: удар є завжди
  const s = sim.create(core.makeLevel(n)); let ev = [];
  const run = (sec) => { for (let i = 0; i < sec * 60; i++) { s.layout({ rack: RACK, jib: 6.9 }); ev = ev.concat(s.step(1 / 60).map((q) => q.type)); } };
  run(1.5);
  const at = s.cols.map((c) => c.x).filter((x) => (x === s.answer().x) !== !!wrong);
  at.forEach((x) => { if (ev.includes('boom')) return; ev = []; s.grab(s.items[0]); for (let y = 3.4; y > 1; y -= pace) { s.pull(x, y); run(1 / 60); } run(4); s.release(); run(1.5); check('куля впритул, рівень ' + n + (wrong ? ' чужа' : ' своя') + ' ' + x, ev.filter((e) => e === (wrong ? 'clang' : 'boom')).length === 1); });
}
{ // картинка: відпустив над своїм місцем зависоко — деталь стає, помилки немає
  const s = sim.create(core.makeLevel(4)), run = (sec) => { for (let i = 0; i < sec * 60; i++) { s.layout({ rack: RACK, jib: 7.7 }); s.step(1 / 60); } };
  run(0.5); const wall = s.items.find((i) => i.w === 2.8);
  s.grab(wall); for (let i = 0; i < 120; i++) { s.pull(0.3, 5); run(1 / 60); } s.release(); run(1);
  check('деталь опустилась сама', wall.state === 'locked' && s.slips === 0);
}
for (const level of [7, 15, 23, 31, 39, 47, 55]) for (const every of [0.3, 0.7, 1.9]) { // висока вежа: дотики не дивлячись усе одно ведуть угору
  const s = sim.create(core.makeLevel(level)); let row = 0, worst = 0, time = 0, next = 0;
  while (!s.done && time < 200) { s.layout({ rack: RACK, jib: 9 }); s.step(1 / 60).forEach((e) => { if (e.type === 'miss') worst = Math.max(worst, ++row); if (e.type === 'stacked') row = 0; }); time += 1 / 60; if (time > next) { next = time + every; s.drop(); } }
  check('висока вежа ' + level + ' дотиками щоразу через ' + every + ' с: ' + worst + ' повз поспіль', s.done && worst <= 3);
}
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
const spare = [...main.matchAll(/pick\(('[^)]*')\)/g)].map((m) => m[1].split("', '").map((x) => x.replace(/'/g, ''))); // чекають запису, мають запасну фразу
spare.forEach((a) => check('запасна фраза: ' + a, voice[a[a.length - 1]]));
const may = new Set(spare.flatMap((a) => a.slice(0, -1)).concat('Прямокутник!', 'Круг!', 'Трикутник!', 'Збери торт!', 'Збери бургер!', 'Обережно, вітер!', 'Дві вежі!', 'Вежа на кораблі!')); // назви фігур: доки не начитано, мовчать
[...main.matchAll(/'([А-ЯІЇЄҐ][^']*(?:!|\?|\.\.\.))'/g)].forEach((m) => { if (!may.has(m[1])) check('запис: ' + m[1], voice[m[1]]); });
const words = core.WORDS.concat(...Object.values(core.PORT)).map((w) => w[0]);
const mute = [...new Set(words)].filter((w) => !voice[w[0] + w.slice(1).toLowerCase() + '!']);
if (mute.length) console.log('слова без голосу (гра читає їх по літерах):', mute.join(' '));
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
check('меню не зберігає файлів крана', read('../sw.js').includes('(crane|tunnel)\\/'));
check('системного голосу немає', !/speechSynthesis|SpeechSynthesis/.test(main + html + read('js/audio.js')));
check('без мережі', !/fetch\(|XMLHttpRequest|https?:\/\//.test(main + read('js/stats.js') + read('js/core.js') + read('js/sim.js')));
done();
