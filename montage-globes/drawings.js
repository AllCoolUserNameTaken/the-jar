/* Planches techniques SVG (projection ISO-E / 1er dièdre). Dépend de geometry.js (G). */
(function (root) {
  const G = root.G || (typeof require !== 'undefined' ? require('./geometry.js') : null);
  const GL = (root.GLOBES || (typeof require !== 'undefined' ? require('./globes.js') : [])).filter(g => g.D);
  const { P } = G;
  const TAG = { C: '[C]', P: '[P]', Q: '[?]', K: '[=]' };
  const f1 = x => (Math.round(x * 10) / 10).toString().replace('.', ',');
  const lab = (txt, s) => txt + ' ' + TAG[s];
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  /* ---------- primitives (coordonnées vue : u à droite, v vers le haut) ---------- */
  const mirror = pts => pts.map(p => [p[0], p[1]]).concat(pts.slice().reverse().map(p => [-p[0], p[1]]));
  const half = (pts, sgn) => pts.map(p => [sgn * p[0], p[1]]);
  const rect = (u0, v0, u1, v1, cls) => ({ t: 'poly', pts: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], cls });
  const circ = (u, v, r, cls) => ({ t: 'circle', c: [u, v], r, cls });
  const line = (a, b, cls) => ({ t: 'line', a, b, cls });
  const hexPts = (u, v, s, rot) => { const R = s / Math.sqrt(3), o = []; for (let i = 0; i < 6; i++) { const a = rot + i * Math.PI / 3; o.push([u + R * Math.cos(a), v + R * Math.sin(a)]); } return o; };
  const dim = (a, b, off, label, o) => Object.assign({ t: 'dim', a, b, off, label }, o || {});
  const note = (u, v, text, o) => Object.assign({ t: 'note', u, v, text }, o || {});

  function bbox(shapes) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const add = (x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); };
    for (const s of shapes) {
      if (s.t === 'poly') s.pts.forEach(p => add(p[0], p[1]));
      else if (s.t === 'circle') { add(s.c[0] - s.r, s.c[1] - s.r); add(s.c[0] + s.r, s.c[1] + s.r); }
      else if (s.t === 'line') { add(s.a[0], s.a[1]); add(s.b[0], s.b[1]); }
    }
    return { x0, y0, x1, y1 };
  }

  /* ---------- rendu d'une planche ---------- */
  function sheet(o) {
    // o: {id, title, titleEn, views:[{name,nameEn,shapes,dims,notes}], info:[[k,v]...], legend}
    const views = o.views.map(v => Object.assign({}, v, { bb: bbox(v.shapes) }));
    const ext = Math.max.apply(null, views.map(v => Math.max(v.bb.x1 - v.bb.x0, v.bb.y1 - v.bb.y0)));
    const fs = Math.max(2.2, ext / 38), pad = fs * 7;
    // placement ISO-E : face (0) en haut à gauche, côté (1) à droite, dessus (2) dessous, extra (3) à droite du dessus
    const W = v => v.bb.x1 - v.bb.x0 + 2 * pad, H = v => v.bb.y1 - v.bb.y0 + 2 * pad;
    const col0 = Math.max(W(views[0]), views[2] ? W(views[2]) : 0);
    const col1 = Math.max(views[1] ? W(views[1]) : 0, views[3] ? W(views[3]) : 0);
    const row0 = Math.max(H(views[0]), views[1] ? H(views[1]) : 0);
    const row1 = Math.max(views[2] ? H(views[2]) : 0, views[3] ? H(views[3]) : 0);
    const top = fs * 4.5, cells = [[0, top], [col0, top], [0, top + row0], [col0, top + row0]];
    const totalW = col0 + col1, infoH = fs * 2.0 * (Math.ceil(o.info.length / 2) + 3.5), totalH = top + row0 + row1 + infoH;
    let svg = '';
    const T = (x, y, s, a, cls, extra) => `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="${(s).toFixed(2)}" text-anchor="${a || 'start'}" class="${cls || ''}" ${extra || ''}>${esc(s === undefined ? '' : '')}</text>`;
    const text = (x, y, size, str, anchor, cls, rot) => `<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" font-size="${size.toFixed(2)}" text-anchor="${anchor || 'start'}" class="${cls || 'tx'}"${rot ? ` transform="rotate(${rot} ${x.toFixed(2)} ${y.toFixed(2)})"` : ''}>${esc(str)}</text>`;
    void T;
    const tsz = Math.min(1.35, (totalW * 0.66) / (o.title.length * 0.56 * fs)); svg += text(fs, fs * 1.6, fs * tsz, o.title, 'start', 'tt');
    svg += text(fs, fs * 3.1, fs * 0.95, o.titleEn, 'start', 'en');
    svg += text(totalW - fs, fs * 1.6, fs * 0.9, 'AVANT-PROJET — NE PAS FABRIQUER', 'end', 'warn');
    svg += text(totalW - fs, fs * 3.1, fs * 0.8, 'PRELIMINARY — NOT FOR PRODUCTION', 'end', 'warn');
    views.forEach((v, i) => {
      const [cx, cy] = cells[i], ox = cx + pad - v.bb.x0, oy = cy + pad + v.bb.y1;
      const X = u => ox + u, Y = w => oy - w;
      let g = '';
      g += text(cx + pad * 0.3, cy + fs * 1.3, fs * 0.95, v.name, 'start', 'vn');
      g += text(cx + pad * 0.3, cy + fs * 2.4, fs * 0.75, v.nameEn, 'start', 'en');
      for (const s of v.shapes) {
        if (s.t === 'poly') g += `<polygon points="${s.pts.map(p => X(p[0]).toFixed(2) + ',' + Y(p[1]).toFixed(2)).join(' ')}" class="${s.cls || 'brass'}"/>`;
        else if (s.t === 'circle') g += `<circle cx="${X(s.c[0]).toFixed(2)}" cy="${Y(s.c[1]).toFixed(2)}" r="${s.r.toFixed(2)}" class="${s.cls || 'brass'}"/>`;
        else if (s.t === 'line') g += `<line x1="${X(s.a[0]).toFixed(2)}" y1="${Y(s.a[1]).toFixed(2)}" x2="${X(s.b[0]).toFixed(2)}" y2="${Y(s.b[1]).toFixed(2)}" class="${s.cls || 'thin'}"/>`;
      }
      for (const d of (v.dims || [])) {
        if (d.t === 'note') { g += text(X(d.u), Y(d.v), fs * (d.size || 0.8), d.text, d.anchor || 'start', d.cls || 'nt'); continue; }
        const [ax, ay] = d.a, [bx, by] = d.b, dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
        const nx = -dy / L, ny = dx / L, k = d.off;
        const A = [ax + nx * k, ay + ny * k], B = [bx + nx * k, by + ny * k];
        g += `<line x1="${X(ax).toFixed(2)}" y1="${Y(ay).toFixed(2)}" x2="${X(A[0] + nx * fs * 0.4 * Math.sign(k || 1)).toFixed(2)}" y2="${Y(A[1] + ny * fs * 0.4 * Math.sign(k || 1)).toFixed(2)}" class="ext"/>`;
        g += `<line x1="${X(bx).toFixed(2)}" y1="${Y(by).toFixed(2)}" x2="${X(B[0] + nx * fs * 0.4 * Math.sign(k || 1)).toFixed(2)}" y2="${Y(B[1] + ny * fs * 0.4 * Math.sign(k || 1)).toFixed(2)}" class="ext"/>`;
        g += `<line x1="${X(A[0]).toFixed(2)}" y1="${Y(A[1]).toFixed(2)}" x2="${X(B[0]).toFixed(2)}" y2="${Y(B[1]).toFixed(2)}" class="dim" marker-start="url(#ar)" marker-end="url(#ar)"/>`;
        const mx = (A[0] + B[0]) / 2 + nx * fs * 0.45, my = (A[1] + B[1]) / 2 + ny * fs * 0.45;
        let ang = -Math.atan2(dy, dx) * 180 / Math.PI; if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
        g += text(X(mx), Y(my), fs * 0.82, d.label, 'middle', 'dl', ang);
      }
      svg += `<g>${g}</g>`;
    });
    // cartouche
    const iy = top + row0 + row1 + fs * 0.6;
    svg += `<line x1="0" y1="${iy.toFixed(2)}" x2="${totalW.toFixed(2)}" y2="${iy.toFixed(2)}" class="frame"/>`;
    o.info.forEach((kv, i) => {
      const x = (i % 2) * totalW / 2 + fs, y = iy + fs * 1.7 + Math.floor(i / 2) * fs * 2.0;
      svg += text(x, y, fs * 0.8, kv[0] + ' : ' + kv[1], 'start', 'tx');
    });
    const ly = iy + fs * 1.7 + Math.ceil(o.info.length / 2) * fs * 2.0;
    svg += text(fs, ly, fs * 0.72, '[C] croquis 15/12, à confirmer / from sketch, to confirm   [P] proposition, à valider / proposal   [?] inconnu, à mesurer sur l’original / unknown, measure original   [=] calculé / calculated', 'start', 'nt');
    svg += text(fs, ly + fs * 1.5, fs * 0.72, 'Cotes en mm, sans échelle — Dimensions in mm, not to scale. Projection ISO-E (1er dièdre / first angle). Laiton brossé / brushed brass.', 'start', 'nt');
    const sw = Math.max(0.25, fs * 0.09);
    const style = `<style>
      .tx,.tt,.vn,.dl,.nt,.en,.warn{font-family:Helvetica,Arial,sans-serif;fill:#1d1d1b}
      .tt{font-weight:700}.vn{font-weight:700}.en{fill:#6b6b66;font-style:italic}.warn{fill:#c2362b;font-weight:700}
      .dl{fill:#0f4c81}.nt{fill:#4a4a46}
      .brass{fill:#d9bf86;stroke:#5a4520;stroke-width:${sw}}
      .brass2{fill:#c4a464;stroke:#5a4520;stroke-width:${sw}}
      .cut{fill:url(#hatch);stroke:#3a2c12;stroke-width:${sw * 1.4}}
      .glass{fill:rgba(140,190,200,.18);stroke:#3f6f78;stroke-width:${sw}}
      .glasscut{fill:url(#hatchg);stroke:#3f6f78;stroke-width:${sw * 1.2}}
      .hidden{fill:none;stroke:#5a4520;stroke-width:${sw * 0.8};stroke-dasharray:${fs * 0.5} ${fs * 0.3}}
      .axis{fill:none;stroke:#7a7a72;stroke-width:${sw * 0.7};stroke-dasharray:${fs * 1.4} ${fs * 0.35} ${fs * 0.25} ${fs * 0.35}}
      .thin{stroke:#5a4520;stroke-width:${sw * 0.8};fill:none}
      .outline{fill:none;stroke:#5a4520;stroke-width:${sw}}
      .gap{fill:none;stroke:#c2362b;stroke-width:${sw * 1.6}}
      .dim{stroke:#0f4c81;stroke-width:${sw * 0.7}}.ext{stroke:#0f4c81;stroke-width:${sw * 0.5};opacity:.6}
      .frame{stroke:#1d1d1b;stroke-width:${sw}}
    </style>
    <defs>
      <marker id="ar" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="${(fs * 0.6 / (sw * 0.7)).toFixed(1)}" markerHeight="${(fs * 0.6 / (sw * 0.7)).toFixed(1)}" orient="auto-start-reverse" markerUnits="strokeWidth"><path d="M0,1 L10,5 L0,9 z" fill="#0f4c81"/></marker>
      <pattern id="hatch" width="${fs * 0.6}" height="${fs * 0.6}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="${fs * 0.6}" height="${fs * 0.6}" fill="#d9bf86"/><line x1="0" y1="0" x2="0" y2="${fs * 0.6}" stroke="#5a4520" stroke-width="${sw * 0.7}"/></pattern>
      <pattern id="hatchg" width="${fs * 0.9}" height="${fs * 0.9}" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="${fs * 0.9}" height="${fs * 0.9}" fill="#d6e8ec"/><line x1="0" y1="0" x2="0" y2="${fs * 0.9}" stroke="#3f6f78" stroke-width="${sw * 0.5}"/></pattern>
    </defs>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW.toFixed(1)} ${(totalH + fs * 1.2).toFixed(1)}" id="${o.id}" role="img" aria-label="${esc(o.title)}">${style}<rect width="100%" height="100%" fill="#fff"/>${svg}</svg>`;
  }

  /* ---------- helpers pièces de révolution ---------- */
  const axisV = (v0, v1) => line([0, v0 - 4], [0, v1 + 4], 'axis');
  const axisH = (u0, u1) => line([u0 - 4, 0], [u1 + 4, 0], 'axis');
  function latheViews(pts, cls) {
    const ys = pts.map(p => p[1]), v0 = Math.min.apply(null, ys), v1 = Math.max.apply(null, ys);
    const front = [{ t: 'poly', pts: half(pts, 1), cls }, { t: 'poly', pts: half(pts, -1), cls }, axisV(v0, v1)];
    const side = [{ t: 'poly', pts: half(pts, 1), cls: 'cut' }, { t: 'poly', pts: half(pts, -1), cls: 'cut' }, axisV(v0, v1)];
    return { front, side, v0, v1 };
  }
  const shiftPts = (pts, dz) => pts.map(p => [p[0], p[1] + dz]);

  /* ---------- planches pièces ---------- */
  function coupelleSheet(R, forTxt, A) {
    A = A || P.opening.v; const Dg = 2 * R;
    const ft = G.fit(Dg, A, R), pts = G.coupelleProfile(ft), zmin = Math.min.apply(null, pts.map(p => p[1]));
    const pr = shiftPts(pts, -zmin), t = P.coupelle.t.v, r1 = P.coupelle.D.v / 2, r0 = P.coupelle.hole.v / 2;
    const h = Math.max.apply(null, pr.map(p => p[1]));
    const lv = latheViews(pr, 'brass');
    const frontDims = [
      dim([-r1, 0], [r1, 0], -h * 0.45, lab('Ø' + P.coupelle.D.v, 'C')),
      dim([r1, 0], [r1, h], -18, lab('H ' + f1(h), 'K')),
      dim([-r0, h], [r0, h], 14, lab('Ø' + f1(P.coupelle.hole.v) + ' (M10)', 'P')),
      note(-r1, h + 40, lab('R bombage intérieur / inner dome radius R' + f1(R), 'P') + ' — ' + forTxt, { size: 0.8 }),
      note(-r1, h + 31, lab('Épaisseur / thickness ' + f1(t), 'P') + ' — flèche / sag ' + f1(ft.fleche) + ' [=]', { size: 0.8 })
    ];
    const top = [circ(0, 0, r1, 'brass'), circ(0, 0, r1 - 10, 'hidden'), circ(0, 0, r0, 'outline'), axisH(-r1, r1), line([0, -r1 - 4], [0, r1 + 4], 'axis')];
    const topDims = [dim([-r1, 0], [r1, 0], -r1 - 10, lab('Ø' + P.coupelle.D.v, 'C')), note(-(r1 - 10) * 0.7, -(r1 - 10) * 0.75, 'zone d’appui verre / glass contact zone (Ø' + A + '–' + P.coupelle.D.v + ')', { size: 0.7 })];
    return sheet({
      id: 'coupelle-R' + R, title: 'Coupelle bombée R' + f1(R) + ' (' + forTxt + ') — À FABRIQUER',
      titleEn: 'Domed cup, inner radius R' + f1(R) + ' — TO BE MANUFACTURED (spinning / repoussage)',
      views: [
        { name: 'Vue de face', nameEn: 'Front view', shapes: lv.front, dims: frontDims },
        { name: 'Vue de côté — coupe A-A', nameEn: 'Side view — section A-A', shapes: lv.side, dims: [dim([r1 - 1, h * 0.1], [r1 - 1 + t, h * 0.1], 8, lab('t ' + f1(t), 'P'))] },
        { name: 'Vue de dessus', nameEn: 'Top view', shapes: top, dims: topDims }
      ],
      info: [['Matière / material', 'laiton / brass CuZn37 [P]'], ['Finition / finish', 'brossé, vernis optionnel / brushed, optional lacquer'],
        ['Procédé / process', 'repoussage ou emboutissage / spinning or deep drawing [P]'], ['Qté par montage / qty', '1'],
        ['Ouvertures couvertes / openings', 'Ø113 à Ø185 (cahier) — appui ≥ 7,5 mm'], ['Joint verre / glass gasket', 'aucun / none']]
    });
  }

  function disqueSheet(nS, dD) {
    nS = nS || P.disque.nScrews.v; dD = dD || P.disque.D.v;
    const small = dD < 140, fam = GL.filter(g => (g.A < 140) === small), VL = G.screwL(dD);
    const reachs = fam.map(g => G.screwReach(g.D, g.A, dD)), ops = fam.map(g => g.A);
    const d = P.disque, v = P.vis, rD = dD / 2, t = d.t.v, H = d.H.v, r0 = d.hole.v / 2, bs = d.boss, zs = v.z.v - (d.zTop.v - H), vt = d.vent;
    const prof = [[r0, 0], [rD, 0], [rD, H], [rD - t, H], [rD - t, t], [r0, t]];
    const bossR = (sg, cls) => rect(sg * (rD - t - bs.e), zs - bs.h / 2, sg * (rD - t), zs + bs.h / 2, cls);
    const front = [{ t: 'poly', pts: half(prof, 1), cls: 'brass' }, { t: 'poly', pts: half(prof, -1), cls: 'brass' },
      rect(-rD, 0, rD, H, 'outline'), circ(0, zs, 2.75, 'outline'), line([-rD - 6, zs], [rD + 6, zs], 'axis'), axisV(0, H)];
    const side = [{ t: 'poly', pts: half(prof, 1), cls: 'cut' }, { t: 'poly', pts: half(prof, -1), cls: 'cut' }, bossR(1, 'brass2'), bossR(-1, 'brass2'),
      line([-rD - 6, zs], [rD + 6, zs], 'axis'), axisV(0, H)];
    const vr = rD * 0.62; const top = [circ(0, 0, rD, 'brass'), circ(0, 0, rD - t, 'outline'), circ(0, 0, r0, 'outline'), circ(0, 0, vr, 'axis'), axisH(-rD, rD), line([0, -rD - 4], [0, rD + 4], 'axis')];
    for (let k = 0; k < vt.n; k++) { const a = (k + 0.5) * 2 * Math.PI / vt.n; top.push(circ(vr * Math.cos(a), vr * Math.sin(a), vt.d / 2, 'outline')); }
    for (let k = 0; k < nS; k++) {
      const a = k * 2 * Math.PI / nS, c = Math.cos(a), sn = Math.sin(a), q = (r, u) => [r * c - u * sn, r * sn + u * c];
      top.push({ t: 'poly', pts: [q(rD - t - bs.e, -bs.w / 2), q(rD - t, -bs.w / 2), q(rD - t, bs.w / 2), q(rD - t - bs.e, bs.w / 2)], cls: 'brass2' });
      top.push(line(q(rD - t - bs.e - 12, 0), q(rD + 8, 0), 'axis'));
    }
    const sub = nS === 4 ? '' : ' — variante ' + nS + ' vis à 120°';
    return sheet({
      id: 'tambour-' + dD + (nS === 4 ? '' : '-' + nS + 'vis'), title: 'Tambour Ø' + dD + ' × 25 à ' + nS + ' vis griffes — ' + fam.length + ' globes, ouvertures ' + Math.min(...ops) + ' à ' + Math.max(...ops) + sub + ' — À FABRIQUER',
      titleEn: 'Clamping drum Ø' + dD + ' × 25 with ' + nS + ' claw screws, for openings ' + Math.min(...ops) + '–' + Math.max(...ops) + ' mm — TO BE MANUFACTURED',
      views: [
        { name: 'Vue de face', nameEn: 'Front view', shapes: front, dims: [
          dim([-rD, 0], [rD, 0], -14, lab('Ø' + dD, small ? 'C' : 'P')),
          dim([rD, 0], [rD, H], -12, lab('H ' + H, 'C')),
          note(-rD, H + 22, lab('Trou central Ø' + f1(d.hole.v) + ' pour tige M10', 'C') + ' — central hole for M10 rod', { size: 0.75 }),
          note(-rD, H + 14, lab(nS + ' bossages taraudés M5 brasés à l’intérieur / ' + nS + ' tapped M5 bosses brazed inside', 'P'), { size: 0.75 })] },
        { name: 'Vue de côté — coupe A-A', nameEn: 'Side view — section A-A', shapes: side, dims: [
          dim([rD, 0], [rD, zs], -14, lab('axe vis / screw axis ' + f1(zs), 'P')),
          dim([rD - t - bs.e, zs + bs.h / 2], [rD - t, zs + bs.h / 2], 8, lab(bs.e + '×' + bs.w + '×' + bs.h, 'P')),
          dim([-rD, H * 0.5], [-rD + t, H * 0.5], 8, lab('t ' + f1(t), 'P'))] },
        { name: 'Vue de dessus (ouvert en haut)', nameEn: 'Top view (open top)', shapes: top, dims: [
          dim([-rD, 0], [rD, 0], -rD - 12, lab('Ø' + dD, small ? 'C' : 'P')),
          note(-rD * 0.6, -rD - 26, lab(vt.n + ' trous d’aération Ø' + vt.d + ' sur Ø' + f1(2 * vr), 'Q') + ' / vent holes', { size: 0.75 })] }
      ],
      info: [['Matière / material', 'laiton / brass CuZn37, t ' + f1(t) + ' [P]'], ['Finition / finish', 'brossé / brushed'],
        ['Procédé / process', 'emboutissage ou repoussage, ou fond + bande brasée [P]'], ['Qté par montage / qty', '1 tambour + ' + nS + ' bossages + ' + nS + ' vis M5×' + VL],
        ['Course des vis / screw reach', f1(Math.min(...reachs)) + ' à ' + f1(Math.max(...reachs)) + ' mm (' + fam.length + ' globes du cahier) [=]'],
        ['Vis serrées de l’intérieur', 'avant pose de la coupelle / from inside, before fitting the cup']]
    });
  }

  function visserieSheet() {
    const v = P.vis, L = v.L.v, d = v.d.v, hd = v.head.v, hh = v.headH.v, e = P.ecrou;
    const fv = [rect(0, -d / 2, L, d / 2, 'brass2'), rect(-hh, -hd / 2, 0, hd / 2, 'brass2'), line([-hh - 4, 0], [L + 4, 0], 'axis')];
    for (let x = 1; x < L; x += 0.8) fv.push(line([x, -d / 2], [x + 0.4, d / 2], 'thin'));
    for (let y = -hd / 2 + 1; y < hd / 2; y += 1.2) fv.push(line([-hh, y], [0, y], 'thin'));
    const sv = [circ(0, 0, hd / 2, 'brass2'), circ(0, 0, d / 2, 'hidden')];
    // écrou M10
    const nx = 34, nut = [rect(nx - e.s.v / 2, -e.h.v / 2, nx + e.s.v / 2, e.h.v / 2, 'brass2'), line([nx - e.s.v / 6, -e.h.v / 2], [nx - e.s.v / 6, e.h.v / 2], 'thin'), line([nx + e.s.v / 6, -e.h.v / 2], [nx + e.s.v / 6, e.h.v / 2], 'thin')];
    const top = [{ t: 'poly', pts: hexPts(nx, 0, e.s.v, Math.PI / 6), cls: 'brass2' }, circ(nx, 0, 5, 'outline'), circ(0, 0, hd / 2, 'brass2'), circ(0, 0, d / 2, 'outline')];
    // écrou M5 brasé
    
    return sheet({
      id: 'visserie', title: 'Visserie — vis griffe M5 et écrous M10', titleEn: 'Fasteners — M5 claw screw and M10 nuts',
      views: [
        { name: 'Vue de face', nameEn: 'Front view', shapes: fv.concat(nut), dims: [
          dim([0, d / 2], [L, d / 2], 6, lab('L ' + L, 'P')), dim([-hh, -hd / 2], [-hh, hd / 2], 6, lab('Ø' + hd, 'P')),
          dim([nx - e.s.v / 2, e.h.v / 2], [nx + e.s.v / 2, e.h.v / 2], 6, lab('M10 s' + e.s.v, 'P')),
          
          note(-hh, -hd / 2 - 9, 'Vis M5×' + L + ' (grand tambour) ou M5×' + v.Lsmall.v + ' (petit), tête moletée, bout bombé ' + TAG.P, { size: 0.7 })] },
        { name: 'Vue de côté', nameEn: 'Side view', shapes: sv, dims: [note(-hd / 2, -hd / 2 - 5, 'tête moletée / knurled head', { size: 0.7 })] },
        { name: 'Vue de dessus', nameEn: 'Top view', shapes: top, dims: [] }
      ],
      info: [['Matière / material', 'laiton / brass [P]'], ['Achat / sourcing', 'standard du commerce / off-the-shelf'],
        ['Qté par montage / qty', '4 vis M5 (ou 3), 2 écrous M10×1 [P]'], ['Filetage tige / rod thread', 'M10×1 (pas fin luminaire) À CONFIRMER']]
    });
  }

  function simpleSheet(id, title, titleEn, pts, dims, topShapes, info, sideOverride) {
    const lv = latheViews(pts, 'brass');
    return sheet({ id, title, titleEn, views: [
      { name: 'Vue de face', nameEn: 'Front view', shapes: lv.front, dims },
      { name: 'Vue de côté — coupe A-A', nameEn: 'Side view — section A-A', shapes: sideOverride || lv.side, dims: [] },
      { name: 'Vue de dessus', nameEn: 'Top view', shapes: topShapes, dims: [] }], info });
  }

  function douilleSheet() {
    const dl = P.douille, r = dl.D.v / 2, L = dl.L.v;
    const pts = [[5, L], [r - 1, L], [r, L - 2], [r, 0], [r - 1.5, 0], [r - 1.5, L - 3], [5, L - 3]];
    return simpleSheet('douille', 'Tube douille E27 — EXISTANT (achat)', 'E27 lamp holder shell — OFF-THE-SHELF', pts,
      [dim([-r, 0], [r, 0], -8, lab('Ø' + dl.D.v, 'C')), dim([r, 0], [r, L], -10, lab('L ' + L, 'Q')), note(-r, L + 8, lab('Douille E27, entrée M10×1', 'C'), { size: 0.75 })],
      [circ(0, 0, r, 'brass'), circ(0, 0, 5, 'outline')],
      [['Matière / material', 'laiton / brass'], ['Achat / sourcing', 'existant, retrouvé par Max'], ['Qté par montage / qty', '1'], ['Norme', 'E27 / M10 À CONFIRMER']]);
  }
  function tigeSheet() {
    const a = G.assembly(350, 175, 170), tg = P.tige, L = a.zTigeTop - a.zTigeBot, r = tg.d.v / 2;
    const pts = [[3, 0], [r, 0], [r, L], [3, L]];
    return simpleSheet('tige', 'Tige filetée creuse M10 — EXISTANTE (achat)', 'Hollow threaded rod M10 — OFF-THE-SHELF', pts,
      [dim([r, 0], [r, L], -10, lab('L ≈ ' + f1(L) + ' (globe Ø350)', 'K')), dim([-r, L], [r, L], 6, lab('M10', 'C')),
        note(r + 4, L - 8, lab('partie visible / exposed ' + tg.above.v, 'C'), { size: 0.7 }), note(r + 4, L - 16, 'alésage passe-câble Ø6 ' + TAG.P, { size: 0.7 })],
      [circ(0, 0, r, 'brass'), circ(0, 0, 3, 'outline')],
      [['Matière / material', 'laiton / brass'], ['Achat / sourcing', 'existant'], ['Qté par montage / qty', '1'], ['Longueur / length', 'varie selon la coupelle (' + f1(L) + ' pour Ø350)']]);
  }
  function anneauSheet() {
    const an = P.anneau, Rm = (an.D.v - an.w.v) / 2, r = an.w.v / 2, n = 48;
    const ring = (R) => { const o = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; o.push([R * Math.cos(a), Rm + r + R * Math.sin(a)]); } return o; };
    const front = [{ t: 'poly', pts: ring(Rm + r), cls: 'brass' }, { t: 'poly', pts: ring(Rm - r), cls: 'glass' }, rect(-6, -10, 6, 1, 'brass2'), line([0, -14], [0, an.D.v + 6], 'axis')];
    const side = [rect(-r, 0, r, an.D.v, 'cut'), rect(-6, -10, 6, 1, 'brass2'), line([0, -14], [0, an.D.v + 6], 'axis')];
    return sheet({ id: 'anneau', title: 'Anneau de suspension — EXISTANT (achat)', titleEn: 'Suspension loop — OFF-THE-SHELF', views: [
      { name: 'Vue de face', nameEn: 'Front view', shapes: front, dims: [dim([-Rm - r, Rm + r], [Rm + r, Rm + r], -Rm - r - 14, lab('Ø' + an.D.v, 'Q')), dim([-Rm - r, Rm + r], [-Rm + r, Rm + r], 8, lab(String(an.w.v), 'Q')), note(8, -8, lab('embase M10', 'C'), { size: 0.7 })] },
      { name: 'Vue de côté', nameEn: 'Side view', shapes: side, dims: [] },
      { name: 'Vue de dessus', nameEn: 'Top view', shapes: [rect(-Rm - r, -r, Rm + r, r, 'brass'), circ(0, 0, 6, 'hidden')], dims: [] }],
      info: [['Matière / material', 'laiton / brass'], ['Achat / sourcing', 'existant'], ['Qté par montage / qty', '1'], ['Diamètre', 'À MESURER sur l’original']] });
  }
  function rosaceSheet() {
    const ro = P.rosace, R = ro.D.v / 2, H = ro.H.v, pts = [], n = 24;
    for (let i = 0; i <= n; i++) { const f = (Math.PI / 2) * i / n; pts.push([3 + (R - 3) * Math.sin(f), H - H * Math.cos(f)]); }
    for (let i = n; i >= 0; i--) { const f = (Math.PI / 2) * i / n; pts.push([3 + (R - 4) * Math.sin(f), H - (H - 1) * Math.cos(f)]); }
    return simpleSheet('rosace', 'Rosace plafond sphérique — EXISTANTE (achat)', 'Spherical ceiling canopy — OFF-THE-SHELF', pts,
      [dim([-R, H], [R, H], 10, lab('Ø' + ro.D.v, 'Q')), dim([R, 0], [R, H], -10, lab('H ' + H, 'Q')), note(-R, -10, 'Fixation plafond À CONFIRMER / ceiling fixing TBC', { size: 0.7 })],
      [circ(0, 0, R, 'brass'), circ(0, 0, 3, 'outline')],
      [['Matière / material', 'laiton / brass'], ['Achat / sourcing', 'existant'], ['Qté par montage / qty', '1'], ['Cotes', 'toutes À MESURER']]);
  }

  /* ---------- planche ensemble ---------- */
  function ensembleViews(asm, cut) {
    const shapes = [], top = [], dropShow = 50, dz = P.rosace.drop.v - dropShow;
    let zTopShown = -1e9;
    for (const p of asm.parts) {
      const cls = p.mat === 'glass' ? (cut ? 'glasscut' : 'glass') : (cut && p.kind === 'lathe' && p.id !== 'globe' ? 'cut' : (p.mat === 'brass2' ? 'brass2' : 'brass'));
      if (p.kind === 'lathe') {
        let pts = p.pts;
        if (p.id === 'rosace') pts = shiftPts(pts, -dz);
        if (p.id === 'cable') pts = [[0, pts[0][1]], [2, pts[0][1]], [2, pts[2][1] - dz], [0, pts[2][1] - dz]];
        if (p.id === 'globe' && !cut) {
          const outer = p.pts.slice(0, p.pts.length / 2);
          shapes.push({ t: 'poly', pts: half(outer, 1).concat(half(outer, -1).reverse()), cls: 'glass' });
        } else { shapes.push({ t: 'poly', pts: half(pts, 1), cls }); shapes.push({ t: 'poly', pts: half(pts, -1), cls }); }
        pts.forEach(q => { zTopShown = Math.max(zTopShown, q[1]); });
      } else if (p.kind === 'box' || p.kind === 'rod') {
        const c = Math.cos(p.ang), sn = Math.sin(p.ang), dd = p.kind === 'box' ? p.z1 - p.z0 : p.d, zc0 = p.kind === 'box' ? (p.z0 + p.z1) / 2 : p.z;
        const ww = p.kind === 'box' ? p.w : p.d;
        if (Math.abs(c) > 0.05) shapes.push(rect(c * p.r0, zc0 - dd / 2, c * p.r1, zc0 + dd / 2, 'brass2'));
        else if (sn < 0 && !cut) shapes.push(p.kind === 'box' ? rect(-ww / 2, zc0 - dd / 2, ww / 2, zc0 + dd / 2, 'brass2') : circ(0, zc0, dd / 2, 'brass2'));
      } else if (p.kind === 'nut') shapes.push(rect(-p.s / 2, p.z0, p.s / 2, p.z1, 'brass2'));
      else if (p.kind === 'torus') {
        if (!cut) { const n = 40, o = [], i2 = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; o.push([(p.R + p.r) * Math.cos(a), p.z + (p.R + p.r) * Math.sin(a)]); i2.push([(p.R - p.r) * Math.cos(a), p.z + (p.R - p.r) * Math.sin(a)]); } shapes.push({ t: 'poly', pts: o, cls: 'brass' }, { t: 'poly', pts: i2, cls: 'glass' }); }
        else shapes.push(rect(-p.r, p.z - p.R - p.r, p.r, p.z + p.R + p.r, 'cut'));
      }
    }
    shapes.push(axisV(asm.zBottom, zTopShown));
    // coupure du câble
    const zc = asm.zTigeTop + P.anneau.D.v + dropShow / 2;
    shapes.push(line([-10, zc - 3], [10, zc + 3], 'thin'), line([-10, zc + 1], [10, zc + 7], 'thin'));
    return { shapes, zTopShown, zc };
  }

  function ensembleSheet(Dg, Rc, label, A, nS, tag) {
    A = A || P.opening.v;
    const asm = G.assembly(Dg, Rc, A, nS), g = asm.g, ft = asm.ft, fv = ensembleViews(asm, false), sv = ensembleViews(asm, true);
    const rC = P.coupelle.D.v / 2;
    const matched = Math.abs(Rc - Dg / 2) < 0.01;
    const dims = [
      dim([-g.R, g.center], [g.R, g.center], -g.R - 18, lab('Globe Ø' + Dg, 'C')),
      dim([-g.a, 0], [g.a, 0], -g.d * 0.35 - 30, lab('Ouverture / opening Ø' + A, 'C')),
      dim([-rC, ft.apexOut], [rC, ft.apexOut], 22 + P.ecrou.h.v, lab('Coupelle Ø' + P.coupelle.D.v, 'C')),
      dim([g.R, 0], [g.R, ft.apexOut], -12, lab(f1(ft.apexOut), 'K')),
      dim([P.douille.D.v / 2, asm.zDrumBot - P.douille.L.v], [P.douille.D.v / 2, P.disque.zTop.v], -g.R * 0.75, lab('100', 'C')),
      dim([-asm.dD / 2, asm.zDrumBot], [-asm.dD / 2, P.disque.zTop.v], 10, lab('25', 'C')),
      dim([-P.anneau.D.v / 2, ft.apexOut], [-P.anneau.D.v / 2, asm.zTigeTop + P.anneau.D.v], 30, lab('100', 'C')),
      dim([g.R, g.bottom], [g.R, 0], -12, lab(f1(-g.bottom), 'K')),
      note(fv.zc > 0 ? 14 : 14, fv.zc + 2, 'câble — longueur À CONFIRMER / cable length TBC', { size: 0.75 })
    ];
    if (!matched) {
      const r = ft.gapRim > ft.gapEdge ? rC : g.a, gp = Math.max(ft.gapRim, ft.gapEdge);
      dims.push(note(-g.R, g.bottom - 48, 'JOUR / GAP max ' + f1(gp) + ' mm ' + (ft.gapRim > ft.gapEdge ? 'au bord de la coupelle (r=' + rC + ')' : 'au bord de l’ouverture (r=' + f1(g.a) + ')') + ' [=]', { size: 0.95, cls: 'warn' }));
      fv.shapes.push(circ(r, ft.zc + Math.sqrt(Rc * Rc - r * r) - gp / 2, 8, 'gap'), circ(-r, ft.zc + Math.sqrt(Rc * Rc - r * r) - gp / 2, 8, 'gap'));
    }
    const top = [circ(0, 0, g.R, 'glass'), circ(0, 0, g.a, 'hidden'), circ(0, 0, asm.dD / 2, 'hidden'), circ(0, 0, rC, 'brass'),
      { t: 'poly', pts: hexPts(0, 0, P.ecrou.s.v, Math.PI / 6), cls: 'brass2' }, rect(-P.anneau.D.v / 2, -P.anneau.w.v / 2, P.anneau.D.v / 2, P.anneau.w.v / 2, 'brass'),
      line([-g.R - 4, 0], [g.R + 4, 0], 'axis'), line([0, -g.R - 4], [0, g.R + 4], 'axis')];
    const nS2 = nS || P.disque.nScrews.v; for (let k = 0; k < nS2; k++) { const a = k * 2 * Math.PI / nS2, r0 = asm.tip - asm.VL - P.vis.headH.v; top.push(line([r0 * Math.cos(a), r0 * Math.sin(a)], [asm.tip * Math.cos(a), asm.tip * Math.sin(a)], 'hidden')); }
    return sheet({
      id: 'ensemble-' + label, title: 'Ensemble — globe Ø' + Dg + ', ouverture Ø' + A + ' + coupelle R' + f1(Rc) + ' — ' + tag,
      titleEn: 'Assembly — Ø' + Dg + ' globe, Ø' + A + ' opening, cup R' + f1(Rc) + ', drum Ø' + asm.dD + ' — glass shown transparent',
      views: [
        { name: 'Vue de face (verre transparent)', nameEn: 'Front view (glass transparent)', shapes: fv.shapes, dims },
        { name: 'Vue de côté — coupe A-A', nameEn: 'Side view — section A-A', shapes: sv.shapes, dims: [] },
        { name: 'Vue de dessus (rosace retirée)', nameEn: 'Top view (canopy removed)', shapes: top, dims: [note(-g.R * 0.6, -g.R - 12, 'pointillés = pièces cachées / dashed = hidden', { size: 0.75 })] }
      ],
      info: [['Ouverture de calcul', 'Ø' + A + ' (cahier) · tambour Ø' + asm.dD], ['Bombage coupelle / dome R', f1(Rc) + (matched ? ' = rayon globe' : '') + ' [P]'],
        ['Contact verre / glass contact', 'r = ' + f1(ft.contactR) + ' mm [=]'], ['Jour max / max gap', f1(Math.max(ft.gapRim, ft.gapEdge)) + ' mm [=]'],
        ['Course vis / screw reach', f1(G.screwReach(Dg, A)) + ' mm [=]'], ['Rosace', 'distance représentée réduite / shown shortened']]
    });
  }

  function allSheets() {
    return [
      { key: 'ensemble-350', group: 'Ensembles recommandés', svg: ensembleSheet(350, 175, '350', 170, 4, 'recommandé') },
      { key: 'ensemble-350-petite', group: 'Ensembles recommandés', svg: ensembleSheet(350, 175, '350-petite', 120, 4, 'petite ouverture, tambour Ø110') },
      { key: 'ensemble-400', group: 'Ensembles recommandés', svg: ensembleSheet(400, 210, '400', 176, 4, 'recommandé') },
      { key: 'ensemble-450', group: 'Ensembles recommandés', svg: ensembleSheet(450, 210, '450', 170, 4, 'recommandé') },
      { key: 'unique-350-R200', group: 'Coupelle unique R200 (comparaison)', svg: ensembleSheet(350, 200, '350-R200', 170, 4, 'coupelle unique') },
      { key: 'unique-450-R200', group: 'Coupelle unique R200 (comparaison)', svg: ensembleSheet(450, 200, '450-R200', 170, 4, 'coupelle unique') },
      { key: 'coupelle-R175', group: 'Pièces à fabriquer', svg: coupelleSheet(175, 'globes Ø340–350') },
      { key: 'coupelle-R210', group: 'Pièces à fabriquer', svg: coupelleSheet(210, 'globes Ø400 et Ø450') },
      { key: 'tambour-155', group: 'Pièces à fabriquer', svg: disqueSheet(4, 155) },
      { key: 'tambour-110', group: 'Pièces à fabriquer', svg: disqueSheet(4, 110) },
      { key: 'tambour-155-3vis', group: 'Variante proposée', svg: disqueSheet(3, 155) },
      { key: 'visserie', group: 'Pièces du commerce', svg: visserieSheet() },
      { key: 'douille', group: 'Pièces du commerce', svg: douilleSheet() },
      { key: 'tige', group: 'Pièces du commerce', svg: tigeSheet() },
      { key: 'anneau', group: 'Pièces du commerce', svg: anneauSheet() },
      { key: 'rosace', group: 'Pièces du commerce', svg: rosaceSheet() }
    ];
  }

  const D = { allSheets, ensembleSheet, coupelleSheet, disqueSheet };
  if (typeof module !== 'undefined' && module.exports) module.exports = D; else root.D = D;
})(this);
