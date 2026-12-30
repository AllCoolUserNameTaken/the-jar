// Construit impression-3d/ : maquettes plastique 1:1 des 5 pièces sur mesure, pour essayer le montage sur les globes.
// Parois épaissies à 2 mm pour l'impression, en gardant les surfaces qui touchent le verre :
//  - tambour : paroi extérieure et dessous de la lèvre inchangés, on épaissit vers l'intérieur et vers le haut ;
//  - coupelle : face intérieure inchangée, on épaissit vers l'extérieur.
const fs = require('fs'), path = require('path'), G = require('./geometry.js');
const here = __dirname, out = path.join(here, 'impression-3d'), T = 2;
const sq = x => Math.sqrt(Math.max(0, x));

function lathe(pts, n) { const t = [];
  for (let i = 0; i < n; i++) { const a0 = i / n * 2 * Math.PI, a1 = (i + 1) / n * 2 * Math.PI, P = (p, a) => [p[0] * Math.cos(a), p[0] * Math.sin(a), p[1]];
    for (let j = 0; j < pts.length; j++) { const p = pts[j], q = pts[(j + 1) % pts.length];
      t.push([P(p, a0), P(q, a0), P(q, a1)], [P(p, a0), P(q, a1), P(p, a1)]); } }
  // orientation : volume signé positif = normales vers l'extérieur
  let v = 0; for (const [a, b, c] of t) v += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
  return v < 0 ? t.map(([a, b, c]) => [a, c, b]) : t; }
function binStl(tris) { const b = Buffer.alloc(84 + 50 * tris.length); b.write('maquette impression 3D, unites mm', 0); b.writeUInt32LE(tris.length, 80);
  let o = 84, zmin = Infinity; for (const t of tris) for (const p of t) zmin = Math.min(zmin, p[2]);
  for (const t of tris) { const [a, c1, c2] = t, u = c1.map((x, i) => x - a[i]), w = c2.map((x, i) => x - a[i]);
    let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1;
    n.forEach((x, i) => b.writeFloatLE(x / l, o + 4 * i)); o += 12;
    for (const p of t) { b.writeFloatLE(p[0], o); b.writeFloatLE(p[1], o + 4); b.writeFloatLE(p[2] - zmin, o + 8); o += 12; } o += 2; }
  return b; }
function bbox(pts) { const r = Math.max(...pts.map(p => p[0])), z = pts.map(p => p[1]); return { D: 2 * r, H: Math.max(...z) - Math.min(...z) }; }

fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out);
const P = G.P, keep = { d: P.disque.t.v, j: P.jupe.t.v };
const list = [];
for (const [ref, dD, R, A, Dg] of [['A1', 155, 170, 170, 340], ['A2', 155, 205, 176, 410], ['A3', 110, 170, 120, 340]]) {
  const ft = G.fit(Dg, A, R, G.lipD(dD));                 // position réelle (le calage ne dépend pas des épaisseurs)
  P.disque.t.v = T; P.jupe.t.v = T;
  const pts = G.drumJupeProfile(ft, dD).pts;
  P.disque.t.v = keep.d; P.jupe.t.v = keep.j;
  const name = `${ref}-tambour-${dD}-levre-R${R}.stl`; fs.writeFileSync(path.join(out, name), binStl(lathe(pts, 360)));
  list.push({ ref, name, what: `Tambour Ø${dD}, lèvre bombée Ø${G.lipD(dD)} (rayon ${R})`, ...bbox(pts), pts });
}
for (const [ref, R] of [['B1', 170], ['B2', 205]]) {
  const ft = G.fit(2 * R, 170, R), Ri = R + P.jupe.t.v;
  const pts = G.capProfile(ft.zc, Ri, T, P.dome.hole.v / 2, P.dome.D.v / 2, 60);
  const name = `${ref}-coupelle-240-R${Math.round(Ri)}.stl`; fs.writeFileSync(path.join(out, name), binStl(lathe(pts, 360)));
  list.push({ ref, name, what: `Coupelle Ø${P.dome.D.v}, rayon intérieur ${Math.round(Ri)}`, ...bbox(pts), pts });
}
fs.writeFileSync(path.join(out, 'pieces.json'), JSON.stringify(list, null, 1));
for (const p of list) console.log(p.ref, p.name, 'Ø' + p.D.toFixed(1), 'H' + p.H.toFixed(1));
