(function (root) {
  'use strict';
  const core = root.core, audio = root.audio, art = root.art, sim = root.sim;
  if (!core || !audio || !art || !sim || !root.music || !window.planck) { if (root.fileLost) root.fileLost(); return; }

  const KEY = 'rc2_progress', SOUND = 'rc_sound', M = 50; // одиниць малюнка в метрі
  const PRAISE = ['Молодець!', 'Супер!', 'Чудово!', 'Так тримати!', 'Оце так!', 'Клас!', 'Фантастика!', 'Точно в ціль!'];
  const THEMES = {
    day: { sky: ['#5bb5f5', '#dff4ff'], far: '#a9d8b8', near: '#7cc65a', soil: '#c9a26a', decor: ['🌳', '🌻', '🌲', '🌷'] },
    autumn: { sky: ['#f7b267', '#fff0d0'], far: '#e0a458', near: '#c98b3c', soil: '#a9743f', decor: ['🍁', '🎃', '🌳', '🍄'] },
    winter: { sky: ['#8ec5ea', '#f0f9ff'], far: '#b9d8ec', near: '#eef7fc', soil: '#c3d6e2', decor: ['🌲', '⛄', '🎄', '🌲'], snow: true },
    beach: { sky: ['#3fb8f0', '#d5f5ff'], far: '#4cc3e0', near: '#f7e2a0', soil: '#e3c57c', decor: ['🌴', '⛱️', '🐚', '🌴'] },
    night: { sky: ['#141d47', '#46579c'], far: '#2b3b6e', near: '#33467f', soil: '#27355f', decor: ['🌲', '🍄', '🌲', '🦉'], dark: true },
    candy: { sky: ['#ff9ec7', '#fff0f7'], far: '#ffc9de', near: '#c8efc0', soil: '#f3b6cf', decor: ['🍭', '🧁', '🍩', '🍦'] },
    space: { sky: ['#0b1030', '#3b2a6b'], far: '#3a2f6e', near: '#6f6a8f', soil: '#565173', decor: ['🪐', '🌟', '🛰️', '☄️'], dark: true },
    jungle: { sky: ['#4fc3b0', '#e8fbe0'], far: '#7cc49a', near: '#3f9b4b', soil: '#8a6a43', decor: ['🌴', '🌺', '🌿', '🦜'] },
    sunset: { sky: ['#6a4c9c', '#ffb38a'], far: '#8d5a97', near: '#6b8e4e', soil: '#8a6a4f', decor: ['🌳', '🌲', '🌻', '🌳'] }
  };
  const GOLD = ['#ffd000', '#fff3a0', '#ff9500'], PARTY = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#ff8fab'], DUST = ['#d7ccc8', '#bcaaa4', '#efebe9'];

  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d'), back = document.createElement('canvas');
  const $ = function (id) { return document.getElementById(id); };
  let store = null;
  try { store = window.localStorage; } catch (e) { /* приватний режим */ }
  const read = function (k) { try { return store.getItem(k); } catch (e) { return null; } };
  const write = function (k, v) { try { store.setItem(k, v); } catch (e) { /* без збереження */ } };

  const progress = core.load(read(KEY));
  let state = 'menu'; // menu, city, play, win
  let t = 0, stateT = 0, lv = null, s = null, theme = THEMES.day, scr = null, cam = null, updateReady = false;
  let bits = [], floats = [], shake = 0, sag = 0, trolley = 0, spin = 0, helped = false, asked = false, misses = 0, doneT = 0, won = 0;
  let finger = null, hang = false; // hang — вантаж узяли дотиком, він висить і чекає, куди везти
  let scroll = 0, drag = null, fresh = -1, helps = 0, fin = null, dragged = false, mood = 0, streak = 0, guest = null, picked = null, skyBits = [];

  const clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  // Завдання на фініші: торкнись — і кран опускає гостинець. Порядок вільний, помилитись не можна.
  const PETS = [['🐻', '🍯'], ['🐰', '🥕'], ['🐶', '🦴'], ['🐱', '🐟'], ['🐵', '🍌'], ['🐭', '🧀'], ['🦔', '🍎'], ['🐼', '🎋']];
  const HOMES = ['🐱', '🐶', '🐰', '🐻', '🐼', '🦊', '🐸', '🐵'], TOYS = ['🧸', '🚗', '⚽', '🪁', '🎺', '🦖', '🚂', '🪀'], BLOOM = ['🌻', '🌷', '🌳', '🌹', '🌴', '🍄'];
  const SHAPE = { rect: 'Прямокутник!', round: 'Круг!', tri: 'Трикутник!' };
  const STACK_SAY = { cake: 'Збери торт!', burger: 'Збери бургер!', wind: 'Обережно, вітер!', twin: 'Дві вежі!', boat: 'Вежа на кораблі!' };
  const FIN_SAY = { home: 'Сюрприз!', feed: 'Нагодуй звірят!', gift: 'Подарунок!', grow: 'Полий квіти!', boom: 'Салют на фініші!', pop: 'Оп!' };
  function setState(q) { state = q; stateT = 0; buttons(); }
  function buttons() {
    $('next').hidden = !(state === 'city' && stateT > (choosing() ? 5 : fresh >= 0 ? 1.6 : 0.2) || state === 'win' && stateT > 1.6);
    $('map').hidden = state !== 'play' || !!fin;
  }

  // --- камера: завжди видно майданчик і склад; що вища вежа, то далі відходимо ---
  function wantCam() {
    const need = lv.type === 'tower' ? Math.max(7.8, s.top() + 4.6) : lv.type === 'puzzle' ? 8.6 : 7.8, tall = scr.h > scr.w, lift = lv.type === 'stack' ? Math.max(0, s.top() - (tall ? 3.6 : 2.4)) : 0;
    const u = tall ? Math.min(scr.w / 10, scr.h / (need + 6.3)) : Math.min(scr.w / 17.2, scr.h / (need + 1.1));
    const spare = scr.h / u - need - (tall ? 6.3 : 1.1);
    return { u: u, x: tall ? 0 : lv.type === 'stack' ? 0.6 : 2.7, lift: lift, low: (tall ? (lv.type === 'smash' ? -3.6 : lv.type === 'stack' ? -2 : -6.3) - spare * (lv.type === 'stack' ? 0.15 : 0.35) : -1.1 - spare * 0.3) + lift, tall: tall, need: need };
  }
  function layout(dt) {
    const w = wantCam(), k = !dt || !cam || cam.tall !== w.tall ? 1 : Math.min(1, dt * 2.5);
    cam = cam || w;
    cam = { u: cam.u + (w.u - cam.u) * k, x: w.x, low: cam.low + (w.low - cam.low) * k, lift: cam.lift + (w.lift - cam.lift) * k, tall: w.tall, need: w.need };
    const top = cam.low + scr.h / cam.u;
    s.layout({ jib: Math.max(5.8, Math.min(top - 1, w.need - 0.9 + (w.tall ? 1.6 : 0) + cam.lift)), rack: cam.tall ? RACK_TALL : RACK_WIDE });
  }
  const RACK_WIDE = function (i) { return [8 + (i % 3 - 1) * 1.62, 0.78 + Math.floor(i / 3) * 1.66]; };
  const RACK_TALL = function (i) { return [(i % 3 - 1) * 3, -2.75 - Math.floor(i / 3) * 2.1]; };
  const rackScale = function (it) { return cam.tall ? Math.min(1.45, 2.75 / it.w, 1.6 / it.h) : Math.min(1.1, 1.46 / it.w, 1.3 / it.h); };
  const toWorld = function (e) { return [(e.clientX - scr.w / 2) / cam.u + cam.x, cam.low + (scr.h - e.clientY) / cam.u]; };
  const X = function (x) { return x * M; }, Y = function (y) { return -y * M; };

  function resize() {
    const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    scr = { w: w, h: h, dpr: dpr, top: $('safe').offsetHeight }; // top — смуга з вирізом камери
    cam = null; if (s) layout(0);
    paintBack();
  }

  function spark(x, y, n, colors, power) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.28, v = (1.2 + Math.random() * 4.4) * (power || 1);
      bits.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1, life: 0.5 + Math.random() * 0.7, c: colors[i % colors.length], r: 4 + Math.random() * 5 });
    }
    if (bits.length > 320) bits.splice(0, bits.length - 320);
  }
  // Кажемо лише те, що начитано: числа після десяти поки мовчать.
  function say(parts, queue) {
    const V = root.voiceData, list = [].concat(parts);
    const have = V ? list.filter(function (k) { return V[k]; }) : list;
    if (have.length) audio.speak(have, queue);
  }
  // Перша фраза, яку вже начитано; остання — запасна, вона є завжди.
  function pick() { const V = root.voiceData || {}, a = Array.from(arguments); return a.filter(function (k) { return V[k]; })[0] || a[a.length - 1]; }
  const wordKey = function (w) { return w[0] + w.slice(1).toLowerCase() + '!'; };

  // --- рівень ---
  // Легкий відгук телефона на дотик, де він є.
  function buzz(ms) { try { if (navigator.vibrate && sound < 2) navigator.vibrate(ms); } catch (e) { /* не вміє — то й не вміє */ } }
  function good(it, power) { if (it) it.pop = t; mood = 1.1; buzz(power || 12); if (++streak % 5 === 0) { spark(0, s.top() + 1.5, 46, PARTY, 1.6); audio.sfx('turbo'); } }
  function openLevel(n) {
    if (updateReady) { location.reload(); return; }
    lv = core.makeLevel(n, progress.ease);
    s = sim.create(lv);
    theme = THEMES[lv.theme];
    bits = []; floats = []; finger = null; hang = false; helped = asked = false; misses = 0; won = 0; fresh = -1; helps = 0; fin = null; mood = streak = 0; trolley = 1.5;
    guest = { wait: 9 + Math.random() * 9, pic: core.GUESTS.filter(function (g) { return progress.guests.indexOf(g) < 0; })[0] || core.GUESTS[n % core.GUESTS.length] }; cam = null;
    layout(0);
    paintBack();
    audio.stopScenes();
    audio.playMusic(['city', 'rails', 'sea', 'mountains'][n % 4]);
    audio.sfx('honk');
    setState('play');
  }
  const task = function () { return lv.tasks[s.task]; };
  function ask() {
    const k = task();
    if (fin) say(fin.kind === 'home' ? pick('Засели звірят у будинок!', 'Сюрприз!') : FIN_SAY[fin.kind]);
    else if (lv.type === 'tower') say(s.roof ? 'Збудуй!' : [pick('Постав блок на вежу!', 'Збудуй!'), 'Яка цифра йде далі?']);
    else if (lv.type === 'load' || lv.type === 'bridge') say([lv.scale ? pick('Зрівняй ваги!', 'Порахуй...') : lv.type === 'bridge' ? pick('Збудуй міст!', 'Порахуй...') : pick('Навантаж рівно стільки!', 'Порахуй...'), k.need + '!']);
    else if (lv.type === 'puzzle') say(pick('Склади картинку!', 'Збудуй!'));
    else if (lv.type === 'stack') say([k.look && k.look !== 'plain' && root.voiceData && root.voiceData[STACK_SAY[k.look]] ? STACK_SAY[k.look] : ''].concat(pick('Торкнись, коли блок над вежею!', 'Торкнись, і блок упаде!', 'Збудуй!')).filter(Boolean));
    else if (k.row) say(pick('Продовж візерунок!', 'Далі йде...'));
    else if (lv.type === 'word') say([wordKey(k.word), 'Склади слово!']);
    else if (lv.type === 'sort') say(k.tens ? 'Знайди цифру...' : k.sums ? pick('Вези туди, де правильна відповідь!', 'Порахуй...') : 'Яка перша літера?');
    else if (k.kind === 'free') say('Бум!');
    else if (k.say) { // питання звучить цілим або ніяк
      const V = root.voiceData;
      say(V && k.say.some(function (q) { return !V[q]; }) ? 'Порахуй...' : ['Скільки буде'].concat(k.say));
    }
    else say(k.kind === 'next' ? 'Яка цифра йде далі?' : 'Порахуй...');
  }
  function sayItem(it) { if (it.kind === 'ball' || it.kind === 'roof') return; say(it.shape ? SHAPE[it.shape] : it.say ? it.say : it.pic ? wordKey(it.label) : it.num !== undefined ? it.num + '!' : it.label); }
  function learned(kind, id) { if (helped) helps++; if (root.stats && !helped) root.stats.answer(kind, id, !misses); misses = 0; helped = false; }

  function onEvent(e) {
    const it = e.it, k = task();
    if (['placed', 'letter', 'beam', 'part', 'sorted', 'stacked'].indexOf(e.type) >= 0) good(it);
    else if (e.type === 'boom') good(null, 35);
    else if (['wrong', 'clang', 'over', 'miss', 'crash'].indexOf(e.type) >= 0) { mood = -1.1; streak = 0; }
    if (e.type === 'task') { asked = helped = false; misses = 0; ask(); if (lv.type === 'load') audio.sfx('honk'); }
    else if (e.type === 'grab') { audio.sfx('winch'); sayItem(it); }
    else if (e.type === 'wrong') { audio.sfx('boing'); misses++; spark(it.x, it.y, 8, DUST); if (misses % 2 === 0) say('Майже! Спробуй ще раз!'); }
    else if (e.type === 'fell') { audio.sfx('land'); spark(it.x, Math.max(0, it.y - it.h / 2), 14, DUST); }
    else if (e.type === 'crash') { audio.sfx('crash'); say(['Ой-ой!', 'Нічого страшного!']); shake = 0.5; }
    else if (e.type === 'placed') {
      audio.sfx('place'); spark(it.x, it.y - it.h / 2, 12, GOLD); shake = 0.12;
      if (it.kind !== 'roof') { audio.star(s.items.filter(function (q) { return q.state === 'placed'; }).length); floats.push({ x: it.x, y: it.y, text: it.label, t: 0 }); learned('number', it.label); if (Math.abs(e.off) < 0.12) { say('Точно в ціль!'); spark(it.x, it.y, 16, PARTY); } }
    } else if (e.type === 'roof') { audio.sfx('ding'); say(PRAISE[lv.n % 4]); }
    else if (e.type === 'ready') audio.sfx('ding');
    else if (e.type === 'sum') { sag = 7; if (e.up) { audio.sfx('place'); say(e.sum + '!'); } }
    else if (e.type === 'over') { audio.sfx('wrong'); misses++; say(pick('Забагато!', 'Ой-ой!')); shake = 0.2; }
    else if (e.type === 'clang') { audio.sfx('clank'); misses++; shake = 0.2; spark(e.col.x, 1.6, 10, GOLD); if (misses > 1) say('Майже! Спробуй ще раз!'); }
    else if (e.type === 'boom') { audio.sfx('crash'); audio.sfx('land'); say(['Бум!', PRAISE[(lv.n + s.task) % 8]]); shake = 0.7; spark(e.col.x, 1.1, 46, DUST.concat(GOLD), 1.7); learned(k.kind === 'next' ? 'number' : 'math', k.text); }
    else if (e.type === 'knock') { audio.sfx(Math.random() < 0.5 ? 'land' : 'pop'); spark(e.x, e.y, 7, DUST.concat(GOLD)); shake = Math.max(shake, 0.2); mood = 0.8; }
    else if (e.type === 'wrecked') { audio.sfx('crash'); say(['Бум!', 'Фантастика!']); shake = 0.7; buzz(35); spark(0, 1.5, 60, PARTY, 1.8); }
    else if (e.type === 'part') { audio.sfx('place'); audio.star(Math.min(6, s.spots.filter(function (c) { return c.it; }).length)); spark(it.x, it.y, 12, GOLD); }
    else if (e.type === 'drop') audio.sfx('winch');
    else if (e.type === 'miss') { audio.sfx('boing'); if (s.slips % 2) say('Ой-ой!'); else say('Нічого страшного!'); }
    else if (e.type === 'stacked') {
      shake = 0.14; audio.star(Math.min(6, it.num)); floats.push({ x: it.x, y: it.y, text: it.label, t: 0 });
      if (e.spot) { audio.sfx('ding'); spark(it.x, it.y - 0.5, 26, PARTY, 1.3); say(e.run === 2 ? [it.num + '!', 'Точно в ціль!'] : it.num + '!'); } else { audio.sfx('place'); spark(it.x, it.y - 0.5, 12, DUST); say(it.num + '!'); }
    }
    else if (e.type === 'letter') { audio.sfx('place'); audio.star(Math.min(6, s.cells.filter(function (c) { return c.it; }).length)); say(it.label); spark(it.x, 1, 10, GOLD); if (!it.pic) learned('letter', it.label); }
    else if (e.type === 'beam') { audio.sfx('clank'); shake = 0.12; spark(it.x, -0.1, 10, GOLD); if (e.used < k.need) say(e.used + '!'); }
    else if (e.type === 'sorted') { audio.sfx('place'); spark(it.x, 1, 12, GOLD); audio.star(Math.min(6, s.items.filter(function (q) { return q.state === 'locked'; }).length)); s.bins.forEach(function (b) { if (b.key === it.bin) b.hop = 0.35; }); learned(it.pic ? 'letter' : it.say ? 'math' : 'number', it.pic ? it.bin : it.label); }
    else if (e.type === 'taskdone') {
      doneT = t; finger = null; hang = false;
      if (lv.type === 'load') { learned('math', '= ' + k.need); audio.sfx(lv.scale ? 'gift' : 'honk'); say([PRAISE[(lv.n + s.task) % 8]].concat(lv.scale ? [] : 'Поїхали!'), true); }
      else if (lv.type === 'bridge') { learned('math', '= ' + k.need); audio.sfx('gift'); say([PRAISE[(lv.n + s.task) % 8], 'Бі-бі!']); }
      else if (lv.type === 'word') { audio.sfx('train'); if (!k.row && root.stats) root.stats.word(k.word); say((k.row ? [PRAISE[(lv.n + s.task) % 8]] : root.voiceData && !root.voiceData[wordKey(k.word)] ? k.word.split('') : [wordKey(k.word)]).concat('Руш!'), true); } // не начитане слово — по літерах
      else if (lv.type === 'puzzle') { audio.sfx(k.move === 'hop' ? 'gift' : 'honk'); say([wordKey(k.name), PRAISE[lv.n % 8]]); }
      else if (lv.type !== 'smash') { audio.sfx('gift'); say('Ура!'); }
      if (lv.type !== 'smash') spark(0, lv.type === 'tower' ? s.top() : 2, 40, PARTY, 1.5);
    } else if (e.type === 'win') startFinale(e.stars);
  }
  function startFinale(stars) {
    const spots = [], n = Math.floor(lv.n / core.TYPES.length), up = cam.lift;
    let kind = { tower: 'home', load: 'feed', smash: 'grow', word: 'gift', bridge: 'boom', sort: 'pop', puzzle: 'pop', stack: 'boom' }[lv.type];
    if (kind === 'home') s.items.filter(function (i) { return i.state === 'placed' && i.num !== undefined; }).sort(function (a, b) { return a.y - b.y; }).forEach(function (i, q) { spots.push({ x: i.x, y: i.y, a: HOMES[(lv.n + q) % 8] }); });
    else for (let i = 0; i < (kind === 'pop' ? 5 : 3); i++) {
      const pet = PETS[(n * 3 + i) % 8];
      if (kind === 'feed') spots.push({ x: (i - 1) * 2.8, y: 0.75, b: pet[0], a: pet[1] });
      else if (kind === 'gift') spots.push({ x: (i - 1) * 2.5, y: 0.75, b: '🎁', a: TOYS[(n * 3 + i) % 8] });
      else if (kind === 'grow') spots.push({ x: (i - 1) * 2.5, y: 0.6, b: '🌱', a: BLOOM[(n * 3 + i) % 6] });
      else if (kind === 'boom') spots.push({ x: (i - 1) * 2.5, y: up + 0.7, b: '🚀', a: '' });
      else spots.push({ x: (i - 2) * 1.7, y: up + 3.9 + (i % 2) * 0.7, b: '🎈', a: '' });
    }
    fin = { kind: kind, spots: spots, stars: stars, up: up, idle: 0, end: 0 };
    s.items.forEach(function (i) { if (kind !== 'home' && kind !== 'pop' && lv.type !== 'bridge' && lv.type !== 'stack') i.state = 'gone'; });
    finger = null; hang = false; buttons();
    say(kind === 'home' ? pick('Засели звірят у будинок!', 'Сюрприз!') : FIN_SAY[kind], true);
  }
  const FLY = 0.7;
  function serve(q) {
    if (q.t !== undefined) return;
    q.t = 0; fin.idle = 0;
    audio.sfx(fin.kind === 'pop' ? 'pop' : 'winch');
    if (fin.kind === 'boom') say('Пуск!');
  }
  function served(q) {
    const n = fin.spots.filter(function (i) { return i.done; }).length;
    audio.sfx(fin.kind === 'boom' ? 'crash' : fin.kind === 'pop' ? 'ding' : 'gift'); audio.star(Math.min(6, n));
    const y = fin.kind === 'boom' ? s.jib - 1.2 : q.y;
    spark(q.x, y, fin.kind === 'boom' ? 60 : 22, PARTY, fin.kind === 'boom' ? 2 : 1.2);
    if (fin.kind === 'feed') say(n % 2 ? 'Смакота!' : 'Як смачно!'); else if (fin.kind !== 'boom') say(n + '!');
    if (n === fin.spots.length) fin.end = 0.001;
  }
  function stepFinale(dt) {
    fin.idle += dt;
    if (audio.isSpeaking()) fin.idle = Math.min(fin.idle, 1);
    fin.spots.forEach(function (q) { if (q.t === undefined) return; q.t += dt; if (!q.done && q.t >= (fin.kind === 'pop' ? 0.05 : FLY)) { q.done = true; served(q); } });
    if (fin.idle > 9) { const q = fin.spots.filter(function (i) { return i.t === undefined; })[0]; if (q) serve(q); }
    if (fin.end && (fin.end += dt) > 1.9) { const k = fin.stars; fin = null; win(k); }
  }
  function drawFinale() {
    const from = [X(s.hook.x), Y(s.hook.y)];
    fin.spots.forEach(function (q, i) {
      const x = X(q.x), y = Y(q.y), k = q.t === undefined ? 0 : Math.min(1, q.t / FLY), hop = q.done ? Math.abs(Math.sin(q.t * 7)) * 14 * Math.max(0.25, 1 - q.t * 0.4) : 0, wait = 1 + Math.sin(t * 5 + i) * 0.07;
      const pic = function (p, px, py, size) { if (p) art.pic(p, px, py, size); };
      if (fin.kind === 'home') {
        if (q.done) { art.dot(x, y, 24, '#fff'); pic(q.a, x, y + 2 - hop * 0.3, 40); } else { art.dot(x, y, 22 * wait, '#fff3b0'); art.text('?', x, y + 2, 28, '#fb8c00'); }
      } else if (fin.kind === 'feed') {
        pic(q.b, x, y - hop, 78);
        if (!q.done) { if (!k) { art.dot(x + 48, y - 66, 27 * wait, '#fff'); art.dot(x + 28, y - 40, 6, '#fff'); pic(q.a, x + 48, y - 64, 32); } } else pic('❤️', x + 44, y - 58 - hop, 30);
      } else if (fin.kind === 'gift') pic(q.done ? q.a : q.b, x, y - hop, (q.done ? 82 : 74) * (q.done ? 1 : wait));
      else if (fin.kind === 'grow') { const g = q.done ? Math.min(1, 0.5 + (q.t - FLY) * 2) : 0; pic(g ? q.a : q.b, x, g ? Y(0) - 44 * g : y + 6, g ? 96 * g : 52 * wait); }
      else if (fin.kind === 'boom') { if (!q.done) { ctx.save(); ctx.translate(x, y - k * k * (s.jib - 2 - fin.up) * M); ctx.rotate(-Math.PI / 4); pic(q.b, 0, 0, 62 * (k ? 1 : wait)); ctx.restore(); } }
      else if (!q.done) pic(q.b, x + Math.sin(t * 1.5 + i * 2) * 8, y + Math.sin(t * 2 + i) * 9, 78);
      if (k > 0 && k < 1 && (fin.kind === 'home' || fin.kind === 'feed' || fin.kind === 'grow')) { const e = k * k; pic(fin.kind === 'grow' ? '💧' : q.a, from[0] + (x - from[0]) * k, from[1] + (y - from[1]) * e, 44); }
    });
    if (fin.idle > 3.5 && !fin.end) { const q = fin.spots.filter(function (i) { return i.t === undefined; })[0]; if (q) hand(X(q.x), Y(q.y) + 12 + Math.abs(Math.sin(t * 4)) * 10); }
  }
  function win(stars) {
    core.merge(progress, read(KEY));
    fresh = lv.n >= progress.level ? lv.n : -1;
    if (fresh >= 0) core.adapt(progress, stars, helps);
    progress.level = Math.max(progress.level, lv.n + 1);
    progress.stars[lv.n] = Math.max(progress.stars[lv.n] || 0, stars);
    write(KEY, JSON.stringify(progress));
    if (root.stats) root.stats.level(lv.crane.name);
    won = stars;
    audio.sfx('win');
    say(['Це було чудово!', 'Ти справжній герой!', 'Справжній майстер!'][lv.n % 3], true);
    setState('win');
  }
  const choosing = function () { return fresh >= 0 && !progress.gifts[fresh]; };
  function openCity() {
    if (updateReady) { location.reload(); return; }
    s = null; lv = null; fin = null; finger = null; bits = []; floats = [];
    theme = progress.night ? THEMES.night : THEMES.day; cam = null; paintBack(); picked = null; skyBits = [];
    scroll = scrollTo(); dragged = false;
    audio.playMusic('city');
    setState('city');
    if (fresh >= 0) { audio.sfx('gift'); say(choosing() ? pick('Обери прикрасу для міста!', 'Подарунок!') : 'Сюрприз!'); }
  }

  // --- гість у небі: спіймай — і він житиме в місті ---
  function stepGuest(dt) {
    if (!guest) return;
    if (guest.got) { guest.got += dt; if (guest.got > 1.2) guest = null; return; }
    if (guest.x === undefined) { if (s.phase === 'play' && !fin && (guest.wait -= dt) < 0) { guest.x = cam.x - scr.w / cam.u / 2 - 1; guest.t = 0; audio.sfx('whistle'); } return; }
    guest.t += dt; guest.x += dt * (cam.tall ? 0.95 : 1.5);
    guest.y = s.jib + (cam.tall ? 1.6 : -2.1) + Math.sin(guest.t * 2.1) * 0.45;
    if (guest.x > cam.x + scr.w / cam.u / 2 + 1) guest = null; // прилетить на іншому рівні
  }
  function catchGuest() {
    guest.got = 0.001; buzz(20);
    audio.sfx('gift'); say('Сюрприз!'); spark(guest.x, guest.y, 40, PARTY, 1.4);
    core.merge(progress, read(KEY));
    if (progress.guests.indexOf(guest.pic) < 0) progress.guests.push(guest.pic);
    write(KEY, JSON.stringify(progress));
  }
  function drawGuest() {
    if (!guest || guest.x === undefined) return;
    const k = guest.got ? 1 + Math.sin(Math.min(1, guest.got * 2) * Math.PI) * 0.7 : 1;
    ctx.save(); ctx.globalAlpha = guest.got ? Math.max(0, Math.min(1, (1.2 - guest.got) * 2)) : 1; ctx.translate(X(guest.x), Y(guest.y + (guest.got || 0) * 1.5)); ctx.rotate(guest.got ? guest.got * 9 : Math.sin(t * 5) * 0.12); ctx.scale(k, k);
    art.pic(guest.pic, 0, 0, 58); ctx.restore();
  }

  // --- палець ---
  function itemAt(p) {
    const pad = 12 / cam.u;
    return s.items.filter(function (q) {
      if (!s.canGrab(q)) return false;
      const k = q.state === 'rack' ? rackScale(q) : 1, slot = q.state === 'rack';
      return Math.abs(q.x - p[0]) < Math.max(q.w * k / 2 + pad, slot ? 0.72 : 0) && Math.abs(q.y - p[1]) < Math.max(q.h * k / 2 + pad, slot ? 0.72 : 0);
    }).sort(function (a, b) { return Math.hypot(a.x - p[0], a.y - p[1]) - Math.hypot(b.x - p[0], b.y - p[1]); })[0];
  }
  function follow(p) { const it = s.held; if (it) s.pull(p[0], p[1] + (it.kind === 'ball' ? 0 : it.h / 2 + 0.3)); }
  function down(e) {
    audio.wake();
    e.preventDefault();
    if (state === 'city') { drag = { x: e.clientX, s: scroll, id: e.pointerId, far: 0 }; return; }
    if (state === 'win') { const c = [(Math.random() - 0.5) * 6, 5]; spark(c[0], c[1], 26, PARTY, 1.4); audio.star(1 + Math.floor(Math.random() * 6)); return; }
    if (state !== 'play' || finger) return;
    const p = toWorld(e);
    if (fin) {
      const q = fin.spots.filter(function (i) { return i.t === undefined && Math.hypot(i.x - p[0], (i.y - p[1]) * (fin.kind === 'home' ? 2 : 0.8)) < 1.25; }).sort(function (a, b) { return Math.hypot(a.x - p[0], a.y - p[1]) - Math.hypot(b.x - p[0], b.y - p[1]); })[0];
      if (q) serve(q); else { spark(p[0], p[1], 8, GOLD); audio.sfx('pop'); }
      return;
    }
    if (guest && guest.x !== undefined && !guest.got && Math.hypot(guest.x - p[0], guest.y - p[1]) < Math.max(0.95, 34 / cam.u)) { catchGuest(); return; }
    if (hang && s.held) { finger = { id: e.pointerId, x: e.clientX, y: e.clientY, t: t, place: p[0], placeY: p[1], far: 0 }; return; }
    hang = false;
    if (lv.type === 'stack') { s.drop(); return; } // торкнись будь-де
    const it = itemAt(p);
    if (it && s.grab(it)) { s.moved = true; finger = { id: e.pointerId, x: e.clientX, y: e.clientY, t: t, far: 0 }; return; }
    if (lv.type === 'smash' && s.phase === 'play' && !s.held) { // дотик по стіні — куля б'є туди
      const c = s.cols.filter(function (q) { return Math.abs(q.x - p[0]) < 1 && p[1] < 2.7 && p[1] > -0.4; })[0];
      if (c) { s.carry(s.items[0], c.x); return; }
      if (s.wreck && Math.abs(p[0]) < 3 && p[1] < 3.6 && p[1] > -0.4) { s.carry(s.items[0], p[0]); return; }
    }
    if (poke(p)) return;
    if (Math.abs(p[0] + 2.4) < 1.9 && Math.abs(p[1] - boardY()) < 1.1 || lv.type === 'word') ask();
    spark(p[0], p[1], 6, GOLD);
  }
  // Усе довкола теж відгукується: кран сміється, машина бібікає, паровоз гуде, звір на вагах підстрибує.
  let poked = -9;
  function poke(p) {
    const mast = cam.tall ? -4.62 : -5.25, near = function (x, y, r) { return Math.hypot(p[0] - x, p[1] - y) < r; };
    const hit = function (sfx, x, y) { audio.sfx(sfx); spark(x, y, 14, GOLD); mood = 1.1; buzz(12); poked = t; return true; };
    if (near(mast, s.jib - 0.7, 0.9)) return hit('jump', mast, s.jib - 0.7);
    if (lv.type === 'load' && !lv.scale && near(s.truck.x + 3.1, 1.2, 1)) return hit('honk', s.truck.x + 3.1, 1.6);
    if (lv.scale && near(-2.9, 2.4 - (s.truck.y || 1.85) + 1, 1.1)) return hit('boing', -2.9, 2);
    if (lv.type === 'word' && near(s.cells.length * s.cell / 2 + 1.2, 1, 1.1)) return hit('train', s.cells.length * s.cell / 2 + 1.7, 2);
    if (lv.type === 'bridge' && near(-task().need * core.UNIT / 2 - 0.75, 0.6, 0.8)) return hit('honk', -task().need * core.UNIT / 2 - 0.75, 1);
    return false;
  }
  function move(e) {
    if (drag && e.pointerId === drag.id) { drag.far = Math.max(drag.far, Math.abs(e.clientX - drag.x)); if (drag.far < 12) return; dragged = true; scroll = clamp(drag.s - (e.clientX - drag.x) / cityK(), -0.5, progress.level + 1.5); return; }
    if (!finger || e.pointerId !== finger.id || !s) return;
    finger.far = Math.max(finger.far, Math.hypot(e.clientX - finger.x, e.clientY - finger.y));
    if (finger.far > 12 || t - finger.t > 0.3) follow(toWorld(e));
  }
  function up(e) {
    if (drag && e.pointerId === drag.id) { const d = drag; drag = null; if (d.far < 12 && e.type === 'pointerup') tapCity(e); return; }
    if (!finger || e.pointerId !== finger.id || !s) return;
    const f = finger, it = s.held, tap = f.far < 12 && t - f.t < 0.35;
    finger = null;
    if (!it) { hang = false; return; }
    if (f.place !== undefined && tap) { hang = false; if (it.kind !== 'ball' && Math.abs(f.place) > sim.HALF + 0.4) s.release(); else s.carry(it, clamp(f.place, -sim.HALF, sim.HALF), f.placeY); return; }
    if (tap && it.kind !== 'ball' && e.type === 'pointerup') { hang = true; s.pull(cam.tall ? 0 : 1.5, s.top() + it.h + 1); return; }
    hang = false;
    s.release();
  }

  // --- час ---
  function update(dt) {
    t += dt; stateT += dt;
    bits.forEach(function (b) { b.life -= dt; b.vy -= 10 * dt; b.x += b.vx * dt; b.y += b.vy * dt; });
    bits = bits.filter(function (b) { return b.life > 0; });
    floats.forEach(function (f) { f.t += dt; }); floats = floats.filter(function (f) { return f.t < 1.1; });
    shake = Math.max(0, shake - dt * 1.4); sag *= Math.pow(0.02, dt);
    if (state === 'city' || state === 'win') buttons();
    if (state === 'city' && fresh >= 0) { if (Math.floor(stateT * 10) !== Math.floor((stateT - dt) * 10) && stateT > 0.7 && stateT < 1) audio.sfx('place'); if (!drag && !dragged) scroll += (scrollTo() + (stateT > 1.4 && !choosing() ? 0 : -1) - scroll) * Math.min(1, dt * 4); }
    if (state === 'city') stepCity(dt);
    if (!s) return;
    mood = mood > 0 ? Math.max(0, mood - dt) : Math.min(0, mood + dt);
    stepGuest(dt);
    layout(dt);
    if (s.bins) s.bins.forEach(function (b) { b.hop = Math.max(0, (b.hop || 0) - dt); });
    s.step(dt).forEach(onEvent);
    if (s.phase === 'out') stepJoy(dt);
    if (hang && !s.held) hang = false;
    const hx = lv.type === 'smash' ? s.pivot : s.hook.x;
    if (fin) stepFinale(dt);
    if (!s) return;
    trolley += (hx - trolley) * Math.min(1, dt * 14);
    if (state === 'win' && stateT < 4 && Math.floor(stateT * 3) !== Math.floor((stateT - dt) * 3)) spark((Math.random() - 0.5) * 8, 3 + Math.random() * 3, 20, PARTY, 1.3);
    if (state !== 'play' || fin || finger || hang || s.phase !== 'play') return;
    if (audio.isSpeaking()) s.idle = Math.min(s.idle, 1); // думати починаємо, коли завдання дослухано
    if (!asked && s.idle > 8) { asked = true; ask(); }
    if (s.idle > 18) { const a = s.answer(); if (a) { helped = true; s.carry(a.it, a.x); } }
  }

  // Збудоване оживає: поки не прийшло наступне завдання, радіє саме те, що склали.
  function stepJoy(dt) {
    const p = s.phaseT, at = function (q) { return p >= q && p - dt < q; }, type = lv.type;
    mood = Math.max(mood, 0.3);
    if (type === 'tower' || type === 'stack') s.items.filter(function (i) { return i.state === 'placed' && i.kind !== 'roof'; }).sort(function (a, b) { return a.num - b.num || a.y - b.y; }).forEach(function (it, i) { if (at(0.35 + i * 0.13)) { it.lit = t; audio.star(Math.min(6, i + 1)); } });
    if (type === 'sort') s.bins.forEach(function (b, i) { if (at(0.5 + i * 0.3)) { b.hop = 0.35; audio.star(i + 2); } });
    if (type === 'bridge' && at(1.8)) audio.sfx('honk');
  }
  function nod() { return s.phase === 'out' && s.phaseT < Math.PI / 2.25 ? Math.abs(Math.sin(s.phaseT * 4.5)) * 0.028 : 0; }
  // Мешканець вистромлюється з-за даху й махає.
  function drawWaver() {
    const roof = s.phase === 'out' && s.items.filter(function (i) { return i.kind === 'roof' && i.state === 'placed'; })[0];
    if (!roof) return;
    const up = clamp((s.phaseT - 0.9) / 0.25, 0, 1) * clamp((s.outWait - s.phaseT) / 0.2, 0, 1);
    if (!up) return;
    ctx.save(); ctx.translate(X(roof.x), Y(roof.y + roof.h / 2 - 0.5 + up * 0.85)); ctx.rotate(Math.sin(t * 7) * 0.12);
    art.pic(HOMES[(lv.n + s.task) % HOMES.length], 0, 0, 56);
    ctx.translate(36, 2); ctx.rotate(Math.sin(t * 14) * 0.35); art.pic('👋', 0, 0, 30); ctx.restore();
  }

  // --- малювання ---
  const BOARD_X = -2.4;
  function boardY() { return s.jib - (lv.scale ? 1.7 : 1.9); }
  function paintBack() {
    back.width = Math.max(1, Math.round(canvas.width / 1.5)); back.height = Math.max(1, Math.round(canvas.height / 1.5));
    const g = back.getContext('2d'), rng = core.rngOf((lv ? lv.n : 5) + 300), W = scr.w, H = scr.h, k = back.width / W;
    const land = s ? H - (0 - cam.low) * cam.u : H * 0.74, m = Math.min(W, H) / 400;
    g.setTransform(k, 0, 0, k, 0, 0);
    art.use(g);
    const sky = g.createLinearGradient(0, 0, 0, land);
    sky.addColorStop(0, theme.sky[0]); sky.addColorStop(1, theme.sky[1]);
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    if (theme.dark) { for (let i = 0; i < 60; i++) art.dot(rng() * W, rng() * land * 0.8, 0.8 + rng() * 1.4, 'rgba(255,255,255,' + (0.4 + rng() * 0.6) + ')'); art.dot(W * 0.8, H * 0.2, 24 * m, '#fff7c9'); }
    g.globalAlpha = 0.4;
    for (let x = 0; x < W;) {
      const w = (36 + rng() * 36) * m, h = (50 + rng() * 110) * m;
      art.box(x, land - 14 - h, w - 5, h + 20, 4, theme.far);
      for (let y = land - h; y < land - 40; y += 20 * m) for (let q = x + 7 * m; q < x + w - 14 * m; q += 13 * m) if (rng() < 0.6) art.box(q, y, 7 * m, 9 * m, 1.5, theme.dark ? '#ffe082' : 'rgba(255,255,255,.75)');
      x += w;
    }
    g.globalAlpha = 1;
    g.fillStyle = theme.near; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, land - 16 * m + Math.sin(x * 0.013 + 2) * 6 * m);
    g.lineTo(W + 20, H); g.fill();
    art.use(ctx);
  }
  // Земля пересувається разом із камерою, тож малюємо щокадру.
  function drawLand() {
    const L = (cam.x - scr.w / cam.u / 2 - 1) * M, R = (cam.x + scr.w / cam.u / 2 + 1) * M, deep = (2 - cam.low) * M, bed = cam.tall ? 78 : 118, gap = lv.type === 'bridge' ? task().need * core.UNIT * M / 2 : 0;
    ctx.fillStyle = theme.near; ctx.fillRect(L, -14, R - L, 20);
    const seed = core.rngOf(lv.n + 900);
    for (let x = L + 20; x < R; x += 85) { const d = theme.decor[Math.floor(seed() * 4)], q = x + seed() * 40; if (Math.abs(q) > 235 && !(q > 270 && q < 530 && !cam.tall)) art.pic(d, q, -20, 30 + seed() * 14); }
    ctx.fillStyle = theme.soil;
    if (!gap) ctx.fillRect(L, 0, R - L, deep);
    else {
      ctx.fillStyle = '#29b6f6'; ctx.fillRect(-gap, 42, gap * 2, bed - 42);
      ctx.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 6; i++) ctx.fillRect(-gap + ((i * 63 + t * 22) % (gap * 2 - 24)), 52 + i % 3 * (cam.tall ? 8 : 17), 24, 3);
      ctx.fillStyle = theme.soil; ctx.fillRect(L, 0, -gap - L, deep); ctx.fillRect(gap, 0, R - gap, deep); ctx.fillRect(-gap - 1, bed, gap * 2 + 2, deep);
    }
    ctx.fillStyle = 'rgba(0,0,0,.12)'; if (gap) { ctx.fillRect(L, 0, -gap - L, 7); ctx.fillRect(gap, 0, R - gap, 7); } else ctx.fillRect(L, 0, R - L, 7);
    if (gap) { // риштування з поділками
      const n = task().need, u = core.UNIT * M;
      art.box(-gap, 32, gap * 2, 8, 2, '#8d6e63');
      for (let i = 0; i <= n; i++) { art.line([[-gap + i * u, 36], [-gap + i * u, i % n ? 50 : bed - 4]], '#8d6e63', i % n ? 4 : 7); }
      if (s.used < n) { const a = -gap + s.used * u + 3, b = gap - 3; ctx.setLineDash([9, 7]); art.box(a, 0, b - a, 31, 4, 'rgba(255,255,255,.35)', '#fff', 3); ctx.setLineDash([]); for (let i = s.used + 1; i < n; i++) art.line([[-gap + i * u, 6], [-gap + i * u, 25]], 'rgba(255,255,255,.8)', 3); }
    }
  }
  function drawRack() {
    if (lv.type === 'smash' || lv.type === 'stack' || fin) return;
    if (cam.tall) { art.rack(0, Y(-1.72), 9.6 * M, 4.2 * M, [], true); return; }
    art.rack(X(8), Y(3.35), 4.9 * M, 3.35 * M, [Y(0.1), Y(1.76)]);
  }
  function drawItem(it) {
    if (it.state === 'gone' || it.state === 'wait') return;
    if (it.kind === 'roof') it.style = Math.floor(lv.n / core.TYPES.length);
    const want = it.state === 'rack' || it.state === 'back' ? rackScale(it) : 1;
    it.sc = it.sc === undefined ? want : it.sc + (want - it.sc) * 0.25;
    const pop = it.state === 'rack' && it.t < 0.3 && !it.seen ? Math.max(0, it.t / 0.3) : (it.seen = true, 1);
    if (!pop) return;
    let x = it.x;
    if (it.state === 'locked' && lv.type === 'word') x += trainX();
    let lift = 0;
    if (it.state === 'locked' && lv.type === 'puzzle') { const o = alive(); x += o[0]; lift = o[1]; }
    const no = it.no && s.t - it.no < 0.5 ? Math.sin((s.t - it.no) * 50) * 4 : 0;
    ctx.save(); ctx.translate(X(x) + no, Y(it.y + lift)); ctx.rotate(-it.a); const age = it.pop === undefined ? 9 : t - it.pop, sq = age < 0.5 ? Math.sin(age * 20) * 0.16 * (1 - age * 2) : 0; // пружинить, коли став на місце
    ctx.scale(it.sc * pop * (1 + sq), it.sc * pop * (1 - sq));
    if (it.state === 'swing' && Math.abs(it.x - s.mid) < 0.7) art.box(-it.w * M / 2 - 9, -it.h * M / 2 - 9, it.w * M + 18, it.h * M + 18, 14, 'rgba(255,241,118,.75)', '#fff', 4); // саме час
    art.item(it, it.w * M, it.h * M, t);
    const lit = it.lit === undefined ? 0 : 1 - (t - it.lit) / 0.8;
    if (lit > 0) { // спалахнуло світло на поверсі
      const w = it.w * M, h = it.h * M;
      art.box(-w / 2 - 3, -h / 2, w + 6, h, 7, 'rgba(255,241,118,' + lit * 0.45 + ')', 'rgba(255,255,255,' + lit + ')', 3);
      if (!it.look) [-1, 1].forEach(function (q) { art.dot(q * (w / 2 - 21), 0, h * 0.42, 'rgba(255,249,196,' + lit * 0.9 + ')'); });
    }
    ctx.restore();
  }
  // Складена картинка оживає: ракета летить, машинка їде, решта підстрибує.
  function alive() {
    const m = lv.tasks[s.task].move, q = s.phase === 'out' ? Math.max(0, s.phaseT - 1) : s.phase === 'win' && m !== 'hop' ? 9 : 0;
    if (!q) return [0, 0];
    return m === 'fly' ? [Math.sin(q * 20) * 0.03, q * q * 3] : m === 'drive' ? [q * q * 3, Math.abs(Math.sin(q * 12)) * 0.06] : [0, Math.abs(Math.sin(q * 6)) * 0.35 * Math.max(0, 1 - q / 2.6)];
  }
  function trainX() { return s.phase === 'out' && lv.type === 'word' ? Math.pow(Math.max(0, s.phaseT - 1.5), 2) * 5 : 0; }
  function drawBoard() {
    if (fin || lv.type === 'puzzle') return;
    const k = task(), x = X(BOARD_X), y = Y(boardY()), type = lv.type;
    if (type === 'tower') {
      const placed = s.items.filter(function (i) { return i.state === 'placed' && i.num !== undefined; }).length, row = k.given.concat(k.want.slice(0, placed)).slice(-2);
      if (s.roof) return;
      art.board(x, y, 176, 66);
      row.concat('?').forEach(function (v, i) { art.text(String(v), x - 56 + i * 56, y + 2, 36, v === '?' ? '#fb8c00' : '#1d3557'); });
    } else if (type === 'stack') {
      const n = s.items.filter(function (i) { return i.state === 'placed'; }).length;
      const bx = cam.tall ? 0 : X(5.6), by = cam.tall ? Y(s.jib + 1.9) : y; // осторонь від блока, що гойдається
const cell = 22, w = k.floors * cell; // віконця засвічуються поверх за поверхом
      art.board(bx, by, w + 30, 56);
      for (let i = 0; i < k.floors; i++) art.box(bx - w / 2 + i * cell + 2, by - 13, cell - 4, 26, 4, i < n ? '#ffca28' : '#eceff1', i < n ? '#fb8c00' : '#b0bec5', 3);
    } else if (type === 'smash' && k.kind === 'free') {
      art.board(x, y, 130, 74); art.pic('💥', x, y + 3, 50);
    } else if (type === 'smash') {
      if (s.phase === 'out' || s.phase === 'boom') { art.board(x, y, 130, 72); art.text(String(k.num), x, y + 3, 50, '#43a047'); return; }
      const w = Math.max(150, k.text.length * 19 + 40);
      const cx = Math.max(x, (cam.x - scr.w / cam.u / 2) * M + w / 2 + 12);
      art.board(cx, y, w, 74); art.text(k.text, cx, y + 3, 38, '#1d3557');
    } else if (type === 'word') { art.board(x, y, 104, 96); if (k.row) art.text('?', x, y + 4, 66, '#fb8c00'); else art.pic(k.pic, x, y + 4, 66); }
    else if (type === 'load' || type === 'bridge') {
      const have = type === 'load' ? s.truck.sum : s.used, over = have > k.need;
      const parts = s.items.filter(function (i) { return type === 'load' ? i.state === 'cargo' || i.in : i.state === 'locked'; }).map(function (i) { return i.num; });
      art.board(x, y, 184, 118);
      art.pic(type === 'load' ? '⚖️' : '📏', x - 48, y - 30, 32); art.text(String(k.need), x + 22, y - 29, 44, '#1d3557');
      art.box(x - 74, y - 3, 148, 11, 5, '#e0e0e0'); if (have) art.box(x - 74, y - 3, 148 * Math.min(1, have / k.need), 11, 5, over ? '#e53935' : have === k.need ? '#43a047' : '#ffb300');
      // Приклад складається на очах: 3 + ? = 8, скільки треба доданків, стільки й місць.
      const open = have < k.need, gaps = open ? Math.max(1, k.count - parts.length) : 0, sum = parts.concat(Array(gaps).fill('?')).join(' + ') + ' = ' + (over ? have : k.need);
      art.text(sum, x, y + 35, sum.length > 16 ? 17 : sum.length > 13 ? 20 : sum.length > 10 ? 25 : 32, over ? '#e53935' : '#37474f');
    }
  }
  function drawScene() {
    const type = lv.type, k = task();
    if (type === 'tower') { ctx.save(); art.steelBase(k.given); ctx.restore(); }
    if (type === 'stack') {
      if (k.look === 'boat') { art.boat(t); ctx.save(); ctx.translate(X(s.sway), 0); art.hull(); ctx.restore(); }
      else if (k.look === 'cake' || k.look === 'burger') { art.box(-30, -40, 60, 40, 4, '#90a4ae'); art.box(-105, -50, 210, 14, 7, '#eceff1', '#90a4ae', 3); }
      else s.pads.forEach(function (_, i) { const w = s.pads.length > 1 ? 140 : 190, x = s.pads.length > 1 ? (i ? 88 : -88) : 0; art.box(x - w / 2, -50, w, 50, 5, '#78909c', 'rgba(0,0,0,.22)', 3); });
      if (s.pads.length > 1 && s.phase === 'play') art.pic('⬇️', X(s.mid), Y(s.land + 0.6) + Math.sin(t * 6) * 6, 34); // яка вежа чекає
      if (k.look === 'wind') { const g = s.gust, x = X(s.gust > 0 ? -3.4 : 3.4), y = Y(s.level + 1.7); ctx.save(); ctx.globalAlpha = Math.min(1, Math.abs(g) * 1.6); ctx.translate(x, y); if (g > 0) ctx.scale(-1, 1); art.pic('🌬️', 0, 0, 66); for (let i = 0; i < 3; i++) { const q = (t * 1.3 + i * 0.33) % 1; art.line([[-44 - q * 120, -14 + i * 16], [-70 - q * 120, -14 + i * 16]], 'rgba(255,255,255,' + (0.9 - q * 0.8) + ')', 5); } ctx.restore(); }
      if (s.phase !== 'play' && s.pads.length > 1) art.rainbow(X((s.pads[0].x + s.pads[1].x) / 2), Y(s.level), (s.pads[1].x - s.pads[0].x) * 25 + 24, 9); // міст від вежі до вежі
      else if (s.phase !== 'play' && k.crown) art.pic(k.crown, X(s.mid), Y(s.level + 0.55) - Math.abs(Math.sin(t * 5)) * 8, 58);
    }
    // Силует вікна має бути видно й на вже поставленій стіні.
    const ghosts = function (late) { if (type === 'puzzle' && s.phase === 'play') s.spots.forEach(function (q) { if (q.it || late !== s.spots.some(function (o) { return o.it && o.z < q.z; })) return; ctx.save(); ctx.translate(X(q.x), Y(q.y)); art.shape(q.shape, q.w * M, q.h * M, null); ctx.restore(); }); };
    ghosts(false);
    if (type === 'load' && !lv.scale) { ctx.save(); ctx.translate(X(s.truck.x), 0); art.truckBack(); ctx.restore(); }
    if (lv.scale && !fin) { const y = s.truck.y === undefined ? 1.85 : s.truck.y; art.scale(X(-2.9), Y(2.4 - y), X(sim.PAN), Y(y), k.pic, k.need, t, s.phase === 'out' || t - poked < 0.8); }
    if (type === 'sort') s.bins.forEach(function (b) { art.bin(X(b.x), b.key, k.tens, false, 0); });
    if (type === 'smash' && s.wreck && !fin) s.wreck.forEach(function (b) { const p = b.getPosition(); ctx.save(); if (s.phase === 'out') ctx.globalAlpha = Math.max(0, Math.min(1, (s.outWait - s.phaseT) * 2)); ctx.translate(X(p.x), Y(p.y)); ctx.rotate(-b.getAngle()); art.box3(core.COLORS[b.no % 6], b.no % 3 === 0); ctx.restore(); });
    if (type === 'smash' && !fin) s.cols.forEach(function (c, i) {
      const color = core.COLORS[(i + s.task + lv.n) % 6];
      if (c.broken) c.bits.forEach(function (b) { const p = b.getPosition(); ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, (s.outWait - s.phaseT) * 2)); ctx.translate(X(p.x), Y(p.y)); ctx.rotate(-b.getAngle()); art.brick(color); ctx.restore(); });
      else { ctx.save(); ctx.beginPath(); ctx.rect(X(c.x) - 60, -140, 120, 140); ctx.clip(); ctx.translate(X(c.x), 0); art.column(c.num, color, clamp(c.t / 0.4, 0, 1), c.hit > 0 ? Math.sin(c.hit * 50) * 5 : 0); ctx.restore(); }
    });
    if (type === 'word' && !fin) {
      const n = s.cells.length, w = n * s.cell * M, dx = X(trainX());
      art.box((cam.x - 20) * M, -5, 40 * M, 6, 0, '#78909c');
      ctx.save(); ctx.translate(dx, 0);
      art.flatcar(n, s.cell * M, s.cells.map(function (c, i) { return c.it ? null : i < k.open ? c.want : '?'; }), dx / 9);
      if (k.row) s.cells.forEach(function (c, i) { if (!c.it || !c.it.given) return; ctx.save(); ctx.translate(X(c.x), Y(1.07)); art.item({ pic: c.want, color: '#cfd8dc' }, 52, 52, t); ctx.restore(); });
      ctx.translate(w / 2 + 58, 0);
      if (s.phase === 'out') for (let i = 0; i < 4; i++) { const q = (s.phaseT * 1.1 + i * 0.25) % 1; if (s.phaseT * 1.1 > 1 - i * 0.25 || i === 0) art.dot(41 - q * 34, -98 - q * 62, 7 + q * 13, 'rgba(255,255,255,' + (1 - q) * 0.85 + ')'); }
      art.loco(dx / 11); ctx.restore();
    }
    if (type === 'bridge' && !fin) { // хто чекає на міст
      const g = k.need * core.UNIT / 2, q = s.phase === 'out' ? Math.max(0, s.phaseT - 0.9) : 0, x = -g - 0.75 + q * q * 2.6;
      ctx.save(); ctx.translate(X(x), Y(0.5) - Math.abs(Math.sin(t * 9)) * (q ? 3 : 1)); ctx.scale(-1, 1); art.pic(['🚒', '🚜', '🚌', '🚓', '🚑', '🚚', '🐘', '🚎', '🐢', '🚐', '🦏', '🛵', '🚗'][(Math.floor(lv.n / core.TYPES.length) * 3 + s.task) % 13], 0, 0, 62); ctx.restore();
    }
    if (type === 'tower') drawWaver();
    s.items.filter(function (i) { return i.state !== 'rack' && i !== s.held && i.state !== 'back'; }).sort(function (a, b) { return (a.z || 0) - (b.z || 0); }).forEach(drawItem);
    ghosts(true);
    if (type === 'puzzle' && s.phase !== 'play') { const o = alive(); art.face(X(k.face[0] + o[0]), Y(k.face[1] + o[1]), 9, t); if (k.move === 'fly' && s.phase === 'out' && s.phaseT > 0.7) spark(o[0], o[1] + 0.3, 3, ['#ffca28', '#ff7043', '#fff'], 0.7); }
    if (type === 'load' && !lv.scale) { ctx.save(); ctx.translate(X(s.truck.x), 0); art.truckFront(s.truck.x * 2.5, sag + Math.min(8, s.truck.sum / k.need * 5)); ctx.restore(); }
    if (type === 'sort') s.bins.forEach(function (b) { art.bin(X(b.x), b.key, k.tens, true, Math.sin((b.hop || 0) / 0.35 * Math.PI) * 9); });
  }
  function dropLine() { // куди впаде вантаж
    const it = s.held;
    if (!it || it.kind === 'ball' || it.y < 0 || Math.abs(it.x) > sim.HALF + 0.4) return;
    ctx.setLineDash([4, 12]); art.line([[X(it.x), Y(it.y - it.h / 2 - 0.1)], [X(it.x), Y(Math.max(0.1, lv.type === 'tower' && Math.abs(it.x) < 1.6 ? s.top() : 0.6))]], 'rgba(255,255,255,.85)', 4); ctx.setLineDash([]);
  }
  function hand(x, y) { ctx.font = '62px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = '#000'; ctx.fillText('👆', x - 22, y); }
  function hint() {
    if (fin || state !== 'play' || s.phase !== 'play' || finger) return;
    if (lv.type === 'stack') { // рука натискає саме тоді, коли блок над вежею
      const it = s.items.filter(function (i) { return i.state === 'swing'; })[0];
      if (it && (s.lost || s.idle > (s.level < 2 ? 0.5 : 7))) { const on = Math.abs(it.x - s.mid) < 0.6; hand(X(s.mid) + 85, Y(s.land + 0.6) + (on ? 0 : 26)); if (on) { ctx.beginPath(); ctx.arc(X(s.mid) + 88, Y(s.land + 0.6) + 2, 24, 0, 7); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.stroke(); } }
      return; }
    if (hang) { const a = Math.abs(Math.sin(t * 4)) * 10; hand(0, Y(1.6) + a); return; }
    // Перші рівні вчать руку, далі рука чекає: відповідь спершу шукає дитина.
    // Де треба набрати рівно стільки, рука веде все перше завдання.
    const first = s.task === 0 && (lv.n < 8 && !s.moved || lv.n === 1 || lv.n === 5 || lv.n === 9);
    if (s.held || s.idle < (first ? (s.moved ? 3.5 : 2) : 13)) return;
    const a = s.answer();
    if (!a) return;
    if (!first) helped = true;
    const p = (t * 0.6) % 1.4, k = Math.min(1, p), e = k * k * (3 - 2 * k), y1 = lv.type === 'smash' ? 1.2 : a.y !== undefined ? a.y : a.off ? 1 : Math.max(0.8, lv.type === 'tower' ? s.top() + 0.6 : 0.9);
    hand(X(a.it.x + (a.x - a.it.x) * e), Y(a.it.y + (y1 - a.it.y) * e + Math.sin(e * Math.PI) * 1.4));
  }

  // --- моє місто ---
  const LOT = 200;
  const cityK = function () { return LOT * cityS(); };
  const cityS = function () { return Math.min(scr.h / 520, scr.w / 430); };
  function scrollTo() { return progress.level; }
  function lotX(i) { return scr.w / 2 + (i - scroll) * cityK(); }
  const cityG = function () { return scr.h * 0.74; };
  const hops = {}, spins = {};
  // Скільки веж — стільки й мешканців, по двоє; ходять туди й назад уздовж вулиці.
  function folk() {
    const n = Math.min(8, Math.ceil(progress.level / 4)), len = Math.max(1, progress.level - 0.4);
    return Array.from({ length: n }, function (_, i) { const q = (t * (0.11 + i * 0.013) + i * 1.7) % (len * 2); return { i: i, pic: HOMES[i % HOMES.length], at: (q < len ? q : len * 2 - q) - 0.3, hop: hops[i] === undefined ? -9 : hops[i] }; });
  }
  function guestsAt() {
    return progress.guests.map(function (p, i) { const w = scr.w + 120, v = 14 + i % 4 * 7; return { pic: p, x: ((i * 0.31 * w + t * v) % w) - 60, y: scr.h * (0.27 + (i * 0.37 % 1) * 0.2) + Math.sin(t * 1.3 + i * 2) * 12, spin: spins[p] === undefined ? -9 : spins[p] }; });
  }
  function burst(x, y, n, colors) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, v = (60 + Math.random() * 190) * Math.max(0.7, cityS()); skyBits.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.6 + Math.random() * 0.8, r: 2.5 + Math.random() * 3.5, c: colors[i % colors.length] }); } if (skyBits.length > 400) skyBits.splice(0, skyBits.length - 400); }
  function stepCity(dt) {
    skyBits.forEach(function (b) { b.life -= dt; b.vy += 150 * dt; b.x += b.vx * dt; b.y += b.vy * dt; });
    skyBits = skyBits.filter(function (b) { return b.life > 0; });
    if (picked && (picked.t += dt) > 6) picked = null;
    // Район добудовано: салют над новою пам'яткою.
    const D = core.TYPES.length;
    if (fresh >= 0 && fresh % D === D - 1 && stateT > 1.2 && stateT < 9 && Math.floor(stateT * 2) !== Math.floor((stateT - dt) * 2)) { burst(scr.w * (0.15 + Math.random() * 0.7), scr.h * (0.15 + Math.random() * 0.3), 34, PARTY); audio.sfx(Math.random() < 0.5 ? 'pop' : 'crash'); }
  }
  const REACT = { tower: ['ding', null], load: ['honk', '🍩'], smash: ['boing', '🎈'], word: ['train', '💨'], puzzle: ['gift', '✨'], bridge: ['honk', '🚗'], sort: ['whistle', '🐬'], stack: ['turbo', '🎆'] };
  function drawCity() {
    const S = cityS(), g = cityG(), night = progress.night, D = core.TYPES.length, done = Math.floor(progress.level / D);
    for (let q = 0; q < done; q++) { // пам'ятки стоять за своїми районами
      const x = lotX(q * D + 6.5), k = q === done - 1 && fresh === q * D + D - 1 ? clamp((stateT - 1.2) / 0.7, 0, 1) : 1;
      if (x > -200 * S && x < scr.w + 200 * S && k) { ctx.save(); ctx.translate(x, g - 8 * S); ctx.scale(S * k, S * k); art.pic(core.LANDMARKS[q % core.LANDMARKS.length], 0, -125, 240); ctx.restore(); }
    }
    core.EXTRAS.slice(0, Math.max(0, done - 1)).forEach(function (q, i) { // нове за кожен добудований район
      if (q[0] === '🌈') { // значок веселки обрізаний, тому дуга своя
        ctx.save(); ctx.globalAlpha = night ? 0.25 : 0.55; art.rainbow(scr.w * 0.6, g, 290 * S, 13 * S); ctx.restore(); return;
      }
      const w = scr.w + 300 * S, x = q[2] ? ((i * 0.41 * w + t * q[2] - scroll * cityK() * 0.4) % w + w) % w - 150 * S : 0;
      ctx.save(); ctx.translate(x, g - q[1] * S + (q[1] > 200 && q[2] ? Math.sin(t + i) * 8 : 0)); ctx.scale(q[2] && q[1] < 200 || q[0] === '🚁' ? -S : S, S); art.pic(q[0], 0, 0, q[3]); ctx.restore();
    });
    ctx.fillStyle = night ? '#2f6b45' : '#6fbf50'; ctx.fillRect(0, g - 6 * S, scr.w, scr.h);
    ctx.fillStyle = '#555a64'; ctx.fillRect(0, g + 16 * S, scr.w, 46 * S);
    ctx.fillStyle = '#ffd93b'; for (let x = -((scroll * cityK()) % (50 * S)) - 50 * S; x < scr.w; x += 50 * S) ctx.fillRect(x, g + 37 * S, 26 * S, 4 * S);
    const from = Math.max(0, Math.floor(scroll - scr.w / cityK() / 2 - 1)), to = Math.ceil(scroll + scr.w / cityK() / 2 + 1);
    for (let i = from; i <= to; i++) {
      const x = lotX(i);
      if (i > progress.level + 3) break;
      ctx.save(); ctx.translate(x, g); ctx.scale(S, S);
      if (i < progress.level) {
        const k = i === fresh ? clamp((stateT - 0.3) / 0.55, 0, 1) : 1, fall = (1 - k * k) * -420, sq = i === fresh && k === 1 ? 1 + Math.sin((stateT - 0.85) * 14) * 0.09 * Math.max(0, 1 - (stateT - 0.85) * 1.4) : 1;
        const age = picked && picked.i === i ? picked.t : 9, hop = age < 0.7 ? Math.sin(age * 16) * 0.12 * (1 - age / 0.7) : 0;
        ctx.save(); ctx.translate(0, fall); ctx.scale(2 - sq - hop, sq + hop); art.house(core.typeAt(i), i, t); ctx.restore();
        const st = progress.stars[i] || 1;
        if (progress.gifts[i]) art.pic(progress.gifts[i], 72, -24 - (i === fresh ? Math.abs(Math.sin(t * 5)) * 8 : 0), 50);
        for (let q = 0; q < 3; q++) { art.star((q - 1) * 25, 40, 12); ctx.fillStyle = q < st ? '#ffd000' : 'rgba(0,0,0,.35)'; ctx.fill(); }
      } else if (i === progress.level) {
        const cr = core.craneAt(i), b = 1 + Math.sin(t * 5) * 0.03;
        ctx.setLineDash([12, 9]); art.box(-78, -112, 156, 112, 12, 'rgba(255,255,255,.35)', '#fff', 5); ctx.setLineDash([]);
        ctx.save(); ctx.scale(0.72, 0.72); art.crane(cr, -70, 0, -300, 130, [0.4, 0.8], t); art.hook(60, -300, 60 + Math.sin(t * 2) * 6, -200); ctx.restore();
        ctx.save(); ctx.translate(36, -56); ctx.scale(b, b); art.pic({ puzzle: '🧩', stack: '🎯', tower: '🏢', load: '🚚', smash: '💥', word: '🚂', bridge: '🌉', sort: '🚢' }[core.typeAt(i)], 0, 0, 62); ctx.restore();
        art.text(String(i + 1), 58, -100, 28, '#fff', '#1d6fb8');
      } else { ctx.setLineDash([10, 10]); art.box(-70, -60, 140, 60, 10, 'rgba(255,255,255,.18)', 'rgba(255,255,255,.7)', 4); ctx.setLineDash([]); art.text('?', 0, -28, 38, 'rgba(255,255,255,.9)'); }
      if (i <= progress.level) art.lamp(98, night);
      ctx.restore();
    }
    folk().forEach(function (f) { // мешканці гуляють
      const x = lotX(f.at), hop = t - f.hop < 0.8 ? Math.abs(Math.sin((t - f.hop) * 8)) * 26 : Math.abs(Math.sin(t * 6 + f.i)) * 4;
      if (x < -40 || x > scr.w + 40) return;
      ctx.save(); ctx.translate(x, g + 4 * S - hop * S); ctx.scale(S, S); art.pic(f.pic, 0, 0, 36); if (t - f.hop < 0.8) art.pic('❤️', 14, -34, 20); ctx.restore();
    });
    for (let i = 0; i < Math.min(4, progress.level); i++) { // містом їздять машини
      const w = scr.w + 160, dir = i % 2 ? 1 : -1, x = (((i * 0.37 * w + dir * t * (42 + i * 9)) - scroll * cityK()) % w + w) % w - 80;
      ctx.save(); ctx.translate(x, g + (dir > 0 ? 50 : 30) * S); ctx.scale(-dir * S, S); art.pic(['🚗', '🚌', '🚒', '🚕'][i], 0, 0, 30); ctx.restore();
    }
    if (night) { ctx.fillStyle = 'rgba(16,24,70,.26)'; ctx.fillRect(0, 0, scr.w, scr.h); }
    guestsAt().forEach(function (q) { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(t - q.spin < 1 ? (t - q.spin) * 6.28 : Math.sin(t * 3 + q.x) * 0.1); art.pic(q.pic, 0, 0, 40 * Math.max(0.8, S)); ctx.restore(); });
    if (picked && picked.t > 0.25 && picked.t < 6) { // хочеш перебудувати — тисни ще раз
      const x = lotX(picked.i), y = g - 58 * S, q = Math.min(1, (picked.t - 0.25) * 6) * (1 + Math.sin(t * 5) * 0.05) * S;
      if (picked.pic) art.pic(picked.pic, x, g - (150 + Math.min(1, picked.t * 2.5) * 70) * S, 62 * S);
      art.dot(x + 2, y + 4, 36 * q, 'rgba(0,0,0,.25)'); art.dot(x, y, 36 * q, '#43a047'); ctx.beginPath(); ctx.moveTo(x - 11 * q, y - 17 * q); ctx.lineTo(x + 20 * q, y); ctx.lineTo(x - 11 * q, y + 17 * q); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
    }
    skyBits.forEach(function (b) { ctx.globalAlpha = Math.min(1, b.life * 2); art.dot(b.x, b.y, b.r, b.c); }); ctx.globalAlpha = 1;
    art.dot(38, 38, 27, 'rgba(255,255,255,.88)'); art.pic(night ? '☀️' : '🌙', 38, 40, 30);
    if (choosing() && stateT > 1) core.giftsFor(fresh).forEach(function (p, i) { const b = giftAt(i); art.bubble(b[0], b[1] + Math.sin(t * 3 + i) * 4, b[2] * Math.min(1, (stateT - 1) * 3), p); });
    let sum = 0; Object.keys(progress.stars).forEach(function (k) { sum += progress.stars[k]; });
    art.text('Моє місто', scr.w / 2, 34 * Math.max(1, S * 0.9), 34 * Math.max(0.8, S * 0.8), '#fff', '#1d6fb8');
    const y = 34 * Math.max(1, S * 0.9) + 36, left = progress.level % D, w = 13;
    if (sum) art.text('⭐ ' + sum, scr.w / 2 - 78, y, 20, '#fff', '#1d6fb8');
    // Скільки ще збудувати до пам'ятки району.
    for (let i = 0; i < D; i++) art.box(scr.w / 2 - 34 + i * w, y - 7, w - 3, 13, 3, i < left ? '#ffd000' : 'rgba(255,255,255,.7)', 'rgba(29,111,184,.8)', 1.5);
    ctx.globalAlpha = 0.95; art.pic(core.LANDMARKS[done % core.LANDMARKS.length], scr.w / 2 + 88, y, 30); ctx.globalAlpha = 1;
  }
  // Три прикраси на вибір для щойно збудованого.
  function giftAt(i) { const r = Math.min(52, scr.w / 9, scr.h / 9); return [scr.w / 2 + (i - 1) * r * 2.5, scr.h * (scr.h > scr.w ? 0.3 : 0.38), r]; }
  function tapCity(e) {
    if (choosing()) {
      const p = core.giftsFor(fresh).filter(function (_, i) { const b = giftAt(i); return Math.hypot(e.clientX - b[0], e.clientY - b[1]) < b[2] * 1.2; })[0];
      if (p && stateT > 1) { progress.gifts[fresh] = p; write(KEY, JSON.stringify(progress)); audio.sfx('gift'); say('Краса!'); stateT = 1; return; }
    }
    const x = e.clientX, y = e.clientY, S = cityS(), g = cityG();
    if (Math.hypot(x - 38, y - 38) < 36) { progress.night = !progress.night; write(KEY, JSON.stringify(progress)); theme = progress.night ? THEMES.night : THEMES.day; paintBack(); audio.sfx('ding'); return; }
    const who = guestsAt().filter(function (q) { return Math.hypot(q.x - x, q.y - y) < 34; })[0];
    if (who) { spins[who.pic] = t; audio.sfx('jump'); burst(who.x, who.y, 14, GOLD); return; }
    const pal = folk().filter(function (f) { return Math.abs(lotX(f.at) - x) < 24 * Math.max(1, S) && Math.abs(g - y) < 26 * Math.max(1, S); })[0];
    if (pal) { hops[pal.i] = t; audio.sfx('boing'); return; }
    if (y < g - 175 * S && !(picked && Math.abs(lotX(picked.i) - x) < 90 * S && y > g - 250 * S)) { burst(x, y, progress.night ? 40 : 16, progress.night ? PARTY : GOLD); audio.sfx(progress.night ? 'crash' : 'pop'); return; }
    const i = Math.round((e.clientX - scr.w / 2) / cityK() + scroll);
    if (i < 0 || i > progress.level || y > scr.h * 0.88) { audio.sfx('pop'); return; }
    if (i === progress.level || (picked && picked.i === i && picked.t > 0.25)) { openLevel(i); return; }
    const a = REACT[core.typeAt(i)];
    picked = { i: i, t: 0, pic: a[1] || HOMES[i % HOMES.length] };
    audio.sfx(a[0]); buzz(12); burst(lotX(i), g - 90 * S, 14, GOLD);
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const rise = s && cam.lift ? cam.lift * cam.u * scr.dpr * 0.45 : 0; // вежа росте — краєвид опускається
    if (rise) { ctx.fillStyle = theme.sky[0]; ctx.fillRect(0, 0, canvas.width, rise + 2); }
    ctx.drawImage(back, 0, rise, canvas.width, canvas.height);
    ctx.setTransform(scr.dpr, 0, 0, scr.dpr, 0, 0);
    if (state === 'menu') return;
    if (!theme.dark) for (let i = 0; i < 3; i++) { const m = Math.min(scr.w, scr.h) / 420, x = ((i * 330 * m + t * 7) % (scr.w + 200 * m)) - 100 * m, y = (70 + i * 34) * m; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(x, y, 16 * m, 0, 7); ctx.arc(x + 20 * m, y - 7 * m, 20 * m, 0, 7); ctx.arc(x + 42 * m, y, 14 * m, 0, 7); ctx.fill(); }
    if (theme.snow) for (let i = 0; i < 40; i++) art.dot((i * 137.5 + Math.sin(t + i) * 14) % scr.w, (i * 71.3 + t * (20 + i % 5 * 6)) % scr.h, 1.5 + i % 3, '#fff');
    if (state === 'city') { drawCity(); return; }
    const z = cam.u / M, j = shake * 9;
    ctx.save();
    ctx.translate(scr.w / 2 - cam.x * cam.u + (Math.random() - 0.5) * j, scr.h + cam.low * cam.u + (Math.random() - 0.5) * j);
    ctx.scale(z, z);
    drawLand();
    const mast = cam.tall ? -4.62 : -5.25, h = s.hook, d = Math.hypot(h.x - mast, h.y - s.jib) || 1;
    art.crane(lv.crane, X(mast), 0, Y(s.jib), X(cam.tall ? 4.9 : 10.7), [(h.x - mast) / d, (s.jib - h.y) / d], t, mood, nod());
    drawBoard();
    drawRack();
    drawScene();
    drawGuest();
    if (fin) drawFinale();
    dropLine();
    if (lv.type === 'smash') { const b = s.items[0]; art.hook(X(s.pivot), Y(s.jib) + (X(s.pivot) - X(mast)) * nod(), X(b.x), Y(b.y + b.h / 2), 0); }
    else { const b = s.held; art.hook(X(trolley), Y(s.jib) + (X(trolley) - X(mast)) * nod(), X(h.x), Y(h.y), b && b.kind !== 'roof' ? Math.min(b.w * M * 0.36, 45) : 0); }
    if (!fin) s.items.filter(function (i) { return i.state === 'rack' || i.state === 'back'; }).forEach(drawItem);
    if (s.held && !(fin && s.held.kind !== 'ball')) drawItem(s.held);
    hint();
    floats.forEach(function (f) { ctx.globalAlpha = Math.min(1, (1.1 - f.t) * 2); art.text(f.text, X(f.x) + 95, Y(f.y + f.t), 46, '#ff8c1a', '#fff'); ctx.globalAlpha = 1; });
    bits.forEach(function (b) { ctx.globalAlpha = Math.min(1, b.life * 2); art.dot(X(b.x), Y(b.y), b.r, b.c); }); ctx.globalAlpha = 1;
    ctx.restore();
    // Скільки завдань у рівні вже зроблено.
    if (state === 'play' && lv.tasks.length > 1) lv.tasks.forEach(function (_, i) { art.dot(scr.w / 2 + (i - (lv.tasks.length - 1) / 2) * 22, 16 + scr.top, 7, i < s.task || (i === s.task && s.phase === 'out') ? '#43a047' : i === s.task ? '#ffb300' : 'rgba(255,255,255,.75)'); });
    if (state === 'win') drawWin();
  }
  function drawWin() {
    const m = Math.min(scr.w / 420, scr.h / 380), x = scr.w / 2, y = scr.h * 0.42;
    ctx.fillStyle = 'rgba(10,30,70,' + Math.min(0.35, stateT) + ')'; ctx.fillRect(0, 0, scr.w, scr.h);
    for (let i = 0; i < 3; i++) {
      const k = clamp((stateT - 0.25 - i * 0.35) / 0.3, 0, 1), r = (i === 1 ? 62 : 48) * m * (k ? 0.4 + k * 0.6 + Math.sin(k * Math.PI) * 0.3 : 0.9);
      ctx.save(); ctx.translate(x + (i - 1) * 118 * m, y - (i === 1 ? 24 * m : 0)); ctx.rotate((i - 1) * 0.16);
      art.star(0, 0, 52 * m); ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.fill();
      if (i < won && k) { art.star(0, 0, r); ctx.fillStyle = '#ffd000'; ctx.fill(); ctx.strokeStyle = '#ff9500'; ctx.lineWidth = 5 * m; ctx.lineJoin = 'round'; ctx.stroke(); }
      ctx.restore();
    }
  }

  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame); // першим: один збій кадру не зупиняє гру
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (scr.w !== window.innerWidth || scr.h !== window.innerHeight) resize(); // iPhone після повороту повідомляє розмір із запізненням
    update(dt);
    draw();
  }

  // --- кнопки ---
  const ICON = ['🔊', '🔉', '🔇']; // усе, без музики, тиша
  let sound = Math.max(0, ICON.indexOf(read(SOUND)));
  function applySound() { audio.setMusic(sound === 0); audio.setMuted(sound === 2); $('sound').textContent = ICON[sound]; }
  $('sound').addEventListener('click', function () { sound = (sound + 1) % 3; write(SOUND, ICON[sound]); applySound(); });
  $('play').addEventListener('click', function () {
    audio.init();
    applySound();
    $('menu').hidden = true;
    document.body.classList.add('playing');
    if (progress.level) openCity(); else openLevel(0);
  });
  $('next').addEventListener('click', function () { audio.sfx('click'); if (state === 'win') openCity(); else openLevel(progress.level); });
  $('map').addEventListener('click', function () { audio.sfx('click'); fresh = -1; openCity(); });
  if (progress.level) $('level').textContent = 'Рівень ' + (progress.level + 1);

  canvas.addEventListener('pointerdown', function (e) { try { canvas.setPointerCapture(e.pointerId); } catch (x) { /* штучна подія */ } down(e); });
  canvas.addEventListener('pointermove', move);
  ['pointerup', 'pointercancel'].forEach(function (n) { canvas.addEventListener(n, up); });
  // iPhone зараховує дотик лише тоді, коли палець відпустили: самого pointerdown замало, щоб повернути звук після дзвінка.
  ['pointerdown', 'pointerup', 'touchend'].forEach(function (n) { window.addEventListener(n, function () { audio.wake(); }, true); });
  ['touchstart', 'touchmove'].forEach(function (n) { canvas.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe($('safe')); // виріз камери міняє місце після повороту
  document.addEventListener('visibilitychange', function () {
    audio.setHidden(document.hidden);
    if (document.hidden) { finger = null; hang = false; if (s) s.release(); } else if (state === 'play') ask(); // нагадуємо завдання
  });
  if (root.stats) root.stats.onClose = function () { if (updateReady && state === 'menu') location.reload(); };

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    // Першого разу сторінкою керує сторож меню, тож дивимось саме на свого.
    const mine = function () { const c = navigator.serviceWorker.controller; return !!c && c.scriptURL === new URL('sw.js', location.href).href; };
    const had = mine();
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!had || updateReady) return;
      updateReady = true;
      if (state === 'menu' && !(root.stats && root.stats.isOpen())) location.reload(); // посеред гри чекаємо кінця рівня
    });
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(function () {}); });
  }

  art.use(ctx);
  resize();
  requestAnimationFrame(frame);
  root.main = {
    update: update,
    peek: function () { return { state: state, lv: lv, s: s, cam: cam, scr: scr, progress: progress, hang: hang, fin: fin, guest: guest, gift: giftAt, toScreen: function (x, y) { return [scr.w / 2 + (x - cam.x) * cam.u, scr.h - (y - cam.low) * cam.u]; } }; }
  };
})(window.RG = window.RG || {});
