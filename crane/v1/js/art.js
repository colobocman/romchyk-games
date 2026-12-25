// Малюнки: блоки, дахи, крани, тло.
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

  // Блок: (x, y) — середина. who — хто живе у вікні замість літери.
  art.block = function (b, x, y, w, h, style, who) {
    box(x - w / 2 + 1, y - h / 2 + 1, w - 2, h - 2, style === 'rocket' ? 4 : 9, b.color, 'rgba(0,0,0,.25)', 3);
    box(x - w / 2 + 6, y - h / 2 + 5, w - 12, h * 0.16, 5, 'rgba(255,255,255,.35)');
    const r = h * 0.36;
    if (style === 'castle') { [-1, 1].forEach(function (k) { [-0.22, 0.24].forEach(function (q) { box(x + k * w * 0.37 - 7, y + h * q - 4, 14, 8, 2, 'rgba(0,0,0,.16)'); }); }); }
    else if (style === 'rocket') [-1, 1].forEach(function (k) { [-0.28, 0, 0.28].forEach(function (q) { dot(x + k * (w / 2 - 10), y + h * q, 3, 'rgba(0,0,0,.28)'); }); });
    else [-1, 1].forEach(function (k) { dot(x + k * (w / 2 - 12), y, 5, 'rgba(255,255,255,.45)'); });
    if (who) { dot(x, y + 1, r + 3, '#fff'); dot(x, y + 1, r, '#fff3b0'); art.pic(who, x, y + 3, r * 1.6); return; }
    if (b.text) { dot(x, y + 1, r + 2, '#fff'); art.text(b.text, x, y + 4, b.text.length > 1 ? r * 1.35 : r * 1.6, '#263238'); }
    else { dot(x, y + 1, r * 0.8, 'rgba(255,255,255,.55)'); }
  };
  // Порожнє місце: сюди ставити.
  art.ghost = function (x, y, w, h, color, text, k) {
    c.save(); c.translate(x, y); c.scale(k, k);
    rr(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8, 9); c.fillStyle = 'rgba(255,255,255,.6)'; c.fill();
    c.setLineDash([10, 8]); c.strokeStyle = color; c.lineWidth = 5; c.stroke(); c.setLineDash([]);
    if (text) art.text(text, 0, 3, h * 0.55, 'rgba(55,71,79,.6)');
    c.restore();
  };

  // Верх будівлі: (x, y) — середина низу, w — ширина, h — висота.
  art.roof = function (kind, x, y, w, h, t, lit) {
    c.save(); c.translate(x, y);
    if (kind === 'house') {
      box(w * 0.2, -h * 0.95, 18, h * 0.6, 3, '#8d6e63');
      poly([[-w / 2 - 12, 0], [0, -h], [w / 2 + 12, 0]], '#e57373', '#b0413e');
      dot(0, -h * 0.38, h * 0.17, '#fff3b0');
    } else if (kind === 'garage') {
      box(-w / 2 - 6, -h * 0.4, w + 12, h * 0.4, 6, '#546e7a', '#37474f', 3);
      box(-20, -h * 0.98, 40, h * 0.62, 8, '#1e88e5', '#fff', 3);
      art.pic('🚗', 0, -h * 0.66, 25);
    } else if (kind === 'lighthouse') {
      box(-w * 0.44, -h * 0.16, w * 0.88, h * 0.16, 4, '#37474f');
      box(-w * 0.24, -h * 0.68, w * 0.48, h * 0.54, 5, lit ? '#fff176' : '#b0bec5', '#37474f', 4);
      poly([[-w * 0.32, -h * 0.66], [0, -h], [w * 0.32, -h * 0.66]], '#e53935', '#b71c1c');
    } else if (kind === 'castle') {
      const n = Math.max(3, Math.round(w / 32) | 1), s = (w + 12) / n;
      box(-w / 2 - 6, -h * 0.42, w + 12, h * 0.42, 3, '#90a4ae', '#607d8b', 3);
      for (let i = 0; i < n; i += 2) box(-w / 2 - 6 + i * s, -h * 0.66, s, h * 0.32, 3, '#90a4ae');
      line([[0, -h * 0.4], [0, -h * 1.02]], '#5d4037', 5);
      const f = Math.sin(t * 5) * 4;
      poly([[2, -h * 1.02], [34, -h * 0.9 + f], [2, -h * 0.74]], '#ffca28');
    } else {
      c.beginPath(); c.moveTo(-w / 2, 0); c.quadraticCurveTo(-w * 0.42, -h * 0.75, 0, -h * 1.05); c.quadraticCurveTo(w * 0.42, -h * 0.75, w / 2, 0); c.closePath();
      c.fillStyle = '#e53935'; c.fill(); c.strokeStyle = '#b71c1c'; c.lineWidth = 3; c.stroke();
      dot(0, -h * 0.4, h * 0.16, '#bde0fe');
    }
    c.restore();
  };
  // Підніжжя: (x, y) — земля.
  art.foot = function (kind, x, y, w, flame, t) {
    if (kind === 'rocket') {
      [-1, 1].forEach(function (k) { poly([[x + k * (w / 2 - 3), y - 58], [x + k * (w / 2 + 30), y + 4], [x + k * (w / 2 - 3), y - 8]], '#e53935', '#b71c1c'); });
      if (flame) { const f = 60 + Math.sin(t * 40) * 16; poly([[x - w * 0.32, y], [x, y + f * 1.7], [x + w * 0.32, y]], '#ff9800'); poly([[x - w * 0.18, y], [x, y + f], [x + w * 0.18, y]], '#ffeb3b'); }
    } else if (kind === 'lighthouse') { c.beginPath(); c.ellipse(x, y + 4, w * 0.85, 18, 0, 0, 7); c.fillStyle = '#90a4ae'; c.fill(); }
    else box(x - w / 2 - 12, y - 3, w + 24, 13, 5, '#90a4ae');
  };

  function lattice(x1, y1, x2, y2, half, step, color) { // ферма між двома точками, прямі лише по осях
    const v = x1 === x2, len = v ? y2 - y1 : x2 - x1, n = Math.max(2, Math.round(len / step)), pts = [];
    const at = function (d, s) { return v ? [x1 + s * half, y1 + d] : [x1 + d, y1 + s * half]; };
    for (let i = 0; i <= n; i++) pts.push(at(len * i / n, i % 2 ? 1 : -1));
    line(pts, color, 4);
    line([at(0, -1), at(len, -1)], color, 7); line([at(0, 1), at(len, 1)], color, 7);
  }
  // Кран: k — який, x — щогла, ground — земля, jib — висота стріли, end — її кінець.
  art.crane = function (k, x, ground, jib, end, look, t) {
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
    lattice(x - 58, jib, end, jib, 8, 26, k.body);
    line([[x - 54, jib - 8], [x, jib - 40], [x + (end - x) * 0.55, jib - 8]], k.body, 5);
    line([[x - 13, jib], [x, jib - 42], [x + 13, jib]], k.body, 6);
    box(x - 70, jib + 4, 38, 32, 5, '#78909c', '#546e7a', 3);
    box(x - 27, jib + 12, 58, 48, 11, k.cab, 'rgba(0,0,0,.25)', 3); box(x - 20, jib + 18, 44, 27, 7, '#bde0fe');
    eyes(x + 2, jib + 32, 9, look);
    c.beginPath(); c.arc(x + 2, jib + 45, 8, 0.3, 2.84); c.strokeStyle = '#fff'; c.lineWidth = 3.5; c.stroke();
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
