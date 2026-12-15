// paint.js — every scene is drawn from scratch with canvas paths.
// A painter receives the set of difference ids that are "changed" on the
// twin panel; the original panel is painted with an empty set, so the two
// pictures can only differ where a registered difference says so.

export const W = 560;
export const H = 420;

// Deterministic scatter so both panels share identical texture.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function circ(c, x, y, r, fill) {
  c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function ellipse(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function rect(c, x, y, w, h, fill) {
  if (fill) c.fillStyle = fill;
  c.fillRect(x, y, w, h);
}
function rr(c, x, y, w, h, r, fill) {
  c.beginPath(); c.roundRect(x, y, w, h, r);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function tri(c, x1, y1, x2, y2, x3, y3, fill) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, stroke, width = 2) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = width; c.lineCap = 'round'; c.stroke();
}
function star(c, x, y, r, fill, rot = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 ? r * 0.45 : r;
    const a = rot + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath(); c.fillStyle = fill; c.fill();
}
function sky(c, stops) {
  const g = c.createLinearGradient(0, 0, 0, H);
  for (const [at, col] of stops) g.addColorStop(at, col);
  rect(c, 0, 0, W, H, g);
}
function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  circ(c, x, y, r, g);
}
function cat(c, x, y, s, body, ear = body) {
  ellipse(c, x, y, 16 * s, 11 * s, body);                 // loaf body
  circ(c, x - 13 * s, y - 9 * s, 9 * s, body);            // head
  tri(c, x - 20 * s, y - 15 * s, x - 17 * s, y - 24 * s, x - 12 * s, y - 16 * s, ear);
  tri(c, x - 11 * s, y - 17 * s, x - 6 * s, y - 25 * s, x - 4 * s, y - 15 * s, ear);
  c.beginPath();                                          // tail curl
  c.arc(x + 17 * s, y - 2 * s, 8 * s, -0.4, 2.4);
  c.strokeStyle = body; c.lineWidth = 4.5 * s; c.lineCap = 'round'; c.stroke();
  circ(c, x - 16 * s, y - 10 * s, 1.4 * s, '#1c1428');    // eye
  line(c, x - 22 * s, y - 6 * s, x - 27 * s, y - 7 * s, 'rgba(255,255,255,.55)', 1);
  line(c, x - 22 * s, y - 4 * s, x - 27 * s, y - 3 * s, 'rgba(255,255,255,.55)', 1);
}
function lantern(c, x, y, r, color) {
  glow(c, x, y, r * 2.6, 'rgba(255,190,80,.28)');
  ellipse(c, x, y, r * 0.82, r, color);
  c.strokeStyle = 'rgba(90,30,20,.45)'; c.lineWidth = 1.4;
  for (const k of [-0.5, 0, 0.5]) {
    c.beginPath(); c.ellipse(x, y, Math.abs(r * 0.82 * Math.cos(k * 1.9)) + 1, r, 0, 0, Math.PI * 2); c.stroke();
  }
  rect(c, x - r * 0.4, y - r - 3, r * 0.8, 5, '#5b3a1e');
  rect(c, x - r * 0.4, y + r - 2, r * 0.8, 5, '#5b3a1e');
  line(c, x, y + r + 3, x, y + r + 13, '#e8b64c', 2);
}
function stringLights(c, pts, colors, r = 7) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
    c.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  c.strokeStyle = 'rgba(20,14,34,.8)'; c.lineWidth = 2; c.stroke();
  pts.forEach(([x, y], i) => {
    if (i === 0 || i === pts.length - 1) return;
    glow(c, x, y + r + 4, r * 3, 'rgba(255,205,110,.25)');
    circ(c, x, y + r + 4, r, colors[i % colors.length]);
    circ(c, x - r * 0.3, y + r + 1, r * 0.32, 'rgba(255,255,255,.75)');
  });
}
function stall(c, x, y, w, awningA, awningB, counter) {
  rect(c, x + 6, y + 34, 7, 96, '#4a2f1d');
  rect(c, x + w - 13, y + 34, 7, 96, '#4a2f1d');
  rect(c, x, y + 92, w, 42, counter);
  rect(c, x - 4, y + 86, w + 8, 10, '#6e4525');
  const stripes = 7;
  for (let i = 0; i < stripes; i++) {
    const sx = x - 8 + (i * (w + 16)) / stripes;
    c.beginPath();
    c.moveTo(sx, y + 38); c.lineTo(sx + (w + 16) / stripes, y + 38);
    c.lineTo(sx + (w + 16) / stripes - 2, y); c.lineTo(sx + 2, y);
    c.closePath(); c.fillStyle = i % 2 ? awningA : awningB; c.fill();
    c.beginPath();
    c.arc(sx + (w + 16) / stripes / 2, y + 38, (w + 16) / stripes / 2, 0, Math.PI);
    c.fillStyle = i % 2 ? awningA : awningB; c.fill();
  }
}
function crate(c, x, y, s, fruit) {
  rect(c, x, y, 52 * s, 34 * s, '#8a5a30');
  rect(c, x, y + 10 * s, 52 * s, 4 * s, '#6e4525');
  rect(c, x, y + 22 * s, 52 * s, 4 * s, '#6e4525');
  rect(c, x + 4 * s, y, 4 * s, 34 * s, '#6e4525');
  rect(c, x + 44 * s, y, 4 * s, 34 * s, '#6e4525');
  if (fruit) {
    const r = rng(x * 7 + y);
    for (let i = 0; i < 7; i++) {
      const fx = x + (8 + i * 6.4) * s, fy = y - 3 * s - (i % 2) * 5 * s - r() * 2;
      circ(c, fx, fy, 6.4 * s, fruit);
      circ(c, fx - 2 * s, fy - 2 * s, 1.8 * s, 'rgba(255,255,255,.6)');
    }
  }
}
function gull(c, x, y, s, color = '#ffffff') {
  c.beginPath();
  c.arc(x - 9 * s, y, 9 * s, Math.PI * 1.08, Math.PI * 1.92);
  c.arc(x + 9 * s, y, 9 * s, Math.PI * 1.08, Math.PI * 1.92);
  c.strokeStyle = color; c.lineWidth = 2.6 * s; c.lineCap = 'round'; c.stroke();
}
function tree(c, x, y, s, leaf, trunk = '#5d3d22') {
  rect(c, x - 6 * s, y - 58 * s, 12 * s, 60 * s, trunk);
  line(c, x, y - 44 * s, x - 26 * s, y - 74 * s, trunk, 7 * s);
  line(c, x, y - 50 * s, x + 24 * s, y - 80 * s, trunk, 7 * s);
  const blobs = [[0, -104, 44], [-36, -80, 32], [36, -82, 34], [-14, -122, 30], [18, -120, 28]];
  for (const [dx, dy, r] of blobs) circ(c, x + dx * s, y + dy * s, r * s, leaf);
  const r = rng(x * 13 + y);
  for (let i = 0; i < 26; i++) {
    const a = r() * Math.PI * 2, d = r() * 52 * s;
    circ(c, x + Math.cos(a) * d, y - 100 * s + Math.sin(a) * d * 0.72, 3.4 * s, 'rgba(255,255,255,.14)');
  }
}
function flower(c, x, y, s, petal, center = '#ffd166') {
  line(c, x, y, x, y - 16 * s, '#2e7d4f', 2.4 * s);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    circ(c, x + Math.cos(a) * 6 * s, y - 20 * s + Math.sin(a) * 6 * s, 5.4 * s, petal);
  }
  circ(c, x, y - 20 * s, 4 * s, center);
}

/* ------------------------------------------------------------------ */
/* Scene 1 — Night Market                                              */
/* ------------------------------------------------------------------ */
function paintNightMarket(c, v) {
  sky(c, [[0, '#171233'], [0.55, '#33205c'], [1, '#5c2a5e']]);
  const r = rng(41);
  for (let i = 0; i < 90; i++) circ(c, r() * W, r() * 190, r() * 1.6 + 0.4, 'rgba(255,246,220,.8)');
  // moon (difference: crescent vs full)
  glow(c, 492, 52, 62, 'rgba(255,232,170,.35)');
  circ(c, 492, 52, 25, '#ffe9b0');
  if (!v.has('moon')) circ(c, 480, 44, 21, '#221743');
  circ(c, 500, 60, 4, 'rgba(210,180,110,.5)');
  circ(c, 486, 66, 3, 'rgba(210,180,110,.5)');
  // ferris wheel
  const fx = 96, fy = 140, fr = 78;
  line(c, fx, fy, fx - 44, 300, '#241640', 7);
  line(c, fx, fy, fx + 44, 300, '#241640', 7);
  c.beginPath(); c.arc(fx, fy, fr, 0, Math.PI * 2);
  c.strokeStyle = '#8f7bd8'; c.lineWidth = 4; c.stroke();
  c.beginPath(); c.arc(fx, fy, fr * 0.62, 0, Math.PI * 2);
  c.strokeStyle = 'rgba(143,123,216,.55)'; c.lineWidth = 2.5; c.stroke();
  const cabinCols = ['#ff6b81', '#ffc94d', '#39d0c4', '#ff9e57', '#b388ff', '#7be495', '#ff6b81', '#ffc94d'];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const cx = fx + Math.cos(a) * fr, cy = fy + Math.sin(a) * fr;
    line(c, fx, fy, cx, cy, 'rgba(180,160,235,.6)', 2);
    if (i === 0 && v.has('cabin')) continue;              // difference: top cabin gone
    glow(c, cx, cy + 12, 24, 'rgba(255,205,110,.22)');
    rr(c, cx - 13, cy + 2, 26, 20, 6, cabinCols[i]);
    rr(c, cx - 9, cy + 6, 18, 9, 3, 'rgba(255,244,200,.92)');
    line(c, cx, cy - 4, cx, cy + 3, '#241640', 3);
  }
  circ(c, fx, fy, 10, '#ffc94d');
  // rooftops behind the stalls
  rect(c, 196, 128, 92, 150, '#2a1c4a');
  rect(c, 300, 104, 78, 174, '#241743');
  rect(c, 452, 120, 108, 158, '#2a1c4a');
  tri(c, 190, 130, 294, 130, 242, 96, '#1b1136');
  tri(c, 446, 122, 566, 122, 506, 88, '#1b1136');
  const win = (x, y, lit) => rr(c, x, y, 15, 20, 3, lit ? '#ffd98a' : '#17102c');
  win(212, 150, true); win(242, 150, false); win(212, 190, true); win(242, 190, true);
  win(318, 128, true); win(348, 128, !v.has('window'));  // difference: window goes dark
  win(318, 168, false); win(348, 168, true);
  win(472, 146, true); win(502, 146, false); win(472, 186, false);
  // ground
  rect(c, 0, 292, W, H - 292, '#3a2150');
  rect(c, 0, 292, W, 8, '#4c2c63');
  const r2 = rng(7);
  for (let i = 0; i < 60; i++) ellipse(c, r2() * W, 306 + r2() * 108, 12 + r2() * 16, 4, 'rgba(255,220,170,.07)');
  // stalls
  stall(c, 196, 196, 118, v.has('awning') ? '#2fa36b' : '#8e44ad', '#f6ead2', '#5d3a6e');
  stall(c, 356, 196, 118, '#c0392b', '#f6ead2', '#6e3a2a');
  // jars and bowls on the counters
  const jarCols = ['#39d0c4', '#ffc94d', '#ff6b81', '#7be495', '#ff9e57'];
  jarCols.forEach((col, i) => {
    rr(c, 208 + i * 21, 264, 15, 22, 4, col);
    rect(c, 211 + i * 21, 259, 9, 6, '#3a2a1a');
  });
  for (let i = 0; i < 4; i++) {
    ellipse(c, 378 + i * 27, 282, 12, 6, '#f6ead2');
    circ(c, 378 + i * 27, 276, 7, ['#ff9e57', '#ff6b81', '#7be495', '#ffc94d'][i]);
  }
  // hanging sign (difference: TEA becomes PIE)
  line(c, 415, 196, 415, 214, '#241640', 3);
  rr(c, 382, 214, 66, 30, 6, '#f6ead2');
  c.fillStyle = '#7a2d43'; c.font = '800 19px "Trebuchet MS", sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(v.has('sign') ? 'PIE' : 'TEA', 415, 230);
  // string lights + the odd lantern (difference: its colour)
  stringLights(c, [[150, 96], [205, 122], [262, 130], [318, 122], [372, 104], [428, 96]],
    ['#ffc94d', '#ff6b81', '#39d0c4', '#ff9e57']);
  line(c, 300, 66, 300, 78, '#241640', 2.5);
  lantern(c, 300, 96, 17, v.has('lantern') ? '#39d0c4' : '#e63b4e');
  lantern(c, 196, 168, 13, '#ff9e57');
  lantern(c, 492, 168, 13, '#e63b4e');
  // balloons (difference: the teal one floats away)
  line(c, 524, 268, 512, 206, 'rgba(246,234,210,.7)', 1.6);
  line(c, 524, 268, 530, 196, 'rgba(246,234,210,.7)', 1.6);
  line(c, 524, 268, 546, 212, 'rgba(246,234,210,.7)', 1.6);
  ellipse(c, 510, 186, 17, 21, '#ff6b81');
  ellipse(c, 548, 192, 16, 20, '#ffc94d');
  if (!v.has('balloon')) ellipse(c, 530, 172, 17, 21, '#39d0c4');
  circ(c, 504, 178, 4, 'rgba(255,255,255,.65)');
  circ(c, 542, 184, 4, 'rgba(255,255,255,.65)');
  // crates of fruit (difference: oranges turn to green apples)
  crate(c, 118, 340, 1.15, v.has('fruit') ? '#7be495' : '#ff9e57');
  crate(c, 124, 306, 1.0, '#e63b4e');
  crate(c, 196, 356, 1.05, '#b388ff');
  crate(c, 392, 358, 1.05, '#ffc94d');
  // the market cat (difference: it naps elsewhere)
  if (!v.has('cat')) cat(c, 472, 336, 1.25, '#6a548c', '#57406e');
  rect(c, 428, 348, 92, 12, '#5d3a6e');
  rect(c, 436, 360, 8, 34, '#452a52'); rect(c, 504, 360, 8, 34, '#452a52');
  // bunting along the bottom of the stalls
  for (let i = 0; i < 12; i++) {
    const bx = 176 + i * 26;
    tri(c, bx, 300, bx + 24, 300, bx + 12, 318, ['#ff6b81', '#ffc94d', '#39d0c4'][i % 3]);
  }
}

/* ------------------------------------------------------------------ */
/* Scene 2 — Harbor Dawn                                               */
/* ------------------------------------------------------------------ */
function paintHarbor(c, v) {
  sky(c, [[0, '#7ec8e3'], [0.5, '#f7d9a0'], [0.72, '#ffb37e'], [1, '#ff9e7e']]);
  glow(c, 442, 92, 96, 'rgba(255,214,130,.55)');
  circ(c, 442, 92, 34, '#ffd166');
  circ(c, 442, 92, 27, '#ffe3a3');
  // clouds (difference: a small cloud drifts in)
  const cloud = (x, y, s, col = 'rgba(255,250,240,.92)') => {
    ellipse(c, x, y, 42 * s, 15 * s, col);
    ellipse(c, x - 26 * s, y + 4 * s, 28 * s, 12 * s, col);
    ellipse(c, x + 28 * s, y + 4 * s, 30 * s, 12 * s, col);
    ellipse(c, x + 2 * s, y - 11 * s, 26 * s, 14 * s, col);
  };
  cloud(150, 66, 1);
  cloud(320, 44, 0.75, 'rgba(255,240,225,.85)');
  if (v.has('cloud')) cloud(196, 118, 0.62);
  // gulls (difference: one gull leaves the flock)
  gull(c, 250, 84, 1.1, '#3d5a73');
  gull(c, 300, 62, 0.85, '#3d5a73');
  if (!v.has('gull')) gull(c, 352, 96, 1.0, '#3d5a73');
  gull(c, 516, 150, 0.8, '#3d5a73');
  // distant headland + sea
  c.beginPath();
  c.moveTo(0, 252); c.quadraticCurveTo(120, 208, 250, 244);
  c.quadraticCurveTo(420, 272, 560, 240); c.lineTo(560, 300); c.lineTo(0, 300);
  c.closePath(); c.fillStyle = '#5e8f7b'; c.fill();
  const sea = c.createLinearGradient(0, 268, 0, H);
  sea.addColorStop(0, '#2e8fa3'); sea.addColorStop(1, '#17617e');
  rect(c, 0, 268, W, H - 268, sea);
  const r = rng(23);
  for (let i = 0; i < 46; i++) {
    const y = 280 + r() * 128, x = r() * W, w = 14 + r() * 30;
    line(c, x, y, x + w, y, 'rgba(255,240,205,.35)', 2.4);
  }
  // sun glitter path
  for (let i = 0; i < 16; i++) {
    const y = 282 + i * 8.4, w = 26 + i * 3.4;
    line(c, 442 - w / 2 + (r() - 0.5) * 22, y, 442 + w / 2, y, 'rgba(255,205,110,.55)', 3);
  }
  // lighthouse (differences: stripe colour, lamp beam)
  const lx = 82;
  if (!v.has('beam')) {
    c.beginPath();
    c.moveTo(lx + 8, 92); c.lineTo(258, 58); c.lineTo(258, 126); c.closePath();
    c.fillStyle = 'rgba(255,230,160,.34)'; c.fill();
  }
  c.save();
  c.beginPath();
  c.moveTo(lx - 30, 268); c.lineTo(lx + 30, 268); c.lineTo(lx + 17, 118); c.lineTo(lx - 17, 118);
  c.closePath(); c.clip();
  rect(c, lx - 32, 118, 64, 152, '#f6ead2');
  rect(c, lx - 32, 150, 64, 34, v.has('stripe') ? '#1f9e93' : '#d64550');
  rect(c, lx - 32, 214, 64, 34, v.has('stripe') ? '#1f9e93' : '#d64550');
  c.restore();
  rr(c, lx - 8, 226, 16, 30, 7, '#4a2f1d');
  rr(c, lx - 6, 152, 12, 16, 4, '#ffd98a');
  rect(c, lx - 20, 108, 40, 10, '#33475b');
  rr(c, lx - 13, 84, 26, 26, 4, '#ffe9a8');
  glow(c, lx, 97, 30, 'rgba(255,225,150,.6)');
  tri(c, lx - 18, 84, lx + 18, 84, lx, 62, '#d64550');
  ellipse(c, lx, 272, 52, 12, '#7d8a96');
  ellipse(c, lx - 34, 278, 30, 10, '#66737f');
  ellipse(c, lx + 38, 280, 32, 10, '#66737f');
  // harbor house (difference: its window lights up)
  rect(c, 470, 196, 72, 58, '#f2e3c6');
  tri(c, 462, 198, 550, 198, 506, 166, '#b5502f');
  rect(c, 498, 222, 18, 32, '#6e4525');
  rr(c, 478, 210, 15, 15, 2, v.has('house') ? '#ffd98a' : '#5b7d94');
  rr(c, 522, 210, 15, 15, 2, '#ffd98a');
  // big sailboat (differences: sail star, flag colour)
  const bx = 282, by = 318;
  line(c, bx, by - 8, bx, 108, '#5d3d22', 5);
  tri(c, bx + 6, 118, bx + 6, by - 26, bx + 84, by - 26, '#fff7e6');
  tri(c, bx - 6, 132, bx - 6, by - 26, bx - 62, by - 26, '#ffe3a3');
  if (!v.has('sail')) star(c, bx + 34, 216, 17, '#d64550');
  tri(c, bx, 108, bx + 34, 116, bx, 126, v.has('flag') ? '#39d0c4' : '#d64550');
  c.beginPath();
  c.moveTo(bx - 78, by - 16); c.lineTo(bx + 92, by - 16);
  c.lineTo(bx + 62, by + 22); c.lineTo(bx - 46, by + 22); c.closePath();
  c.fillStyle = '#8a4b2a'; c.fill();
  rect(c, bx - 78, by - 22, 170, 9, '#6e3a1f');
  circ(c, bx - 30, by + 2, 7, '#f6ead2'); circ(c, bx + 4, by + 2, 7, '#f6ead2'); circ(c, bx + 38, by + 2, 7, '#f6ead2');
  ellipse(c, bx + 4, by + 34, 86, 8, 'rgba(255,255,255,.22)');
  // small fishing boat (difference: it has sailed off)
  if (!v.has('boat')) {
    const sx = 452, sy = 316;
    line(c, sx, sy - 6, sx, sy - 58, '#5d3d22', 4);
    tri(c, sx + 4, sy - 54, sx + 4, sy - 14, sx + 40, sy - 14, '#bfe8dd');
    c.beginPath();
    c.moveTo(sx - 44, sy - 10); c.lineTo(sx + 50, sy - 10);
    c.lineTo(sx + 32, sy + 14); c.lineTo(sx - 26, sy + 14); c.closePath();
    c.fillStyle = '#1f7a8c'; c.fill();
    ellipse(c, sx + 2, sy + 22, 48, 6, 'rgba(255,255,255,.2)');
  }
  // buoy (difference: its colour)
  ellipse(c, 168, 362, 30, 7, 'rgba(255,255,255,.25)');
  tri(c, 152, 360, 184, 360, 168, 322, v.has('buoy') ? '#ffc94d' : '#d64550');
  rect(c, 159, 340, 18, 8, '#f6ead2');
  circ(c, 168, 318, 6, '#ffd166');
  // dock with barrels (difference: a barrel is missing)
  rect(c, 386, 382, 174, 12, '#7a5230');
  for (let i = 0; i < 6; i++) rect(c, 396 + i * 30, 394, 9, 26, '#5d3d22');
  const barrel = (x, y, col) => {
    rr(c, x, y, 30, 40, 7, col);
    rect(c, x, y + 9, 30, 5, 'rgba(0,0,0,.28)');
    rect(c, x, y + 26, 30, 5, 'rgba(0,0,0,.28)');
  };
  barrel(404, 342, '#9c6a38');
  if (!v.has('barrel')) barrel(442, 342, '#7d9b5e');
  barrel(480, 342, '#9c6a38');
  crate(c, 516, 350, 0.72, '#c9d6df');
}

/* ------------------------------------------------------------------ */
/* Scene 3 — Space Station                                             */
/* ------------------------------------------------------------------ */
function paintSpace(c, v) {
  sky(c, [[0, '#070b26'], [0.6, '#101a45'], [1, '#1d2a63']]);
  const r = rng(99);
  for (let i = 0; i < 170; i++) {
    const x = r() * W, y = r() * 360;
    circ(c, x, y, r() * 1.7 + 0.4, `rgba(255,255,255,${0.35 + r() * 0.65})`);
  }
  // nebula wisps
  glow(c, 120, 300, 150, 'rgba(120,80,220,.20)');
  glow(c, 470, 240, 140, 'rgba(40,160,200,.16)');
  // bright star (difference: it winks out)
  if (!v.has('star')) {
    glow(c, 88, 66, 34, 'rgba(255,240,190,.5)');
    star(c, 88, 66, 13, '#fff3c4');
  }
  star(c, 210, 44, 7, '#dfe9ff');
  star(c, 540, 330, 8, '#dfe9ff');
  // comet (difference: no comet tonight)
  if (!v.has('comet')) {
    const g = c.createLinearGradient(478, 168, 548, 118);
    g.addColorStop(0, 'rgba(140,230,255,0)'); g.addColorStop(1, 'rgba(190,245,255,.85)');
    c.beginPath();
    c.moveTo(476, 176); c.lineTo(544, 112); c.lineTo(556, 128); c.lineTo(492, 186);
    c.closePath(); c.fillStyle = g; c.fill();
    glow(c, 548, 120, 26, 'rgba(190,245,255,.7)');
    circ(c, 548, 120, 8, '#eafcff');
  }
  // ringed planet (difference: the ring is gone)
  glow(c, 448, 96, 92, 'rgba(255,170,120,.28)');
  circ(c, 448, 96, 46, '#e8906f');
  c.save();
  c.beginPath(); c.arc(448, 96, 46, 0, Math.PI * 2); c.clip();
  rect(c, 402, 74, 92, 12, '#f2b183');
  rect(c, 402, 96, 92, 10, '#d97a55');
  rect(c, 402, 116, 92, 12, '#f2b183');
  ellipse(c, 466, 108, 15, 8, '#c95f43');
  c.restore();
  if (!v.has('ring')) {
    c.beginPath(); c.ellipse(448, 100, 82, 20, -0.32, 0.15, Math.PI - 0.15);
    c.strokeStyle = 'rgba(255,214,160,.9)'; c.lineWidth = 9; c.stroke();
    c.beginPath(); c.ellipse(448, 100, 82, 20, -0.32, Math.PI + 0.15, Math.PI * 2 - 0.15);
    c.strokeStyle = 'rgba(255,190,130,.55)'; c.lineWidth = 9; c.stroke();
  }
  // moon surface
  c.beginPath();
  c.moveTo(0, 352); c.quadraticCurveTo(150, 322, 300, 348);
  c.quadraticCurveTo(450, 372, 560, 344); c.lineTo(560, 420); c.lineTo(0, 420);
  c.closePath(); c.fillStyle = '#8d93ad'; c.fill();
  const r2 = rng(5);
  for (let i = 0; i < 22; i++) ellipse(c, r2() * W, 356 + r2() * 58, 8 + r2() * 20, 3.5 + r2() * 4, 'rgba(60,66,92,.35)');
  ellipse(c, 96, 392, 30, 8, 'rgba(60,66,92,.45)');
  ellipse(c, 96, 390, 22, 5.5, 'rgba(160,166,190,.6)');
  // rocket (difference: fin colour)
  const rx = 138, ry = 330;
  glow(c, rx, ry - 96, 90, 'rgba(140,180,255,.18)');
  tri(c, rx - 30, ry - 6, rx - 58, ry + 16, rx - 28, ry - 62, v.has('fin') ? '#39d0c4' : '#e63b4e');
  tri(c, rx + 30, ry - 6, rx + 58, ry + 16, rx + 28, ry - 62, v.has('fin') ? '#39d0c4' : '#e63b4e');
  c.beginPath();
  c.moveTo(rx - 30, ry); c.quadraticCurveTo(rx - 34, ry - 120, rx, ry - 168);
  c.quadraticCurveTo(rx + 34, ry - 120, rx + 30, ry); c.closePath();
  c.fillStyle = '#eef2f8'; c.fill();
  tri(c, rx - 19, ry - 128, rx + 19, ry - 128, rx, ry - 168, '#e63b4e');
  circ(c, rx, ry - 96, 15, '#274b73');
  circ(c, rx, ry - 96, 11, '#7ec8e3');
  circ(c, rx - 4, ry - 100, 3.6, 'rgba(255,255,255,.85)');
  circ(c, rx, ry - 56, 10, '#274b73');
  circ(c, rx, ry - 56, 7, '#a8dcf0');
  rect(c, rx - 30, ry - 26, 60, 10, '#ffc94d');
  star(c, rx, ry - 38, 8, '#e63b4e');
  // satellite (difference: a solar panel folds away)
  const sx = 322, sy = 118;
  if (!v.has('panel')) {
    rect(c, sx - 78, sy - 15, 52, 30, '#2b5ea7');
    for (let i = 0; i < 3; i++) rect(c, sx - 74 + i * 17, sy - 15, 2.5, 30, '#7ec8e3');
    rect(c, sx - 78, sy - 2, 52, 2.5, '#7ec8e3');
  }
  rect(c, sx + 26, sy - 15, 52, 30, '#2b5ea7');
  for (let i = 0; i < 3; i++) rect(c, sx + 30 + i * 17, sy - 15, 2.5, 30, '#7ec8e3');
  rect(c, sx + 26, sy - 2, 52, 2.5, '#7ec8e3');
  rr(c, sx - 22, sy - 20, 44, 40, 8, '#c9d6e8');
  rr(c, sx - 14, sy - 12, 28, 16, 4, '#7ec8e3');
  line(c, sx, sy - 20, sx, sy - 44, '#c9d6e8', 3.5);
  circ(c, sx, sy - 50, 6, v.has('beacon') ? '#7be495' : '#ff5252'); // difference: beacon colour
  glow(c, sx, sy - 50, 20, v.has('beacon') ? 'rgba(123,228,149,.5)' : 'rgba(255,82,82,.5)');
  // habitat dome (difference: a window goes dark)
  const dx = 438, dy = 356;
  c.beginPath(); c.arc(dx, dy, 74, Math.PI, 0); c.closePath();
  c.fillStyle = 'rgba(150,200,235,.30)'; c.fill();
  c.strokeStyle = 'rgba(200,230,255,.75)'; c.lineWidth = 3; c.stroke();
  line(c, dx - 74, dy, dx + 74, dy, '#c9d6e8', 5);
  c.beginPath(); c.arc(dx, dy, 50, Math.PI, 0);
  c.strokeStyle = 'rgba(200,230,255,.4)'; c.lineWidth = 2.5; c.stroke();
  rr(c, dx - 52, dy - 44, 26, 44, 6, '#e8eef7');
  rr(c, dx - 46, dy - 38, 14, 14, 3, v.has('domewin') ? '#33475b' : '#ffd98a');
  rr(c, dx + 16, dy - 58, 34, 58, 8, '#dfe7f2');
  rr(c, dx + 24, dy - 50, 18, 18, 4, '#ffd98a');
  rr(c, dx + 26, dy - 24, 14, 24, 6, '#5b7d94');
  // astronaut with a flag (difference: flag emblem)
  const ax = 256, ay = 336;
  line(c, ax + 26, ay - 66, ax + 26, ay + 8, '#c9d6e8', 3.5);
  c.beginPath();
  c.moveTo(ax + 26, ay - 66); c.lineTo(ax + 66, ay - 58); c.lineTo(ax + 26, ay - 46);
  c.closePath(); c.fillStyle = '#e63b4e'; c.fill();
  if (!v.has('flagstar')) star(c, ax + 40, ay - 56, 6.5, '#ffffff');
  rr(c, ax - 17, ay - 44, 34, 42, 12, '#eef2f8');                 // suit
  circ(c, ax, ay - 58, 17, '#eef2f8');                            // helmet
  ellipse(c, ax + 2, ay - 57, 11.5, 10, '#274b73');
  circ(c, ax - 2, ay - 61, 3.4, 'rgba(255,255,255,.9)');
  rr(c, ax - 11, ay - 36, 22, 16, 4, '#39d0c4');
  circ(c, ax - 5, ay - 28, 3, '#e63b4e'); circ(c, ax + 4, ay - 28, 3, '#ffc94d');
  line(c, ax + 15, ay - 38, ax + 27, ay - 52, '#eef2f8', 10);     // waving arm
  line(c, ax - 15, ay - 38, ax - 26, ay - 16, '#eef2f8', 10);
  rr(c, ax - 16, ay - 4, 13, 22, 5, '#dfe7f2');
  rr(c, ax + 4, ay - 4, 13, 22, 5, '#dfe7f2');
  rect(c, ax - 18, ay + 16, 16, 7, '#e63b4e');
  rect(c, ax + 3, ay + 16, 16, 7, '#e63b4e');
  // alien plant (difference: its flower blooms / vanishes)
  tri(c, 508, 396, 544, 396, 538, 366, '#b5502f');
  rect(c, 506, 360, 40, 9, '#8a3d22');
  line(c, 526, 362, 526, 330, '#2fa36b', 4);
  ellipse(c, 512, 342, 13, 6, '#2fa36b', -0.6);
  ellipse(c, 540, 348, 13, 6, '#39c47e', 0.6);
  if (!v.has('plant')) flower(c, 526, 338, 1.25, '#ff6b81', '#ffe3a3');
}

/* ------------------------------------------------------------------ */
/* Scene 4 — Cozy Kitchen                                              */
/* ------------------------------------------------------------------ */
function paintKitchen(c, v) {
  sky(c, [[0, '#f3dfba'], [1, '#e8c795']]);
  // wallpaper dots
  const r = rng(31);
  for (let i = 0; i < 70; i++) circ(c, r() * W, r() * 300, 2.6, 'rgba(190,140,80,.25)');
  rect(c, 0, 316, W, H - 316, '#a9743f');
  for (let i = 0; i < 7; i++) line(c, 0, 332 + i * 14, W, 332 + i * 14, 'rgba(90,55,25,.35)', 2);
  // rug (difference: its stripe colour)
  ellipse(c, 280, 382, 190, 30, '#b5502f');
  ellipse(c, 280, 382, 156, 23, v.has('rug') ? '#1f9e93' : '#e8a13c');
  ellipse(c, 280, 382, 118, 16, '#b5502f');
  ellipse(c, 280, 382, 76, 10, '#f3dfba');
  // window with night sky (difference: the cat silhouette leaves)
  rr(c, 52, 44, 150, 168, 10, '#7a5230');
  rr(c, 62, 54, 130, 148, 6, '#1d2a5e');
  const r2 = rng(17);
  for (let i = 0; i < 34; i++) circ(c, 66 + r2() * 122, 58 + r2() * 130, 1.5, 'rgba(255,246,220,.9)');
  circ(c, 160, 88, 17, '#ffe9b0');
  circ(c, 152, 82, 14, '#1d2a5e');
  line(c, 127, 54, 127, 202, '#7a5230', 7);
  line(c, 62, 128, 192, 128, '#7a5230', 7);
  rect(c, 44, 208, 166, 12, '#8a5a30');
  // curtains
  c.beginPath(); c.moveTo(52, 44); c.quadraticCurveTo(84, 120, 66, 206); c.lineTo(44, 206); c.lineTo(44, 44);
  c.closePath(); c.fillStyle = '#c0392b'; c.fill();
  c.beginPath(); c.moveTo(202, 44); c.quadraticCurveTo(170, 120, 188, 206); c.lineTo(210, 206); c.lineTo(210, 44);
  c.closePath(); c.fillStyle = '#c0392b'; c.fill();
  if (!v.has('windowcat')) cat(c, 104, 196, 1.05, '#14101f');
  // plant on the sill
  tri(c, 160, 208, 188, 208, 182, 186, '#b5502f');
  flower(c, 168, 192, 0.85, '#ff6b81');
  flower(c, 182, 196, 0.7, '#ffc94d');
  // wall picture (difference: sun becomes moon)
  rr(c, 238, 52, 74, 60, 6, '#7a5230');
  rr(c, 245, 59, 60, 46, 3, '#a8dcf0');
  tri(c, 245, 105, 272, 78, 292, 105, '#5e8f7b');
  tri(c, 272, 105, 292, 84, 305, 105, '#47755f');
  if (v.has('picture')) {
    circ(c, 262, 74, 9, '#ffe9b0'); circ(c, 258, 71, 7.5, '#a8dcf0');
  } else {
    glow(c, 262, 74, 20, 'rgba(255,214,110,.6)');
    circ(c, 262, 74, 9, '#ffd166');
  }
  // shelves with jars (difference: a jar is taken down)
  const shelf = (y) => { rect(c, 336, y, 128, 8, '#8a5a30'); rect(c, 344, y + 8, 8, 14, '#6e4525'); rect(c, 448, y + 8, 8, 14, '#6e4525'); };
  shelf(132); shelf(196);
  const jar = (x, y, col, h = 34) => { rr(c, x, y - h, 24, h, 5, col); rect(c, x + 3, y - h - 7, 18, 8, '#5d3d22'); };
  jar(344, 132, '#e63b4e'); jar(376, 132, '#ffc94d');
  if (!v.has('jar')) jar(408, 132, '#39d0c4');
  jar(436, 132, '#b388ff', 28);
  jar(348, 196, '#7be495', 30); jar(380, 196, '#ff9e57'); jar(412, 196, '#ff6b81', 30);
  // plates
  circ(c, 452, 178, 17, '#f6ead2'); circ(c, 452, 178, 11, '#dfe7f2');
  // clock (difference: the time)
  circ(c, 512, 76, 30, '#7a5230');
  circ(c, 512, 76, 25, '#fff7e6');
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    circ(c, 512 + Math.cos(a) * 20, 76 + Math.sin(a) * 20, 1.8, '#7a5230');
  }
  const hourA = v.has('clock') ? -Math.PI / 2 + 5.2 : -Math.PI / 2 + 1.05;
  const minA = v.has('clock') ? -Math.PI / 2 + 2.6 : -Math.PI / 2 + 3.6;
  line(c, 512, 76, 512 + Math.cos(hourA) * 13, 76 + Math.sin(hourA) * 13, '#3a2a1a', 4);
  line(c, 512, 76, 512 + Math.cos(minA) * 19, 76 + Math.sin(minA) * 19, '#3a2a1a', 3);
  circ(c, 512, 76, 3.4, '#c0392b');
  // hanging plant (difference: its flower)
  line(c, 516, 118, 516, 140, '#6e4525', 2.5);
  tri(c, 498, 168, 534, 168, 526, 140, '#1f9e93');
  for (let i = 0; i < 6; i++) {
    const a = -0.4 - i * 0.42;
    ellipse(c, 516 + Math.cos(a) * 20, 142 + Math.sin(a) * 12, 12, 5.5, i % 2 ? '#2fa36b' : '#39c47e', a);
  }
  if (!v.has('hangplant')) flower(c, 492, 150, 0.9, '#ff6b81');
  // counter + cabinets
  rect(c, 36, 262, 330, 14, '#8a5a30');
  rect(c, 44, 276, 314, 84, '#5e8f7b');
  for (let i = 0; i < 3; i++) {
    rr(c, 56 + i * 104, 288, 90, 60, 6, '#54826c');
    circ(c, 128 + i * 104, 318, 4.5, '#ffd166');
  }
  // stove + kettle (difference: kettle colour)
  rect(c, 76, 246, 96, 16, '#33475b');
  circ(c, 100, 254, 13, '#1c2a3a'); circ(c, 146, 254, 13, '#1c2a3a');
  const kx = 146, ky = 246;
  c.beginPath();
  c.moveTo(kx - 24, ky); c.quadraticCurveTo(kx - 26, ky - 34, kx, ky - 38);
  c.quadraticCurveTo(kx + 26, ky - 34, kx + 24, ky); c.closePath();
  c.fillStyle = v.has('kettle') ? '#39d0c4' : '#e63b4e'; c.fill();
  tri(c, kx + 20, ky - 26, kx + 40, ky - 40, kx + 26, ky - 12, v.has('kettle') ? '#2aa79c' : '#c22f42');
  c.beginPath(); c.arc(kx, ky - 40, 15, Math.PI, 0);
  c.strokeStyle = '#33475b'; c.lineWidth = 4.5; c.stroke();
  circ(c, kx, ky - 42, 5, '#33475b');
  // steam curls
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 3; c.lineCap = 'round';
  for (const dx of [34, 44]) {
    c.beginPath();
    c.moveTo(kx + dx, ky - 46);
    c.quadraticCurveTo(kx + dx - 7, ky - 60, kx + dx + 2, ky - 72);
    c.stroke();
  }
  // fruit bowl (difference: an orange is eaten)
  ellipse(c, 292, 256, 42, 13, '#b5502f');
  ellipse(c, 292, 250, 42, 10, '#d4693f');
  circ(c, 268, 240, 13, '#e63b4e');
  circ(c, 292, 234, 13, '#7be495');
  if (!v.has('fruit')) circ(c, 316, 240, 13, '#ff9e57');
  line(c, 292, 222, 296, 214, '#5d3d22', 3);
  ellipse(c, 302, 216, 8, 4, '#2fa36b', 0.5);
  // mugs + cookbook
  rr(c, 196, 238, 20, 24, 4, '#39d0c4');
  c.beginPath(); c.arc(220, 250, 8, -1.2, 1.2); c.strokeStyle = '#39d0c4'; c.lineWidth = 4; c.stroke();
  rr(c, 330, 232, 30, 30, 3, '#8e44ad');
  rect(c, 330, 232, 6, 30, '#6c3483');
  star(c, 348, 247, 7, '#ffd166');
  // table + chair with the cat (difference: cat leaves the chair)
  ellipse(c, 452, 292, 78, 16, '#8a5a30');
  rect(c, 446, 292, 12, 66, '#6e4525');
  ellipse(c, 452, 362, 34, 8, '#6e4525');
  rr(c, 420, 258, 26, 22, 4, '#ffc94d');                       // teapot
  tri(c, 444, 264, 460, 256, 446, 274, '#e8a13c');
  circ(c, 433, 254, 5, '#33475b');
  ellipse(c, 486, 284, 16, 6, '#f6ead2');
  circ(c, 486, 278, 8, '#ff6b81');
  // chair
  rect(c, 372, 286, 10, 74, '#6e4525');
  rect(c, 366, 286, 54, 10, '#8a5a30');
  rect(c, 366, 330, 54, 9, '#8a5a30');
  rect(c, 370, 339, 8, 26, '#6e4525'); rect(c, 408, 339, 8, 26, '#6e4525');
  rect(c, 372, 262, 10, 26, '#6e4525');
  if (!v.has('chaircat')) cat(c, 396, 322, 1.15, '#e8873a');
}

/* ------------------------------------------------------------------ */
/* Scene 5 — Garden Park                                               */
/* ------------------------------------------------------------------ */
function paintGarden(c, v) {
  sky(c, [[0, '#8fd8f2'], [0.55, '#cdeffd'], [1, '#eafbe7']]);
  glow(c, 70, 62, 84, 'rgba(255,224,130,.6)');
  circ(c, 70, 62, 30, '#ffd166');
  circ(c, 70, 62, 23, '#ffe3a3');
  const cloud = (x, y, s) => {
    ellipse(c, x, y, 44 * s, 15 * s, 'rgba(255,255,255,.95)');
    ellipse(c, x - 28 * s, y + 5 * s, 28 * s, 12 * s, 'rgba(255,255,255,.95)');
    ellipse(c, x + 30 * s, y + 5 * s, 30 * s, 12 * s, 'rgba(255,255,255,.95)');
    ellipse(c, x + 2 * s, y - 12 * s, 27 * s, 15 * s, 'rgba(255,255,255,.95)');
  };
  cloud(238, 56, 0.9);
  cloud(430, 96, 0.7);
  // kite (difference: the kite is gone)
  if (!v.has('kite')) {
    c.beginPath();
    c.moveTo(470, 42); c.lineTo(502, 78); c.lineTo(470, 122); c.lineTo(438, 78);
    c.closePath(); c.fillStyle = '#e63b4e'; c.fill();
    tri(c, 470, 42, 502, 78, 470, 78, '#ffc94d');
    tri(c, 470, 78, 438, 78, 470, 122, '#39d0c4');
    c.beginPath();
    c.moveTo(470, 122); c.quadraticCurveTo(448, 156, 472, 182);
    c.quadraticCurveTo(492, 202, 474, 226);
    c.strokeStyle = 'rgba(60,60,90,.65)'; c.lineWidth = 2; c.stroke();
    for (const [tx, ty] of [[458, 148], [472, 182], [484, 206]]) {
      tri(c, tx - 8, ty, tx + 8, ty, tx, ty + 10, '#ff6b81');
    }
  }
  gull(c, 330, 120, 0.9, '#4a7a99');
  gull(c, 140, 108, 0.75, '#4a7a99');
  // rolling hills + lawn
  c.beginPath();
  c.moveTo(0, 238); c.quadraticCurveTo(160, 196, 330, 230);
  c.quadraticCurveTo(470, 256, 560, 228); c.lineTo(560, 420); c.lineTo(0, 420);
  c.closePath(); c.fillStyle = '#7cc46a'; c.fill();
  c.beginPath();
  c.moveTo(0, 300); c.quadraticCurveTo(220, 268, 560, 306);
  c.lineTo(560, 420); c.lineTo(0, 420); c.closePath();
  c.fillStyle = '#5da653'; c.fill();
  const r = rng(61);
  for (let i = 0; i < 90; i++) {
    const x = r() * W, y = 252 + r() * 162;
    line(c, x, y, x + 2, y - 7 - r() * 6, 'rgba(38,110,52,.55)', 2);
  }
  // winding path
  c.beginPath();
  c.moveTo(246, 420); c.quadraticCurveTo(268, 352, 282, 316);
  c.lineTo(318, 316); c.quadraticCurveTo(322, 360, 348, 420); c.closePath();
  c.fillStyle = '#e8d9b0'; c.fill();
  // apple tree (difference: the apples vanish)
  tree(c, 94, 300, 1.12, '#3f9e4d');
  if (!v.has('apples')) {
    const r2 = rng(3);
    for (let i = 0; i < 11; i++) {
      const a = r2() * Math.PI * 2, d = 18 + r2() * 44;
      const ax = 94 + Math.cos(a) * d, ay = 196 + Math.sin(a) * d * 0.78;
      circ(c, ax, ay, 6.5, '#e63b4e');
      circ(c, ax - 2, ay - 2, 1.8, 'rgba(255,255,255,.7)');
    }
  }
  tree(c, 492, 292, 0.92, '#57b368');
  tree(c, 196, 262, 0.62, '#6fbf73');
  // fountain (difference: the star finial)
  const fx = 296, fy = 300;
  ellipse(c, fx, fy + 34, 86, 20, '#9db8c9');
  ellipse(c, fx, fy + 30, 78, 17, '#bfe3f2');
  ellipse(c, fx, fy + 29, 62, 12, '#7ec8e3');
  rect(c, fx - 9, fy - 38, 18, 70, '#9db8c9');
  ellipse(c, fx, fy - 34, 44, 12, '#bfe3f2');
  ellipse(c, fx, fy - 36, 36, 9, '#7ec8e3');
  rect(c, fx - 5, fy - 72, 10, 38, '#9db8c9');
  if (!v.has('fountain')) {
    glow(c, fx, fy - 84, 26, 'rgba(255,214,110,.55)');
    star(c, fx, fy - 84, 13, '#ffc94d');
  } else {
    circ(c, fx, fy - 80, 9, '#9db8c9');
  }
  c.strokeStyle = 'rgba(190,235,255,.9)'; c.lineWidth = 3.4; c.lineCap = 'round';
  for (const s of [-1, 1]) {
    c.beginPath();
    c.moveTo(fx, fy - 72);
    c.quadraticCurveTo(fx + s * 34, fy - 66, fx + s * 42, fy - 34);
    c.stroke();
    c.beginPath();
    c.moveTo(fx + s * 40, fy - 30);
    c.quadraticCurveTo(fx + s * 66, fy - 8, fx + s * 68, fy + 26);
    c.stroke();
  }
  for (const [dx, dy] of [[-58, 22], [-30, 30], [34, 28], [60, 20], [0, 34]]) {
    circ(c, fx + dx, fy + dy, 3, 'rgba(255,255,255,.85)');
  }
  // bench with a book (difference: the book is taken)
  const bx = 104, by = 348;
  rect(c, bx - 58, by - 34, 116, 10, '#8a5a30');
  rect(c, bx - 58, by - 16, 116, 10, '#8a5a30');
  rect(c, bx - 62, by + 8, 124, 11, '#a9743f');
  rect(c, bx - 54, by - 40, 9, 66, '#5d3d22');
  rect(c, bx + 45, by - 40, 9, 66, '#5d3d22');
  if (!v.has('book')) {
    rr(c, bx + 16, by - 4, 34, 13, 3, '#8e44ad');
    rect(c, bx + 16, by - 4, 34, 4, '#f6ead2');
    star(c, bx + 33, by + 3, 5, '#ffd166');
  }
  // picnic blanket + basket (difference: basket missing)
  c.beginPath();
  c.moveTo(392, 392); c.lineTo(516, 392); c.lineTo(536, 420); c.lineTo(374, 420);
  c.closePath(); c.fillStyle = '#e63b4e'; c.fill();
  for (let i = 0; i < 5; i++) line(c, 398 + i * 28, 392, 388 + i * 32, 420, 'rgba(255,255,255,.5)', 5);
  if (!v.has('basket')) {
    rr(c, 428, 362, 52, 34, 6, '#c98d4b');
    rect(c, 428, 374, 52, 6, '#a9743f');
    c.beginPath(); c.arc(454, 364, 20, Math.PI, 0);
    c.strokeStyle = '#a9743f'; c.lineWidth = 5; c.stroke();
    circ(c, 442, 360, 9, '#ff9e57');
    circ(c, 462, 358, 9, '#e63b4e');
  }
  ellipse(c, 506, 404, 17, 7, '#f6ead2');
  circ(c, 506, 398, 8, '#ffc94d');
  // lamp post (difference: lamp lit in daytime)
  rect(c, 524, 238, 7, 104, '#33475b');
  rr(c, 514, 208, 27, 34, 7, '#33475b');
  rr(c, 519, 213, 17, 24, 5, v.has('lamp') ? '#ffe9a8' : '#bfe3f2');
  if (v.has('lamp')) glow(c, 528, 225, 40, 'rgba(255,225,150,.65)');
  tri(c, 510, 208, 545, 208, 528, 192, '#33475b');
  // butterfly (difference: wing colour)
  const wx = 386, wy = 158;
  ellipse(c, wx - 13, wy - 7, 14, 9, v.has('butterfly') ? '#39d0c4' : '#ff6b81', -0.6);
  ellipse(c, wx + 13, wy - 7, 14, 9, v.has('butterfly') ? '#39d0c4' : '#ff6b81', 0.6);
  ellipse(c, wx - 10, wy + 8, 10, 7, v.has('butterfly') ? '#2aa79c' : '#e63b4e', 0.5);
  ellipse(c, wx + 10, wy + 8, 10, 7, v.has('butterfly') ? '#2aa79c' : '#e63b4e', -0.5);
  ellipse(c, wx, wy, 4, 13, '#3a2a4a');
  line(c, wx, wy - 12, wx - 9, wy - 24, '#3a2a4a', 2);
  line(c, wx, wy - 12, wx + 9, wy - 24, '#3a2a4a', 2);
  circ(c, wx - 10, wy - 25, 3, '#3a2a4a');
  circ(c, wx + 10, wy - 25, 3, '#3a2a4a');
  // flower beds (difference: tulip colour)
  const bed = (x0, y0, cols) => {
    ellipse(c, x0 + 52, y0 + 8, 62, 15, '#6e4a2a');
    cols.forEach((col, i) => flower(c, x0 + 6 + i * 17, y0 + 6 - (i % 2) * 4, 1.0, col));
  };
  bed(18, 388, ['#ff6b81', '#ffc94d', '#b388ff', '#ff9e57', '#ff6b81', '#ffc94d']);
  bed(392, 330, v.has('tulips')
    ? ['#39d0c4', '#39d0c4', '#39d0c4', '#39d0c4', '#39d0c4', '#39d0c4']
    : ['#e63b4e', '#e63b4e', '#e63b4e', '#e63b4e', '#e63b4e', '#e63b4e']);
  flower(c, 210, 356, 0.9, '#ff6b81');
  flower(c, 238, 372, 0.8, '#ffc94d');
  flower(c, 356, 368, 0.9, '#b388ff');
  // pond with a duck (difference: duck paddles away)
  ellipse(c, 150, 402, 104, 20, '#7ec8e3');
  ellipse(c, 150, 400, 88, 15, '#a8dcf0');
  if (!v.has('duck')) {
    ellipse(c, 176, 394, 19, 11, '#ffd94d');
    circ(c, 192, 384, 9, '#ffd94d');
    tri(c, 199, 384, 212, 388, 199, 391, '#ff9e57');
    circ(c, 194, 382, 1.9, '#3a2a1a');
    ellipse(c, 170, 392, 10, 6, '#f0c93c', -0.3);
  }
  ellipse(c, 104, 404, 14, 5, '#57b368');
  flower(c, 104, 410, 0.75, '#ff9ecb');
}

export const PAINTERS = {
  market: paintNightMarket,
  harbor: paintHarbor,
  space: paintSpace,
  kitchen: paintKitchen,
  garden: paintGarden,
};
