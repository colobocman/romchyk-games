// Підземелля: земля, яку риє палець, кульки, що котяться, вантажівки, вода й машинка. Без малювання, перевіряється в Node.
(function (root) {
  'use strict';
  const core = typeof require !== 'undefined' && typeof module !== 'undefined' ? require('./core.js') : root.core;
  const sim = {}, R = core.R, C = 0.125, GRAV = 13, SUB = 4, NEED = 9;
  const clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  const RIM = Array.from({ length: 10 }, function (_, i) { return [Math.cos(i * Math.PI / 5), Math.sin(i * Math.PI / 5)]; });
  sim.NEED = NEED;

  // q — завдання, m — план із core.makeMap.
  sim.create = function (q, m) {
    const nx = Math.ceil(m.w / C) + 1, ny = Math.ceil(m.h / C) + 1, soil = new Float32Array(nx * ny), fresh = new Float32Array(nx * ny), bed = new Float32Array(nx * ny);
    const s = { q: q, m: m, balls: [], trucks: [], phase: 'in', phaseT: 0, t: 0, idle: 0, misses: 0, done: false, next: 0, parts: [], drill: null, heal: 0, moved: false };
    let events = [];
    const emit = function (type, o) { events.push(Object.assign({ type: type }, o || {})); };

    // --- земля: додатне — всередині ґрунту, відстань до найближчого повітря ---
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const x = i * C, y = j * C;
      let f = Math.min(y - m.sky, m.deep + 0.1 - y);
      m.pockets.forEach(function (p) { f = Math.min(f, core.pocketGap(p, x, y)); });
      fresh[j * nx + i] = soil[j * nx + i] = f;
    }
    function paintBed() { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) bed[j * nx + i] = core.bedAt(m, i * C, j * C); }
    paintBed();
    function at(a, x, y) {
      x = clamp(x / C, 0, nx - 1.001); y = clamp(y / C, 0, ny - 1.001);
      const i = x | 0, j = y | 0, u = x - i, v = y - j, k = j * nx + i;
      return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + nx] * (1 - u) + a[k + nx + 1] * u) * v;
    }
    const solid = s.solid = function (x, y) { return Math.max(at(soil, x, y), at(bed, x, y)); };
    s.soilAt = function (x, y) { return at(soil, x, y); };

    // Прорити відрізок. Повертає, скільки справді вирито (щоб не шуміти в порожньому ході).
    function carve(x0, y0, x1, y1, r) {
      const E = r + 1, i0 = Math.max(0, Math.floor((Math.min(x0, x1) - E) / C)), i1 = Math.min(nx - 1, Math.ceil((Math.max(x0, x1) + E) / C));
      const j0 = Math.max(0, Math.floor((Math.min(y0, y1) - E) / C)), j1 = Math.min(ny - 1, Math.ceil((Math.max(y0, y1) + E) / C));
      const dx = x1 - x0, dy = y1 - y0, l = dx * dx + dy * dy || 1e-9;
      if (s.onCarve) s.onCarve(x0, y0, x1, y1, r); // малюнок ходу
      let dug = 0;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = i * C, y = j * C, k = clamp(((x - x0) * dx + (y - y0) * dy) / l, 0, 1), d = Math.hypot(x - x0 - dx * k, y - y0 - dy * k) - r, q = j * nx + i;
        if (d < soil[q]) { if (d < 0 && soil[q] > 0) dug++; soil[q] = d; }
      }
      return dug * C * C;
    }
    // Палець провів від a до b.
    s.dig = function (x0, y0, x1, y1) {
      if (s.phase !== 'play' && s.phase !== 'find') return 0;
      const top = m.sky + R * 0.85, low = m.deep + 0.1;
      if (Math.max(y0, y1) < m.sky - 0.3 || Math.min(y0, y1) > low + 1) return 0;
      y0 = clamp(y0, top, low); y1 = clamp(y1, top, low); x0 = clamp(x0, R * 0.6, m.w - R * 0.6); x1 = clamp(x1, R * 0.6, m.w - R * 0.6);
      s.idle = 0; s.moved = true;
      const dug = carve(x0, y0, x1, y1, R), len = Math.hypot(x1 - x0, y1 - y0);
      m.rocks.forEach(function (r) { // камінь спершу лише тріскається, та якщо терти, то розпадеться
        if (r.broken) return;
        const near = Math.hypot(r.x - x1, r.y - y1) < r.r + 0.1;
        if (near && (!r.touch || q.stones && s.t - r.at > 0.3)) { r.touch = true; r.at = s.t; r.hp--; r.shake = 0.4; if (r.hp <= 0) { r.broken = true; emit('crack', { rock: r }); } else emit('rock', { rock: r }); }
        else if (!near && Math.hypot(r.x - x1, r.y - y1) > r.r + 0.45) r.touch = false;
      });
      if (s.drill && s.phase === 'play') {
        const steps = Math.max(1, Math.ceil(len / 0.3));
        for (let i = 1; i <= steps; i++) trail(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps);
      }
      if (s.phase === 'find') s.finds.forEach(function (f) { if (!f.got && (f.rock ? f.rock.broken : Math.hypot(f.x - x1, f.y - y1) < 0.75)) { f.got = s.t || 0.001; s.found++; emit('find', { find: f, n: s.found }); } });
      if (dug > 0.02) emit('dig', { x: x1, y: y1, dug: dug });
      return dug;
    };

    // --- кульки ---
    function addBall(p, i, r, kind) { const b = { x: 0, y: 0, px: 0, py: 0, r: r, kind: kind, pocket: i, mode: 'free', truck: -1, id: s.balls.length, a: 0 }; s.balls.push(b); return b; }
    function pour(b) { const p = m.pockets[b.pocket]; b.x = b.px = p.x + (Math.random() - 0.5) * (p.w - 1); b.y = b.py = p.y - 0.1 + Math.random() * 0.2; }
    m.pockets.forEach(function (p, i) {
      const cols = Math.max(1, Math.floor((p.w - 0.5) / (p.r * 2.05)));
      for (let k = 0; k < p.n; k++) { const b = addBall(p, i, p.r, p.key || ''); b.x = b.px = p.x + (k % cols - (Math.min(cols, p.n) - 1) / 2) * p.r * 2.05 + (Math.floor(k / cols) % 2 ? 0.05 : -0.05); b.y = b.py = p.y + p.h / 2 - p.r - 0.05 - Math.floor(k / cols) * p.r * 1.8; }
    });
    (q.trucks || []).forEach(function (label, i) { s.trucks.push({ i: i, x: m.holes[i].x, w: m.holes[i].w, label: label, dx: -m.w - 3, count: 0, state: 'in', no: 0 }); });
    if (q.needs) s.pots = q.needs.map(function (n, i) { return { x: m.holes[i].x, w: m.holes[i].w, need: n, got: 0, pic: q.flowers[i], grown: 0 }; });
    if (q.type === 'order' || q.type === 'drive') { s.drill = { x: m.w * core.START, y: m.sky - 0.4, a: Math.PI, path: [], spin: 0 }; }

    function push(b, nx0, ny0, depth, h) { // виштовхнути з перешкоди: трохи відскоку, трохи тертя
      let vx = b.x - b.px, vy = b.y - b.py;
      const vn = vx * nx0 + vy * ny0;
      b.x += nx0 * depth; b.y += ny0 * depth;
      if (vn < 0) { const e = vn < -2 * h ? 0.32 : 0; vx -= vn * (1 + e) * nx0; vy -= vn * (1 + e) * ny0; }
      const tx = -ny0, vt = vx * tx + vy * nx0;
      vx -= tx * vt * 0.003; vy -= nx0 * vt * 0.003;
      b.a += vt * 0.9 / b.r * 0.5;
      b.px = b.x - vx; b.py = b.y - vy;
    }
    function terrain(b, h) {
      let deep = 0, at0 = null;
      for (let i = 0; i < 10; i++) { const x = b.x + RIM[i][0] * b.r, y = b.y + RIM[i][1] * b.r, d = solid(x, y); if (d > deep) { deep = d; at0 = [x, y, i]; } }
      if (at0) {
        const e = 0.07;
        let gx = solid(at0[0] + e, at0[1]) - solid(at0[0] - e, at0[1]), gy = solid(at0[0], at0[1] + e) - solid(at0[0], at0[1] - e), l = Math.hypot(gx, gy);
        if (l < 0.02 || (gx * RIM[at0[2]][0] + gy * RIM[at0[2]][1]) < 0) { gx = RIM[at0[2]][0]; gy = RIM[at0[2]][1]; l = 1; }
        push(b, -gx / l, -gy / l, Math.min(deep, 0.12), h);
      }
      for (let i = 0; i < m.rocks.length; i++) { const r = m.rocks[i]; if (r.broken) continue; const dx = b.x - r.x, dy = b.y - r.y, d = Math.hypot(dx, dy) || 0.01, o = r.r + b.r - d; if (o > 0) push(b, dx / d, dy / d, Math.min(o, 0.12), h); }
      if (b.y < -2.5) push(b, 0, 1, -2.5 - b.y, h); // стеля над екраном: крапля не відлітає геть
      if (b.x < b.r) push(b, 1, 0, b.r - b.x, h); else if (b.x > m.w - b.r) push(b, -1, 0, b.x - m.w + b.r, h);
    }
    const bedOf = function (t) { return [t.x - t.w / 2 + 0.02, t.x + t.w / 2 - 0.02, m.road - 0.5]; };
    const rim = m.deep + (q.goal ? 0.1 : 0.28); // нижче — кулька вже у вантажівці, навіть якщо лежить на купі
    function physics(dt) {
      const h = dt / SUB, list = s.balls.filter(function (b) { return b.mode === 'free'; }), n = list.length;
      for (let k = 0; k < SUB; k++) {
        for (let i = 0; i < n; i++) {
          const b = list[i];
          let vx = (b.x - b.px) * 0.9995, vy = (b.y - b.py) * 0.9995 + GRAV * h * h;
          const v = Math.hypot(vx, vy), top = 14 * h;
          if (v > top) { vx *= top / v; vy *= top / v; }
          b.px = b.x; b.py = b.y; b.x += vx; b.y += vy;
        }
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
          const a = list[i], b = list[j], dx = b.x - a.x, dy = b.y - a.y, w = a.r + b.r;
          if (dx > w || dx < -w || dy > w || dy < -w) continue;
          const d = Math.hypot(dx, dy) || 0.01, o = (w - d) / 2;
          if (o > 0) { const ux = dx / d * o * 0.9, uy = dy / d * o * 0.9; const z = dx < 0.01 && dx > -0.01 ? 0.004 : 0; a.x -= ux + z; a.y -= uy; b.x += ux + z; b.y += uy; /* рівна стопка розсипається */ a.px -= ux * 0.6; a.py -= uy * 0.6; b.px += ux * 0.6; b.py += uy * 0.6; }
        }
        for (let i = 0; i < n; i++) {
          const b = list[i];
          if (b.truck >= 0) { // уже в кузові
            const t = bedOf(s.trucks[b.truck]);
            if (b.x < t[0] + b.r) push(b, 1, 0, t[0] + b.r - b.x, h); else if (b.x > t[1] - b.r) push(b, -1, 0, b.x - t[1] + b.r, h);
            if (b.y > t[2] - b.r) push(b, 0, -1, b.y - t[2] + b.r, h);
          } else terrain(b, h);
        }
      }
    }
    // Чи кулька вже вийшла зі своєї схованки.
    const few = !s.pots ? 0 : q.type === 'feed' ? 2 : 8; // стільки краплин чи ласощів може загубитися дорогою
    const loose = s.loose = function (b) { return b.mode === 'free' && b.truck < 0 && core.pocketGap(m.pockets[b.pocket], b.x, b.y) > 0; };
    const speed = function (b) { return b.still = (b.still || 0) * 0.9 + Math.hypot(b.x - b.px, b.y - b.py) * 0.1; };

    function arrive(b) {
      const i = m.holes.findIndex(function (o) { return !o.shut && Math.abs(b.x - o.x) < o.w / 2 + 0.1; });
      if (i < 0) { fly(b); return; }
      if (s.pots) { // крапля падає у вазон
        const p = s.pots[i];
        b.mode = 'rain'; b.wait = 0.5 + Math.random();
        if (p.got >= p.need) return;
        p.got++; s.idle = 0; news = s.t;
        emit('drop', { pot: p, left: p.need - p.got });
        if (p.got === p.need) { m.holes[i].shut = true; paintBed(); emit('bloom', { pot: p, n: s.pots.filter(function (z) { return z.got >= z.need; }).length }); if (s.pots.every(function (z) { return z.got >= z.need; })) finish(); else mend(); }
        return;
      }
      const t = s.trucks[i];
      b.truck = i; t.count++; s.idle = 0; news = s.t;
      const right = q.type === 'sort' ? b.kind === t.label : q.type === 'collect' || t.label === q.answer;
      if (!right) { t.no = 0.9; t.tried = true; reject('wrong', { truck: t, ball: b }); return; }
      emit('in', { truck: t, count: t.count, ball: b });
      if (q.type === 'collect') { if (t.count > q.need) { t.no = 0.9; reject('over', { truck: t }); } return; }
      if (q.type === 'sort') { if (t.count >= 5 && t.state === 'wait') { t.state = 'ok'; if (s.trucks.every(function (z) { return z.state !== 'wait'; })) finish(); else emit('sorted', { truck: t }); } return; }
      if (t.count === (q.goal || NEED)) finish();
    }
    function finish() { s.phase = 'full'; s.phaseT = 0; emit('good', {}); }
    // Одне діло зроблено: земля затягується, решта повертається нагору — і копаємо наступний хід.
    function mend() {
      s.phase = 'mend'; s.phaseT = 0; emit('mend');
      s.balls.forEach(function (b) {
        if (b.mode !== 'free' || b.truck >= 0 || !loose(b)) return;
        if (s.pots) { b.mode = 'rain'; b.wait = 0.4 + Math.random(); emit('pop', { ball: b }); }
        else if (s.trucks.some(function (t) { return t.label === b.kind && t.state === 'out'; })) { b.mode = 'pop'; emit('pop', { ball: b }); }
        else fly(b);
      });
    }
    // Не туди чи забагато: кульки повертаються додому, земля заростає, можна ще раз.
    function reject(type, o) {
      if (s.phase !== 'play') return;
      s.phase = 'reject'; s.phaseT = 0; s.misses++;
      s.trucks.forEach(function (t) { if (!t.no && q.type !== 'collect') return; t.count = 0; });
      s.balls.forEach(function (b) { const t = s.trucks[b.truck]; if (b.mode === 'free' && (b.truck < 0 || t.no)) fly(b); });
      emit(type, o);
    }
    function fly(b) { const p = m.pockets[b.pocket]; b.mode = 'fly'; b.truck = -1; b.fx = b.x; b.fy = b.y; b.tx = p.x + (Math.random() - 0.5) * (p.w - 0.9); b.ty = p.y + (Math.random() - 0.5) * 0.3; b.ft = -Math.random() * 0.25 - (s.phase === 'reject' ? 0.35 : 0); }

    // --- машинка, що риє сама за пальцем ---
    function trail(x, y) {
      const d = s.drill, last = d.path[d.path.length - 1];
      const g = m.gems.find(function (z) { return !z.got && !z.mark && Math.hypot(z.x - x, z.y - y) < (z.label === q.items[s.next] ? 0.95 : 0.65); });
      if (g) {
        if (g.label !== q.items[s.next]) { if (!g.no) { g.no = 0.7; s.misses++; emit('notyet', { gem: g }); } return; }
        g.mark = true; s.next++; news = s.t; d.path.push([g.x, g.y, g]); emit('mark', { gem: g });
        return;
      }
      if (!last || Math.hypot(last[0] - x, last[1] - y) > 0.25) d.path.push([x, y]);
    }
    function drive(dt) {
      const d = s.drill;
      let go = dt * (4.6 + d.path.length * 0.22);
      d.busy = d.path.length > 0;
      if (d.busy) d.spin += dt * 16;
      while (go > 0 && d.path.length) {
        const p = d.path[0], dx = p[0] - d.x, dy = p[1] - d.y, l = Math.hypot(dx, dy), k = Math.min(1, go / (l || 1e-6)), x = d.x + dx * k, y = d.y + dy * k;
        // Чужий кристал не чіпаємо: об'їжджаємо його малюнком, а не ямою.
        if (l > 0.05) { const a = Math.atan2(dy, dx); let da = a - d.a; da = Math.atan2(Math.sin(da), Math.cos(da)); d.a += da * Math.min(1, dt * 14); }
        if (y > m.sky + 0.2) { const c = carve(d.x, Math.max(d.y, m.sky + 0.5), x, Math.max(y, m.sky + 0.5), R); if (c > 0.01) emit('drill', { x: x, y: y, x0: d.x, y0: d.y }); }
        d.x = x; d.y = y; go -= l * k || go;
        if (k < 1) break;
        d.path.shift();
        if (p[2]) { p[2].got = s.t || 0.001; emit('gem', { gem: p[2], n: m.gems.filter(function (g) { return g.got; }).length }); if (m.gems.every(function (g) { return g.got; })) finish(); }
      }
    }

    // --- фініш: під землею сховано три знахідки ---
    s.startFind = function (spots) { soil.set(fresh); s.phase = 'find'; s.phaseT = 0; s.finds = spots; s.found = 0;
      if (q.stones) spots.forEach(function (f, i) { f.rock = { x: f.x, y: f.y, r: 0.85, a: i * 2, hp: 3 }; m.rocks.push(f.rock); });
      s.idle = 0; s.drill = null; s.balls = []; };

    s.step = function (dt) {
      s.t += dt; s.phaseT += dt;
      if (s.phase === 'play' || s.phase === 'find') s.idle += dt;
      m.rocks.forEach(function (r) { r.shake = Math.max(0, (r.shake || 0) - dt); });
      m.gems.forEach(function (g) { g.no = Math.max(0, (g.no || 0) - dt); });
      s.trucks.forEach(function (t) {
        if (s.phase !== 'reject') t.no = Math.max(0, t.no - dt);
        if (t.state === 'in') { t.dx += (0 - t.dx) * Math.min(1, dt * 5); if (t.dx > -0.03) { t.dx = 0; t.state = 'wait'; } }
        else if (t.state === 'out') { t.v = (t.v || 0) + dt * 9; t.dx += t.v * dt; }
        else if (t.state === 'ok' && s.phase === 'play') { t.okT = (t.okT || 0) + dt; if (t.okT > 0.7) { leave(t); mend(); } }
      });
      if (s.pots) s.pots.forEach(function (p) { if (p.got >= p.need) p.grown = Math.min(1, p.grown + dt * 1.6); });
      if (s.phase === 'in' && s.phaseT > 1.1 && s.trucks.every(function (t) { return t.state === 'wait'; })) { s.phase = 'play'; s.phaseT = 0; news = s.t; emit('go'); }
      if (s.drill && (s.phase === 'play' || s.phase === 'full')) drive(dt);
      s.balls.forEach(function (b) {
        if (b.mode === 'rain') { if (s.phase === 'play' && (b.wait -= dt) < 0) { b.mode = 'free'; pour(b); } }
        else if (b.mode === 'fly') {
          b.ft += dt * 1.5;
          const k = clamp(b.ft, 0, 1), e = k * k * (3 - 2 * k);
          b.x = b.fx + (b.tx - b.fx) * e; b.y = b.fy + (b.ty - b.fy) * e - Math.sin(e * Math.PI) * 1.2; b.px = b.x; b.py = b.y;
          if (k >= 1) b.mode = 'free';
        }
      });
      if (s.phase !== 'gone') physics(dt);
      s.balls.forEach(function (b) {
        if (b.mode !== 'free') return;
        speed(b);
        if (b.truck >= 0) { b.r += ((q.goal ? 0.33 : 0.2) - b.r) * Math.min(1, dt * 5); return; }
        if (b.y > rim) { if (s.phase === 'play' || (s.phase === 'full' && !s.pots)) { if (s.phase === 'full') { b.mode = 'pop'; emit('pop', { ball: b }); } else arrive(b); } else if (b.y > m.road) fly(b); }
      });
      if (s.phase === 'reject' || s.phase === 'mend') {
        const sorry = s.phase === 'reject', k = clamp((s.phaseT - (sorry ? 0.5 : 0.2)) / 0.8, 0, 1);
        s.heal = k;
        for (let i = 0; i < soil.length; i++) if (soil[i] < fresh[i]) soil[i] += (fresh[i] - soil[i]) * Math.min(1, k * 0.35);
        if (s.phaseT > (sorry ? 1.6 : 1.3) && s.balls.every(function (b) { return b.mode !== 'fly'; })) {
          soil.set(fresh); s.phase = 'play'; s.phaseT = 0; s.heal = 0; s.idle = 0;
          s.balls.forEach(function (b) { if (b.truck < 0 && b.mode === 'free' && core.pocketGap(m.pockets[b.pocket], b.x, b.y) > -b.r) pour(b); b.r = b.truck < 0 ? m.pockets[b.pocket].r : b.r; });
          s.balls.forEach(function (b) { if (b.mode === 'free' && b.truck < 0 && s.trucks.some(function (t) { return t.label === b.kind && t.state === 'out'; })) b.mode = 'pop'; });
          if (sorry) s.trucks.forEach(function (t) { t.no = 0; if (t.tried && s.misses > 1 && q.type !== 'sort' && q.type !== 'collect' && t.state === 'wait') leave(t); }); // удруге схибив — хибна їде геть
          news = s.t; if (sorry) emit('again');
        }
      }
      if (s.phase === 'play') rescue(dt);
      if (s.phase === 'play' && q.type === 'collect') collect(dt);
      if (s.phase === 'full' && s.phaseT > (s.drill ? 0.8 : s.pots ? 1.2 : 0.9)) {
        s.phase = 'out'; s.phaseT = 0;
        s.balls.forEach(function (b) { if (b.truck < 0 && b.mode !== 'pop' && b.mode !== 'rain') { b.mode = 'pop'; emit('pop', { ball: b }); } });
        s.trucks.forEach(function (t) { if (t.state !== 'out') t.state = 'out'; });
        emit('leave');
      }
      if (s.phase === 'out' && s.phaseT > 1.5 && !s.done) { s.done = true; emit('done'); }
      const e = events; events = [];
      return e;
    };
    function leave(t) { t.state = 'out'; m.holes[t.i].shut = true; paintBed(); emit('shut', { truck: t }); }
    // Рили навсібіч, і кульки лежать там, звідки вже не скотяться: земля сама затягується, це не помилка.
    let look = 0, news = 0; // news — коли востаннє щось доїхало
    function rescue(dt) {
      if ((look += dt) < 1) return;
      look = 0;
      // Черкає навсібіч, а діло не рухається: не чекаємо, доки палець зупиниться.
      const stale = s.moved && s.idle < 3 && s.t - news > 16;
      if (stale) { news = s.t; emit('rescue'); if (!s.drill) mend(); return; }
      if (s.idle < 0.5 || !s.balls.length) return;
      const lost = s.balls.filter(function (b) { return loose(b) && b.still < 0.012; });
      if (lost.length <= few) return;
      if (s.t - news > 30 || (s.idle > 4 || s.t - news > 12) && lost.filter(function (b) { return !wayFrom(b.x, b.y, b, b.pocket); }).length > few) { news = s.t; emit('rescue'); mend(); }
    }
    // Рівно стільки: чекаємо, доки все, що викотилось, доїде.
    let calm = 0, bad = 0; // bad — скільки секунд відкрито не те
    function collect(dt) {
      const out = s.balls.filter(loose), t = s.trucks[0];
      s.parts = m.pockets.map(function (_, i) { return i; }).filter(function (i) { return s.balls.some(function (b) { return b.pocket === i && (b.truck >= 0 || (loose(b) && b.y > m.pockets[i].y)); }); });
      calm = out.length ? 0 : calm + dt;
      const sum = s.parts.reduce(function (a, i) { return a + q.pockets[i]; }, 0);
      if (t.count === q.need && calm > 0.6) { finish(); return; }
      // Уже зайве відкрито, а кульки застрягли — не змушуємо дорити хибний хід.
      bad = s.parts.length && !core.subset(q.pockets, q.need, s.parts) ? bad + dt : 0;
      if (bad && (s.idle > (sum > q.need ? 4 : 7) || bad > (sum > q.need ? 6 : 10))) { bad = 0; t.no = 0.9; reject(sum > q.need ? 'over' : 'wrong', { truck: t }); }
    }

    // Найкоротший хід від точки до отвору, куди цій кульці можна.
    function wayFrom(x, y, b, skip) {
      let r = null, best = 1e9;
      m.holes.forEach(function (o, i) {
        if (o.shut || !(s.pots || (q.type === 'sort' ? s.trucks[i].state === 'wait' && b.kind === o.label : q.type === 'collect' || o.label === q.answer))) return;
        const p = core.route(m, x, y, o, skip);
        if (!p) return;
        let l = 0;
        for (let k = 1; k < p.length; k++) l += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]);
        if (l < best) { best = l; r = p; }
      });
      return r;
    }
    // --- підказка: шлях для руки ---
    s.answer = function () {
      if (s.phase === 'find') { const f = s.finds.find(function (z) { return !z.got; }); return f ? [[f.x - 0.8, f.y - 0.5], [f.x + 0.7, f.y - 0.15], [f.x - 0.6, f.y + 0.2], [f.x + 0.6, f.y + 0.5]] : null; }
      if (s.phase !== 'play') return null;
      if (s.drill) {
        const g = m.gems.filter(function (z) { return !z.got && !z.mark && z.label === q.items[s.next]; }).sort(function (a, b) { return Math.hypot(a.x - s.drill.x, a.y - s.drill.y) - Math.hypot(b.x - s.drill.x, b.y - s.drill.y); })[0];
        if (!g || s.drill.busy) return null;
        return detour([s.drill.x, Math.max(s.drill.y, m.sky + 0.5)], g);
      }
      // Спершу ті, що застрягли дорогою, найнижчі.
      const stuck = s.balls.filter(function (b) { return loose(b) && b.still < 0.012; }).sort(function (a, b) { return b.y - a.y; });
      if (stuck.length > few * 0.6) { const p = wayFrom(stuck[0].x, stuck[0].y, stuck[0], stuck[0].pocket); if (p) return p; }
      let list = m.pockets.map(function (_, i) { return i; });
      if (q.type === 'collect') { const need = core.subset(q.pockets, q.need, s.parts); if (!need) return null; list = need.filter(function (i) { return s.balls.some(function (b) { return b.pocket === i && b.mode === 'free' && b.truck < 0; }); }); }
      for (let k = 0; k < list.length; k++) {
        const i = list[k], p = m.pockets[i], b = s.balls.find(function (z) { return z.pocket === i && z.truck < 0 && z.mode === 'free'; });
        if (!b) continue;
        const r = wayFrom(p.x, p.y + p.h / 2 - 0.4, b, i);
        if (r) return r;
      }
      return null;
    };
    // Обхід чужих кристалів і каменів для машинки.
    function detour(a, g) {
      const pts = [a, [g.x, g.y]], bad = m.gems.filter(function (z) { return !z.got && z !== g; }).map(function (z) { return [z.x, z.y, 1.3]; }).concat(m.rocks.filter(function (r) { return !r.broken; }).map(function (r) { return [r.x, r.y, r.r + 0.35]; }));
      for (let go = 0; go < 14; go++) {
        let hit = false;
        for (let i = 1; i < pts.length && !hit; i++) for (let k = 0; k < bad.length; k++) {
          const p = pts[i - 1], q1 = pts[i], dx = q1[0] - p[0], dy = q1[1] - p[1], l = Math.hypot(dx, dy) || 1, u = clamp(((bad[k][0] - p[0]) * dx + (bad[k][1] - p[1]) * dy) / (l * l), 0, 1), cx = p[0] + dx * u, cy = p[1] + dy * u, d = Math.hypot(cx - bad[k][0], cy - bad[k][1]);
          if (d >= bad[k][2] || u < 0.02 || u > 0.98) continue;
          const side = d > 0.02 ? 1 : 0, ox = side ? (cx - bad[k][0]) / d : -dy / l, oy = side ? (cy - bad[k][1]) / d : dx / l, f = bad[k][2] + 0.3;
          pts.splice(i, 0, [clamp(bad[k][0] + ox * f, 0.7, m.w - 0.7), clamp(bad[k][1] + oy * f, m.sky + 0.6, m.deep + 0.1)]);
          hit = true; break;
        }
        if (!hit) break;
      }
      return pts;
    }
    return s;
  };

  root.sim = sim;
  if (typeof module !== 'undefined' && module.exports) module.exports = sim;
})(typeof window !== 'undefined' ? (window.RG = window.RG || {}) : {});
