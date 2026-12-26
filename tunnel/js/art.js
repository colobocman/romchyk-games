// Малюнки: земля, скеля, вантажівки, бур, кульки, квіти. Одиниця малюнка — 1/50 одиниці підземелля.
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
  const poly = art.poly = function (pts, fill, edge, lw) { c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fillStyle = fill; c.fill(); if (edge) { c.strokeStyle = edge; c.lineWidth = lw || 3; c.lineJoin = 'round'; c.stroke(); } };
  const FONT = 'px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif';
  art.width = function (str, size) { c.font = '900 ' + size + FONT; return c.measureText(str).width; };
  art.text = function (str, x, y, size, fill, edge) {
    c.font = '900 ' + size + FONT;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    if (edge) { c.lineJoin = 'round'; c.lineWidth = size * 0.2; c.strokeStyle = edge; c.strokeText(str, x, y); }
    c.fillStyle = fill; c.fillText(str, x, y);
  };
  art.pic = function (str, x, y, size) { c.font = size + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#000'; c.fillText(str, x, y); };
  function eyes(x, y, r, look) { [-1, 1].forEach(function (k) { dot(x + k * r * 1.15, y, r, '#fff'); dot(x + k * r * 1.15 + look[0] * r * 0.4, y + look[1] * r * 0.4, r * 0.5, '#1d3557'); }); }
  art.eyes = eyes;
  art.star = function (x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); };

  const shade = 'rgba(0,0,0,.25)';
  function wheel(x, y, r, spin) {
    dot(x, y, r, '#263238'); dot(x, y, r * 0.56, '#cfd8dc');
    for (let i = 0; i < 3; i++) { const a = spin + i * 2.094; line([[x, y], [x + Math.cos(a) * r * 0.48, y + Math.sin(a) * r * 0.48]], '#607d8b', 3); }
  }
  // Вантажівка: (0, 0) — дорога під серединою кузова, кабіна праворуч.
  art.truckBack = function (car, w) { const h = w * 25; box(-h, -72, h * 2, 50, 5, car.dark); box(-h + 5, -67, h * 2 - 10, 42, 4, 'rgba(0,0,0,.35)'); };
  art.truckFront = function (car, w, label, o) { // o: spin, look, part (0–1), sad, happy, t
    const h = w * 25, x = h + 2, R = car.big ? 19 : 16, sad = o.sad;
    if (car.jet) { poly([[-h - 4, -46], [-h - 18, -50], [-h - 18, -28], [-h - 4, -32]], '#90a4ae', shade); if (o.spin) poly([[-h - 18, -48], [-h - 34 - Math.random() * 14, -39], [-h - 18, -30]], '#ffb300'); }
    if (car.spikes) for (let i = 0; i < 5; i++) poly([[-h + 4 + i * h * 0.4, -70], [-h + 14 + i * h * 0.4, -84], [-h + 24 + i * h * 0.4, -70]], '#fbc02d', shade, 2);
    box(-h - 3, -46, h * 2 + 6, 27, 6, car.body, shade, 3);
    box(-h + 5, -41, h * 2 - 10, 5, 2, 'rgba(255,255,255,.4)');
    box(-h - 3, -72, 7, 36, 3, car.body, shade, 2); box(h - 4, -72, 7, 36, 3, car.body, shade, 2);
    box(-h - 4, -22, h * 2 + 52, 8, 3, '#37474f');
    // кабіна
    if (car.cab === 'round') { rr(x, -70, 48, 52, 20); c.fillStyle = car.body; c.fill(); c.strokeStyle = shade; c.lineWidth = 3; c.stroke(); }
    else if (car.cab === 'nose') { box(x, -70, 34, 52, 8, car.body, shade, 3); box(x + 28, -42, 24, 24, 7, car.body, shade, 3); }
    else if (car.cab === 'high') { box(x, -76, 44, 58, 6, car.body, shade, 3); box(x + 4, -26, 46, 10, 3, car.dark); }
    else box(x, -70, 46, 52, 9, car.body, shade, 3);
    box(x + 6, -65, car.cab === 'nose' ? 24 : 34, 22, 7, '#e3f4ff');
    eyes(x + (car.cab === 'nose' ? 18 : 24), -54, 7.5, o.look);
    c.beginPath(); const mx = x + (car.cab === 'nose' ? 17 : 24); if (sad) c.arc(mx, -32, 6, 3.5, 5.9); else c.arc(mx, -42, o.happy ? 8 : 6, 0.3, 2.84); c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.stroke();
    dot(x + (car.cab === 'nose' ? 49 : 45), -24, 4.5, '#fff59d');
    if (car.lamp) { box(x + 14, -77, 16, 8, 4, Math.sin(o.t * 9) > 0 ? '#ff7043' : '#ffcc80'); }
    if (car.bow) { poly([[x + 24, -70], [x + 10, -78], [x + 10, -62]], '#fff'); poly([[x + 24, -70], [x + 38, -78], [x + 38, -62]], '#fff'); dot(x + 24, -70, 5, '#f8bbd0'); }
    [-h * 0.62, h * 0.1, h + 28].forEach(function (q) { wheel(q, -R + 1, R, o.spin); });
    // табличка
    if (label) {
      const r = 27;
      dot(0, -45, r + 4, o.part >= 1 ? '#43a047' : 'rgba(0,0,0,.28)'); dot(0, -45, r, '#fff');
      if (o.part > 0 && o.part < 1) { c.beginPath(); c.arc(0, -45, r + 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * o.part); c.strokeStyle = '#76ff03'; c.lineWidth = 5; c.stroke(); }
      art.text(label, 0, -43, label.length > 1 ? 34 : 44, '#1d3557');
    }
  };
  art.ball = function (x, y, r, color, pic, a) {
    dot(x, y, r, color); 
    if (pic) { dot(x, y, r * 0.86, '#fff'); art.pic(pic, x, y + r * 0.08, r * 1.45); return; }
    c.beginPath(); c.arc(x, y, r * 0.8, a, a + 1.7); c.strokeStyle = 'rgba(0,0,0,.14)'; c.lineWidth = r * 0.3; c.lineCap = 'round'; c.stroke();
    dot(x - r * 0.32, y - r * 0.36, r * 0.27, 'rgba(255,255,255,.75)');
  };
  art.rock = function (r, t) {
    const R = r.r * 50, pts = [];
    for (let i = 0; i < 9; i++) { const a = r.a + i * 0.698, q = R * (0.96 + 0.09 * Math.sin(i * 2.7 + r.a)); pts.push([Math.cos(a) * q, Math.sin(a) * q]); }
    c.save(); c.translate(r.x * 50 + (r.shake ? Math.sin(t * 60) * 4 : 0), r.y * 50);
    poly(pts, '#8d99a6', '#5b6772', 4);
    dot(-R * 0.3, -R * 0.4, R * 0.22, 'rgba(255,255,255,.25)');
    eyes(0, -R * 0.08, R * 0.2, [Math.sin(t * 0.8 + r.a), 0.2]);
    c.beginPath(); c.arc(0, R * 0.36, R * 0.16, r.hp < 3 ? 3.4 : 0.3, r.hp < 3 ? 6 : 2.84); c.strokeStyle = '#37474f'; c.lineWidth = 3; c.stroke();
    if (r.hp < 3) line([[-R * 0.7, -R * 0.5], [-R * 0.35, -R * 0.55], [-R * 0.4, -R * 0.9]], '#455a64', 3);
    if (r.hp < 2) line([[R * 0.8, R * 0.1], [R * 0.45, R * 0.35], [R * 0.6, R * 0.7], [R * 0.3, R * 0.85]], '#455a64', 3);
    c.restore();
  };
  art.gem = function (g, color, t, next) {
    c.save(); c.translate(g.x * 50 + (g.no ? Math.sin(g.no * 45) * 6 : 0), g.y * 50);
    const s = 1 + (next ? Math.sin(t * 5) * 0.06 : 0); c.scale(s, s);
    dot(0, 0, 39, 'rgba(0,0,0,.35)');
    poly([[0, -36], [30, -17], [30, 17], [0, 36], [-30, 17], [-30, -17]], color, '#fff', 4);
    poly([[0, -36], [30, -17], [0, -6], [-30, -17]], 'rgba(255,255,255,.35)');
    dot(0, 1, 22, '#fff'); art.text(g.label, 0, 3, g.label.length > 1 ? 28 : 34, '#1d3557');
    c.restore();
  };
  // Машинка з буром: дивиться вздовж кута a.
  art.drill = function (car, x, y, a, spin, t, busy) {
    const left = Math.cos(a) < 0;
    c.save(); c.translate(x, y + (busy ? Math.sin(t * 50) * 1.2 : Math.sin(t * 3))); c.rotate(a); if (left) c.scale(1, -1);
    poly([[24, -17], [58, 0], [24, 17]], '#cfd8dc', '#78909c', 3);
    for (let i = 0; i < 3; i++) { const q = ((spin * 0.25 + i / 3) % 1 + 1) % 1, px = 26 + q * 30, h = 16 * (1 - q); line([[px, -h], [px + 5, h]], '#78909c', 3); }
    box(-36, -20, 62, 36, 12, car.body, shade, 3);
    box(-34, 9, 58, 14, 7, '#37474f'); [-24, -6, 12].forEach(function (d) { dot(d, 16, 5, '#90a4ae'); });
    box(-14, -30, 32, 24, 9, '#e3f4ff', car.dark, 3); eyes(2, -18, 6.5, [0.7, 0.1]);
    if (busy) dot(-42 - (t * 40) % 14, -10, 4 + (t * 20) % 5, 'rgba(255,255,255,.4)');
    c.restore();
  };
  art.pot = function (p, k, t) { // (0, 0) — дорога; k — наскільки виросла квітка
    const w = p.w * 25 - 6;
    if (p.got || k) { const g = Math.min(1, p.got / p.need * 0.45 + k * 0.55); line([[0, -40], [Math.sin(t * 2) * 2, -42 - 26 * g]], '#43a047', 6); if (k > 0) art.pic(p.pic, Math.sin(t * 2) * 2, -52 - 22 * k, 26 + 34 * k); else { dot(-6, -46 - 16 * g, 6 * g + 3, '#66bb6a'); dot(6, -48 - 18 * g, 6 * g + 3, '#66bb6a'); } }
    else art.pic('🌱', 0, -50, 22);
    poly([[-w, -44], [w, -44], [w * 0.72, -2], [-w * 0.72, -2]], '#d2691e', '#8b4513', 3); box(-w - 4, -48, w * 2 + 8, 11, 4, '#e07b39', '#8b4513', 2);
    if (k <= 0) { dot(0, -21, 17, '#fff'); art.text(String(p.need - p.got), 0, -19, 27, '#1565c0'); } else art.pic('💧', 0, -20, 22);
  };
  art.board = function (x, y, w, h) {
    [-1, 1].forEach(function (k) { box(x + k * (w / 2 - 26) - 5, y, 10, 95, 3, '#a1887f'); });
    box(x - w / 2 + 3, y - h / 2 + 5, w, h, 16, 'rgba(0,0,0,.16)');
    box(x - w / 2, y - h / 2, w, h, 16, '#fff', '#ffb300', 5);
  };
  art.plate = function (x, y, str, pic) { // табличка над схованкою
    const w = pic ? 58 : 46;
    box(x - w / 2, y - w / 2, w, w * 0.94, 11, '#fff8e1', '#a1622f', 4);
    if (pic) art.pic(pic, x, y + 1, 40); else art.text(str, x, y + 1, 34, '#1d3557');
  };
  root.art = art;
})(window.RG = window.RG || {});
