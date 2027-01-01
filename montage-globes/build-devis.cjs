// Dossier de demande de prix pour le métallier (FR/EN) : devis/montage-globes-RFQ.pdf
const fs = require('fs'), path = require('path'), G = require('./geometry.js'), D = require('./drawings.js'), GL = require('./globes.js').filter(g => g.D);
const P = G.P, here = __dirname, out = path.join(here, 'devis');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const N = GL.length;
const cnt = f => GL.filter(f).length;
const nD = d => cnt(g => G.drumFor(g.A) === d);
const nC170 = cnt(g => G.cupFor(g.D) === 170), nC205 = N - nC170;
const nBig = cnt(g => G.drumFor(g.A) === 155), nSmall = N - nBig;
// planches en mode devis : sans marques internes ni légende de statut
const clean = svg => svg.replace(/ \[(M|C|O|P|\?|=)\]/g, '')
  .replace('AVANT-PROJET — NE PAS FABRIQUER', 'DEMANDE DE PRIX — POUR CHIFFRAGE').replace('PRELIMINARY — NOT FOR PRODUCTION', 'REQUEST FOR QUOTATION')
  .replace(/<text[^>]*>[^<]*measured on original[^<]*<\/text>/, '');
const S = Object.fromEntries(D.allSheets().map(s => [s.key, clean(s.svg)]));
const t = P.disque.t.v, tc = P.dome.t.v, tg = P.tige;
// Débit : flans calculés par égalité de surface + 10 mm de détourage (à confirmer par le fabricant)
const blankDrum = (dD) => { const r = dD / 2, rl = G.lipD(dD) / 2, H = P.disque.H.v; const A = Math.PI * r * r + 2 * Math.PI * r * H + Math.PI * (rl * rl - r * r); return Math.ceil((2 * Math.sqrt(A / Math.PI) + 10) / 10) * 10; };
const blankCup = (R) => { const r = P.dome.D.v / 2, h = R - Math.sqrt(R * R - r * r); return Math.ceil((Math.sqrt(8 * R * h) + 10) / 10) * 10; };
const parts = [
 { ref: 'A1', fr: 'Tambour à lèvre Ø155, lèvre bombée R195', en: 'Drum Ø155 with domed lip R195', make: 1, proc: ['Embouti puis repoussé, une seule pièce, sans soudure. Perçage.', 'Deep-drawn then spun, one piece, no welding. Drilling.'], mat: `CuZn37, tôle ${String(t).replace('.', ',')} mm`, matEn: `CuZn37 brass sheet ${t} mm`, blank: `flan Ø${blankDrum(155)}`, blankEn: `blank disc Ø${blankDrum(155)}`, qs: 1, qt: nD(155), sheet: 'tambour-155-R195' },
 { ref: 'A2', fr: 'Tambour à lèvre Ø110, lèvre bombée R170', en: 'Drum Ø110 with domed lip R170', make: 1, proc: ['Idem A1, tambour Ø110, lèvre Ø150.', 'Same as A1, drum Ø110, lip Ø150.'], mat: `CuZn37, tôle ${String(t).replace('.', ',')} mm`, matEn: `CuZn37 brass sheet ${t} mm`, blank: `flan Ø${blankDrum(110)}`, blankEn: `blank disc Ø${blankDrum(110)}`, qs: 1, qt: nD(110), sheet: 'tambour-110-R170' },
 { ref: 'B1', fr: 'Coupelle Ø240, rayon intérieur R170,8', en: 'Cover dome Ø240, inner radius R170.8', make: 1, proc: ['Repoussée, bord droit. 1 trou central Ø14 + 6 trous Ø10 sur Ø80. Dessus brossé.', 'Spun, plain rim. 1 centre hole Ø14 + 6 holes Ø10 on Ø80 PCD. Brushed top.'], mat: `CuZn37, tôle ${String(tc).replace('.', ',')} mm`, matEn: `CuZn37 brass sheet ${tc} mm`, blank: `flan Ø${blankCup(171)}`, blankEn: `blank disc Ø${blankCup(171)}`, qs: 1, qt: nC170, sheet: 'coupelle-R171' },
 { ref: 'B2', fr: 'Coupelle Ø240, rayon intérieur R205,8', en: 'Cover dome Ø240, inner radius R205.8', make: 1, proc: ['Idem B1, rayon R205,8.', 'Same as B1, radius R205.8.'], mat: `CuZn37, tôle ${String(tc).replace('.', ',')} mm`, matEn: `CuZn37 brass sheet ${tc} mm`, blank: `flan Ø${blankCup(206)}`, blankEn: `blank disc Ø${blankCup(206)}`, qs: 1, qt: nC205, sheet: 'coupelle-R206' },
 { ref: 'C', fr: 'Tige creuse', en: 'Hollow stem', make: 1, proc: [`Tournée et alésée Ø${tg.bore.v}. M10 × 1 sur 10, M12 × 1,75 sur 65, Ø10 avec M10 × 1 sur 10 en tête.`, `Turned, bored Ø${tg.bore.v}. M10 × 1 × 10 long, M12 × 1.75 × 65 long, Ø10 with M10 × 1 × 10 at top.`], mat: 'CuZn39Pb3, rond Ø12', matEn: 'CuZn39Pb3 brass round bar Ø12', blank: `débit ${tg.L.v + 5} mm`, blankEn: `cut length ${tg.L.v + 5} mm`, qs: 1, qt: N, sheet: 'tige' },
 { ref: 'D', fr: 'Insert à sertir M4, Ø8 × 5', en: 'Crimp insert M4, Ø8 × 5', make: 0, proc: ['Serti dans la paroi du tambour, côté intérieur.', 'Crimped into the drum wall, inside.'], mat: 'laiton', matEn: 'brass', blank: '', blankEn: '', qs: 4, qt: 4 * N, sheet: 'visserie' },
 { ref: 'E1', fr: 'Vis à tête moletée M4 × 55, tête Ø6 × 8, bout conique', en: 'Knurled thumb screw M4 × 55, head Ø6 × 8, cone point', make: 0, proc: ['Pour tambour A1.', 'For drum A1.'], mat: 'laiton', matEn: 'brass', blank: '', blankEn: '', qs: 4, qt: 4 * nBig, sheet: 'visserie' },
 { ref: 'E2', fr: 'Vis à tête moletée M4 × 35, tête Ø6 × 8, bout conique', en: 'Knurled thumb screw M4 × 35, head Ø6 × 8, cone point', make: 0, proc: ['Pour tambour A2.', 'For drum A2.'], mat: 'laiton', matEn: 'brass', blank: '', blankEn: '', qs: 4, qt: 4 * nSmall, sheet: 'visserie' },
 { ref: 'F', fr: 'Écrou rond moleté M12, Ø18 × 10, face conique', en: 'Round knurled nut M12, Ø18 × 10, chamfered face', make: 0, proc: ['Serre la coupelle.', 'Clamps the cover dome.'], mat: 'laiton', matEn: 'brass', blank: '', blankEn: '', qs: 1, qt: N, sheet: 'visserie' },
 { ref: 'G', fr: 'Écrou hexagonal mince M12, clé de 18, ép. 3', en: 'Thin hex nut M12, 18 A/F, 3 thick', make: 0, proc: ['Un dessus, un dessous du fond du tambour.', 'One above, one below the drum bottom.'], mat: 'laiton', matEn: 'brass', blank: '', blankEn: '', qs: 2, qt: 2 * N, sheet: 'visserie' },
 { ref: 'H', fr: 'Douille E27 métal, Ø45 × 102, entrée M10 × 1', en: 'E27 metal lamp holder, Ø45 × 102, M10 × 1 entry', make: 0, proc: ['Vissée sur le bout M10 × 1 de la tige. Prix aussi pour une douille avec borne de terre.', 'Screwed onto the M10 × 1 end of the stem. Please also quote a lamp holder with earth terminal.'], mat: 'métal', matEn: 'metal', blank: '', blankEn: '', qs: 1, qt: N, sheet: 'douille' },
 { ref: 'J', fr: 'Anneau Ø80, jonc Ø8, noix Ø20 × 15 M10 × 1, 5 crans', en: 'Loop Ø80, wire Ø8, nut Ø20 × 15 M10 × 1, 5 notches', make: 0, proc: ['Vissé en haut de la tige. Noix percée pour le câble.', 'Screwed on top of the stem. Nut drilled for the cable.'], mat: 'laiton', matEn: 'brass', blank: '', blankEn: '', qs: 1, qt: N, sheet: 'anneau' },
 { ref: 'K', fr: 'Rosace Ø120 × 100, tube Ø13 × 145 fileté 10 mm en bout, bague Ø17 × 7 avec vis pointeau M3', en: 'Canopy Ø120 × 100, tube Ø13 × 145 threaded 10 mm at end, collar Ø17 × 7 with M3 set screw', make: 0, proc: ['Modèle de rosace à choisir dans votre catalogue.', 'Canopy model to be chosen from your catalogue.'], mat: 'laiton', matEn: 'brass', blank: '', blankEn: '', qs: 1, qt: N, sheet: 'rosace' },
 { ref: 'L', fr: 'Filin acier Ø1,5, boucle sertie et crochet', en: 'Steel wire rope Ø1.5, crimped loop and hook', make: 0, proc: ['Longueur standard 1000 mm.', 'Standard length 1000 mm.'], mat: 'acier', matEn: 'steel', blank: '', blankEn: '', qs: 1, qt: N, sheet: 'rosace' },
 { ref: 'M', fr: 'Bague de terre métallique M10 × 1, avec cosse', en: 'Metal earth ring M10 × 1, with terminal', make: 0, proc: ['Entre l’écrou G et la douille H. Inutile si la douille a une borne de terre.', 'Between nut G and lamp holder H. Not needed if the lamp holder has an earth terminal.'], mat: 'laiton', matEn: 'brass', blank: '', blankEn: '', qs: 1, qt: N, sheet: 'douille' },
];
const sheetPage = {}; let pg = 4;
const order = ['ensemble-350', 'ensemble-350-petite', 'ensemble-400', 'ensemble-450', 'tambour-155-R195', 'tambour-110-R170', 'coupelle-R171', 'coupelle-R206', 'tige', 'visserie', 'douille', 'anneau', 'rosace'];
for (const k of order) sheetPage[k] = pg++;
const sheetTitle = {
 'ensemble-350': ['Ensemble : globe Ø350, tambour A1, coupelle B1', 'Assembly: Ø350 globe, drum A1, dome B1'],
 'ensemble-350-petite': ['Ensemble : globe Ø350 petite ouverture, tambour A2, coupelle B1', 'Assembly: Ø350 globe small opening, drum A2, dome B1'],
 'ensemble-400': ['Ensemble : globe Ø400, tambour A1, coupelle B2', 'Assembly: Ø400 globe, drum A1, dome B2'],
 'ensemble-450': ['Ensemble : globe Ø450, tambour A1, coupelle B2', 'Assembly: Ø450 globe, drum A1, dome B2'],
};
for (const p of parts) if (!sheetTitle[p.sheet]) sheetTitle[p.sheet] = [p.ref + ' — ' + p.fr, p.en];
sheetTitle.visserie = ['D, E1, E2, F, G — Visserie', 'Fasteners']; sheetTitle.rosace = ['K, L — Rosace, tube, bague et filin', 'Canopy, tube, collar and wire rope'];
const today = '17/12/2026';
const row = p => `<tr><td class="ref">${p.ref}</td><td><b>${esc(p.fr)}</b><br><i>${esc(p.en)}</i></td><td>${esc(p.proc[0])}<br><i>${esc(p.proc[1])}</i></td><td>${esc(p.mat)}<br><i>${esc(p.matEn)}</i></td><td>${esc(p.blank)}${p.blank ? '<br>' : ''}<i>${esc(p.blankEn)}</i></td><td class="n">${p.qs}</td><td class="n"><b>${p.qt}</b></td><td class="n">${sheetPage[p.sheet]}</td></tr>`;
const html = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Montage laiton — demande de prix / Brass fitting — RFQ</title><style>
@page{size:A4;margin:12mm 12mm 14mm}
*{box-sizing:border-box}body{margin:0;font:10pt/1.4 Helvetica,Arial,sans-serif;color:#1d1d1b}
.pg{page-break-after:always;position:relative;height:270mm;overflow:hidden}.pg:last-child{page-break-after:auto}
h1{font-size:24pt;line-height:1.1;margin:0 0 2mm}h1 i,h2 i{font-weight:400;color:#6b5a3a}
h2{font-size:15pt;margin:0 0 3mm;border-bottom:2pt solid #b8862b;padding-bottom:1.5mm}
h3{font-size:11pt;margin:4mm 0 1.5mm}
.band{background:#b8862b;color:#fff;padding:7mm 7mm 5mm;margin:0 0 5mm}
.band p{margin:0;font-size:11pt}
.two{display:grid;grid-template-columns:1fr 1fr;gap:6mm}
.two>div{border-top:1pt solid #ccc;padding-top:2mm}
ol,ul{margin:0;padding-left:5mm}li{margin-bottom:1.2mm}
.en{color:#555;font-style:italic}
table{width:100%;border-collapse:collapse;font-size:7pt;line-height:1.2}th{background:#1d1d1b;color:#fff;text-align:left;padding:1.2mm;font-weight:700}
td{border-bottom:.6pt solid #ccc;padding:.7mm 1.1mm;vertical-align:top}td i{color:#666}
td.ref{font-weight:700;font-size:10pt;color:#8a6a2c}td.n{text-align:center}
tr.sep td{background:#f2ece0;font-weight:700;font-size:9pt}
.cover{display:grid;grid-template-columns:1.25fr 1fr;gap:6mm}
.cover svg{width:100%;height:auto;max-height:150mm}
.kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm;margin:3mm 0}
.kpi div{background:#f2ece0;padding:2.5mm}.kpi b{display:block;font-size:17pt;color:#8a6a2c}
.sheet{display:flex;flex-direction:column;height:262mm}
.sheet .hd{display:flex;justify-content:space-between;align-items:baseline;border-bottom:2pt solid #b8862b;padding-bottom:1.5mm;margin-bottom:3mm}
.sheet .hd b{font-size:13pt}.sheet .hd span{color:#666}
.sheet .bd{flex:1;display:flex;align-items:center;justify-content:center;min-height:0}
.sheet .bd svg{max-width:100%;max-height:240mm;width:auto;height:100%}
.foot{position:absolute;bottom:0;left:0;right:0;font-size:7.5pt;color:#888;display:flex;justify-content:space-between}
</style></head><body>

<section class="pg">
<div class="band"><h1>Montage laiton pour suspensions à globe de verre<br><i style="color:#fff3d6">Brass fitting for glass globe pendant lamps</i></h1>
<p>Demande de prix · Request for quotation — ${today}</p></div>
<div class="cover"><div>
<div class="kpi"><div><b>${N}</b>ensembles complets<br><span class="en">complete sets</span></div><div><b>${parts.filter(p => p.make).length}</b>pièces sur mesure<br><span class="en">custom parts</span></div><div><b>${parts.filter(p => !p.make).length}</b>pièces standard<br><span class="en">standard parts</span></div></div>
<h3>Le produit · <span class="en">The product</span></h3>
<p>Un tambour en laiton entre dans l’ouverture d’un globe en verre soufflé. Sa lèvre bombée s’appuie sur le verre, et 4 vis moletées horizontales, serrées à la main de l’intérieur, viennent sous le bord du verre. Une coupelle bombée recouvre l’ensemble. Une tige creuse porte la douille, le tambour, la coupelle et l’anneau de suspension. Le luminaire est suspendu par un filin et une rosace.</p>
<p class="en">A brass drum fits into the opening of a hand-blown glass globe. Its domed lip rests on the glass, and 4 horizontal knurled screws, hand-tightened from inside, bear under the glass rim. A domed cover sits over it. A hollow stem carries the lamp holder, the drum, the cover and the hanging loop. The lamp hangs from a wire rope through a canopy.</p>
<h3>Ce que nous demandons · <span class="en">What we ask</span></h3>
<ul><li>Prix unitaire par référence, pour les quantités de la liste, et aussi pour 60 et 100 ensembles. <span class="en">Unit price per item, for the listed quantities, and also for 60 and 100 sets.</span></li>
<li>Coût d’outillage éventuel (formes de repoussage). <span class="en">Any tooling cost (spinning chucks).</span></li>
<li>Pas d’échantillon. Photos des premières pièces de chaque référence, avec les cotes principales mesurées, avant de lancer la série. <span class="en">No samples. Photos of the first-off parts of each reference, with the main dimensions measured, before running the full batch.</span></li>
<li>Délai et frais d’expédition. <span class="en">Lead time and shipping cost.</span></li></ul>
</div><div>${S['ensemble-400']}</div></div>
<div class="foot"><span>Montage laiton · Brass fitting — RFQ</span><span>1</span></div>
</section>

<section class="pg">
<h2>Instructions générales · <i>General instructions</i></h2>
<div class="two">
<div><h3>Français</h3><ol>
<li><b>Matière :</b> laiton CuZn37 pour les pièces en tôle, laiton de décolletage pour la tige.</li>
<li><b>Épaisseurs :</b> tambours en tôle de 0,8 mm, coupelles en tôle de 1,0 mm.</li>
<li><b>Tambours (A1, A2) :</b> le tambour et sa lèvre bombée forment une seule pièce, emboutie puis repoussée, sans soudure. 4 inserts M4 sertis dans la paroi, côté intérieur, à 90°. Fond percé de 12 trous d’aération et d’un trou central pour la tige.</li>
<li><b>Coupelles (B1, B2) :</b> repoussées, bord droit, dessus brossé. Trou central Ø14 et 6 trous Ø10 sur un cercle Ø80.</li>
<li><b>Filetages :</b> M4 × 0,7 et M12 × 1,75 (ISO pas standard) ; M10 × 1 (pas luminaire) aux deux bouts de la tige, pour la douille, la bague de terre et la noix.</li>
<li><b>Finition :</b> laiton brossé pour toutes les pièces visibles. Vernis incolore en option : merci de le chiffrer à part.</li>
<li><b>Pièces standard (D à M) :</b> même laiton et même finition que les pièces sur mesure.</li>
<li><b>Dessins :</b> cotes en mm, projection européenne (1er dièdre). Les flans de la liste de débit sont calculés : à adapter à votre procédé.</li>
<li><b>Emballage :</b> chaque ensemble dans un sachet, les coupelles protégées contre les rayures.</li>
</ol></div>
<div><h3 class="en">English</h3><ol class="en">
<li><b>Material:</b> CuZn37 brass for sheet parts, free-cutting brass for the stem.</li>
<li><b>Thickness:</b> drums in 0.8 mm sheet, cover domes in 1.0 mm sheet.</li>
<li><b>Drums (A1, A2):</b> drum and domed lip are one single part, deep-drawn then spun, no welding. 4 M4 inserts crimped into the wall, on the inside, at 90°. Bottom drilled with 12 vent holes and a centre hole for the stem.</li>
<li><b>Cover domes (B1, B2):</b> spun, plain rim, brushed top. Centre hole Ø14 and 6 holes Ø10 on a Ø80 pitch circle.</li>
<li><b>Threads:</b> M4 × 0.7 and M12 × 1.75 (ISO coarse); M10 × 1 (lighting thread) at both stem ends, for the lamp holder, the earth ring and the loop nut.</li>
<li><b>Finish:</b> brushed brass on all visible parts. Clear lacquer as an option: please quote separately.</li>
<li><b>Standard parts (D to M):</b> same brass and same finish as the custom parts.</li>
<li><b>Drawings:</b> dimensions in mm, first-angle projection. Blank sizes in the cut list are calculated: adapt them to your process.</li>
<li><b>Packing:</b> each set in a bag, cover domes protected against scratches.</li>
</ol></div></div>
<h3 style="margin-top:6mm">Montage, de bas en haut · <span class="en">Assembly, bottom to top</span></h3>
<p>Douille H vissée sur le bout M10 × 1 de la tige C → bague de terre M → écrou G → fond du tambour A → écrou G → coupelle B → écrou moleté F → anneau J vissé en haut de la tige → filin L → rosace K au plafond. Le câble électrique passe dans la noix de l’anneau et dans la tige creuse.</p>
<p class="en">Lamp holder H screwed onto the M10 × 1 end of stem C → earth ring M → nut G → drum bottom A → nut G → cover dome B → knurled nut F → loop J screwed on top of the stem → wire rope L → canopy K at the ceiling. The power cable runs through the loop nut and the hollow stem.</p>
<div class="foot"><span>Montage laiton · Brass fitting — RFQ</span><span>2</span></div>
</section>

<section class="pg">
<h2>Liste de débit et quantités · <i>Cut list and quantities</i></h2>
<table><thead><tr><th>Réf.</th><th>Pièce · <i>Part</i></th><th>Fabrication · <i>Process</i></th><th>Matière · <i>Material</i></th><th>Débit · <i>Blank</i></th><th>Qté / ens.<br><i>Qty / set</i></th><th>Qté totale<br><i>Total qty</i></th><th>Page</th></tr></thead><tbody>
<tr class="sep"><td colspan="8">Pièces sur mesure · <i>Custom parts</i></td></tr>
${parts.filter(p => p.make).map(row).join('')}
<tr class="sep"><td colspan="8">Pièces standard, même finition · <i>Standard parts, same finish</i></td></tr>
${parts.filter(p => !p.make).map(row).join('')}
</tbody></table>
<p style="margin-top:3mm">Quantités pour ${N} ensembles complets. <span class="en">Quantities for ${N} complete sets.</span></p>
<div class="foot"><span>Montage laiton · Brass fitting — RFQ</span><span>3</span></div>
</section>

${order.map(k => `<section class="pg sheet"><div class="hd"><div><b>${esc(sheetTitle[k][0])}</b><br><span>${esc(sheetTitle[k][1])}</span></div><span>Page ${sheetPage[k]}</span></div><div class="bd">${S[k]}</div><div class="foot"><span>Montage laiton · Brass fitting — RFQ</span><span>${sheetPage[k]}</span></div></section>`).join('\n')}
</body></html>`;
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'montage-globes-RFQ.html'), html);
// Plans des pièces à fabriquer seules (pour le métallier)
{ const mk = parts.filter(p => p.make), keys = [...new Set(mk.map(p => p.sheet))], n = keys.length + 1;
  const head = html.slice(0, html.indexOf('</head>') + 7).replace(/<title>[^<]*<\/title>/, '<title>Plans des pièces à fabriquer / Drawings of custom parts</title>');
  const idx = `<section class="pg"><div class="band"><h1>Plans des pièces à fabriquer</h1><h1 class="en">Drawings of the custom parts</h1><p>Montage laiton pour suspensions à globe de verre · Brass fitting for glass globe pendant lamps — ${N} ensembles / sets</p></div>
<table><tr><th>Réf.</th><th>Pièce · <i>Part</i></th><th>Matière · <i>Material</i></th><th>Débit · <i>Blank</i></th><th>Qté · <i>Qty</i></th><th>Plan · <i>Sheet</i></th></tr>
${mk.map(p => `<tr><td class="ref">${p.ref}</td><td><b>${esc(p.fr)}</b><br><i>${esc(p.en)}</i></td><td>${esc(p.mat)}<br><i>${esc(p.matEn)}</i></td><td>${esc(p.blank)}<br><i>${esc(p.blankEn)}</i></td><td class="n"><b>${p.qt}</b></td><td class="n">${keys.indexOf(p.sheet) + 2}</td></tr>`).join('')}</table>
<p style="margin-top:5mm">Cotes en mm, projection européenne (1er dièdre). Finition laiton brossé. <i>Dimensions in mm, first-angle projection. Brushed brass finish.</i></p>
<div class="foot"><span>Montage laiton · Plans des pièces à fabriquer</span><span>1 / ${n}</span></div></section>`;
  const sh = keys.map((k, i) => `<section class="pg sheet"><div class="hd"><div><b>${esc(sheetTitle[k][0])}</b><br><span>${esc(sheetTitle[k][1])}</span></div><span>Plan ${i + 2} / ${n}</span></div><div class="bd">${S[k]}</div><div class="foot"><span>Montage laiton · Plans des pièces à fabriquer</span><span>${i + 2} / ${n}</span></div></section>`).join('\n');
  fs.writeFileSync(path.join(out, 'plans-pieces.html'), head + '<body>' + idx + sh + '</body></html>'); }
console.log('parts', parts.map(p => p.ref + ':' + p.qt + (p.blank ? ' ' + p.blank : '')).join(' | '));
