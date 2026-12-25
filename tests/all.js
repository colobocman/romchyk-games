const fs = require('fs'), path = require('path');
const at = (f) => path.join(__dirname, '..', f), read = (f) => fs.readFileSync(at(f), 'utf8');
global.window = {};
require('../news.js'); require('../voice.js');
let bad = 0, n = 0;
const check = (name, ok) => { n++; if (!ok) { bad++; console.log('FAIL:', name); } };
const sw = read('sw.js'), ids = [];
check('шість ігор: сітку в index.html розраховано саме на них', window.GAMES.length === 6);
window.GAMES.forEach((g) => {
  check(g.id + ': назву озвучено', window.VOICE[g.say || g.name]);
  [g.pic].concat(g.news.map((x) => x.pic)).forEach((p) => { check('кадр ' + p, fs.existsSync(at('pics/' + p + '.jpg'))); check('у кеші ' + p, sw.includes("'./pics/" + p + ".jpg'")); });
  g.news.forEach((x) => { ids.push(x.id); if (!window.VOICE[x.text]) console.log('ще не начитано:', x.text); });
});
check('id новинок унікальні', new Set(ids).size === ids.length);
[...sw.matchAll(/'\.\/([^']+)'/g)].forEach((m) => check('файл із кешу є: ' + m[1], fs.existsSync(at(m[1]))));
check('чужих кешів не чіпає', /indexOf\('rm-'\)/.test(sw));
check('без системного голосу й мережі', !/speechSynthesis|https?:\/\/|fetch\(|XMLHttpRequest/.test(read('app.js') + read('news.js')));
console.log(bad ? 'FAILED ' + bad : 'OK: ' + n);
process.exit(bad ? 1 : 0);
