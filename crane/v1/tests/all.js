const { check, done } = require('./t.js');
const core = require('../js/core.js');
const N = 300;
const bad = [], stuck = [], wrongKept = [], twin = [];
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
for (let n = 0; n < N; n++) {
  const lv = core.makeLevel(n);
  if (lv.rows > 5 || lv.cols > 4) bad.push(n + ' не влізе на екран');
  if (lv.cols > 1 && (lv.mission === 'rocket' || lv.mission === 'lighthouse')) bad.push(n + ' широка ракета');
  if (n && core.makeLevel(n - 1).kind === lv.kind) twin.push(n);
  lv.slots.forEach((s) => {
    const q = s.ask;
    if (!q) return;
    if (new Set(s.pile.map((b) => b.key)).size !== s.pile.length || s.pile.filter((b) => b.key === s.key).length !== 1) bad.push(n + ' варіанти ' + s.key);
    if (s.pile.length < 2 || s.pile.length > 4) bad.push(n + ' скільки варіантів');
    if (lv.kind === 'sum' && ((q.minus ? q.a - q.b : q.a + q.b) !== q.num || q.a < 1 || q.a > 10 || q.b < 1 || q.b > 9 || q.num > 10)) bad.push(n + ' приклад');
    if (lv.kind === 'first' && q.word[0] !== s.key) bad.push(n + ' перша літера');
  });
  if (lv.kind === 'order') lv.slots.forEach((s) => { if (+s.key < 1 || +s.key > 10) bad.push(n + ' цифра ' + s.key); });
  if (lv.blocks && lv.blocks.length > 6) bad.push(n + ' забагато блоків');
  // дитина ставить усе правильно
  const r = core.createRun(lv); let guard = 0;
  while (r.next() && guard++ < 20) r.drop(r.answer(), r.open().filter((s) => s.key === r.answer().key)[0]);
  if (!r.roof || r.wrong) stuck.push(n);
  // тицяє навмання: хибне не лягає, але будинок однаково добудується
  const m = core.createRun(lv); guard = 0;
  while (m.next() && guard++ < 3000) {
    const p = m.pile(), b = p[Math.floor(rnd() * p.length)], s = m.slotAt(rnd() * lv.cols), was = m.placed.length, res = m.drop(b, s);
    if (res === 'wrong' && m.placed.length !== was) wrongKept.push(n);
  }
  if (!m.roof) stuck.push(n + ' навмання');
}
check('рівні правильні: ' + bad.slice(0, 5).join('; '), !bad.length);
check('завжди можна добудувати: ' + stuck.slice(0, 5), !stuck.length);
check('хибний блок не лягає', !wrongKept.length);
check('сусідні рівні різні: ' + twin.slice(0, 5), !twin.length);
check('перші сім завдань різні', new Set([0, 1, 2, 3, 4, 5, 6].map(core.kindAt)).size === 7);
check('перші п\'ять будівель різні', new Set([0, 1, 2, 4].map((n) => core.makeLevel(n).mission)).size === 4);
for (let n = 0; n < 20; n++) check('наступний кран інший', core.makeLevel(n).crane !== core.makeLevel(n + 1).crane);
check('той самий рівень — ті самі блоки', JSON.stringify(core.makeLevel(33)) === JSON.stringify(core.makeLevel(33)));
{ // однакові літери взаємозамінні: у МАМА будь-яка М стає на будь-яке місце М
  let n = 0; while (!(core.makeLevel(n).word && core.makeLevel(n).word[0] === 'МАМА')) n++;
  const lv = core.makeLevel(n), r = core.createRun(lv), ms = lv.blocks.filter((b) => b.key === 'М');
  check('МАМА', r.drop(ms[1], lv.slots[0]) === 'ok' && r.drop(ms[0], lv.slots[2]) === 'ok');
}
check('збереження: зіпсоване', core.load('{oops').level === 0 && core.load(null).level === 0 && core.load('{"level":-3}').level === 0);
check('збереження: дві вкладки', core.merge(core.load('{"level":3}'), '{"level":9}').level === 9);

// --- голос, кеш, правила ---
const fs = require('fs'), path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const voice = require('../js/voice-data.js'), main = read('js/main.js'), html = read('index.html'), sw = read('sw.js');
[...main.matchAll(/'([А-ЯІЇЄҐ][^']*(?:!|\?|\.\.\.))'/g)].forEach((m) => check('запис: ' + m[1], voice[m[1]]));
['Скільки буде', 'Знайди букву', 'Три', 'Два', 'Один'].concat(core.LETTERS).forEach((l) => check('запис ' + l, voice[l]));
core.WORDS.forEach((w) => { check('слово ' + w[0], voice[w[0][0] + w[0].slice(1).toLowerCase() + '!']); [...w[0]].forEach((l) => check('літера слова ' + l, voice[l])); });
for (let i = 1; i < 10; i++) check('приклад ' + i, voice[i + ' плюс'] && voice[i + '?'] && voice[i + '!'] && voice[i + 1 + ' мінус']);
[...html.matchAll(/<script src="([^"]+)"/g)].forEach((m) => check('у кеші: ' + m[1], sw.includes("'./" + m[1] + "'")));
[...sw.matchAll(/'\.\/([^']+)'/g)].forEach((m) => check('файл є: ' + m[1], fs.existsSync(path.join(__dirname, '..', m[1]))));
check('чужих кешів не чіпає', /indexOf\('rc1-'\)/.test(sw));
check('бере лише зі свого кешу', !/caches\.match/.test(sw));
check('меню не зберігає файлів крана', read('../../sw.js').includes('crane\\/'));
check('системного голосу немає', !/speechSynthesis|SpeechSynthesis/.test(main + html + read('js/audio.js')));
check('без мережі', !/fetch\(|XMLHttpRequest|https?:\/\//.test(main + read('js/stats.js') + read('js/core.js')));
done();
