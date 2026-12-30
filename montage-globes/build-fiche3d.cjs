// Fiche PDF pour l'imprimeur 3D, à partir de impression-3d/pieces.json (lancer build-impression3d.cjs avant).
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'impression-3d'), L = JSON.parse(fs.readFileSync(path.join(dir, 'pieces.json'), 'utf8'));
function sec(p) { const z0 = Math.min(...p.pts.map(q => q[1])), W = 250, H = 68, s = 0.95;
  const P = q => [(W / 2 + q[0] * s).toFixed(1), (H - 10 - (q[1] - z0) * s).toFixed(1)], M = q => [(W / 2 - q[0] * s).toFixed(1), P(q)[1]];
  const a = p.pts.map(P).join(' '), b = p.pts.map(M).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" width="100%"><line x1="${W / 2}" y1="0" x2="${W / 2}" y2="${H}" stroke="#999" stroke-dasharray="4 2 1 2" stroke-width=".4"/>
  <polygon points="${a}" fill="#c9a45a" stroke="#333" stroke-width=".4"/><polygon points="${b}" fill="#c9a45a" stroke="#333" stroke-width=".4"/>
  <text x="${W / 2}" y="${H - 0.5}" font-size="4.5" text-anchor="middle" fill="#555">coupe · Ø${p.D.toFixed(0)} × H ${p.H.toFixed(0)} mm</text></svg>`; }
const rows = L.map(p => `<tr><td class="r">${p.ref}</td><td>${p.what}</td><td><code>${p.name}</code></td><td>Ø${p.D.toFixed(0)} × ${p.H.toFixed(0)}</td><td class="n">1</td></tr>`).join('');
const cards = L.map(p => `<div class="c"><b>${p.ref}</b> — ${p.what}${sec(p)}</div>`).join('');
const html = `<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><style>
@page{size:A4;margin:12mm}body{font:9.5pt/1.4 Helvetica,Arial,sans-serif;color:#1d1d1b;margin:0}
.band{background:#b8862b;color:#fff;padding:6mm 7mm;margin-bottom:5mm}.band h1{margin:0;font-size:17pt}.band p{margin:1mm 0 0}
h2{font-size:11pt;border-bottom:1.5pt solid #b8862b;padding-bottom:1mm;margin:4mm 0 2mm}
table{width:100%;border-collapse:collapse;font-size:8.8pt}th{background:#1d1d1b;color:#fff;text-align:left;padding:1.5mm}td{border-bottom:.5pt solid #ccc;padding:1.5mm}
td.r{font-weight:700;color:#8a6a2c}td.n{text-align:center;font-weight:700}code{font-size:8pt}
ul{margin:0;padding-left:5mm}li{margin:.8mm 0}.g{display:grid;grid-template-columns:1fr 1fr 1fr;gap:2mm}.c{border:.5pt solid #ccc;padding:2mm;font-size:8.5pt}
.w{background:#f4efe4;padding:2.5mm 3.5mm;margin-top:3mm}.f{margin-top:5mm;border-top:.5pt solid #ccc;padding-top:2mm;font-size:8.5pt}</style>
<div class="band"><h1>Maquettes d'essai en impression 3D</h1><p>${L.length} pièces · 1 exemplaire de chaque · échelle 1:1 · unités mm</p></div>
<h2>Pièces à imprimer</h2>
<table><tr><th>Réf.</th><th>Pièce</th><th>Fichier STL</th><th>Encombrement (mm)</th><th>Qté</th></tr>${rows}</table>
<h2>Consignes d'impression</h2><ul>
<li><b>Échelle 1:1, sans aucun redimensionnement.</b> Ce sont des maquettes pour vérifier l'emboîtement sur des globes en verre : les diamètres extérieurs doivent être exacts.</li>
<li><b>Cotes à respecter</b> (tolérance visée ± 0,3 mm) : paroi extérieure des tambours Ø155 (A1) et Ø110 (A2), bord des lèvres Ø205 (A1) et Ø170 (A2), bord des coupelles Ø240 (B1, B2).</li>
<li><b>Matière :</b> PLA ou PETG, couleur indifférente. Toutes les parois font 2 mm : à imprimer pleines.</li>
<li><b>Hauteur de couche :</b> 0,2 mm suffit. L'aspect n'a pas d'importance.</li>
<li><b>Orientation et supports :</b> au choix de l'imprimeur. Les lèvres et les dômes sont en surplomb, des supports seront sans doute nécessaires.</li>
<li><b>Pas de trous</b> (vis, aération) : volontairement absents, ils ne servent pas à l'essai.</li>
<li><b>Contrôle après impression :</b> mesurer au pied à coulisse le Ø extérieur de la paroi de chaque tambour et le Ø de chaque coupelle.</li></ul>
<div class="w"><b>Taille de plateau :</b> les coupelles B1 et B2 font Ø240 mm. Il faut un plateau d'au moins 245 × 245 mm. Sinon, merci de nous le dire avant d'imprimer, plutôt que de réduire l'échelle ou de couper la pièce.</div>
<div class="w"><b>Matière estimée :</b> environ 365 cm³ au total, soit environ 450 g de PLA à 100 % de remplissage.</div>
<h2>Vues en coupe</h2><div class="g">${cards}</div>
<div class="f">Fichiers STL binaires, unités mm, maillages fermés (vérifiés étanches). Contact : ______________________</div></html>`;
fs.writeFileSync(path.join(dir, 'fiche.html'), html);
