/* The cast. Cut-out puppets: each limb is its own painting in cast.webp, and everything here moves the joints.
   LC_CAST(c, env) returns the draw functions; c is the canvas context in world units. */
window.LC_CAST = (c, env) => {
  const {sin, cos, max, min, abs, PI, floor, random} = Math, TAU = PI * 2, R = LC_RIG.p, K = LC_RIG.s, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const img = s => { const i = new Image(); i.decoding = 'async'; i.src = 'assets/' + s; return i }, ok = i => i.complete && i.naturalWidth;
  const A = {rig: img('cast.webp'), head: img('cat-head.webp')}, tints = {};
  const mk = (w, h) => { const k = document.createElement('canvas'); k.width = max(1, Math.ceil(w)); k.height = max(1, Math.ceil(h)); return k };
  /* a whole atlas washed with one colour: far limbs in shade, the charred, the electrocuted, the ghost */
  function tint(src, name, colr) { if (/^(far|amb)/.test(name) && !tints[src + name]) for (const k in tints) if (/^rig(far|amb)/.test(k) && !k.endsWith(amb) && !(keep && k.endsWith(keep)) && k !== 'righot') delete tints[k]; const id = src + name; if (tints[id]) return tints[id]; if (!ok(A[src])) return A[src]; const k = mk(A[src].width, A[src].height), x = k.getContext('2d'); x.drawImage(A[src], 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = colr; x.fillRect(0, 0, k.width, k.height); return tints[id] = k }
  /* everybody stands in the light of the world they walk through */
  let amb = '', keep = ''; const light = a => { amb = a }, warm = a => { keep = a; const o = amb; amb = a; sheet(); sheet('far'); amb = o };
  const sheet = m => m === 'far' ? tint('rig', 'far' + amb, 'rgba(14,12,26,.38)') : m === 'burnt' ? tint('rig', 'burnt', 'rgba(20,11,9,.93)') : m === 'xray' ? tint('rig', 'xray', 'rgba(14,20,60,.96)') : m === 'hot' ? tint('rig', 'hot', 'rgba(255,70,20,.55)') : amb ? tint('rig', 'amb' + amb, amb) : A.rig;
  function part(n, x, y, r = 0, sx = 1, sy = 1, m) { const p = R[n]; if (!p || !ok(A.rig)) return; c.save(); c.translate(x, y); if (r) c.rotate(r); if (sx !== 1 || sy !== 1) c.scale(sx, sy); c.drawImage(sheet(m), p[0], p[1], p[2], p[3], -p[4], -p[5], p[2] / K, p[3] / K); c.restore() }
  /* what a flying piece needs to be drawn on its own */
  const piece = (n, m, fx = 0, fw = 1) => { const p = R[n]; return {im: sheet(m), sx: p[0] + p[2] * fx, sy: p[1], sw: p[2] * fw, sh: p[3], W: p[2] / K * fw, H: p[3] / K, ox: p[4] - p[2] / K * fx, oy: p[5]} };

  const KEY = ['c', 'a', 'r', 'p', 'i'], M = LC_RIG.m, TH = KEY.map(k => M[k].leg[0]), SH = KEY.map(k => M[k].leg[1]);
  /* how each of them walks */
  const GAIT = [
    {a: .52, k: .75, lean: .10, bob: 1.6, arm: .5, head: .05},      /* the client: short steps, belly first */
    {a: .95, k: 1.75, lean: .26, bob: 3, arm: .3, head: .06},       /* account: a full sprint in flares */
    {a: .55, k: .9, lean: -.03, bob: 2.2, arm: .65, head: .09},     /* the creative: slouches */
    {a: .5, k: .8, lean: .06, bob: 1.2, arm: .4, head: .04},        /* the producer: marches */
    {a: .62, k: 1.2, lean: -.08, bob: 2.2, arm: .2, head: .07}      /* the intern: leans back under the coffee */
  ];
  /* joints for a walking pose; the hip height follows from the lower foot, so feet stay on the floor */
  const beat = (t, T, d, off = 0) => { const u = ((t + off) % T + T) % T / d; return u < 1 ? sin(u * PI) ** 2 : 0 };
  /* fear: 0..1, the moment they notice the cat. seed: nobody walks quite like the next one */
  function walk(kind, ph, go = 1, t = 0, fear = 0, seed = 0) {
    const g0 = GAIT[kind], v = sin(seed * 9.7), g = {...g0, a: g0.a * (1 + v * .12), k: g0.k * (1 - v * .10), lean: g0.lean + v * .035, arm: g0.arm * (1 + sin(seed * 5.1) * .25)}, th = [], sh = []; let low = 0;
    for (const i of [0, 1]) { const q = ph + i * PI, a = g.a * sin(q) * go + g.lean * .4, k = -(g.k * max(0, cos(q)) ** 1.4 * go + .08); th.push(a); sh.push(a + k); const l = cos(a) * TH[kind] + cos(a + k) * SH[kind], d = abs(l - low); low = i ? max(low, l) + max(0, 4 - d) ** 2 / 16 : l }
    const s2 = sin(ph * 2), P = {hy: -low, th, sh, lean: g.lean + s2 * .025 * go, sx: 1 + s2 * .018, sy: 1 - s2 * .022, head: sin(ph * 2 - 1.1) * g.head * go, hb: cos(ph * 2 - .7) * g.bob * go, ua: [], fa: [], ph, t};
    const sw = sin(ph) * g.arm * go;
    const talk = beat(t, 2.9, 1.7, seed); P.head += sin(t * 10.5) * .035 * talk + sin(t * 1.7 + seed) * .03; P.lean += sin(t * 1.3 + seed) * .015;
    if (kind === 0) { /* the client wags a finger, and now and then slams both fists down */ const q = beat(t, 3.7, .75, seed), z = sin(t * 7); P.ua = [lerp(1.15 + z * .22, 2.5, q), lerp(sw, 2.3, q)]; P.fa = [lerp(1.5 + sin(t * 7 - .8) * .30, 2.9, q), lerp(sw + .35 + sin(ph - .9) * .15, 2.7, q)]; P.hy -= q * 7; P.sy += q * .05 - beat(t - .5, 3.7, .35, seed) * .09; P.sx += beat(t - .5, 3.7, .35, seed) * .08 + sin(ph * 2 + 1) * .02; P.head += -q * .14 + beat(t - .5, 3.7, .35, seed) * .16 }
    else if (kind === 1) { /* account never stops running, looks over her shoulder, almost trips */ const q = beat(t, 3.1, .6, seed), z = sin(ph * 2 - .8) * .12; P.ua = [.55 + sw * .4 + q * .5, .75 - sw * .4 + q * .9]; P.fa = [1.75 + sw * .3 + z, 1.95 - sw * .2 + z]; P.lean += q * .20; P.head += -q * .24 + beat(t, 4.3, .9, seed + 2) * .20 }
    else if (kind === 2) { /* the creative sighs with the whole body, then shrugs */ const q = beat(t, 4.2, 1.3, seed), e = beat(t, 6.4, .9, seed + 3); P.ua = [lerp(-sw, .75, e), lerp(sw, -.65, e)]; P.fa = [lerp(-sw + .45 + sin(ph - .7) * .14, 2.0, e), lerp(sw + .4, -1.7, e)]; P.head += q * .16 - e * .10; P.sy += -q * .035; P.lean -= q * .05 }
    else if (kind === 3) { /* the producer throws his weight behind every shout */ const q = max(0, sin(t * 5.2)) ** 3 * (.35 + .65 * talk), z = sin(ph * 2) * .06; P.ua = [1.05 + q * .30, lerp(sw, 1.5, talk * .8) + sin(t * 10) * .12 * talk]; P.fa = [2.2 - q * .30, lerp(sw + .3, 1.7, talk * .8) + sin(t * 10 - .9) * .25 * talk]; P.lean += q * .11; P.head += -q * .07 + z; P.hb -= q * 2 }
    else { /* the intern lives for the tower of cups */ const w = sin(t * 2.1 + seed) * .5 + sin(t * 3.7) * .5; P.ua = [.35 + s2 * .05 + w * .10, .45 + s2 * .05 - w * .10]; P.fa = [1.55 + s2 * .07 - w * .08, 1.6 + s2 * .07 + w * .08]; P.lean += w * .06; P.head += w * .10; P.tower = w }
    if (fear > 0) { const f = sin(min(1, fear) * PI), up = kind === 4 ? .35 : kind === 3 ? .5 : 1; P.hy -= f * 17; P.lean -= f * .20; P.head -= f * .16; for (const i of [0, 1]) { P.ua[i] = lerp(P.ua[i], 2.35 - i * .25, f * up); P.fa[i] = lerp(P.fa[i], 2.75 + sin(t * 40 + i) * .2, f * up); P.th[i] = lerp(P.th[i], i ? -.35 : .45, f * .7); P.sh[i] = lerp(P.sh[i], i ? -.75 : .1, f * .7) } P.fear = f }
    return P;
  }
  const tip = (x, y, r, l) => [x - sin(r) * l, y + cos(r) * l];
  function bones(pts) { /* white bones over a dark silhouette */
    c.lineCap = 'round'; c.strokeStyle = '#f4ffe8'; c.fillStyle = '#f4ffe8'; for (const l of pts) { c.lineWidth = 3.2; c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.stroke(); for (const [x, y] of [[l[0], l[1]], [l[2], l[3]]]) { c.beginPath(); c.arc(x - 1.6, y, 2.5, 0, TAU); c.arc(x + 1.6, y, 2.5, 0, TAU); c.fill() } }
  }
  const LID = [[3.5, '#c98468'], [4.3, '#8a5138'], [3.9, '#d79c80'], [3.0, '#a5684c'], [4.4, '#e9b096']];
  /* o: mode normal|burnt|xray|hot, hide: {part: 1}, mouth, puff: how inflated the body is */
  function puppet(kind, x, y, P, o = {}) {
    const k = KEY[kind], m = M[k], md = o.mode, fm = md || 'far', H = o.hide || {}, puff = o.puff || 0; c.save(); c.translate(x, y); if (o.rot) { c.translate(0, -m.h * .5); c.rotate(o.rot); c.translate(0, m.h * .5) } if (o.sx != null) { c.translate(0, -m.h * .5); c.scale(o.sx, 1); c.translate(0, m.h * .5) }
    const hy = P.hy + (o.dy || 0), B = [], ln = P.lean, body = (px, py) => { const X = px * P.sx * (1 + puff), Y = py * P.sy * (1 + puff * .35); return [-sin(-ln) * -Y * 1 + X * cos(ln) + 0, hy + Y * cos(ln) + X * -sin(ln)] };
    const J = (px, py) => { const X = px * P.sx * (1 + puff), Y = py * P.sy * (1 + puff * .35), r = -ln; return [X * cos(r) - Y * sin(r), hy + X * sin(r) + Y * cos(r)] };
    const leg = i => { const hx = (i ? 5 : -3) * (1 + puff), r = P.th[i] - (puff ? (i ? .5 : -.5) * puff : 0), [kx, ky] = tip(hx, hy, r, TH[kind]); part(k + '_sh', kx, ky, P.sh[i] - (puff ? (i ? .5 : -.5) * puff : 0), 1, 1, i ? fm : md); part(k + '_th', hx, hy, r, 1, 1, i ? fm : md); const f = tip(kx, ky, P.sh[i], SH[kind] - 7); B.push([hx, hy, kx, ky], [kx, ky, f[0], f[1]]) };
    const arm = i => { const s = i ? m.shf : m.sho, [ax, ay] = J(s[0], s[1]), u = P.ua[i], [ex, ey] = tip(ax, ay, u, m.arm[0]), h = tip(ex, ey, P.fa[i], m.arm[1] + 4); B.push([ax, ay, ex, ey], [ex, ey, h[0], h[1]]); return {ax, ay, u, ex, ey, h, draw(mm) { part(k + '_ua', ax, ay, u, 1, 1, mm); part(k + '_fa', ex, ey, P.fa[i], 1, 1, mm) }} };
    const [nx, ny] = J(m.neck[0], m.neck[1]), hr = -ln * .35 + P.head + (o.head || 0), far = arm(1), near = arm(0), hbx = nx, hby = ny + P.hb * .5 - (o.neck || 0);
    if (kind === 1 && !H.tail) { const q = [hbx + cos(hr) * 12 + sin(hr) * 33, hby - cos(hr) * 33 + sin(hr) * 12], w = P.ph * 2; part('a_tail', q[0], q[1], -.18 + sin(w) * .32, 1 + cos(w) * .06, 1, md) }
    if (kind === 2 && !H.prop) { const [tx, ty] = J(13, -14); part('r_prop', tx, ty, sin(P.ph - .9) * .28, 1, 1, fm) }
    if (kind === 0 && !H.prop) part('c_prop', far.h[0], far.h[1], P.fa[1] + .5, .8, .8, fm); far.draw(fm); leg(1); leg(0);
    c.save(); c.translate(0, hy); c.rotate(-ln); c.scale(P.sx * (1 + puff), P.sy * (1 + puff * .35)); part(k + '_torso', 0, 0, 0, 1, 1, md); c.restore();
    if (kind === 4 && !H.prop) { const [hx, hy2] = near.h, tx = hx - 6, ty = hy2 - 6, sway = sin(P.ph * 2 - .5) * .035 + (P.tower || 0) * .055; part('i_prop', tx, ty, sway * .6, 1, 1, md); let X = tx, Y = ty - 3; for (let i = 0; i < (o.cups ?? 5); i++) { const w = sway * (i + 1) * 1.5 + sin(P.t * 3.4 - i * .8) * .012 * i; part('i_cup', X, Y, w, .92, .92, md); X += sin(w) * 17; Y -= cos(w) * 17.4 } }
    if (kind === 1 && !H.prop) part('a_prop', near.h[0] + 7, near.h[1] + 2, .06 + sin(P.ph * 2) * .05, .96, .96, md);
    part(k + '_head', hbx, hby, hr, (o.hs || 1) * (1 - sin(P.t * 10.5) * .010), (o.hs || 1) * (1 + sin(P.t * 10.5) * .014), md);
    if (!md) { const bl = (P.t + kind * .7) % 3.3; if (bl < .15 && !P.fear) { const z = LID[kind]; c.save(); c.translate(hbx, hby); c.rotate(hr); c.fillStyle = z[1]; for (const [a, ey] of m.eye) { c.beginPath(); c.ellipse(a, ey, z[0], z[0] * .95 * sin(bl / .15 * PI), 0, 0, TAU); c.fill() } c.restore() } }
    if (kind === 3 && !H.prop) { part('p_prop', near.h[0] - 1, near.h[1] - 3, hr + .05 + sin(P.t * 9) * .04, 1, 1, md); if (!md) { const u = (P.t * 1.6) % 1; c.lineCap = 'round'; for (const z of [0, .34, .67]) { const v = (u + z) % 1; c.strokeStyle = `rgba(255,250,230,${.75 * (1 - v)})`; c.lineWidth = 3.4 * (1 - v * .5); c.beginPath(); c.arc(near.h[0] - 30, near.h[1] - 16, 20 + v * 34, PI - .55, PI + .55); c.stroke() } } }
    near.draw(md); B.push([0, hy, nx, ny]); for (let i = 1; i < 4; i++) { const [a, b] = J(m.neck[0], m.neck[1] * (.35 + i * .18)); B.push([a - 9, b, a + 9, b]) }
    if (md === 'xray') { bones(B); c.save(); c.translate(hbx - 2, hby - 20); c.rotate(hr); c.fillStyle = '#f4ffe8'; c.beginPath(); c.ellipse(0, -3, 13, 13.5, 0, 0, TAU); c.fill(); c.beginPath(); c.roundRect(-10, 5, 14, 10, 3); c.fill(); c.fillStyle = '#0e1440'; for (const a of [-6.5, 4]) { c.beginPath(); c.arc(a, -3, 3.8, 0, TAU); c.fill() } c.fillRect(-7, 9, 1.8, 6); c.fillRect(-3, 9, 1.8, 6); c.restore() }
    if (md === 'burnt' && !o.shut) { c.fillStyle = '#fff'; c.save(); c.translate(hbx, hby); c.rotate(hr); for (const [a, ey] of m.eye) { c.fillStyle = '#fffdf2'; c.beginPath(); c.ellipse(a, ey, 5, 5.8, 0, 0, TAU); c.fill(); c.fillStyle = '#120a08'; c.beginPath(); c.arc(a - 1, ey + .6, 1.8, 0, TAU); c.fill() } c.restore() }
    c.restore(); return {head: [x + hbx, y + hby], h: m.h};
  }
  /* limbs as loose pieces, for the moment it all comes apart */
  function scatter(kind, x, y, P, skip = {}) {
    const k = KEY[kind], m = M[k], hy = P.hy, o = []; const add = (n, px, py, r, w) => { if (!skip[n]) o.push({pic: piece(n === 'cup' ? 'i_cup' : k + '_' + n), x: x + px, y: y + py, r, n, w}) };
    add('ua', m.shf[0], hy + m.shf[1], .5, 1); add('fa', m.shf[0] - 6, hy + m.shf[1] + 18, .6, 1); add('sh', 6, hy + 16, P.sh[1], 1.2); add('sh', -4, hy + 16, P.sh[0], 1.2); add('torso', 0, hy, 0, 1.6); if (R[k + '_prop']) add('prop', -18, hy - 26, 0, .8); add('head', m.neck[0], hy + m.neck[1], 0, 1.4); add('ua', m.sho[0], hy + m.sho[1], -.4, 1); return o;
  }

  /* ---- burning paper: a soft noise eats holes, and the edge glows */
  const N = 12, SZ = 128; let masks;
  function bake() {
    masks = []; const f = new Float32Array(SZ * SZ), h = (x, y, s) => { const v = sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5; return v - floor(v) };
    for (const [n, a] of [[4, .5], [9, .3], [21, .2]]) for (let y = 0; y < SZ; y++) for (let x = 0; x < SZ; x++) { const u = x / SZ * n, v = y / SZ * n, i = floor(u), j = floor(v), p = u - i, q = v - j, s = p * p * (3 - 2 * p), t = q * q * (3 - 2 * q); f[y * SZ + x] += a * lerp(lerp(h(i, j, n), h(i + 1, j, n), s), lerp(h(i, j + 1, n), h(i + 1, j + 1, n), s), t) }
    for (let i = 0; i < N; i++) { const th = .12 + (i + 1) / N * .80, m = mk(SZ, SZ), e = mk(SZ, SZ), mx = m.getContext('2d'), ex = e.getContext('2d'), a = mx.createImageData(SZ, SZ), b = ex.createImageData(SZ, SZ); for (let k = 0; k < SZ * SZ; k++) { const d = f[k] - th; a.data[k * 4 + 3] = clamp(-d * 30 + .5, 0, 1) * 255; const g = clamp(1 - d / .16, 0, 1), o = k * 4; b.data[o] = lerp(40, 255, clamp(g * 2, 0, 1)); b.data[o + 1] = g > .5 ? lerp(70, 235, (g - .5) * 2) : lerp(10, 70, g * 2); b.data[o + 2] = g > .8 ? 150 : 14; b.data[o + 3] = clamp(g * 2.2, 0, 1) * 255 } mx.putImageData(a, 0, 0); ex.putImageData(b, 0, 0); masks.push([m, e]) }
  }
  let lay, lx;
  function dissolve(p, x, y, r, s, k) { /* k 0..1 */
    if (k <= 0) { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); c.drawImage(p.im, p.sx, p.sy, p.sw, p.sh, -p.ox, -p.oy, p.W, p.H); c.restore(); return } if (k >= 1) return; if (!masks) bake(); const w = Math.ceil(p.sw), h = Math.ceil(p.sh); if (!lay || lay.width < w || lay.height < h) { lay = mk(max(w, lay?.width || 0), max(h, lay?.height || 0)); lx = lay.getContext('2d') }
    const [m, e] = masks[min(N - 1, floor(k * N))], q = max(w, h) / 1.1; lx.globalCompositeOperation = 'source-over'; lx.clearRect(0, 0, w + 1, h + 1); lx.drawImage(p.im, p.sx, p.sy, p.sw, p.sh, 0, 0, w, h); lx.globalCompositeOperation = 'source-atop'; lx.drawImage(e, 0, 0, q * 1.12, q * 1.12); lx.globalCompositeOperation = 'destination-out'; lx.drawImage(m, 0, 0, q * 1.12, q * 1.12);
    c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); c.drawImage(lay, 0, 0, w, h, -p.ox, -p.oy, p.W, p.H); c.restore();
  }

  /* ---- the ones without legs to speak of */
  function mail(x, y, ph, v = 0) { const f = sin(ph * 1.5), b = cos(ph * 1.5) * 4, bite = max(0, sin(ph * .8)) ** 4; c.save(); c.translate(x, y + b); c.rotate(-.08 + f * .05 + v); c.scale(1 + bite * .10, 1 - bite * .06); part('wing', 16, -12, .55 - f * .7, 1, 1 + f * .12); part('wing', -16, -12, -.55 + f * .7, -1, 1 + f * .12, 'far'); part('mail', 0, 0, 0, 1 + f * .03, 1 - f * .04); c.restore() }
  function note(x, y, ph, vy, colr) { const st = clamp(-vy / 1500, -.18, .28), air = abs(vy) > 40; c.save(); c.translate(x, y); c.rotate(clamp(vy / 2600, -.2, .2)); part(['noteY', 'noteP', 'noteB'][colr], 0, -7, 0, 1 - st, 1 + st); c.restore() }
  function drone(x, y, ph, tilt = 0) { c.save(); c.translate(x, y); c.rotate(tilt + sin(ph * .5) * .05); part('darm', 18, -12, 0, 1, 1); part('darm', -18, -12, 0, -1, 1, 'far'); for (const s of [-1, 1]) { const w = 27 * abs(cos(ph * 9 + s)); c.fillStyle = 'rgba(240,246,255,.5)'; c.beginPath(); c.ellipse(s * 54, -25, 27, 4.5, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(s * 54, -25, max(4, w), 2, 0, 0, TAU); c.fill() } part('drone', 0, 0); c.restore() }

  const HS = .3867;
  /* one of the nine lives, on its way up */
  function ghost(x, y, t, s = 1) { if (!ok(A.head)) return; const a = min(1, t * 5) * clamp((1.7 - t) / .6, 0, 1), sw = sin(t * 6) * 9; c.save(); c.globalAlpha = a * .85; c.translate(x + sw, y - t * 95 * s); c.rotate(sin(t * 6 + 1) * .12); c.scale(s, s); const g = c.createLinearGradient(0, -20, 0, 46); g.addColorStop(0, 'rgba(246,255,226,.95)'); g.addColorStop(1, 'rgba(200,255,120,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-17, -12); c.bezierCurveTo(-22, 10, -20, 24, -24 + sw * .4, 44); for (let i = 0; i < 4; i++) { const X = -24 + sw * .4 + (i + 1) * 11; c.quadraticCurveTo(X - 6, 32 + (i % 2) * 14 + sin(t * 12 + i) * 4, X, 44 - (i % 2) * 4) } c.bezierCurveTo(20, 24, 22, 10, 17, -12); c.fill(); c.save(); c.scale(HS * .92, HS * .92); c.translate(-129.6, -198); c.drawImage(tint('head', 'ghost', 'rgba(248,255,228,.9)'), 0, 0); c.fillStyle = '#6a8a2a'; for (const [ex, ey] of [[122, 168], [200, 150]]) { c.beginPath(); c.arc(ex, ey, 13, PI, 0); c.lineWidth = 6; c.strokeStyle = '#5d8f10'; c.stroke() } c.restore(); c.strokeStyle = '#ffe14a'; c.lineWidth = 4; c.beginPath(); c.ellipse(3, -92 + sin(t * 5) * 2, 22, 6.5, -.12, 0, TAU); c.stroke(); c.restore() }
  return {light, warm, part, piece, puppet, walk, scatter, dissolve, mail, note, drone, ghost, bake, M, KEY, ready: () => Object.values(A).every(ok)};
};
