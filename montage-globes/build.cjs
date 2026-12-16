// Construit index.html (géométrie et dessins inlinés), les SVG et les STL des pièces à fabriquer.
const fs = require('fs'), path = require('path'), G = require('./geometry.js'), D = require('./drawings.js');
const here = __dirname;
let html = fs.readFileSync(path.join(here, 'page.src.html'), 'utf8');
html = html.replace('/*GEOMETRY*/', () => fs.readFileSync(path.join(here, 'geometry.js'), 'utf8'))
           .replace('/*GLOBES*/', () => fs.readFileSync(path.join(here, 'globes.js'), 'utf8'))
           .replace('/*DRAWINGS*/', () => fs.readFileSync(path.join(here, 'drawings.js'), 'utf8'));
fs.writeFileSync(path.join(here, 'index.html'), html);
fs.rmSync(path.join(here, 'dessins'), { recursive: true, force: true });
fs.mkdirSync(path.join(here, 'dessins'), { recursive: true });
for (const s of D.allSheets()) fs.writeFileSync(path.join(here, 'dessins', s.key + '.svg'), s.svg);
// STL
function latheTris(pts, n) { const t = []; for (let i = 0; i < n; i++) { const a0 = i / n * 2 * Math.PI, a1 = (i + 1) / n * 2 * Math.PI;
  for (let j = 0; j < pts.length; j++) { const p = pts[j], q = pts[(j + 1) % pts.length];
    const P = (r, z, a) => [r * Math.cos(a), r * Math.sin(a), z];
    t.push([P(p[0], p[1], a0), P(q[0], q[1], a0), P(q[0], q[1], a1)], [P(p[0], p[1], a0), P(q[0], q[1], a1), P(p[0], p[1], a1)]); } } return t; }
function boxTris(x0, x1, y0, y1, z0, z1, ang) { const c = Math.cos(ang), s = Math.sin(ang), R = (x, y, z) => [x * c - y * s, x * s + y * c, z];
  const v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]].map(p => R(...p));
  const f = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]];
  return f.map(k => k.map(i => v[i])); }
function stl(name, tris) { const L = ['solid ' + name]; for (const t of tris) { const [a, b, c] = t, u = b.map((x, i) => x - a[i]), w = c.map((x, i) => x - a[i]);
  let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l);
  L.push(` facet normal ${n.join(' ')}`, '  outer loop', ...t.map(p => `   vertex ${p.map(x => x.toFixed(4)).join(' ')}`), '  endloop', ' endfacet'); }
  L.push('endsolid ' + name); return L.join('\n'); }
fs.mkdirSync(path.join(here, 'stl'), { recursive: true });
function rodTris(p, n) { const t = [], c = Math.cos(p.ang), s = Math.sin(p.ang), r = p.d / 2;
  const P = (x, a) => { const y = r * Math.cos(a), z = p.z + r * Math.sin(a); return [x * c - y * s, x * s + y * c, z]; };
  for (let i = 0; i < n; i++) { const a0 = i / n * 2 * Math.PI, a1 = (i + 1) / n * 2 * Math.PI;
    t.push([P(p.r0, a0), P(p.r1, a0), P(p.r1, a1)], [P(p.r0, a0), P(p.r1, a1), P(p.r0, a1)]); } return t; }
fs.rmSync(path.join(here, 'stl'), { recursive: true, force: true });
fs.mkdirSync(path.join(here, 'stl'), { recursive: true });
for (const [dD, R, A] of [[155, 170, 170], [155, 205, 176], [110, 170, 120]]) { const a = G.assembly(2 * R, R, A, 4, dD); let tris = [];
  for (const p of a.parts) { if (p.id !== 'tambour') continue;
    if (p.kind === 'lathe') tris = tris.concat(latheTris(p.pts, 180));
    else if (p.kind === 'rod') tris = tris.concat(rodTris(p, 24)); }
  fs.writeFileSync(path.join(here, 'stl', 'tambour-' + dD + '-R' + R + '.stl'), stl('tambour_' + dD + '_R' + R, tris)); }
for (const R of [170, 205]) { const a = G.assembly(2 * R, R, 170); const dm = a.parts.find(p => p.id === 'dome');
  fs.writeFileSync(path.join(here, 'stl', 'coupelle-R' + (R + 1) + '.stl'), stl('coupelle_R' + (R + 1), latheTris(dm.pts, 180))); }
console.log('ok', (html.length / 1024).toFixed(0) + ' Ko');
