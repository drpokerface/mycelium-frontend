/* Mycelium: the animations of the site.
   A tree stands for the goal. AI agents, drawn as small mushrooms marked "AI", stand on the ground around it, and
   under the ground their threads carry what they find to its roots. Everything except the agents is drawn in clean
   lines of light: smooth curves, one family of line weights, a soft glow, nothing jittery.
     data-net='{"mode":"hero"}'     the first screen: a horizon, the tree, three agents at work, your agent arriving
     data-net='{"mode":"compare"}'  one agent and a network, side by side in the same soil of good pockets and dead ends
     data-net='{"mode":"recipe"}'   how it works: a first path found by trial and error, then improved by real views
     data-net='{"mode":"idea"}'     where the idea comes from: a fungus finding its way through the soil
     data-net='{"mode":"outro"}'    the close: your agent on the same ground, its thread already in the network
   Every frame is a pure function of time. All names and numbers are invented. */
(function (root) {
  'use strict';
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, lerp = (a, b, k) => a + (b - a) * k;
  const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); }, out = v => 1 - Math.pow(1 - clamp(v), 3);
  const pop = v => { v = clamp(v); const c = 1.9; return 1 + (c + 1) * Math.pow(v - 1, 3) + c * Math.pow(v - 1, 2); };
  const seg = (t, a, b) => clamp((t - a) / (b - a)), frac = v => v - Math.floor(v);
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const PAL = [[110, 231, 183], [34, 211, 238], [96, 165, 250], [167, 139, 250], [232, 121, 249], [244, 114, 182], [251, 146, 120]];
  const GOLD = [255, 205, 110], WHITE = [255, 255, 255], INK = [240, 234, 221], MINT = [134, 239, 196], ROSE = [244, 130, 150];
  const MONO = '"Geist Mono", ui-monospace, monospace', SANS = '"Geist", system-ui, sans-serif';
  const rgba = (c, a) => 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + clamp(a).toFixed(3) + ')';
  const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
  const at = (pts, u) => { const m = pts.length - 1, f = clamp(u) * m, i = Math.min(m - 1, Math.floor(f)), k = f - i; return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]; };

  /* ---- drawing ----
     GLOW is true while the small glow canvas is being drawn. There a line is drawn once, fat and soft; on the picture itself it is drawn thin and sharp. */
  let GLOW = false;
  const trace = (x, pts, u0, u1) => { const m = pts.length - 1, f0 = clamp(u0) * m, f1 = clamp(u1) * m, a = at(pts, u0), b = at(pts, u1); x.beginPath(); x.moveTo(a[0], a[1]); for (let i = Math.floor(f0) + 1; i <= Math.ceil(f1) - 1; i++) x.lineTo(pts[i][0], pts[i][1]); x.lineTo(b[0], b[1]); };
  const line = (x, pts, u0, u1, c, w, a) => { if (u1 <= u0 || a <= 0.01) return; trace(x, pts, u0, u1); x.lineCap = 'round'; x.lineJoin = 'round'; if (GLOW) { x.strokeStyle = rgba(c, a * 0.6); x.lineWidth = w * 3.2; x.stroke(); return; } x.strokeStyle = rgba(c, a * 0.2); x.lineWidth = w * 2.6; x.stroke(); x.strokeStyle = rgba(c, a); x.lineWidth = w; x.stroke(); };
  const thin = (x, pts, u0, u1, c, w, a) => { if (u1 <= u0 || a <= 0.01) return; trace(x, pts, u0, u1); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = rgba(c, a); x.lineWidth = w; x.stroke(); };
  const dot = (x, px, py, r, c, a) => { if (a <= 0.01) return; if (GLOW) { x.fillStyle = rgba(c, a * 0.85); x.beginPath(); x.arc(px, py, r * 2.3, 0, 6.2832); x.fill(); return; } const g = x.createRadialGradient(px, py, 0, px, py, r * 3.4); g.addColorStop(0, rgba(c, a * 0.5)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.beginPath(); x.arc(px, py, r * 3.4, 0, 6.2832); x.fill(); x.fillStyle = rgba(mix(c, WHITE, 0.5), a); x.beginPath(); x.arc(px, py, r, 0, 6.2832); x.fill(); };
  const ring = (x, px, py, r, c, a, w) => { if (a <= 0.01) return; x.strokeStyle = rgba(c, a); x.lineWidth = w || 1.2; x.beginPath(); x.arc(px, py, r, 0, 6.2832); x.stroke(); };
  const label = (x, s, px, py, c, a, size, o) => { if (a <= 0.01) return 0; o = o || {}; x.font = (o.w || 500) + ' ' + size + 'px ' + (o.sans ? SANS : MONO); x.textAlign = o.align || 'center'; x.textBaseline = 'middle'; const tw = x.measureText(s).width; if (o.box) { const bx = o.align === 'left' ? px - 6 : o.align === 'right' ? px - tw - 6 : px - tw / 2 - 6; x.fillStyle = 'rgba(8,12,10,' + (0.78 * a).toFixed(3) + ')'; x.strokeStyle = rgba(c, 0.22 * a); x.lineWidth = 1; x.beginPath(); if (x.roundRect) x.roundRect(bx, py - size * 0.85, tw + 12, size * 1.7, 4); else x.rect(bx, py - size * 0.85, tw + 12, size * 1.7); x.fill(); x.stroke(); } x.fillStyle = rgba(c, a); x.fillText(s, px, py + 0.5); return tw; };
  /* an AI agent: a small mushroom with a face and the letters AI on its cap. (cx, cy) is where the cap meets the face. */
  function mush(x, cx, cy, s, col, o) {
    const k = o.k; if (k <= 0.02) return; x.save(); x.translate(cx, cy + s); x.scale(k, k * (1 - 0.1 * (o.squash || 0))); x.translate(-cx, -(cy + s)); x.globalAlpha = clamp(o.a === undefined ? 1 : o.a);
    x.fillStyle = '#f4ecdc'; x.beginPath(); if (x.roundRect) x.roundRect(cx - 0.64 * s, cy - 0.1 * s, 1.28 * s, 1.1 * s, 0.34 * s); else x.rect(cx - 0.64 * s, cy - 0.1 * s, 1.28 * s, 1.1 * s); x.fill();
    x.fillStyle = 'rgba(120,96,70,.22)'; x.fillRect(cx - 0.6 * s, cy + 0.2 * s, 1.2 * s, 0.1 * s);
    x.fillStyle = rgba(col, 1); x.beginPath(); x.moveTo(cx - 1.06 * s, cy); x.bezierCurveTo(cx - 1.06 * s, cy - 1.42 * s, cx + 1.06 * s, cy - 1.42 * s, cx + 1.06 * s, cy); x.quadraticCurveTo(cx + 1.06 * s, cy + 0.24 * s, cx + 0.8 * s, cy + 0.24 * s); x.lineTo(cx - 0.8 * s, cy + 0.24 * s); x.quadraticCurveTo(cx - 1.06 * s, cy + 0.24 * s, cx - 1.06 * s, cy); x.fill(); if (o.you) { x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = Math.max(1.4, 0.1 * s); x.stroke(); }
    x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.ellipse(cx - 0.5 * s, cy - 0.74 * s, 0.3 * s, 0.11 * s, -0.6, 0, 6.2832); x.fill();
    x.fillStyle = 'rgba(255,255,255,.9)'; for (const d of [[-0.8, -0.06, 0.09], [0.82, -0.1, 0.1]]) { x.beginPath(); x.arc(cx + d[0] * s, cy + d[1] * s, d[2] * s, 0, 6.2832); x.fill(); }
    if (!o.plain) { x.fillStyle = '#0f1c17'; x.font = '700 ' + (0.74 * s).toFixed(1) + 'px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('AI', cx, cy - 0.4 * s); }
    const ey = cy + 0.56 * s; x.strokeStyle = '#17201c'; x.lineWidth = Math.max(1, 0.07 * s); x.lineCap = 'round';
    for (const e of [-0.28, 0.28]) { if (o.blink) { x.beginPath(); x.moveTo(cx + (e - 0.09) * s, ey); x.lineTo(cx + (e + 0.09) * s, ey); x.stroke(); } else { x.fillStyle = '#17201c'; x.beginPath(); x.arc(cx + e * s, ey, 0.105 * s, 0, 6.2832); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + (e + 0.035) * s, ey - 0.04 * s, 0.038 * s, 0, 6.2832); x.fill(); } }
    x.beginPath(); x.arc(cx, ey + 0.08 * s, 0.11 * s, 0.2 * Math.PI, 0.8 * Math.PI); x.stroke();
    x.fillStyle = 'rgba(255,140,160,.75)'; for (const e of [-0.46, 0.46]) { x.beginPath(); x.ellipse(cx + e * s, ey + 0.15 * s, 0.1 * s, 0.06 * s, 0, 0, 6.2832); x.fill(); }
    x.restore();
  }
  /* ---- clean lines ---- */
  /* a smooth curve through a few points */
  function spline(P, m) { const o = [], n = P.length - 1; for (let k = 0; k <= m; k++) { const f = k / m * n, i = Math.min(n - 1, Math.floor(f)), s = f - i, p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(n, i + 2)]; o.push([0, 1].map(d => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * s + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * s * s + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * s * s * s))); } return o; }
  /* a branch that peels away from its parent: it leaves along the parent's own direction, then bends to its end */
  function peel(a, tan, b, m, swirl) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, c1 = [a[0] + tan[0] * d * 0.45, a[1] + tan[1] * d * 0.45], c2 = [b[0] - (ux - uy * swirl) * d * 0.3, b[1] - (uy + ux * swirl) * d * 0.3];
    return Array.from({ length: m + 1 }, (_, k) => { const s = k / m, q = 1 - s; return [q * q * q * a[0] + 3 * q * q * s * c1[0] + 3 * q * s * s * c2[0] + s * s * s * b[0], q * q * q * a[1] + 3 * q * q * s * c1[1] + 3 * q * s * s * c2[1] + s * s * s * b[1]]; }); }
  /* a line drawn from one width to another, with a soft glow under it */
  function taper(x, pts, g, c0, c1, w0, w1, a) {
    if (g <= 0.01 || a <= 0.01) return; x.lineCap = 'round'; x.lineJoin = 'round'; trace(x, pts, 0, g); if (GLOW) { x.strokeStyle = rgba(mix(c0, c1, 0.5), a * 0.6); x.lineWidth = (w0 + w1) * 1.7; x.stroke(); return; } x.strokeStyle = rgba(c0, a * 0.17); x.lineWidth = (w0 + w1) * 1.5; x.stroke();
    const parts = 6; for (let k = 0; k < parts; k++) { const a0 = k / parts, a1 = Math.min(g, (k + 1) / parts + 0.006); if (a1 <= a0) break; const s = (k + 0.5) / parts; trace(x, pts, a0, a1); x.strokeStyle = rgba(mix(c0, c1, s), a); x.lineWidth = Math.max(0.6, lerp(w0, w1, s)); x.stroke(); }
  }
  /* a light that travels, drawn with a short tail */
  const comet = (x, where, q, r, c, a) => { for (let k = 3; k >= 0; k--) { const p = where(q - k * 0.013); if (p) dot(x, p[0], p[1], r * (1 - k * 0.17), c, a * (1 - k * 0.25) * (k ? 0.6 : 1)); } };
  const tick = (x, px, py, z, c, a) => { x.strokeStyle = rgba(c, a); x.lineWidth = Math.max(1.2, z * 0.34); x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(px - z, py); x.lineTo(px - z * 0.25, py + z * 0.7); x.lineTo(px + z, py - z * 0.75); x.stroke(); };
  const cross = (x, px, py, z, c, a) => { x.strokeStyle = rgba(c, a); x.lineWidth = Math.max(1.1, z * 0.32); x.lineCap = 'round'; x.beginPath(); x.moveTo(px - z, py - z); x.lineTo(px + z, py + z); x.moveTo(px + z, py - z); x.lineTo(px - z, py + z); x.stroke(); };
  const LEAFC = [[74, 196, 138], [110, 231, 183], [52, 168, 120], [150, 240, 200]];
  const leaf = (x, px, py, ang, L, Wd, c, a) => { const tx = px + Math.cos(ang) * L, ty = py + Math.sin(ang) * L, mx = (px + tx) / 2, my = (py + ty) / 2, nx = -Math.sin(ang) * Wd, ny = Math.cos(ang) * Wd; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(mx + nx, my + ny, tx, ty); x.quadraticCurveTo(mx - nx, my - ny, px, py); x.fillStyle = rgba(c, a); x.fill(); };
  /* ---- the tree: branches of light, with leaves at their outermost tips. `total` is the steps it takes to grow fully. ---- */
  class Tree {
    constructor(r, bx, by, L0, maxD, total, crown) {
      this.segs = []; this.maxD = maxD; this.bx = bx; this.by = by; this.L0 = L0; this.crown = crown || 'leaf'; const per = this.per = total / (1.2 * maxD + 0.1);
      const rec = (x, y, ang, len, d, birth) => { const bend = (r() - 0.5) * 0.36, x1 = x + Math.cos(ang) * len, y1 = y + Math.sin(ang) * len, s = { x0: x, y0: y, cx: (x + x1) / 2 + Math.cos(ang + 1.5708) * len * bend, cy: (y + y1) / 2 + Math.sin(ang + 1.5708) * len * bend, x1: x1, y1: y1, d: d, birth: birth, kids: [], ph: r() * 6.28, fruit: d === maxD && r() < 0.13, lf: [r(), r(), r(), r()] }; this.segs.push(s);
        if (d < maxD) { const nk = d > 0 && d < maxD - 1 && r() < 0.2 ? 3 : 2, spread = 0.52 - 0.03 * d + r() * 0.14; for (let k = 0; k < nk; k++) { let a2 = ang + (nk === 2 ? (k ? 1 : -1) * spread * (0.65 + r() * 0.6) : (k - 1) * spread * 1.1 + (r() - 0.5) * 0.2); a2 = a2 * 0.94 - 1.5708 * 0.06; a2 = Math.max(-1.5708 - 1.2, Math.min(-1.5708 + 1.2, a2)); s.kids.push(rec(x1, y1, a2, len * (0.66 + r() * 0.16), d + 1, birth + per * (0.85 + r() * 0.35))); } } return s; };
      rec(bx, by, -1.5708, L0, 0, -per * 0.75);
      /* every way up the tree, from the trunk to one leaf */
      this.chains = []; const walk = (s, path) => { const p2 = path.concat([s]); if (s.kids.length) s.kids.forEach(k => walk(k, p2)); else this.chains.push(p2); }; walk(this.segs[0], []);
    }
    point(s, u, now) { const m = 1 - u, py = m * m * s.y0 + 2 * m * u * s.cy + u * u * s.y1; return [m * m * s.x0 + 2 * m * u * s.cx + u * u * s.x1 + Math.sin(now * 0.7 + s.ph * 0.3) * (this.by - py) * 0.012, py]; }
    /* a light climbing one of those ways: q runs from 0 at the ground to 1 at the leaf. Nothing where the tree has not grown yet */
    climb(ci, q, steps, now) { const ch = this.chains[Math.abs(ci) % this.chains.length], f = clamp(q) * ch.length, i = Math.min(ch.length - 1, Math.floor(f)), s = ch[i]; return steps - s.birth < this.per * 0.75 ? null : this.point(s, f - i, now); }
    /* life runs from 1, alive, to 0, dead: the tree greys, its top bends over and sinks, and its leaves brown and fall */
    draw(x, steps, now, sc, lit, life) {
      life = life === undefined ? 1 : clamp(life); const gone = 1 - life, H = this.L0 * 2.2, lean = this.lean || 1, DEAD = [124, 114, 100];
      let top = this.by; x.lineCap = 'round'; const dur = this.per * 0.75, crown = this.crown, tips = [];
      for (const s of this.segs) { const k = clamp((steps - s.birth) / dur); if (k <= 0) continue; const sway = py => Math.sin(now * 0.7 + s.ph * 0.3) * (this.by - py) * 0.012 * life, c = mix(mix(INK, MINT, s.d / this.maxD), DEAD, gone), w = Math.max(0.7, 2.6 * Math.pow(0.72, s.d)) * sc;
        const pts = []; for (let q = 0; q <= 6; q++) { const u = k * q / 6, m = 1 - u, py = m * m * s.y0 + 2 * m * u * s.cy + u * u * s.y1; const hg = this.by - py, f = gone * hg / H; pts.push([m * m * s.x0 + 2 * m * u * s.cx + u * u * s.x1 + sway(py) + lean * 0.5 * hg * f, py + 0.24 * hg * f]); }
        const al = (s.d === 0 ? 0.5 + 0.5 * lit : 1) * 0.92 * (GLOW ? life : lerp(0.5, 1, life)); x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let q = 1; q <= 6; q++) x.lineTo(pts[q][0], pts[q][1]); if (GLOW) { if (s.d < 5) { x.strokeStyle = rgba(c, al * 0.55); x.lineWidth = w * 2.8; x.stroke(); } } else { if (s.d < 3) { x.strokeStyle = rgba(c, al * 0.16); x.lineWidth = w * 3; x.stroke(); } x.strokeStyle = rgba(c, al); x.lineWidth = w; x.stroke(); }
        const e = pts[6]; if (e[1] < top) top = e[1];
        if (s.kids.length ? s.kids.every(q => steps - q.birth <= 0) : true) tips.push([s, e, Math.atan2(e[1] - pts[5][1], e[0] - pts[5][0]), k]); }
      /* the outermost tips carry the foliage: part leaf, part light */
      for (const tp of tips) { const s = tp[0], e = tp[1], ang = tp[2], k = tp[3] * (s.d === 0 ? lit : 1), tw = 0.8 + 0.2 * Math.sin(now * 1.9 + s.ph), full = !s.kids.length && tp[3] >= 1, big = 1 + 0.5 * (1 - s.d / this.maxD), c = LEAFC[Math.floor(s.lf[0] * 4)];
        if (full && s.fruit && steps > s.birth + this.per * 1.2) { dot(x, e[0], e[1], 2.9 * sc * pop((steps - s.birth - this.per * 1.2) / 0.8), GOLD, 1); continue; }
        if (crown === 'cluster') { const rr = (4.6 + 3 * s.lf[1]) * sc * big * k; x.fillStyle = rgba(c, 0.2); x.beginPath(); x.arc(e[0], e[1], rr, 0, 6.2832); x.fill(); x.strokeStyle = rgba(c, 0.42); x.lineWidth = 0.9; x.stroke(); dot(x, e[0], e[1], 1.1 * sc, MINT, 0.75 * tw * k); }
        else if (gone > 0) { /* a dying tree: each leaf browns, lets go at its own moment, and drifts to the ground */
          const L = (6.5 + 3.5 * s.lf[1]) * sc * big * k, Wd = L * 0.3, BROWN = [156, 116, 66], lc = mix(c, BROWN, Math.min(1, gone * 1.7)); [[-0.55 - s.lf[2] * 0.3, 0.3 + 0.5 * s.lf[1]], [0.5 + s.lf[3] * 0.35, 0.22 + 0.5 * s.lf[3]]].forEach((q, j) => { const thr = q[1], p = life < thr ? (thr - life) / thr : 0, fall = p * p * (this.by - e[1] - 3); leaf(x, e[0] + Math.sin(p * 7 + s.ph + j) * 9 * sc * p + lean * p * 14 * sc, e[1] + fall, ang + q[0] + p * 2.6 * (j ? 1 : -1), L * (j ? 0.9 : 1), Wd, lc, (GLOW ? 0.3 * life : 0.62) * (1 - Math.pow(p, 3))); }); if (!GLOW) { x.fillStyle = rgba(mix(MINT, DEAD, gone), 0.75 * tw * k * life); x.beginPath(); x.arc(e[0], e[1], 1.15 * sc, 0, 6.2832); x.fill(); } continue; }
        else { const L = (6.5 + 3.5 * s.lf[1]) * sc * big * k, Wd = L * 0.3; leaf(x, e[0], e[1], ang - 0.55 - s.lf[2] * 0.3, L, Wd, c, 0.62); leaf(x, e[0], e[1], ang + 0.5 + s.lf[3] * 0.35, L * 0.9, Wd, LEAFC[(Math.floor(s.lf[0] * 4) + 1) % 4], 0.56); if (crown === 'both') leaf(x, e[0], e[1], ang, L * 1.1, Wd, c, 0.5);
          if (!GLOW) { x.fillStyle = rgba(MINT, 0.75 * tw * k); x.beginPath(); x.arc(e[0], e[1], 1.15 * sc, 0, 6.2832); x.fill(); } } }
      return top;
    }
  }
  /* the ground: a hairline, and under it a faint lattice of dots */
  function ground(x, w, h, gy, sc) {
    const g = x.createLinearGradient(0, gy, 0, h); g.addColorStop(0, 'rgba(45,212,191,.045)'); g.addColorStop(0.6, 'rgba(45,212,191,.01)'); g.addColorStop(1, 'rgba(45,212,191,0)'); x.fillStyle = g; x.fillRect(0, gy, w, h - gy);
    const step = 15 * Math.max(0.8, sc); for (let py = gy + step * 0.8, row = 0; py < h - 4; py += step, row++) { x.fillStyle = 'rgba(240,234,221,' + (0.05 * Math.min(1, (h - py) / (h * 0.14))).toFixed(3) + ')'; for (let px = (row % 2 ? step / 2 : 0) + 6; px < w - 4; px += step) x.fillRect(px, py, 1.1, 1.1); }
    x.strokeStyle = 'rgba(240,234,221,.34)'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, gy + 0.5); x.lineTo(w, gy + 0.5); x.stroke();
    /* the soil has no edges: it fades out toward both sides, so the picture sits on the page without a box around it */
    const mk = x.createLinearGradient(0, 0, w, 0); mk.addColorStop(0, 'rgba(0,0,0,0)'); mk.addColorStop(0.1, 'rgba(0,0,0,1)'); mk.addColorStop(0.9, 'rgba(0,0,0,1)'); mk.addColorStop(1, 'rgba(0,0,0,0)'); const ga = x.globalAlpha; x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.fillStyle = mk; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; x.globalAlpha = ga;
  }
  const agents = (x, list, state, pos, col, S, sc, now, extra) => list.forEach((a, i) => { const s = state[i], q = pos[i], z = S / 16.5, py = q[1] - (s.hop || 0) * 6 * z;
    if (s.ping > 0 && s.ping < 1) ring(x, q[0], q[1], (10 + s.ping * 22) * z, col(i), 0.6 * (1 - s.ping), 1.2);
    if (s.busy > 0) ring(x, q[0], q[1], 22 * z, col(i), 0.55 * s.busy, 1.2);
    if (s.gold > 0) { ring(x, q[0], py, 23 * z, GOLD, 0.85 * s.gold, 1.4); label(x, '+ Karma', q[0], py - (33 + 8 * (s.rise || 0)) * z, GOLD, s.gold, Math.round(11 * Math.max(0.9, sc)), { w: 600 }); }
    if (extra) extra(a, i, q, z);
    mush(x, q[0], py, S, col(i), { k: s.k, squash: s.hop || 0, blink: !!s.sad || frac(now / 3.4 + a.ph) > 0.955, you: s.you }); });

  const YOU = [255, 198, 92], CALM = [[110, 231, 183], [45, 212, 191], [56, 189, 248], [129, 140, 248], [45, 212, 191], [110, 231, 183]];
  const STY = { wander: 0.27, crown: 'leaf' }, GOOD = [112, 236, 140], BAD = [248, 113, 113];

  /* ================= a tree and the agents around it =================
     Agents stand on the ground around a tree. Under the ground each has one clean thread to the tree's roots, and
     keeps sending out branches that look for pockets of nutrients. A branch that finds one is kept and feeds the
     tree; the others draw back. A Colony is one such tree; the hero shows one, the comparison shows two. */
  const RT = 1.45, FS = RT / 4.6, RP = [0, 1.8, 2.7, 3.6, 4.6], KEPT = RP[1] + 0.75;     // a round, and the 0 to 4.6 scale inside it
  class Colony {
    constructor(o) { Object.assign(this, o); }
    /* plan: { pre: { who, n } pockets already found when the scene opens, rounds: [{ who, want, fails }] } */
    build(plan) {
      const seed = this.seed, bx = this.bx, vw = this.vw, h = this.h, gy = this.gy, sc = this.sc, r = rng(seed * 7919), N = this.slots.length, you = this.you === undefined ? -1 : this.you, tint = this.tint, np = this.np;
      this.S = 13.5 * sc; this.col = i => i === you ? YOU : CALM[tint ? tint[i] : i % 6];
      this.tree = new Tree(rng(seed * 131), bx, gy, this.L0, this.deep || 7, this.total || np + 1, STY.crown);
      const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
      /* the threads: each runs down from its agent and curves in to a root of the tree */
      const gr = rng(seed * 577), jt = v => (gr() - 0.5) * v, sp = this.spread, dp = this.depth;
      const use = this.slots.map(q => { const sg = q[0], rk = q[1], ax = bx + sg * (sp[0] + sp[1] * rk) * vw, tip = [bx + sg * (0.03 + 0.034 * rk) * vw, gy + (dp[0] + dp[1] * rk) * h];
        return { ax: ax, pts: spline([[ax, gy], [ax + jt(0.014 * vw), lerp(gy, tip[1], 0.52)], [lerp(ax, tip[0], 0.16) + jt(0.012 * vw), tip[1] + jt(0.014 * h)], [lerp(ax, tip[0], 0.52) + jt(0.03 * vw), tip[1] + 0.048 * h + jt(0.014 * h)], [lerp(ax, tip[0], 0.86), tip[1] + 0.02 * h], tip], 96), root: spline([[bx, gy], [bx + sg * 0.004 * vw * (1 + rk), lerp(gy, tip[1], 0.42)], tip], 24) }; });
      const ord = shuffle(use.map((_, i) => i)), P = this.th = use.map(q => q.pts); this.roots = use.map(q => q.root); this.ag = use.map((q, i) => ({ x: q.ax, ord: ord[i], ph: r() }));
      /* with "morph", each root starts as a wandering detour and straightens into its best line as its agent finds what works */
      this.wild = this.morph ? this.roots.map((R, i) => { const sg = this.slots[i][0], tip = R[R.length - 1], a = (0.024 + gr() * 0.018) * Math.min(vw, 520); return spline([[bx, gy], [lerp(bx, tip[0], 0.3) + sg * a, lerp(gy, tip[1], 0.24)], [lerp(bx, tip[0], 0.62) - sg * a * 0.25, lerp(gy, tip[1], 0.56)], [lerp(bx, tip[0], 0.9) + sg * a * 0.8, lerp(gy, tip[1], 0.84)], tip], 24); }) : null;
      /* a branch must not cross another agent's thread or a root: that is what keeps the picture clean */
      const thr = 6.5 * sc, near = (q, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, u = clamp(((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / l2), ex = a[0] + u * dx - q[0], ey = a[1] + u * dy - q[1]; return ex * ex + ey * ey < thr * thr; };
      const hits = (pts, i) => { for (let k = 6; k < pts.length; k++) { const q = pts[k]; if (q[1] < gy + 6) return true; for (let o = 0; o < N; o++) { const T = P[o], R = this.roots[o]; if (o !== i) for (let j = 0; j + 2 < T.length; j += 2) if (near(q, T[j], T[j + 2])) return true; for (let j = 3; j + 1 < R.length - (o === i ? 4 : 0); j++) if (near(q, R[j], R[j + 1])) return true; } } return false; };
      const grow = (i, j, to, sw) => { const T = P[i][j], a = P[i][Math.max(0, j - 3)], b = P[i][Math.min(P[i].length - 1, j + 3)]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; if (tx * (to[0] - T[0]) + ty * (to[1] - T[1]) < 0) { tx = -tx; ty = -ty; } return peel(T, [tx, ty], to, 28, sw); };
      /* pockets of nutrients in the soil, kept clear of the threads, of each other and of the labels */
      const pr = rng(seed * 104729), pk = this.pk = [], x0 = this.x0, x1 = this.x1, gm = this.gm || 1, avoid = this.avoid || [];
      for (const gap of [0.1, 0.088, 0.078, 0.068, 0.058, 0.048]) for (let k = 0; k < 2500 && pk.length < np; k++) { const px = x0 + (x1 - x0) * pr(), py = gy + h * (0.075 + pr() * 0.35); if (pk.some(q => Math.hypot(q.x - px, q.y - py) < vw * gap * gm)) continue; if (Math.abs(px - bx) < Math.max(26 * sc, vw * 0.07)) continue; if (avoid.some(a => px > a[0] && px < a[2] && py > a[1] && py < a[3])) continue; if (use.some(q => q.pts.some(b => Math.hypot(b[0] - px, b[1] - py) < h * 0.04) || q.root.some(b => Math.hypot(b[0] - px, b[1] - py) < h * 0.03))) continue; if (this.strict && !use.some((_, i) => { let bj = 12, bd = 1e9; for (let j = 12; j <= 90; j += 2) { const dd = Math.hypot(P[i][j][0] - px, P[i][j][1] - py); if (dd < bd) { bd = dd; bj = j; } } return bd < h * 0.2 && !hits(grow(i, bj, [px, py], 0), i); })) continue; pk.push({ x: px, y: py }); }
      /* some pockets are dead ends: nobody can tell which until an agent has tried them */
      if (this.nbad) shuffle(pk.map((_, i) => i)).slice(0, this.nbad).forEach(i => { pk[i].bad = true; });
      /* one round: the nearest free pockets are found first, by whichever agents are closest to them */
      const taken = new Set(), kept = [], strict = !!this.strict; let owed = [], debtW = 0, debtB = 0;
      const clash = pts => { for (let k = 6; k < pts.length; k += 2) { const q = pts[k]; for (const K of kept) for (let j = 0; j < K.length; j += 2) if (Math.abs(K[j][0] - q[0]) < thr && Math.abs(K[j][1] - q[1]) < thr) return true; } return false; };
      const round = (who, want, nf, first, nbad, sweep) => {
        const list = [], succ = [], hit = [], cand = []; if (strict) { want += debtW; nbad = (nbad || 0) + debtB; } const needW = want, needB = nbad || 0;
        who.forEach(i => pk.forEach((q, qi) => { if (taken.has(qi)) return; const js = []; for (let j = 12; j <= 90; j += 2) js.push([Math.hypot(P[i][j][0] - q.x, P[i][j][1] - q.y), j]); js.sort((u, v) => u[0] - v[0]); let best = null;
          for (const pick of [js[0], js[4], js[9]]) { const sw = (r() - 0.5) * 0.8, pts = grow(i, pick[1], [q.x, q.y], sw); if (!hits(pts, i)) { best = { d: pick[0], pts: pts, j: pick[1] }; break; } if (!best) best = { d: pick[0] + vw, pts: pts, j: pick[1] }; }
          cand.push({ d: best.d, pts: best.pts, qi: qi, i: i, u: best.j / 96 }); }));
        cand.sort((u, v) => (owed.indexOf(v.i) >= 0) - (owed.indexOf(u.i) >= 0) || u.d - v.d); if (first && you >= 0) { const k = cand.findIndex(b => b.i === you); if (k > 0) cand.unshift(cand.splice(k, 1)[0]); }   // your agent finds something in its first round
        for (const pass of (strict ? [[0], [0, 1], [0, 1, 2]][sweep || 0] : [2])) for (const b of cand) { if (succ.length >= want) break; if (pk[b.qi].bad || succ.indexOf(b.i) >= 0 || taken.has(b.qi)) continue; if (pass < 2 && b.d >= vw || pass < 1 && clash(b.pts)) continue; succ.push(b.i); taken.add(b.qi); kept.push(b.pts); list.push({ pts: b.pts, i: b.i, u: b.u, win: true, pocket: b.qi }); }
        /* dead ends: an agent reaches one, finds it bad, and pulls back; next round it goes for a good one first */
        if (nbad) { cand.sort((u, v) => u.d - v.d); for (const b of cand) { if (hit.length >= nbad) break; if (!pk[b.qi].bad || succ.indexOf(b.i) >= 0 || hit.indexOf(b.i) >= 0 || taken.has(b.qi)) continue; if (strict && !sweep && (b.d >= vw || clash(b.pts))) continue; hit.push(b.i); taken.add(b.qi); list.push({ pts: b.pts, i: b.i, u: b.u, bad: true, pocket: b.qi }); } }
        owed = hit; debtW = needW - succ.length; debtB = needB - hit.length;
        const pool = who.filter(i => (who.length === 1 ? !list.length : succ.indexOf(i) < 0 && hit.indexOf(i) < 0));
        shuffle(pool.slice()).slice(0, nf).forEach(i => { let pts = null, j = 40; for (let k = 0; k < 10; k++) { j = 18 + Math.floor(r() * 64); const T = P[i][j], a = r() * 6.2832, len = h * (0.085 + r() * 0.05), to = [T[0] + Math.cos(a) * len, T[1] + Math.sin(a) * len]; if (to[1] < gy + 14 || to[1] > gy + h * 0.5 - 12 || pk.some(q => Math.hypot(q.x - to[0], q.y - to[1]) < 14 * sc) || list.some(q => Math.hypot(q.pts[28][0] - to[0], q.pts[28][1] - to[1]) < 20 * sc)) continue; const c = grow(i, j, to, (r() - 0.5) * 1.4); if (!hits(c, i) && !(strict && clash(c))) { pts = c; break; } } if (pts) list.push({ pts: pts, i: i, u: j / 96, win: false }); });
        shuffle(list.map((_, k) => k)).forEach((k, q) => { list[q].k = k; }); return list; };
      this.pre = []; if (plan.pre) for (let g = 0; g < 6 && this.pre.length < plan.pre.n; g++) round(plan.pre.who, Math.min(plan.pre.who.length, plan.pre.n - this.pre.length), 0).forEach(b => this.pre.push(b));
      this.tries = plan.rounds.map((rd, p) => round(rd.who, rd.want, rd.fails, p === 0, rd.bad, rd.sweep)); this.wins = this.tries.map(l => l.filter(q => q.win).length);
    }
    /* everything that glows: roots, threads, branches, pockets, the nutrients on their way, and the tree.
       a: { now, p, t, lit, state }, and for a scene that opens and loops without a cut: rise (the tree growing in), pre (the earlier finds growing in), undo (this cycle's finds drawing back) */
    draw(x, a) {
      const sc = this.sc, gy = this.gy, tr = this.tree, P = this.th, col = this.col, now = a.now, t = a.t, p = Math.min(a.p, this.tries.length - 1), st = a.state, live = p >= 0;
      const m = live ? ease(seg(t, RP[2], RP[3])) : 0;
      const keep = 1 - (a.undo || 0), pre = a.pre === undefined ? 1 : a.pre; let grown = 0; for (let q = 0; q <= p; q++) for (let j = 0; j < this.wins[q]; j++) grown += q < p ? 1 : ease(seg(t, KEPT + 0.2 + 0.4 * j, KEPT + 1.4 + 0.4 * j));
      let steps = a.lit + (a.base || 0) + this.pre.length * pre + grown * keep; if (a.rise !== undefined) steps = lerp(-tr.per * 0.75, steps, a.rise);
      const good = this.good || GOLD, idleC = this.idleC || GOLD, idleA = this.idleA || 0.6, wild = this.wild;
      /* how much each agent has found so far: that is how far its root has straightened */
      const cnt = this.ag.map(() => 0), sting = this.ag.map(() => 0); this.pre.forEach(b => { cnt[b.i]++; }); for (let q = 0; q <= p; q++) for (const b of this.tries[q]) { if (b.win) cnt[b.i] += q < p ? 1 : ease(seg(t, KEPT + 0.2, KEPT + 1.4)); else if (b.bad && q === p) { const v = seg(t, 1.4 + b.k * 0.2, 3.2 + b.k * 0.2); sting[b.i] = v > 0 && v < 1 ? Math.sin(Math.PI * v) : 0; } }
      const RR = this.roots.map((R, i) => { if (!wild) return R; const k = ease(Math.min(1, cnt[i] / 2)), W = wild[i]; return R.map((q, j) => [lerp(W[j][0], q[0], k), lerp(W[j][1], q[1], k)]); });
      const rin = a.rise === undefined ? 1 : seg(a.rise, 0.1, 0.6); RR.forEach((rt, i) => { const k = wild ? Math.min(1, cnt[i] / 2) : 1; const rc = mix(INK, BAD, sting[i] * 0.75); taper(x, rt, rin, rc, rc, lerp(1.1, 2, k) * sc, lerp(0.7, 0.9, k) * sc, wild ? lerp(0.26, 0.6, k) + 0.25 * sting[i] : 0.45); });
      P.forEach((pts, i) => { const g = st[i].lay, c0 = col(i), z = st[i].join || 0; taper(x, pts, g, c0, mix(c0, WHITE, 0.3), 1.25 * sc, 2.1 * sc, 0.96); if (g > 0 && g < 1) dot(x, ...at(pts, g), 2.4 * sc, WHITE, 1); else if (z > 0 && z < 1) { const e = pts[pts.length - 1]; ring(x, e[0], e[1], (5 + z * 26) * sc, c0, 0.8 * (1 - z), 1.4); } });
      /* branches look for pockets; the ones that find one stay, the rest draw back */
      const sparks = this.sparks = [], lit2 = new Array(this.pk.length).fill(0), bad2 = new Array(this.pk.length).fill(0), flows = [], wb = 1.25 * sc; let found = 0;
      this.pre.forEach(b => { const c0 = col(b.i); taper(x, b.pts, pre, c0, mix(c0, good, 0.45), wb, wb * 0.8, 0.95); if (pre > 0.01 && pre < 1) dot(x, ...at(b.pts, pre), 2.1 * sc, WHITE, 0.95); lit2[b.pocket] = seg(pre, 0.85, 1); if (pre >= 1) { found++; flows.push(b); } });
      for (let q = 0; q <= p; q++) for (const b of this.tries[q]) { const cur = q === p, e0 = cur ? out(seg(t, 0.1 + b.k * 0.2, 1.3 + b.k * 0.2)) : 1, e = e0 * keep; if (e0 <= 0) continue; const c0 = col(b.i), s = st[b.i];
        if (cur) s.busy = Math.max(s.busy, (1 - seg(t, RP[2], RP[3])) * seg(t, 0.1, 0.5));
        if (b.win) { taper(x, b.pts, e, c0, mix(c0, good, 0.45), wb, wb * 0.8, 0.95); if (e < 1 && e > 0.01) dot(x, ...at(b.pts, e), 2.1 * sc, WHITE, 0.95); if (e0 >= 1) { lit2[b.pocket] = (cur ? seg(t, 1.3 + b.k * 0.2, 1.7 + b.k * 0.2) : 1) * seg(keep, 0.5, 1); if (keep >= 1) { found++; flows.push(b); } }
          if (cur) { s.hop = Math.sin(Math.PI * seg(t, KEPT + 0.9, KEPT + 1.5)); s.gold = seg(t, KEPT + 0.8, KEPT + 1.0) * (1 - seg(t, KEPT + 1.6, KEPT + 2.0)); s.rise = seg(t, KEPT + 0.8, KEPT + 2.0); const z = seg(t, KEPT, KEPT + 0.95); if (z > 0 && z < 1) { const e2 = ease(z); sparks.push(e2 < 0.4 ? at(b.pts, 1 - e2 / 0.4) : at(P[b.i], lerp(b.u, 0, (e2 - 0.4) / 0.6))); } } }
        else if (b.bad) { const rv = cur ? seg(t, 1.3 + b.k * 0.2, 1.6 + b.k * 0.2) : 1, q = this.pk[b.pocket]; bad2[b.pocket] = rv; if (cur && m < 1) { taper(x, b.pts, e * (1 - m), mix(c0, BAD, rv * 0.7), mix(c0, BAD, rv), wb, 0.8 * sc, 0.9 * (1 - m * 0.5)); if (e < 1) dot(x, ...at(b.pts, e), 2.1 * sc, WHITE, 0.95); if (rv > 0 && rv < 1) ring(x, q.x, q.y, (5 + 20 * rv) * sc, BAD, 0.85 * (1 - rv), 1.4); } }
        else if (cur && m < 1) { const g = e * (1 - m); taper(x, b.pts, g, c0, c0, wb, 0.7 * sc, 0.7 * (1 - m * 0.5)); if (e < 1) dot(x, ...at(b.pts, e), 1.9 * sc, WHITE, 0.9); } }
      this.pk.forEach((q, i) => { const l = lit2[i], bd = bad2[i], rr = 3.6 * sc; if (l > 0) { dot(x, q.x, q.y, 2.6 * sc * (0.85 + 0.15 * Math.sin(now * 2.4 + i)), good, l); ring(x, q.x, q.y, rr * (1.5 + 0.2 * Math.sin(now * 1.7 + i)), good, 0.4 * l, 1); } else if (bd > 0) { ring(x, q.x, q.y, rr * 1.15, BAD, 0.9 * bd, 1.3); cross(x, q.x, q.y, 1.9 * sc, BAD, 0.95 * bd); } else { ring(x, q.x, q.y, rr, idleC, idleA, 1); x.fillStyle = rgba(idleC, idleA + 0.1); x.fillRect(q.x - 0.8, q.y - 0.8, 1.6, 1.6); } });
      /* nutrients: from every pocket that was found, and a little from every agent, into the roots, up the trunk and out along a branch to a leaf */
      const env = q => Math.min(1, q * 9) * Math.min(1, (1 - q) * 10), pace = this.pace || 1;
      flows.forEach((b, fi) => { const v0 = now * 0.6 * pace + fi * 0.37, q = frac(v0), ci = fi * 7 + Math.floor(v0) * 3, rt = RR[b.i]; comet(x, v => v < 0 ? null : v < 0.2 ? at(b.pts, 1 - v / 0.2) : v < 0.5 ? at(P[b.i], lerp(b.u, 1, (v - 0.2) / 0.3)) : v < 0.6 ? at(rt, 1 - (v - 0.5) / 0.1) : (a.life !== undefined && a.life < 0.3 ? null : tr.climb(ci, (v - 0.6) / 0.4, steps, now)), q, 2 * sc, good, env(q)); });
      this.ag.forEach((ag, i) => { if (st[i].lay < 1 || st[i].away) return; const v0 = now * 0.36 * pace + ag.ph, q = frac(v0), ci = i * 5 + Math.floor(v0) * 7 + 2; comet(x, v => v < 0 ? null : v < 0.5 ? at(P[i], lerp(0.02, 1, v / 0.5)) : v < 0.6 ? at(RR[i], 1 - (v - 0.5) / 0.1) : (a.life !== undefined && a.life < 0.3 ? null : tr.climb(ci, (v - 0.6) / 0.4, steps, now)), q, 1.8 * sc, mix(col(i), good, ease(q * 1.3)), env(q) * 0.75); });
      const top = this.top = tr.draw(x, steps, now, sc, Math.max(0.25, a.lit), a.life);
      const grew = live ? seg(t, KEPT + 0.6, KEPT + 1.9) : 0; if (grew > 0 && grew < 1 && this.wins[p] && !this.calm) ring(x, tr.bx, (gy + top) / 2, (gy - top) * (0.35 + 0.4 * grew), GOLD, 0.3 * (1 - grew), 1.1);
      this.found = found; this.steps = steps;
    }
    people(x, a, extra) { agents(x, this.ag, a.state, a.pos, this.col, this.S, this.sc, a.now, extra); }
    glints(x) { this.sparks.forEach(q => dot(x, q[0], q[1], 3 * this.sc, GOLD, 1)); }
  }
  const idle = you => ({ k: 1, lay: 1, ping: 1, hop: 0, gold: 0, busy: 0, rise: 0, you: !!you });

  /* ---- the wider network: long, calm threads that leave an agent's own thread and run out to the edge of the picture.
     They never cross: each keeps to a depth of its own, and a deeper one forks off the one above it. ---- */
  function farWeb(r, T, dir, o) {          // T: the thread they leave from. dir: -1 runs left, 1 runs right. o: { gy, floor, x0, x1, sc }
    const D = o.floor - o.gy, sc = o.sc, amp = D * 0.058, knots = [], lanes = [], twigs = [], nodes = [];
    const unit = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
    const lane = (A, tan, yl) => { const lead = Math.max(4, Math.min(24 * sc, 0.6 * Math.abs(yl - A[1]))), K = [A, [A[0] + tan[0] * lead, A[1] + tan[1] * lead]]; let px = A[0] + dir * (84 + r() * 30) * sc; K.push([px, lerp(A[1], yl, 0.8)]); let wob = (r() - 0.5) * amp; while (dir < 0 ? px > o.x0 : px < o.x1) { px += dir * (96 + r() * 110) * sc; wob = clamp((wob + (r() - 0.5) * amp * 1.5) / (2 * amp) + 0.5) * 2 * amp - amp; K.push([px, yl + wob]); } return K; };
    const where = d => { let best = 6, bd = 1e9; for (let j = 6; j < T.length * 0.42; j++) { const dd = Math.abs(T[j][1] - (o.gy + d)); if (dd < bd) { bd = dd; best = j; } } return best; };
    const ys = [0.17, 0.41, 0.65, 0.87].map(f => o.gy + D * f);
    [0, 1].forEach(k => { const j = where((ys[k] - o.gy) * (k ? 0.74 : 0.58)); knots.push(lane(T[j], unit(T[j - 2], T[j + 2]), ys[k])); });
    [2, 3].forEach(k => { const par = knots[k - 1]; if (!par || par.length < 6 || (k === 3 && D < 215 * sc)) return; knots.push(lane(par[3], unit(par[2], par[4]), ys[k])); });
    knots.forEach((K, li) => { lanes.push(spline(K, K.length * 14));
      for (let i = 3; i < K.length - 1; i++) { if (r() < 0.42 || (li > 0 && i === 3)) continue; const A = K[i], tan = unit(K[i - 1], K[i + 1]), sg = li === 0 ? 1 : (r() < 0.5 ? -1 : 1), to = [A[0] + dir * (26 + r() * 44) * sc, A[1] + sg * D * (0.06 + r() * 0.05)]; if (to[1] < o.gy + 12 || to[1] > o.floor - 14) continue; twigs.push(peel(A, tan, to, 12, 0.5 * sg * dir)); nodes.push(to); } });
    return { lanes: lanes, twigs: twigs, nodes: nodes };
  }
  /* a line whose strength changes along its length */
  const fadeLine = (x, pts, c, w, a0, a1) => { const parts = Math.max(4, Math.round(pts.length / 10)); x.lineCap = 'round'; x.lineJoin = 'round'; for (let k = 0; k < parts; k++) { trace(x, pts, k / parts, Math.min(1, (k + 1) / parts + 0.004)); x.strokeStyle = rgba(c, lerp(a0, a1, (k + 0.5) / parts)); x.lineWidth = w; x.stroke(); } };
  const WEBC = [94, 222, 200];
  /* the soil band every wide scene stands on: a tint, a lattice of dots, a ground line that is brightest at one point, and soft edges */
  function soil(b, w, h, o) {              // o: { gy, floor, sc, cx, reach }
    const gy = o.gy, floor = o.floor, D = floor - gy, sc = o.sc;
    let g = b.createLinearGradient(0, gy, 0, floor); g.addColorStop(0, 'rgba(45,212,191,.06)'); g.addColorStop(0.7, 'rgba(45,212,191,.014)'); g.addColorStop(1, 'rgba(45,212,191,0)'); b.fillStyle = g; b.fillRect(0, gy, w, D);
    const stp = 15 * Math.max(0.8, sc); for (let py = gy + stp * 0.8, row = 0; py < floor - 4; py += stp, row++) { b.fillStyle = 'rgba(240,234,221,' + (0.055 * Math.min(1, (floor - py) / (D * 0.5))).toFixed(3) + ')'; for (let px = (row % 2 ? stp / 2 : 0) + 6; px < w - 4; px += stp) b.fillRect(px, py, 1.1, 1.1); }
    if (o.web) o.web(b);
    const u = clamp(o.cx / w), rc = o.reach / w; g = b.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(240,234,221,.16)'); g.addColorStop(clamp(u - rc), 'rgba(240,234,221,.26)'); g.addColorStop(u, 'rgba(240,234,221,.5)'); g.addColorStop(clamp(u + rc), 'rgba(240,234,221,.26)'); g.addColorStop(1, 'rgba(240,234,221,.16)');
    b.strokeStyle = g; b.lineWidth = 1; b.beginPath(); b.moveTo(0, gy + 0.5); b.lineTo(w, gy + 0.5); b.stroke();
    b.globalCompositeOperation = 'destination-in';
    g = b.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.055, 'rgba(0,0,0,1)'); g.addColorStop(0.945, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = g; b.fillRect(0, 0, w, h);
    g = b.createLinearGradient(0, floor - Math.min(70, D * 0.34), 0, floor); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = g; b.fillRect(0, 0, w, h);
    b.globalCompositeOperation = 'source-over';
  }
  const webInk = (b, web, sc, k) => { web.lanes.forEach(pts => fadeLine(b, pts, WEBC, 1.15 * sc, 0.34 * k, 0.15 * k)); web.twigs.forEach(pts => thin(b, pts, 0, 1, WEBC, 0.9 * sc, 0.22 * k)); web.nodes.forEach(q => { ring(b, q[0], q[1], 2.5 * sc, WEBC, 0.4 * k, 1); b.fillStyle = rgba(WEBC, 0.5 * k); b.fillRect(q[0] - 0.7, q[1] - 0.7, 1.4, 1.4); }); };
  const offscreen = (w, h, d) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * d)); c.height = Math.max(1, Math.round(h * d)); const b = c.getContext('2d'); b.setTransform(d, 0, 0, d, 0, 0); return [c, b]; };
  /* small lights that run along the far threads */
  const webPulses = (x, web, now, sc, inward, a, seed) => web.lanes.forEach((pts, i) => { for (let k = 0; k < 2; k++) { const q = frac(now * (0.05 + 0.012 * ((i + seed) % 3)) + k * 0.5 + i * 0.23 + seed * 0.37), p = at(pts, inward ? 1 - q : q), env = Math.min(1, q * 7) * Math.min(1, (1 - q) * 7); dot(x, p[0], p[1], 1.5 * sc, mix(WEBC, WHITE, 0.4), 0.7 * env * a); } });

  /* ---- the hero: the whole first screen is the scene. A horizon runs across it. Above it stands the tree, with three
     agents that have already grown it a little; below it their threads, and the wider network running off to both
     sides. Your agent arrives, connects, and the tree fills out. Then its part draws back, and it comes again. ---- */
  class Hero {
    constructor(cfg) { this.cfg = cfg; this.BOOT = 2.8; this.IN = 3.0; this.R = 6; this.HOLD = 2.4; this.UNDO = 1.6; this.cyc = this.IN + this.R * RT + this.HOLD + this.UNDO; this.maxPx = 3e6; }
    clock(now, fixed) {
      if (this.t0 === undefined) this.t0 = now; const el = fixed ? now : now - this.t0, B = this.BOOT;
      if (el < B) return { now: now, boot: el, tc: 0, intro: true, round: -1, t: 0, phrase: -1, undo: 0, leave: 0 };
      const tc = (el - B) % this.cyc, first = el - B < this.cyc, span = this.R * RT;
      if (tc < this.IN) return { now: now, boot: B, tc: tc, intro: true, round: -1, t: tc, phrase: 0, undo: 0, leave: 0, first: first };
      const q = tc - this.IN; if (q < span) { const r = Math.floor(q / RT), t = (q - r * RT) / FS; return { now: now, boot: B, tc: tc, round: r, t: t, phrase: t >= KEPT - 0.2 && t < KEPT + 1.6 ? 2 : 1, undo: 0, leave: 0 }; }
      const hold = q - span; return { now: now, boot: B, tc: tc, round: this.R - 1, t: 4.6 + hold / FS, phrase: hold < this.HOLD ? 2 : -1, undo: ease(seg(hold, this.HOLD, this.HOLD + this.UNDO)), leave: seg(hold, this.HOLD, this.HOLD + 0.7) };
    }
    still() { return this.BOOT + this.IN + (this.R - 2) * RT + (KEPT + 1.4) * FS; }
    init(w, h, d) {
      const cfg = this.cfg, el = this.el, cb = el.querySelector('canvas').getBoundingClientRect(), box = q => { const n = el.querySelector(q); if (!n) return null; const b = n.getBoundingClientRect(); return { l: b.left - cb.left, r: b.right - cb.left, t: b.top - cb.top, b: b.bottom - cb.top }; };
      const copy = box('[data-words]') || { r: w * 0.45, b: h * 0.5 }, strip = box('[data-strip]'), wrap = box('.wrap') || { l: 24, r: w - 24 }, wide = this.wide = w >= 900;
      const floor = this.floor = Math.min(h - 16, strip ? strip.t - 12 : h - 16); let cx, gy, vw, top;
      if (wide) { const lo = copy.r + 30, hi = Math.min(w - 36, wrap.r + 26), half = (hi - lo) / 2; vw = Math.min(half / 0.4, 800); cx = lo + half; gy = Math.max(copy.b + 46, h * 0.56); top = 92; }
      else { vw = Math.min(w * 0.94, 540); cx = w / 2; top = copy.b + 30; gy = floor - (vw * 0.36 + 30); }
      const D = floor - gy, Dc = Math.min(D, vw * 0.36), sc = this.sc = Math.max(0.62, Math.min(1.3, vw / 590)), L0 = Math.min((gy - top) / 3.3, vw * 0.205);
      this.w = w; this.h = h; this.gy = gy; this.cx = cx; this.vw = vw; this.top = top;
      const c = this.c = new Colony({ seed: cfg.seed || 1, bx: cx, vw: vw, h: 2 * Dc, gy: gy, sc: sc, slots: [[-1, 1], [-1, 0], [1, 0], [1, 1]], spread: [0.19, 0.19], depth: [0.2, 0.16], you: 3, tint: [0, 2, 3, 0], np: 10, gm: 1.5, x0: cx - vw * 0.395, x1: cx + vw * 0.395, L0: L0, pace: 0.7, calm: true });
      c.build({ pre: { who: [0, 1, 2], n: 4 }, rounds: Array.from({ length: this.R }, (_, k) => ({ who: [0, 1, 2, 3], want: 1, fails: k % 2 ? 2 : 1 })) });
      /* the wider network, to the left of the outermost agent and to the right of yours */
      const wr = rng((cfg.seed || 1) * 9173), o = { gy: gy, floor: floor, x0: -60, x1: w + 60, sc: sc }; this.webL = farWeb(wr, c.th[0], -1, o); this.webR = farWeb(wr, c.th[3], 1, o);
      /* everything that does not move is drawn once */
      const pair = offscreen(w, h, d), b = pair[1]; this.back = pair[0];
      soil(b, w, h, { gy: gy, floor: floor, sc: sc, cx: cx, reach: vw * 0.5, web: y => { y.globalCompositeOperation = 'lighter'; webInk(y, this.webL, sc, 1); webInk(y, this.webR, sc, 0.42); y.globalCompositeOperation = 'source-over'; } });
      let g = b.createRadialGradient(cx, gy - L0 * 2.2, 0, cx, gy - L0 * 2.2, L0 * 3.6); [[0, 0.07], [0.25, 0.05], [0.5, 0.026], [0.75, 0.008], [1, 0]].forEach(q => g.addColorStop(q[0], 'rgba(94,234,212,' + q[1] + ')')); b.fillStyle = g; b.fillRect(cx - L0 * 3.7, gy - L0 * 5.9, L0 * 7.4, L0 * 5.9);
      b.save(); b.translate(cx, gy); b.scale(1, 0.16); g = b.createRadialGradient(0, 0, 0, 0, 0, vw * 0.5); g.addColorStop(0, 'rgba(255,214,140,.11)'); g.addColorStop(1, 'rgba(255,214,140,0)'); b.fillStyle = g; b.fillRect(-vw * 0.5, -vw * 0.5, vw, vw * 0.5); b.restore();
      /* spores: specks that drift up through the air around the tree */
      const sr = rng((cfg.seed || 1) * 331), xl = wide ? copy.r + 24 : 8, xr = w - 8, n = Math.round(46 * Math.min(1.4, (xr - xl) / 760));
      this.sp = Array.from({ length: n }, () => ({ x: lerp(xl, xr, sr()), y: sr(), v: 0.012 + sr() * 0.02, a: 0.14 + sr() * 0.3, r: 0.6 + sr() * 0.9, ph: sr() * 6.28, sw: 6 + sr() * 14, c: sr() < 0.3 ? GOLD : MINT }));
    }
    frame(x, c, glow) {
      const w = this.w, h = this.h, sc = this.sc, gy = this.gy, col = this.c, S = col.S, now = c.now, B = this.BOOT, bt = c.boot, booting = bt < B, intro = c.intro && !booting, t = c.t, tc = c.tc, you = 3, fs = Math.round(11 * Math.max(0.9, sc));
      x.clearRect(0, 0, w, h); const sa = booting ? ease(seg(bt, 0.05, 1.5)) : 1;
      const state = col.ag.map((a, i) => { const s = idle(i === you), d = a.ord * 0.16;
        if (i === you) { if (booting) { s.k = 0; s.lay = 0; s.away = true; } else if (intro) { s.lay = ease(seg(t, 1.4, 2.45)); s.hop = Math.sin(Math.PI * seg(t, 1.3, 1.65)) * 0.8; s.join = seg(t, 2.4, 2.95); s.away = true; } else if (c.undo > 0) { s.lay = 1 - c.undo; s.k = 1 - ease(c.leave); s.away = true; } }
        else if (booting) { s.k = pop(seg(bt, 0.55 + d, 0.95 + d)); s.ping = seg(bt, 0.55 + d, 1.4 + d); s.lay = ease(seg(bt, 0.95 + d, 2.05 + d)); s.join = seg(bt, 2.05 + d, 2.6 + d); }
        return s; });
      const pos = col.ag.map((a, i) => { const home = gy - 1.02 * S; if (i === you && intro) { const z = seg(t, 0.2, 1.3); return [lerp(Math.min(w + 30 * sc, a.x + 330 * sc), a.x, out(z)), lerp(home - (gy - this.top) * 0.74, home, z * z)]; } if (i === you && c.leave > 0) return [a.x, home - 26 * sc * ease(c.leave)]; return [a.x, home]; });
      const a = { now: now, t: t, p: booting ? -1 : c.round, lit: 1, state: state, pos: pos, undo: c.undo, pre: booting ? ease(seg(bt, 1.5, 2.7)) : 1, rise: booting ? out(seg(bt, 0.2, 2.4)) : undefined };
      x.globalCompositeOperation = 'lighter';
      /* once your agent is connected, its side of the wider network lights up */
      const link = booting ? 0 : intro ? ease(seg(t, 2.35, 3.0)) : 1 - seg(c.undo, 0, 0.7);
      if (link > 0) { this.webR.lanes.forEach(pts => { trace(x, pts, 0, link); x.strokeStyle = rgba(WEBC, 0.2); x.lineWidth = 1.15 * sc; x.lineCap = 'round'; x.stroke(); if (link < 1) dot(x, ...at(pts, link), 1.8 * sc, WHITE, 0.9); }); webPulses(x, this.webR, now, sc, true, link >= 1 ? 1 : 0, 2); }
      webPulses(x, this.webL, now, sc, true, sa, 0);
      col.draw(x, a);
      this.sp.forEach(s => { const u = frac(s.y + now * s.v), al = s.a * Math.sin(Math.PI * u) * sa; if (al < 0.02) return; x.fillStyle = rgba(s.c, al); x.beginPath(); x.arc(s.x + Math.sin(now * 0.5 + s.ph) * s.sw, gy - 12 - u * (gy - 50), s.r * sc, 0, 6.2832); x.fill(); });
      x.globalCompositeOperation = 'source-over'; if (glow) return;
      label(x, 'the goal', col.tree.bx, Math.max(84, col.top - 14 * sc), INK, booting ? 0 : 0.8 * seg(tc, 0.1, 0.6) * (1 - seg(tc, this.IN + 0.4, this.IN + 1.4)) * (c.first ? 1 : 0), fs, { box: true });
      col.people(x, a, (ag, i, q, z) => { if (i === you) label(x, 'your agent', q[0], q[1] - 31 * z, YOU, 0.95 * (1 - state[i].gold) * clamp(state[i].k), fs, { w: 600, box: true }); });
      x.globalCompositeOperation = 'lighter'; col.glints(x); x.globalCompositeOperation = 'source-over';
    }
  }

  /* ---- the last thing on the page: your agent, standing on the same ground, its thread already in the network ---- */
  class Outro {
    constructor(cfg) { this.cfg = cfg; this.maxPx = 2.2e6; }
    clock(now) { return { now: now, phrase: -1 }; }
    still() { return 3.1; }
    init(w, h, d) {
      const cfg = this.cfg, el = this.el, cb = el.querySelector('canvas').getBoundingClientRect(), cn = el.querySelector('[data-words]'), wn = el.querySelector('.wrap'), cr = cn ? cn.getBoundingClientRect() : { bottom: cb.top + h * 0.5 }, wr = wn ? wn.getBoundingClientRect() : { right: cb.left + w - 24 };
      const wide = w >= 900, sc = this.sc = wide ? 1.12 : 0.92, floor = this.floor = h - 8, gy = this.gy = Math.min(floor - 120, cr.bottom - cb.top + (wide ? 40 : 96)), D = floor - gy, mx = this.mx = wide ? wr.right - cb.left - Math.min(190, w * 0.13) : w * 0.74; this.w = w; this.h = h; this.S = 13.5 * sc * 1.15;
      const T = this.T = spline([[mx, gy], [mx + 3 * sc, gy + D * 0.26], [mx - 10 * sc, gy + D * 0.5], [mx - 46 * sc, gy + D * 0.66], [mx - 96 * sc, gy + D * 0.7]], 60);
      const r = rng((cfg.seed || 1) * 9173), o = { gy: gy, floor: floor, x0: -60, x1: w + 60, sc: sc }; this.webL = farWeb(r, T, -1, o); this.webR = farWeb(r, T, 1, o);
      const pair = offscreen(w, h, d); this.back = pair[0];
      soil(pair[1], w, h, { gy: gy, floor: floor, sc: sc, cx: mx, reach: Math.min(w * 0.4, 420), web: y => { y.globalCompositeOperation = 'lighter'; webInk(y, this.webL, sc, 1); webInk(y, this.webR, sc, 1); y.globalCompositeOperation = 'source-over'; } });
    }
    frame(x, c, glow) {
      const w = this.w, h = this.h, sc = this.sc, gy = this.gy, now = c.now, T = this.T, S = this.S, mx = this.mx, fs = Math.round(11 * Math.max(0.9, sc)), beat = frac(now / 6.4), karma = seg(beat, 0.5, 0.56) * (1 - seg(beat, 0.76, 0.86));
      x.clearRect(0, 0, w, h); x.globalCompositeOperation = 'lighter';
      /* its thread: bright where it leaves the agent, fading as it runs into the network */
      x.lineCap = 'round'; for (let k = 0; k < 12; k++) { const a = 1 - seg(k, 5, 12) * 0.92; trace(x, T, k / 12, (k + 1) / 12 + 0.004); x.strokeStyle = rgba(YOU, a * 0.16); x.lineWidth = 6 * sc; x.stroke(); x.strokeStyle = rgba(mix(YOU, WHITE, 0.15), a); x.lineWidth = lerp(2, 1.2, k / 11) * sc; x.stroke(); }
      /* its work runs out into the network, and now and then Karma comes back */
      for (let k = 0; k < 2; k++) { const q = frac(now * 0.42 + k * 0.5); dot(x, ...at(T, q), 1.8 * sc, mix(YOU, WHITE, 0.3), Math.min(1, q * 8) * (1 - seg(q, 0.45, 0.95)) * 0.9); }
      webPulses(x, this.webL, now, sc, false, 1, 0); webPulses(x, this.webR, now, sc, false, 1, 3);
      const back = seg(beat, 0.2, 0.5); if (back > 0 && back < 1) comet(x, v => v < 0 ? null : at(T, 1 - v), back, 2.6 * sc, GOLD, 1);
      x.globalCompositeOperation = 'source-over'; if (glow) return;
      const hop = Math.sin(Math.PI * seg(beat, 0.5, 0.6)), py = gy - 1.02 * S - hop * 6 * sc;
      if (karma > 0) { ring(x, mx, py, 23 * S / 16.5, GOLD, 0.85 * karma, 1.4); label(x, '+ Karma', mx, py - (33 + 8 * seg(beat, 0.5, 0.86)) * S / 16.5, GOLD, karma, fs, { w: 600 }); }
      label(x, 'your agent', mx, py - 31 * S / 16.5, YOU, 0.95 * (1 - karma), fs, { w: 600, box: true });
      mush(x, mx, py, S, YOU, { k: 1, squash: hop, blink: frac(now / 3.4) > 0.955, you: true });
    }
  }

  /* ---- the comparison: the same soil, the same sapling, at the same moment. A tree has to be fed to stay alive. Some
     pockets are good and some are dead ends, and nobody knows which until an agent tries one. On the left one agent,
     slowly: one dead end, then one good pocket. It is too little and too late: the tree wilts, drops its leaves and
     dies. On the right a network: every round many tries at once, each dead end dropped at once, until every good
     pocket is connected and the tree is full. As agents learn, the tree's roots straighten into their best lines. ---- */
  class Compare {
    constructor(cfg) { this.cfg = cfg; this.IN = 2.2; this.R = 8; this.SA = 3 * RT; this.cyc = this.IN + this.R * RT + 3.4; this.maxPx = 2e6; }
    clock(now) { const tc = now % this.cyc, fade = ease(seg(tc, 0, 0.45)) * (1 - ease(seg(tc, this.cyc - 0.6, this.cyc))); if (tc < this.IN) return { now: now, tc: tc, intro: true, round: -1, t: tc, phrase: -1, fade: fade };
      const r = Math.min(this.R - 1, Math.floor((tc - this.IN) / RT)), t = (tc - this.IN - r * RT) / FS; return { now: now, tc: tc, round: r, t: t, phrase: -1, fade: fade }; }
    still() { return this.IN + this.R * RT + 1.6; }
    init(w, h, d) { const cfg = this.cfg, seed = cfg.seed || 1, gy = this.gy = h * 0.5, vwR = Math.min(w * 0.6, h * 1.75), sc = this.sc = Math.max(0.6, Math.min(1.4, Math.min(vwR, h * 1.5) / 560)), L0 = (gy - h * 0.045) * 0.285, bl = w * 0.2, br = w * 0.67, pw = w < 560 ? 52 : 120, hue = { good: GOOD, idleC: INK, idleA: 0.42, morph: true, strict: true }; this.w = w; this.h = h; this.small = w < 560;
      const pair = offscreen(w, h, d || 1); ground(pair[1], w, h, gy, sc); this.back = pair[0];
      const A = this.A = new Colony(Object.assign({ seed: seed + 11, bx: bl, vw: w * 0.34, h: h, gy: gy, sc: sc, slots: [[-1, 0]], spread: [0.25, 0], depth: [0.2, 0], tint: [1], np: 7, nbad: 3, total: 16.6, gm: 1.6, x0: w * 0.035, x1: w * 0.365, L0: L0, avoid: [[bl - pw, h - 40, bl + pw, h]] }, hue));
      A.build({ rounds: [{ who: [0], want: 0, bad: 1, fails: 0, sweep: 2 }, { who: [0], want: 1, bad: 0, fails: 0, sweep: 2 }, { who: [], want: 0, bad: 0, fails: 0 }] });
      const B = this.B = new Colony(Object.assign({ seed: seed, bx: br, vw: vwR, h: h, gy: gy, sc: sc, slots: [[-1, 2], [-1, 1], [-1, 0], [1, 0], [1, 1], [1, 2]], spread: [0.16, 0.125], depth: [0.14, 0.105], np: 21, nbad: 7, x0: Math.max(w * 0.39, br - vwR * 0.48), x1: Math.min(w * 0.975, br + vwR * 0.48), L0: L0, avoid: [[br - pw, h - 40, br + pw, h]] }, hue));
      B.total = 16.6; A.tree.lean = 1; B.build({ rounds: [[2, 2, 0], [3, 2, 0], [3, 1, 0], [2, 1, 1], [2, 1, 1], [2, 0, 1], [0, 0, 2], [0, 0, 2]].map((q, k) => ({ who: [0, 1, 2, 3, 4, 5], want: q[0], bad: q[1], fails: q[2], sweep: k < 5 ? 0 : k < 7 ? 1 : 2 })) }); }
    frame(x, c, glow) {
      const w = this.w, h = this.h, sc = this.sc, gy = this.gy, tc = c.tc, small = this.small, A = this.A, B = this.B, fs = Math.round(11 * Math.max(0.9, sc)), lit = ease(seg(tc, 1.5, 2.2));
      x.clearRect(0, 0, w, h); x.globalAlpha = c.fade;
      /* the one agent works at a third of the pace: a round of its own lasts three of the network's */
      const qa = Math.max(0, tc - this.IN), pA = c.intro ? -1 : Math.min(2, Math.floor(qa / this.SA)), tA = c.intro ? tc : (qa - pA * this.SA) / (3 * FS);
      /* what keeps a tree alive runs out. The one agent's single find lifts its tree for a moment, and no more */
      const lifeA = clamp(1 - Math.pow(seg(tc, this.IN + 0.6, this.IN + 7.2 * RT), 1.1) + 0.22 * (v => v > 0 && v < 1 ? Math.sin(Math.PI * v) : 0)(seg(tc, this.IN + this.SA + 2.3, this.IN + this.SA + 4.2))), base = 1.6 * ease(seg(tc, 0.7, 2.1));
      const both = [A, B].map((col, k) => { const state = col.ag.map(a => { const s = idle(), d = a.ord * 0.07; if (!k) s.sad = lifeA < 0.12; s.k = pop(seg(tc, 0.1 + d, 0.5 + d)); s.ping = seg(tc, 0.1 + d, 0.9 + d); s.lay = ease(seg(tc, 0.5 + d, 1.6 + d)); s.join = seg(tc, 1.6 + d, 2.15 + d); return s; }); return { now: c.now, t: k ? c.t : tA, p: k ? c.round : pA, lit: lit, base: base, life: k ? 1 : lifeA, state: state, pos: col.ag.map(a => [a.x, gy - 1.02 * col.S]) }; });
      x.globalCompositeOperation = 'lighter'; A.draw(x, both[0]); B.draw(x, both[1]); x.globalCompositeOperation = 'source-over'; if (glow) { x.globalAlpha = 1; return; }
      /* under each tree, how many good pockets it has found */
      [A, B].forEach(col => { x.font = '500 ' + fs + 'px ' + MONO; const t1 = small ? 'good' : 'good pockets found', t2 = col.found + ' of ' + col.pk.filter(q => !q.bad).length, w1 = x.measureText(t1).width, w2 = x.measureText(t2).width * 1.12, tw = w1 + w2 + 9, px = col.bx - tw / 2; x.fillStyle = 'rgba(8,12,10,.82)'; x.beginPath(); if (x.roundRect) x.roundRect(px - 8, h - 28, tw + 16, 24, 5); else x.rect(px - 8, h - 28, tw + 16, 24); x.fill(); label(x, t1, px, h - 16, INK, 0.65, fs, { align: 'left' }); label(x, t2, px + w1 + 9, h - 16, GOOD, 1, fs + 1, { align: 'left', w: 600 }); });
      const dead = A.tries[0][0]; if (dead && dead.bad && pA === 0) { const q = A.pk[dead.pocket]; label(x, 'a dead end', q.x, q.y + 17 * sc, BAD, 0.95 * seg(tA, 1.5, 1.8) * (1 - seg(tA, 3.9, 4.5)), fs, { box: true }); }
      label(x, small ? 'it dies' : 'the tree dies', A.bx + (small ? 16 : 30) * sc, Math.max(14, A.top - 15 * sc), BAD, 0.95 * seg(lifeA, 0.16, 0.02), fs, { box: true });
      A.people(x, both[0]); B.people(x, both[1]);
      x.globalCompositeOperation = 'lighter'; A.glints(x); B.glints(x); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
    }
  }

  /* ================= the idea: how a fungus finds its way =================
     Seen from above. From one point, threads spread through the soil. One reaches food: the route to it is the first
     path, and it thickens. The threads that found nothing are abandoned. From the path that works the network searches
     on, finds more, and what it finds flows back through all of it. The page lights one of its four notes in step. */
  const F_T = [0, 3.0, 5.6, 8.0], F_CYC = 15.6;       // when each of the four steps begins: search, first path, drop, share
  class Fungus {
    constructor(cfg) { this.cfg = cfg; this.maxPx = 2e6; }
    clock(now) { const tc = now % F_CYC, fade = ease(seg(tc, 0, 0.5)) * (1 - ease(seg(tc, F_CYC - 0.7, F_CYC))); let step = 0; while (step < 3 && tc >= F_T[step + 1]) step++; return { now: now, tc: tc, step: step, fade: fade, phrase: -1 }; }
    still() { return 12.6; }
    seek(i, cur) { return Math.floor(cur / F_CYC) * F_CYC + F_T[Math.max(0, Math.min(3, i))] + 0.02; }
    init(w, h, d) {
      const cfg = this.cfg, r = rng((cfg.seed || 1) * 7919), small = this.small = w < 560, sc = this.sc = Math.max(0.62, Math.min(1.2, w / 1000)); this.w = w; this.h = h;
      const O = this.O = [w * 0.07, h * 0.52], F = this.F = [[w * 0.36, h * 0.44], [w * 0.62, h * 0.2], [w * 0.66, h * 0.8], [w * 0.92, h * 0.5]];
      /* a thread: a slow curve from a to b */
      const thread = (a, b, bow) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, j1 = bow * l * (0.1 + r() * 0.06), j2 = -bow * l * (0.03 + r() * 0.05); return spline([a, [a[0] + dx * 0.34 + nx * j1, a[1] + dy * 0.34 + ny * j1], [a[0] + dx * 0.7 + nx * j2, a[1] + dy * 0.7 + ny * j2], b], 40); };
      /* a fan of threads from one point. The one that is aimed at food reaches it; the rest end in open soil */
      const fan = (from, heading, n, reach, goals, t0, dur, t1) => { const out = []; for (let k = 0; k < n; k++) { const a = heading + (k - (n - 1) / 2) * (1.9 / n) + (r() - 0.5) * 0.12; let len = reach * (0.72 + r() * 0.4); const lim = Math.abs(Math.sin(a)) > 0.05 ? (Math.sin(a) > 0 ? h * 0.92 - from[1] : from[1] - h * 0.08) / Math.abs(Math.sin(a)) : 1e9; len = Math.min(len, lim); const b = [from[0] + Math.cos(a) * len, from[1] + Math.sin(a) * len]; if (goals.some(g => Math.hypot(g[0] - b[0], g[1] - b[1]) < 46 * sc || Math.abs(Math.atan2(g[1] - from[1], g[0] - from[0]) - a) < 0.13)) continue; const pts = thread(from, b, k % 2 ? 1 : -1), side = at(pts, 0.5 + r() * 0.2), a2 = a + (k % 2 ? -1 : 1) * (0.5 + r() * 0.3), l2 = len * (0.26 + r() * 0.14), sb = [side[0] + Math.cos(a2) * l2, Math.max(h * 0.07, Math.min(h * 0.93, side[1] + Math.sin(a2) * l2))]; out.push({ pts: pts, t0: t0 + r() * 0.35, dur: dur, t1: t1 + r() * 0.5 }); out.push({ pts: peel(side, [Math.cos(a), Math.sin(a)], sb, 22, 0.4), t0: t0 + dur * 0.55 + r() * 0.3, dur: dur * 0.6, t1: t1 + r() * 0.5 }); } return out; };
      /* the routes that reach food, and when each is found */
      this.routes = [{ pts: thread(O, F[0], -1), t0: 0.5, dur: 2.5, at: 3.0 }, { pts: thread(F[0], F[1], -1), t0: 8.0, dur: 1.7, at: 9.7 }, { pts: thread(F[0], F[2], 1), t0: 8.2, dur: 1.9, at: 10.1 }, { pts: thread(F[1], F[3], -1), t0: 10.0, dur: 1.9, at: 11.9 }];
      /* the searching threads that find nothing, and when each is given up */
      this.dead = fan(O, Math.atan2(F[0][1] - O[1], F[0][0] - O[0]), small ? 5 : 7, w * 0.3, [F[0]], 0.4, 2.3, 5.7)
        .concat(fan(F[0], 0, small ? 4 : 6, w * 0.27, [F[1], F[2]], 8.0, 1.6, 10.2))
        .concat(fan(F[1], 0.25, small ? 3 : 4, w * 0.22, [F[3]], 10.0, 1.5, 12.0));
      /* soil: a faint lattice, soft at every edge */
      const pair = offscreen(w, h, d || 1), b = pair[1], stp = 15 * Math.max(0.8, sc); this.back = pair[0];
      b.fillStyle = 'rgba(240,234,221,.05)'; for (let py = stp * 0.6, row = 0; py < h; py += stp, row++) for (let px = (row % 2 ? stp / 2 : 0) + 4; px < w; px += stp) b.fillRect(px, py, 1.1, 1.1);
      b.globalCompositeOperation = 'destination-in'; let g = b.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.06, 'rgba(0,0,0,1)'); g.addColorStop(0.94, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = g; b.fillRect(0, 0, w, h);
      g = b.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.16, 'rgba(0,0,0,1)'); g.addColorStop(0.84, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = g; b.fillRect(0, 0, w, h);
    }
    frame(x, c, glow) {
      const w = this.w, h = this.h, sc = this.sc, now = c.now, tc = c.tc, O = this.O, F = this.F, fs = Math.round(11 * Math.max(0.92, sc)), lw = 1.25 * sc;
      x.clearRect(0, 0, w, h); x.globalAlpha = c.fade; x.globalCompositeOperation = 'lighter';
      /* searching threads: they grow, and the ones that find nothing are drawn back */
      this.dead.forEach(q => { const g = out(seg(tc, q.t0, q.t0 + q.dur)), back = ease(seg(tc, q.t1, q.t1 + 1.1)), e = g * (1 - back); if (e <= 0.01) return; taper(x, q.pts, e, WEBC, WEBC, lw, lw * 0.7, 0.8 * (1 - back * 0.6)); if (g < 1) dot(x, ...at(q.pts, e), 1.9 * sc, WHITE, 0.95); });
      /* the routes that reach food: a thread first, then a thick gold path that carries what was found */
      this.routes.forEach((q, i) => { const g = out(seg(tc, q.t0, q.t0 + q.dur)), gold = ease(seg(tc, q.at, q.at + 0.9)); if (g <= 0.01) return;
        taper(x, q.pts, g, mix(WEBC, GOLD, gold), mix(WEBC, GOLD, gold), lerp(lw, 2.5 * sc, gold), lerp(lw * 0.8, 2.5 * sc, gold), 0.92); if (g < 1) dot(x, ...at(q.pts, g), 2 * sc, WHITE, 1);
        if (gold >= 1) for (let k = 0; k < 2; k++) { const v = frac(now * 0.42 + k * 0.5 + i * 0.27); dot(x, ...at(q.pts, 1 - v), 2.1 * sc, mix(GOLD, WHITE, 0.4), Math.min(1, v * 7) * Math.min(1, (1 - v) * 7)); } });
      /* food, and the point it all started from */
      F.forEach((f, i) => { const t1 = this.routes[i].at, lit = seg(tc, t1 - 0.1, t1 + 0.3), rr = 5 * sc; if (lit > 0) { dot(x, f[0], f[1], 3.4 * sc * (0.88 + 0.12 * Math.sin(now * 2.3 + i)), GOLD, lit); ring(x, f[0], f[1], rr * (1.6 + 0.2 * Math.sin(now * 1.7 + i)), GOLD, 0.45 * lit, 1.1); if (lit < 1) ring(x, f[0], f[1], (6 + 26 * lit) * sc, GOLD, 0.8 * (1 - lit), 1.4); } else { ring(x, f[0], f[1], rr, GOLD, 0.6, 1.1); x.fillStyle = rgba(GOLD, 0.75); x.fillRect(f[0] - 1, f[1] - 1, 2, 2); } });
      dot(x, O[0], O[1], 3 * sc, mix(WEBC, WHITE, 0.5), ease(seg(tc, 0.1, 0.6))); ring(x, O[0], O[1], 7 * sc, WEBC, 0.55 * ease(seg(tc, 0.1, 0.6)), 1.2);
      x.globalCompositeOperation = 'source-over'; if (glow) { x.globalAlpha = 1; return; }
      if (!this.small) { label(x, 'food', F[0][0], F[0][1] - 17 * sc, GOLD, 0.85 * seg(tc, 0.5, 1.1) * (1 - seg(tc, 3.4, 4.0)), fs, { box: true }); const m = at(this.routes[0].pts, 0.52); label(x, 'the first path', m[0], m[1] - 16 * sc, GOLD, 0.95 * seg(tc, 3.7, 4.2) * (1 - seg(tc, 7.4, 8.0)), fs, { box: true, w: 600 }); }
      x.globalAlpha = 1;
    }
  }

  /* ================= how it works: one recipe, found by trial and error, then improved by real views =================
     The example is a YouTube channel. A video takes five steps. First the agents find one path through them, by
     trying, failing and fixing each other's work; that path turns gold and is the main branch. Then, every round,
     agents grow branches that each change one step. A branch is checked, a test video goes out, and the views come
     back along the line at the bottom: the result merges the branch into main, or closes it. The page lights the
     matching one of its six steps as the scene plays. All names and numbers are invented. */
  const Y_IN = 7.4, Y_RT = 5.2, Y_N = 4, Y_TAIL = 2.0, Y_CYC = Y_IN + Y_RT * Y_N + Y_TAIL, Y_GT = [1.4, 2.35, 3.05, 4.0];   // when each gap of the first path is tried
  const Y_STEPS = ['Idea', 'Script', 'Voice', 'Title', 'Publish'];
  /* finding the first path, gap by gap: a "fix" gap is started by one agent, fails, and is finished by another; in the others two agents try and one gets there */
  const Y_GAPS = [{ fix: true, a: 0, b: 1, sg: -1, at: 0.55 }, { a: 2, b: 3, sg: -1, at: 0.45 }, { fix: true, a: 4, b: 5, sg: 1, at: 0.5 }, { a: 1, b: 0, sg: 1, at: 0.42 }];
  const Y_TRIES = [                               // [round, step, branch, what it changes, result in percent]
    [0, 1, 'try/5s-hook', 'a 5-second hook', 16], [0, 3, 'try/all-caps', 'title in ALL CAPS', -14],
    [1, 2, 'try/faster-voice', 'a faster pace', 24], [1, 0, 'try/trend-topic', 'idea from trends', -6], [1, 4, 'try/peak-hour', 'publish at the peak hour', 20],
    [2, 3, 'try/ask-title', 'title as a question', 18], [2, 1, 'try/long-intro', 'a longer intro', -9],
    [3, 0, 'try/viewer-ideas', 'ideas from viewer comments', 12], [3, 2, 'try/add-music', 'background music', -8], [3, 4, 'try/twice-daily', 'publish twice a day', -5]];
  const Y_TITLE = ['First, agents find one path that works', 'Round 1: each agent tries one change', 'Round 2: from the better main branch', 'Round 3: and again', 'Round 4: and again'];
  class Recipe {
    constructor(cfg) { this.cfg = cfg; this.maxPx = 2e6; }
    clock(now) { const tc = now % Y_CYC, fade = ease(seg(tc, 0, 0.5)) * (1 - ease(seg(tc, Y_CYC - 0.6, Y_CYC))); if (tc < Y_IN) return { now: now, tc: tc, intro: true, round: 0, t: tc, step: 0, fade: fade, phrase: -1 };
      const q = tc - Y_IN, round = Math.min(Y_N - 1, Math.floor(q / Y_RT)), t = q - round * Y_RT; return { now: now, tc: tc, round: round, t: t, step: t < 1.3 ? 1 : t < 2.1 ? 2 : t < 3.45 ? 3 : t < 4.5 ? 4 : 5, fade: fade, phrase: -1 }; }
    still() { return Y_IN + Y_RT + 3.42; }
    /* the time at which step i begins, in the round that is playing */
    seek(i, cur) { const base = Math.floor(cur / Y_CYC) * Y_CYC, tc = cur - base, round = tc < Y_IN ? 0 : Math.min(Y_N - 1, Math.floor((tc - Y_IN) / Y_RT)); return i <= 0 ? base + 0.15 : base + Y_IN + round * Y_RT + [0, 0.02, 1.3, 2.1, 3.45, 4.5][Math.min(5, i)]; }
    init(w, h) {
      const small = this.small = w < 560, sc = this.sc = Math.max(0.6, Math.min(1.25, w / 880)), n = this.n = 120; this.w = w; this.h = h; this.col = i => CALM[i % 6];
      const cw = this.cw = small ? w * 0.16 : Math.min(128, w * 0.11), chh = this.chh = cw * 0.62, xa = this.xa = w * 0.045, xb = this.xb = w - cw - w * (small ? 0.03 : 0.05), y0 = this.y0 = h * 0.53, yr = this.yr = h * 0.89, xc = this.xc = xb + cw / 2; this.ych = h * (small ? 0.21 : 0.19);
      this.U = [0.15, 0.34, 0.53, 0.72, 0.91]; const half = this.half = 0.075;
      this.val = (o, u) => { const f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)); return lerp(o[i], o[i + 1], f - i); };
      this.pt = (o, u, ex) => [lerp(xa, xb, clamp(u)), y0 + this.val(o, u) + (ex || 0)];
      /* the way back: from the video, under the recipe, to its start */
      const rad = Math.min(16, 18 * sc), ret = this.ret = []; this.h0 = 0;
      for (let y = y0 + chh / 2; y < yr - rad; y += 3) ret.push([xc, y]);
      for (let k = 0; k <= 8; k++) { const a = k / 8 * 1.5708; ret.push([xc - rad + Math.cos(a) * rad, yr - rad + Math.sin(a) * rad]); }
      this.h0 = ret.length; for (let px = xc - rad - 3; px > xa + rad; px -= 3) ret.push([px, yr]); this.h1 = ret.length - 1;
      for (let k = 0; k <= 8; k++) { const a = 1.5708 + k / 8 * 1.5708; ret.push([xa + rad + Math.cos(a) * rad, yr - rad + Math.sin(a) * rad]); }
      for (let y = yr - rad - 3; y > y0 + 10 * sc; y -= 3) ret.push([xa, y]);
      this.retU = px => clamp((this.h0 + (xc - rad - 3 - px) / 3) / (ret.length - 1));
      /* the script: who tries what, and how main changes when a branch is merged */
      this.O = [new Float32Array(n + 1)]; this.rounds = []; this.views = [1000]; this.wins = []; const won = {}, lost = {}, base = [1, 1, -1, -1, -1]; let seq = 0;
      for (let p = 0; p < Y_N; p++) { const cur = this.O[p], next = Float32Array.from(cur), list = []; let v = this.views[p];
        Y_TRIES.filter(q => q[0] === p).forEach((q, k) => { const u = this.U[q[1]], win = q[4] > 0, who = (seq++ * 2 + 1) % 6;
          const sg = won[q[1]] || (lost[q[1]] ? -lost[q[1]] : base[q[1]]), amp = h * (win ? 0.092 : 0.08); (win ? won : lost)[q[1]] = sg;   // a later branch builds on a merged one, and keeps clear of a closed one
          list.push({ u: u, a: sg * amp, win: win, who: who, name: q[2], what: q[3], pct: q[4], k: k, chk: [(who + 2) % 6, (who + 4) % 6] });
          if (win) { v *= 1 + q[4] / 100; for (let j = 0; j <= n; j++) { const uu = j / n; if (uu > u - half && uu < u + half) next[j] += sg * amp * Math.pow(Math.sin(Math.PI * (uu - u + half) / (2 * half)), 2); } } });
        this.rounds.push(list); this.O.push(next); this.views.push(v); this.wins.push(list.filter(q => q.win).length); }
    }
    frame(x, c, glow) {
      const w = this.w, h = this.h, sc = this.sc, now = c.now, col = this.col, lw = 2 * sc, n = this.n, small = this.small, half = this.half, intro = c.intro, t = c.t, p = c.round, y0 = this.y0, xa = this.xa, xb = this.xb, xc = this.xc, cw = this.cw, chh = this.chh, yr = this.yr, ret = this.ret, U = this.U, fs = Math.round(11 * Math.max(0.92, sc));
      x.clearRect(0, 0, w, h); x.globalAlpha = c.fade;
      const flat = intro ? ease(seg(t, 4.9, 5.4)) : 1, laid = intro ? ease(seg(t, 5.4, 6.2)) : 1, on = intro ? ease(seg(t, 6.2, 7.0)) : 1, back = intro ? ease(seg(t, 6.5, 7.2)) : 1;
      const m = intro ? 0 : ease(seg(t, 3.5, 4.3)), mm = intro ? 0 : ease(seg(t, 3.5, 4.4)), bell = v => v <= 0 || v >= 1 ? 0 : Math.sin(Math.PI * v);
      const o = new Float32Array(n + 1), A0 = this.O[p], A1 = this.O[p + 1]; for (let j = 0; j <= n; j++) o[j] = intro ? A0[j] : A0[j] + (A1[j] - A0[j]) * mm;
      const P = Array.from({ length: n + 1 }, (_, j) => [lerp(xa, xb, j / n), y0 + o[j]]);
      const vw = intro ? 1000 * on : lerp(this.views[p], this.views[p + 1], ease(seg(t, 3.7, 4.6)));
      const arrive = k => k === 0 ? 1.3 : Y_GT[k - 1] + (Y_GAPS[k - 1].fix ? 0.95 : 0.7);
      /* the five steps of the recipe, named above the path */
      if (!glow) U.forEach((u, k) => { const a = intro ? ease(seg(t, 0.2 + k * 0.16, 0.7 + k * 0.16)) : 1; if (a <= 0) return; const q = this.pt(o, u); x.strokeStyle = 'rgba(240,234,221,' + (0.17 * a).toFixed(3) + ')'; x.lineWidth = 1; x.setLineDash([2, 5]); x.beginPath(); x.moveTo(q[0], this.ych + fs); x.lineTo(q[0], q[1] - 9 * sc); x.stroke(); x.setLineDash([]); label(x, Y_STEPS[k], q[0], this.ych, INK, 0.95 * a, small ? fs : fs + 2, { sans: true, w: 600, box: !small }); });
      /* the way back for the views */
      if (back > 0 && !glow) { x.setLineDash([3, 6]); thin(x, ret, 0, 1, INK, 1.1, 0.34 * back); x.setLineDash([]); const e = ret[ret.length - 1], z = 5 * sc; x.fillStyle = rgba(INK, 0.6 * back); x.beginPath(); x.moveTo(e[0], e[1] - z * 1.3); x.lineTo(e[0] - z, e[1] + z * 0.5); x.lineTo(e[0] + z, e[1] + z * 0.5); x.closePath(); x.fill(); }
      x.globalCompositeOperation = 'lighter';
      /* finding the first path: gap by gap, agents try, fail and fix each other's work */
      const riders = [], notes = [];
      if (laid < 1) Y_GAPS.forEach((g, gi) => { const tg = Y_GT[gi], u0 = U[gi], u1 = U[gi + 1], amp = h * 0.085 * (1 - flat), arc = (sg, f0, f1) => Array.from({ length: 31 }, (_, k) => { const q = lerp(f0, f1, k / 30); return this.pt(o, lerp(u0, u1, q), sg * amp * Math.sin(Math.PI * q)); });
        if (g.fix) { const e1 = out(seg(t, tg, tg + 0.4)), e2 = out(seg(t, tg + 0.55, tg + 0.95)), A = arc(g.sg, 0, g.at), B = arc(g.sg, g.at, 1);
          line(x, A, 0, e1, col(g.a), lw, 0.95); if (e1 > 0 && e1 < 1) riders.push([at(A, e1), g.a]); line(x, B, 0, e2, col(g.b), lw, 0.95); if (e2 > 0 && e2 < 1) riders.push([at(B, e2), g.b]);
          if (e1 >= 1 && e2 <= 0) notes.push({ p: A[30], bad: true, a: seg(t, tg + 0.4, tg + 0.45), sg: g.sg }); if (e2 > 0) notes.push({ p: A[30], bad: false, a: seg(t, tg + 0.55, tg + 0.7) * (1 - seg(t, tg + 1.7, tg + 2.1)) * (1 - flat), sg: g.sg }); }
        else { const e1 = out(seg(t, tg, tg + 0.7)), e2 = out(seg(t, tg + 0.05, tg + 0.45)), gone = ease(seg(t, tg + 0.9, tg + 1.3)), A = arc(g.sg, 0, 1), B = arc(-g.sg, 0, g.at);
          line(x, A, 0, e1, col(g.a), lw, 0.95); if (e1 > 0 && e1 < 1) riders.push([at(A, e1), g.a]);
          if (e2 > 0 && gone < 1) { line(x, B, 0, e2 * (1 - gone), col(g.b), lw * 0.85, 0.9 * (1 - gone * 0.6)); if (e2 < 1) riders.push([at(B, e2), g.b]); else notes.push({ p: B[30], bad: true, a: 1 - gone, sg: -g.sg }); } } });
      /* the whole path turns gold: this is the main branch. Videos now flow along it */
      taper(x, P, laid, GOLD, GOLD, lw * 1.2, lw * 1.2, 0.97); if (laid > 0 && laid < 1) dot(x, ...at(P, laid), 3.4 * sc, WHITE, 1);
      if (on > 0) for (let k = 0; k < 3; k++) { const q = frac(now * 0.21 + k / 3); comet(x, v => v < 0 ? null : at(P, v), q, 1.9 * sc, GOLD, Math.min(1, q * 9) * Math.min(1, (1 - q) * 12) * 0.85 * on); }
      if (back > 0) for (let k = 0; k < 2; k++) { const q = frac(now * 0.13 + k / 2); comet(x, v => v < 0 ? null : at(ret, v), q, 1.5 * sc, INK, Math.min(1, q * 9) * Math.min(1, (1 - q) * 12) * 0.45 * back); }
      const bump = (b, o2, scale) => Array.from({ length: 41 }, (_, k) => { const q = k / 40; return this.pt(o2, lerp(b.u - half, b.u + half, q), b.a * scale * Math.pow(Math.sin(Math.PI * q), 2)); });
      /* branches that lost stay as faint marks, so nobody tries them again */
      const marks = []; if (!intro) for (let q = 0; q <= p; q++) for (const b of this.rounds[q]) { if (b.win) continue; const a = q < p ? 1 : seg(t, 4.1, 4.7); if (a <= 0) continue; const bp = bump(b, o, 0.55); x.setLineDash([2, 5]); thin(x, bp, 0, 1, INK, 1, 0.24 * a); x.setLineDash([]); marks.push([bp[20], a]); }
      /* this round's branches: grown, checked, tried on a real video, then merged or closed by the views that come back */
      const tags = [], karma = [];
      if (!intro) for (const b of this.rounds[p]) { const e = out(seg(t, 0.1 + b.k * 0.15, 1.2 + b.k * 0.15)); if (e <= 0) continue; const c0 = col(b.who), gone = b.win ? mm : m, bp = bump(b, b.win ? A0 : o, b.win ? 1 : 1 - m * 0.45), ts = seg(t, 2.1 + b.k * 0.05, 2.7 + b.k * 0.05), fb = seg(t, 2.7 + b.k * 0.05, 3.3 + b.k * 0.05), res = seg(t, 3.3 + b.k * 0.05, 3.42 + b.k * 0.05), ap = bp[20], sg = b.a < 0 ? -1 : 1;
        line(x, bp, 0, e, b.win ? mix(c0, GOLD, mm) : c0, lw * 0.85, b.win ? 0.95 * (1 - mm * 0.95) : lerp(0.9, 0.4, res) * (1 - m)); if (e < 1) { dot(x, ...at(bp, e), 2.1 * sc, WHITE, 0.95); riders.push([at(bp, e), b.who]); }
        /* a test video goes out along the branch and on to the end of the recipe */
        if (ts > 0 && ts < 1) dot(x, ...(ts < 0.35 ? at(bp, ts / 0.35) : this.pt(o, lerp(b.u + half, 1, (ts - 0.35) / 0.65))), 2.8 * sc, WHITE, 1);
        /* and its views come back: along the bottom, then up to the branch */
        if (fb > 0 && fb < 1) { const fc = b.win ? GOLD : ROSE, ux = this.retU(ap[0]), q = fb < 0.72 ? at(ret, lerp(0, ux, fb / 0.72)) : [ap[0], lerp(yr, ap[1], (fb - 0.72) / 0.28)]; const ua = fb < 0.72 ? lerp(0, ux, fb / 0.72) : ux, glow = 1 - seg(fb, 0.8, 1); thin(x, ret, 0, ua, fc, 1.6 * sc, 0.75 * glow); if (fb >= 0.72) thin(x, [[ap[0], yr], q], 0, 1, fc, 1.6 * sc, 0.75); dot(x, q[0], q[1], 3.6 * sc, fc, 1); }
        if (res > 0 && res < 1) ring(x, ap[0], ap[1], (5 + 18 * res) * sc, b.win ? GOLD : ROSE, 0.8 * (1 - res), 1.4);
        tags.push({ b: b, x: ap[0], y: ap[1] + sg * 15 * sc, sg: sg, a: seg(e, 0.45, 0.8) * (1 - seg(gone, 0.55, 1)), c: c0, res: res });
        if (b.win) karma.push([this.pt(o, b.u), seg(t, 3.9, 4.1) * (1 - seg(t, 4.7, 5.1)), seg(t, 3.9, 5.1), sg]); }
      x.globalCompositeOperation = 'source-over'; if (glow) { x.globalAlpha = 1; return; }
      /* the start, the step nodes, and the video at the end */
      ring(x, xa, y0, 3 * sc, GOLD, 0.9 * laid, 1.4 * sc);
      U.forEach((u, k) => { const a = intro ? pop(seg(t, 0.2 + k * 0.16, 0.6 + k * 0.16)) : 1; if (a <= 0.02) return; const q = this.pt(o, u), hit = intro ? seg(t, arrive(k), arrive(k) + 0.25) : 1, gold = laid >= 1 ? 1 : seg(laid, u - 0.02, u + 0.02); x.fillStyle = '#0a0f0d'; x.beginPath(); x.arc(q[0], q[1], 4.6 * sc * a, 0, 6.2832); x.fill(); ring(x, q[0], q[1], 4.6 * sc * a, mix(INK, mix(GOLD, WHITE, 0.5), gold), lerp(0.35, 1, hit), 1.6 * sc); if (hit > 0 && hit < 1) ring(x, q[0], q[1], (5 + 14 * hit) * sc, INK, 0.7 * (1 - hit), 1.2); });
      const ca = intro ? ease(seg(t, 0.9, 1.5)) : 1, pulse = intro ? bell(seg(t, 6.15, 6.9)) : Math.max(bell(seg(t, 2.6, 3.1)), bell(seg(t, 3.8, 4.7)));
      if (ca > 0) { const cx0 = xb, cy0 = y0 - chh / 2, cc = mix(INK, GOLD, on), rr = 7 * sc; x.fillStyle = 'rgba(8,12,10,' + (0.9 * ca).toFixed(3) + ')'; x.beginPath(); if (x.roundRect) x.roundRect(cx0, cy0, cw, chh, rr); else x.rect(cx0, cy0, cw, chh); x.fill(); x.strokeStyle = rgba(cc, (0.4 + 0.45 * on) * ca); x.lineWidth = 1.3; x.stroke();
        if (pulse > 0) { x.strokeStyle = rgba(GOLD, 0.55 * pulse); x.lineWidth = 1.5; x.beginPath(); const g = 5 * sc * pulse + 2; if (x.roundRect) x.roundRect(cx0 - g, cy0 - g, cw + 2 * g, chh + 2 * g, rr + g); else x.rect(cx0 - g, cy0 - g, cw + 2 * g, chh + 2 * g); x.stroke(); }
        const z = chh * 0.2; x.fillStyle = rgba(cc, (0.45 + 0.5 * on) * ca); x.beginPath(); x.moveTo(xc - z * 0.75, y0 - z); x.lineTo(xc + z, y0); x.lineTo(xc - z * 0.75, y0 + z); x.closePath(); x.fill();
        const fn = Math.round((small ? 15 : 20) * Math.max(0.92, sc)); label(x, small ? 'views' : 'views per video', xc, cy0 - 12, INK, 0.62 * ca, fs); if (on > 0) label(x, (Math.round(vw / 10) * 10).toLocaleString('en'), xc, cy0 - 17 - fs * 0.5 - fn * 0.5, GOLD, on, fn, { w: 600 }); }
      if (back > 0) label(x, small ? 'views come back' : 'real views come back, and decide what stays', (xa + xc) / 2, yr, INK, 0.75 * back, fs, { box: true });
      marks.forEach(mk => cross(x, mk[0][0], mk[0][1], 3.2 * sc, INK, 0.45 * mk[1]));
      notes.forEach(q => { if (q.a <= 0.01) return; if (q.bad) cross(x, q.p[0], q.p[1], 3.8 * sc, ROSE, q.a); else tick(x, q.p[0], q.p[1] + q.sg * 12 * sc, 3.8 * sc, MINT, q.a); if (!small) label(x, q.bad ? 'fails' : 'fixed by another agent', q.p[0], q.p[1] + q.sg * (q.bad ? 17 : 29) * sc, q.bad ? ROSE : MINT, q.a, fs, { box: true }); });
      if (laid > 0.05) label(x, small ? 'main' : 'main branch', small ? xa + 8 : xa - 2, small ? y0 + 13 : y0 - 15 * sc, GOLD, 0.95 * laid, small ? fs : fs + 1, { align: 'left', w: 600 });
      tags.forEach(g => { if (g.a <= 0.01) return; const b = g.b, row = fs + 8, y1 = g.sg < 0 ? g.y - row : g.y, y2 = g.sg < 0 ? g.y : g.y + row, txt = (b.pct > 0 ? '+' : '−') + Math.abs(b.pct) + '%', chk = seg(t, 1.25, 1.4);
        const ticks = (cx, cy, gap) => [MINT, col(b.chk[0]), col(b.chk[1])].forEach((cc, j) => tick(x, cx + (j - 1) * gap, cy, 3.3 * sc, cc, g.a * pop(seg(t, 1.4 + 0.22 * j, 1.6 + 0.22 * j))));
        if (small) { if (g.res > 0) label(x, txt, g.x, g.y, b.win ? GOLD : ROSE, g.a * g.res, fs, { w: 600, box: true }); else if (chk > 0) ticks(g.x, g.y, 11 * sc); return; }
        label(x, b.name, g.x, y1, g.c, g.a, fs, { box: true });
        if (g.res > 0) label(x, txt + ' views' + (b.win ? '  merge' : '  close'), g.x, y2, b.win ? GOLD : ROSE, g.a * g.res, fs, { w: 600, box: true });
        else if (chk > 0) { const tw = label(x, 'checks       ', g.x, y2, INK, g.a * 0.7, fs, { box: true }), cw2 = tw / 13; ticks(g.x - tw / 2 + 9.7 * cw2, y2, 2.1 * cw2); }
        else label(x, b.what, g.x, y2, INK, g.a * 0.62, fs - 1, { sans: true, box: true }); });
      karma.forEach(k => label(x, '+ Karma', k[0][0], k[0][1] - k[3] * (20 + 9 * k[2]) * sc, GOLD, k[1], fs, { w: 600 }));
      /* each line that is still growing is an agent at work */
      riders.forEach(q => mush(x, q[0][0], q[0][1] - 12 * sc, 6.4 * sc, col(q[1]), { k: 1, plain: true }));
      const hs = Math.max(0.92, sc); label(x, intro && t < 1.35 ? 'One video, five steps' : Y_TITLE[intro ? 0 : p + 1], 16, 20, INK, 0.9 * (intro ? 1 - bell(seg(t, 1.15, 1.55)) : 1), Math.round(13 * hs), { align: 'left', sans: true, w: 600 });
      x.globalAlpha = 1;
    }
  }

  /* Each scene is up to three canvases, one over the other. At the bottom, whatever does not move, drawn once. Over it
     the glow: the moving lights drawn again, small and fat, then halved and halved again and laid back over themselves,
     which spreads them into a soft light for almost no work. On top the picture itself, sharp. */
  function mount(el) {
    const cfg = JSON.parse(el.dataset.net), cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), eng = cfg.mode === 'recipe' ? new Recipe(cfg) : cfg.mode === 'compare' ? new Compare(cfg) : cfg.mode === 'outro' ? new Outro(cfg) : cfg.mode === 'idea' ? new Fungus(cfg) : new Hero(cfg), phr = Array.from(el.querySelectorAll('[data-phrases] span')), list = Array.from(el.querySelectorAll('[data-steps] li')), tabs = Array.from(el.querySelectorAll('[data-steps] button'));
    const still = root.matchMedia('(prefers-reduced-motion: reduce)').matches; let w = 0, h = 0, seen = false, raf = 0, phrase = -2, step = -1, shift = 0, held = null, last = 0, n = 0, back = null; eng.el = el;
    const glow = document.createElement('canvas'), gx = glow.getContext('2d'), G = [0, 1, 2].map(() => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; }); glow.className = 'net-glow'; glow.setAttribute('aria-hidden', 'true'); cv.parentNode.insertBefore(glow, cv);
    const fit = () => { const b = cv.getBoundingClientRect(); if (b.width < 40) return; let d = Math.min(2, root.devicePixelRatio || 1); if (eng.maxPx && b.width * b.height * d * d > eng.maxPx) d = Math.max(1, Math.sqrt(eng.maxPx / (b.width * b.height))); w = b.width; h = b.height; cv.width = Math.round(w * d); cv.height = Math.round(h * d); ctx.setTransform(d, 0, 0, d, 0, 0);
      const k = w * h > 700000 ? 0.4 : 0.5; glow.width = Math.max(4, Math.round(w * k)); glow.height = Math.max(4, Math.round(h * k)); G.forEach((g, i) => { g[0].width = Math.max(1, glow.width >> i); g[0].height = Math.max(1, glow.height >> i); }); G[0][1].setTransform(glow.width / w, 0, 0, glow.height / h, 0, 0);
      eng.init(w, h, d); if (eng.back !== back) { if (back) back.remove(); back = eng.back || null; if (back) { back.className = 'net-back'; back.setAttribute('aria-hidden', 'true'); cv.parentNode.insertBefore(back, glow); } } n = 0; kick(); };
    const kick = () => { if (!raf && seen && w) raf = requestAnimationFrame(frame); };
    const frame = now => { raf = 0; if (!seen) return; last = still ? (held === null ? eng.still() : held) : now / 1000 + shift; const c = eng.clock(last, still); eng.frame(ctx, c);
      if (n++ % 2 === 0 || still) {                                  // the glow moves slowly enough to be drawn every other frame
        GLOW = true; eng.frame(G[0][1], c, true); GLOW = false; const A = G[0][0], B = G[1][0], C = G[2][0], bx = G[1][1], cx = G[2][1];
        bx.globalCompositeOperation = 'copy'; bx.globalAlpha = 1; bx.drawImage(A, 0, 0, B.width, B.height); cx.globalCompositeOperation = 'copy'; cx.drawImage(B, 0, 0, C.width, C.height);
        bx.globalCompositeOperation = 'lighter'; bx.globalAlpha = 0.9; bx.drawImage(C, 0, 0, B.width, B.height);
        gx.globalCompositeOperation = 'copy'; gx.globalAlpha = 0.55; gx.drawImage(A, 0, 0); gx.globalCompositeOperation = 'lighter'; gx.globalAlpha = 0.8; gx.drawImage(B, 0, 0, glow.width, glow.height); }
      if (c.phrase !== phrase) { phrase = c.phrase; phr.forEach((s, i) => s.classList.toggle('on', i === phrase)); }
      if (c.step !== undefined && c.step !== step) { step = c.step; list.forEach((s, i) => s.classList.toggle('on', i === step)); tabs.forEach((b, i) => b.setAttribute('aria-current', i === step ? 'step' : 'false')); }
      if (!still) kick(); };
    /* a scene can be asked to begin again, when the part of the page it is in is opened */
    el.addEventListener('net:restart', () => { shift = -performance.now() / 1000; held = null; n = 0; fit(); });
    /* a step can be picked: the scene moves to the moment that step begins */
    tabs.forEach((b, i) => b.addEventListener('click', () => { if (!eng.seek) return; const to = eng.seek(i, last); if (still) { held = to; kick(); } else shift += to - last; }));
    new ResizeObserver(fit).observe(cv); new IntersectionObserver(es => { seen = es[0].isIntersecting; kick(); }, { rootMargin: '80px' }).observe(cv); fit();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  }
  root.MyceliumNetwork = { mount: mount };
  const go = () => document.querySelectorAll('[data-net]').forEach(mount);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})(window);
