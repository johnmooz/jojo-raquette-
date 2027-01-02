// Matières PBR : relief, rugosité et salissure fabriqués au démarrage, plaqués sans couture sur tout le décor.
import { THREE, rng } from './gfx.js';
/* enchaîne plusieurs retouches de shader sur un même matériau, avec une clé de programme fiable */
export function retouche(m, cle, f) { const p = Object.prototype.hasOwnProperty.call(m, 'onBeforeCompile') ? m.onBeforeCompile : null, k = (m.userData.cle || '') + '|' + cle; m.userData.cle = k; m.onBeforeCompile = (s, r) => { p && p(s, r); f(s); }; m.customProgramCacheKey = () => k; m.needsUpdate = true; return m; }
export const M = { peinture: 0, bois: 1, pierre: 2, metal: 3, resine: 4, grain: 5 };
const N = 256; let table = null;
function bruit(per, seed) { const r = rng(seed), P = Float32Array.from({ length: per * per }, () => r()); return (x, y) => { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = (X % per + per) % per, b = (Y % per + per) % per, c = (a + 1) % per, d = (b + 1) % per; return (P[b * per + a] * (1 - u) + P[b * per + c] * u) * (1 - v) + (P[d * per + a] * (1 - u) + P[d * per + c] * u) * v; }; }
/* bruit qui se répète exactement d'un bord à l'autre de la tuile */
const couches = (fx, fy, n, seed) => { const L = []; for (let i = 0; i < n; i++) L.push([bruit(Math.max(fx, fy) << i, seed + i), fx << i, fy << i, .5 ** (i + 1)]); return (u, v) => { let s = 0; for (const [b, a, c, k] of L) s += b(u * a, v * c) * k; return s; }; };
function fabrique() { // par couche : hauteur, rugosité (.5 = neutre), teinte (.75 = neutre), force du relief
  const a = couches(8, 8, 4, 1), b = couches(3, 24, 4, 11), c = couches(4, 4, 6, 21), d = couches(2, 128, 2, 31), e = couches(64, 64, 2, 41), f = couches(40, 40, 3, 51), g = couches(3, 3, 3, 61), v = couches(2, 6, 2, 71), L = [
    (x, y) => { const k = g(x, y); return [a(x, y) * .5, .44 + k * .16, .71 + k * .08]; },
    (x, y) => { const w = v(x, y), s = Math.abs(((y * 7 + w * 3.2) % 1 + 1) % 1 - .5) * 2, n = b(x, y), p = n > .6 ? (n - .6) * 3 : 0; return [s * .35 + n * .5 - p * .4, .42 + n * .2 + p * .2, .58 + s * .13 + n * .14 - p * .22]; },
    (x, y) => { const n = c(x, y), k = Math.max(0, .36 - n) * 5, j = e(x, y); return [n + j * .12 - k * .6, .5 + n * .12, .58 + n * .28 + (j - .4) * .12 - k * .2]; },
    (x, y) => { const n = d(x, y); return [n * .35, .28 + n * .5, .68 + n * .12]; },
    (x, y) => { const n = e(x, y), k = g(x, y); return [n * .8, .46 + k * .14 + n * .04, .7 + k * .06 + n * .05]; },
    (x, y) => { const n = f(x, y), k = c(x, y); return [n * .7 + k * .5, .54, .6 + n * .17 + k * .12]; }], F = [1.2, 2.2, 3.2, 1.1, 2.2, 3.4], D = new Uint8Array(N * N * 4 * L.length);
  L.forEach((h, l) => { const H = new Float32Array(N * N), q = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const z = h(x / N, y / N); H[y * N + x] = z[0]; q.push(z); } for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const A = (i, j) => H[((y + j + N) % N) * N + (x + i + N) % N], dx = (A(-1, 0) - A(1, 0)) * F[l] * 2, dy = (A(0, -1) - A(0, 1)) * F[l] * 2, n = Math.hypot(dx, dy, 1), i = (l * N * N + y * N + x) * 4, z = q[y * N + x]; D[i] = (dx / n * .5 + .5) * 255; D[i + 1] = (dy / n * .5 + .5) * 255; D[i + 2] = Math.max(0, Math.min(1, z[1])) * 255; D[i + 3] = Math.max(0, Math.min(1, z[2])) * 255; } });
  const t = new THREE.DataArrayTexture(D, N, N, L.length); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const U = { tMat: { get value() { return table || (table = fabrique()); } } };
/* type : numéro de matière, ou 'auto' (attribut mt posé par Batch : matière + 10 x axe du fil du bois) */
export function matiere(m, type, ech = 1, force = 1) { const auto = type === 'auto'; return retouche(m, `mat${type}${ech}${force}`, s => { s.uniforms.tMat = U.tMat;
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${auto ? 'attribute float mt;flat varying float vMt;' : ''}varying vec3 vOp,vOn,vTx,vTy,vTz;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvOp=position;vOn=normal;vTx=normalMatrix*vec3(1.,0.,0.);vTy=normalMatrix*vec3(0.,1.,0.);vTz=normalMatrix*vec3(0.,0.,1.);${auto ? 'vMt=mt;' : ''}`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${auto ? 'flat varying float vMt;' : ''}varying vec3 vOp,vOn,vTx,vTy,vTz;uniform mediump sampler2DArray tMat;vec4 pbr;vec3 pbT,pbB;`)
    .replace('#include <color_fragment>', `#include <color_fragment>
{float ty=${auto ? 'mod(vMt+.5,10.)' : type + '.5'};ty=floor(ty);float ax=${auto ? 'floor((vMt+.5)/10.)' : '0.'};vec3 an=abs(vOn);float nn=an.y>=an.x&&an.y>=an.z?1.:an.x>an.z?0.:2.;if(ax==nn)ax=nn==0.?2.:0.;float bx=3.-ax-nn;
pbT=ax<.5?vTx:ax<1.5?vTy:vTz;pbB=bx<.5?vTx:bx<1.5?vTy:vTz;float pu=ax<.5?vOp.x:ax<1.5?vOp.y:vOp.z,pv=bx<.5?vOp.x:bx<1.5?vOp.y:vOp.z;float e=ty<.5?1.3:ty<1.5?.9:ty<2.5?.7:ty<3.5?2.:ty<4.5?1.6:1.;
pbr=texture(tMat,vec3(vec2(pu,pv)*e*${ech.toFixed(3)},ty));diffuseColor.rgb*=mix(1.,pbr.a/.72,${Math.min(1, force).toFixed(2)});}`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(pbr.b*2.),.04,1.);')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{vec2 pn=(pbr.rg*2.-1.)*${force.toFixed(2)};normal=normalize(normal+normalize(pbT)*pn.x+normalize(pbB)*pn.y);}`); }); }
