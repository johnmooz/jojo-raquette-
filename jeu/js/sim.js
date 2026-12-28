// Moteur : physique, règles, frappes et ordinateurs. Sans affichage (testable dans Node).
// Repère : x à droite, y en haut, z le long du terrain. Équipe 0 côté +z, équipe 1 côté -z.
// Squash : mur frontal en z = -L/2, tout le monde du même côté.
import { G, SPORTS, VOLANTS, SURFACES, RAQUETTES, JOUEURS, NIVEAUX, LIEUX, OBJETS } from './sports.js';

const DT = 1 / 120, clamp = (x, a, b) => x < a ? a : x > b ? b : x, lerp = (a, b, k) => a + (b - a) * k, hyp = Math.hypot;
const rnd = () => Math.random(), gauss = () => (rnd() + rnd() + rnd() - 1.5) / .9;
export { DT, clamp, lerp };

export class Sim {
  /* o : {sport, double, volant, surface, lieu, vent, pts, speciaux, auth, entrainement, players:[{team,char,rk,lvl(null = humain),assist}]} */
  constructor(o) {
    this.o = o; this.S = SPORTS[o.sport]; const S = this.S;
    this.sq = o.sport === 'squash'; this.pad = o.sport === 'padel'; this.bad = o.sport === 'badminton'; this.bal = o.sport === 'ballon'; this.ten = o.sport === 'tennis'; this.ping = o.sport === 'ping'; this.by = [-1, -1];
    this.W = o.double ? S.W2 : S.W1; this.hw = this.W / 2; this.hl = S.L / 2;
    this.maxT = this.bal ? (o.double ? 3 : 2) : 1;
    this.g = G * (LIEUX[o.lieu] || LIEUX.gymnase).g;
    const v = VOLANTS[o.volant] || VOLANTS.plume; this.k = 1 / (v.vt * v.vt); this.flex = v.flex;
    const su = SURFACES[o.surface] || SURFACES.dur;
    this.e = { tennis: su.e, ballon: .74, squash: .56, padel: .74, ping: .88, badminton: .1 }[o.sport]; this.f = { tennis: su.f, ballon: .82, squash: .78, padel: .76, ping: .86, badminton: .2 }[o.sport];
    this.wind = [0, 0]; this.auth = o.auth !== false;
    this.ev = []; this.t = 0; this.id = 0;
    this.b = { p: [0, 1, 0], v: [0, 0, 0], top: 0, fx: null, live: false, hold: -1, off: 0 };
    this.P = o.players.map((q, i) => this.mk(q, i));
    this.teams = [this.P.filter(p => p.team === 0), this.P.filter(p => p.team === 1)];
    this.score = { pt: [0, 0], jeux: [0, 0], tb: false, server: 0, sIdx: [0, 0], serve2: false, n: 0, over: false, win: -1 };
    this.right = [0, 0]; // en double : indice, dans l'équipe, du joueur placé à droite
    this.st = { rally: 0, maxRally: 0, vmax: [0, 0], win: [0, 0], aces: [0, 0], parf: [0, 0], fautes: [0, 0], sp: [0, 0] };
    this.ob = { t: 1.2, n: 0, caisses: [], peaux: [], neige: [] }; for (const p of this.P) { p.reach0 = p.reach; p.objet = null; for (const k of EFF) p[k] = 0; }
    this.phase = 'point'; this.wait = .1; this.recv = 0; this.path = null; this.pathV = 0;
    if (this.auth) this.setupServe();
  }
  mk(q, i) {
    const c = JOUEURS.find(j => j.id === q.char) || JOUEURS[0], r = (!this.bal && RAQUETTES.find(j => j.id === q.rk)) || RAQUETTES[0], S = this.S, L = q.lvl == null ? null : NIVEAUX[q.lvl];
    return { i, team: q.team, q, c, r, L, assist: !!q.assist, x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, hand: 1,
      spd: S.spd * (.86 + c.v * .045 + (r.v - 3) * .008), pow: .8 + c.p * .045 + r.p * .035, ctl: clamp((c.c + r.c - 2) / 8, 0, 1), jump: 2.9 + c.d * .28, reach: S.reach + (r.v - 3) * .06,
      inp: { mx: 0, mz: 0, ax: 0, az: 0, held: null }, armed: null, sw: { n: 0, t: 9, kind: 'frappe', c: [0, 1, 0] }, gauge: .25, slow: 0, stun: 0, cool: 0, think: 0, plan: null, lastD: 9 };
  }
  /* ---------- objets ---------- */
  vit(p) { return !this.o.objets ? 1 : (p.turbo > 0 ? 1.5 : 1) * (p.or > 0 ? 1.25 : 1) * (p.petit > 0 ? .62 : 1); }
  objets(dt) {
    const E = this.ob, b = this.b; for (const p of this.P) { for (const k of EFF) if (p[k] > 0) p[k] -= dt; p.reach = p.reach0 * (p.maxi > 0 ? 1.45 : 1) * (p.petit > 0 ? .8 : 1); }
    if (!this.auth) { for (const n of E.neige) this.vole(n, dt); return; } if (this.phase !== 'play') return;
    E.t -= dt; const R = this.ping ? .2 : this.bal ? 1 : this.sq ? .6 : .8; if (E.t <= 0 && E.caisses.length < (this.ten || this.pad ? 3 : 2)) { E.t = 2.2 + rnd() * 2.5; const S = this.S, q = [(rnd() * 2 - 1) * this.hw * .72, 0, 0]; if (this.sq) { q[1] = 1.1 + rnd() * 1.6; q[2] = -this.hl * (.15 + rnd() * .5); } else { q[1] = this.ping ? S.net + .06 + rnd() * .2 : S.net + .45 + rnd() * (this.bad ? 1.6 : .9); q[2] = (rnd() * 2 - 1) * this.hl * (this.ping ? .25 : .3); } E.caisses.push({ id: ++E.n, p: q.map(r2), r: R }); }
    if (b.live) E.caisses = E.caisses.filter(c => { if (hyp(b.p[0] - c.p[0], b.p[1] - c.p[1], b.p[2] - c.p[2]) > R) return true; const T = this.teams[this.lastTeam], p = [this.P[this.lastP], ...T].find(x => x && !x.objet); this.emit('caisse', { p: p ? p.i : this.lastP, o: p ? (p.objet = this.tire(p)) : null, c: c.p }); if (p) p.attend = 1 + rnd() * 2.4; return false; });
    E.peaux = E.peaux.filter(q => { q.t -= dt; for (const p of this.teams[1 - q.team]) if (p.y < .1 && hyp(p.x - q.x, p.z - q.z) < (this.ping ? .26 : .42)) { this.emit('glisse', { p: p.i, bloque: !this.punit(p, 1.05) }); return false; } return q.t > 0; });
    E.neige = E.neige.filter(n => { const c = this.P[n.c]; this.vole(n, dt); if (hyp(c.x - n.x, c.z - n.z) < .35) { this.emit('neige', { p: c.i, bloque: !this.punit(c, 1.1) }); return false; } return n.t > 0; });
    for (const p of this.P) if (p.L && p.objet && (p.attend -= dt) < 0) this.utilise(p);
  }
  vole(n, dt) { const c = this.P[n.c], dx = c.x - n.x, dz = c.z - n.z, d = hyp(dx, dz) || 1, v = this.ping ? 4 : this.ten ? 11 : 7.5; n.x += dx / d * Math.min(d, v * dt); n.z += dz / d * Math.min(d, v * dt); n.t -= dt; }
  tire(p) { const s = this.score, r = (this.S.score === 'tennis' ? s.jeux : s.pt), mene = r[p.team] - r[1 - p.team], L = ['turbo', 'maxi', 'bulle', 'peau', 'peau', 'neige', 'neige', 'boue', 'orage', 'or']; if (this.o.speciaux) L.push('soda'); if (mene < -1) L.push('or', 'orage', 'neige'); if (mene > 1) L.splice(L.indexOf('or'), 1); return L[rnd() * L.length | 0]; }
  punit(p, t) { if (p.or > 0) return false; if (p.bulle > 0) { p.bulle = 0; return false; } if (t) { p.stun = t; p.armed = null; p.vx *= .3; p.vz *= .3; } return true; }
  utilise(p) {
    const k = p.objet; if (!this.o.objets || !k || this.phase !== 'play' || p.stun > 0) return false; p.objet = null; const adv = this.teams[1 - p.team], E = this.ob, bl = [];
    if (k === 'turbo') p.turbo = 6; else if (k === 'maxi') p.maxi = 8; else if (k === 'or') { p.or = 6; p.petit = p.boue = p.slow = 0; } else if (k === 'bulle') p.bulle = 14; else if (k === 'soda') p.gauge = 1;
    else if (k === 'peau') { for (let i = 0; i < 2; i++) { const c = adv[i % adv.length], f = this.side(c.team), e = this.ping ? .5 : 1.1; let x = c.x + (rnd() < .5 ? -1 : 1) * (.55 + rnd() * e), z = c.z + (rnd() * 2 - 1) * e; if (this.sq) { x = clamp(x, -this.hw + .4, this.hw - .4); z = clamp(z, -this.hl + 1, this.hl - .4); } else { x = clamp(x, -this.hw - .3, this.hw + .3); z = f * clamp(z * f, this.ping ? this.hl + .4 : .7, this.hl + (this.pad ? -.4 : 1)); } E.peaux.push({ id: ++E.n, x: r2(x), z: r2(z), team: p.team, t: 16 }); } }
    else if (k === 'neige') { const c = adv[rnd() * adv.length | 0]; E.neige.push({ id: ++E.n, x: p.x, z: p.z, c: c.i, t: 4 }); }
    else for (const c of adv) { if (!this.punit(c, 0)) { bl.push(c.i); continue; } if (k === 'orage') c.petit = 6; else c.boue = 5; }
    this.emit('objet', { p: p.i, o: k, bl }); return true;
  }
  emit(k, d) { this.ev.push({ k, ...d }); }
  side(t) { return t === 0 ? 1 : -1; }

  /* ---------- vol ---------- */
  accel(v, b) {
    const S = this.S; let vx = v[0] - this.wind[0], vy = v[1], vz = v[2] - this.wind[1]; const s = hyp(vx, vy, vz);
    let k = S.drag; if (S.kind === 'shuttle') k = this.g * this.k / (1 + s / this.flex) ; const d = k * s;
    return [-d * vx, -this.g - d * vy - (b.top || 0) * hyp(v[0], v[2]), -d * vz];
  }
  /* avance un projectile d'un pas ; appelle hit(type, infos) à chaque contact */
  fly(b, dt, hit) {
    const p = b.p, v = b.v, a = this.accel(v, b), ox = p[0], oy = p[1], oz = p[2], S = this.S, r = S.r || .03;
    v[0] += a[0] * dt; v[1] += a[1] * dt; v[2] += a[2] * dt; p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt;
    if (S.net && oz * p[2] < 0) {
      const k = oz / (oz - p[2]), y = lerp(oy, p[1], k), x = lerp(ox, p[0], k);
      if (Math.abs(x) < S.posts) {
        if (y < S.net - .01) { p[2] = oz > 0 ? .06 : -.06; p[0] = x; p[1] = y; hit('net', { x, y, s: hyp(...v) }); v[2] *= -.09; v[0] *= .25; v[1] = Math.min(0, v[1] * .2); b.top = 0; }
        else if (y < S.net + r * .8) { hit('cord', { x, y }); v[2] *= .55; v[0] *= .7; v[1] = Math.abs(v[1]) * .3 + .9; b.top = 0; }
      }
    }
    if (this.sq) {
      const X = this.hw - r, Z = this.hl - r;
      if (p[2] < -Z && v[2] < 0) { p[2] = -Z; hit('front', { x: p[0], y: p[1], s: -v[2] }); v[2] *= -.74; v[0] *= .9; v[1] *= .92; b.top *= .3; }
      if (p[2] > Z && v[2] > 0) { p[2] = Z; hit('back', { x: p[0], y: p[1], s: v[2] }); v[2] *= -.62; v[1] *= .85; }
      if (Math.abs(p[0]) > X && p[0] * v[0] > 0) { p[0] = X * Math.sign(p[0]); hit('cote', { x: p[0], y: p[1], z: p[2], s: Math.abs(v[0]) }); v[0] *= -.66; v[2] *= .92; }
    } else if (this.pad) {
      const X = this.hw - r, Z = this.hl - r, sideH = Math.abs(p[2]) > this.hl - 2 ? 3 : Math.abs(p[2]) > this.hl - 4 ? 3 : 3;
      if (Math.abs(p[2]) > Z && p[2] * v[2] > 0 && Math.abs(oz) <= Z + .2 && p[1] < 4) { p[2] = Z * Math.sign(p[2]); hit('back', { x: p[0], y: p[1], z: p[2], s: Math.abs(v[2]) }); v[2] *= -.68; v[0] *= .92; v[1] *= .92; b.top *= .2; }
      if (Math.abs(p[0]) > X && p[0] * v[0] > 0 && Math.abs(ox) <= X + .2 && p[1] < sideH) { const grille = Math.abs(p[2]) < this.hl - 4; p[0] = X * Math.sign(p[0]); hit('cote', { x: p[0], y: p[1], z: p[2], s: Math.abs(v[0]), grille }); v[0] *= grille ? -.45 : -.68; v[2] *= .92; b.top *= .2; }
    }
    const sur = S.top && oy >= S.top + r - .001 && Math.abs(p[0]) <= this.hw + .01 && Math.abs(p[2]) <= this.hl + .01, y0 = sur ? S.top + r : r;
    if (p[1] < y0 && v[1] < 0) {
      p[1] = y0; hit('sol', { x: p[0], z: p[2], s: -v[1], t: sur });
      const h = hyp(v[0], v[2]), t = b.top || 0; v[1] *= -this.e * (1 + clamp(t, -.1, .3) * .35); if (v[1] < .35) v[1] = 0; const f = this.f * (1 + clamp(t, -.35, .35) * .7);
      v[0] *= f; v[2] *= f; b.top *= .25; if (h < .3) v[0] = v[2] = 0;
    }
  }
  /* vol plan simplifié (2D) : distance au sol, hauteur au filet, temps */
  shoot(h, v, ang, top, dNet, floor = 0, dMax = 60) {
    let x = 0, y = h, vx = v * Math.cos(ang), vy = v * Math.sin(ang), t = 0, yn = null; const dt = 1 / 90, S = this.S, sh = S.kind === 'shuttle';
    while (t < 6) {
      const s = hyp(vx, vy), d = sh ? this.g * this.k / (1 + s / this.flex) * s : S.drag * s; vy += (-this.g - d * vy - top * vx) * dt; vx -= d * vx * dt; const ox = x, oy = y; x += vx * dt; y += vy * dt; t += dt;
      if (yn === null && x >= dNet) yn = lerp(oy, y, (dNet - ox) / (x - ox || 1));
      if (x >= dMax) return { d: x, yn, t, y, wall: true }; if (y <= floor && vy < 0) { const k = (oy - floor) / (oy - y || 1); return { d: lerp(ox, x, k), yn, t, y: floor }; }
    } return { d: x, yn, t, y };
  }
  /* cherche la vitesse initiale pour tomber en T en passant le filet */
  solve(p, T, m) {
    const dx = T[0] - p[0], dz = T[1] - p[2], D = Math.max(.5, hyp(dx, dz)), ux = dx / D, uz = dz / D, S = this.S, floor = (S.r || .02) + (S.top || 0);
    const cross = p[2] * T[1] < 0, dNet = cross ? Math.abs(p[2] / (dz || 1e-6)) * D : 1e9, need = (S.net || 0) + (m.marge ?? .18), top = m.top || 0; let best = null;
    const ok = r => !cross || (r.yn !== null && r.yn > need);
    if (m.v) for (let v = m.v, n = 0; n < 26 && !best; n++, v *= .93) {
      let lo = -1.2, hi = .7; if (this.shoot(p[1], v, hi, top, dNet, floor).d < D) continue;
      for (let i = 0; i < 15; i++) { const a = (lo + hi) / 2; this.shoot(p[1], v, a, top, dNet, floor).d < D ? lo = a : hi = a; }
      const r = this.shoot(p[1], v, hi, top, dNet, floor); if (ok(r)) best = { v, a: hi };
    }
    if (!best) for (let a = (m.a ?? 25) * Math.PI / 180, n = 0; n < 22; n++, a += .06) {
      let lo = 1, hi = 110; for (let i = 0; i < 17; i++) { const v = (lo + hi) / 2; this.shoot(p[1], v, a, top, dNet, floor).d < D ? lo = v : hi = v; }
      const r = this.shoot(p[1], hi, a, top, dNet, floor); best = { v: hi, a }; if (ok(r) || a > 1.35) break;
    }
    const c = Math.cos(best.a) * best.v; return [ux * c, Math.sin(best.a) * best.v, uz * c];
  }
  /* tennis de table : le service rebondit d'abord de son côté, puis de l'autre */
  solvePing(p, x, z, vmax) {
    const f = Math.sign(p[2]); let res = null, bs = 1e9; const dx = x - p[0], dz = -f * z - p[2], D = hyp(dx, dz);
    for (let v = vmax; v > 2.2; v *= .92) for (let a = -.75; a < .5; a += .07) {
      const c = Math.cos(a) * v, V = [dx / D * c, Math.sin(a) * v, dz / D * c], b = { p: [...p], v: [...V], top: 0 }; let n = 0, bad = 0, h = 0, e = null;
      for (let i = 0; i < 260 && !e; i++) { const o = b.p[2]; this.fly(b, DT, (k, q) => { if (k === 'net' || k === 'cord') bad = 9; if (k === 'sol') { n++; if (n === 1 && (!q.t || q.z * f < .12)) e = [9, 9]; if (n === 2) e = q.t && q.z * f < 0 ? [q.x, q.z] : [9, 9]; } }); if (o * b.p[2] < 0) h = b.p[1] - this.S.net; }
      if (!e || e[0] === 9) continue; const cost = bad + Math.abs(e[1] + f * z) * 3 + (vmax - v) * .16 + (h < .05 ? 1 : 0); if (cost < bs) { bs = cost; res = V; }
    } return res || [dx / D * 3, -.5, dz / D * 3];
  }
  /* squash : viser un point du mur frontal, vitesse réglée pour un premier rebond à la profondeur voulue */
  solveWall(p, wx, wy, vmax, depth, serve) {
    const D = p[2] + this.hl, S = this.S; let res = null, bs = 1e9;
    for (const sh of serve ? [0, .5, -.5, 1, -1] : [0]) {
      const dx = wx + sh - p[0], H = hyp(dx, D);
      for (let v = vmax, n = 0; n < 15; n++, v *= .91) {
        let lo = -1.1, hi = 1.25; for (let i = 0; i < 13; i++) { const a = (lo + hi) / 2, r = this.shoot(p[1], v, a, 0, 1e9, -50, H); (r.wall && r.y < wy) || !r.wall ? lo = a : hi = a; }
        const c = Math.cos(hi) * v, V = [dx / H * c, Math.sin(hi) * v, -D / H * c], b = { p: [...p], v: [...V], top: 0 }; let z = null, x = 0, front = false, bad = 0;
        for (let i = 0; i < 600 && z === null; i++) this.fly(b, DT, (k, q) => { if (k === 'front') { front = true; if (q.y < S.tin + .04 || q.y > S.outH - .1) bad += 5; } else if (k === 'sol') { z = q.z; x = q.x; } else if (k === 'back' && q.y > S.backH - .1) bad += 5; else if (k === 'cote' && q.y > lerp(S.outH, S.backH, (q.z + this.hl) / S.L) - .1) bad += 5; });
        if (!front) { if (n) break; bad += 20; } if (z === null) bad += 5; if (serve && !(z > S.short + .35 && x * serve > .35)) bad += 4;
        const cost = bad + Math.max(0, z - depth) * 2 + n * .22 + Math.abs(sh) * .3; if (cost < bs) { bs = cost; res = V; } if (!bad && z <= depth && !serve) break;
      }
    } return res;
  }

  /* ---------- prédiction ---------- */
  predict() {
    const b = { p: [...this.b.p], v: [...this.b.v], top: this.b.top }, out = []; let n = this.b.bn || 0, front = !!this.b.front, dead = false, t = 0; const lt = this.lastTeam, ts0 = this.b.fx;
    let ft = ts0 ? ts0.t : 0;
    for (let i = 0; i < 900 && !dead; i++) {
      const s = ts0 ? tScale(ts0, ft) : 1; ft += DT; t += DT;
      this.fly(b, DT * s, (k, q) => { if (k === 'sol') { n++; if (n >= 2 || this.bad || (this.ping && !q.t)) dead = true; if (this.sq && !front) dead = true; } if (k === 'front') front = true; if (k === 'net') dead = true; });
      if (ts0 && ts0.k === 'enclume' && this.enclume(b, ts0)) { }
      if (i % 2 === 0) out.push([b.p[0], b.p[1], b.p[2], t, n, front ? 1 : 0, b.v[1]]);
    }
    out.push([b.p[0], b.p[1], b.p[2], t, n, front ? 1 : 0, b.v[1]]);
    this.path = out; this.pathT = this.t; this.land = [b.p[0], b.p[2]]; const f = out.find(s => s[4] > (this.b.bn || 0)); this.land1 = f ? [f[0], f[2], f[3]] : [b.p[0], b.p[2], t];
  }
  enclume(b, fx) { if (fx.done || !fx.side) return false; const z = b.p[2] * fx.side; if (z > (this.ping ? .3 : .55) && fx.t > .1) { b.v[0] *= .12; b.v[2] *= .12; b.v[1] = -3; return true; } return false; }

  /* qui a le droit de jouer la balle ? */
  mayHit(p) {
    if (this.phase !== 'play' || !this.b.live) return false; const b = this.b, own = this.sq || b.p[2] * this.side(p.team) > .02;
    if (!own || p.stun > 0) return false; if (this.ping && (b.bn !== 1 || !this.tour(p))) return false;
    if (this.lastTeam === p.team) { return this.maxT > 1 && this.touch < this.maxT && (this.o.double ? this.lastP !== p.i : true) && this.b.age > .25 && this.ctrl; }
    if (this.serving && this.o.double && p.i !== this.recv) return false;
    if (this.serving && this.ten && b.bn < 1) return false; if (this.serving && this.pad && b.bn < 1) return false;
    if (this.sq && !b.front) return false; return true;
  }
  /* peut-être bientôt */
  tour(p) { return !this.o.double || this.by[p.team] !== p.i; } // en double, on frappe à tour de rôle
  mayArm(p) { if (this.phase !== 'play' || p.stun > 0) return false; if (this.ping && !this.tour(p)) return false; if (this.lastTeam !== p.team) return !(this.serving && this.o.double && p.i !== this.recv); return this.maxT > 1 && this.ctrl && this.touch < this.maxT && (this.o.double ? this.lastP !== p.i : true); }

  /* meilleur point d'interception pour un joueur */
  plan(p, prefY) {
    if (!this.path) return null; const S = this.S, sd = this.side(p.team), t0 = this.t - this.pathT, sp = p.spd * this.vit(p) * (p.L ? p.L.v : 1) * (p.slow > 0 ? .5 : 1); let best = null, bs = 1e9;
    for (let i = 0; i < this.path.length; i += 2) {
      const s = this.path[i], t = s[3] - t0; if (t < .02) continue; if (!this.sq && s[2] * sd < .15) continue; if (this.sq && !s[5]) continue;
      if (s[1] > S.hMax + (this.bad ? .15 : 0) || s[1] < S.hLow + .05) continue;
      if (this.ping && (s[4] !== 1 || Math.abs(s[2]) < this.hl - .45)) continue; if (this.serving && (this.ten || this.pad) && s[4] < 1) continue; if (Math.abs(s[0]) > this.hw + 4 || Math.abs(s[2]) > this.hl + 5) continue;
      if (this.pad && Math.abs(s[2]) > this.hl) continue;
      const d = Math.max(0, hyp(s[0] - p.x, s[2] - p.z) - p.reach * .55), late = d / sp + .06 - t; const vol = this.S.bounce && s[4] < 1;
      let c = Math.abs(s[1] - (prefY ?? S.hPref)) * 1.1 + t * (this.bad ? .55 : .25) + (vol ? (Math.abs(s[2]) < 5 && !this.sq ? .1 : this.sq ? .4 : 1.6) : 0) + (late > 0 ? 8 + late * 20 : 0);
      if (this.ten && vol && Math.abs(s[2]) > 7) c += 5;
      if (c < bs) { bs = c; best = { x: s[0], y: s[1], z: s[2], t: s[3] + this.pathT, late, c, bn: s[4] }; }
    }
    if (best) { // se placer à côté du projectile, côté raquette
      const h = this.bal ? .12 : .55, f = this.sq ? 1 : sd, right = best.x - f * h, left = best.x + f * h; best.sx = Math.abs(right - p.x) <= Math.abs(left - p.x) + .5 ? right : left; best.sz = best.z + (this.sq ? .15 : sd * .22); if (this.ping) { best.sx = best.x + f * -.42; best.sz = sd * Math.max(this.hl + .34, Math.abs(best.z) + .3); }
    } return best;
  }
  assign() { // en double, un seul partenaire va à la balle
    this.who = [-1, -1];
    for (const T of [0, 1]) { let b = null, bc = 1e9; for (const p of this.teams[T]) { p.plan = this.mayArm(p) ? this.plan(p) : null; if (p.plan) { const c = p.plan.c + (p.L ? 0 : -.35); if (c < bc) { bc = c; b = p; } } } if (b) this.who[T] = b.i; }
  }

  /* ---------- service ---------- */
  setupServe() {
    const s = this.score, S = this.S, T = s.server, team = this.teams[T], other = this.teams[1 - T];
    this.ob.peaux = []; this.ob.neige = []; this.phase = 'serve'; this.serveT = 0; this.serveQ = null; this.b.live = false; this.b.fx = null; this.b.off = 0; this.b.front = false; this.b.bn = 0; this.b.v = [0, 0, 0]; this.lastTeam = T; this.touch = 0; this.ctrl = false; this.serving = true; this.path = null;
    this.st.rally = 0; const sum = s.pt[0] + s.pt[1]; let droite = S.score === 'tennis' ? sum % 2 === 0 : this.bad ? s.pt[T] % 2 === 0 : (this.sideTog = this.sideTog === undefined ? true : this.sideTog); if (this.ping) { droite = true; this.by = [-1, -1]; }
    this.droite = droite; let sv;
    if (!this.o.double) sv = team[0]; else if (this.bad) sv = team[droite ? this.right[T] : 1 - this.right[T]]; else sv = team[s.sIdx[T] % 2];
    this.srv = sv.i; const x = droite ? 1 : -1;
    for (const p of this.P) { p.armed = null; p.vx = p.vz = 0; p.y = p.vy = 0; p.stun = 0; p.slow = 0; p.plan = null; }
    const put = (p, X, Z) => { const f = this.sq ? 1 : this.side(p.team); p.hx = X * f; p.hz = this.sq ? Z : Z * f; };
    if (this.sq) { // service dans le carré, receveur à l'opposé
      const q = this.hw / 2; put(sv, x * (this.hw - .8), .9); const r = other[this.o.double ? s.n % 2 : 0]; put(r, -x * q * .95, 2.9); this.recv = r.i;
      if (this.o.double) { put(team.find(p => p !== sv), x * q, 3.4); put(other.find(p => p !== r), -x * (q + .8), 1); }
    } else {
      const back = { badminton: 2.5, tennis: this.hl + .25, ballon: this.hl + .3, padel: S.box + .35, ping: this.hl + .42 }[this.o.sport], rb = { badminton: 3.9, tennis: this.hl + .6, ballon: 4.8, padel: 8.0, ping: 2.2 }[this.o.sport];
      const sx = { badminton: .75, tennis: this.o.double ? 2.6 : .9, ballon: 1.2, padel: 1.6, ping: .25 }[this.o.sport], rx = { badminton: 1.25, tennis: 3.4, ballon: .3, padel: 3.1, ping: .3 }[this.o.sport];
      put(sv, x * sx, back); let r;
      if (!this.o.double) r = other[0]; else if (this.bad) r = other[droite ? this.right[1 - T] : 1 - this.right[1 - T]]; else r = other[droite ? 0 : 1];
      put(r, x * rx, rb); this.recv = r.i;
      if (this.o.double && this.ping) { put(team.find(p => p !== sv), -1.05, 2.9); put(other.find(p => p !== r), -1.05, 2.9); } else if (this.o.double) { const net = { badminton: 4.7, tennis: 3.2, ballon: 3, padel: 3 }[this.o.sport]; put(team.find(p => p !== sv), -x * this.hw * .45, net); put(other.find(p => p !== r), -x * this.hw * .45, { badminton: 4.4, tennis: 5.4, ballon: 4.6, padel: 5.4 }[this.o.sport]); }
    }
    for (const p of this.P) if (!this.placed) { p.x = p.hx; p.z = p.hz; } this.placed = true;
    this.emit('service', { p: sv.i, second: s.serve2 });
  }
  serveNow(p, kind, q, ax, az) {
    const S = this.S, f = this.sq ? 1 : this.side(p.team), dr = this.droite ? 1 : -1, s2 = this.score.serve2; const c = this.contactServe(p); let V, sig = .16 * (1.6 - p.ctl) + (p.L ? p.L.err * .16 : 0);
    const parf = !p.L && q > .68 && q < .93; if (parf) sig *= .3; if (q >= .93) sig += .3; let top = 0; const L = f * ax; // vers la droite du serveur
    if (this.sq) { const wy = kind === 'lob' ? 3.9 : kind === 'smash' ? 2.2 : 2.9; const wx = -dr * this.hw * (.25 + .2 * q) + ax * .7; V = this.solveWall(c, clamp(wx, -this.hw + .3, this.hw - .3), wy + gauss() * sig * .6, kind === 'smash' ? 30 + 6 * q : 23, 3.4, -dr); }
    else if (this.bad) { const long = kind === 'lob' || kind === 'smash', zmax = this.o.double ? this.hl - .76 : this.hl; const z = long ? zmax - .45 - (1 - q) * .8 : 2.45 + (kind === 'frappe' ? .5 : 0) - az * .5; const x = clamp(1.3 - L * dr * 1.0, .35, this.hw - .3);
      V = this.solve(c, [-dr * f * x + gauss() * sig, -f * clamp(z + gauss() * sig, 1.4, 9)], { a: long ? 52 : 16, marge: .12 }); }
    else if (this.ten) { const v = kind === 'smash' ? 44 + 12 * q * p.pow : kind === 'amorti' ? 22 : kind === 'lob' ? 27 : 34 + 9 * q; const x = clamp(2.1 - L * dr * 1.7, .5, 3.85); top = kind === 'amorti' ? -.05 : s2 ? .22 : kind === 'smash' ? .06 : .14; const z = kind === 'amorti' ? 4 : 5.3;
      V = this.solve(c, [-dr * f * x + gauss() * sig * (s2 ? .8 : 1.6), -f * (z + gauss() * sig * (s2 ? .8 : 2))], { v: v * (s2 ? .8 : 1), top, marge: .13 }); }
    else if (this.pad) { const x = clamp(2.8 - L * dr * 1.9, .5, 4.7); V = this.solve(c, [-dr * f * x + gauss() * sig, -f * (5.4 + gauss() * sig * 1.4)], { v: 15 + 6 * q, marge: .15 }); }
    else if (this.ping) { const w = this.hw - .14, x = this.o.double ? -f * clamp(.38 - L * .22, .12, w) : clamp(ax * w, -w, w); V = this.solvePing(c, clamp(x + gauss() * sig * .25, -w - .1, w + .1), clamp((kind === 'amorti' ? .42 : kind === 'lob' ? 1.15 : .95) - az * f * .2 + gauss() * sig * .3, .25, 1.32), kind === 'smash' ? 8.5 + 2 * q : kind === 'frappe' ? 5.4 + 1.6 * q : 4.2); }
    else V = this.solve(c, [clamp(ax * 3, -3.5, 3.5) + gauss() * sig * 1.5, -f * clamp((kind === 'amorti' ? 2.4 : 4.6) + az * .6 + gauss() * sig * 2, 1.6, 7.4)], { v: kind === 'smash' ? 15 : 0, a: kind === 'lob' ? 55 : 30, marge: .25 });
    this.b.p = [...c]; this.b.live = true; this.phase = 'play'; this.launch(p, V, top, kind, parf, null, q); if (this.ping) { this.b.bn = -1; this.predict(); this.assign(); } this.serving = true; this.st.rally = 1;
  }
  contactServe(p) { const f = this.sq ? 1 : this.side(p.team), o = { badminton: [.28, .92, -.45], tennis: [.3, 2.62, -.35], ballon: [.1, .35, -.45], squash: [-(this.droite ? 1 : -1) * .5, 1.0, -.35], padel: [.4, .85, -.35], ping: [.2, 1.02, -.2] }[this.o.sport]; return [p.x + o[0] * f, o[1], p.z + o[2] * f]; }

  /* ---------- frappe ---------- */
  launch(p, V, top, kind, parf, sp, q) {
    const b = this.b; b.v = V; b.top = top; b.bn = 0; b.front = false; b.age = 0; b.fx = null; b.off = 0; const own = this.lastTeam === p.team && !this.serving; this.touch = own && this.touch ? this.touch + 1 : 1;
    this.by[p.team] = p.i; this.prevTeam = this.lastTeam; this.lastTeam = p.team; this.lastP = p.i; this.ctrl = kind === 'controle'; this.serving = false; this.netHit = false; this.lastSp = sp || null;
    const s = hyp(...V) * 3.6; if (s > this.st.vmax[p.team]) this.st.vmax[p.team] = s; p.sw = { n: p.sw.n + 1, t: 0, kind, c: [...b.p] }; p.armed = null; p.lastD = 9; p.cool = .28;
    if (sp) { b.fx = { k: sp, t: 0, side: -this.side(p.team), dir: rnd() < .5 ? -1 : 1, T: 1 }; this.st.sp[p.team]++; if (sp === 'arcenciel') p.gauge = .5; if (sp === 'sablier') for (const o of this.teams[1 - p.team]) o.slow = 2.2; }
    this.predict(); if (b.fx) { b.fx.T = Math.max(.3, this.land1[2]); this.predict(); }
    this.think0 = this.t; this.assign(); this.emit('hit', { p: p.i, kind, s, parf, sp, c: b.p.map(r2), q });
    for (const o of this.P) if (o.L) o.think = o.team === p.team ? .1 : o.L.rea * (.7 + rnd() * .6);
  }
  /* kind : frappe, smash, amorti, lob, controle ; q : charge 0..1 ; ax,az : visée dans le repère du terrain */
  strike(p, kind, q, ax, az, sp) {
    const b = this.b, S = this.S, f = this.sq ? 1 : this.side(p.team), c = b.p, h = c[1], dist = hyp(c[0] - p.x, c[2] - p.z), str = this.ping ? clamp((dist - .8) / .4, 0, 1) : clamp((dist - .75) / (p.reach - .75), 0, 1);
    const parf = q > .62 && str < .45 && !p.L; if (parf) { this.st.parf[p.team]++; } const pw = p.pow * (p.r.p ? 1 : 1) * lerp(.82, 1.1, q) * (1 - str * .28) * (this.lastSp === 'geant' ? .66 : 1) * (p.L ? .7 + p.L.v * .32 : 1) * (p.petit > 0 ? .82 : 1) * (p.maxi > 0 ? 1.12 : 1); p.weak = 0; const recu = this.lastSp; if (recu === 'glace') { p.slow = 3; }
    let sig = (.34 - .2 * p.ctl) * (1 + str * 1.5) * (parf ? .35 : 1) + (p.L ? p.L.err * .55 : 0); const hw = this.o.double ? this.hw : this.hw;
    const F = { badminton: 1.1, tennis: 1.3, ballon: 1.3, squash: 1.2, padel: .8, ping: 1.25 }[this.o.sport], rate = p.L ? rnd() < (p.L.faute + .006) * F * (1 + 3 * str + (this.st.rally / 9) ** 2) * (p.or > 0 ? 0 : p.boue > 0 ? 3 : 1) : rnd() < Math.max(0, str - .55) * .3 + (q < .12 ? .06 : 0) + (parf ? 0 : (this.st.rally / 40) ** 2 * .05); let V, top = 0; if (sp) sig *= .4; if (p.boue > 0 && p.L) sig += .5; if (p.or > 0) sig *= .2; if (this.ping) sig *= .24;
    const gz = gauss() * sig, gx = gauss() * sig, dp = -f * az; // dp > 0 : viser long
    if (kind === 'controle') { // tennis ballon : se la remettre
      const mate = this.o.double ? this.teams[p.team].find(o => o !== p) : p; const tx = clamp(lerp(p.x, mate.x, .8) + ax * 1.2, -hw + .6, hw - .6), tz = f * clamp(Math.abs(lerp(p.z, mate.z, .7)) - 1.1, 1.3, this.hl - .5); V = this.solve(c, [tx + gx * .4, tz + gz * .4], { a: 74 }); }
    else if (this.sq) {
      const X = hw - .35, hard = kind === 'smash'; let wx = clamp(c[0] * .35 + ax * (hw * .85), -X, X), wy, v, dep; if (kind === 'amorti') { wy = .72; v = 15; dep = -2.2; } else if (kind === 'lob') { wy = 3.95; v = 17; dep = 3.9; } else if (hard) { wy = 1.0; v = 33 * pw; dep = 1.5; } else { wy = 2.15 + dp * .35; v = 27 * pw; dep = 3.5; }
      if (sp) v *= 1.15; V = this.solveWall(c, clamp(wx + gx * .5, -hw + .1, hw - .1), Math.max(.3, wy + gz * (hard || kind === 'amorti' ? .26 : .42)), v, dep);
    } else {
      const M = { badminton: { m: .42 }, tennis: { m: .75 }, ballon: { m: .8 }, padel: { m: .8 }, ping: { m: .16 } }[this.o.sport].m; let tx = clamp(ax, -1, 1) * (hw - M); const H = this.hl; let m, tz; const hiS = this.ping ? 1.0 : this.bad ? 1.95 : this.bal ? 1.35 : 1.75;
      let k = kind; if (k === 'smash' && h < hiS) k = 'frappe';
      if (this.bad) { if (k === 'smash') { m = { v: 58 * pw, marge: .07 }; tz = H * (.62 + dp * .16); } else if (k === 'amorti') { m = { a: h > 1.7 ? -6 : h > 1 ? 24 : 48, marge: .07 }; tz = 1.05 + (1 - q) * .45 + (h > 1.7 ? .5 : 0); } else if (k === 'lob') { m = { a: h > 1.6 ? 46 : 56 }; tz = H - .62 + dp * .1; } else { m = { v: (h > 1.4 ? 33 : 26) * pw, a: 22, marge: .1 }; tz = H * (.74 + dp * .14); } }
      else if (this.ten) { if (k === 'smash') { m = { v: 42 * pw, marge: .2 }; tz = H * .62; } else if (k === 'amorti') { m = { a: 20, top: -.1, marge: .16 }; tz = 2.7; } else if (k === 'lob') { m = { a: 50, top: .02 }; tz = H - 1.5; } else { m = { v: 29 * pw, top: .2, marge: .22 }; tz = H * (.76 + dp * .1); } }
      else if (this.ping) { if (k === 'smash') { m = { v: 16 * pw, marge: .05 }; tz = H * .74; } else if (k === 'amorti') { m = { a: 14, top: -.1, marge: .05 }; tz = .5; } else if (k === 'lob') { m = { a: 58, marge: .3 }; tz = H - .3; } else { m = { v: 11 * pw, top: .7, marge: .06, a: 12 }; tz = H * (.76 + dp * .12); } }
      else if (this.pad) { if (k === 'smash') { m = { v: 29 * pw, marge: .15 }; tz = H * .6; } else if (k === 'amorti') { m = { a: 24, top: -.1, marge: .13 }; tz = 2.4; } else if (k === 'lob') { m = { a: 54 }; tz = H - 1.9; } else { m = { v: 19 * pw, top: .06, marge: .2 }; tz = H * (.68 + dp * .12); } }
      else { if (k === 'smash') { m = { v: 17 * pw, marge: .15 }; tz = H * .72; } else if (k === 'amorti') { m = { a: 44, marge: .2 }; tz = 1.7; } else if (k === 'lob') { m = { a: 60 }; tz = H - 1.0; } else { m = { v: 13.5 * pw, marge: .22, a: 32 }; tz = H * (.72 + dp * .14); } }
      if (sp) { if (m.v) m.v *= sp === 'comete' ? 1.5 : 1.12; if (sp === 'enclume') { tz = H * .85; m = { ...m, v: m.v ? m.v * .8 : 0 }; } }
      top = m.top || 0; const short = k === 'amorti'; V = this.solve(c, [tx + gx, -f * Math.max(this.ping ? .2 : .5, tz + gz * (short ? .5 : 1.1))], { ...m, marge: (m.marge ?? .18) + (short || k === 'smash' ? -Math.abs(gauss()) * sig * .22 : 0) }); kind = k;
    }
    if (rate) { if (this.sq) { V[1] -= rnd() < .8 ? 4.5 : -9; } else if (rnd() < .45 && h < 2) { V = V.map(x => x * .74); } else { const o = 1.14 + rnd() * .1; V[0] *= o; V[2] *= o; V[1] = Math.max(V[1] * o, V[1] + .8); } }
    this.st.rally++; if (recu === 'geant') { p.stun = .5; p.vz += (this.sq ? 1 : this.side(p.team)) * 4; } if (sp) p.gauge = 0; else p.gauge = clamp(p.gauge + (parf ? .2 : .1), 0, 1); if (sp === undefined) sp = null; this.launch(p, V, top, kind, parf, sp, q); return true;
  }
  wantSp(p) { return this.o.speciaux && p.gauge >= 1 && !this.ctrlKind; }

  /* casque VR et invités du réseau : la frappe est décidée par le geste */
  forceHit(p, kind, q, ax, az, sp) {
    if (this.phase === 'serve' && p.i === this.srv) return this.serveNow(p, kind, q, ax, az), true;
    if (!this.mayHit(p) || p.cool > 0) return false; if (hyp(this.b.p[0] - p.x, this.b.p[2] - p.z) > 3.2) return false; return this.strike(p, kind, q, ax, az, sp && this.o.speciaux && p.gauge >= 1 ? p.c.sp : null);
  }

  /* ---------- pas de temps ---------- */
  step() {
    const dt = DT, b = this.b; this.t += dt;
    for (const p of this.P) { if (this.auth && p.L) this.ai(p, dt); this.move(p, dt); }
    this.push(); if (this.o.objets) this.objets(dt);
    if (this.phase === 'serve') this.serveStep(dt); else if (this.phase === 'point') { this.wait -= dt; if (b.live) this.ballStep(dt); if (this.wait <= 0 && this.auth) this.score.over ? this.end() : this.setupServe(); }
    else if (this.phase === 'play') { this.ballStep(dt); if (this.phase === 'play') for (const p of this.P) this.tryHit(p, dt); if (b.age > 9 && this.auth) this.point(1 - this.lastTeam, 'Balle morte'); }
  }
  end() { if (this.phase !== 'fin') { this.phase = 'fin'; this.emit('fin', { w: this.score.win }); } }
  serveStep(dt) {
    this.serveT += dt; const p = this.P[this.srv]; this.b.p = this.holdPos(p); if (!this.auth) return;
    if (p.L) { if (this.serveT > 1.3 + (p.i % 2) * .2) { const r = rnd(), k = this.bad ? (r < (this.o.double ? .75 : .45) ? 'amorti' : 'lob') : r < .3 + p.L.smash * .4 && !this.score.serve2 ? 'smash' : 'frappe'; this.serveNow(p, k, .6 + rnd() * .3, (rnd() * 2 - 1) * (.3 + p.L.ruse * .6), 0); } return; }
    const h = p.inp.held; if (this.serveT < .35) return;
    if (h && h !== 'controle' && !this.serveQ) this.serveQ = { k: h, t: 0 }; else if (this.serveQ) { this.serveQ.t += dt; if (h) this.serveQ.k = h; if (!h) { const q = this.power(); const k = this.serveQ.k; this.serveQ = null; this.serveNow(p, k, q, p.inp.ax, p.inp.az); } }
  }
  power() { if (!this.serveQ) return 0; const t = this.serveQ.t / .85 % 2; return t < 1 ? t : 2 - t; }
  holdPos(p) { const f = this.sq ? 1 : this.side(p.team); if (this.ten) return [p.x - .28 * f, 1.15 + Math.abs(Math.sin(this.serveT * 2.2)) * .12, p.z - .35 * f]; const c = this.contactServe(p); return [c[0], c[1] - .03, c[2]]; }
  ballStep(dt) {
    const b = this.b; b.age += dt; let s = 1; if (b.fx) { b.fx.t += dt; s = tScale(b.fx, b.fx.t); b.off = offset(b.fx) * (this.ping ? .3 : 1); if (!b.fx.done && b.fx.k === 'enclume' && this.enclume(b, b.fx)) { b.fx.done = true; if (this.phase === 'play') { this.emit('fx', { k: 'enclume' }); } } }
    let re = false; this.fly(b, dt * s, (k, q) => { re = true; this.contact(k, q); }); if (re && this.phase === 'play' && b.live) { if (b.fx && b.bn > 0) { b.fx = null; b.off = 0; } this.predict(); this.assign(); }
  }
  contact(k, q) {
    const b = this.b, A = this.auth, T = this.lastTeam, S = this.S; this.emit('bruit', { k, x: r2(q.x || 0), y: r2(q.y || (q.t ? this.S.top : 0)), z: r2(q.z ?? b.p[2]), s: r2(q.s || 0), g: q.grille }); if (this.phase !== 'play') { if (k === 'sol' && this.bad) b.live = b.v[2] !== 0; return; }
    if (k === 'net') { this.netHit = true; return; } if (k === 'cord') return;
    if (this.sq) {
      if (k === 'front') { if (q.y > S.outH) return A && this.point(1 - T, 'Dehors'); if (q.y < S.tin) return A && this.point(1 - T, 'Dans la tôle'); b.front = true; b.sv = this.st.rally === 1; if (b.sv && q.y < S.serveH) return A && this.point(1 - T, 'Service trop bas'); return; }
      if (k === 'back') { if (q.y > S.backH && b.bn === 0) return A && this.point(1 - T, 'Dehors'); return; } if (k === 'cote') { const lim = lerp(S.outH, S.backH, (q.z + this.hl) / S.L); if (q.y > lim) return A && this.point(1 - T, 'Dehors'); return; }
      if (!b.front) return A && this.point(1 - T, 'Trop court'); b.bn++;
      if (b.bn === 1 && this.st.rally === 1) { const ok = q.z > this.S.short - .1 && q.x * (this.droite ? -1 : 1) > -.1; if (!ok) return A && this.point(1 - T, 'Service hors du carré'); }
      if (b.bn >= 2) A && this.point(T, this.st.rally === 1 ? 'Ace !' : 'Gagnant !', true); return;
    }
    const own = b.p[2] * this.side(T) > 0;
    if (this.ping) { if (k !== 'sol') return; const r1 = this.st.rally === 1;
      if (!q.t) return A && (b.bn >= 1 ? this.point(T, r1 ? 'Ace !' : 'Gagnant !', true) : this.point(1 - T, this.netHit ? 'Filet' : 'Dehors'));
      if (b.bn < 0) { if (own) b.bn = 0; else A && this.point(1 - T, 'Faute de service'); return; } if (own) return A && this.point(1 - T, this.netHit || b.bn < 1 ? 'Filet' : 'Trop court');
      if (r1 && this.o.double && b.bn === 0 && q.x * this.side(T) > .02) return A && this.point(1 - T, 'Service hors du carré');
      b.bn++; if (b.bn >= 2) A && this.point(T, r1 ? 'Ace !' : 'Gagnant !', true); return; }
    if (k === 'back' || k === 'cote') { if (b.bn === 0) { if (own) return; return this.svFault('Sur la vitre') || (A && this.point(1 - T, 'Dehors')); } return; }
    if (k !== 'sol') return;
    if (own && b.bn === 0) { if (this.ctrl && this.touch < this.maxT) { b.bn = 1; return; } return this.svFault('Filet') || (A && this.point(1 - T, this.netHit ? 'Filet' : 'Trop court')); }
    if (own && this.ctrl) return A && this.point(1 - T, 'Double rebond');
    if (b.bn === 0) { if (!this.inside(q.x, q.z)) return this.svFault('Dehors') || (A && this.point(1 - T, 'Dehors')); b.bn = 1; if (this.bad) A && this.point(T, this.st.rally === 1 ? 'Ace !' : 'Gagnant !', true); return; }
    A && this.point(T, this.st.rally === 1 ? 'Ace !' : 'Gagnant !', true);
  }
  svFault(why) { if (this.st.rally !== 1 || !(this.ten || this.pad) || this.score.serve2) return false; if (!this.auth) return true; this.score.serve2 = true; this.phase = 'point'; this.wait = 1.1; this.emit('faute', { why, x: r2(this.b.p[0]), z: r2(this.b.p[2]) }); return true; }
  inside(x, z) {
    const S = this.S, m = S.outM, T = this.lastTeam; if (z * this.side(T) > 0) return false; const az = Math.abs(z), ax = Math.abs(x); if (ax > this.hw + m || az > this.hl + m) return false;
    if (this.st.rally !== 1) return true; const f = this.side(T), good = x * f * (this.droite ? -1 : 1) > -m; // diagonale
    if (this.bad) return good && az > 1.98 - m && az < (this.o.double ? this.hl - .76 : this.hl) + m; if (this.ten) return good && az < S.box + m && ax < 4.115 + m; if (this.pad) return good && az < S.box + m; return true;
  }
  tryHit(p, dt) {
    if (!p.armed) return; const b = this.b, a = p.armed; a.t += dt; if (!this.auth) return; if (!p.L && p.inp) { a.ax = p.inp.ax; a.az = p.inp.az; if (p.inp.held) a.q = Math.min(1, a.t / .55); else if (a.q === undefined) a.q = 0; }
    if (!this.mayHit(p)) { if (a.t > 3) p.armed = null; return; } const S = this.S, y = b.p[1], hm = S.hMax + p.y * .8 + (this.bad ? .1 : 0), d = hyp(b.p[0] - p.x, b.p[2] - p.z), pref = a.k === 'smash' ? S.hMax - .1 + p.y * .6 : a.k === 'amorti' && this.bad ? 2.2 : S.hPref;
    // saut automatique pour smasher haut
    if (a.k === 'smash' && !this.ping && p.y === 0 && d < 1.7 && y > S.hMax + .05 && y < S.hMax + .55 + p.jump * .15 && b.v[1] < 1 && !p.vr) { p.vy = p.jump; this.emit('saut', { p: p.i }); }
    if (d > p.reach || y > hm || y < S.hLow * .5) { if (a.k !== 'x' && a.t > (p.L ? 3 : 2.6)) p.armed = null; p.lastD = 9; return; }
    const m = Math.max(0, d - .7) + Math.abs(y - pref) * .55, danger = b.v[1] < 0 && (this.ping ? y < (Math.abs(b.p[2]) < this.hl ? .88 : .6) : y < S.hLow + .28 && (b.bn >= 1 || this.bad)), wait = this.S.bounce && b.bn === 0 && !this.sq && Math.abs(b.p[2]) > 5 && !this.pad && this.ten && b.v[1] < 0 && y < 1.2;
    if (wait) return; if ((m > p.lastD + .002 && p.lastD < 9) || m < .18 || danger) { const sp = a.sp && this.o.speciaux && p.gauge >= 1 && a.k !== 'controle' ? p.c.sp : null; let q = p.L ? .5 + rnd() * .4 : a.q || 0; this.strike(p, a.k, q, a.ax || 0, a.az || 0, sp); } else p.lastD = m;
  }
  arm(p, k, sp) { if (p.cool > 0 && !p.L) return false; if (this.phase !== 'play') return false; if (!this.mayArm(p)) { return false; } if (k === 'controle' && !this.bal) return false; if (p.armed) { p.armed.k = k; if (sp) p.armed.sp = true; return true; } p.armed = { k, t: 0, sp: !!sp, ax: 0, az: 0 }; p.lastD = 9; this.emit('arme', { p: p.i }); return true; }
  move(p, dt) {
    const S = this.S; for (const k of ['slow', 'stun', 'cool']) if (p[k] > 0) p[k] -= dt; p.sw.t += dt; let mx = 0, mz = 0; let sp = p.spd * this.vit(p) * (p.L ? p.L.v * (this.o.double && !this.bad ? .86 : 1) * Math.max(.7, 1 - this.st.rally * .007) : 1) * (p.slow > 0 ? .5 : 1);
    if (this.phase === 'serve' || (this.phase === 'point' && this.wait < .9 && !this.score.over && p.hx !== undefined && false)) { const dx = p.hx - p.x, dz = p.hz - p.z, d = hyp(dx, dz); if (d > .05) { mx = dx / Math.max(d, .5); mz = dz / Math.max(d, .5); sp *= 1.5; } if (p.i === this.srv && !p.L && !this.serveQ) { p.hx = clamp(p.hx + p.inp.mx * dt * 1.2, ...this.srvRange()); } }
    else if (p.L) { mx = p.inp.mx; mz = p.inp.mz; }
    else {
      mx = p.inp.mx; mz = p.inp.mz; const man = hyp(mx, mz) > .15, auto = p.assist && this.phase === 'play' && (p.armed || !man);
      if (auto) sp *= .8; if (auto && this.t - (this.think0 || 0) < .24 && this.lastTeam !== p.team) mx = mz = 0; else if (auto && this.who && this.who[p.team] === p.i && p.plan && this.mayArm(p)) { const dx = p.plan.sx - p.x, dz = p.plan.sz - p.z, d = hyp(dx, dz); if (d > .06) { const k = Math.min(1, d / .35); mx = dx / d * k; mz = dz / d * k; } else mx = mz = 0; }
      else if (auto) { const h = this.home(p), dx = h[0] - p.x, dz = h[1] - p.z, d = hyp(dx, dz), k = d > .3 ? .7 : 0; mx = dx / (d || 1) * k; mz = dz / (d || 1) * k; }
      const n = hyp(mx, mz); if (n > 1) { mx /= n; mz /= n; }
    }
    if (p.stun > 0) mx = mz = 0; if (p.armed && !p.assist && !p.L) sp *= .82; const a = S.acc * dt, tx = mx * sp, tz = mz * sp, dx = tx - p.vx, dz = tz - p.vz, d = hyp(dx, dz), k = d > a ? a / d : 1; p.vx += dx * k; p.vz += dz * k; p.x += p.vx * dt; p.z += p.vz * dt;
    if (p.vy || p.y > 0) { p.vy -= this.g * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; } }
    if (this.sq) { p.x = clamp(p.x, -this.hw + .3, this.hw - .3); p.z = clamp(p.z, -this.hl + .5, this.hl - .3); } else { const f = this.side(p.team), M = this.pad ? -.35 : this.bad ? 1.3 : this.ten ? 4.2 : 2.6, X = this.hw + (this.pad ? -.3 : this.bad ? 1 : 2.4); p.x = clamp(p.x, -X, X); p.z = f * clamp(p.z * f, this.ping ? this.hl + .3 : .45, this.hl + M); }
  }
  srvRange() { const f = this.sq ? 1 : this.side(this.P[this.srv].team), d = (this.droite ? 1 : -1) * f, a = this.sq ? this.hw - 1.5 : this.ping ? -.5 : .3, b = this.ping ? .5 : this.bal ? this.hw - .4 : this.sq ? this.hw - .4 : this.ten ? 3.9 : this.hw - .5; return d > 0 ? [a, b] : [-b, -a]; }
  push() { for (let i = 0; i < this.P.length; i++) for (let j = i + 1; j < this.P.length; j++) { const a = this.P[i], c = this.P[j]; if (!this.sq && a.team !== c.team) continue; const dx = c.x - a.x, dz = c.z - a.z, d = hyp(dx, dz) || .01; if (d < .62) { const k = (.62 - d) / 2 / d; a.x -= dx * k; a.z -= dz * k; c.x += dx * k; c.z += dz * k; } } }
  home(p) {
    const S = this.S, f = this.sq ? 1 : this.side(p.team); let x = 0, z = S.base * f; const mate = this.teams[p.team].find(o => o !== p), def = this.lastTeam === p.team;
    if (this.sq) { x = mate ? (p.i % 4 < 2 ? -1 : 1) * this.hw * .42 : 0; const near = this.who && this.who[1 - p.team] >= 0 ? this.P[this.who[1 - p.team]] : null; z = mate ? 1.4 : 1.1; if (near && hyp(near.x - x, near.z - z) < 1) x += near.x > x ? -.9 : .9; return [x, z]; }
    if (this.ping) { if (mate) { const moi = this.tour(p) && !(def && this.by[p.team] === p.i); return moi ? [0, 2.15 * f] : [(p.x * f >= mate.x * f ? 1.1 : -1.1) * f, 2.9 * f]; } return [def && this.land1 ? clamp(this.land1[0] * .35, -.4, .4) - f * .15 : 0, z]; }
    if (mate) { const s = p.x * f + (p.i > mate.i ? .01 : -.01) > mate.x * f ? 1 : -1; if (this.bad) { const att = this.attack === p.team; const front = Math.abs(p.z) < Math.abs(mate.z); if (att) { x = 0; z = (front ? S.baseF : S.baseB) * f; } else { x = s * f * this.hw * .5; z = 3.9 * f; } } else { x = s * f * this.hw * .5; z = (this.ten ? (this.netTeam === p.team ? 3.6 : 11) : this.pad ? (this.netTeam === p.team ? 3.1 : 7.7) : 4.6) * f; } }
    else { const land = this.land1; if (def && land) x = clamp(land[0] * (this.bad ? .12 : -.14), -1, 1); if (this.pad || this.ten) z = (this.netTeam === p.team ? (this.pad ? 3.2 : 3.8) : S.base) * f; } return [x, z];
  }

  /* ---------- ordinateur ---------- */
  ai(p, dt) {
    const I = p.inp, L = p.L; I.mx = I.mz = 0; if (this.phase !== 'play') return; if (p.think > 0) { p.think -= dt; if (!p.keep) return; }
    const go = (x, z, k = 1) => { const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); if (d > .07) { const s = Math.min(1, d / .4) * k; I.mx = dx / d * s; I.mz = dz / d * s; } };
    if (this.who && this.who[p.team] === p.i && this.mayArm(p) && p.plan) {
      go(p.plan.sx, p.plan.sz); const left = p.plan.t - this.t;
      if (!p.armed && left < .55) { // choisir le coup
        if (this.dehors(p) && rnd() < .55 + L.ruse * .42) { p.think = .4; p.plan = null; this.who[p.team] = -1; return; } const c = this.choose(p); if (this.arm(p, c.k, c.sp)) { p.armed.ax = c.ax; p.armed.az = c.az; } }
    } else { const h = this.home(p); go(h[0], h[1], .75); }
  }
  dehors(p) { // laisser sortir
    if (this.lastTeam === p.team || this.b.bn > 0 || this.sq || this.ping || !this.land1) return false; const [x, z] = this.land1, m = .12; if (this.pad) return false; return this.b.p[1] > .3 && (Math.abs(x) > this.hw + m || Math.abs(z) > this.hl + m || (this.st.rally === 1 && !this.inside(x, z)));
  }
  choose(p) {
    const L = p.L, f = this.sq ? 1 : this.side(p.team), y = p.plan.y, opp = this.teams[1 - p.team], r = rnd(); let k = 'frappe', ax = 0, az = 0; const sp = this.o.speciaux && p.gauge >= 1 && rnd() < L.sp;
    if (this.bal && this.touch < this.maxT && !(this.lastTeam === p.team) && r < .38 && p.plan.late < 0) return { k: 'controle', ax: 0, az: 0 };
    if (this.bal && this.lastTeam === p.team && y > 1.2 && rnd() < .5 + L.smash * .4) k = 'smash';
    else if (this.ping) { const q = rnd(); k = y > 1.0 && r < .1 + L.smash * .7 ? 'smash' : p.plan.late > -.05 && q < .4 ? 'lob' : q > 1 - .16 * L.ruse ? 'amorti' : 'frappe'; }
    else if (y > (this.bad ? 2.05 : this.bal ? 1.4 : 1.8) && r < L.smash && (this.bad ? Math.abs(p.plan.z) < 5.4 : true)) k = 'smash';
    else { const r2_ = rnd(), oz = opp.reduce((s, o) => s + Math.abs(o.z), 0) / opp.length; if (this.bad) k = y < 1.2 ? (r2_ < .62 ? 'lob' : 'amorti') : r2_ < .34 ? 'frappe' : r2_ < .7 ? 'lob' : 'amorti'; else if (this.sq) k = r2_ < .62 - .12 * L.ruse ? 'frappe' : r2_ < .74 ? 'lob' : r2_ < .74 + .2 * L.ruse ? 'amorti' : 'smash'; else { const atNet = oz < (this.ten ? 5 : 4.4); k = atNet && r2_ < .5 ? 'lob' : r2_ > 1 - .12 * L.ruse && !atNet ? 'amorti' : 'frappe'; } }
    // viser loin des adversaires
    let best = 0, bd = -1; for (const c of [-.9, -.5, 0, .5, .9]) { let d = 9; for (const o of opp) d = Math.min(d, Math.abs(o.x - c * this.hw)); d += rnd() * 2 * (1 - L.ruse); if (d > bd) { bd = d; best = c; } } ax = best * (.35 + L.ruse * .6);
    return { k, ax, az, sp };
  }

  /* ---------- score ---------- */
  point(w, why, gagnant) {
    if (this.phase !== 'play') return; const s = this.score, S = this.S, st = this.st; this.phase = 'point'; this.wait = 2.3; for (const p of this.P) p.armed = null; st.maxRally = Math.max(st.maxRally, st.rally); const ace = why === 'Ace !';
    if (gagnant) st.win[w]++; else st.fautes[1 - w]++; if (ace) st.aces[w]++; s.serve2 = false; for (const p of this.P) if (p.team !== w) p.gauge = clamp(p.gauge + .14, 0, 1); s.n++;
    if (this.b.fx && this.b.fx.k === 'glace') { } let jeu = false; const other = 1 - w; let was = s.server;
    if (this.o.entrainement) { s.pt[w]++; if (s.server !== w && this.sq) this.sideTog = true; this.emit('point', { w, why, n: st.rally, ex: true }); s.pt[0] %= 90; s.pt[1] %= 90; return; }
    s.pt[w]++;
    if (S.score === 'rally') {
      const T = this.o.pts, cap = this.bad ? T + 9 : 999; if ((s.pt[w] >= T && s.pt[w] - s.pt[other] >= 2) || s.pt[w] >= cap) { s.over = true; s.win = w; }
      if (this.ping) { const n = s.pt[0] + s.pt[1]; if (n % 2 === 0 || (s.pt[0] >= T - 1 && s.pt[1] >= T - 1)) { s.server = 1 - was; s.sIdx[s.server]++; } } else if (w === was) { if (this.bad && this.o.double) this.right[w] = 1 - this.right[w]; this.sideTog = !this.sideTog; } else { s.server = w; s.sIdx[w]++; this.sideTog = true; }
    } else if (s.tb) {
      if (s.pt[w] >= 7 && s.pt[w] - s.pt[other] >= 2) { s.jeux[w]++; s.over = true; s.win = w; jeu = true; } else if ((s.pt[0] + s.pt[1]) % 2 === 1) { s.server = 1 - s.server; s.sIdx[s.server]++; }
    } else if (s.pt[w] >= 4 && s.pt[w] - s.pt[other] >= 2) {
      jeu = true; s.jeux[w]++; s.pt = [0, 0]; s.server = 1 - s.server; s.sIdx[s.server]++; const T = this.o.pts; if (s.jeux[w] >= T && s.jeux[w] - s.jeux[other] >= 2) { s.over = true; s.win = w; } else if (s.jeux[0] === T && s.jeux[1] === T) s.tb = true; else if (s.jeux[w] === T + 1) { s.over = true; s.win = w; }
    }
    if (s.over) this.wait = 3; this.emit('point', { w, why, n: st.rally, jeu, over: s.over, g: !!gagnant, x: r2(this.b.p[0]), z: r2(this.b.p[2]) });
  }
  balleDe() { // balle de match / de jeu
    const s = this.score; if (s.over || this.o.entrainement) return ''; for (const w of [0, 1]) { const o = 1 - w, a = s.pt[w] + 1, b = s.pt[o]; if (this.S.score === 'rally') { if (a >= this.o.pts && a - b >= 2) return 'Balle de match'; } else if (s.tb) { if (a >= 7 && a - b >= 2) return 'Balle de match'; } else if (a >= 4 && a - b >= 2) { const j = s.jeux[w] + 1; return j >= this.o.pts && (j - s.jeux[o] >= 2 || j === this.o.pts + 1) ? 'Balle de match' : w !== s.server ? 'Balle de break' : 'Balle de jeu'; } } return '';
  }
  label(t) { const s = this.score; if (this.S.score === 'rally' || s.tb) return String(s.pt[t]); const a = s.pt[t], b = s.pt[1 - t]; if (a >= 3 && b >= 3) return a > b ? 'Av' : '40'; return ['0', '15', '30', '40'][Math.min(3, a)]; }

  /* ---------- réseau ---------- */
  pack() {
    const b = this.b, s = this.score; return { ph: this.phase, w: r2(this.wait), b: [...b.p.map(r3), ...b.v.map(r3), r3(b.top), b.bn | 0, b.live ? 1 : 0, b.front ? 1 : 0, r2(b.age || 0)], fx: b.fx ? { ...b.fx, t: r2(b.fx.t) } : 0,
      P: this.P.map(p => [r3(p.x), r3(p.y), r3(p.z), r2(p.vx), r2(p.vz), p.armed ? p.armed.k : 0, p.sw.n, r2(p.gauge), r2(p.slow), r2(p.stun), r2(p.vy)]), ob: this.o.objets ? { c: this.ob.caisses, p: this.ob.peaux, n: this.ob.neige.map(n => ({ ...n, x: r2(n.x), z: r2(n.z), t: r2(n.t) })), j: this.P.map(p => [p.objet, ...EFF.map(k => r2(Math.max(0, p[k])))]) } : 0, lt: this.lastTeam, lp: this.lastP, tc: this.touch, ct: this.ctrl ? 1 : 0, sv: this.serving ? 1 : 0, sr: this.srv, rc: this.recv, dr: this.droite ? 1 : 0, sq: this.serveQ, st: r2(this.serveT || 0), s, ra: this.st.rally, wi: this.wind };
  }
  unpack(d, me, lag) {
    const b = this.b; const nb = [d.b[0], d.b[1], d.b[2]]; b.v = d.b.slice(3, 6); b.top = d.b[6]; b.bn = d.b[7]; b.live = !!d.b[8]; b.front = !!d.b[9]; b.age = d.b[10]; b.fx = d.fx || null; b.p = nb; this.wind = d.wi; const ph = this.phase; this.phase = d.ph; this.wait = d.w; this.lastTeam = d.lt; this.lastP = d.lp; this.touch = d.tc; this.ctrl = !!d.ct; this.serving = !!d.sv; this.srv = d.sr; this.recv = d.rc; this.droite = !!d.dr; this.serveQ = d.sq; this.serveT = d.st; this.score = d.s; this.st.rally = d.ra; if (d.ob) { this.ob.caisses = d.ob.c; this.ob.peaux = d.ob.p; this.ob.neige = d.ob.n; d.ob.j.forEach((q, i) => { const p = this.P[i]; if (p) { p.objet = OBJETS[q[0]] ? q[0] : null; EFF.forEach((k, j) => p[k] = q[j + 1]); } }); } if (d.ph === 'serve') this.by = [-1, -1]; else if (d.ph === 'play') this.by[d.lt] = d.lp;
    d.P.forEach((q, i) => { const p = this.P[i]; if (!p) return; const mine = i === me && ph === 'play' && d.ph === 'play', e = hyp(q[0] - p.x, q[2] - p.z); if (mine && e < 1.6) { p.x = lerp(p.x, q[0], .06); p.z = lerp(p.z, q[2], .06); } else { p.x = lerp(p.x, q[0], e > 3 ? 1 : .35); p.z = lerp(p.z, q[2], e > 3 ? 1 : .35); p.vx = q[3]; p.vz = q[4]; } p.y = q[1]; p.vy = q[10]; if (i !== me) { if (q[5]) p.armed = p.armed || { t: 0 }, p.armed.k = q[5]; else p.armed = null; } else if (!q[5] && p.armed && p.armed.t > .35) p.armed = null; p.gauge = q[7]; p.slow = q[8]; p.stun = q[9]; if (i !== me) { p.inp.mx = q[3] / p.spd; p.inp.mz = q[4] / p.spd; } });
    if (this.phase === 'play') { this.predict(); this.assign(); }
  }
}
const EFF = ['turbo', 'maxi', 'or', 'bulle', 'petit', 'boue'];
const r2 = x => Math.round(x * 100) / 100, r3 = x => Math.round(x * 1000) / 1000;
/* coups spéciaux : vitesse du temps et décalage de la trajectoire, connus à l'avance pour que tout le monde voie la même chose */
export function tScale(fx, t) { if (fx.k === 'eclair') { const k = t / (fx.T || 1); return k < .22 ? 1 : k < .6 ? .22 : 1.9; } if (fx.k === 'comete') return 1.12; const u = t / (fx.T || 1); if (fx.k === 'fusee') return u < .5 ? .6 : 1.75; if (fx.k === 'papillon') return .72; if (fx.k === 'castagnettes') return u < 1 ? 1 + .72 * Math.sin(u * Math.PI * 6 - 1) : 1; if (fx.k === 'geant') return .92; return 1; }
export function offset(fx) { const k = clamp(fx.t / (fx.T || 1), 0, 1), e = Math.sin(Math.PI * k); if (fx.k === 'serpent') return Math.sin(k * Math.PI * 5) * 1.05 * e * fx.dir; if (fx.k === 'tornade') return e * 2.3 * fx.dir; if (fx.k === 'boomerang') return Math.sin(k * Math.PI * 2) * 1.75 * fx.dir; if (fx.k === 'papillon') return Math.sin(k * Math.PI * 11) * .5 * e * fx.dir; return 0; }
