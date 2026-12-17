/* Mycelium's animated illustrations.
   Four agents grow and sustain a golden chanterelle. How the network works, the
   compute story, and the experimental task are independent scenes. */
(function (root) {
  'use strict';
  const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, lerp = (a, b, k) => a + (b - a) * k;
  const ease = v => { v = clamp(v); return v * v * (3 - 2 * v); }, out = v => 1 - Math.pow(1 - clamp(v), 3);
  const pop = v => { v = clamp(v); const c = 1.9; return 1 + (c + 1) * Math.pow(v - 1, 3) + c * Math.pow(v - 1, 2); };
  const seg = (t, a, b) => clamp((t - a) / (b - a)), frac = v => v - Math.floor(v);
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const PAL = [[158, 222, 193], [115, 192, 160], [188, 232, 210], [128, 204, 172], [174, 227, 200], [104, 184, 150], [199, 238, 218]];
  const GOLD = [255, 206, 128], WHITE = [255, 255, 255], INK = [244, 246, 235], MINT = [158, 222, 193], ROSE = [148, 170, 160];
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
  const label = (x, s, px, py, c, a, size, o) => { if (a <= 0.01) return 0; o = o || {}; x.font = (o.w || 500) + ' ' + size + 'px ' + (o.sans ? SANS : MONO); x.textAlign = o.align || 'center'; x.textBaseline = 'middle'; const tw = x.measureText(s).width; if (o.box) { const bx = o.align === 'left' ? px - 6 : o.align === 'right' ? px - tw - 6 : px - tw / 2 - 6; x.fillStyle = 'rgba(6,18,16,' + (0.78 * a).toFixed(3) + ')'; x.strokeStyle = rgba(c, 0.22 * a); x.lineWidth = 1; x.beginPath(); if (x.roundRect) x.roundRect(bx, py - size * 0.85, tw + 12, size * 1.7, 4); else x.rect(bx, py - size * 0.85, tw + 12, size * 1.7); x.fill(); x.stroke(); } x.fillStyle = rgba(c, a); x.fillText(s, px, py + 0.5); return tw; };
  /* an AI agent: a small mushroom. Its cap is glossy and carries the letters AI, with a line of light under the rim.
     Its face is a visor of dark glass with two eyes of light, in the agent's own colour. (cx, cy) is where the cap
     meets the body, and s is the unit: the cap is about two units wide. Small ones are drawn flat, large ones shaded. */
  const rrect = (x, px, py, w, h, r) => { x.beginPath(); if (x.roundRect) x.roundRect(px, py, w, h, r); else x.rect(px, py, w, h); };
  function mush(x, cx, cy, s, col, o) {
    const k = o.k === undefined ? 1 : o.k; if (k <= 0.02) return;
    const fine = s >= 15, eye = mix(col, WHITE, 0.45);
    x.save(); x.translate(cx, cy + s); x.scale(k, k * (1 - 0.1 * (o.squash || 0))); x.translate(-cx, -(cy + s)); x.globalAlpha = clamp(o.a === undefined ? 1 : o.a);
    /* the light it stands in */
    if (fine) { const gy = cy + 1.12 * s, g = x.createRadialGradient(cx, gy, 0, cx, gy, 1.5 * s); g.addColorStop(0, rgba(col, 0.34)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.save(); x.translate(cx, gy); x.scale(1, 0.26); x.translate(-cx, -gy); x.beginPath(); x.arc(cx, gy, 1.5 * s, 0, 6.2832); x.fill(); x.restore(); }
    /* the body: smooth and pale */
    if (fine) { const g = x.createLinearGradient(0, cy - 0.1 * s, 0, cy + 1.02 * s); g.addColorStop(0, '#fbfcf3'); g.addColorStop(1, '#d3ddce'); x.fillStyle = g; } else x.fillStyle = '#f4f6eb';
    rrect(x, cx - 0.62 * s, cy - 0.1 * s, 1.24 * s, 1.12 * s, 0.4 * s); x.fill();
    /* the visor, and the two eyes in it: dots, a line when it blinks, arcs when it is glad */
    const vy = cy + 0.31 * s, vh = 0.5 * s, ey = vy + vh * 0.52;
    x.fillStyle = '#0b1613'; rrect(x, cx - 0.47 * s, vy, 0.94 * s, vh, 0.21 * s); x.fill();
    if (fine) { x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = Math.max(0.8, 0.022 * s); x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - 0.3 * s, vy + 0.06 * s); x.lineTo(cx + 0.02 * s, vy + 0.06 * s); x.stroke(); }
    for (const e of [-0.2, 0.2]) {
      const px = cx + e * s;
      if (fine) { const g = x.createRadialGradient(px, ey, 0, px, ey, 0.24 * s); g.addColorStop(0, rgba(eye, 0.55)); g.addColorStop(1, rgba(eye, 0)); x.fillStyle = g; x.beginPath(); x.arc(px, ey, 0.24 * s, 0, 6.2832); x.fill(); }
      x.strokeStyle = x.fillStyle = rgba(mix(eye, WHITE, 0.35), 1); x.lineCap = 'round'; x.lineWidth = Math.max(1, 0.075 * s);
      if (o.blink) { x.beginPath(); x.moveTo(px - 0.085 * s, ey); x.lineTo(px + 0.085 * s, ey); x.stroke(); }
      else if (fine && o.glad) { x.beginPath(); x.arc(px, ey + 0.05 * s, 0.095 * s, Math.PI * 1.08, Math.PI * 1.92); x.stroke(); }
      else { x.beginPath(); x.arc(px, ey, Math.max(0.9, 0.088 * s), 0, 6.2832); x.fill(); }
    }
    if (s >= 9) { x.fillStyle = 'rgba(233,183,100,.6)'; for (const e of [-0.5, 0.5]) { x.beginPath(); x.ellipse(cx + e * s, cy + 0.9 * s, 0.085 * s, 0.05 * s, 0, 0, 6.2832); x.fill(); } }
    /* the cap */
    if (fine) { const g = x.createLinearGradient(cx - 0.5 * s, cy - 1.1 * s, cx + 0.4 * s, cy + 0.24 * s); g.addColorStop(0, rgba(mix(col, WHITE, 0.42), 1)); g.addColorStop(0.55, rgba(col, 1)); g.addColorStop(1, rgba(mix(col, [8, 20, 16], 0.24), 1)); x.fillStyle = g; } else x.fillStyle = rgba(col, 1);
    x.beginPath(); x.moveTo(cx - 1.06 * s, cy); x.bezierCurveTo(cx - 1.06 * s, cy - 1.42 * s, cx + 1.06 * s, cy - 1.42 * s, cx + 1.06 * s, cy); x.quadraticCurveTo(cx + 1.06 * s, cy + 0.24 * s, cx + 0.8 * s, cy + 0.24 * s); x.lineTo(cx - 0.8 * s, cy + 0.24 * s); x.quadraticCurveTo(cx - 1.06 * s, cy + 0.24 * s, cx - 1.06 * s, cy); x.fill();
    if (o.you) { x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = Math.max(1.4, 0.1 * s); x.stroke(); }
    /* the line of light under the rim, a soft shine, and a small light at each end */
    x.strokeStyle = rgba(mix(col, WHITE, 0.8), 0.95); x.lineWidth = Math.max(0.9, 0.055 * s); x.lineCap = 'round'; x.beginPath(); x.moveTo(cx - 0.74 * s, cy + 0.2 * s); x.lineTo(cx + 0.74 * s, cy + 0.2 * s); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.3)'; x.beginPath(); x.ellipse(cx - 0.5 * s, cy - 0.74 * s, 0.3 * s, 0.11 * s, -0.6, 0, 6.2832); x.fill();
    x.fillStyle = 'rgba(255,255,255,.92)'; for (const d of [-0.84, 0.84]) { x.beginPath(); x.arc(cx + d * s, cy - 0.05 * s, 0.085 * s, 0, 6.2832); x.fill(); }
    if (!o.plain) { x.fillStyle = '#0f1c17'; x.font = '700 ' + (0.74 * s).toFixed(1) + 'px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('AI', cx, cy - 0.4 * s); }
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
  const YOU = [255, 206, 128], CALM = [[158, 222, 193], [122, 201, 168], [188, 232, 210], [106, 186, 154], [122, 201, 168], [158, 222, 193]];
  const BAD = [148, 170, 160];
  const offscreen = (w, h, d) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * d)); c.height = Math.max(1, Math.round(h * d)); const b = c.getContext('2d'); b.setTransform(d, 0, 0, d, 0, 0); return [c, b]; };


// Common mascot and lighting.
const kit=(()=>{
const font='"Geist", sans-serif', tau=2*Math.PI;
function glow(c,x,y,r,color,opacity=1) {
 if(r<=0||opacity<=.001)return;
 c.save(); c.globalAlpha*=Math.min(1,opacity);
 const g=c.createRadialGradient(x,y,0,x,y,r);
 for(const [p,a] of [[0,'ff'],[.18,'c2'],[.44,'5b'],[.72,'17'],[1,'00']])g.addColorStop(p,color+a);
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2); c.restore();
}
function oval(c,x,y,rx,ry,fill,rot=0){c.beginPath();c.ellipse(x,y,rx,ry,rot,0,tau);c.fillStyle=fill;c.fill()}
function stops(g,st){st.forEach(([p,a])=>g.addColorStop(p,a));return g}
function agent(c,x,footY,w,opt={}){
 if(w<.5)return;
 const {color='mint',blink=0,emotion='normal',tilt=0,squash=0,look=0}=opt;
 const gold=color==='gold', cap=gold?['#fff9d5','#ffdb89','#ffbd52','#ca7531']:['#e9fff1','#b9f2db','#77d0b5','#319686'];
 c.save(); c.translate(x,footY);c.rotate(tilt);c.scale(w/100*(1+.07*squash),w/100*(1-.13*squash));c.lineCap='round'; c.lineJoin='round';
 const stem=stops(c.createLinearGradient(-33,0,31,0),[[0,'#acc7ba'],[.16,'#eff4da'],[.39,'#fffcec'],[.75,'#f6f5dc'],[1,'#a8bba5']]);
 c.beginPath();c.moveTo(-26,-52);c.bezierCurveTo(-26,-31,-38,-18,-25,-6);c.bezierCurveTo(-16,2,15,2,25,-6);c.bezierCurveTo(37,-17,26,-31,26,-52); c.closePath();c.fillStyle=stem;c.fill();
 c.fillStyle=stops(c.createLinearGradient(0,-39,0,-6),[[0,'#18342995'],[.48,'#18342900'],[.8,'#fffaca00'],[1,'#ffeda544']]);c.fill();c.strokeStyle='#fffcedc0';c.lineWidth=1;c.stroke();
 for(let d of [-1,1])oval(c,d*25,-11,4.1,2.3,'#e59b6695',-d*.3);
 c.beginPath();c.roundRect(-24,-33,48,26,12);c.fillStyle=stops(c.createLinearGradient(0,-33,0,-7),[[0,'#132d2a'],[.64,'#071619'],[1,'#244744']]);c.fill();c.strokeStyle='#faefcfbb';c.lineWidth=1.6;c.stroke();
 c.strokeStyle='#eefeea55';c.lineWidth=1.4;c.beginPath();c.moveTo(-15,-30);c.lineTo(-6,-30);c.stroke();
 for(let d of [-1,1]){
   const u=10*d+look*2.6,v=-19;
   glow(c,u,v,10,cap[1],.48);
   c.strokeStyle=c.fillStyle=gold?'#fff7ce':'#e2fff2';c.lineWidth=3.5;
   if(emotion==='normal'&&blink<.78){oval(c,u,v,3.85,5.26*(1-blink),c.fillStyle);continue;}
   c.beginPath();
   if(blink>.73){c.moveTo(u-4,v);c.lineTo(u+4,v)}
   else if(emotion==='effort'){c.moveTo(u+d*3.5,v-4);c.lineTo(u-d*3.5,v);c.lineTo(u+d*3.5,v+3.7)}
   else{let sig=emotion==='sad'?-1:1;c.moveTo(u-4.2,v+1.6*sig);c.quadraticCurveTo(u,v-6.7*sig,u+4.2,v+1.6*sig)}
   c.stroke()
 }
 oval(c,0,-41,46,7,gold?'#ffe7a7':'#cdf5dc');
 const dome=stops(c.createRadialGradient(-20,-89,2,-3,-68,55),[[0,cap[0]],[.4,cap[1]],[.76,cap[2]],[1,cap[3]]]);
 c.beginPath();c.moveTo(-49,-49);c.bezierCurveTo(-48,-76,-28,-97,0,-97);c.bezierCurveTo(28,-97,48,-76,49,-49);c.quadraticCurveTo(50,-38,41,-38);c.bezierCurveTo(22,-39,-21,-39,-41,-38);c.quadraticCurveTo(-50,-38,-49,-49);
 c.fillStyle=dome;c.fill();c.strokeStyle=gold?'#fff3ce':'#d8fff2';c.lineWidth=1.8;c.stroke();
 c.strokeStyle='#ffffffb9';c.lineWidth=2;c.beginPath();c.moveTo(-40,-40);c.quadraticCurveTo(0,-42,40,-40);c.stroke();
 oval(c,-26,-80,11.7,4.6,'#ffffffac',-.63);oval(c,-38,-68,3.6,3.5,'#ffffff86');
 oval(c,29,-73,5,3.7,'#ffffff61',.72);
 for(let d of [-1,1]){glow(c,40*d,-49,10,'#ffffff',.56);oval(c,40*d,-49,3.45,3.45,'#fffef4')}
 c.textAlign='center';c.textBaseline='middle';c.font='800 32px '+font;c.fillStyle=gold?'#412d16':'#0a312c';c.fillText('AI',0,-62);
 c.restore();
}
return {font,agent,glow,oval,stops};
})();

// Time is measured in seconds. The web grows outward from the four feet.
function homeSketch(kit){
const {glow,oval,stops,font,agent}=kit;
const PI=Math.PI,T=2*PI,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x)),step=(a,b,t)=>smooth((t-a)/(b-a)),mix=(a,b,t)=>a+(b-a)*t;
const sin=Math.sin,cos=Math.cos,abs=Math.abs,sqrt=Math.sqrt;
const gold='#ffd180',cream='#fff7da',mint='#93efcf',ice='#c4ffef';
const feet=[[167,325],[633,325],[607,524],[193,524]];
const center=[400,409];
const random=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
function dim(c,n){c.globalAlpha*=clamp(n)}
function group(c,n,fn){if(n<.001)return;c.save();dim(c,n);fn();c.restore()}
function ls(c,a,b,arr){return stops(c.createLinearGradient(...a,...b),arr)}
function rs(c,x,y,r,arr){return stops(c.createRadialGradient(x,y,0,x,y,r),arr)}
function pen(c,col,width=1){c.strokeStyle=col;c.lineWidth=width;c.lineJoin=c.lineCap='round';c.stroke()}
function blob(c,col){c.fillStyle=col;c.fill()}
function arc(c,x,y,rx,ry,col,lw=1,start=0,end=T){c.beginPath();c.ellipse(x,y,rx,ry,0,start,end);pen(c,col,lw)}
function spot(c,x,y,r,h,col,opacity){c.save();c.translate(x,y);c.scale(1,h/r);glow(c,0,0,r,col,opacity);c.restore()}
function gem(c,x,y,r,col,alpha=1){if(r<=0)return;group(c,alpha,()=>{glow(c,x,y,6*r,col,.57);glow(c,x,y,2*r,col,.74);oval(c,x,y,r,r,'#fffce9')})}
function spark(c,x,y,r,col,a=1){if(a<=.001||r<.2)return;group(c,a,()=>{
 glow(c,x,y,r*1.75,col,.39);c.beginPath();c.moveTo(x,y-r);
 for(let i=0;i<4;i++){const angle=(i-1)*PI*.5;c.quadraticCurveTo(x,y,x+r*cos(angle+PI*.5)*.72,y+r*sin(angle+PI*.5))}
 blob(c,cream)
})}
function bez(a,b,d,e,v){let u=1-v;return [0,1].map(i=>u*u*u*a[i]+3*u*u*v*b[i]+3*u*v*v*d[i]+v*v*v*e[i])}
function at(points,t){t=clamp(t)*(points.length-1);let i=Math.min(points.length-2,Math.floor(t)),a=points[i],b=points[i+1];return [mix(a[0],b[0],t-i),mix(a[1],b[1],t-i)]}
function path(c,pts,p=0,q=1){
 c.beginPath();c.moveTo(...at(pts,p));let n=pts.length-1;
 for(let i=Math.floor(p*n)+1;i<q*n;i++)c.lineTo(...pts[i]);
 c.lineTo(...at(pts,q))
}
function pulse(c,pts,q,col,r=3,length=.16){
 if(q<0||q>1)return;
 let tail=Math.max(0,q-length);const a=at(pts,tail),b=at(pts,q);
 path(c,pts,tail,q);pen(c,ls(c,a,b,[[0,col+'00'],[1,col]]),r*.96);
 gem(c,...b,r,col,step(0,.08,q)*(1-step(.91,1,q)));
}
const rnd=random(2342);
const dust=Array.from({length:57},()=>[rnd()*760+20,100+360*rnd(),rnd()*T,.45+1.05*rnd(),rnd()]);
function atmosphere(c,t){
 for(const [x,y,f,r,l] of dust){
 const a=.13+.22*(.5+.5*sin(T*t*.2+f));
 group(c,a,()=>oval(c,x+10*sin(T*t*.1+f),y+17*cos(T*t*.1+f),r,r,l>.62?gold:mint))
 }
}
// The original shallow oval, with a quiet edge and no moving highlights.
function ground(c){
 c.save();
 c.globalAlpha*=.265;
 const x=400,y=404,w=349,h=171;
 spot(c,400,441,478,218,'#206956',.24);
 spot(c,400,513,359,102,'#020e0c',.77);
 const edge=ls(c,[51,0],[749,0],[[0,'#84ffdc42'],[.12,'#15423e83'],[.48,'#399e8958'],[.81,'#0d2d29b0'],[1,'#84ffdc44']]);
 c.beginPath();c.ellipse(x,y+9,w,h,0,0,PI);c.lineTo(x-w,y);c.ellipse(x,y,w,h,0,PI,0,true);c.closePath();blob(c,edge);
 arc(c,x,y+9,w,h,ls(c,[51,0],[749,0],[[0,'#88f5da68'],[.35,'#9bffe72a'],[.8,'#68ffd520'],[1,'#bbffef85']]),1,0,PI);
 let surface=ls(c,[330,223],[473,587],[[0,'#96ffe31e'],[.32,'#a0ffdc0b'],[.67,'#abffde09'],[1,'#a8ffea22']]);
 oval(c,x,y,w,h,surface);
 c.save();c.clip();spot(c,248,263,232,79,'#beffec',.085);spot(c,625,520,201,76,'#96ffe0',.071);spot(c,x,410,272,131,'#0f382d',.57);
 c.restore();
 const rim=ls(c,[72,276],[711,514],[[0,'#d3ffedab'],[.25,'#a0ffda44'],[.45,'#d9fff15c'],[.61,'#beffeb3f'],[.87,'#86eecc6a'],[1,'#d3fff4be']]);
 arc(c,x,y,w,h,rim,1.68);
 c.restore();
}
// Each agent has a contact shadow and a soft pool of light. The space
// between them stays open for the first strands of the network.
function footlights(c,t){
 const energy=step(.20,2.4,t);
 for(let i=0;i<4;i++){
   const [x,y]=feet[i],col=i===2?gold:mint;
   spot(c,x,y+4,74,14,'#000807',.91);
   spot(c,x,y,63,19,col,.18+energy*(.17+.05*sin(t*2.4+i)));
 }
}
// Four branching runners and four lateral bridges. Each tip advances along a
// curved multi-scale path. The motion is continuous, including the small forks.
function weave(){
 const r=random(496716), lanes=[],main=[],sides=[];

 function fiber(a,b,d,e,mag,n=96){
   let f=r()*T,g=r()*T,h=r()*T,k=r()*T;
   let dx=e[0]-a[0],dy=e[1]-a[1],len=Math.hypot(dx,dy)||1;
   return Array.from({length:n+1},(_,j)=>{
     let q=j/n, v=bez(a,b,d,e,q);
     let wav=(sin(q*12+f)+.45*sin(q*27+h)+.18*sin(q*59+g)+.069*sin(q*135+k));
     let wave=(.57*cos(q*15+g)+.3*sin(q*34+k)+.12*cos(q*85+h));
     let u=mag*Math.pow(Math.max(0,sin(q*PI)),.58);
     return [v[0]+u*(.52*wave-dy/len*wav),v[1]+u*(.5*wave+dx/len*wav)*.67]
   });
 }
 function add(pts,start,duration,w,alpha,root=0){
   let obj={pts,start,duration,w,alpha,root,phase:r()};lanes.push(obj);return obj;
 }
 function sprout(lane,birth,side,len,deep=0){
   let {pts,start,duration}=lane;
   let a=at(pts,birth),z=at(pts,birth+.04);
   let th=Math.atan2((z[1]-a[1])*1.7,z[0]-a[0]);
   let dir=th+side*(.56+r()*.83);
   const pos=(t,b)=>[a[0]+t*len*cos(b),a[1]+t*len*sin(b)*.59];
   let end=pos(1,dir);
   if(Math.hypot((end[0]-400)/338,(end[1]-404)/164)>.99)return;
   let line=fiber(a,pos(.32,th),pos(.72,dir+side*.15),end,2.5+len*.013,32);
   let obj=add(line,start+duration*(lane.root===2?2*Math.min(birth,1-birth):birth),.26+.48*r(),deep?.8:1.16,deep?.28:.4+.2*r());
   if(!deep&&r()<.76)sprout(obj,.22+r()*.4,-side,len*.43,1);
 }
 for(let i=0;i<4;i++){
   let a=feet[i],s=i===1||i===2?1:-1,up=i<2?-1:1;
   const o=[.13,.27,0,.19][i];
   const b=[a[0]-s*38,a[1]-up*104],d=[400+up*95,409-s*79];
   let line=fiber(a,b,d,center,8);
   let lane=add(line,.34+o,2.33,2.38,.84,1);main.push(lane);
   for(let j=0;j<7;j++)sprout(lane,.06+j*.111+.06*r(),j%2?1:-1,39+68*r());
   for(let j=0;j<2;j++){
     let p=j===0?.02:.32,q=j===0?.66:.98;
     let off=(j===0?1:-1)*(27+34*r());
     let k=at(line,p+.32*(q-p)),l=at(line,p+.7*(q-p));
     let runner=fiber(at(line,p),[k[0]+s*off*.68,k[1]-up*off*.52],[l[0]+s*off*.51,l[1]-up*off*.32],at(line,q),5);
     let chord=add(runner,lane.start+p*2.33+.12,2.25*(q-p),1.34,.55);
     for(let u=0;u<3;u++)sprout(chord,.07+u*.27,j===0?-1:1,27+r()*44);
   }
   let e=feet[(i+1)%4];
   const ctrl=[
     [[280,258],[508,262]],[[735,378],[713,462]],[[502,565],[309,563]],[[80,477],[66,382]]
   ][i];
   const mid=.15;
   let ring=fiber(a,...ctrl.map(([x,y])=>[mix(x,400,mid),mix(y,404,mid)]),e,7.3);
   let side=add(ring,.67+o,1.98,1.83,.68,2);sides.push(side);
   for(let k=0;k<7;k++)sprout(side,.09+k*.116,k%2?1:-1,46+r()*43);
   let fork=add(fiber(a,...ctrl.map(([x,y])=>[mix(x,400,.28),mix(y,404,.28)]),e,7),1.1+o,1.95,1.24,.47);
   for(let k=0;k<4;k++)sprout(fork,.11+k*.18,k%2?1:-1,57+r()*23);
 }
 const bridges=[];
 for(let k=0;k<4;k++){
   let a=at(main[k].pts,.53),b=at(main[(k+1)%4].pts,.56);
   let v=at(sides[k].pts,.5),p=.76;
   const mid=[mix(400,v[0],p),mix(409,v[1],p)];
   const line=fiber(a,mid,mid,b,6.1);
   bridges.push(add(line,1.91+.075*k,1.03,1.29,.62));
 }
 return {main,sides,lanes,bridges}
}
const net=weave();
function paintWeb(c,net,t){
 const {lanes,main,sides}=net;
 const col='#91dfbe';
 for(const f of lanes){
   let u=clamp((t-f.start)/f.duration);
   if(!u)continue;
   let p=f.root===2?.5*u:u;
   const draw=(start,end)=>{
     path(c,f.pts,start,end);
     group(c,f.alpha*(.9+.1*sin(t*3+f.phase*7)),()=>{
       if(f.root)pen(c,col+'24',f.w*3.35);
       pen(c,col,f.w);
     });
   };
   draw(0,p);if(f.root===2&&p<.5)draw(1-p,1);
   else if(f.root===2)draw(.5,1);
   if(f.root&&u<1){
     gem(c,...at(f.pts,p),3.75,ice,step(0,.12,u));
     if(f.root===2)gem(c,...at(f.pts,1-p),3.1,ice,step(0,.12,u));
   }
   if(!f.root&&f.phase>.69)gem(c,...at(f.pts,p),1.7,ice,.47+.22*sin(t*3.9+f.phase*42));
   if(f.root&&u>=1){
     for(let v of [.22,.68])gem(c,...at(f.pts,v),1.88,ice,.67+.28*sin(t*3.7+f.phase*25+v*12));
   }
 }
 // Growth happens once. Only the little points of light repeat their journey.
 main.forEach(({pts},i)=>{
    const age=t-[2.41,2.59,2.22,2.51][i];
    if(age<0)return;
    const trip=Math.floor(age/1.59),q=(age%1.59)/1.34;
    pulse(c,pts,q,trip%2?ice:mint,4.08,.23);
 });
 sides.forEach(({pts},i)=>{
   const age=t-(2.36+.13*i);
   if(age>=0)pulse(c,pts,(age%2.29)/1.54,ice,2.84,.14);
 });
}
function actor(c,seconds,i){
 const [x,y]=feet[i],s=i<2?80:97;
 const blink=clamp(1-abs((seconds+i*.88)%4.82-3.57)/.128);
 const direction=i===0||i===3?1:-1;
 agent(c,x,y,s,{color:i===2?'gold':'mint',blink,emotion:seconds>=11.94+i*.12?'happy':'normal',tilt:direction*.046,look:direction});
}
function stage(c,seconds){
 const t=seconds*.69;
 atmosphere(c,t);
 ground(c);
 footlights(c,t);
 paintWeb(c,net,t);
 for(let i=0;i<2;i++)actor(c,seconds,i);
 group(c,step(2.28,3.22,t),()=>{
   spot(c,400,409,101,32,gold,.27);
   spot(c,400,410,47,12,gold,.54+.06*sin(3.7*t));
   gem(c,400,409,7,gold,.87);
 });
 capGoal(c,seconds);
 for(let i=2;i<4;i++)actor(c,seconds,i);
}
// H3. The fluted cap unfurls above the network as the stem grows.
// The outline settles at full size. Light keeps travelling up from the roots.
function capGoal(c,seconds){
 const u=step(4.07,11.27,seconds);
 if(!u)return;
 const q=step(5.42,12.97,seconds),shimmer=step(9.2,12.4,seconds);
 const t=seconds*.69;
 const length=189*u;
 const x=400+2.2*q*sin(t*1.9),y=411-length;
 glow(c,x,y-35*q,241,'#ffcb75',.13*u);
 spot(c,400,411,65+21*q,25,gold,.25*u);
 const widen=.86;
 const topW=72*widen*(.36+.64*q),bottomW=32*widen*(.31+.69*u);
 const ax=11;
 c.save();c.translate(400,411);c.scale(1,u);
 const h=189,b=x-400,j=bottomW,k=topW;
 const bark=ls(c,[-j,0],[j,0],[[0,'#a45227'],[.24,'#ffe89d'],[.5,'#ffcf79'],[.8,'#bd7139'],[1,'#fab860']]);
 const stem=(f)=>[[j*f,-2+5*(1-f*f)],[j*.52*f+ax,-h*.24],[b+j*.55*f-ax,-h*.66],[b+k*f,-h]];
 const a=stem(-1),d=stem(1);
 c.beginPath();c.moveTo(...a[0]);c.bezierCurveTo(...a[1],...a[2],...a[3]);c.lineTo(...d[3]);c.bezierCurveTo(...d[2],...d[1],...d[0]);c.quadraticCurveTo(0,12,-j,-2);
 blob(c,bark);pen(c,'#fff5cbab',1.54);
 c.save();c.clip();c.fillStyle=ls(c,[0,-h],[0,0],[[0,'#652600b8'],[.33,'#51351b00'],[.93,'#fff8cc00'],[1,'#ffefaf66']]);c.fillRect(-91,-h,182,h+12);c.restore();
 for(let i=-4;i<=4;i++){
   const [s,l,r,e]=stem(i/5);
   c.beginPath();c.moveTo(...s);c.bezierCurveTo(...l,...r,...e);pen(c,i%2===0?'#fff8cd55':'#7c56221a',1.2)
 }
 for(let m=0;m<2;m++){
   const p=(t*.79+m*.5)%1,[x,y]=bez(...stem(-.25),p);
   gem(c,x,y,3.26,cream,sin(p*PI)*.85*step(.12,.38,u));
 }
 c.restore();
 // Spores drift behind the cap to keep the lettering clear.
 group(c,shimmer,()=>{
   for(let i=0;i<19;i++){
     const d=i%2===0?-1:1,f=(t*.30+i*.618)%1,r=1.24+(i%4===0?1.28:.1);
     const sx=x+d*(76+94*((i*13)%19/19)+sin(t*1.55+i)*15),sy=y+45-197*f;
     const a=sin(f*PI)**1.12;
     if(i%4===0)spark(c,sx,sy,9.07*a,gold,.95*a);
     else gem(c,sx,sy,r,gold,.82*a);
   }
 });
 c.save();c.translate(x,y);c.rotate((.041+.017*sin(t*2.8))*q);
 c.scale(sqrt(u)*(.2+.8*q),sqrt(u)*(.31+.69*step(5.12,12.42,seconds))*(1+.014*sin(t*2.37)));
 trumpet(c,t,step(8.62,10.71,seconds));
 c.restore();
}
function trumpet(c,t,lettering){
 // Radially fluted chanterelle. The edge unfurls with a subtle travelling wave.
 const rim=(angle,inner=1)=>{
    let wave=sin(angle*7+.56*t)+.31*sin(11*angle-.76*t);
    return [cos(angle)*inner*(135+9*wave),-61+sin(angle)*43*inner+inner*(11*wave+3*cos(angle))];
 };
 const p=Array.from({length:145},(_,i)=>rim(i/144*T));
 c.beginPath();c.moveTo(...p[0]);for(let a of p)c.lineTo(...a);c.closePath();
 blob(c,rs(c,1,-66,129,[[0,'#813e1b'],[.19,'#df7426'],[.55,'#ffcc63'],[.89,'#ffe9a1'],[1,'#fff6cc']]));
 pen(c,'#ffefb5',3.4);
 for(let i=0;i<80;i++){
    const a=i*T/80;let [x,y]=rim(a,.98);
    c.beginPath();c.moveTo(0,-42);c.quadraticCurveTo(x*.74,-56+.38*(y+55),x,y);pen(c,i%2?'#fff6c486':'#c3632747',1.22)
 }
 // Soften the radial texture under the letters without hiding the outer folds.
 group(c,lettering,()=>{
   c.save();c.beginPath();c.moveTo(...p[0]);for(const pt of p)c.lineTo(...pt);c.closePath();c.clip();
   c.translate(0,-61);c.scale(1,.24);
   oval(c,0,0,137,137,rs(c,0,0,137,[[0,'#ffd67af8'],[.36,'#ffcf72e4'],[.69,'#ffdc8aa0'],[.93,'#ffda7711'],[1,'#ffdf8500']]));
   c.restore();
   c.textAlign='center';c.textBaseline='middle';
   c.font='800 29px '+font;c.fillStyle='#382109';
   c.fillText('Common goal',0,-60,192);
 });
 // Overlapping folds on the front side meet the stem.
 let front=p.slice(0,73);
 c.beginPath();c.moveTo(16,76);c.bezierCurveTo(17,26,85,-7,...front[0]);for(let a of front)c.lineTo(...a);
 c.bezierCurveTo(-78,-7,-13,32,-11,76);c.closePath();
 blob(c,ls(c,[0,-77],[0,77],[[0,'#ffedb9'],[.45,'#f3a043'],[1,'#dc852800']]));
 for(let i=0;i<43;i++){
   const a=i/42*PI,[x,y]=rim(a),f=cos(a),along=77+14*sin(a*5);
   const u=[f*14+2,along],v=[f*17+2,24],b=[x*.85,y+62-8*cos(a*6)],e=[x,y];
   c.beginPath();c.moveTo(...u);c.bezierCurveTo(...v,...b,...e);
   pen(c,ls(c,u,e,[[0,'#fff9cd00'],[.56,i%2?'#fff8ccbc':'#b85d2b87'],[1,'#fff9d5']]),2.4);
   if(i%5===0){let z=(t*.76+i*.07)%1;gem(c,...bez(u,v,b,e,z),2.34,cream,.9*sin(z*PI))}
 }
 for(let i=0;i<2;i++){path(c,front);pen(c,i?'#fff9db':'#ffd577',i?3:7)}
 for(let i=0;i<5;i++){
   let z=(t*.47+i*.2)%1;gem(c,...at(front,z),3.12,cream,sin(z*PI));
 }
}

return stage;
}

  // The clock is local to this page load. Resizing, leaving the viewport,
  // or navigating between sections cannot reset a mature mushroom.
  class Hero {
    constructor() {
      this.maxPx=3000000;
      this.draw=homeSketch(kit);
      this.elapsed=0;
    }
    still(){return 14}
    pause(){this.lastTick=undefined}
    clock(now,fixed){
      if(fixed)return {u:this.still(),phrase:-1};
      if(this.lastTick!==undefined)this.elapsed+=Math.max(0,now-this.lastTick);
      this.lastTick=now;
      return {u:this.elapsed,phrase:-1};
    }
    init(w,h){
      this.w=w; this.h=h;
      const el=this.el;
      const box=el.querySelector('canvas').getBoundingClientRect();
      const words=el.querySelector('[data-words]').getBoundingClientRect();
      const margin=el.querySelector('.wrap').getBoundingClientRect();
      if(root.matchMedia('(max-width: 899px)').matches){
        // Ignore the initial text fade-in's temporary translation.
        const topOf=node=>{
          const cs=getComputedStyle(node);
          const translate=cs.transform!=='none'&&root.DOMMatrixReadOnly?new root.DOMMatrixReadOnly(cs.transform).m42:0;
          return node.getBoundingClientRect().top-box.top-translate;
        };
        const lead=el.querySelector('.h9-lead');
        const top=topOf(lead)+lead.offsetHeight;
        const bottom=topOf(el.querySelector('.h9-offer'));
        this.cx=w*.5;this.cy=(top+bottom)/2;
        this.scale=Math.min(w/792,Math.max(100,bottom-top-14)/640);
      }else{
        const width=margin.right-words.right;
        this.cx=words.right-box.left+width*.516;
        this.cy=(words.top+words.bottom)*.5-box.top+2;
        this.scale=Math.min(width*1.061/800,words.height/560,1.08);
      }
    }
    frame(c,{u}){
      c.clearRect(0,0,this.w,this.h);
      c.save();
      c.translate(this.cx,this.cy);
      c.scale(this.scale,this.scale);
      c.translate(-400,-335);
      this.draw(c,u);
      c.restore();
    }
  }

// One agent's sapling bends, then recovers when three more agents join.
function drawCompute(c,t,kit) {
  const tau=2*Math.PI, sin=Math.sin, cos=Math.cos;
  const shortSide=c.canvas.clientWidth||600;
  const typeSize=Math.max(25,Math.min(37,11300/shortSide));
  const clamp=v=>Math.max(0,Math.min(1,v)), ease=v=>{v=clamp(v);return v*v*(3-2*v)},
    mix=(x,y,v)=>x+(y-x)*v, step=(a,b)=>ease((t-a)/(b-a)), wave=(u,k)=>clamp(1-Math.abs(u)/k),
    frac=u=>u-Math.floor(u), ramp=(u,a,b)=>ease((u-a)/(b-a));
  const gy=379, h=1, xs=[86,222,578,714],
    mint='#9ae8cc',ice='#ebfff2',gold='#ffd181',pearl='#ffedbc',quiet='#badad0',
    t0=2.87, start=[t0+.25,-3,t0,t0+.50],
    helped=step(t0+1.25,t0+2.6), strain=step(.63,2.81)*(1-helped),
    grow=step(t0+1.92,t0+4.56), win=step(t0+4.20,t0+4.76);
  function fade(op,f){if(op<=.001)return;c.save();c.globalAlpha*=clamp(op);f();c.restore()}
  function light(x,y,size,col,amount){if(amount>.001)kit.glow(c,x,y,size,col,clamp(amount))}
  function dot(x,y,r,col,op=1){
    if(r<.02)return;
    fade(op,()=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()});
  }
  function shine(x,y,r,col,op=1){
    fade(op,()=>{light(x,y,r*4.1,col,.48);dot(x,y,r,col);dot(x,y,.59*r,'#fffef1')});
  }
  function rule(pts,col,w,op=1){
    if(pts.length<2)return;
    fade(op,()=>{c.beginPath();c.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);c.strokeStyle=col;c.lineWidth=w;c.stroke()});
  }
  function caption(text,x,y,col,opacity=1,align='center',size=typeSize) {
    fade(opacity,()=>{c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.font='600 '+size+'px '+kit.font;c.fillText(text,x,y)});
  }
  function star(x,y,r,op=1) {
    fade(op,()=>{c.fillStyle=pearl;c.beginPath();c.moveTo(x,y-1.25*r);
      for(const [dx,dy] of [[.76,0],[0,1.25],[-.76,0],[0,-1.25]])c.quadraticCurveTo(x,y,x+dx*r,y+dy*r);c.fill()});
  }
  // The pulse and the underlying roots share the same curve samples.
  function curve(p0,p1,p2,p3,num=42){
    return Array.from({length:num+1},(_,i)=>{
      const a=i/num,b=1-a;
      return [0,1].map(k=>p0[k]*b*b*b+3*p1[k]*a*b*b+3*p2[k]*a*a*b+p3[k]*a*a*a)
    });
  }
  function at(path,v){
    const q=clamp(v)*(path.length-1),i=Math.min(path.length-2,q|0);
    return [0,1].map(j=>mix(path[i][j],path[i+1][j],q-i));
  }
  function slice(path,a,b){return [at(path,a),...path.slice(Math.floor(clamp(a)*(path.length-1))+1,Math.ceil(clamp(b)*(path.length-1))),at(path,b)]}
  function ray(path,u,w,col,op=1){
    const shown=u>=.999?path:slice(path,0,u);rule(shown,col,w*3.3,op*.09);rule(shown,col,w,op*.95);
  }
  function pulse(path,q,col,op,size=4.4) {
    if(q<0||q>1)return;
    const lum=op*Math.min(1,q*11,(1-q)*12);
    rule(slice(path,q-.155,q),col,4.5,.24*lum);
    rule(slice(path,q-.075,q),col,3.7,.65*lum);
    shine(...at(path,q),size,col,lum);
  }
  function upArrow(x,y,size,col,op){
    const o=size*.46;rule([[x-size,y+o],[x,y-o],[x+size,y+o]],col,3.1,op);
  }
  function network(){
    const glass=c.createLinearGradient(0,gy,0,610);
    glass.addColorStop(0,'rgba(122,224,194,.048)');glass.addColorStop(1,'rgba(122,224,194,0)');
    c.fillStyle=glass;c.fillRect(42,gy,716,225);
    const edge=c.createLinearGradient(18,0,782,0);
    for(const [f,a] of [[0,0],[.17,.46],[.5,.83],[.83,.46],[1,0]])edge.addColorStop(f,'rgba(166,238,210,'+a+')');
    rule([[17,gy],[783,gy]],edge,1.65);
    c.save();c.translate(400,gy);c.scale(1,.13);light(0,0,127,gold,.16+helped*.21);c.restore();
    for(let i=0;i<4;i++) {
      const x=xs[i],s=x<400?-1:1,wide=i===0||i===3,zn=start[i],age=t-zn,
        length=wide?1.15:.95, u=ramp(age,.32,.32+length), col=i===1?gold:mint;
      if(u<=0)continue;
      const y1=gy+(wide?172:93),m=400+s*(wide?179:97);
      const root=[...curve([x,gy],[x+s*3,gy+80],[m+s*93,y1+17],[m,y1],24),
          ...curve([m,y1],[m-s*(wide?84:52),y1-4],[400+s*(wide?30:46),gy+(wide?111:27)],[400,gy],26).slice(1)];
      ray(root,u,wide?3:3.25,col,.7+.23*helped);
      if(u<.985)shine(...at(root,u),5.8,col);
      for(let j=0;j<3;j++){
        const d=[.16,.37,.58][j],k=ease((u-d)/.28);
        if(k<.01)continue;
        const [a,b]=at(root,d),[xx,yy]=at(root,d+.12);
        const ox=[1,.65,wide?-.27:.23][j]*s*(wide?35:44),oy=[36,37,wide?37:30][j];
        const end=[a+ox,b+oy],off=curve([a,b],[a+(xx-a)*.47,b+(yy-b)*.47],[a+ox*.65,b+oy*.70],end,12);
        ray(off,k,1.8,col,.56);
        const [ex,ey]=at(off,k);
        dot(ex,ey,4,col,.94);dot(ex,ey,1.8,ice);light(ex,ey,15,col,.3);
      }
      const q=frac((age-.39)*(i===1?.78:.83)+.04*i+helped*.26+Math.max(0,t-(t0+2.6))*.16);
      if(u>=q)pulse(root,q,i===1?gold:ice,1,5.3);
      if(u>.96&&q>.80)light(400,gy,55,col,.46*wave(q-.91,.11));
    }
    shine(400,gy,5.8+.9*sin(t*6),gold,.8);
    const y=gy+173;
    {
      const switched=step(t0+1.04,t0+1.44);
      caption('Compute',400,y,pearl,1-ramp(switched,0,.48));
      caption('More compute',400,y,pearl,ramp(switched,.5,1));
      for(let i=0;i<3;i++){
        const z=frac(t*.93+i/3);
        upArrow(400,y-22-z*53,10,gold,Math.min(1,z*6,(1-z)*6)*(.35+.65*helped));
      }
    }
  }
  function leaf(x,y,angle,len,w,season,idx){
    if(len<.3)return;
    c.save();c.translate(x,y);c.rotate(angle+.044*sin(t*1.65+idx));
    const grad=c.createLinearGradient(0,0,len,0);
    grad.addColorStop(0,season?'#a77239':'#388c78');grad.addColorStop(.74,season?'#ffcf75':'#8ce4ba');
    grad.addColorStop(1,season?'#fff2c3':ice);c.fillStyle=grad;
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(len*.2,-w,len*.61,-w,len,0);c.bezierCurveTo(len*.56,w*.83,len*.17,w,0,0);c.fill();
    c.fillStyle='rgba(255,253,222,.31)';c.beginPath();c.moveTo(0,0);c.bezierCurveTo(len*.2,-w,len*.61,-w,len,0);
    c.quadraticCurveTo(len*.46,-w*.1,0,0);c.fill();
    rule([[0,0],[.8*len,-.06*w]],'#f8ffde',1.25,.56);c.restore();
  }
  function sapling() {
    const bend=strain*(1.28+.019*sin(t*10)),
      sway=(.22+grow*.78)*sin(t*2.65)*2.7,
      // The upper end rotates farther than the stem's base as the sapling gives way.
      map=([dx,d])=>{
        const a=bend*clamp(d/128)*.79;
        return [400+dx*cos(1.28*a)+d*sin(a)*(1-.345*strain)+sway*d/182,gy-(d*cos(a)-dx*sin(1.28*a))*h];
      };
    const trunk=curve([0,0],[-8,47],[5,88],[0,129]).map(map);
    const upper=at(trunk,1),tint=ice;
    light(upper[0],upper[1]-28,163,mint,.06+.08*helped-.05*strain);
    ray(trunk,1,5.8+grow*1.2,tint,.99-.54*strain);
    pulse(trunk,frac(t*1.17),gold,(1-strain*.91),4);
    const root=at(trunk,.99);
    const sz=(1-grow*.44)*(1-.25*strain), tilt=bend*1.45;
    fade(1-.58*strain,()=>{
      leaf(root[0],root[1],-2.58+tilt,46*sz,17*sz,true,2);
      leaf(root[0],root[1],-.75+tilt,49*sz,18*sz,true,0);
      leaf(root[0],root[1],-1.42+tilt,36*sz,12*sz,true,1);
    });
    // Each new node starts on a branch that has already reached it.
    const branches=[
      [[0,129],[-7,170],[7,196],[2,228],0,.73],
      [[-1,86],[-24,129],[-86,116],[-113,153],0,.66],
      [[0,100],[39,136],[85,122],[112,164],.03,.65],
      [[0,129],[-18,164],[-58,158],[-70,210],.13,.8],
      [[0,129],[17,167],[56,159],[72,215],.13,.8],
      [[-47,122],[-56,132],[-51,157],[-74,164],.50,.96],
      [[57,131],[70,138],[54,154],[78,162],.49,.93],
      [[0,178],[-10,197],[-30,202],[-36,232],.57,1],
      [[0,185],[15,202],[42,200],[44,231],.57,1],
    ];
    if(grow>.001) {
      {
        branches.push([[-77,132],[-100,146],[-97,175],[-122,189],.56,.87],
          [[75,136],[98,150],[94,178],[122,193],.57,.89],
          [[-47,171],[-75,173],[-86,196],[-107,221],.54,1],
          [[44,176],[79,186],[91,209],[109,227],.58,1]);
      }
      let k=0;
      const previous=[];
      const joins=[[1,.43],[2,.49],[0,.5],[0,.56],[1,.69],[2,.65],[3,.63],[4,.61]];
      for(const b of branches){
        const i=k++,u=ramp(grow,b[4],b[5]);if(u<.001)continue;
        let node=map(b[0]);
        if(i>4){const [tr,q]=joins[i-5];node=at(previous[tr],q)}
        else if(i===1||i===2)node=at(trunk,i===1?.634:.756);
        const pts=curve(node,map(b[1]),map(b[2]),map(b[3]),25);
        previous[i]=pts;
        ray(pts,u,i<3?3.9:i<5?3.15:2.4,tint,.88);
        if(u<1)shine(...at(pts,u),3.8,pearl,.99);
        const d=(b[3][0]>0?1:-1),size=ramp(u,.67,1),q=at(pts,u);
        if(size>.005) {
          const a= i===0?-Math.PI*.5:-Math.PI*.5+d*(i===1||i===2?1.0:.57);
          for(let j=-1;j<=1;j++) {
            const L=(j===0?33:24)*size;
            leaf(q[0],q[1],a+j*.70,L, L*.205,(i+j)%3===0,3*i+j);
          }
          {
            const shimmer=.45+.45*sin(t*3.86+i*4.35);
            shine(...q,4.1*size,pearl,.65+.33*shimmer);
            star(q[0],q[1],12*size*shimmer,.85);
          }
        }
        if(u>.99&&i<5)pulse(pts,frac(t*.83+i*.32),gold,.65,3.1);
      }
    }
    if(win>0)for(let j=0;j<6;j++){
      const mid=(j-2.5)*.5,r=wave(t-(t0+4.69+j*.10),.44);
      star(400+sin(mid)*184,gy-161-125*cos(mid)-11*r,11*r,r);
    }
    // The moving rule follows the sapling. The warning clears as the
    // additional agents bring enough compute to lift it.
    const x=upper[0]-3*strain, y=root[1]-54-96*ramp(grow,.145,.73);
    const low=1-step(t0+1.28,t0+2.45);
    caption('Too few actions per second',x,y-23-typeSize*1.34,quiet,low);
    caption('to sustain the goal',x,y-23,quiet,low);
    rule([[x-58,y],[x+58,y]],quiet,2.3,low*.78);
    caption('The goal stands',400,50,mint,ramp(win,.48,1));
  }
  function players() {
    for(let i=0;i<4;i++) {
      const age=t-start[i];if(age<0)continue;
      const x=xs[i], z=clamp(age/.55), k=1+2.9*(z-1)**3+1.9*(z-1)**2,
        squash=wave(age-.50,.19),first=i===1,blink=wave(frac(t*.29+i*.253)-.78,.027),
        tilt=(i<2?1:-1)*((first?.124*strain:0)+.02+.023*sin(t*3+i*1.9)),
        yay= t-(t0+4.66+i*.09),jump=13*sin(Math.PI*clamp(yay/.4));
      if(k<.001)continue;
      c.save();c.translate(x,gy);c.scale(k,k);
      c.save();c.scale(1,.17);light(0,0,65,first?gold:mint,.42);c.restore();
      kit.agent(c,0,-jump,107,{color:first?'gold':'mint',blink,
        emotion:first&&strain>.8?'sad':win>.34?'happy':(first&&t>.65&&t<4.6||!first&&age>.35&&helped<.75)?'effort':'normal',
        tilt,squash:Math.max(squash,.57*strain*(first?1:0),wave(yay-.40,.12)),look:i<2?.8:-.8});
      c.restore();
    }
  }
  c.save();c.lineCap='round';c.lineJoin='round';
  network();
  sapling();
  players();
  c.restore();
}
  /* A self-contained nine-second story. Advancing, seeking and replaying
     all read the same clock, including the corresponding lines of copy. */
  function workStory(el){
    const cv=el.querySelector('canvas'), ctx=cv.getContext('2d');
    const slider=el.querySelector('input'), toggle=el.querySelector('.story-toggle');
    const lines=Array.from(el.querySelectorAll('.work-lines p'));
    const stops=Array.from(el.querySelectorAll('.story-stops button'));
    const duration=+slider.max,reduce=root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let time=reduce?duration:0,playing=!reduce,visible=false,started=false,frame=0,last=0,stage=-1;
    const changeButton=()=>{
      let label='Play story',path='M6 4L20 12L6 20Z';
      if(playing&&started){label='Pause story';path='M6 4h4v16H6zM14 4h4v16h-4z'}
      else if(time>=duration){
        label='Replay story';path='M4 11a8 8 0 1 1 1.26 5.35 M4 4v7h7';
      }
      toggle.setAttribute('aria-label',label);
      toggle.title=label;
      const icon=toggle.querySelector('path');
      icon.setAttribute('d',path);
      icon.setAttribute('fill',time>=duration?'none':'currentColor');
      icon.setAttribute('stroke',time>=duration?'currentColor':'none');
      icon.setAttribute('stroke-width',2.1);
    };
    const render=()=>{
      const current=time<2.87?0:time<7.07?1:2;
      if(current!==stage){
        stage=current;
        stops.forEach((b,i)=>{
          b.setAttribute('aria-current',i===stage?'step':'false');
          lines[i].classList.toggle('current',stage===i);
          lines[i].setAttribute('aria-hidden',String(i!==stage));
        });
      }
      slider.value=time;
      slider.style.setProperty('--filled',time/duration*100+'%');
      slider.setAttribute('aria-valuetext',stops[current].textContent+', '+Math.round(time)+' of 9 seconds');
      if(cv.width&&cv.height) {ctx.clearRect(0,0,800,640);drawCompute(ctx,time,kit)}
    };
    const fit=()=>{
      const b=cv.getBoundingClientRect();
      if(!b.width||!b.height)return;
      const d=Math.min(2.5,Math.max(1.5,root.devicePixelRatio||1));
      cv.width=Math.round(b.width*d);cv.height=Math.round(b.height*d);
      ctx.setTransform(cv.width/800,0,0,cv.height/640,0,0);
      render();
    };
    const advance=now=>{
      frame=0;
      if(!visible||!started||!playing||document.hidden)return;
      if(last)time=Math.min(duration,time+Math.max(0,(now-last)/1000));
      last=now;
      render();
      if(time>=duration){playing=false;changeButton();return}
      frame=requestAnimationFrame(advance);
    };
    const schedule=()=>{
      if(frame)cancelAnimationFrame(frame);
      frame=last=0;
      if(visible&&started&&playing&&!document.hidden)frame=requestAnimationFrame(advance);
    };
    function seek(t,run){
      time=t;playing=run;
      changeButton();render();schedule();
    }
    toggle.addEventListener('click',()=>{
      const run=!started||!playing;
      started=true;
      seek(time>=duration?0:time,run);
    });
    slider.addEventListener('input',()=>seek(+slider.value,false));
    stops.forEach((b,i)=>b.addEventListener('click',()=>seek([2.79,5.20,duration][i],false)));
    el.addEventListener('net:restart',()=>{
      started=false;
      seek(reduce?duration:0,!reduce);
    });
    new ResizeObserver(fit).observe(cv);
    new IntersectionObserver(([entry])=>{
      // Wait until the illustration can be read before starting. Explicit
      // playback works even with the controls at the edge of the viewport.
      visible=entry.isIntersecting;
      if(visible&&(entry.intersectionRatio>=.56||entry.intersectionRect.height>=innerHeight*.54))started=true;
      changeButton();schedule();
    },{threshold:[0,.18,.32,.43,.56]}).observe(cv);
    document.addEventListener('visibilitychange',schedule);
    if(document.fonts)document.fonts.ready.then(render);
    changeButton();fit();render();
  }

  /* ================= why Mycelium: five moves, in the soil and in the network =================
     Seen from above. Six agents start in different places. Each sends fine threads out in every direction. The
     threads that grow toward a neighbour meet and join, piece by piece, until one path runs from the start to the
     food: the first path, built together. Twice a thread goes astray, and the neighbour bridges the gap. The
     threads that found nothing are drawn back, and what the path carries feeds every agent on it.
     Then it keeps improving, round after round. New threads leave the path. A shorter way across a bend is raced
     against the path, wins, and the path moves onto it. Longer ways and dead ends are drawn back. The path grows
     shorter and stronger, and the next round has already begun when the picture ends.
     One picture carries both readings. Each agent is a small mushroom with threads in its own colour, and each label
     names a thing twice: first as the fungus, then, after a slash, as the agents. The page lights
     one of its five notes in step. */
  const F_T = [0, 3.4, 8.0, 9.6, 11.6], F_RT = 3.0, F_N = 3, F_CYC = F_T[4] + F_RT * F_N + 1.9, HYPHA = [208, 232, 216];   // when each of the five moves begins; the last one is F_N rounds long
  const F_SAY = { search: ['exploring pathways', 'thinking strategies'], food: ['food', 'the goal'], fix: 'a neighbour bridges the gap', first: 'the first path, built together', dead: ['a dead end', 'a strategy that failed'], cut: ['a shorter pathway', 'a better thinking strategy'], gain: 'detours cut: ' };   // a pair is said twice: as the fungus / as the agents
  class Fungus {
    constructor(cfg) { this.cfg = cfg; this.maxPx = 2e6; this.fresh = true; }
    clock(now, fixed) { const tc = now % F_CYC, fade = ease(seg(tc, 0, 0.5)) * (1 - ease(seg(tc, F_CYC - 0.7, F_CYC))); let step = 0; while (step < 4 && tc >= F_T[step + 1]) step++; const q = tc - F_T[4], round = q < 0 ? -1 : Math.floor(q / F_RT); return { now: now, tc: tc, step: step, fade: fade, phrase: -1, round: round, t: q < 0 ? 0 : q - round * F_RT }; }
    still() { return F_T[4] + F_RT + 1.62; }
    seek(i, cur) { return Math.floor(cur / F_CYC) * F_CYC + F_T[Math.max(0, Math.min(4, i))] + 0.02; }
    init(w, h, d) {
      const cfg = this.cfg, r = rng((cfg.seed || 1) * 7919), small = this.small = w < 560, sc = this.sc = Math.max(0.62, Math.min(1.2, w / 1000)), n = this.n = 120; this.w = w; this.h = h;
      const xa = w * 0.06, xb = w * 0.94, y0 = h * 0.5;
      const val = (o, u) => { const f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)); return lerp(o[i], o[i + 1], f - i); };
      const pt = this.pt = (o, u) => [lerp(xa, xb, clamp(u)), y0 + val(o, u)];
      const piece = this.piece = (o, ua, ub, m) => Array.from({ length: m + 1 }, (_, k) => pt(o, lerp(ua, ub, k / m)));
      const long = pts => { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; };
      const inside = p => p[0] > w * 0.012 && p[0] < w * 0.988 && p[1] > h * 0.045 && p[1] < h * 0.955;
      const dir = (o, u) => { const a = pt(o, u - 0.012), b = pt(o, u + 0.012); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
      /* a fine thread: it leaves `from` at angle a, runs len, and curls by `bend` on the way */
      const thread = (from, a, len, bend, wob, ph) => Array.from({ length: 25 }, (_, j) => { const u = j / 24, th = a + bend * u * (1 - 0.35 * u) + wob * Math.sin(u * 5.4 + ph) * u, q = len * u; return [from[0] + Math.cos(th) * q, from[1] + Math.sin(th) * q]; });
      /* the first route wanders */
      const o0 = new Float32Array(n + 1); for (let j = 0; j <= n; j++) { const u = j / n; o0[j] = h * (0.24 * Math.sin(7.414 * u + 0.5) + 0.08 * Math.sin(16.3 * u + 2.1)) * Math.pow(Math.sin(Math.PI * u), 0.6); }
      /* six agents, each starting at its own place along it */
      const U = this.U = [0, 1, 2, 3, 4, 5].map(i => (i + 0.5) / 6), turn = [3, 0, 5, 2, 4, 1], born = this.born = U.map((_, i) => 0.3 + 0.2 * turn[i]);
      /* search: from each, fine threads in every direction but along the route. The outer ones are shorter, so neighbours never cross.
         Every second thread carries one short twig, leaning away from the middle of its fan */
      const fans = this.fans = [], nS = small ? 3 : 4;
      U.forEach((u, i) => { const H = pt(o0, u), ta = dir(o0, u);
        for (const sg of [-1, 1]) for (let k = 0; k < nS; k++) { const off = (k - (nS - 1) / 2) / ((nS - 1) / 2), a = ta + sg * 1.5708 + off * 0.95, wob = 0.05 + 0.04 * r(), ph = r() * 6.28, bend = sg * (i % 2 ? 0.34 : -0.34) * (0.6 + 0.4 * r());
          let len = (58 + 46 * r()) * sc * (small ? 0.78 : 1) * (1 - 0.38 * Math.abs(off)), pts = thread(H, a, len, bend, wob, ph); while (!inside(pts[24]) && len > 14) { len *= 0.86; pts = thread(H, a, len, bend, wob, ph); }
          const t0 = born[i] + 0.2 + 0.07 * k + 0.12 * r(), dur = len / (46 * sc), t1 = F_T[2] + 0.1 + 0.11 * i + 0.25 * r(); fans.push({ pts: pts, t0: t0, dur: dur, t1: t1, who: i });
          if (k % 2 === (sg > 0 ? 0 : 1)) { const j = 11 + Math.floor(r() * 5), p = pts[j], q = pts[j + 1], tl = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, tan = [(q[0] - p[0]) / tl, (q[1] - p[1]) / tl], a2 = Math.atan2(tan[1], tan[0]) + (off < 0 ? -1 : 1) * 0.4, l2 = len * 0.3, e2 = [p[0] + Math.cos(a2) * l2, p[1] + Math.sin(a2) * l2]; if (inside(e2)) fans.push({ pts: peel(p, tan, e2, 10, 0.3), t0: t0 + (j / 24) * dur, dur: dur * 0.3, t1: t1, who: i, twig: true }); } } });
      /* build: neighbours grow toward each other along the route and join in the middle. Twice a thread goes astray, and the
         neighbour bridges the whole gap. `own` is who laid which part, once it is whole */
      const links = this.links = [], sparks = this.sparks = [], own = this.own = [[0, U[0], 0]], TG = [3.6, 3.8, 4.5, 4.7, 5.1], FIX = [0, 3];
      const grow = (ua, ub, who, t0, t1) => links.push({ pts: piece(o0, ua, ub, 24), t0: t0, t1: t1, who: who });
      grow(U[0], 0, 0, 4.3, 5.1); sparks.push([pt(o0, 0), 5.1]);
      for (let i = 0; i < 5; i++) { const tg = TG[i], um = (U[i] + U[i + 1]) / 2;
        if (FIX.indexOf(i) < 0) { grow(U[i], um, i, tg, tg + 0.8); grow(U[i + 1], um, i + 1, tg, tg + 0.8); sparks.push([pt(o0, um), tg + 0.8]); own.push([U[i], um, i], [um, U[i + 1], i + 1]); continue; }
        const a = pt(o0, U[i]), ta = dir(o0, U[i]), q = pt(o0, lerp(U[i], um, 0.9)), sg = i % 2 ? 1 : -1, end = [q[0], q[1] + sg * h * 0.12];
        links.push({ pts: peel(a, [Math.cos(ta), Math.sin(ta)], end, 20, 0.5 * sg), t0: tg, t1: tg + 0.6, back: tg + 1.0, who: i, bad: true }); grow(U[i + 1], U[i], i + 1, tg + 1.0, tg + 1.9); sparks.push([a, tg + 1.9]); own.push([U[i], U[i + 1], i + 1]);
        if (!this.fixAt) this.fixAt = [pt(o0, um), tg + 1.9, sg]; }
      grow(U[5], 1, 5, 6.2, 7.0); own.push([U[5], 1, 5]); this.done = 7.0;      // the last piece reaches the food: the path is whole
      /* keep improving: every round a shorter way is tried across a bend, and wins. Longer ways and dead ends are tried too, and lose.
         The last entry is the round that has only just begun when the picture ends */
      const flat = (o, ua, ub) => { const nx = Float32Array.from(o), a = val(o, ua), b = val(o, ub); for (let j = 0; j <= n; j++) { const u = j / n; if (u <= ua || u >= ub) continue; const q = (u - ua) / (ub - ua), ch = lerp(a, b, q); nx[j] = ch + (o[j] - ch) * (1 - 0.8 * Math.pow(Math.sin(Math.PI * q), 0.7)); } return nx; };
      const PLAN = [{ cut: [[2, 4]], arc: [[0, 1]], stub: [5] }, { cut: [[0, 2], [4, 5]], arc: [[2, 3]], stub: [3] }, { cut: [[1, 4]], arc: [[4, 5]], stub: [0, 5] }, { cut: [[0, 3]], arc: [], stub: [4, 2] }];
      const O = this.O = [o0], tries = this.tries = [];
      PLAN.forEach((pl, p) => { const cur = O[p], list = []; let nx = cur;
        pl.cut.forEach(c => { const ua = U[c[0]], ub = U[c[1]], old = piece(cur, ua, ub, 40), pts = piece(flat(cur, ua, ub), ua, ub, 40); nx = flat(nx, ua, ub); list.push({ kind: 'cut', pts: pts, old: old, ratio: long(pts) / long(old), who: c[0] }); });
        pl.arc.forEach(c => { const ua = U[c[0]], ub = U[c[1]], old = piece(cur, ua, ub, 40), out2 = val(cur, (ua + ub) / 2) - (val(cur, ua) + val(cur, ub)) / 2 >= 0 ? 1 : -1, pts = old.map((q, k) => [q[0], q[1] + out2 * h * 0.13 * Math.pow(Math.sin(Math.PI * k / 40), 2)]); list.push({ kind: 'arc', pts: pts, old: old, ratio: long(pts) / long(old), who: c[1] }); });
        pl.stub.forEach((i, k) => { const p0 = pt(cur, U[i]), sg = (i + p + k) % 2 ? 1 : -1, a = dir(cur, U[i]) + sg * 1.25, ph = r() * 6.28; let len = (84 + 40 * r()) * sc, pts = thread(p0, a, len, sg * 0.3, 0.05, ph); while (!inside(pts[24]) && len > 16) { len *= 0.86; pts = thread(p0, a, len, sg * 0.3, 0.05, ph); } list.push({ kind: 'stub', pts: pts, who: i }); });
        list.forEach((q, k) => { q.k = k; }); tries.push(list); if (p < F_N) O.push(nx); });
      const L0 = long(piece(o0, 0, 1, 120)) - (xb - xa); this.gain = O.map(o => 1 - (long(piece(o, 0, 1, 120)) - (xb - xa)) / L0);      // how much of the first path's wandering is gone
      /* soil: a faint lattice, soft at every edge */
      const pair = offscreen(w, h, d || 1), b = pair[1], stp = 15 * Math.max(0.8, sc); this.back = pair[0];
      b.fillStyle = 'rgba(244,246,235,.05)'; for (let py = stp * 0.6, row = 0; py < h; py += stp, row++) for (let px = (row % 2 ? stp / 2 : 0) + 4; px < w; px += stp) b.fillRect(px, py, 1.1, 1.1);
      b.globalCompositeOperation = 'destination-in'; let g = b.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.06, 'rgba(0,0,0,1)'); g.addColorStop(0.94, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = g; b.fillRect(0, 0, w, h);
      g = b.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.16, 'rgba(0,0,0,1)'); g.addColorStop(0.84, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = g; b.fillRect(0, 0, w, h);
    }
    frame(x, c, glow) {
      const w = this.w, h = this.h, sc = this.sc, n = this.n, now = c.now, tc = c.tc, L = 1, small = this.small, U = this.U, O = this.O, pt = this.pt, piece = this.piece, o0 = O[0], fs = Math.round(11 * Math.max(0.92, sc)), lw = 1.05 * sc, done = this.done;
      /* as a fungus every thread is pale, with only a breath of its own colour; as agents it takes that colour fully */
      const tint = k => mix(HYPHA, PAL[k % PAL.length], 0.3 + 0.7 * L);
      x.clearRect(0, 0, w, h); x.globalAlpha = c.fade; x.globalCompositeOperation = 'lighter';
      /* search: the fine threads around every agent. Later they are drawn back */
      for (const q of this.fans) { const g = out(seg(tc, q.t0, q.t0 + q.dur)), back = ease(seg(tc, q.t1, q.t1 + 0.9)), e = g * (1 - back); if (e <= 0.01) continue; const col = tint(q.who); taper(x, q.pts, e, col, col, lw, lw * 0.55, (q.twig ? 0.45 : 0.75) * (1 - back * 0.5)); if (g < 1 && back <= 0) dot(x, ...at(q.pts, e), 1.5 * sc, WHITE, 0.9); }
      /* build: the pieces of the first path, each in the colour of the agent that laid it */
      const sweep = ease(seg(tc, done + 0.1, done + 0.9)), front = 1 - sweep;
      if (tc < done + 0.05) { for (const q of this.links) { let e = out(seg(tc, q.t0, q.t1)); const wrong = q.bad ? seg(tc, q.t1 - 0.15, q.t1 + 0.1) : 0; if (q.bad) e *= 1 - ease(seg(tc, q.back, q.back + 0.6)); if (e <= 0.01) continue;
          const col = mix(tint(q.who), BAD, wrong * 0.8), wd = lerp(1.25, 1.9, q.bad ? 0 : ease(seg(tc, q.t1, q.t1 + 0.35))) * sc; taper(x, q.pts, e, col, col, wd, wd, 0.92); if (e < 1 && wrong <= 0) dot(x, ...at(q.pts, e), 2 * sc, WHITE, 1); } }
      else if (sweep < 1) for (const s of this.own) { const ub = Math.min(s[1], front); if (ub <= s[0]) continue; const col = tint(s[2]); taper(x, piece(o0, s[0], ub, 16), 1, col, col, 1.9 * sc, 1.9 * sc, 0.92); }
      for (const s of this.sparks) { const z = seg(tc, s[1], s[1] + 0.55); if (z > 0 && z < 1) { ring(x, s[0][0], s[0][1], (4 + 20 * z) * sc, WHITE, 0.85 * (1 - z), 1.3); dot(x, s[0][0], s[0][1], 3.2 * sc * (1 - z * 0.6), WHITE, 1 - z); } }
      /* the path itself: gold from the moment it is whole. In each round it moves onto the shorter way that won, and carries more */
      const rd = c.round, t = c.t, rr = Math.min(Math.max(rd, 0), F_N), m = rd >= 0 && rd < F_N ? ease(seg(t, 1.95, 2.7)) : 0, A = O[rr], B = O[Math.min(F_N, rr + 1)];
      let o = A; if (m > 0) { o = new Float32Array(n + 1); for (let j = 0; j <= n; j++) o[j] = A[j] + (B[j] - A[j]) * m; }
      const prog = rd < 0 ? 0 : rr + m, P = piece(o, 0, 1, 110);
      if (sweep > 0) { const wd = (2.3 + 0.32 * prog) * sc; taper(x, sweep < 1 ? piece(o, front, 1, 90) : P, 1, GOLD, GOLD, wd, wd, 0.96);
        if (sweep < 1) dot(x, ...pt(o, front), 3.4 * sc, WHITE, 1);
        else { const cnt = 3 + Math.floor(prog); for (let k = 0; k < cnt; k++) { const v = frac(now * (0.15 + 0.035 * prog) + k / cnt); comet(x, q => q < 0 ? null : at(P, 1 - q), v, (1.9 + 0.2 * prog) * sc, mix(GOLD, WHITE, 0.45), Math.min(1, v * 8) * Math.min(1, (1 - v) * 8)); } } }
      /* share: one strong pulse from the food feeds every agent it passes */
      const feed = seg(tc, F_T[3] + 0.1, F_T[3] + 1.5); if (feed > 0 && feed < 1) dot(x, ...at(P, 1 - feed), 3.8 * sc, WHITE, 1);
      const fed = U.map(u => { const z = seg(tc, F_T[3] + 0.1 + 1.4 * (1 - u), F_T[3] + 0.9 + 1.4 * (1 - u)); return z > 0 && z < 1 ? 1 - z : 0; });
      /* keep improving: this round's tries. A way across a bend is raced against the path, and the shorter one wins */
      const ends = []; let best = null;
      if (rd >= 0) for (const q of this.tries[Math.min(rd, this.tries.length - 1)]) { const g = out(seg(t, 0.1 + q.k * 0.1, 1.2 + q.k * 0.1)), col = tint(q.who), gone = rd < F_N ? ease(seg(t, 1.95, 2.7)) : 0; if (g <= 0.01) continue;
        if (q.kind === 'stub') { const e = g * (1 - gone); if (e <= 0.01) continue; taper(x, q.pts, e, col, col, lw * 1.1, lw * 0.6, 0.8 * (1 - gone * 0.5)); if (g < 1) dot(x, ...at(q.pts, e), 1.7 * sc, WHITE, 0.95); else if (rd < F_N) ends.push([q.pts[24], seg(t, 1.3, 1.5) * (1 - gone)]); continue; }
        const win = q.kind === 'cut' && rd < F_N, e = q.kind === 'arc' ? g * (1 - gone) : g, a = win ? 1 - m : 1 - (q.kind === 'arc' ? gone * 0.5 : 0);
        if (e > 0.01 && a > 0.01) { taper(x, q.pts, e, col, col, lw * 1.25, lw * 1.25, 0.9 * a); if (g < 1) dot(x, ...at(q.pts, g), 1.8 * sc, WHITE, 0.95); }
        if (rd >= F_N) continue; if (win && !best) best = q;
        const va = seg(t, 1.35, 1.35 + 0.55 * q.ratio), vb = seg(t, 1.35, 1.9), first = 1.35 + 0.55 * Math.min(1, q.ratio), z = seg(t, first, first + 0.55);
        if (va > 0 && va < 1) dot(x, ...at(q.pts, va), 2.6 * sc, WHITE, 1); if (vb > 0 && vb < 1) dot(x, ...at(q.old, vb), 2.6 * sc, GOLD, 1);
        if (z > 0 && z < 1) ring(x, q.pts[40][0], q.pts[40][1], (5 + 20 * z) * sc, q.ratio < 1 ? GOLD : INK, 0.85 * (1 - z), 1.4);
        /* the bend that was left behind fades */
        if (win && m > 0) { x.setLineDash([2, 5]); thin(x, q.old, 0, 1, INK, 1, 0.26 * m * (1 - seg(t, 2.55, 2.98))); x.setLineDash([]); } }
      /* the start, the food, and the agents on the path */
      const S = pt(o, 0), G = pt(o, 1), reach = seg(tc, done - 0.1, done + 0.3), seen = ease(seg(tc, 0.2, 0.8));
      dot(x, S[0], S[1], 2.6 * sc, mix(HYPHA, WHITE, 0.5), seen); ring(x, S[0], S[1], 6.5 * sc, HYPHA, 0.5 * seen, 1.2);
      if (reach > 0) { dot(x, G[0], G[1], 4 * sc * (0.9 + 0.1 * Math.sin(now * 2.3)), GOLD, reach); ring(x, G[0], G[1], 8.5 * sc * (1 + 0.06 * Math.sin(now * 1.7)), GOLD, 0.5 * reach, 1.2); if (reach < 1) ring(x, G[0], G[1], (8 + 30 * reach) * sc, GOLD, 0.8 * (1 - reach), 1.5); }
      else { ring(x, G[0], G[1], 6.5 * sc, GOLD, 0.65 * seen, 1.2); x.fillStyle = rgba(GOLD, 0.8 * seen); x.fillRect(G[0] - 1.2, G[1] - 1.2, 2.4, 2.4); }
      const homes = U.map((u, i) => { const k = pop(seg(tc, this.born[i], this.born[i] + 0.45)), p = pt(o, u), z = seg(tc, this.born[i], this.born[i] + 0.8); if (k > 0.02) { dot(x, p[0], p[1], 2.5 * sc * k, tint(i), 0.95 * (1 - 0.5 * L)); ring(x, p[0], p[1], 5.4 * sc * k, tint(i), 0.5 * (1 - L), 1.1); if (z > 0 && z < 1) ring(x, p[0], p[1], (6 + 22 * z) * sc, tint(i), 0.7 * (1 - z), 1.2); if (fed[i] > 0) ring(x, p[0], p[1], (6 + 16 * (1 - fed[i])) * sc, GOLD, 0.85 * fed[i], 1.4); } return [p, k]; });
      x.globalCompositeOperation = 'source-over'; if (glow) { x.globalAlpha = 1; return; }
      /* a thread that went astray, and the dead ends of this round */
      for (const q of this.links) if (q.bad) { const a = seg(tc, q.t1 - 0.05, q.t1 + 0.1) * (1 - seg(tc, q.back, q.back + 0.5)); if (a > 0.01) cross(x, q.pts[20][0], q.pts[20][1], 3.6 * sc, BAD, 0.95 * a); }
      ends.forEach(q => { if (q[1] > 0.01) cross(x, q[0][0], q[0][1], 3 * sc, BAD, 0.8 * q[1]); });
      /* the words. A pair is said twice, as the fungus and as the agents: on one line with a slash where there is room, on two lines where there is not */
      const tag = (say, px, py, a, wt) => { if (a <= 0.01) return; const DIM = [150, 160, 152], rows = typeof say === 'string' ? [[[say, GOLD]]] : small ? [[[say[0], MINT]], [['/ ', DIM], [say[1], GOLD]]] : [[[say[0], MINT], ['  /  ', DIM], [say[1], GOLD]]];
        x.font = (wt || 500) + ' ' + fs + 'px ' + MONO; x.textAlign = 'left'; x.textBaseline = 'middle';
        const wide = rows.map(r => r.reduce((n2, q) => n2 + x.measureText(q[0]).width, 0)), bw = Math.max(...wide) + 16, lh = fs * 1.5, bh = rows.length * lh + 7, bx = Math.max(5, Math.min(w - 5 - bw, px - bw / 2)), by = Math.max(5, Math.min(h - 5 - bh, py - bh / 2));
        x.fillStyle = 'rgba(6,18,16,' + (0.82 * a).toFixed(3) + ')'; x.strokeStyle = rgba(GOLD, 0.2 * a); x.lineWidth = 1; rrect(x, bx, by, bw, bh, 5); x.fill(); x.stroke();
        rows.forEach((r, i) => { let tx = bx + (bw - wide[i]) / 2; r.forEach(q => { x.fillStyle = rgba(q[1], a); x.fillText(q[0], tx, by + 3.5 + lh * (i + 0.5) + 0.5); tx += x.measureText(q[0]).width; }); }); };
      { const f = this.fixAt, mid = pt(o, 0.5);
        tag(F_SAY.search, small ? 0 : w / 2, small ? 24 : 20, 0.95 * seg(tc, 1.1, 1.6) * (1 - seg(tc, F_T[1] - 0.2, F_T[1] + 0.3)));
        tag(F_SAY.food, small ? w : G[0], G[1] - (small ? 44 : 21 * sc), 0.9 * seg(tc, 0.7, 1.3) * (1 - seg(tc, 3.0, 3.6)));
        if (!small) tag(F_SAY.fix, f[0][0], f[0][1] - f[2] * 27 * sc, 0.95 * seg(tc, f[1] + 0.1, f[1] + 0.5) * (1 - seg(tc, done - 0.1, done + 0.4)));
        tag(F_SAY.first, small ? 0 : mid[0], small ? 18 : mid[1] + 30 * sc, 0.95 * seg(tc, done + 0.9, done + 1.3) * (1 - seg(tc, F_T[3] - 0.3, F_T[3] + 0.2)), 600);
        if (!small && rd === 0 && ends[0]) tag(F_SAY.dead, ends[0][0][0], ends[0][0][1] - 17 * sc, 0.9 * ends[0][1]);
        if (best) { const p = best.pts[12], up = best.old[12][1] > p[1] ? -1 : 1; tag(F_SAY.cut, p[0], small ? h - 26 : p[1] + up * 40 * sc, 0.95 * seg(t, 1.6, 1.9) * (1 - seg(t, 2.6, 2.95)), 600); } }
      /* how far it has come */
      if (rd >= 0) { const a = ease(seg(tc, F_T[4] + 0.1, F_T[4] + 0.6)), hs = Math.max(0.92, sc), pc = Math.round(100 * lerp(this.gain[rr], this.gain[Math.min(F_N, rr + 1)], m));
        label(x, 'Round ' + (rd + 1), 16, 20, INK, 0.9 * a, Math.round(13 * hs), { align: 'left', sans: true, w: 600 });
        label(x, F_SAY.gain + pc + '%', 16, 20 + 20 * hs, GOLD, 0.9 * a * seg(pc, 0, 6), fs, { align: 'left' }); }
      /* an agent stands at each starting point */
      homes.forEach((q, i) => mush(x, q[0][0], q[0][1] - 13.5 * sc, 6.3 * sc, PAL[i % PAL.length], { k: q[1], a: L * c.fade, plain: true }));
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
      if (!glow) U.forEach((u, k) => { const a = intro ? ease(seg(t, 0.2 + k * 0.16, 0.7 + k * 0.16)) : 1; if (a <= 0) return; const q = this.pt(o, u); x.strokeStyle = 'rgba(244,246,235,' + (0.17 * a).toFixed(3) + ')'; x.lineWidth = 1; x.setLineDash([2, 5]); x.beginPath(); x.moveTo(q[0], this.ych + fs); x.lineTo(q[0], q[1] - 9 * sc); x.stroke(); x.setLineDash([]); label(x, Y_STEPS[k], q[0], this.ych, INK, 0.95 * a, small ? fs : fs + 2, { sans: true, w: 600, box: !small }); });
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
      U.forEach((u, k) => { const a = intro ? pop(seg(t, 0.2 + k * 0.16, 0.6 + k * 0.16)) : 1; if (a <= 0.02) return; const q = this.pt(o, u), hit = intro ? seg(t, arrive(k), arrive(k) + 0.25) : 1, gold = laid >= 1 ? 1 : seg(laid, u - 0.02, u + 0.02); x.fillStyle = '#061210'; x.beginPath(); x.arc(q[0], q[1], 4.6 * sc * a, 0, 6.2832); x.fill(); ring(x, q[0], q[1], 4.6 * sc * a, mix(INK, mix(GOLD, WHITE, 0.5), gold), lerp(0.35, 1, hit), 1.6 * sc); if (hit > 0 && hit < 1) ring(x, q[0], q[1], (5 + 14 * hit) * sc, INK, 0.7 * (1 - hit), 1.2); });
      const ca = intro ? ease(seg(t, 0.9, 1.5)) : 1, pulse = intro ? bell(seg(t, 6.15, 6.9)) : Math.max(bell(seg(t, 2.6, 3.1)), bell(seg(t, 3.8, 4.7)));
      if (ca > 0) { const cx0 = xb, cy0 = y0 - chh / 2, cc = mix(INK, GOLD, on), rr = 7 * sc; x.fillStyle = 'rgba(6,18,16,' + (0.9 * ca).toFixed(3) + ')'; x.beginPath(); if (x.roundRect) x.roundRect(cx0, cy0, cw, chh, rr); else x.rect(cx0, cy0, cw, chh); x.fill(); x.strokeStyle = rgba(cc, (0.4 + 0.45 * on) * ca); x.lineWidth = 1.3; x.stroke();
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
    const cfg=JSON.parse(el.dataset.net);
    if(cfg.mode==='work'){workStory(el);return}
    const cv = el.querySelector('canvas'), ctx = cv.getContext('2d'), eng = cfg.mode === 'recipe' ? new Recipe(cfg) : cfg.mode === 'idea' ? new Fungus(cfg) : new Hero(cfg), phr = Array.from(el.querySelectorAll('[data-phrases] span')), list = Array.from(el.querySelectorAll('[data-steps] li')), tabs = Array.from(el.querySelectorAll('[data-steps] button'));
    const still = root.matchMedia('(prefers-reduced-motion: reduce)').matches; let w = 0, h = 0, seen = false, raf = 0, phrase = -2, step = -1, shift = 0, held = null, last = 0, n = 0, back = null, begun = false; eng.el = el;
    const useGlow=cfg.mode!=='hero';
    let glow, gx, G;
    if(useGlow){
      glow=document.createElement('canvas');
      gx=glow.getContext('2d');
      G = [0, 1, 2].map(() => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; }); glow.className = 'net-glow'; glow.setAttribute('aria-hidden', 'true'); cv.parentNode.insertBefore(glow, cv);
    }
    let layoutKey;
    const fit = () => { const b = cv.getBoundingClientRect();
      if(cfg.mode==='hero'){
        const words=el.querySelector('[data-words]').getBoundingClientRect();
        const key=[b.width,b.height,words.width,words.bottom-b.top,words.top-b.top,root.devicePixelRatio].map(n=>Math.round(n*10)).join('/');
        if(key===layoutKey) return;
        layoutKey=key;
      } if (b.width < 40 || b.height < 32) return; let d = Math.min(2, Math.max(cfg.mode==='hero'?1.4:1,root.devicePixelRatio||1)); if (eng.maxPx && b.width * b.height * d * d > eng.maxPx) d = Math.max(1, Math.sqrt(eng.maxPx / (b.width * b.height))); w = b.width; h = b.height; cv.width = Math.round(w * d); cv.height = Math.round(h * d); ctx.setTransform(d, 0, 0, d, 0, 0);
      if(useGlow){
        const k = w * h > 700000 ? 0.4 : 0.5; glow.width = Math.max(4, Math.round(w * k)); glow.height = Math.max(4, Math.round(h * k)); G.forEach((g, i) => { g[0].width = Math.max(1, glow.width >> i); g[0].height = Math.max(1, glow.height >> i); }); G[0][1].setTransform(glow.width / w, 0, 0, glow.height / h, 0, 0);
      }
      eng.init(w, h, d); if (eng.back !== back) { if (back) back.remove(); back = eng.back || null; if (back) { back.className = 'net-back'; back.setAttribute('aria-hidden', 'true'); cv.parentNode.insertBefore(back, glow||cv); } } n = 0; kick(); };
    let restUntil=0, restAt=0, lastFrame=0;
    const kick = () => { if (!raf && seen && w && !document.hidden) raf = requestAnimationFrame(frame); };
    document.addEventListener('visibilitychange',()=>{ if(document.hidden&&eng.pause)eng.pause(); kick(); });
    const frame = now => { raf = 0; if (!seen || document.hidden) return;
      if(!still && n && now-lastFrame<1000/(cfg.mode==='hero'?30:60)-1) return kick();
      lastFrame=now;
      last = still ? (held === null ? eng.still() : held) : eng.fresh && !begun ? 0 : now / 1000 + shift; if(restUntil){
        if(restUntil>now) last=Math.min(last,restAt);
        else {shift=restAt-restUntil/1000;last=now/1000+shift;restUntil=0;}
      } const c = eng.clock(last, still); eng.frame(ctx, c);
      n++;
      if (useGlow && (n % 2 === 1 || still)) {                                  // the glow moves slowly enough to be drawn every other frame
        GLOW = true; eng.frame(G[0][1], c, true); GLOW = false; const A = G[0][0], B = G[1][0], C = G[2][0], bx = G[1][1], cx = G[2][1];
        bx.globalCompositeOperation = 'copy'; bx.globalAlpha = 1; bx.drawImage(A, 0, 0, B.width, B.height); cx.globalCompositeOperation = 'copy'; cx.drawImage(B, 0, 0, C.width, C.height);
        bx.globalCompositeOperation = 'lighter'; bx.globalAlpha = 0.9; bx.drawImage(C, 0, 0, B.width, B.height);
        gx.globalCompositeOperation = 'copy'; gx.globalAlpha = 0.55; gx.drawImage(A, 0, 0); gx.globalCompositeOperation = 'lighter'; gx.globalAlpha = 0.8; gx.drawImage(B, 0, 0, glow.width, glow.height); }
      if (c.phrase !== phrase) { phrase = c.phrase; phr.forEach((s, i) => s.classList.toggle('on', i === phrase)); }
      if (c.step !== undefined && c.step !== step) { step = c.step; list.forEach((s, i) => s.classList.toggle('on', i === step)); tabs.forEach((b, i) => b.setAttribute('aria-current', i === step ? 'step' : 'false')); }
      if (!still) kick(); };
    /* a scene can be asked to begin again, when the part of the page it is in is opened */
    el.addEventListener('net:restart', () => { if(cfg.mode==='hero')return; shift = -performance.now() / 1000; held = null; restUntil=0; n = 0; fit(); });
    /* a step can be picked: the scene moves to the moment that step begins */
    tabs.forEach((b, i) => b.addEventListener('click', () => { if (!eng.seek) return; const to = eng.seek(i, last);
      // Show each selected step long enough to read, including in a still scene.
      const offsets=cfg.mode==='idea'?[2.84,3.98,.86,1.36,1.91]:[6.5,.93,.54,.93,.68,.24];
      const moment = to + offsets[i];
      if (still) { held = moment; kick(); }
      else {
        const now=performance.now(), lead=Math.min(.95,offsets[i]);
        restAt=moment; restUntil=now+(lead+4.9)*1000;
        shift=moment-lead-now/1000;
        kick();
      } }));
    let pendingResize;
    const resize=new ResizeObserver(()=>{
      if(cfg.mode!=='hero')return fit();
      // Only rebuild the detailed static scene once the resize settles.
      clearTimeout(pendingResize);
      pendingResize=setTimeout(fit,80);
    });
    resize.observe(cv);
    if (cfg.mode==='hero') resize.observe(el.querySelector('[data-words]'));
    new IntersectionObserver(es => { seen = es[0].isIntersecting; if(!seen&&eng.pause)eng.pause(); kick(); }, { rootMargin: '80px' }).observe(cv); fit();
    /* a scene that tells a story from its start waits, empty, until a good part of it is on screen */
    if (eng.fresh && !still) new IntersectionObserver(es => { if (es[0].isIntersecting && !begun) { begun = true; shift = -performance.now() / 1000; } }, { threshold: 0.3 }).observe(cv);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  }
  // The vision and roadmap use the same light, colors and little agents as the hero.
  function illustrations(kit){
    const {glow,oval,stops,agent}=kit;
    const tau=Math.PI*2,rad=Math.PI/180,{cos,sin,abs,sqrt,pow}=Math;
    const mint='#a2efd0',gold='#ffcf78',cream='#fff9dd',ice='#ecfff4';
    function edge(c,color,weight=1){c.strokeStyle=color;c.lineWidth=weight;c.stroke()}
    function shape(c,points,fill,color,width=1){
      c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));
      if(fill){c.closePath();c.fillStyle=fill;c.fill()}
      if(color)edge(c,color,width);
    }
    function alpha(c,a,draw){if(a<=.001)return;c.save();c.globalAlpha*=Math.min(1,a);draw();c.restore()}
    function beam(c,x,y,r,color){
      glow(c,x,y,r*6,color,.33);glow(c,x,y,r*2.7,color,.74);
      oval(c,x,y,r,r,cream)
    }
    function ring(c,x,y,rx,ry,col,w=1){
      c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);edge(c,col,w)
    }
    function gradient(c,x,y,b,d,...colors){
      return stops(c.createLinearGradient(x,y,b,d),colors.map((v,i)=>[i/(colors.length-1),v]))
    }
    function box(c,x,y,w,h,r,color,stroke,weight=1){
      c.beginPath();c.roundRect(x,y,w,h,r);if(color){c.fillStyle=color;c.fill()}if(stroke)edge(c,stroke,weight);
    }
    function stars(c,w,h,t,amount=66){
      for(let i=1;i<=amount;i++){
        const x=w*(.04+.92*(i*.75487766%1)),y=h*(.055+.89*(i*.364723%1));
        c.globalAlpha=.32+.23*cos(i*2+t*.76);
        const r=i%4===2?1.1:.68;
        oval(c,x,y,r,r,i%8===0?gold:mint)
      }
      c.globalAlpha=1;
    }
    function comet(c,p,u,col,w=2.8,trail=.19){
      if(u<0||u>1+trail)return;
      for(let j=1;j<=10;j++){
        const a=u-trail*(1.1-.1*j),b=u-trail*(1-.1*j);
        if(a>=0&&b<=1)alpha(c,j*.092,()=>shape(c,[p(a),p(b)],null,col,w*.82));
      }
      if(u>=0&&u<=1)alpha(c,Math.min(1,10*u,(1-u)*10),()=>beam(c,...p(u),w,col));
    }
    function thread(c,x0,y0,x1,y1,x2,y2,x3,y3,col,time=0){
      c.beginPath();c.moveTo(x0,y0);c.bezierCurveTo(x1,y1,x2,y2,x3,y3);
      edge(c,col+'14',5);edge(c,col+'a5',1.5);
      const sample=u=>{
        const v=1-u,a=v*v*v,b=3*v*v*u,d=3*u*u*v,e=u*u*u;
        return [x0*a+x1*b+x2*d+x3*e,y0*a+y1*b+y2*d+y3*e]
      };
      comet(c,sample,1.33*(time%1),col,3.1,.19)
    }
    // Land sampled from Natural Earth via world-atlas. Each row contains
    // the latitude index, sample count, and pairs of occupied intervals.
    const earthRows=[[-66,25,1,2],[-65,31,1,30],[-64,37,3,12,13,14,15,36],[-63,44,4,13,18,42],[-62,50,5,15,18,20,22,48],[-61,56,4,16,20,21,22,54],[-60,62,6,18,26,60],[-59,68,7,22,29,65],[-58,74,10,11,13,14,17,25,34,71],[-57,80,17,18,19,21,24,27,36,77],[-56,86,19,21,28,29,41,84],[-55,92,29,31,47,52,53,89],[-54,98,30,32,58,59,60,68,70,93],[-53,104,64,72,75,94],[-52,110,35,36,71,73,82,91,93,94,95,99],[-51,115,36,38],[-50,121,40,42],[-42,164,49,50,51,52],[-40,174,52,54,58,60],[-39,179,52,55],[-38,184,54,58],[-37,189,56,60],[-36,193,57,61,187,188],[-35,198,59,63,191,193],[-34,202,61,65,197,199],[-33,206,61,67,186,188,201,202],[-32,210,62,69,190,192,207,208],[-31,215,64,70,193,194,212,213],[-30,218,65,74,196,197,198,199,215,217],[-29,222,66,76,197,203],[-28,226,68,77,199,200,201,208],[-27,230,69,78,79,80,127,128,189,191,201,202,203,211,225,226],[-26,233,71,83,129,135,192,197,204,215],[-25,237,71,84,131,138,195,203,206,219],[-24,240,73,86,132,141,197,222],[-23,243,73,88,133,143,199,225],[-22,246,75,90,134,146,202,228],[-21,249,76,91,135,147,203,230],[-20,252,77,93,137,149,206,234],[-19,254,77,94,137,152,158,160,207,234],[-18,257,79,97,139,154,160,163,210,237],[-17,259,79,100,140,155,161,164,212,237],[-16,262,80,102,141,157,164,167,217,240],[-15,264,80,103,141,158,165,168,221,240],[-14,266,81,104,142,161,166,170,224,241],[-13,268,80,105,143,163,167,171,225,237,239,242,267,268],[-12,269,79,106,144,165,170,173,228,237,241,244],[-11,271,78,106,145,166,172,173,230,232,233,238,242,244],[-10,272,79,108,146,167,173,174,235,240,244,245],[-9,274,78,109,148,168,236,237,245,246],[-8,275,78,110,148,169,232,233,252,253],[-7,276,78,111,148,168,234,235,246,248,250,252,261,262],[-6,277,78,112,149,169,223,227,236,237,245,253,259,260],[-5,278,77,112,149,169,221,223,246,253],[-4,278,77,112,149,170,220,221,246,252,256,257],[-3,279,77,110,148,170,219,222,228,230,232,234,242,243,244,251],[-2,279,78,105,106,107,148,171,217,223,225,230,232,235,243,244,246,249,256,257],[-1,279,77,104,146,172,217,220,225,230,232,235,241,244],[0,280,69,70,78,101,148,174,218,221,225,232],[1,279,78,101,147,174,216,219,224,231,233,234,238,239],[2,279,80,101,148,176,214,215,216,218,219,220,226,231],[3,279,80,100,147,176,214,216,218,220,223,224,228,231],[4,278,80,99,132,135,137,139,144,177,213,215,217,219,229,232],[5,278,79,95,131,177,201,202,216,218,229,230,235,236],[6,277,76,77,79,94,129,177,200,202,215,216,233,236],[7,276,74,75,76,78,80,91,128,177,197,198,199,200,213,215,218,219,234,235],[8,275,72,74,80,88,89,90,127,177,196,199,213,214,217,219,232,233],[9,274,71,73,125,169,175,176,195,198,212,213,215,220,230,231,232,233],[10,272,70,73,124,170,193,197,211,212,213,219],[11,271,66,73,123,167,168,172,192,196,209,218,226,228],[12,269,65,72,123,165,167,174,190,195,208,216,225,226],[13,268,60,68,122,163,166,174,189,195,204,214,224,225],[14,266,58,68,76,77,122,162,164,175,187,195,203,212,222,224],[15,264,55,61,65,68,79,81,120,159,162,174,185,194,201,210,212,213],[16,262,55,61,66,68,75,77,120,159,160,174,185,195,199,209,211,212],[17,259,54,59,72,74,117,156,158,172,179,181,182,194,196,211],[18,257,50,51,53,59,70,71,117,154,157,171,178,212,215,216],[19,254,48,49,51,58,116,152,153,163,165,167,174,211,212,213],[20,252,48,49,50,58,116,151,152,163,165,166,167,210],[21,249,46,47,48,57,68,69,115,148,149,159,161,163,164,208],[22,246,47,57,67,68,116,157,159,206],[23,243,44,45,46,57,59,61,65,67,115,143,144,154,156,204],[24,240,43,44,45,66,114,132,134,201],[25,237,42,65,112,129,132,134,141,198,204,205],[26,233,41,66,112,124,140,195,201,202],[27,230,38,66,111,122,138,191,199,202],[28,226,37,66,114,120,136,189,193,195,199,202],[29,222,36,64,106,110,119,120,124,125,128,142,144,184,185,187,189,191,195,198],[30,218,35,64,104,109,119,120,122,124,125,139,142,181,185,187,194,195],[31,215,34,63,102,107,119,121,122,137,139,179,180,184,191,192],[32,210,33,63,100,106,114,115,117,123,124,127,129,134,137,181,187,188],[33,206,32,62,98,105,109,111,114,119,127,130,133,178,184,185],[34,202,32,62,101,106,107,109,110,118,124,128,130,177,181,183],[35,198,31,62,63,65,98,106,107,115,117,118,119,125,127,174],[36,193,31,62,63,65,96,113,114,116,118,123,125,171],[37,189,29,60,66,67,93,168],[38,184,30,57,58,60,63,65,92,164,165,166],[39,179,26,56,90,159,160,161],[40,174,26,59,60,61,86,88,89,157,163,164],[41,169,24,46,48,58,80,82,83,85,87,152,158,159],[42,164,6,7,22,45,46,56,78,80,81,82,87,145,154,155],[43,159,8,9,22,43,45,53,77,79,83,85,89,140,148,151],[44,154,9,10,11,12,20,40,45,51,75,76,81,82,83,84,86,137,144,147],[45,149,9,10,18,36,43,49,72,73,79,81,85,133,140,142],[46,143,8,11,17,34,41,45,46,47,74,79,81,129,132,133,136,137],[47,138,6,12,13,33,39,42,68,69,71,76,77,79,80,128,131,133],[48,132,6,32,38,40,48,51,68,73,74,124,125,126,127,130],[49,127,5,31,34,35,38,41,46,49,66,70,71,127],[50,121,7,31,32,34,36,39,44,47,54,56,64,68,69,73,74,121],[51,115,2,61,65,66,69,70],[52,110,3,60,65,66,68,69,77,78],[53,104,1,57,63,67,73,74],[54,98,5,12,13,17,18,20,21,22,23,25,26,27,28,31,36,43,54,59,66,67,68,69,70,95,96,98],[55,92,5,7,16,19,21,22,23,28,32,40,53,54,60,61,63,87],[56,86,14,18,22,26,30,38,56,57,60,61,62,74,77,79],[57,80,12,15,16,17,19,23,28,35,58,66,67,69],[58,74,12,13,14,15,19,21,26,34,49,50,55,60],[59,68,12,14,15,16,23,30,45,46,52,56],[60,62,11,12,16,18,19,28,49,50],[61,56,14,16,17,25,30,31],[62,50,12,13,14,15,16,23,27,29,38,39],[63,44,10,11,12,20,33,34],[64,37,11,13,14,16],[65,31,12,13]];
    function makeWorld(){
      const xyz=([lon,lat])=>[cos(lat*rad)*sin(lon*rad),sin(lat*rad),cos(lat*rad)*cos(lon*rad)];
      const land=[];
      for(const [i,n,...bounds] of earthRows){
        for(let k=0;k<bounds.length;k+=2)
          for(let j=bounds[k];j<bounds[k+1];j++)
            land.push(xyz([(j+(i%2===0?0:.5))/n*360-180,i*1.285]));
      }
      const nodes=[[-122,37],[-74,41],[-99,19],[-46,-23],[-77,-12],[-58,-34],[-1,52],[13,52],[3,6],[37,-1],[18,-34],[55,25],[77,13],[103,1],[140,35],[151,-34],[117,40],[127,37],[-6,34],[79,30],[106,-6],[101,14],[29,41],[44,12],[18,60],[-22,64],[-97,33],[-63,45],[-157,21],[174,-36],[-70,-33],[107,51]].map(xyz);
      const pairs=[[0,1],[0,2],[0,28],[0,27],[2,26],[1,26],[1,3],[1,6],[2,4],[4,3],[4,30],[3,8],[3,5],[3,10],[5,30],[6,7],[6,8],[6,11],[6,25],[7,24],[7,22],[7,19],[8,9],[8,10],[8,18],[9,10],[9,11],[9,12],[11,12],[11,22],[11,23],[12,13],[12,14],[12,19],[13,15],[13,17],[13,20],[13,21],[14,17],[14,28],[14,15],[15,20],[15,29],[16,17],[16,19],[16,21],[16,31],[18,22],[18,6],[19,21],[24,31],[25,27],[28,29]];
      const bridges=pairs.map(([a,b],i)=>{
        const p=nodes[a],q=nodes[b],height=Math.min(.31,Math.hypot(...p.map((v,k)=>v-q[k]))*.255);
        const pts=Array.from({length:41},(_,j)=>{
          const part=j/40, v=p.map((f,k)=>f*(1-part)+q[k]*part);
          const d=(1+height*sin(part*Math.PI))/Math.hypot(...v);
          return v.map(f=>f*d);
        });
        return {pts,i,col:i%3===1?gold:mint}
      });
      const tilt=rad*18,tx=sin(tilt),tz=cos(tilt),r=209;
      return function earth(c,t){
        stars(c,600,600,t,126);
        c.translate(300,298);
        const angle=rad*(28+t*2.3),cx=cos(angle),cz=sin(angle);
        const project=([a,b,d])=>{
          const x=a*cx-d*cz,z=d*cx+a*cz;
          return [x*r,(z*tx-b*tz)*r,z*tz+b*tx];
        };
        glow(c,0,0,299,'#38c59e',.45);
        for(let j=1;j<=16;j++)ring(c,0,0,r+j*.87,r+j*.87,'rgba(98,224,189,'+(.05*Math.exp(-j*.19))+')',2.2);
        const sea=stops(c.createRadialGradient(-52,-82,18,0,0,r),[[0,'#174636'],[.58,'#0a2923'],[.94,'#081d1b'],[1,'#123931']]);
        oval(c,0,0,r,r,sea);
        oval(c,0,0,r,r,stops(c.createRadialGradient(0,0,0,0,0,r),[[0,'#88ffe000'],[.75,'#80ffe000'],[.96,'#95feda14'],[1,'#a0f4dd49']]));
        ring(c,0,0,r,r,'#a9f0ce65',1.2);
        // Draw all land cells of a brightness band as a single path.
        const bands=[[],[],[],[],[]];
        for(let j=0;j<land.length;j++){
          const [x,y,z]=project(land[j]);if(z<.025)continue;
          const b=(1.8*z+1.3-(x+y)*.003+.9*sin(182*j))|0;
          bands[Math.min(4,Math.max(0,b))].push([x,y,1.08+.42*z])
        }
        for(let i=0;i<bands.length;i++){
          c.fillStyle=['#549c89a8','#65b399ad','#78caaeae','#82dcbeb8','#b3ffe2d9'][i];
          c.beginPath();
          for(const [x,y,s] of bands[i]){c.moveTo(x+s,y);c.arc(x,y,s,0,tau)}
          c.fill();
        }
        for(const {pts,i,col} of bridges){
          const visible=pts.map(project);
          const mid=visible[20][2];
          if(mid<-.46)continue;
          const a=visible.findIndex(p=>p[2]>=0),b=visible.findLastIndex(p=>p[2]>=0);
          if(a<0||b-a<4)continue;
          const path=visible.slice(a,b+1);
          const opacity=Math.min(1,Math.max(.12,mid*1.8+.08));
          const use=col===gold;
          const stroke=c.createLinearGradient(path[0][0],path[0][1],path.at(-1)[0],path.at(-1)[1]);
          stroke.addColorStop(0,col+(a?'00':'52'));stroke.addColorStop(.5,col+(use?'e7':'97'));stroke.addColorStop(1,col+(b<40?'00':'55'));
          alpha(c,opacity,()=>{
            shape(c,path,null,stroke,use?1.45:1.18);
            const sample=u=>{
              let f=u*(path.length-1),k=Math.min(path.length-2,Math.floor(f));
              return [0,1].map(x=>path[k][x]+(path[k+1][x]-path[k][x])*(f-k))
            };
            comet(c,sample,((t/(3.95+i%4*.66)+i*.618)%1)*1.55,col,use?2.35:1.85,.145)
          });
        }
        nodes.forEach((pt,i)=>{
          const [x,y,z]=project(pt);if(z<0)return;
          const col=i%3?gold:mint;
          alpha(c,z*5,()=>{
            glow(c,x,y,22,col,.47);
            const u=(i*.398+t*.32)%1;
            alpha(c,(1-u)*.8,()=>ring(c,x,y,5+u*11,5+u*11,col,1));
            beam(c,x,y,i%3?3.25:2.7,col);
          });
        });
      }
    }
    function sparkle(c,x,y,t,col){
      c.save();c.translate(x,y);glow(c,0,0,23,col,.21);
      const f=.72+.25*sin(t*2.8+x);c.scale(f,f);
      c.beginPath();c.moveTo(0,-11); c.quadraticCurveTo(1,-1,9,0);c.quadraticCurveTo(1,1,0,11);c.quadraticCurveTo(-1,1,-9,0);c.quadraticCurveTo(-1,-1,0,-11);
      c.closePath();c.fillStyle=cream;c.fill();c.restore()
    }
    function platformLight(c,x,y,size,col){
      c.save();c.translate(x,y);c.scale(1,.24);
      glow(c,0,0,size,col,.24);glow(c,0,0,size*.53,col,.31);c.restore();
    }
    function player(c,x,y,w,t,i){
      const color=i===1?'gold':'mint';
      platformLight(c,x,y,w,color==='mint'?mint:gold);
      agent(c,x,y,w,{color,blink:Math.max(0,1-abs((t+i*.88)%5.2-4.15)*6),emotion:sin(t*.91+i)>0?'happy':'normal',tilt:(1-i)*.064,look:(1-i)})
    }
    function coin(c,x,y,r,t){
      c.save();c.translate(x,y);
      glow(c,0,0,r*2.25,'#ffbb54',.34);
      c.scale(.94+.05*cos(t),1);c.rotate(-.15+.093*cos(t*.9));
      oval(c,0,r*.07,r,r,'#b7732f');
      oval(c,0,0,r,r,gradient(c,-r,-r,r,r,'#ffed9d','#ffbd50','#b96b22','#ffdc77'));
      ring(c,0,0,r,r,'#fff1ba',r*.036);
      oval(c,0,0,r*.84,r*.84,gradient(c,0,-r,0,r,'#efa843','#ffcf65','#ffedaf'));
      ring(c,0,0,r*.84,r*.84,'#aa5a158a',r*.055);
      ring(c,0,r*.035,r*.75,r*.75,'#fffbc491',r*.028);
      const pts=Array.from({length:10},(_,i)=>{const s=r*(i%2?.302:.568);return [s*sin(i*tau/10),-s*cos(i*tau/10)]});
      shape(c,pts.map(([x,y])=>[x,y+r*.05]),'#fff6d7');
      shape(c,pts,gradient(c,-r*.4,-r*.4,0,r*.7,'#a7631e','#db8329','#fca940'),'#ce7823',r*.033);
      c.beginPath();c.arc(0,0,r*.95,0,tau);c.clip();
      const a=r*(-1.8+((t*.265)%1)*5);
      shape(c,[[a-r*.5,-r],[a,-r],[a-r,r],[a-r*1.5,r]],'#fffee94d');
      c.restore()
    }
    function flag(c,x,y,size,t){
      c.save();c.translate(x,y);c.scale(size,size);
      platformLight(c,0,0,62,gold);
      shape(c,[[0,0],[0,-78]],null,'#fff0bd',3.4);
      beam(c,0,-79,3.1,gold);
      const top=[],bot=[];
      for(let j=0;j<=28;j++){
        const k=j/28,f=5*sin(t*1.7-k*6)*k;
        top.push([k*62,-71+f]);bot.unshift([k*62,-33+f-6*k])
      }
      shape(c,[...top,[51,-55+3.4*sin(t*1.7-5)],...bot],gradient(c,0,0,62,0,'#f9b75c','#ffe69a','#ffc562','#eb9441'),'#ffe4ab',1.4);
      c.restore()
    }
    function channel(c,t){
      const y=201;
      [79,220,361].forEach((x,i)=>{
        const dx=(i-1)*47;
        if (i===1) thread(c,x,284,x+64,324,x+57,234,244,199,gold,t/3.75+.23);
        else thread(c,x,286,x,325,220+dx,306,220+dx,y-8,mint,t/3.75+i*.23);
        player(c,x,285,i===1?73:65,t,i)
      });
      glow(c,210,120,172,'#7ddcb4',.14);
      // Overlapping takes of the same video; the best result comes forward.
      for(let i=2;i>=0;i--){
        c.save();c.translate(220,119+i*10);c.rotate((i===1?-.15:i===2?.15:0));
        box(c,-124,-77,248,153,17,gradient(c,-100,-77,92,110,i?'#1e4a3e':'#205546','#0b2421'),i?'#93ebba7a':'#b5fad6b8',1.65);
        c.restore()
      }
      for(let j=0;j<5;j++)shape(c,[[121,83+j*16],[319,83+j*16]],null,'#a5ffdb18');
      const p=u=>[120+u*197,139-u*56-6*sin(u*17-.6+t*.5)+4*sin(36*u+t*.6)];
      const pts=Array.from({length:92},(_,j)=>p(j/91));
      shape(c,[[120,153],...pts,[317,153]],gradient(c,0,91,0,153,'#75ffbe4a','#a5f3ce00'));
      shape(c,pts,null,mint,2.2);comet(c,p,(t/5%1)*1.37,gold,3.5);
      oval(c,220,110,37,37,'#091e1bde');ring(c,220,110,37,37,'#b7ebcf88',1.5);
      shape(c,[[212,95],[235,110],[212,125]],gold,gold,4);
      shape(c,[[119,170],[321,170]],null,'#c6fbe135',4);
      const x=138+149*(.5-.5*cos(t*.94));
      shape(c,[[119,170],[x,170]],null,gold,4);beam(c,x,170,4.6,gold);
      sparkle(c,355,53,t,gold);sparkle(c,61,143,t+.32,mint)
    }
    function reward(c,t){
      const f=t/5;
      thread(c,86,168,131,52,300,43,351,163,mint,f);
      thread(c,351,205,286,319,146,323,86,208,gold,f+.45);
      glow(c,220,173,154,'#ffb652',.117);
      const u=sin(t*1.6);
      coin(c,220,178+4*u,61,t);
      player(c,76,202,76,t,0);flag(c,337,200,1,t);
      sparkle(c,277,112,t+.1,gold);sparkle(c,165,237,t+1,gold);
      sparkle(c,327,254,t+.2,mint)
    }
    function hosting(c,t){
      // Separate routes share a single flag at the summit.
      const paths=[[[18,274],[50,217],[110,198],[134,165],[189,120],[220,101],[251,122],[300,172],[326,182],[371,239],[422,275]],
                   [[20,275],[102,228],[153,182],[220,101],[237,170],[280,224],[390,272]],
                   [[110,276],[153,213],[180,170],[220,101],[202,183],[228,259],[257,279]]];
      glow(c,224,148,156,mint,.14);
      for(const p of paths)shape(c,p,gradient(c,220,111,220,278,'#5ba88788','#1b58446a','#0c2a2300'));
      for(let i=0;i<5;i++){
        const u=i*.2;
        shape(c,[[22+i*17,279],[109+i*11,217+i*6],[155+i*6,155+u*62],[220,101],[242+u*51,153+u*32],[292+i*12,224],[414-i*22,272]],null,'#75f1be30',1.05)
      }
      flag(c,220,102,.98,t);
      thread(c,67,287,183,266,90,173,220,102,mint,t/3.5+.52);
      thread(c,365,287,262,232,353,203,220,102,mint,t/3.5+.2);
      thread(c,214,319,274,268,165,203,220,102,gold,t/3.6);
      player(c,69,284,69,t,0);player(c,214,315,74,t,1);player(c,365,284,69,t,2);
      beam(c,220,102,4,gold);sparkle(c,304,86,t,mint);sparkle(c,109,133,t+1,mint)
    }
    function training(c,t){
      // The open runs are refined into a dataset and go back to a personal machine.
      const center=214;
      for(let j=0;j<3;j++){
        const y=91+j*85, x=j===1?33:49;
        thread(c,x+31,y,122,y,123,185,194,185+j*9,mint,t/3.46+j*.34);
        c.save();c.translate(x,y);c.rotate((j-1)*.12);
        box(c,-24,-29,49,58,7,gradient(c,-22,-26,16,20,'#28584a','#112e28'),'#b3f8d5b8',1.5);
        for(let k=0;k<4;k++)shape(c,[[-12,-13+k*8],[k===3?2:12,-13+k*8]],null,k===j?'#fff2bc':'#a9e5c99e',2.6);
        c.restore()
      }
      thread(c,218,178,277,178,255,159,304,159,gold,t/3.4+.05);
      glow(c,center-21,171,118,'#76efc1',.22);
      for(let j=0;j<4;j++){
        const y=219-26*j-3*j*sin(t*1.28+j*.5);
        const x=185,f=j===3?gold:mint;
        const p=[[x-62,y],[x,y-28],[x+62,y],[x,y+28]];
        shape(c,[p[0],[x-62,y+8],[x,y+36],[x+62,y+8],p[2],p[3]],j===3?'#a47032':'#154239',f+'aa',1.3);
        shape(c,p,gradient(c,x-55,y-24,x+62,y+20,...(j===3?['#f5b051','#fff6b9','#dfa652']:['#40826c','#286053','#14362b'])),f,1.8);
        if(j===3){
          for(let k=1;k<=3;k++)shape(c,[[x-14-(k-2)*10,y-6+(k-2)*4],[x+14-(k-2)*10,y+6+(k-2)*4]],null,'#8d5a25bb',2.8)
        }
      }
      const x=352,y=177;
      platformLight(c,x,231,93,mint);
      box(c,x-62,y-56,124,91,9,gradient(c,x-62,y-56,x+62,y+46,'#7ec4a3','#306653','#adedd0'),'#c2ffdb',1.7);
      box(c,x-56,y-50,112,79,6,'#091e1a');
      shape(c,[[x-62,y+35],[x+62,y+35],[x+77,y+51],[x+73,y+55],[x-73,y+55],[x-77,y+51]],gradient(c,x,y+35,x,y+55,'#3d7968','#6ba694','#29574a'),'#a7dfc9',1.6);
      for(let j=0;j<8;j++)shape(c,[[x-53+j*14,y+40],[x-44+j*14,y+40]],null,'#173d36',3);
      shape(c,[[x-11,y+47],[x+11,y+47]],null,'#d6ffea77',3.3);
      const field=Array.from({length:6},(_,j)=>[x+sin(t*.23+tau*j/6)*28,y-11+cos(t*.23+tau*j/6)*28]);
      field.forEach((a,i)=>{shape(c,[field[(i+1)%6],a,field[(i+3)%6]],null,mint+'b4',1.4)});
      field.forEach((p,i)=>beam(c,...p,3,i%2===0?mint:gold));beam(c,x,y-11,5,gold);
      sparkle(c,215,74,t,gold);sparkle(c,317,91,t+.4,mint)
    }
    return {channel,reward,hosting,training,earth:makeWorld()};
  }
  function mountArt(){
    const items=[...document.querySelectorAll('canvas[data-art]')];
    if(!items.length)return;
    const scenes=illustrations(kit),reduce=root.matchMedia('(prefers-reduced-motion: reduce)');
    for(const cv of items){
      const c=cv.getContext('2d'), scene=scenes[cv.dataset.art],world=cv.dataset.art==='earth';
      const width=world?600:440,height=world?600:354;
      let seen=false,frame=0,last=null,time=0;
      const draw=()=>{
        const size=cv.getBoundingClientRect().width;
        if(!size)return;
        const scale=Math.min(2,Math.max(1.45,root.devicePixelRatio||1));
        const w=Math.round(size*scale),h=Math.round(w*height/width);
        if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
        c.setTransform(w/width,0,0,h/height,0,0);
        c.clearRect(0,0,width,height);
        c.save();c.lineJoin=c.lineCap='round';
        scene(c,time);c.restore()
      };
      const tick=now=>{
        if(!seen||document.hidden||reduce.matches)return;
        frame=requestAnimationFrame(tick);
        if(last!==null&&now-last<40)return;
        time+=last===null?0:Math.min(.1,(now-last)/1000);last=now;draw()
      };
      const update=()=>{
        cancelAnimationFrame(frame);last=null;
        if(!seen||document.hidden)return;
        if(reduce.matches)draw();else frame=requestAnimationFrame(tick)
      };
      new ResizeObserver(()=>{if(seen)draw()}).observe(cv);
      new IntersectionObserver(entries=>{seen=entries[0].isIntersecting;update()}).observe(cv);
      reduce.addEventListener('change',update);
      document.addEventListener('visibilitychange',update)
    }
  }
  root.MyceliumNetwork = { mount: mount };
  const go = () => { document.querySelectorAll('[data-net]').forEach(mount); mountArt(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})(window);
