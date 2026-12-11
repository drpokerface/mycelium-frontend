/* The Mycelium terminal scene: what your terminal shows when you paste the one line.

   The line is typed. The installer ticks off its five steps. Three short lines confirm the connection, and then a
   pathway is laid in coloured stretches by many agents at once, joins into one, grows side branches, and keeps being
   refined by small detours: the ones that help are taken in and the rest draw back. A small mushroom shows that your
   agent is working, and the Karma count rises.

   Everything is drawn the way a terminal draws: a fixed grid of characters. The pathway is braille dots (2 x 4 dots
   and one colour per character), the mushroom is half blocks, the rest is text. There is no glow and no blur, and
   the picture is redrawn 15 times a second. Every frame is a pure function of time, so it can be drawn
   anywhere. The agent and Karma numbers are invented. */
(function (root) {
  'use strict';
  const BOOT = 8.7, INTRO = 4.2, RT = 4.4, ROUNDS = 6, TAIL = 1.0, CYCLE = BOOT + INTRO + RT * ROUNDS + TAIL;
  const IP = [0, 1.0, 3.2, 4.2];                 // first pathway: start points appear, stretches are laid, they join
  const RP = [0, 1.7, 2.6, 3.5, 4.4];            // one round: detours grow, are tested, the best are taken in, flow
  const NET = (root.MYCELIUM && root.MYCELIUM.network) || 'drpokerface/mycelium-network';
  const CURL = 'curl -fsSL https://raw.githubusercontent.com/' + NET + '/main/install.sh | bash';
  const OK2 = '23 agents actively working on this network', OK3 = 'agents share the work and keep refining the optimal pathway';
  /* the opening: the one line is typed, the installer ticks off its five steps, and the live view takes over */
  const INSTALL = ['tools ready: Python, Git and Docker', 'signed in to GitHub', 'Mycelium code downloaded', 'a free model, running on your computer', 'joined the network, your agent is starting'], DONE = 'installed, signed in, agent started';
  const TYPE_AT = 0.4, TYPE_END = 1.9, STEP_AT = 2.2, STEP_PER = 0.8, DONE_AT = STEP_AT + STEP_PER * INSTALL.length, OK_AT = [DONE_AT + 0.7, DONE_AT + 1.15, DONE_AT + 1.6], STATUS_AT = OK_AT[2] + 0.3;

  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, lerp = (a, b, k) => a + (b - a) * k;
  const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); }, out = v => 1 - Math.pow(1 - clamp(v), 3);
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const at = (pts, u) => { const m = pts.length - 1, f = clamp(u) * m, i = Math.min(m - 1, Math.floor(f)), k = f - i; return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]; };
  const rgb = (r, g, b) => [r / 255, g / 255, b / 255];

  /* where the scene is: typing and connecting, laying the first pathway, or which round of refinement */
  const clock = (now, loop) => {
    const tc = loop ? now % CYCLE : Math.max(0, now), end = loop ? 1 - ease(seg(tc, CYCLE - 0.55, CYCLE)) : 1, fade = ease(seg(tc, BOOT, BOOT + 0.45)) * end;
    if (tc < BOOT) return { now: now, tc: tc, boot: true, round: 0, t: tc, phrase: 0, fade: 0, end: 1 };
    const q0 = tc - BOOT; if (q0 < INTRO) return { now: now, tc: tc, intro: true, round: 0, t: q0, phrase: 1, fade: fade, end: end };
    const q = q0 - INTRO, round = Math.floor(q / RT), t = q - round * RT;
    return { now: now, tc: tc, round: round, t: t, phrase: t >= RP[1] && t < RP[3] ? 2 : 1, fade: fade, end: end };
  };
  /* the Karma count: it ticks up slowly while the agent works and jumps when a detour is kept */
  const KEPT = [RP[1] + 0.6, RP[1] + 0.95];
  const stats = c => {
    let k = 128, gain = '';
    if (c.intro) k += Math.floor(c.t / 1.4);
    else if (!c.boot) { const t = c.t; k = 131 + c.round * 9 + Math.floor(t / 1.5) + (t >= KEPT[0] ? 4 : 0) + (t >= KEPT[1] ? 2 : 0); gain = t >= KEPT[0] && t < KEPT[1] ? '+4' : t >= KEPT[1] && t < KEPT[1] + 0.8 ? '+2' : ''; }
    return { karma: k, gain: gain, dots: '.'.repeat(Math.floor(c.now * 2.2) % 4) };
  };
  const RING = [rgb(110, 231, 183), rgb(34, 211, 238), rgb(96, 165, 250), rgb(167, 139, 250), rgb(232, 121, 249), rgb(244, 114, 182), rgb(251, 191, 96)];
  const hue = now => { const f = now * 0.4, i = Math.floor(f) % RING.length, k = ease(f - Math.floor(f)), a = RING[i], b = RING[(i + 1) % RING.length]; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; };

  /* ---- the dots: three grids of light (red, green, blue), one cell per braille dot ---- */
  class Field {
    constructor(cols, rows) { this.cols = cols; this.rows = rows; this.R = new Float32Array(cols * rows); this.G = new Float32Array(cols * rows); this.B = new Float32Array(cols * rows); }
    clear() { this.R.fill(0); this.G.fill(0); this.B.fill(0); }
    dot(nx, ny, c, v, r) {                       // a braille dot is on or off, so fine lines go to the nearest dot
      const cols = this.cols, rows = this.rows, R = this.R, G = this.G, B = this.B, x = nx * (cols - 1), y = ny * (rows - 1);
      if (!(r > 0.6)) { const X = Math.round(x), Y = Math.round(y); if (X < 0 || Y < 0 || X >= cols || Y >= rows) return; const i = Y * cols + X; R[i] += c[0] * v; G[i] += c[1] * v; B[i] += c[2] * v; return; }
      r *= 1.3; const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(cols - 1, Math.ceil(x + r)), y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(rows - 1, Math.ceil(y + r));
      for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) { const d = Math.hypot(cx - x, cy - y) / r; if (d < 1) { const w = v * (1 - d) * (1 - d), i = cy * cols + cx; R[i] += c[0] * w; G[i] += c[1] * w; B[i] += c[2] * w; } }
    }
    stroke(pts, u0, u1, c, level, r) {
      if (u1 <= u0) return; let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot((pts[i][0] - pts[i - 1][0]) * this.cols, (pts[i][1] - pts[i - 1][1]) * this.rows);
      const step = r > 1.2 ? r * 0.5 : 0.6, n = Math.max(2, Math.ceil((u1 - u0) * len / step)), m = pts.length - 1, v = level * (r > 0.6 ? 0.5 * step / 0.6 : 0.62);
      for (let s = 0; s <= n; s++) { const f = (u0 + (u1 - u0) * s / n) * m, i = Math.min(m - 1, Math.floor(f)), k = f - i; this.dot(lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k), c, v, r); }
    }
    ring(nx, ny, rad, c, v, asp) { const n = Math.max(12, Math.round(rad * this.rows * 7)); for (let i = 0; i < n; i++) { const a = i / n * 6.2832; this.dot(nx + Math.cos(a) * rad / asp, ny + Math.sin(a) * rad, c, v, 0); } }
  }

  /* ---- the pathway ---- */
  const WHITE = [1, 1, 1], HOT = [1, 0.93, 0.74];
  const SPEC = [rgb(110, 231, 183), rgb(45, 212, 191), rgb(34, 211, 238), rgb(56, 189, 248), rgb(96, 165, 250), rgb(129, 140, 248), rgb(167, 139, 250), rgb(232, 121, 249), rgb(244, 114, 182)];
  const SAMPLES = 112, THICK = 1.6;
  class Pathway {
    constructor(opts, asp) {
      const r = rng(opts.seed * 6007), N = this.N = opts.stretches, n = SAMPLES; this.asp = asp; this.x = u => lerp(0.05, 0.95, u);
      this.pal = i => SPEC[Math.round(i * (SPEC.length - 1) / Math.max(1, N - 1))];
      /* an uneven, wandering line through a handful of random points */
      const K = 8, ky = Array.from({ length: K }, (_, k) => k === K - 1 ? 0 : (r() - 0.5) * 0.34), o0 = new Float32Array(n + 1);
      for (let j = 0; j <= n; j++) { const f = j / n * (K - 1), i = Math.min(K - 2, Math.floor(f)), s = f - i, p0 = ky[Math.max(0, i - 1)], p1 = ky[i], p2 = ky[i + 1], p3 = ky[Math.min(K - 1, i + 2)]; o0[j] = 0.5 * (2 * p1 + (p2 - p0) * s + (2 * p0 - 5 * p1 + 4 * p2 - p3) * s * s + (3 * p1 - p0 - 3 * p2 + p3) * s * s * s) + 2.1 * (0.008 * Math.sin(j / n * 31 + ky[0] * 40) + 0.005 * Math.sin(j / n * 57 + ky[1] * 40)) * Math.min(1, (n - j) / 8); }
      this.u = Array.from({ length: N }, (_, i) => clamp((i + 0.5) / N + (r() - 0.5) * 0.5 / N));          // where each agent starts its stretch
      this.b = Array.from({ length: N + 1 }, (_, i) => i === 0 ? 0 : i === N ? 1 : (this.u[i - 1] + this.u[i]) / 2);
      const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
      this.lay = new Array(N); shuffle(Array.from({ length: N }, (_, i) => i)).forEach((i, k) => { this.lay[i] = k; });
      /* side branches: each leans the way the flow runs, may fork, and is anchored to a point of the pathway */
      this.tw = [];
      for (let k = 0, NB = opts.branches; k < NB; k++) { const segs = [], side = k % 2 ? 1 : -1;
        const grow = (x, y, ang, len, depth, t0) => { const pts = [[x, y]], curl = (r() - 0.5) * 0.9, st = 7; for (let j = 0; j < st; j++) { ang += curl * 0.11 + (r() - 0.5) * 0.3; x += Math.cos(ang) * len / st / asp; y += Math.sin(ang) * len / st; pts.push([x, y]); if (depth < 2 && r() < (depth ? 0.1 : 0.27)) grow(x, y, ang + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.5), len * (0.5 + r() * 0.25), depth + 1, t0 + (1 - t0) * (j + 1) / (st + 1)); } segs.push({ pts: pts, t0: t0, depth: depth }); };
        grow(0, 0, side * (0.7 + r() * 0.75), 0.13 + r() * 0.15, 0, 0);
        this.tw.push({ u: 0.04 + 0.92 * (k + 0.15 + r() * 0.7) / NB, segs: segs, ph: r() * 6.28, sp: 0.3 + r() * 0.35 }); }
      /* every round a few detours grow out of the pathway at different places; the two that help most are taken in */
      this.O = [o0]; this.bumps = [];
      for (let p = 0; p < (opts.rounds || ROUNDS); p++) {
        const cur = this.O[p], next = Float32Array.from(cur), w0 = (1 + 3 * p) % N, wins = [w0, (w0 + Math.floor(N / 2)) % N], list = [], want = 4 + (r() < 0.5 ? 1 : 0);
        const order = wins.concat(shuffle(Array.from({ length: N }, (_, i) => i).filter(i => wins.indexOf(i) < 0)));
        for (const i of order) {
          const win = wins.indexOf(i); if (list.length >= want) break;
          const w = (win >= 0 ? 1.8 + r() * 0.6 : 1.1 + r() * 0.6) / N, mid = this.u[i] + (r() - 0.5) * 0.3 / N, ua = clamp(Math.max(0.03, mid - w / 2)), ub = Math.min(0.97, Math.max(ua + 0.09, mid + w / 2)), base = this.off(cur, (ua + ub) / 2);
          let a = (win >= 0 ? 0.12 + r() * 0.035 : 0.075 + r() * 0.045) * (r() < 0.5 ? -1 : 1);
          const ok = s => Math.abs(base + s) <= 0.255 && !list.some(q => (q.a > 0) === (s > 0) && ua < q.ub + 0.05 && ub > q.ua - 0.05);
          if (!ok(a)) a = -a; if (!ok(a)) { if (win < 0) continue; if (Math.abs(base + a) > Math.abs(base - a)) a = -a; }
          list.push({ i: i, ua: ua, ub: ub, a: a, win: win });
          if (win >= 0) for (let j = 0; j <= n; j++) { const u = j / n; if (u > ua && u < ub) next[j] += a * Math.pow(Math.sin(Math.PI * (u - ua) / (ub - ua)), 2); }
        }
        shuffle(list.map((_, k) => k)).forEach((k, q) => { list[q].k = k; });
        this.bumps.push(list); this.O.push(next);
      }
    }
    off(o, u) { const f = clamp(u) * SAMPLES, i = Math.min(SAMPLES - 1, Math.floor(f)); return lerp(o[i], o[i + 1], f - i); }
    path(o) { const pts = new Array(SAMPLES + 1); for (let j = 0; j <= SAMPLES; j++) pts[j] = [this.x(j / SAMPLES), 0.5 + o[j]]; return pts; }
    colours(F, pts, u0, u1) { for (let i = 0; i < this.N; i++) { const a = Math.max(u0, this.b[i]), b = Math.min(u1, this.b[i + 1]); if (b > a) F.stroke(pts, a, b, this.pal(i), 0.95, THICK); } }
    twigs(F, pts, grown, now) {
      for (const w of this.tw) { const A = at(pts, w.u), g = grown * (0.8 + 0.2 * Math.sin(now * w.sp + w.ph)); let i = 0; while (i < this.N - 1 && w.u > this.b[i + 1]) i++; const col = this.pal(i);
        for (const s of w.segs) { const gg = clamp((g - s.t0) / (1 - s.t0 + 0.001)); if (gg <= 0.03) continue; const P = s.pts.map(q => [A[0] + q[0], A[1] + q[1]]), lv = 0.46 / (1 + s.depth * 0.22); F.stroke(P, 0, gg, col, lv, 0); F.dot(...at(P, gg), WHITE, lv * 1.5, 0); } }
    }
    frame(F, c) {
      F.clear(); if (c.boot) return; const now = c.now, N = this.N, asp = this.asp, cy = 0.5;
      if (c.intro) {
        const t = c.t, o = this.O[0], pts = this.path(o), span = (IP[2] - IP[1] - 0.9) / (N - 1), f = seg(t, IP[2], IP[2] + 0.6);
        for (let i = 0; i < N; i++) {             // the pathway appears at many places at once, each stretch in its own colour
          const col = this.pal(i), L = this.lay[i], P = at(pts, this.u[i]), s = out(seg(t, 0.08 + L * 0.085, 0.5 + L * 0.085)), Ti = IP[1] + L * span, g2 = ease(seg(t, Ti, Ti + 0.85));
          if (s > 0 && g2 <= 0) { F.dot(P[0], P[1], col, s * (0.9 + 0.25 * Math.sin(now * 5 + i)), 1.5); const z = seg(t, 0.08 + L * 0.085, 0.9 + L * 0.085); if (z < 1) F.ring(P[0], P[1], 0.014 + z * 0.04, col, 0.7 * (1 - z), asp); }
          if (g2 > 0) { const uL = lerp(this.u[i], this.b[i], g2), uR = lerp(this.u[i], this.b[i + 1], g2); F.stroke(pts, uL, uR, col, 0.95, THICK);
            if (g2 < 1) { F.dot(...at(pts, uL), WHITE, 1.1, 1.5); F.dot(...at(pts, uR), WHITE, 1.1, 1.5); } else { const z = seg(t, Ti + 0.85, Ti + 1.25); if (z < 1 && i < N - 1) F.ring(this.x(this.b[i + 1]), cy + this.off(o, this.b[i + 1]), 0.012 + z * 0.03, WHITE, 0.7 * (1 - z), asp); } }
        }
        this.twigs(F, pts, ease(seg(t, IP[2] + 0.1, IP[3])) * Math.min(1, f * 3), now);
        if (f > 0 && f < 1) F.dot(...at(pts, f), HOT, 1.8, 2.6);                 // the stretches become one pathway and flow starts
        if (f >= 1) { const g = pts[SAMPLES], q = seg(t, IP[2] + 0.6, IP[3] + 0.3); F.ring(g[0], g[1], 0.03 + q * 0.11, WHITE, 0.8 * (1 - q), asp); for (let i = 0; i < 4; i++) F.dot(...at(pts, ((t - IP[2]) * 0.45 + i / 4) % 1), HOT, 0.9, 1.2); }
        return;
      }
      const p = Math.min(this.bumps.length - 1, c.round), t = c.t, m = ease(seg(t, RP[2], RP[3])), mm = ease(seg(t, RP[1] + 0.15, RP[3] - 0.15)), bb = seg(t, RP[3], RP[4]);
      const A0 = this.O[p], A1 = this.O[p + 1], o = new Float32Array(SAMPLES + 1); for (let j = 0; j <= SAMPLES; j++) o[j] = A0[j] + (A1[j] - A0[j]) * mm;
      const pts = this.path(o);
      this.twigs(F, pts, 1, now); this.colours(F, pts, 0, 1);
      for (let i = 0; i < 5; i++) F.dot(...at(pts, (now * 0.21 + i / 5) % 1), HOT, 0.9, 1.15);                     // the flow never stops
      for (const b of this.bumps[p]) {
        const col = this.pal(b.i), e = out(seg(t, 0.08 + b.k * 0.16, 1.0 + b.k * 0.16)); if (e <= 0 || (b.win < 0 && m >= 1)) continue;
        const live = b.win >= 0 ? 1 : 1 - m;
        const bp = Array.from({ length: 41 }, (_, k) => { const s = k / 40, u = lerp(b.ua, b.ub, s), h = b.a * Math.pow(Math.sin(Math.PI * s), 2); return [this.x(u), cy + (b.win >= 0 ? this.off(A0, u) + h : this.off(o, u) + h * live)]; });
        const ts = seg(t, RP[1] + 0.05 + b.k * 0.05, RP[1] + 0.45 + b.k * 0.05), tested = seg(t, RP[1] + 0.45 + b.k * 0.05, RP[1] + 0.7 + b.k * 0.05);
        if (b.win >= 0) F.stroke(bp, 0, e, col, 0.9 * (1 - mm * 0.95), 1.3 + 0.3 * tested);          // kept: the pathway moves onto it
        else F.stroke(bp, 0, e, col, lerp(0.8, 0.45, tested) * (1 - m * 0.6), 1.1);                    // not kept: it draws back
        if (e < 1) F.dot(...at(bp, e), WHITE, 0.95, 1.35);
        if (ts > 0 && ts < 1) F.dot(...at(bp, ts), WHITE, 1.3, 1.7);
      }
      const g = pts[SAMPLES]; F.dot(g[0], g[1], WHITE, 0.8 + 0.2 * Math.sin(now * 5), 1.9);
      if (bb > 0) { const q = Math.min(1, bb * 1.25); F.dot(...at(pts, ease(q)), HOT, 1.7, 2.6); if (bb > 0.7) { const z = (bb - 0.7) / 0.3; F.ring(g[0], g[1], 0.03 + z * 0.11, WHITE, 0.8 * (1 - z), asp); } }
    }
  }

  /* ---- the mushroom: a small character in half blocks. It blinks, and bobs by half a row. ----
     # cap   h cap highlight   d cap shadow   w spot   o face   s face shadow   e eye   k eye sparkle   p cheek   m mouth */
  const MUSH = [
    '.....######.....',
    '...##hh######...',
    '..#hhww#######..',
    '.##h#ww####ww##.',
    '.##########ww##.',
    '###ww##########d',
    '###ww#######w#dd',
    '.dddddddddddddd.',
    '..oooooooooooo..',
    '..ooekooooekoo..',
    '..ooeeooooeeoo..',
    '..opoomoomoops..',
    '..ooooommoooos..',
    '...ssssssssss...'];
  const MW = MUSH[0].length, MH = MUSH.length;
  const TXT = [205, 214, 208], DIM = [104, 120, 114], GOLDT = [255, 214, 138], HONEY = [196, 150, 78], OKC = [110, 231, 183], WHT = [240, 244, 240], NETC = [125, 211, 252];
  const wrap = (s, n) => { const outl = []; let line = ''; s.split(' ').forEach(w => { if (line && (line + ' ' + w).length > n) { outl.push(line); line = w; } else line = line ? line + ' ' + w : w; }); outl.push(line); return outl; };

  /* ---- one screen of characters ---- */
  const DEFAULTS = { cols: 100, rows: 27, layout: 'side', seed: 21, stretches: 6, branches: 6 };
  const COMPACT = { cols: 78, rows: 25, stretches: 5, branches: 5, seed: 21 };   // for a narrower box, such as half a page
  const NARROW = { cols: 56, rows: 32, layout: 'stack' };
  class Scene {
    constructor(opts) {
      const o = this.o = Object.assign({}, DEFAULTS, opts), C = o.cols, R = o.rows;
      this.pre = CURL.length > C - 4 ? CURL.slice(0, C - 5) + '…' : CURL; this.ok3 = wrap(OK3, C - 4); const r0 = 5 + this.ok3.length;
      const g = this.reg = o.layout === 'bare' ? { c0: 0, r0: 0, pc: C, pr: R } : o.layout === 'side' ? { c0: 1, r0: r0, pc: C - 34, pr: R - r0 - 1 } : { c0: 1, r0: r0, pc: C - 2, pr: R - r0 - 2 - Math.ceil(MH / 2) };
      this.F = new Field(g.pc * 2, g.pr * 4); this.path = new Pathway(o, g.pc / (g.pr * 2));
    }
    /* draw the screen as it is `time` seconds into the scene, into a w x h box at the origin of ctx */
    draw(x, w, h, time, loop) {
      const o = this.o, c = clock(time, loop), st = stats(c), F = this.F, C = o.cols, Rw = o.rows, cw = w / C, ch = h / Rw, g = this.reg, E = c.end, bare = o.layout === 'bare', fade = bare ? E : c.fade;
      this.path.frame(F, c);
      /* the pathway: every character takes the colour of its brightest dot */
      const W = F.cols, R = F.R, G = F.G, B = F.B, ox = g.c0 * cw, oy = g.r0 * ch, rad = cw * 0.21, on = [];
      for (let cy = 0; cy < g.pr; cy++) for (let cx = 0; cx < g.pc; cx++) {
        let best = 0, bi = 0; on.length = 0;
        for (let dy = 0; dy < 4; dy++) for (let dx = 0; dx < 2; dx++) { const i = (cy * 4 + dy) * W + cx * 2 + dx, r = R[i], g2 = G[i], b = B[i], m = r > g2 ? (r > b ? r : b) : (g2 > b ? g2 : b); if (m > 0.18) on.push(dx, dy); if (m > best) { best = m; bi = i; } }
        if (!on.length) continue;
        const gn = best * 1.5, lum = (gn >= 1 ? 1 : 0.32 + 0.68 * gn) * fade, hot = best > 1 ? Math.min(0.6, (best - 1) * 0.5) * fade : 0, k = lum / best;
        x.fillStyle = 'rgb(' + Math.min(255, (R[bi] * k + hot) * 255 | 0) + ',' + Math.min(255, (G[bi] * k + hot) * 255 | 0) + ',' + Math.min(255, (B[bi] * k + hot) * 255 | 0) + ')'; x.beginPath();
        for (let q = 0; q < on.length; q += 2) { const px = ox + (cx + 0.27 + on[q] * 0.46) * cw, py = oy + (cy + 0.14 + on[q + 1] * 0.24) * ch; x.moveTo(px + rad, py); x.arc(px, py, rad, 0, 6.2832); }
        x.fill();
      }
      if (bare) return c;
      /* everything else is ordinary text, one character per cell */
      x.font = '500 ' + (cw / 0.6).toFixed(2) + 'px "Geist Mono", ui-monospace, monospace'; x.textBaseline = 'middle'; x.textAlign = 'center';
      const put = (row, col, str, colr, a) => { a = (a === undefined ? 1 : a) * E; if (!str) return col; if (a <= 0.03) return col + str.length; x.fillStyle = 'rgb(' + (colr[0] * a | 0) + ',' + (colr[1] * a | 0) + ',' + (colr[2] * a | 0) + ')'; for (let k = 0; k < str.length; k++) if (str[k] !== ' ') x.fillText(str[k], (col + k + 0.5) * cw, (row + 0.54) * ch); return col + str.length; };
      const T = c.tc, live = !c.boot, n0 = this.pre.length, k = live ? n0 : Math.round(seg(T, TYPE_AT, TYPE_END) * n0), sa = live ? 1 : seg(T, STATUS_AT, STATUS_AT + 0.5), soft = live ? 0.82 : 1;
      const typed = live ? 1 : seg(T, DONE_AT, DONE_AT + 0.5); put(0, 1, '$', typed < 1 ? OKC : DIM, lerp(1, 0.8, typed)); put(0, 3, this.pre.slice(0, k), typed < 1 ? WHT : DIM, lerp(1, 0.8, typed));
      if (!live && T < TYPE_END + 0.25 && (T > TYPE_AT && T < TYPE_END || Math.floor(T * 2.6) % 2 === 0)) { x.fillStyle = 'rgb(205,214,208)'; x.fillRect((3 + k) * cw + 1, 0.12 * ch, cw - 2, ch * 0.8); }
      if (!live && T < DONE_AT + 0.45) { const fa = 1 - seg(T, DONE_AT + 0.1, DONE_AT + 0.45); INSTALL.forEach((ln, i) => { const t0 = STEP_AT + i * STEP_PER; if (T < t0) return; const done = T >= t0 + STEP_PER * 0.7; put(2 + i, 1, done ? '✓' : '-\\|/'[Math.floor(T * 11) % 4], done ? OKC : GOLDT, fa); put(2 + i, 3, ln, done ? TXT : WHT, fa * (done ? 0.85 : 1)); }); }
      const sum = live ? 1 : seg(T, DONE_AT + 0.3, DONE_AT + 0.65); if (sum > 0) { put(1, 1, '✓', OKC, sum * 0.7); put(1, 3, DONE, DIM, sum * 0.95); }
      if (live || T >= OK_AT[0]) { put(2, 1, '✓', OKC); const q = put(2, 3, 'connected to network ', TXT, soft); put(2, q, NET, NETC, soft); }
      if (live || T >= OK_AT[1]) { put(3, 1, '✓', OKC); const q = put(3, 3, '23', WHT, soft); put(3, q, OK2.slice(2), TXT, soft); }
      if (live || T >= OK_AT[2]) { put(4, 1, '✓', OKC); this.ok3.forEach((ln, i) => put(4 + i, 3, ln, TXT, soft)); }
      /* the status: the mushroom, that your agent is working, and the Karma count */
      const cap = hue(c.now), dots = st.dots, num = st.gain ? WHT : GOLDT, work = 'your agent is working', kt = 'karma tokens accumulated', ks = String(st.karma);
      const blink = (c.now % 3.7) > 3.52, bob = live && Math.floor(c.now * 1.25) % 2 ? 0.5 : 0, a = sa * E;
      const shade = { '#': cap, h: [lerp(cap[0], 1, 0.4), lerp(cap[1], 1, 0.4), lerp(cap[2], 1, 0.4)], d: [cap[0] * 0.68, cap[1] * 0.68, cap[2] * 0.68], w: [1, 1, 1], o: [0.96, 0.93, 0.87], s: [0.8, 0.76, 0.69], e: [0.09, 0.11, 0.1], k: [1, 1, 1], p: [1, 0.62, 0.68], m: [0.5, 0.26, 0.26] };
      const mush = (row, col) => { if (a <= 0.03) return; for (let y = 0; y < MH; y++) for (let q = 0; q < MW; q++) { let ch2 = MUSH[y][q]; if (ch2 === '.') continue; if (blink && y === 9 && (ch2 === 'e' || ch2 === 'k')) ch2 = 'o'; const v = shade[ch2]; x.fillStyle = 'rgb(' + (v[0] * 255 * a | 0) + ',' + (v[1] * 255 * a | 0) + ',' + (v[2] * 255 * a | 0) + ')'; x.fillRect((col + q) * cw, (row + y / 2 - bob) * ch, cw + 0.4, ch / 2 + 0.4); } };
      const capT = [cap[0] * 255, cap[1] * 255, cap[2] * 255];
      if (o.layout === 'side') {
        x.fillStyle = 'rgba(240,234,221,' + (0.12 * a).toFixed(3) + ')'; x.fillRect((g.pc + 3.5) * cw, g.r0 * ch, 1, g.pr * ch);
        const mid = g.pc + 19, r1 = g.r0 + Math.max(1, Math.floor((g.pr - 15) / 2)); mush(r1 + 1, mid - MW / 2 + 1);
        let q = put(r1 + 10, mid - 10, work, TXT, sa); put(r1 + 10, q, dots, capT, sa);
        put(r1 + 12, mid - 11, kt, HONEY, sa); q = put(r1 + 13, mid + 1 - Math.ceil(ks.length / 2), ks, num, sa); put(r1 + 13, q + 1, st.gain, GOLDT, sa);
      } else {
        const r1 = Rw - 1 - Math.ceil(MH / 2); mush(r1, 2);
        let q = put(r1 + 2, 21, work, TXT, sa); put(r1 + 2, q, dots, capT, sa);
        put(r1 + 4, 21, kt, HONEY, sa); q = put(r1 + 5, 21, ks, num, sa); put(r1 + 5, q + 1, st.gain, GOLDT, sa);
      }
      return c;
    }
  }

  /* ---- on the page: fit the canvas, run 15 frames a second while it is on screen, light the phrases in step ---- */
  function mount(cv) {
    if (cv._myc) return; cv._myc = true;
    const ctx = cv.getContext('2d'), box = cv.closest('[data-terminal-box]') || cv.parentNode, phr = Array.from(box.querySelectorAll('[data-terminal-phrases] span')), size = box.querySelector('[data-terminal-size]');
    const still = root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let scene = null, narrow = null, w = 0, h = 0, seen = false, raf = 0, last = -1e9, t0 = null, phrase = -1;
    const fit = () => {
      const cs = getComputedStyle(cv), b = { width: cv.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) }; if (!(b.width >= 40)) return; const nw = b.width < 440 ? 2 : b.width < 740 ? 1 : 0;
      if (nw !== narrow) { narrow = nw; scene = new Scene(nw === 2 ? NARROW : nw === 1 ? COMPACT : null); cv.style.aspectRatio = scene.o.cols + ' / ' + scene.o.rows * 2; if (size) size.textContent = scene.o.cols + ' × ' + scene.o.rows; }
      const d = Math.min(2, root.devicePixelRatio || 1); w = b.width; h = w * scene.o.rows * 2 / scene.o.cols; cv.width = Math.round(w * d); cv.height = Math.round(h * d); ctx.setTransform(d, 0, 0, d, 0, 0); last = -1e9; kick();
    };
    const kick = () => { if (!raf && seen && scene) raf = requestAnimationFrame(frame); };
    const frame = now => {
      raf = 0; if (!seen) return; if (now - last < 1000 / 15 - 2) return kick(); last = now; if (t0 === null) t0 = now;
      ctx.clearRect(0, 0, w, h); const c = scene.draw(ctx, w, h, still ? BOOT + INTRO + RT * 2 + 2.9 : (now - t0) / 1000, true);
      if (c.phrase !== phrase) { phrase = c.phrase; phr.forEach((el, i) => el.classList.toggle('on', i === phrase)); }
      if (!still) kick();
    };
    new ResizeObserver(fit).observe(cv);
    new IntersectionObserver(es => { seen = es[0].isIntersecting; kick(); }, { rootMargin: '80px' }).observe(cv);
    fit();
  }
  root.MyceliumTerminal = { Scene: Scene, mount: mount, BOOT: BOOT, INTRO: INTRO, RT: RT, ROUNDS: ROUNDS, CYCLE: CYCLE, IP: IP, RP: RP, KEPT: KEPT, TYPE_AT: TYPE_AT, TYPE_END: TYPE_END, DONE_AT: DONE_AT, OK_AT: OK_AT, STATUS_AT: STATUS_AT };
  if (root.document) {
    const go = () => document.querySelectorAll('canvas[data-terminal]').forEach(mount);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  }
})(typeof window !== 'undefined' ? window : globalThis);
