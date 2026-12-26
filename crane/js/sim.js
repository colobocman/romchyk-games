// Справжня фізика будмайданчика (planck.js): кран, вантажі, вежа, куля. Без малювання, перевіряється в Node.
// Метри, вісь y вгору. Нуль — земля посередині майданчика; працюємо на смузі від −4 до 4.
(function (root) {
  'use strict';
  const node = typeof window === 'undefined';
  const core = node ? require('./core.js') : root.core;
  const P = node ? require('./planck.min.js') : window.planck;
  const STEP = 1 / 60, HALF = 4.3, U = core.UNIT, PAN = 1.7;

  function create(lv) {
    const world = new P.World({ gravity: { x: 0, y: -13 } });
    const s = { lv: lv, task: 0, items: [], held: null, done: false, slips: 0, falls: 0, t: 0, world: world, events: [], hook: { x: 2, y: 5 }, jib: 7, rack: function (i) { return [7 + i, 1]; }, truck: null, cols: null, used: 0, phase: 'in', phaseT: 0, idle: 0 };
    const ground = world.createBody();
    let joint = null, want = { x: 2, y: 5 }, aim = { x: 2, y: 5 }, script = null, later = [], sceneBodies = [], pivot = null, uid = 0, rest = 0;
    const T = function () { return lv.tasks[s.task]; };
    const emit = function (type, data) { s.events.push(Object.assign({ type: type }, data)); };
    const clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };

    function wall(x, y, hw, hh, body) { return (body || ground).createFixture({ shape: new P.Box(hw, hh, { x: x, y: y }, 0), friction: 0.9 }); }
    // Земля. Під міст — з прірвою.
    let earth = [];
    function dig(gap) {
      earth.forEach(function (f) { ground.destroyFixture(f); });
      const g = gap / 2;
      earth = gap ? [wall(-g - 20, -3, 20, 3), wall(g + 20, -3, 20, 3), wall(0, -0.72, g, 0.08)] : [wall(0, -3, 40, 3)];
    }
    dig(0);

    function setState(it, st) { it.state = st; it.t = 0; }
    function addBody(it, x, y, a) {
      const b = world.createBody({ type: 'dynamic', position: { x: x, y: y }, angle: a || 0, angularDamping: 3, linearDamping: 0.05, bullet: true });
      const shape = it.kind === 'ball' || it.shape === 'round' ? new P.Circle(it.w / 2) : it.kind === 'roof' || it.shape === 'tri' ? new P.Polygon([{ x: -it.w / 2, y: -it.h / 2 }, { x: it.w / 2, y: -it.h / 2 }, { x: 0, y: it.h / 2 }]) : new P.Box(it.w / 2, it.h / 2);
      b.createFixture({ shape: shape, density: it.kind === 'ball' ? 6 : 1, friction: 0.95, restitution: 0.02 });
      b.setUserData(it); it.body = b;
      return b;
    }
    function drop(it) { if (it.body) { world.destroyBody(it.body); it.body = null; } }
    function solid(it, on) { for (let f = it.body.getFixtureList(); f; f = f.getNext()) f.setSensor(!on); it.ghost = !on; }
    function sync(it) { const p = it.body.getPosition(); it.x = p.x; it.y = p.y; it.a = it.body.getAngle(); }
    // Під шалькою вагів ящик ще прозорий: на телефоні склад саме під нею.
    function under(it) { return !!lv.scale && Math.abs(it.x - PAN) < 1.8 + it.w / 2 && it.y - it.h / 2 < s.truck.y + 0.1; }
    function touching(it, test) {
      for (let e = it.body.getContactList(); e; e = e.next) if (e.contact.isTouching() && (!test || test(e.other))) return true;
      return false;
    }

    // --- завдання ---
    function fill(list, kind) {
      s.items.forEach(drop);
      s.items = list.map(function (d, i) { const p = s.rack(i, d); return Object.assign({}, d, { id: ++uid, kind: kind, slot: i, state: 'rack', t: -0.09 * i, x: p[0], y: p[1], a: 0 }); });
    }
    function openTask() {
      const t = T();
      sceneBodies.forEach(function (b) { world.destroyBody(b); });
      sceneBodies = []; s.truck = null; s.cols = null; s.used = 0; script = null; s.idle = 0; rest = 0;
      s.phaseT = 0; s.phase = 'play';
      const type = lv.type;
      if (type === 'tower') {
        fill(t.items, 'block');
        // Підмурок і перший поверх уже стоять: з них видно, як росте ряд.
        sceneBodies = [world.createBody()];
        wall(0, 0.5, 1.75, 0.5, sceneBodies[0]); wall(0, 1.5, 1.5, 0.5, sceneBodies[0]);
        s.base = 2; s.roof = null;
      } else if (type === 'load') {
        fill(t.items, 'crate');
        if (lv.scale) { // ваги: ліворуч звір, праворуч шалька для ящиків
          const q = world.createBody({ type: 'kinematic', position: { x: PAN, y: 1.85 } });
          wall(0, -0.1, 1.7, 0.1, q); wall(-1.68, 0.2, 0.07, 0.3, q); wall(1.68, 0.2, 0.07, 0.3, q);
          sceneBodies = [q];
          s.truck = { body: q, x: 0, sum: 0, over: false };
          emit('task'); return;
        }
        const b = world.createBody({ type: 'kinematic', position: { x: -13, y: 0 } });
        wall(0, 0.95, 2.3, 0.12, b); wall(-2.35, 1.35, 0.1, 0.5, b); wall(2.35, 1.35, 0.1, 0.5, b); wall(3.05, 1.1, 0.62, 1.1, b);
        sceneBodies = [b];
        s.truck = { body: b, x: -13, sum: 0, over: false };
        s.phase = 'arrive';
      } else if (type === 'smash') {
        if (!s.items.length) {
          fill([{ label: '', w: 1.3, h: 1.3, color: '#455a64' }], 'ball');
          pivot = world.createBody({ type: 'kinematic', position: { x: 0, y: s.jib } });
          const ball = s.items[0];
          addBody(ball, 0, 3.4, 0); setState(ball, 'free');
          s.rope = world.createJoint(new P.RopeJoint({ maxLength: s.jib - 3.2, localAnchorA: { x: 0, y: 0 }, localAnchorB: { x: 0, y: 0 } }, pivot, ball.body));
          s.pivot = 0;
        }
        s.wreck = null;
        if (t.kind === 'free') { // гора ящиків: бий скільки хочеш, хибного удару немає
          s.wreck = [];
          const ball = s.items[0].body;
          ball.setPosition({ x: 0, y: 3.5 }); ball.setLinearVelocity({ x: 0, y: 0 }); s.rope.setMaxLength(Math.max(1, s.jib - 3.4)); pivot.setPosition({ x: 0, y: s.jib });
          // Щоразу інша споруда: піраміда, мур, дві вежі, замок. Ряди знизу вгору, у ряду — місця ящиків.
          const pile = [[[-2, -1, 0, 1, 2], [-1.5, -0.5, 0.5, 1.5], [-1, 0, 1]], [[-1.5, -0.5, 0.5, 1.5], [-1.5, -0.5, 0.5, 1.5], [-1.5, -0.5, 0.5, 1.5]], [[-2.2, -1.2, 1.2, 2.2], [-2.2, -1.2, 1.2, 2.2], [-2.2, -1.2, 1.2, 2.2]], [[-2, -1, 0, 1, 2], [-2, -1, 0, 1, 2], [-2, 0, 2]]][Math.floor(lv.n / core.TYPES.length) % 4];
          pile.forEach(function (list, row) { const n = list.length; for (let i = 0; i < n; i++) {
            const q = world.createBody({ type: 'dynamic', position: { x: list[i] * 0.86, y: 0.41 + row * 0.81 }, angularDamping: 0.4 });
            q.createFixture({ shape: new P.Box(0.4, 0.4), density: 0.35, friction: 0.6, restitution: 0.1 });
            q.home = { x: q.getPosition().x, y: q.getPosition().y }; q.no = row * 5 + i;
            s.wreck.push(q); sceneBodies.push(q);
          } });
        }
        const n = t.cols.length, gap = n > 3 ? 2.2 : 2.7;
        s.cols = t.cols.map(function (v, i) {
          const x = (i - (n - 1) / 2) * gap, c = { num: v, x: x, t: -0.12 * i, hit: 0, bits: [], broken: false };
          c.body = world.createBody({ position: { x: x, y: 0 } });
          wall(0, 1.05, 0.72, 1.05, c.body);
          c.body.setUserData({ col: c });
          sceneBodies.push(c.body);
          return c;
        });
      } else if (type === 'word') {
        fill(t.items, 'letter');
        const row = t.row || t.word.split(''), n = row.length, b = world.createBody();
        s.cell = 1.34;
        wall(0, 0.45, n * s.cell / 2, 0.1, b);
        for (let i = 0; i <= n; i++) wall((i - n / 2) * s.cell, 0.72, 0.05, 0.22, b);
        sceneBodies = [b];
        s.cells = row.map(function (l, i) { return { want: l, x: (i - (n - 1) / 2) * s.cell, it: i < (t.given || 0) ? { given: true } : null }; });
      } else if (type === 'bridge') {
        fill(t.items, 'beam');
        dig(t.need * U);
      } else if (type === 'sort') {
        fill(t.items, 'crate');
        const b = world.createBody();
        s.bins = t.bins.map(function (k, i) {
          const x = (i - (t.bins.length - 1) / 2) * 2.75;
          wall(x, 0.4, 1.22, 0.4, b); wall(x - 1.24, 1.04, 0.07, 1.04, b); wall(x + 1.24, 1.04, 0.07, 1.04, b);
          return { key: k, x: x, n: 0 };
        });
        sceneBodies = [b];
      } else if (type === 'puzzle') {
        fill(t.items, 'part');
        s.spots = t.parts.map(function (q) { return Object.assign({ it: null }, q); });
      } else if (type === 'stack') {
        fill(t.items, 'block');
        s.items.forEach(function (i) { i.state = 'wait'; });
        s.level = s.land = 1; s.mid = 0; s.auto = false; s.swing = 0; s.lost = 0; s.sway = 0; s.gust = 0;
        s.pads = t.look === 'twin' ? [{ x: -1.75, top: 1 }, { x: 1.75, top: 1 }] : [{ x: 0, top: 1 }]; s.pad = s.pads[0]; s.mid = s.pad.x;
        next();
      }
      emit('task');
    }
    // --- висока вежа на влучність ---
    function next() { const it = s.items.filter(function (i) { return i.state === 'wait'; })[0]; if (it) { setState(it, 'swing'); it.a = 0; it.side = it.side || (it.num % 2 ? 1 : -1); } }
    s.drop = function (own) {
      if (s.auto && !own) return true; // цей блок ставить сам кран
      const it = s.items.filter(function (i) { return i.state === 'swing'; })[0];
      if (!it || s.phase !== 'play' || it.t < 0.25) return false;
      setState(it, 'fall'); it.v = 0; s.idle = 0; s.auto = false;
      emit('drop', { it: it });
      return true;
    };
function stackStep(dt) {
      const look = T().look;
      s.swing += dt * T().speed * (s.lost > 1 ? 0.6 : 1); // двічі повз — гойдається повільніше й ближче
      // Корабель хитає всю вежу, вітер зносить блок, поки той падає.
      const sway = look === 'boat' ? Math.sin(s.t * 0.7) * 0.85 : 0;
      s.items.forEach(function (it) { if (it.state === 'placed') it.x += sway - s.sway; });
      s.sway = sway; s.mid = s.pad.x + sway; s.land = s.pad.top;
      s.gust = look === 'wind' ? Math.sin(s.t * 0.45) : 0;
      s.items.forEach(function (it) {
        if (it.state === 'swing') {
          const reach = Math.min(1, it.t * 2);
          it.wide = it.wide || (s.lost > 1 ? 1.5 : 2.7); it.x = (s.lost > 1 ? s.mid : 0) + Math.sin(s.swing * 1.5) * it.wide; it.y = s.level + 2.6 + it.h / 2 + (1 - reach) * 1.5; it.a = Math.cos(s.swing * 1.5) * 0.09;
          s.hook.x = it.x; s.hook.y = it.y + it.h / 2;
          if (s.auto && Math.abs(it.x - s.mid) < 0.12) s.drop(true);
        } else if (it.state === 'fall') {
          it.v += 15 * dt; it.y -= it.v * dt; it.a *= 0.9; if (!it.miss) it.x += s.gust * dt * 1.3;
          const off = it.x - s.mid, pad = s.pad;
          if (!it.miss && it.y - it.h / 2 <= pad.top) {
            if (Math.abs(off) > (look === 'cake' ? 1.6 : 1.45)) { it.miss = true; it.wide = 0; s.slips++; s.lost++; emit('miss', { it: it }); return; }
            const spot = Math.abs(off) < 0.22, home = s.pads.length > 1 ? (pad === s.pads[0] ? -1.75 : 1.75) : 0;
            it.y = pad.top + it.h / 2; it.a = 0;
            pad.x = spot ? pad.x : clamp(pad.x + off * (look === 'cake' ? 0.3 : 0.55), home - (home ? 0.5 : 1.5), home + (home ? 0.5 : 1.5));
            it.x = pad.x + sway; pad.top += it.h;
            s.lost = s.lost > 2 ? 2 : 0; setState(it, 'placed');
            s.level = Math.max.apply(null, s.pads.map(function (p) { return p.top; }));
            s.pad = s.pads.slice().sort(function (a, b) { return a.top - b.top; })[0]; s.mid = s.pad.x + sway; s.land = s.pad.top;
            s.run = spot ? (s.run || 0) + 1 : 0;
            emit('stacked', { it: it, spot: spot, run: s.run });
            if (it.num === T().floors) finishTask(1.6); else next();
          } else if (it.miss) { it.a += dt * 2.6 * (off > 0 ? -1 : 1); it.x += dt * (off > 0 ? 1.4 : -1.4); if (it.y < Math.max(-1, s.level - 7)) { it.miss = false; setState(it, 'wait'); next(); if (s.lost > 2) s.auto = true; } }
        }
      });
    }
        function finishTask(wait) { s.phase = 'out'; s.phaseT = 0; s.outWait = wait; if (s.held && s.held.kind !== 'ball') back(s.held); else letGo(); emit('taskdone'); }
    function nextTask() {
      s.task++;
      if (s.task < lv.tasks.length) { openTask(); return; }
      s.task = lv.tasks.length - 1;
      s.done = true; s.phase = 'win';
      emit('win', { stars: s.stars() });
    }
    s.stars = function () { const bad = s.slips + s.falls; return bad < 2 ? 3 : bad < 5 ? 2 : 1; };

    // --- гак ---
    function letGo() { if (joint) { world.destroyJoint(joint); joint = null; } s.held = null; script = null; }
    function hang(it) {
      const b = it.body, top = it.kind === 'ball' ? 0 : it.h / 2 * 0.9;
      const p = b.getWorldPoint({ x: 0, y: top });
      aim = { x: p.x, y: p.y };
      b.setAngularDamping(it.kind === 'ball' ? 1 : 7); b.setAwake(true);
      joint = world.createJoint(new P.MouseJoint({ maxForce: b.getMass() * (it.kind === 'ball' ? 110 : 160), frequencyHz: it.kind === 'ball' ? 4 : 7, dampingRatio: 0.9 }, ground, b, p));
      s.held = it; s.idle = 0;
    }
    s.canGrab = function (it) {
      if (s.phase !== 'play' || s.held) return false;
      if (it.state === 'rack' || it.state === 'swing') return true;
      if (lv.type === 'stack') return false;
      if (it.kind === 'ball') return true;
      // Вийняти назад можна з кузова й з мосту.
      return (lv.type === 'load' && it.state === 'free') || (lv.type === 'bridge' && it.state === 'locked');
    };
    s.grab = function (it) {
      if (!s.canGrab(it)) return false;
      if (it.state === 'swing') return s.drop();
      if (it.state === 'rack') { addBody(it, it.x, it.y, 0); solid(it, false); }
      else if (it.state === 'locked') { addBody(it, it.x, it.y, 0); solid(it, false); it.state = 'held'; repack(); }
      setState(it, 'held');
      it.in = false; it.leant = null; it.hand = true;
      hang(it);
      want = { x: aim.x, y: aim.y + 0.25 };
      emit('grab', { it: it });
      return true;
    };
    // Куди тягне палець: точка гака.
    s.pull = function (x, y) { if (s.held && !script) { want = { x: x, y: y }; s.idle = 0; } };
    s.release = function () {
      const it = s.held;
      if (!it) return;
      const b = it.body;
      letGo();
      if (it.kind === 'ball') { b.setAngularDamping(1); setState(it, 'free'); return; }
      b.setAngularDamping(3);
      const v = b.getLinearVelocity(), k = Math.min(1, 2.2 / (Math.hypot(v.x, v.y) || 1));
      b.setLinearVelocity({ x: v.x * k * 0.6, y: Math.min(0, v.y * k) });
      sync(it);
      if (it.ghost || Math.abs(it.x) > HALF + 0.4) back(it); else { setState(it, 'free'); it.still = 0; }
    };
    // Кран сам довезе вантаж до x й опустить: для дотику й для підказки.
    s.carry = function (it, x, y) {
      if (it.state === 'swing') { s.auto = true; return true; }
      if (s.held !== it && !s.grab(it)) return false;
      it.hand = false;
      script = it.kind === 'ball' ? { k: 0, x: x, side: x > 0 ? -1 : 1 } : { k: 0, x: x };
      if (it.kind === 'part') { // везе до найближчого вільного силуету
        const open = s.spots.filter(function (q) { return !q.it && (y !== undefined || q.key === it.key); }).sort(function (a, b) { return Math.hypot(a.x - x, a.y - (y || a.y)) - Math.hypot(b.x - x, b.y - (y || b.y)); })[0];
        if (open) { script.x = open.x; script.y = open.y; }
      }
      return true;
    };
    s.busy = function () { return !!script; };
    function runScript(dt) {
      const it = s.held, high = Math.max(it.h + 1.2, s.top() + it.h + 0.7);
      script.t = (script.t || 0) + dt;
      if (it.kind === 'ball') { // розмах і удар
        const p = [[script.x + script.side * 1.9, 3.7], [script.x - script.side * 0.4, 1.1]][script.k];
        want = { x: p[0], y: p[1] };
        if (script.t > (script.k ? 0.9 : 1.1)) { script.t = 0; if (++script.k > 1) s.release(); }
        return;
      }
      if (script.k === 0) { want = { x: aim.x, y: high }; if (it.y > high - it.h / 2 - 0.35 || script.t > 1.6) { script.k = 1; script.t = 0; } }
      else if (script.k === 1) { want = { x: script.x, y: high }; if ((Math.abs(it.x - script.x) < 0.05 && Math.abs(it.body.getLinearVelocity().x) < 0.35) || script.t > 2.6) { script.k = 2; script.t = 0; } }
      else { want = { x: script.x, y: want.y - dt * 4.2 }; if ((!it.ghost && touching(it)) || script.t > 2.4 || it.y < -0.5 || (script.y !== undefined && it.y <= script.y + 0.12)) s.release(); }
    }
    // Найвище з того, що вже стоїть.
    s.top = function () {
      if (lv.type === 'stack') return s.level;
      let y = lv.type === 'tower' ? s.base : lv.scale ? 2.5 : 1.5;
      s.items.forEach(function (i) { if ((i.state === 'free' || i.state === 'placed' || i.state === 'locked') && i.kind !== 'ball' && Math.abs(i.x) < HALF) y = Math.max(y, i.y + i.h / 2); });
      return y;
    };
    function back(it) {
      if (it === s.held) letGo();
      if (it.body) { sync(it); drop(it); }
      it.from = [it.x, it.y, it.a];
      setState(it, 'back');
    }

    // --- правила місій ---
    function wrong(it, why) { s.slips++; it.no = s.t; emit('wrong', { it: it, why: why }); back(it); }
    function fell(it) { emit('fell', { it: it }); back(it); }

    function towerNext() { const t = T(); for (let i = 0; i < t.want.length; i++) if (!s.items.some(function (q) { return q.state === 'placed' && q.num === t.want[i]; })) return t.want[i]; return null; }
    s.nextNum = function () { return lv.type === 'tower' ? towerNext() : null; };
    function towerStep() {
      const up = s.items.filter(function (i) { return i.state === 'placed'; });
      up.forEach(function (i) { // впав із вежі
        if (i.y - i.h / 2 < s.base - 0.35 || Math.abs(i.x) > 3.2 || Math.abs(i.a) > 1) { if (!s.crash || s.t - s.crash > 1.5) { s.falls++; s.crash = s.t; emit('crash'); } fell(i); }
      });
      s.items.filter(function (i) { return i.state === 'free'; }).forEach(function (i) {
        if (i.y - i.h / 2 < s.base - 0.35) { if (i.t > 0.15 && touching(i)) fell(i); return; }
        if (!touching(i)) return;
        if (i.kind !== 'roof' && i.num !== towerNext()) { wrong(i, 'next'); return; }
        if (i.kind === 'roof' && towerNext() !== null) { fell(i); return; }
        const v = i.body.getLinearVelocity();
        i.still = Math.hypot(v.x, v.y) < 0.2 && Math.abs(i.body.getAngularVelocity()) < 0.25 ? i.still + STEP : 0;
        if (i.still < 0.3) return;
        setState(i, 'placed');
        i.body.setLinearDamping(1.2); i.body.setAngularDamping(6);
        // Двічі впало — далі блоки прилипають, щоб добудувати вдалось напевно.
        if (s.falls > 1) i.body.setType('static');
        emit('placed', { it: i, off: i.x });
        if (i.kind === 'roof') { s.items.forEach(function (q) { if (q.body) q.body.setType('static'); }); finishTask(2.6); }
        else if (towerNext() === null) addRoof();
      });
    }
    function addRoof() {
      s.items.filter(function (i) { return i.state !== 'placed'; }).forEach(drop);
      s.items = s.items.filter(function (i) { return i.state === 'placed'; });
      const p = s.rack(1, { w: 2.4, h: 1.2 });
      s.roof = { id: ++uid, kind: 'roof', label: '', w: 2.4, h: 1.2, color: '#e57373', slot: 1, state: 'rack', t: 0, x: p[0], y: p[1], a: 0 };
      s.items.push(s.roof);
      emit('roof');
    }

    function loadStep(dt) {
      const tr = s.truck, t = T(), x = lv.scale ? 0 : tr.body.getPosition().x, mid = lv.scale ? PAN : 0, half = lv.scale ? 1.75 : 2.35;
      tr.x = x;
      if (lv.scale) { // шалька йде вниз, коли на ній важче
        tr.tilt = clamp((tr.sum - t.need) / Math.max(4, t.need), -1, 1);
        tr.y = tr.body.getPosition().y;
        tr.body.setLinearVelocity({ x: 0, y: clamp((1.2 - tr.tilt * 0.65 - tr.y) * 4, -1.3, 1.3) });
      }
      if (s.phase === 'arrive') { tr.body.setLinearVelocity({ x: Math.min(9, Math.max(0.4, -x * 2.2)), y: 0 }); if (x > -0.03) { tr.body.setLinearVelocity({ x: 0, y: 0 }); s.phase = 'play'; emit('ready'); } return; }
      if (s.phase !== 'play') return;
      let sum = 0, calm = true;
      s.items.forEach(function (i) {
        if (i.state !== 'free') return;
        const v = i.body.getLinearVelocity(), slow = Math.hypot(v.x, v.y) < 0.15;
        if (i.y - i.h / 2 < 0.85 && touching(i, function (b) { return b === ground; }) || i.y < -1 || (slow && touching(i) && Math.abs(i.x - mid) > half + i.w * 0.4)) { fell(i); return; }
        i.in = i.in || touching(i); // ледь підстрибнув у кузові — усе ще вантаж
        if (!i.in) { calm = false; return; }
        sum += i.num; if (!slow) calm = false;
      });
      if (sum !== tr.sum) { const up = sum > tr.sum; tr.sum = sum; rest = 0; emit('sum', { sum: sum, up: up }); }
      rest = calm && !s.held ? rest + dt : 0;
      if (rest < 0.3) return;
      if (sum === t.need && !(lv.scale && Math.abs(tr.y - 1.2) > 0.03)) {
        s.items.forEach(function (i) { if (i.state === 'free') { sync(i); drop(i); setState(i, 'cargo'); i.dx = i.x; } });
        finishTask(2.8);
      } else if (sum > t.need !== tr.over) { tr.over = sum > t.need; if (tr.over) { s.slips++; emit('over', { by: sum - t.need }); } }
    }

    function smashStep(dt) {
      const ball = s.items[0];
      const goal = clamp((s.held ? want.x : 0) * 0.75, -2.6, 2.6), px = pivot.getPosition().x;
      pivot.setLinearVelocity({ x: clamp((goal - px) * 2, -3.5, 3.5), y: 0 });
      s.pivot = px;
      // Без діла куля висить над стінами, а в руках трос відпускає її донизу.
      const len = s.jib - (s.held || ball.t < 0.9 ? 1 : s.wreck ? 3.5 : 3.2), now = s.rope.getMaxLength();
      if (Math.abs(len - now) > 0.01) { s.rope.setMaxLength(now + clamp(len - now, -5 * dt, 14 * dt)); ball.body.setAwake(true); }
      s.cols.forEach(function (c) { c.t += dt; if (c.hit > 0) c.hit -= dt; });
      // Кулю притиснули до стіни без розгону: кран сам робить розмах. На одну стіну — раз за один захват.
      if (s.wreck && s.phase === 'play') {
        const down = s.wreck.filter(function (q) { const p = q.getPosition(); if (!q.hit && Math.hypot(p.x - q.home.x, p.y - q.home.y) > 0.5) { q.hit = true; emit('knock', { x: p.x, y: p.y }); } return q.hit; }).length;
        s.knocked = down;
        if (down >= 9 || s.phaseT > 45) { emit('wrecked'); finishTask(2.2); }
      }
      const by = s.phase === 'play' && !script && ball.hand && s.cols.filter(function (c) { return !c.broken && c.hit <= 0 && c.t > 0.5 && c !== ball.leant && touching(ball, function (b) { return b === c.body; }); })[0];
      ball.lean = by ? (ball.lean || 0) + dt : 0;
      if (ball.lean > 0.2) { ball.lean = 0; s.carry(ball, by.x); ball.leant = by; }
      if (ball.y < -2 || Math.abs(ball.x) > 12) { ball.body.setPosition({ x: 0, y: 3.4 }); ball.body.setLinearVelocity({ x: 0, y: 0 }); }
    }
    world.on('begin-contact', function (c) {
      if (lv.type !== 'smash' || s.phase !== 'play') return;
      const a = c.getFixtureA().getBody(), b = c.getFixtureB().getBody(), ua = a.getUserData(), ub = b.getUserData();
      const col = (ua && ua.col) || (ub && ub.col), ball = ua && ua.kind === 'ball' ? a : ub && ub.kind === 'ball' ? b : null;
      if (!col || !ball || col.hit > 0 || col.broken || col.t < 0.5) return;
      const v = ball.getLinearVelocity(), speed = Math.hypot(v.x, v.y);
      if (speed < 2.4 || (!s.held && s.t - (s.clang || -9) < 1.5)) return; // відскік від чужої стіни об сусідню — не удар
      col.hit = 0.7; (ball.getUserData() || {}).leant = col;
      const right = col.num === T().num, kick = { x: v.x, y: v.y };
      if (right) { s.phase = 'boom'; s.phaseT = 0; }
      later.push(function () {
        if (!right) { s.slips++; s.clang = s.t; ball.setLinearVelocity({ x: -kick.x * 0.5, y: Math.abs(kick.y) * 0.4 + 1 }); emit('clang', { col: col }); return; }
        col.broken = true;
        const at = sceneBodies.indexOf(col.body);
        if (at >= 0) sceneBodies.splice(at, 1);
        world.destroyBody(col.body);
        for (let i = 0; i < 12; i++) { // стіна розлітається на цеглини
          const q = world.createBody({ type: 'dynamic', position: { x: col.x + (i % 3 - 1) * 0.47, y: 0.27 + Math.floor(i / 3) * 0.53 }, angularDamping: 0.5 });
          q.createFixture({ shape: new P.Box(0.22, 0.25), density: 0.25, friction: 0.6, restitution: 0.2 });
          q.setLinearVelocity({ x: kick.x * (0.35 + (i % 4) * 0.12), y: 1.5 + (i * 7 % 5) * 1.1 });
          q.setAngularVelocity((i * 13 % 7 - 3) * 2);
          col.bits.push(q); sceneBodies.push(q);
        }
        emit('boom', { col: col });
        finishTask(1.7);
      });
    });

    function wordStep() {
      s.items.filter(function (i) { return i.state === 'free'; }).forEach(function (i) {
        if (!touching(i)) return;
        const n = s.cells.length, inside = Math.abs(i.x) < n * s.cell / 2 + 0.2;
        if (!inside) { if (i.y < 1.3) fell(i); return; }
        const c = s.cells[clamp(Math.round(i.x / s.cell + (n - 1) / 2), 0, n - 1)];
        if (c.it) { if (T().row) { wrong(i, 'full'); return; } fell(i); return; }
        if (c.want !== i.label) { wrong(i, 'letter'); return; }
        c.it = i; sync(i); drop(i);
        i.from = [i.x, i.y, i.a]; i.to = [c.x, 0.55 + i.h / 2]; setState(i, 'locked');
        emit('letter', { it: i });
        if (s.cells.every(function (q) { return q.it; })) finishTask(3.4);
      });
    }

    function repack() {
      let x = -T().need * U / 2;
      s.used = 0;
      s.items.filter(function (i) { return i.state === 'locked'; }).sort(function (a, b) { return a.at - b.at; }).forEach(function (i, k) {
        i.at = k; i.from = [i.x, i.y, 0]; i.to = [x + i.w / 2, -0.3]; i.t = 0; x += i.w; s.used += i.num;
      });
    }
    function bridgeStep() {
      const need = T().need;
      s.items.filter(function (i) { return i.state === 'free'; }).forEach(function (i) {
        if (!touching(i) && !s.items.some(function (q) { return q.state === 'locked' && Math.abs(q.x - i.x) < (q.w + i.w) / 2 && i.y < q.y + 0.7; })) return;
        if (Math.abs(i.x) > need * U / 2 + 1.2) { fell(i); return; }
        if (s.used + i.num > need) { wrong(i, 'long'); return; }
        sync(i); drop(i);
        setState(i, 'locked'); i.at = 99; const a = i.a;
        repack(); i.from[2] = a;
        emit('beam', { it: i, used: s.used });
        if (s.used === need) finishTask(3.6);
      });
    }

    function sortStep() {
      s.items.filter(function (i) { return i.state === 'free'; }).forEach(function (i) {
        if (!touching(i)) return;
        const b = s.bins.filter(function (q) { return Math.abs(q.x - i.x) < 1.2; })[0];
        if (!b || i.y > 3.2) { if (i.t > 1 || i.y < 1.2) fell(i); return; }
        if (i.y - i.h / 2 > 1.95 && i.t < 1.2) return;
        if (b.key !== i.bin) { wrong(i, 'bin'); return; }
        // Кожен ящик стає на своє місце на дні, щоб ніхто не загородив контейнер.
        sync(i); drop(i);
        i.from = [i.x, i.y, i.a]; i.to = [b.x + (b.n % 2 ? 0.58 : -0.58), 0.8 + i.h / 2 + Math.floor(b.n / 2) * i.h]; b.n++; setState(i, 'locked');
        emit('sorted', { it: i });
        if (s.items.every(function (q) { return q.state === 'locked'; })) finishTask(2.4);
      });
    }

    function partStep() {
      s.items.filter(function (i) { return i.state === 'free'; }).forEach(function (i) {
        const near = s.spots.filter(function (q) { return !q.it && Math.hypot(q.x - i.x, q.y - i.y) < 1; }).sort(function (a, b) { return Math.hypot(a.x - i.x, a.y - i.y) - Math.hypot(b.x - i.x, b.y - i.y); });
        // Відпустили над своїм місцем, хоч і зависоко, — деталь сама опуститься.
        const c = near.filter(function (q) { return q.key === i.key; })[0] || s.spots.filter(function (q) { return !q.it && q.key === i.key && Math.abs(q.x - i.x) < 0.85 && i.y > q.y; }).sort(function (a, b) { return Math.abs(a.x - i.x) - Math.abs(b.x - i.x); })[0];
        if (!c) { if (near.length && i.t < 0.1) { wrong(i, 'shape'); return; } if (touching(i)) fell(i); return; }
        c.it = i; sync(i); drop(i);
        i.from = [i.x, i.y, i.a]; i.to = [c.x, c.y]; i.z = c.z; setState(i, 'locked');
        emit('part', { it: i });
        if (s.spots.every(function (q) { return q.it; })) finishTask(3.4);
      });
    }

    // --- хід часу ---
    function tick() {
      const dt = STEP;
      s.t += dt; s.phaseT += dt;
      s.idle = s.held ? 0 : s.idle + dt;
      if (s.held) {
        const it = s.held;
        if (script) runScript(dt);
        if (s.held) {
          const lift = it.kind === 'ball' ? 0 : it.h / 2, max = it.kind === 'ball' ? 16 : 13;
          const ty = clamp(want.y, -6, s.jib - 0.75), dx = want.x - aim.x, dy = ty - aim.y, d = Math.hypot(dx, dy), k = Math.min(1, max * dt / (d || 1));
          aim.x += dx * k; aim.y += dy * k;
          // Над землею вантаж твердий, а поки він на складі чи всередині чогось — прозорий.
          if (it.ghost && it.y - lift > 0.04 && Math.abs(it.x) < HALF + 1.5 && !touching(it) && !under(it)) solid(it, true);
          joint.setTarget(aim);
          if (it.kind !== 'ball') { // хитається, але не перекидається: стропи тримають рівно
            const b = it.body, a = b.getAngle(), turn = Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
            b.setAngularVelocity(b.getAngularVelocity() * 0.86 - clamp(a - turn, -1, 1) * 1.5);
          }
          if (joint && !it.ghost && it.kind !== 'ball' && it.y < -1.2) back(it);
        }
      }
      world.step(dt, 8, 4);
      const run = later; later = []; run.forEach(function (f) { f(); });
      s.items.forEach(function (it) {
        it.t += dt;
        if (it.body) sync(it);
        else if (it.state === 'locked' && it.from) { const k = Math.min(1, it.t / Math.max(0.22, (it.from[1] - it.to[1]) * 0.13)); it.x = it.from[0] + (it.to[0] - it.from[0]) * k; it.y = it.from[1] + (it.to[1] - it.from[1]) * k; it.a = it.from[2] * (1 - k); }
        else if (it.state === 'cargo') it.x = it.dx + s.truck.x;
        else if (it.state === 'rack') { const p = s.rack(it.slot, it); it.x = p[0]; it.y = p[1]; it.a = 0; }
        else if (it.state === 'back') {
          const p = s.rack(it.slot, it), k = Math.min(1, it.t / 0.65);
          it.x = it.from[0] + (p[0] - it.from[0]) * k; it.y = it.from[1] + (p[1] - it.from[1]) * k + Math.sin(k * Math.PI) * 1.8; it.a = it.from[2] * (1 - k);
          if (k === 1) setState(it, 'rack');
        }
      });
      const h = s.held;
      if (h) { const p = h.kind === 'ball' ? { x: h.x, y: h.y } : h.body.getWorldPoint({ x: 0, y: h.h / 2 }); s.hook.x = p.x; s.hook.y = p.y; }
      else if (lv.type !== 'smash' && lv.type !== 'stack') { const k = Math.min(1, dt * 3); s.hook.x += (1.5 - s.hook.x) * k; s.hook.y += (Math.max(s.jib - 1.6, s.top() + 1.3) - s.hook.y) * k; }
      if (lv.type === 'load') loadStep(dt);
      if (lv.type === 'smash') smashStep(dt);
      if (s.phase === 'play') { if (lv.type === 'tower') towerStep(); if (lv.type === 'word') wordStep(); if (lv.type === 'bridge') bridgeStep(); if (lv.type === 'sort') sortStep(); if (lv.type === 'puzzle') partStep(); }
      if (lv.type === 'stack') stackStep(dt);
      if (s.phase === 'out') {
        if (lv.type === 'load' && !lv.scale && s.phaseT > 0.7) s.truck.body.setLinearVelocity({ x: Math.min(11, (s.phaseT - 0.7) * 9), y: 0 });
        if (s.phaseT > s.outWait) nextTask();
      }
    }
    let spare = 0;
    s.step = function (dt) {
      spare = Math.min(0.1, spare + dt);
      while (spare >= STEP - 1e-9) { spare -= STEP; tick(); }
      const e = s.events; s.events = []; return e;
    };
    // Розкладка змінилась (повернули телефон): нові місця на складі й висота стріли.
    s.layout = function (o) {
      s.rack = o.rack; s.jib = o.jib;
      if (pivot) { pivot.setPosition({ x: pivot.getPosition().x, y: s.jib }); s.items[0].body.setAwake(true); }
    };

    // Корисний наступний хід: { it, x }. Для руки-підказки, самодопомоги й перевірок.
    s.answer = function () {
      const t = T(), rack = s.items.filter(function (i) { return i.state === 'rack'; });
      if (s.phase !== 'play') return null;
      if (lv.type === 'tower') {
        if (s.roof) { const top = s.items.filter(function (i) { return i.state === 'placed'; }).sort(function (a, b) { return b.y - a.y; })[0]; return s.roof.state === 'rack' ? { it: s.roof, x: top ? top.x : 0 } : null; }
        const n = towerNext(), it = rack.filter(function (i) { return i.num === n; })[0], up = s.items.filter(function (i) { return i.state === 'placed'; }).sort(function (a, b) { return b.y - a.y; })[0];
        return it ? { it: it, x: up ? up.x * 0.5 : 0 } : null;
      }
      if (lv.type === 'stack') { const it = s.items.filter(function (i) { return i.state === 'swing'; })[0]; return it && !s.auto ? { it: it, x: s.mid } : null; }
      if (lv.type === 'puzzle') { const it = rack.slice().sort(function (a, b) { return a.z - b.z; })[0], c = it && s.spots.filter(function (q) { return !q.it && q.key === it.key; })[0]; return c ? { it: it, x: c.x, y: c.y } : null; }
      if (lv.type === 'smash') { if (s.wreck) return { it: s.items[0], x: s.phaseT % 8 < 4 ? -0.9 : 0.9 }; const c = s.cols.filter(function (q) { return q.num === t.num; })[0]; return { it: s.items[0], x: c.x }; }
      if (lv.type === 'word') {
        for (let i = 0; i < s.cells.length; i++) if (!s.cells[i].it) { const it = rack.filter(function (q) { return q.label === s.cells[i].want; })[0]; if (it) return { it: it, x: s.cells[i].x }; }
        return null;
      }
      if (lv.type === 'sort') { const it = rack[0]; return it ? { it: it, x: s.bins.filter(function (b) { return b.key === it.bin; })[0].x } : null; }
      const on = s.items.filter(function (i) { return lv.type === 'load' ? i.state === 'free' : i.state === 'locked'; }), have = lv.type === 'load' ? s.truck.sum : s.used;
      if (have === t.need) return null;
      const pick = core.subset(rack.map(function (i) { return i.num; }), t.need - have);
      if (pick && pick.length) {
        const it = rack[pick[0]];
        if (lv.type === 'bridge') return { it: it, x: -t.need * U / 2 + (s.used + it.num / 2) * U };
        // Де в кузові найнижче.
        let bx = lv.scale ? PAN : -1.4, by = 99;
        (lv.scale ? [PAN - 1, PAN, PAN + 1] : [-1.5, -0.4, 0.7, 1.6]).forEach(function (x) { let y = 0; on.forEach(function (i) { if (Math.abs(i.x - x) < (i.w + it.w) / 2) y = Math.max(y, i.y + i.h / 2); }); if (y < by - 0.05) { by = y; bx = x; } });
        return { it: it, x: bx };
      }
      // Так не зійдеться: складаємо заново з усього, що є, і прибираємо зайве.
      const all = on.concat(rack), good = core.subset(all.map(function (i) { return i.num; }), t.need) || [];
      const out = on.filter(function (i) { return good.indexOf(all.indexOf(i)) < 0; }).sort(function (a, b) { return b.y - a.y; })[0];
      return out ? { it: out, x: 9, off: true } : null;
    };

    openTask();
    return s;
  }

  root.sim = { create: create, HALF: HALF, PAN: PAN };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.sim;
})(typeof window !== 'undefined' ? (window.RG = window.RG || {}) : {});
