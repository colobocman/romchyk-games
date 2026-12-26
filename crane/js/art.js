// Малюнки: вантажі, крани, техніка, будинки міста. Одиниця — 1/50 метра.
(function (root) {
  'use strict';
  const art = {};
  let c = null;
  art.use = function (ctx) { c = ctx; };
  function rr(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  const box = art.box = function (x, y, w, h, r, fill, edge, lw) { rr(x, y, w, h, r); c.fillStyle = fill; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = lw || 4; c.stroke(); } };
  const dot = art.dot = function (x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); };
  const line = art.line = function (pts, color, w) { c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
  const poly = function (pts, fill, edge) { c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fillStyle = fill; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(); } };
  art.text = function (str, x, y, size, fill, edge) {
    c.font = '900 ' + size + 'px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (edge) { c.lineJoin = 'round'; c.lineWidth = size * 0.2; c.strokeStyle = edge; c.strokeText(str, x, y); }
    c.fillStyle = fill; c.fillText(str, x, y);
  };
  art.pic = function (str, x, y, size) { c.font = size + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(str, x, y); };
  function eyes(x, y, r, look) { [-1, 1].forEach(function (k) { dot(x + k * r * 1.15, y, r, '#fff'); dot(x + k * r * 1.15 + look[0] * r * 0.4, y + look[1] * r * 0.4, r * 0.5, '#1d3557'); }); }

  art.star = function (x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); };

  const shade = 'rgba(0,0,0,.22)';
  // Вантажі: середина в (0, 0), w × h в одиницях малюнка (50 на метр).
  function panel(w, h, color, r) {
    box(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2, r, color, shade, 3);
    box(-w / 2 + 6, -h / 2 + 5, w - 12, h * 0.14, 4, 'rgba(255,255,255,.35)');
  }
  function label(str, h) {
    const r = h * 0.37;
    if (str.length > 2) { box(-r * 1.4, -r * 0.8, r * 2.8, r * 1.6, r * 0.5, '#fff'); art.text(str, 0, 2, r * 1.26, '#263238'); }
    else if (str.length > 1) { box(-r * 1.35, -r, r * 2.7, r * 2, r * 0.7, '#fff'); art.text(str, 0, 2, r * 1.6, '#263238'); }
    else { dot(0, 0, r, '#fff'); art.text(str, 0, 2, r * 1.6, '#263238'); }
  }
  // Фігура для картинки: h — висота, силует малюється без кольору.
  art.shape = function (shape, w, h, color) {
    const ghost = !color, fill = color || 'rgba(40,70,120,.3)', edge = ghost ? '#fff' : shade;
    if (ghost) c.setLineDash([9, 7]);
    if (shape === 'round') { c.beginPath(); c.arc(0, 0, w / 2 - 1, 0, 7); c.fillStyle = fill; c.fill(); c.strokeStyle = edge; c.lineWidth = 3; c.stroke(); if (!ghost) dot(-w * 0.17, -w * 0.18, w * 0.1, 'rgba(255,255,255,.5)'); }
    else if (shape === 'tri') { poly([[-w / 2, h / 2], [0, -h / 2], [w / 2, h / 2]], fill, edge); if (!ghost) line([[-w * 0.24, h * 0.2], [-w * 0.06, -h * 0.16]], 'rgba(255,255,255,.4)', 4); }
    else { box(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2, ghost ? 4 : 6, fill, edge, 3); if (!ghost) box(-w / 2 + 6, -h / 2 + 5, w - 12, Math.min(7, h * 0.12), 3, 'rgba(255,255,255,.35)'); }
    c.setLineDash([]);
  };
  art.face = function (x, y, r, t) { const blink = t % 3 < 0.12; [-1, 1].forEach(function (k) { dot(x + k * r * 1.2, y, blink ? r * 0.2 : r, '#fff'); if (!blink) dot(x + k * r * 1.2, y, r * 0.55, '#1d3557'); }); c.beginPath(); c.arc(x, y + r * 0.9, r * 1.1, 0.25, 2.9); c.strokeStyle = '#1d3557'; c.lineWidth = 3.5; c.lineCap = 'round'; c.stroke(); };
  art.item = function (it, w, h, t) {
    if (it.kind === 'part') { art.shape(it.shape, w, h, it.color); return; }
    if (it.kind === 'ball') { // куля-руйнівник із хитрим личком
      dot(0, 0, w / 2, '#37474f'); dot(-w * 0.12, -w * 0.14, w * 0.3, '#546e7a'); dot(-w * 0.18, -w * 0.22, w * 0.1, '#90a4ae');
      eyes(0, -2, 8, [0, 0.6]);
      line([[-17, -15], [-4, -9]], '#ffca28', 4); line([[17, -15], [4, -9]], '#ffca28', 4);
      c.beginPath(); c.arc(0, 9, 9, 0.2, 2.94); c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.stroke();
      return;
    }
    if (it.look) { stackItem(it, w, h); return; }
    if (it.kind === 'roof') {
      const top = (it.style || 0) % 5;
      if (top === 1) { c.beginPath(); c.arc(0, h / 2, h * 0.92, Math.PI, 0); c.fillStyle = '#4db6ac'; c.fill(); c.strokeStyle = '#00796b'; c.lineWidth = 3; c.stroke(); box(-w / 2, h / 2 - 9, w, 9, 3, '#80cbc4', '#00796b', 3); dot(0, h * 0.08, h * 0.2, '#fff3b0'); return; }
      if (top === 2) { box(-w * 0.42, h * 0.05, w * 0.84, h * 0.45, 3, '#b39ddb', '#7e57c2', 3); [-0.36, -0.12, 0.12, 0.36].forEach(function (q) { box(w * q - 8, -h * 0.18, 16, h * 0.28, 2, '#b39ddb', '#7e57c2', 3); }); line([[0, h * 0.05], [0, -h * 0.5]], '#5d4037', 4); poly([[0, -h * 0.5], [26, -h * 0.36], [0, -h * 0.22]], '#e53935'); return; }
      if (top === 3) { poly([[-w / 2, h / 2], [-w * 0.2, -h * 0.25], [w * 0.2, -h * 0.25], [w / 2, h / 2]], '#64b5f6', '#1565c0'); art.star(0, -h * 0.28, h * 0.3); c.fillStyle = '#ffd000'; c.fill(); c.strokeStyle = '#ff9500'; c.lineWidth = 3; c.stroke(); return; }
      if (top === 4) { box(-w * 0.3, -h * 0.2, w * 0.6, h * 0.7, 4, '#fff', '#90a4ae', 3); poly([[-w * 0.36, -h * 0.18], [0, -h * 0.5], [w * 0.36, -h * 0.18]], '#e53935', '#b0413e'); dot(0, h * 0.14, h * 0.24, '#fff3b0'); line([[0, h * 0.14], [0, -h * 0.02]], '#263238', 3); line([[0, h * 0.14], [9, h * 0.2]], '#263238', 3); return; }
      box(w * 0.2, -h * 0.42, 15, h * 0.5, 3, '#8d6e63');
      poly([[-w / 2, h / 2], [0, -h / 2], [w / 2, h / 2]], '#e57373', '#b0413e');
      dot(0, h * 0.14, h * 0.17, '#fff3b0'); return;
    }
    if (it.kind === 'beam') { // сталева балка з поділками
      const n = it.num, u = w / n;
      box(-w / 2 + 1, -h / 2, w - 2, h, 4, it.color, shade, 3);
      box(-w / 2 + 4, -h * 0.2, w - 8, h * 0.4, 2, 'rgba(0,0,0,.13)');
      for (let i = 1; i < n; i++) line([[-w / 2 + i * u, -h / 2 + 3], [-w / 2 + i * u, h / 2 - 3]], 'rgba(255,255,255,.75)', 3);
      const z = Math.min(2.5, 1 / (it.sc || 1)); // на складі балка зменшена, а число ні
      dot(0, 0, h * 0.52 * z, '#fff'); art.text(it.label, 0, 2, h * 0.86 * z, '#263238'); return;
    }
    if (it.kind === 'crate') { // контейнер із ребрами
      panel(w, h, it.color, 6);
      for (let x = -w / 2 + 11; x < w / 2 - 6; x += 9) line([[x, -h * 0.36], [x, h * 0.4]], 'rgba(0,0,0,.12)', 3);
      if (it.pic) { box(-w * 0.38, -h * 0.38, w * 0.76, h * 0.76, 7, '#fff'); art.pic(it.pic, 0, 3, h * 0.6); } else label(it.label, h);
      return;
    }
    if (it.kind === 'block') { // поверх будинку: вікна обабіч числа
      panel(w, h, it.color, 5);
      const side = w / 2 - h * 0.55;
      if (side > 12) [-1, 1].forEach(function (k) { const x = k * (h * 0.52 + side / 2); box(x - 8, -11, 16, 22, 3, '#fff3b0', shade, 2); });
      label(it.label, h * Math.min(1.8, 1 / (it.sc || 1))); return; // на складі блок менший, а число ні
    }
    panel(w, h, it.color, 9);
    if (it.pic) { dot(0, 0, h * 0.4, '#fff'); art.pic(it.pic, 0, 2, h * 0.56); } else label(it.label, h);
  };
  // Поверхи особливих веж: торт, бургер, звірята.
  function stackItem(it, w, h) {
    const k = it.look;
    if (k === 'zoo') { box(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2, 16, it.color, shade, 3); dot(0, 0, h * 0.44, '#fff'); art.pic(it.pic, 0, 2, h * 0.72); [-1, 1].forEach(function (q) { dot(q * (w / 2 - 12), h * 0.18, 6, 'rgba(255,255,255,.6)'); }); return; }
    if (k === 'cake') {
      box(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2, 9, it.color, shade, 3);
      box(-w / 2 + 1, -h / 2 + 1, w - 2, 13, 7, '#fff'); for (let x = -w / 2 + 11, i = 0; x < w / 2 - 6; x += 17, i++) box(x - 6, -h / 2 + 6, 12, 13 + i % 3 * 5, 6, '#fff');
      label(it.label, h * 0.72); return;
    }
    if (k === 'bun' || k === 'top') {
      if (k === 'top') { c.beginPath(); c.moveTo(-w / 2, h / 2); c.quadraticCurveTo(-w / 2, -h / 2, 0, -h / 2); c.quadraticCurveTo(w / 2, -h / 2, w / 2, h / 2); c.closePath(); c.fillStyle = it.color; c.fill(); c.strokeStyle = shade; c.lineWidth = 3; c.stroke(); [[-38, -4], [-20, -14], [22, -13], [40, -3], [-48, 10], [50, 11]].forEach(function (q) { dot(q[0], q[1], 3.5, '#fff8e1'); }); }
      else box(-w / 2, -h / 2, w, h, 14, it.color, shade, 3);
    } else if (k === 'salad') { box(-w / 2 - 5, -h / 2 + 4, w + 10, h - 10, 10, it.color, shade, 3); for (let x = -w / 2; x < w / 2 + 4; x += 15) dot(x, h / 2 - 7, 9, it.color); }
    else if (k === 'cheese') { box(-w / 2, -h / 2 + 2, w, h - 8, 3, it.color, shade, 3); poly([[-32, h / 2 - 7], [-14, h / 2 + 7], [4, h / 2 - 7]], it.color); }
    else box(-w / 2 + 3, -h / 2 + 1, w - 6, h - 2, 11, it.color, shade, 3);
    dot(0, 2, 13, '#fff'); art.text(it.label, 0, 4, 20, '#263238');
  }
  art.boat = function (t) { // палуба, на якій росте вежа
    box(-190, -12, 380, 30, 0, '#29b6f6'); for (let i = 0; i < 6; i++) box(-180 + ((i * 62 + t * 20) % 350), -4 + i % 2 * 8, 26, 3, 1, 'rgba(255,255,255,.6)');
  };
  art.hull = function () { poly([[-122, -50], [122, -50], [92, 0], [-92, 0]], '#8d6e63', '#5d4037'); box(-126, -56, 252, 10, 4, '#ffb300', '#e65100', 2); [-50, 0, 50].forEach(function (x) { dot(x, -25, 8, '#b3e5fc'); }); };
  art.steelBase = function (nums) { // підмурок із двома першими числами
    [[1.75, 0, '#78909c'], [1.5, 1, '#90a4ae']].forEach(function (r, i) {
      box(-r[0] * 50, -50 - r[1] * 50, r[0] * 100, 50, 4, r[2], shade, 3);
      [-1, 1].forEach(function (k) { [0.42, 0.72].forEach(function (q) { dot(k * r[0] * 50 * q + 0, -25 - r[1] * 50, 4, 'rgba(0,0,0,.18)'); }); });
      c.save(); c.translate(0, -25 - r[1] * 50); label(String(nums[i]), 50); c.restore();
    });
  };
  art.board = function (x, y, w, h) {
    box(x - w / 2 + 4, y - h / 2 + 6, w, h, 18, 'rgba(0,0,0,.14)');
    box(x - w / 2, y - h / 2, w, h, 18, '#fff', '#ffb300', 6);
  };
  art.truckBack = function () { box(-120, -112, 240, 66, 4, 'rgba(0,0,0,.28)'); };
  art.truckFront = function (spin, sag) {
    c.save(); c.translate(0, sag);
    box(-122, -54, 244, 14, 4, '#455a64');
    box(-122, -92, 9, 46, 3, '#1565c0'); box(113, -92, 9, 46, 3, '#1565c0');
    box(-118, -58, 236, 13, 4, '#1e88e5', '#1565c0', 3);
    box(122, -110, 62, 72, 12, '#1e88e5', '#1565c0', 3); box(140, -101, 38, 30, 6, '#bde0fe');
    eyes(159, -87, 7, [0.6, 0.2]);
    dot(182, -50, 6, '#ffe066');
    c.restore();
    [-85, -45, 150].forEach(function (x) { wheel(x, -20, 20, spin); });
  };
  // Ваги: ліворуч звір, праворуч шалька; y1, y2 — низ шальок, x1, x2 — їхні середини.
  art.scale = function (x1, y1, x2, y2, pic, num, t, calm) {
    const m = (x1 + x2) / 2;
    poly([[m - 46, 0], [m - 15, -34], [m + 15, -34], [m + 46, 0]], '#8d6e63', '#5d4037');
    line([[x1, y1 + 11], [x2, y2 + 11]], '#5d4037', 13); line([[x1, y1 + 11], [x2, y2 + 11]], '#ffb300', 7); dot(m, (y1 + y2) / 2 + 11, 11, '#5d4037');
    [[x1, y1, 62], [x2, y2, 88]].forEach(function (q) { line([[q[0], q[1] + 11], [q[0], q[1] + 4]], '#5d4037', 9); box(q[0] - q[2], q[1] - 5, q[2] * 2, 11, 5, '#26a69a', '#00695c', 3); });
    [-1, 1].forEach(function (q) { box(x2 + q * 85 - 4, y2 - 25, 8, 26, 3, '#26a69a', '#00695c', 2); });
    art.pic(pic, x1, y1 - 52 - (calm ? Math.abs(Math.sin(t * 9)) * 12 : 0), 92);
    dot(x1 + 38, y1 - 22, 21, '#fff'); art.text(num, x1 + 38, y1 - 20, String(num).length > 1 ? 24 : 30, '#c1121f');
  };
  function wheel(x, y, r, spin) {
    dot(x, y, r, '#263238'); dot(x, y, r * 0.55, '#b0bec5');
    for (let i = 0; i < 3; i++) { const a = spin + i * 2.094; line([[x, y], [x + Math.cos(a) * r * 0.48, y + Math.sin(a) * r * 0.48]], '#546e7a', 3); }
  }
  // Стіна з числом: k — наскільки вже виросла із землі.
  art.column = function (num, color, k, shake) {
    c.save(); c.translate(shake, (1 - k) * 110);
    for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) box(-36 + q * 24 + 0.5, -105 + r * 26.2, 23, 25.2, 3, color, 'rgba(0,0,0,.2)', 2);
    box(-29, -80, 58, 48, 12, '#fff', 'rgba(0,0,0,.15)', 3); art.text(String(num), 0, -54, String(num).length > 1 ? 34 : 40, '#263238');
    c.restore();
  };
  art.box3 = function (color, face) { box(-20, -20, 40, 40, 6, color, 'rgba(0,0,0,.22)', 3); box(-15, -16, 30, 6, 3, 'rgba(255,255,255,.35)'); if (face) { eyes(0, -1, 5, [0, 0.5]); dot(0, 11, 3.5, '#1d3557'); } };
  art.brick = function (color) { box(-11, -12.5, 22, 25, 3, color, 'rgba(0,0,0,.2)', 2); };
  art.flatcar = function (n, cell, hints, spin) { // платформи для літер
    const w = n * cell;
    box(-w / 2 - 4, -28, w + 8, 14, 4, '#6d4c41', '#4e342e', 3);
    for (let i = 0; i <= n; i++) box(-w / 2 + i * cell - 3, -47, 6, 22, 2, '#4e342e');
    for (let i = 0; i < n; i++) { [-0.24, 0.24].forEach(function (q) { wheel(-w / 2 + (i + 0.5 + q) * cell, -9, 9, spin); }); if (hints[i] !== null) { box(-w / 2 + (i + 0.5) * cell - 25, -82, 50, 52, 9, 'rgba(255,255,255,.55)'); art.text(hints[i], -w / 2 + (i + 0.5) * cell, -54, 34, 'rgba(55,71,79,.6)'); } }
  };
  art.loco = function (spin) { // носом праворуч
    box(-46, -92, 44, 66, 8, '#c1121f'); box(-39, -84, 30, 26, 6, '#bde0fe'); eyes(-23, -71, 6, [0.6, 0.2]);
    box(-14, -64, 74, 40, 12, '#e63946'); box(-52, -98, 56, 10, 5, '#ffd000'); box(34, -88, 15, 28, 4, '#37474f'); box(29, -94, 25, 9, 4, '#ffd000');
    dot(60, -44, 5, '#ffe066'); poly([[56, -24], [76, -3], [52, -3]], '#90a4ae');
    wheel(-28, -15, 15, spin); wheel(12, -11, 11, spin); wheel(40, -11, 11, spin);
  };
  art.bubble = function (x, y, r, pic) { dot(x + 3, y + 4, r, 'rgba(0,0,0,.18)'); dot(x, y, r, '#fff'); art.pic(pic, x, y + r * 0.06, r * 1.15); };
  art.bin = function (x, key, tens, front, hop) {
    if (!front) { box(x - 62, -104, 124, 100, 4, 'rgba(0,0,0,.28)'); return; }
    c.save(); c.translate(x, -hop);
    box(-66, -104, 8, 104, 3, '#37474f'); box(58, -104, 8, 104, 3, '#37474f');
    box(-64, -40, 128, 40, 5, '#546e7a', '#37474f', 3);
    if (tens) { box(-40, -37, 80, 34, 9, '#fff'); art.text(key, -15, -18, 30, '#263238'); c.setLineDash([5, 4]); box(4, -32, 22, 24, 5, '#fff8e1', '#fb8c00', 3); c.setLineDash([]); }
    else { dot(0, -20, 18, '#fff'); art.text(key, 0, -18, 30, '#1d3557'); }
    c.restore();
  };
  art.rack = function (x, y, w, h, rows, flat) {
    if (flat) { box(x - w / 2, y, w, h, 24, 'rgba(255,255,255,.3)'); return; }
    [-1, 1].forEach(function (k) { box(x + k * (w / 2) - 5, y, 10, h, 3, '#ef6c00'); });
    rows.forEach(function (r) { box(x - w / 2 - 6, r, w + 12, 9, 3, '#fb8c00', '#e65100', 2); });
  };

  // Ціла картинка з фігур, низ у (0, 0).
  art.picture = function (p, t) { p.parts.forEach(function (q) { c.save(); c.translate(q[1] * 50, -q[2] * 50); art.shape(q[0], q[3] * 50, q[4] * 50, q[5]); c.restore(); }); art.face(p.face[0] * 50, -p.face[1] * 50, 8, t); };
  art.lamp = function (x, on) { box(x - 3, -74, 6, 82, 3, '#546e7a'); dot(x, -78, 10, on ? '#fff59d' : '#cfd8dc'); if (on) { dot(x, -78, 24, 'rgba(255,241,118,.35)'); dot(x, -78, 44, 'rgba(255,241,118,.16)'); } };
  // --- моє місто: будівля за номером рівня, низ у (0, 0) ---
  // Веселка дугою: r — зовнішній радіус, w — товщина смуги.
  art.rainbow = function (x, y, r, w) {
    ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#29b6f6', '#7e57c2'].forEach(function (col, j) { c.strokeStyle = col; c.lineWidth = w + 0.5; c.beginPath(); c.arc(x, y, r - j * w, Math.PI, 0); c.stroke(); });
  };
  const built = {}; // вежі міста, складені один раз
  art.house = function (type, n, t) {
    const rng = function (k) { return Math.abs(Math.sin(n * 12.9 + k * 78.2) * 43758.5) % 1; }, col = ['#e57373', '#64b5f6', '#81c784', '#ffd54f', '#ba68c8', '#ffb74d', '#4dd0e1'][n * 3 % 7], on = function (k) { return rng(k + 50) > 0.35 ? '#fff3b0' : '#90caf9'; };
    if (type === 'tower') {
      const f = 5 + n % 4, w = 92;
      box(-w / 2, -f * 34 - 22, w, f * 34 + 22, 6, col, shade, 3);
      for (let i = 0; i < f; i++) for (let q = 0; q < 3; q++) box(-34 + q * 26, -f * 34 - 8 + i * 34, 17, 21, 3, on(i * 3 + q));
      poly([[-w / 2 - 8, -f * 34 - 20], [0, -f * 34 - 62], [w / 2 + 8, -f * 34 - 20]], '#e57373', '#b0413e');
      box(-11, -26, 22, 26, 3, '#6d4c41');
    } else if (type === 'load') {
      box(-72, -78, 144, 78, 6, col, shade, 3);
      for (let i = 0; i < 6; i++) box(-78 + i * 26, -92, 26, 24, 5, i % 2 ? '#fff' : '#e53935');
      box(-60, -56, 60, 36, 4, '#bde0fe', '#fff', 3); art.pic(['🍎', '🧸', '🍩', '⚽', '🎁'][n % 5], -30, -36, 30); box(20, -54, 34, 54, 4, '#6d4c41'); dot(47, -26, 3, '#ffd000');
    } else if (type === 'smash') { // на розчищеному місці — парк із гойдалкою
      box(-80, -10, 160, 10, 5, '#66bb6a'); art.pic('🌳', -52, -44, 78); art.pic(n % 4 > 1 ? '⛲' : '🎡', 26, -44, n % 4 > 1 ? 70 : 96); 
    } else if (type === 'word') {
      box(-78, -84, 156, 84, 6, '#fff3e0', shade, 3); poly([[-88, -82], [0, -128], [88, -82]], col, shade);
      dot(0, -98, 15, '#fff'); const a = t * 0.6; line([[0, -98], [Math.cos(a) * 9, -98 + Math.sin(a) * 9]], '#263238', 3); line([[0, -98], [0, -109]], '#263238', 3);
      [-52, -20, 20, 52].forEach(function (x, i) { box(x - 12, -66, 24, 30, 11, on(i)); }); box(-14, -34, 28, 34, 4, '#6d4c41');
    } else if (type === 'puzzle') { // картинка з фігур на постаменті
      const p = root.core.PICTURES[n >> 3 ? ((n >> 3) * 2 - 1) % root.core.PICTURES.length : 0];
      box(-72, -14, 144, 14, 5, '#b0bec5', '#78909c', 3); c.save(); c.translate(0, -13); c.scale(0.68, 0.68); art.picture(p, t + n); c.restore();
    } else if (type === 'stack' && n > 8) { // та сама вежа, яку дитина щойно збудувала
      const task = built[n] || (built[n] = root.core.makeLevel(n).tasks[0]), look = task.look, twin = look === 'twin', tops = twin ? [0, 0] : [look === 'boat' ? 56 : look === 'cake' || look === 'burger' ? 50 : 0];
      c.save(); c.scale(0.62, 0.62); if (look === 'boat') { art.boat(t); c.translate(Math.sin(t * 0.8 + n) * 7, 0); art.hull(); }
      if (look === 'cake' || look === 'burger') { box(-30, -40, 60, 40, 4, '#90a4ae'); box(-105, -50, 210, 14, 7, '#eceff1', '#90a4ae', 3); }
      task.items.forEach(function (it, i) {
        const q = twin ? i % 2 : 0, h = it.h * 50, w = it.w * 50, x = twin ? (q ? 70 : -70) : look === 'wind' ? Math.sin(i * 1.9) * 12 : 0;
        const one = Object.assign({}, it, { color: it.color || ['#e57373', '#64b5f6', '#81c784', '#ffd54f', '#ba68c8', '#ffb74d'][(i + n) % 6] });
        c.save(); c.translate(x, -tops[q] - h / 2);
        if (one.look) stackItem(one, w, h); else { box(-w / 2, -h / 2, w, h - 1, 5, one.color, shade, 3); [-0.3, 0, 0.3].forEach(function (k, j) { box(w * k - 10, -h / 2 + 13, 20, 23, 4, on(i * 3 + j)); }); }
        c.restore(); tops[q] += h;
      });
      if (twin) art.rainbow(0, -tops[0], 94, 8); else art.pic(task.crown, 0, -tops[0] - 26, 58);
      c.restore();
    } else if (type === 'stack') { // хмарочос із різнобарвних поверхів
      const f = 6 + (n >> 3) % 4;
      for (let i = 0; i < f; i++) { const x = (rng(i) - 0.5) * 16, k = ['#e57373', '#64b5f6', '#81c784', '#ffd54f', '#ba68c8', '#ffb74d'][(i + n) % 6]; box(x - 44, -28 * (i + 1), 88, 27, 4, k, shade, 2); [-26, 0, 26].forEach(function (q, j) { box(x + q - 7, -28 * (i + 1) + 7, 14, 13, 3, on(i * 3 + j)); }); }
      line([[0, -28 * f], [0, -28 * f - 30]], '#78909c', 4); dot(0, -28 * f - 32, 6, Math.sin(t * 4 + n) > 0 ? '#ff5252' : '#ffcdd2');
    } else if (type === 'bridge') {
      box(-88, -6, 176, 12, 0, '#4fc3f7'); c.beginPath(); c.arc(0, 4, 74, Math.PI, 0); c.strokeStyle = col; c.lineWidth = 9; c.stroke();
      [-48, -24, 0, 24, 48].forEach(function (x) { line([[x, -28], [x, 4 - Math.sqrt(74 * 74 - x * x)]], col, 4); });
      box(-90, -30, 180, 11, 3, '#78909c'); const x = (t * 26 + n * 40) % 170 - 85; c.save(); c.translate(x, -42); c.scale(-1, 1); art.pic(['🚗', '🚒', '🚌', '🚜'][n % 4], 0, 0, 28); c.restore();
    } else {
      box(-88, -6, 176, 12, 0, '#4fc3f7'); art.pic('🚢', -24, -34 + Math.sin(t * 1.4 + n) * 3, 82);
      [[34, 0], [62, 1], [48, 2]].forEach(function (q, i) { box(q[0] - 2, i > 1 ? -52 : -28, 26, 22, 3, ['#e53935', '#43a047', '#1e88e5'][i], shade, 2); });
    }
  };

  function lattice(x1, y1, x2, y2, half, step, color) { // ферма між двома точками, прямі лише по осях
    const v = x1 === x2, len = v ? y2 - y1 : x2 - x1, n = Math.max(2, Math.round(len / step)), pts = [];
    const at = function (d, s) { return v ? [x1 + s * half, y1 + d] : [x1 + d, y1 + s * half]; };
    for (let i = 0; i <= n; i++) pts.push(at(len * i / n, i % 2 ? 1 : -1));
    line(pts, color, 4);
    line([at(0, -1), at(len, -1)], color, 7); line([at(0, 1), at(len, 1)], color, 7);
  }
  // Кран: k — який, x — щогла, ground — земля, jib — висота стріли, end — її кінець.
  art.crane = function (k, x, ground, jib, end, look, t, mood, nod) {
    const y = ground;
    if (k.base === 'truck') {
      box(x - 62, y - 42, 124, 26, 7, k.cab); box(x + 26, y - 66, 40, 42, 8, k.body); box(x + 36, y - 60, 25, 19, 5, '#bde0fe');
      [-42, -12, 42].forEach(function (d) { dot(x + d, y - 13, 14, '#263238'); dot(x + d, y - 13, 7, '#b0bec5'); });
    } else if (k.base === 'crawler') {
      box(x - 40, y - 52, 80, 24, 7, k.cab); box(x - 58, y - 32, 116, 32, 16, '#37474f');
      [-40, -14, 14, 40].forEach(function (d) { dot(x + d, y - 16, 10, '#90a4ae'); });
    } else if (k.base === 'rail') {
      box(x - 74, y - 6, 148, 7, 2, '#78909c'); box(x - 48, y - 38, 96, 20, 6, k.cab);
      [-34, 34].forEach(function (d) { dot(x + d, y - 16, 11, '#263238'); dot(x + d, y - 16, 5, '#b0bec5'); });
    } else { box(x - 52, y - 24, 104, 24, 5, '#90a4ae', '#78909c', 3); box(x - 32, y - 40, 64, 18, 4, k.cab); }
    lattice(x, jib, x, y - 36, 15, 30, k.body);
    c.save(); c.translate(x, jib); c.rotate(nod || 0); c.translate(-x, -jib); // стріла киває навколо щогли
    lattice(x - 58, jib, end, jib, 8, 26, k.body);
    line([[x - 54, jib - 8], [x, jib - 40], [x + (end - x) * 0.55, jib - 8]], k.body, 5);
    line([[x - 13, jib], [x, jib - 42], [x + 13, jib]], k.body, 6);
    box(x - 70, jib + 4, 38, 32, 5, '#78909c', '#546e7a', 3);
    box(x - 27, jib + 12, 58, 48, 11, k.cab, 'rgba(0,0,0,.25)', 3); box(x - 20, jib + 18, 44, 27, 7, '#bde0fe');
    if (mood > 0) { [-1, 1].forEach(function (q) { c.beginPath(); c.arc(x + 2 + q * 10, jib + 35, 7, Math.PI + 0.2, -0.2); c.strokeStyle = '#1d3557'; c.lineWidth = 4; c.lineCap = 'round'; c.stroke(); }); } // радіє
    else eyes(x + 2, jib + 32, 9, look);
    if (mood < 0) dot(x + 2, jib + 53, 5, '#fff');
    else { c.beginPath(); c.arc(x + 2, jib + 45, mood > 0 ? 11 : 8, 0.3, 2.84); if (mood > 0) { c.fillStyle = '#fff'; c.fill(); } else { c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.stroke(); } }
    c.restore();
  };
  // Візок і гак: tx — візок, (x, y) — верх вантажу.
  art.hook = function (tx, jib, x, y, wide) {
    box(tx - 20, jib - 4, 40, 18, 6, '#455a64'); dot(tx - 10, jib + 14, 5, '#263238'); dot(tx + 10, jib + 14, 5, '#263238');
    line([[tx, jib + 14], [x, y - 24]], '#37474f', 4);
    if (wide) { line([[x - wide, y], [x, y - 24], [x + wide, y]], '#37474f', 4); dot(x, y - 24, 6, '#ffca28'); }
    else { dot(x, y - 20, 8, '#ffca28'); c.beginPath(); c.arc(x, y - 5, 9, -1.4, 2.6); c.strokeStyle = '#37474f'; c.lineWidth = 6; c.lineCap = 'round'; c.stroke(); }
  };
  root.art = art;
})(window.RG = window.RG || {});
