const fs = require('fs'), path = require('path');
const at = (f) => path.join(__dirname, '..', f), read = (f) => fs.readFileSync(at(f), 'utf8');
global.window = {};
require('../news.js'); require('../voice.js');
let bad = 0, n = 0;
const check = (name, ok) => { n++; if (!ok) { bad++; console.log('FAIL:', name); } };
const sw = read('sw.js'), ids = [];
require('../awards.js');
const A = window.AWARDS;
window.GAMES.forEach((g) => check(g.id + ': 12 різних нагород', A.list(g.id).length === A.STEPS.length && new Set(A.list(g.id)).size === 12));
check('нагороди за рівнями', A.won('romchyk-crane', 0).length === 0 && A.won('romchyk-crane', 3).length === 3 && A.won('romchyk-crane', 4).length === 3 && A.won('romchyk-crane', 99).length === 12);
['crane/js', 'tunnel/js', '../romchyk-racing/js', '../romchyk-road/js', '../romchyk-train/js', '../romchyk-farm', '../romchyk-game'].forEach((d) => {
  if (fs.existsSync(at(d + '/stats.js'))) check('stats.js той самий: ' + d, read(d + '/stats.js') === read('stats.js'));
});
window.GAMES.forEach((g) => check(g.id + ': є в статистиці', read('stats.js').includes("'" + g.id + "'")));
check('сусідні ігри повз кеш меню', /crane\|tunnel/.test(read('sw.js')));
window.GAMES.forEach((g) => {
  check(g.id + ': назву озвучено', window.VOICE[g.say || g.name]);
  [g.pic].concat(g.news.map((x) => x.pic)).forEach((p) => { check('кадр ' + p, fs.existsSync(at('pics/' + p + '.jpg'))); check('у кеші ' + p, sw.includes("'./pics/" + p + ".jpg'")); });
  g.news.forEach((x) => { ids.push(x.id); if (!window.VOICE[x.text]) console.log('ще не начитано:', x.text); });
});
window.GAMES.filter((g) => g.old).forEach((g) => { // попередня версія лежить поруч і не змішується з новою
  const dir = g.path ? at(g.path + g.old.path) : at('../' + g.id + '/' + g.old.path);
  if (!g.path && !fs.existsSync(at('../' + g.id))) return; // сусідній репозиторій не завантажено
  check(g.id + ': стара версія є', fs.existsSync(dir + 'index.html'));
  const cache = (f) => /'(r[a-z]\d?-)v\d+'/.exec(fs.readFileSync(f, 'utf8'))[1];
  check(g.id + ': у старої версії свій кеш', cache(dir + 'sw.js') !== cache(dir + '../sw.js'));
  check(g.id + ': нова не чіпає теку старої', fs.readFileSync(dir + '../sw.js', 'utf8').includes('v1'));
});
check('id новинок унікальні', new Set(ids).size === ids.length);
[...sw.matchAll(/'\.\/([^']+)'/g)].forEach((m) => check('файл із кешу є: ' + m[1], fs.existsSync(at(m[1]))));
check('чужих кешів не чіпає', /indexOf\('rm-'\)/.test(sw));
check('без системного голосу й мережі', !/speechSynthesis|https?:\/\/|fetch\(|XMLHttpRequest/.test(read('app.js') + read('news.js') + read('awards.js') + read('stats.js')));
console.log(bad ? 'FAILED ' + bad : 'OK: ' + n);
process.exit(bad ? 1 : 0);
