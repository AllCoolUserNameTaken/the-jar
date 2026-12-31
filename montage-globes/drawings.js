/* Planches techniques SVG (projection ISO-E / 1er dièdre). Dépend de geometry.js (G). */
(function (root) {
  const G = root.G || (typeof require !== 'undefined' ? require('./geometry.js') : null);
  const GL = (root.GLOBES || (typeof require !== 'undefined' ? require('./globes.js') : [])).filter(g => g.D);
  const { P } = G;
  const TAG = { M: '[M]', C: '[C]', O: '[O]', P: '[P]', Q: '[?]', K: '[=]' };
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
      const st = kv[0] + ' : ' + kv[1];
      svg += text(x, y, fs * Math.min(0.8, (totalW / 2 - 1.5 * fs) / (st.length * 0.5 * fs)), st, 'start', 'tx');
    });
    const ly = iy + fs * 1.7 + Math.ceil(o.info.length / 2) * fs * 2.0;
    const L1 = '[M] mesuré sur l’original / measured on original   [C] croquis ou cahier, à confirmer / sketch, to confirm   [O] estimé sur photo / estimated   [P] proposition, à valider / proposal   [?] inconnu / unknown   [=] calculé / calculated';
    const L2 = 'Cotes en mm, sans échelle — Dimensions in mm, not to scale. Projection ISO-E (1er dièdre / first angle). Laiton brossé / brushed brass.';
    const lz = str => Math.min(0.72, (totalW - 2 * fs) / (str.length * 0.5 * fs));
    svg += text(fs, ly, fs * lz(L1), L1, 'start', 'nt');
    svg += text(fs, ly + fs * 1.5, fs * lz(L2), L2, 'start', 'nt');
    const sw = Math.max(0.25, fs * 0.09);
    const style = `<style>
      .tx,.tt,.vn,.dl,.nt,.en,.warn{font-family:Helvetica,Arial,sans-serif;fill:#1d1d1b}
      .tt{font-weight:700}.vn{font-weight:700}.en{fill:#6b6b66;font-style:italic}.warn{fill:#c2362b;font-weight:700}
      .dl{fill:#0f4c81}.nt{fill:#4a4a46}
      .brass{fill:#d9bf86;stroke:#5a4520;stroke-width:${sw}}
      .brass2{fill:#c4a464;stroke:#5a4520;stroke-width:${sw}}
      .steel{fill:#c9ccce;stroke:#55595c;stroke-width:${sw}}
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
  const famOf = (dD) => GL.filter(g => g.D && G.drumFor(g.A) === dD);

  /* Tambour à jupe : une seule pièce (fond percé + paroi + jupe bombée brasée), 4 douilles taraudées serties */
  function tambourSheet(dD, R, nS) {
    nS = nS || P.disque.nScrews.v;
    const fam = famOf(dD, R), ops = fam.map(g => g.A), reachs = fam.map(g => G.screwReach(g.D, g.A, dD, R));
    const ft = G.fit(2 * R, dD < 140 ? 120 : 170, R, G.lipD(dD)), dj = G.drumJupeProfile(ft, dD), pr = shiftPts(dj.pts, -dj.zB);
    const d = P.disque, v = P.vis, rD = dD / 2, t = d.t.v, H = d.H.v, r1 = G.lipD(dD) / 2, ins = d.insert, zs = H + G.screwZ(dD);
    const hTot = Math.max.apply(null, pr.map(p => p[1])), zRim = Math.min.apply(null, pr.filter(p => p[0] > r1 - 0.01).map(p => p[1]));
    const insR = (sg, cls) => rect(sg * (rD - t - ins.L), zs - ins.d / 2, sg * (rD + 0.3), zs + ins.d / 2, cls);
    const front = [{ t: 'poly', pts: half(pr, 1), cls: 'brass' }, { t: 'poly', pts: half(pr, -1), cls: 'brass' },
      circ(0, zs, v.d.v / 2 + 0.6, 'outline'), line([-r1 - 6, zs], [r1 + 6, zs], 'axis'), axisV(0, hTot)];
    const side = [{ t: 'poly', pts: half(pr, 1), cls: 'cut' }, { t: 'poly', pts: half(pr, -1), cls: 'cut' }, insR(1, 'brass2'), insR(-1, 'brass2'),
      line([-r1 - 6, zs], [r1 + 6, zs], 'axis'), axisV(0, hTot)];
    const nv = G.ventN(dD), vr = rD * d.vent.rk;
    const top = [circ(0, 0, r1, 'brass'), circ(0, 0, rD, 'outline'), circ(0, 0, rD - t, 'outline'), circ(0, 0, d.hole.v / 2, 'outline'), circ(0, 0, vr, 'axis'),
      axisH(-r1, r1), line([0, -r1 - 4], [0, r1 + 4], 'axis')];
    for (let k = 0; k < nv; k++) { const a = (k + 0.5) * 2 * Math.PI / nv; top.push(circ(vr * Math.cos(a), vr * Math.sin(a), d.vent.d / 2, 'outline')); }
    for (let k = 0; k < nS; k++) {
      const a = k * 2 * Math.PI / nS, c = Math.cos(a), sn = Math.sin(a), q = (r, u) => [r * c - u * sn, r * sn + u * c];
      top.push({ t: 'poly', pts: [q(rD - t - ins.L, -ins.d / 2), q(rD, -ins.d / 2), q(rD, ins.d / 2), q(rD - t - ins.L, ins.d / 2)], cls: 'brass2' });
      top.push(line(q(rD - t - ins.L - 14, 0), q(r1 + 6, 0), 'axis'));
    }
    const sub = nS === 4 ? '' : ' — variante ' + nS + ' vis à 120°';
    return sheet({
      id: 'tambour-' + dD + '-R' + R + (nS === 4 ? '' : '-' + nS + 'vis'),
      title: 'Tambour à lèvre Ø' + dD + ' / lèvre R' + R + ' — ' + fam.length + ' globes, ouvertures ' + Math.min(...ops) + ' à ' + Math.max(...ops) + sub + ' — À FABRIQUER',
      titleEn: 'Drum Ø' + dD + ' with domed lip R' + R + ', one deep-drawn and spun part, ' + nS + ' horizontal clamping screws — TO BE MANUFACTURED',
      views: [
        { name: 'Vue de face', nameEn: 'Front view', shapes: front, dims: [
          dim([-rD, 0], [rD, 0], -14, lab('Ø' + dD, dD < 140 ? 'C' : 'P')),
          dim([-r1, zRim], [r1, zRim], hTot - zRim + 16, lab('Ø' + G.lipD(dD) + ' lèvre / lip', dD < 140 ? 'C' : 'P')),
          dim([r1, 0], [r1, hTot], -14, lab('H ' + f1(hTot), 'K')),
          note(-r1, hTot + 34, lab('Lèvre bombée R' + R + ' (face intérieure), d’une pièce avec le tambour / domed lip, one piece with drum', 'P'), { size: 0.72 }),
          note(-r1, hTot + 26, lab(nS + ' inserts sertis M4 Ø' + ins.d + '×' + ins.L + ' côté intérieur, vis horizontales / ' + nS + ' crimped M4 inserts facing inward', 'M'), { size: 0.72 })] },
        { name: 'Vue de côté — coupe A-A', nameEn: 'Side view — section A-A', shapes: side, dims: [
          dim([-rD, 0], [-rD, H], r1 - rD + 10, lab('H ' + H, 'C')),
          dim([rD, 0], [rD, zs], -(r1 - rD + 10), lab('axe vis ' + f1(zs), 'P')),
          dim([-r1, hTot], [-rD, hTot], 6, lab(f1(r1 - rD), 'K')),
          note(-rD + 8, -10, lab('tôle / sheet t ' + f1(t), 'M'), { size: 0.72 })] },
        { name: 'Vue de dessus (ouvert en haut)', nameEn: 'Top view (open top)', shapes: top, dims: [
          dim([-r1, 0], [r1, 0], -r1 - 10, lab('Ø' + G.lipD(dD), dD < 140 ? 'C' : 'P')),
          note(-r1 * 0.75, -r1 - 24, lab(nv + ' trous d’aération Ø' + d.vent.d + ' sur Ø' + f1(2 * vr), 'P') + ' / vent holes', { size: 0.72 }),
          note(-r1 * 0.75, -r1 - 32, lab('trou central Ø' + d.hole.v + ' (tige M12)', 'P'), { size: 0.72 })] }
      ],
      info: [['Matière / material', 'laiton / brass CuZn37, t ' + f1(t) + ' [M]'], ['Finition / finish', 'laiton brossé, vernis incolore en option / brushed brass, optional clear lacquer'],
        ['Procédé / process', 'embouti puis repoussé, d’une seule pièce, sans soudure / deep-drawn then spun, one piece [C]'], ['Qté par montage / qty', '1 + ' + nS + ' vis M4×' + G.screwL(dD) + ' moletées'],
        ['Course des vis / screw reach', (Math.max(...reachs) - Math.min(...reachs) < 0.2 ? f1(reachs[0]) + ' mm pour les ' + fam.length + ' globes [=]' : f1(Math.min(...reachs)) + ' à ' + f1(Math.max(...reachs)) + ' mm (' + fam.length + ' globes du cahier) [=]')],
        ['Globes / globes', fam.map(g => g.n).join(' ')]]
    });
  }

  /* Dôme : coupelle bombée brossée à 7 trous posée sur la jupe */
  function domeSheet(R) {
    const ft = G.fit(2 * R, 170, R), pts = G.domeProfile(ft), zmin = Math.min.apply(null, pts.map(p => p[1]));
    const pr = shiftPts(pts, -zmin), dm = P.dome, t = dm.t.v, r1 = dm.D.v / 2, r0 = dm.hole.v / 2, dv = dm.vent, Rin = R + P.jupe.t.v;
    const h = Math.max.apply(null, pr.map(p => p[1])), zv = ft.zc + Math.sqrt(Rin * Rin - dv.r * dv.r) - zmin;
    const lv = latheViews(pr, 'brass');
    const front = lv.front.concat([rect(dv.r - dv.d / 2, zv - 0.5, dv.r + dv.d / 2, zv + t + 0.5, 'outline'), rect(-dv.r - dv.d / 2, zv - 0.5, -dv.r + dv.d / 2, zv + t + 0.5, 'outline')]);
    const top = [circ(0, 0, r1, 'brass'), circ(0, 0, r0, 'outline'), circ(0, 0, dv.r, 'axis'), axisH(-r1, r1), line([0, -r1 - 4], [0, r1 + 4], 'axis')];
    for (let k = 0; k < dv.n; k++) { const a = k * 2 * Math.PI / dv.n; top.push(circ(dv.r * Math.cos(a), dv.r * Math.sin(a), dv.d / 2, 'outline')); }
    const fams = GL.filter(g => G.cupFor(g.D) === R);
    return sheet({
      id: 'dome-R' + R, title: 'Coupelle (dôme) à 7 trous R' + f1(Rin) + ' (' + fams.length + ' globes Ø' + [...new Set(fams.map(g => g.D))].join('/') + ') — À FABRIQUER',
      titleEn: 'Domed cover with 7 holes, inner radius R' + f1(Rin) + ' — TO BE MANUFACTURED (spinning)',
      views: [
        { name: 'Vue de face', nameEn: 'Front view', shapes: front, dims: [
          dim([-r1, 0], [r1, 0], -h * 0.5, lab('Ø' + dm.D.v, 'P')),
          dim([r1, 0], [r1, h], -16, lab('H ' + f1(h), 'K')),
          note(-r1, -h * 0.5 - 14, lab('R intérieur / inner radius ' + f1(Rin) + ' = lèvre R' + R + ' + ' + f1(P.jupe.t.v), 'P') + ' — recouvre le verre ≥ 20 mm', { size: 0.75 }),
          note(-r1, -h * 0.5 - 22, lab('Épaisseur / thickness ' + f1(t), 'M') + ' — posée sur la lèvre, serrée par l’écrou moleté M12', { size: 0.75 })] },
        { name: 'Vue de côté — coupe A-A', nameEn: 'Side view — section A-A', shapes: lv.side, dims: [dim([r1 - 1, h * 0.1], [r1 - 1 + t, h * 0.1], 8, lab('t ' + f1(t), 'M'))] },
        { name: 'Vue de dessus', nameEn: 'Top view', shapes: top, dims: [
          dim([-r1, 0], [r1, 0], -r1 - 10, lab('Ø' + dm.D.v, 'P')),
          note(-r1 * 0.8, -r1 - 24, lab('6 trous Ø' + dv.d + ' à 60° sur Ø' + 2 * dv.r + ' + centre Ø' + dm.hole.v, 'M'), { size: 0.72 })] }
      ],
      info: [['Matière / material', 'laiton / brass CuZn37, 1 mm [M]'], ['Finition / finish', 'brossé (dessus), bord droit, comme l’original / brushed, plain rim'],
        ['Procédé / process', 'repoussage, perçage / spinning, drilling [P]'], ['Qté par montage / qty', '1'],
        ['Rôle / function', 'finit le rond du globe, ventile (6 trous) / cover + ventilation'], ['Original / original', 'Ø222, flèche 34, R ≈ 198 [M]']]
    });
  }

  function visserieSheet() {
    const v = P.vis, L = v.L.v, Ls = v.Lsmall.v, d = v.d.v, hd = v.head.v, hh = v.headH.v, e = P.ecrou, mo = P.molete;
    const fv = [rect(0, -d / 2, L, d / 2, 'brass2'), rect(-hh, -hd / 2, 0, hd / 2, 'brass2'), line([-hh - 4, 0], [L + 4, 0], 'axis')];
    for (let x = 1; x < L; x += 0.7) fv.push(line([x, -d / 2], [x + 0.35, d / 2], 'thin'));
    for (let y = -hd / 2 + 0.8; y < hd / 2; y += 0.9) fv.push(line([-hh, y], [0, y], 'thin'));
    // écrou moleté (coupe de profil) et écrou six pans
    const mx = 18, my = 18, mr = mo.D.v / 2;
    const mol = [{ t: 'poly', pts: [[mx - mr + 3, my], [mx + mr - 3, my], [mx + mr, my + 3], [mx + mr, my + mo.H.v], [mx - mr, my + mo.H.v], [mx - mr, my + 3]], cls: 'brass2' }];
    for (let x = mx - mr + 1; x < mx + mr; x += 1.2) mol.push(line([x, my + 3.5], [x, my + mo.H.v - 0.5], 'thin'));
    const nx = 48, nut = [rect(nx - e.s.v / 2, my, nx + e.s.v / 2, my + e.h.v, 'brass2'), line([nx - e.s.v / 6, my], [nx - e.s.v / 6, my + e.h.v], 'thin'), line([nx + e.s.v / 6, my], [nx + e.s.v / 6, my + e.h.v], 'thin')];
    const sv = [circ(0, 0, hd / 2, 'brass2'), circ(0, 0, d / 2, 'hidden')];
    const top = [circ(mx, 0, mr, 'brass2'), circ(mx, 0, mr - 3, 'thin'), circ(mx, 0, 5, 'outline'), { t: 'poly', pts: hexPts(nx, 0, e.s.v, Math.PI / 6), cls: 'brass2' }, circ(nx, 0, 5, 'outline'), circ(0, 0, hd / 2, 'brass2'), circ(0, 0, d / 2, 'outline')];
    return sheet({
      id: 'visserie', title: 'Visserie — vis moletées M4, écrou moleté et écrous M12', titleEn: 'Fasteners — knurled M4 thumb screw, knurled nut, M12 hex nuts',
      views: [
        { name: 'Vue de face', nameEn: 'Front view', shapes: fv.concat(mol, nut), dims: [
          dim([0, -d / 2], [L, -d / 2], -6, lab('L ' + L, 'P')), dim([-hh, -hd / 2], [0, -hd / 2], -6, lab(String(hh), 'M')),
          dim([mx - mr, my + mo.H.v], [mx + mr, my + mo.H.v], 6, lab('Ø' + mo.D.v, 'M')), dim([mx + mr, my], [mx + mr, my + mo.H.v], -6, lab(String(mo.H.v), 'M')),
          dim([nx - e.s.v / 2, my + e.h.v], [nx + e.s.v / 2, my + e.h.v], 6, lab('s' + e.s.v, 'M')),
          note(-hh, -hd / 2 - 14, lab('Vis M4×' + L + ' (tambour Ø155) et M4×' + Ls + ' (Ø110), tête moletée Ø' + hd + '×' + hh + ', bout conique / M4 knurled thumb screws, cone point', 'M'), { size: 0.7 }),
          note(mx - mr, my + mo.H.v + 14, 'Écrou moleté M12, face conique / knurled nut ' + TAG.M, { size: 0.7 }),
          note(nx - e.s.v / 2, my - 6, 'Écrou mince M12 ép. 3, clé de 18 / thin hex nut ' + TAG.M, { size: 0.7 })] },
        { name: 'Vue de côté', nameEn: 'Side view', shapes: sv, dims: [note(-hd / 2, -hd / 2 - 5, 'tête moletée / knurled head', { size: 0.7 })] },
        { name: 'Vue de dessus', nameEn: 'Top view', shapes: top, dims: [] }
      ],
      info: [['Matière / material', 'laiton / brass'], ['Achat / sourcing', 'commerce, ou métallier pour la même finition'],
        ['Qté / qty', '4 vis, 1 écrou moleté, 2 écrous'], ['Filetages / threads', 'M4 × 0,7 et M12 × 1,75 ISO ; M10 × 1 (pas luminaire) aux bouts de la tige [C]']]
    });
  }

  function simpleSheet(id, title, titleEn, pts, dims, topShapes, info, cls) {
    const lv = latheViews(pts, cls || 'brass');
    return sheet({ id, title, titleEn, views: [
      { name: 'Vue de face', nameEn: 'Front view', shapes: lv.front, dims },
      { name: 'Vue de côté — coupe A-A', nameEn: 'Side view — section A-A', shapes: lv.side, dims: [] },
      { name: 'Vue de dessus', nameEn: 'Top view', shapes: topShapes, dims: [] }], info });
  }

  function douilleSheet() {
    const dl = P.douille, r = dl.D.v / 2, L = dl.L.v;
    const pts = [[5, L], [r - 1, L], [r, L - 2], [r, 0], [r - 1, 0], [r - 1, L - 3], [5, L - 3]];
    return simpleSheet('douille', 'Douille E27 métal, entrée M10 × 1 — EXISTANTE (achat)', 'E27 metal lamp holder, M10 × 1 entry — OFF-THE-SHELF', pts,
      [dim([-r, 0], [r, 0], -8, lab('Ø' + dl.D.v, 'M')), dim([r, 0], [r, L], -10, lab('L ' + L, 'M')), note(-r, L + 16, lab('Vissée directement sur le bout M10 × 1 de la tige, sans raccord', 'C'), { size: 0.75 }), note(-r, L + 8, lab('Bague de terre M10 × 1 entre l’écrou et la douille, ou douille avec borne de terre / earth ring or earthed lamp holder', 'C'), { size: 0.75 })],
      [circ(0, 0, r, 'steel'), circ(0, 0, 5, 'outline')],
      [['Matière / material', 'acier zingué, isolant carton (original)'], ['Achat / sourcing', 'commerce'], ['Qté par montage / qty', '1'], ['Norme', 'E27, entrée M10 × 1 [C]']], 'steel');
  }
  function tigeSheet() {
    const a = G.assembly(350, 170, 170), tg = P.tige, rT = tg.d.v / 2, rt = tg.dThin.v / 2;
    const z0 = a.zTigeBot, L = a.zTigeTop - z0, Lb = a.zShoulder - z0, Lthr = tg.top.v;
    const rb = tg.bore.v / 2, nE = P.nipple.v, rE = tg.dEnd.v / 2, pts = [[rb, 0], [rE, 0], [rE, nE], [rT, nE], [rT, Lb], [rt, Lb + 1], [rt, L], [rb, L]];
    const lv = latheViews(pts, 'brass2'), sh = [];
    for (let z = 1; z < Lb - 1; z += 1.2) sh.push(line([z < nE ? -rE : -rT, z], [z < nE ? rE : rT, z + 0.6], 'thin'));
    for (let z = L - Lthr + 1; z < L - 0.5; z += 1.2) sh.push(line([-rt, z], [rt, z + 0.6], 'thin'));
    return sheet({ id: 'tige', title: 'Tige creuse', titleEn: 'Custom hollow stem', views: [
      { name: 'Vue de face', nameEn: 'Front view', shapes: lv.front.concat(sh), dims: [
        dim([rT, nE], [rT, Lb], -8, lab('M12 · ' + f1(Lb - nE), 'P')), dim([rE, 0], [rE, nE], -16, lab('M10×1 · ' + nE, 'C')), dim([rt, Lb], [rt, L], -10, lab('Ø' + tg.dThin.v + ' · ' + f1(L - Lb), 'C')),
        dim([-rT, 0], [-rT, L], 10, lab('L ' + f1(L), 'P')), note(-rT - 30, L - 4, lab('M10×1 sur ' + tg.top.v, 'C'), { size: 0.7 })] },
      { name: 'Coupe A-A', nameEn: 'Section A-A', shapes: lv.side, dims: [] },
      { name: 'Dessus', nameEn: 'Top', shapes: [circ(0, 0, rT, 'brass2'), circ(0, 0, rt, 'outline'), circ(0, 0, rb, 'outline')], dims: [] }],
      info: [['Bas / bottom', 'M10 × 1 sur ' + nE + ' pour la bague de terre et la douille, puis M12 × 1,75 : 2 écrous, coupelle, écrou moleté [C]'], ['Haut / top', 'Ø10, M10 × 1 sur ' + tg.top.v + ' pour la noix [C]'],
        ['Longueur', f1(L) + ' (original 150) [P]'], ['Creuse / hollow', 'alésage Ø' + tg.bore.v + ' pour le câble [M]'],
        ['Fabrication', 'métallier, même finition [C]'], ['Pourquoi M12 sur ' + f1(Lb - nE) + ' / why', 'l’écrou moleté reste sur le filetage avec le tambour Ø155 [=]']] });
  }
  function anneauSheet() {
    const an = P.anneau, Rm = (an.D.v - an.w.v) / 2, r = an.w.v / 2, n = 48, ol = an.olive.v, oh = an.oliveH.v, zc = oh + Rm - 1;
    const ring = (R) => { const o = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; o.push([R * Math.cos(a), zc + R * Math.sin(a)]); } return o; };
    const notches = [-8, -4, 0, 4, 8].slice(0, an.crans.v).map(x => line([x, zc + Rm + r - 1.2], [x, zc + Rm + r + 0.2], 'outline'));
    const front = [{ t: 'poly', pts: ring(Rm + r), cls: 'brass' }, { t: 'poly', pts: ring(Rm - r), cls: 'glass' }, ...notches, rect(-ol / 2, 0, ol / 2, oh, 'brass2'), rect(-2.5, 0, 2.5, oh, 'hidden'), line([0, -6], [0, an.D.v + oh], 'axis')];
    const side = [rect(-r, zc - Rm - r, r, zc + Rm + r, 'cut'), rect(-ol / 2, 0, ol / 2, oh, 'cut'), rect(-4.5, 0, 4.5, oh * 0.7, 'glass'), line([0, -6], [0, an.D.v + oh], 'axis')];
    return sheet({ id: 'anneau', title: 'Anneau à noix et crans de réglage — EXISTANT (achat)', titleEn: 'Suspension loop with tapped ball and levelling notches — OFF-THE-SHELF', views: [
      { name: 'Vue de face', nameEn: 'Front view', shapes: front, dims: [dim([-Rm - r, zc], [Rm + r, zc], -zc - 8, lab('Ø' + an.D.v, 'M')), dim([Rm - r, zc], [Rm + r, zc], 6, lab(String(an.w.v), 'M')), dim([ol / 2, 0], [ol / 2, oh], -6, lab('noix Ø' + ol + ' × ' + oh, 'M')), note(10, -14, lab('noix M10 percée (câble), vissée en haut de la tige, ' + an.crans.v + ' crans', 'M'), { size: 0.7 })] },
      { name: 'Vue de côté — coupe', nameEn: 'Side view — section', shapes: side, dims: [] },
      { name: 'Vue de dessus', nameEn: 'Top view', shapes: [rect(-Rm - r, -r, Rm + r, r, 'brass'), circ(0, 0, ol / 2, 'brass2')], dims: [] }],
      info: [['Matière / material', 'laiton / brass'], ['Achat / sourcing', 'commerce ou métallier'], ['Qté par montage / qty', '1'], ['Crans en haut', 'réglage de l’équilibre : la boucle du filin se cale dans un cran [C]']] });
  }
  function rosaceSheet() {
    const ro = P.rosace, R = ro.D.v / 2, co = ro.collar, hO = Math.min(R - 1, ro.H.v - R), ft = Math.acos(hO / R), zc = R + co.L, rt = ro.tube.d / 2 + 0.5, oD = 2 * R * Math.sin(ft);
    const pts = [];
    for (let i = 0; i <= 30; i++) { const f = Math.PI - (Math.PI - ft) * i / 30; pts.push([Math.max(rt, R * Math.sin(f)), zc + R * Math.cos(f)]); }
    for (let i = 30; i >= 0; i--) { const f = Math.PI - (Math.PI - ft) * i / 30; pts.push([Math.max(rt, (R - 0.8) * Math.sin(f)), zc + (R - 0.8) * Math.cos(f) + (i === 0 ? 0.8 : 0)]); }
    const cpts = [[rt - 0.5, 0], [co.d / 2, 0], [co.d / 2, co.L + 2], [rt - 0.5, co.L + 2]];
    const lv = latheViews(pts, 'brass'), lc = latheViews(cpts, 'brass2');
    const ztop = zc + R * Math.cos(ft), screw = rect(co.d / 2, co.L / 2 - 2, co.d / 2 + 4, co.L / 2 + 2, 'brass2');
    return sheet({ id: 'rosace', title: 'Rosace (modèle à choisir) + tube et bague de serrage', titleEn: 'Canopy (catalogue model) + tube and set-screw collar', views: [
      { name: 'Vue de face', nameEn: 'Front view', shapes: lv.front.concat(lc.front, [screw]), dims: [
        dim([-R, zc], [R, zc], -(R + co.L + 14), lab('Ø' + ro.D.v, 'M')), dim([-oD / 2, ztop], [oD / 2, ztop], 8, lab('ouverture Ø' + f1(oD), 'Q')),
        dim([R, co.L], [R, ztop], -12, lab('H ' + ro.H.v, 'M')), dim([-co.d / 2, 0], [co.d / 2, 0], -8, lab('bague Ø' + co.d + ' × ' + co.L, 'M')),
        note(co.d / 2 + 6, co.L / 2 - 1, 'vis pointeau M3 / M3 set screw ' + TAG.M, { size: 0.7 }), note(-R, -26, 'Forme d’après l’original : à remplacer par le modèle choisi chez le fournisseur ' + TAG.Q, { size: 0.7 })] },
      { name: 'Vue de côté — coupe A-A', nameEn: 'Side view — section A-A', shapes: lv.side.concat(lc.side), dims: [note(-R, -10, 'le filin passe dans le tube, crochet au plafond / wire runs through tube', { size: 0.7 })] },
      { name: 'Vue de dessus', nameEn: 'Top view', shapes: [circ(0, 0, R, 'brass'), circ(0, 0, oD / 2, 'outline'), circ(0, 0, rt, 'outline')], dims: [] }],
      info: [['Rosace', 'catalogue du fournisseur, à choisir [C]'], ['Tube + bague', 'tube Ø' + ro.tube.d + ' × ' + ro.tube.L + ', fileté 10 mm en bout, anneau vissé pour le plafond [M]'], ['Qté par montage / qty', '1'], ['Filin', 'Ø' + P.filin.d.v + ', boucle sertie, 1000 à l’origine, longueur au choix du client [M]']] });
  }

  /* ---------- planche ensemble ---------- */
  function ensembleViews(asm, cut) {
    const shapes = [];
    let zTopShown = -1e9;
    for (const p of asm.parts) {
      const base = p.mat === 'socket' ? 'steel' : (p.mat === 'brass2' ? 'brass2' : 'brass');
      const cls = p.mat === 'glass' ? (cut ? 'glasscut' : 'glass') : (cut && p.kind === 'lathe' ? 'cut' : base);
      if (p.kind === 'lathe') {
        if (p.id === 'globe' && !cut) {
          const outer = p.pts.slice(0, p.pts.length / 2);
          shapes.push({ t: 'poly', pts: half(outer, 1).concat(half(outer, -1).reverse()), cls: 'glass' });
        } else { shapes.push({ t: 'poly', pts: half(p.pts, 1), cls }); shapes.push({ t: 'poly', pts: half(p.pts, -1), cls }); }
        p.pts.forEach(q => { zTopShown = Math.max(zTopShown, q[1]); });
      } else if (p.kind === 'rod') {
        const c = Math.cos(p.ang), sn = Math.sin(p.ang);
        if (Math.abs(c) > 0.05) shapes.push(rect(c * p.r0, p.z - p.d / 2, c * p.r1, p.z + p.d / 2, 'brass2'));
        else if (sn < 0 && !cut) shapes.push(circ(0, p.z, p.d / 2, 'brass2'));
      } else if (p.kind === 'nut') shapes.push(rect(-p.s / 2, p.z0, p.s / 2, p.z1, 'brass2'));
      else if (p.kind === 'torus') {
        if (!cut) { const n = 40, o = [], i2 = []; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; o.push([(p.R + p.r) * Math.cos(a), p.z + (p.R + p.r) * Math.sin(a)]); i2.push([(p.R - p.r) * Math.cos(a), p.z + (p.R - p.r) * Math.sin(a)]); } shapes.push({ t: 'poly', pts: o, cls: 'brass' }, { t: 'poly', pts: i2, cls: 'glass' }); }
        else shapes.push(rect(-p.r, p.z - p.R - p.r, p.r, p.z + p.R + p.r, 'cut'));
      }
    }
    shapes.push(axisV(asm.zBottom, zTopShown));
    // coupure du filin (longueur au choix du client)
    const zc = (asm.zRingTop + asm.zRosaceBot) / 2;
    shapes.push(line([-12, zc - 4], [12, zc + 2], 'thin'), line([-12, zc], [12, zc + 6], 'thin'));
    return { shapes, zTopShown, zc };
  }

  function ensembleSheet(Dg, Rc, label, A, nS, tag) {
    A = A || P.opening.v;
    const asm = G.assembly(Dg, Rc, A, nS), g = asm.g, ft = asm.ft, fv = ensembleViews(asm, false), sv = ensembleViews(asm, true);
    const rC = G.lipD(asm.dD) / 2, rDm = P.dome.D.v / 2, matched = Math.abs(ft.Rc - Dg / 2) < 0.01;
    const dims = [
      dim([-g.R, g.center], [g.R, g.center], -g.R - 18, lab('Globe Ø' + Dg, 'C')),
      dim([-g.a, 0], [g.a, 0], -g.d * 0.35 - 30, lab('Ouverture / opening Ø' + A, 'C')),
      dim([-rDm, ft.apexOut], [rDm, ft.apexOut], 14 + P.molete.H.v, lab('Lèvre Ø' + G.lipD(asm.dD) + ', coupelle Ø' + P.dome.D.v, 'P')),
      dim([g.R, 0], [g.R, ft.apexOut], -12, lab(f1(ft.apexOut), 'K')),
      dim([-asm.dD / 2, asm.zDrumBot], [-asm.dD / 2, asm.zDrumTop], 10, lab(String(P.disque.H.v), 'C')),
      dim([P.douille.D.v / 2, asm.zDouilleBot], [P.douille.D.v / 2, asm.zDrumBot], -g.R * 0.7, lab(f1(asm.zDrumBot - asm.zDouilleBot), 'K')),
      dim([g.R, g.bottom], [g.R, 0], -12, lab(f1(-g.bottom), 'K')),
      note(16, fv.zc + 2, 'filin raccourci — longueur au choix du client / wire length to suit', { size: 0.75 })
    ];
    if (!matched) {
      const r = ft.gapRim > ft.gapEdge ? rC : g.a, gp = Math.max(ft.gapRim, ft.gapEdge);
      dims.push(note(-g.R, g.bottom - 48, 'JOUR / GAP max ' + f1(gp) + ' mm ' + (ft.gapRim > ft.gapEdge ? 'au bord de la lèvre (r=' + rC + ')' : 'au bord de l’ouverture (r=' + f1(g.a) + ')') + ' [=]', { size: 0.95, cls: 'warn' }));
      fv.shapes.push(circ(r, ft.zc + Math.sqrt(ft.Rc * ft.Rc - r * r) - gp / 2, 8, 'gap'), circ(-r, ft.zc + Math.sqrt(ft.Rc * ft.Rc - r * r) - gp / 2, 8, 'gap'));
    }
    const dv = P.dome.vent;
    const top = [circ(0, 0, g.R, 'glass'), circ(0, 0, g.a, 'hidden'), circ(0, 0, asm.dD / 2, 'hidden'), circ(0, 0, rDm, 'brass'), circ(0, 0, rC, 'hidden'),
      circ(0, 0, P.molete.D.v / 2, 'brass2'), line([-g.R - 4, 0], [g.R + 4, 0], 'axis'), line([0, -g.R - 4], [0, g.R + 4], 'axis')];
    for (let k = 0; k < dv.n; k++) { const a = k * 2 * Math.PI / dv.n; top.push(circ(dv.r * Math.cos(a), dv.r * Math.sin(a), dv.d / 2, 'outline')); }
    const nS2 = nS || P.disque.nScrews.v; for (let k = 0; k < nS2; k++) { const a = k * 2 * Math.PI / nS2, r0 = asm.tip - asm.VL - P.vis.headH.v; top.push(line([r0 * Math.cos(a), r0 * Math.sin(a)], [asm.tip * Math.cos(a), asm.tip * Math.sin(a)], 'hidden')); }
    return sheet({
      id: 'ensemble-' + label, title: 'Ensemble — globe Ø' + Dg + ', ouverture Ø' + A + ', tambour Ø' + asm.dD + ', lèvre R' + f1(ft.Rc) + ', coupelle R' + f1(Rc + P.jupe.t.v) + ' — ' + tag,
      titleEn: 'Assembly — Ø' + Dg + ' globe, Ø' + A + ' opening, drum Ø' + asm.dD + ' with lip R' + f1(ft.Rc) + ', dome R' + f1(Rc + P.jupe.t.v) + ' — glass shown transparent',
      views: [
        { name: 'Vue de face (verre transparent)', nameEn: 'Front view (glass transparent)', shapes: fv.shapes, dims },
        { name: 'Vue de côté — coupe A-A', nameEn: 'Side view — section A-A', shapes: sv.shapes, dims: [] },
        { name: 'Vue de dessus (rosace retirée)', nameEn: 'Top view (canopy removed)', shapes: top, dims: [note(-g.R * 0.6, -g.R - 12, 'pointillés = pièces cachées / dashed = hidden', { size: 0.75 })] }
      ],
      info: [['Ouverture de calcul', 'Ø' + A + ' (cahier) · tambour Ø' + asm.dD], ['Bombage lèvre / lip R', f1(Rc) + (matched ? ' = rayon globe' : '') + ' [P]'],
        ['Contact verre / glass contact', 'r = ' + f1(ft.contactR) + ' mm [=]'], ['Jour lèvre / bord coupelle', f1(Math.max(ft.gapRim, ft.gapEdge)) + ' / ' + f1(ft.gapDome) + ' mm [=]'],
        ['Course vis / screw reach', f1(asm.tip - asm.dD / 2) + ' mm, vis M4×' + asm.VL + ' [=]'], ['Vis sous le bord du verre', f1(asm.tip - A / 2) + ' mm au-delà de l’ouverture [=]']]
    });
  }

  function allSheets() {
    return [
      { key: 'ensemble-350', group: 'Ensembles recommandés', svg: ensembleSheet(350, 170, '350', 170, 4, 'recommandé') },
      { key: 'ensemble-350-petite', group: 'Ensembles recommandés', svg: ensembleSheet(350, 170, '350-petite', 120, 4, 'petite ouverture') },
      { key: 'ensemble-400', group: 'Ensembles recommandés', svg: ensembleSheet(400, 205, '400', 185, 4, 'plus grande ouverture (XXXVII)') },
      { key: 'ensemble-450', group: 'Ensembles recommandés', svg: ensembleSheet(450, 205, '450', 170, 4, 'recommandé') },
      { key: 'tambour-155-R195', group: 'Pièces à fabriquer', svg: tambourSheet(155, 195) },
      { key: 'tambour-110-R170', group: 'Pièces à fabriquer', svg: tambourSheet(110, 170) },
      { key: 'coupelle-R171', group: 'Pièces à fabriquer', svg: domeSheet(170) },
      { key: 'coupelle-R206', group: 'Pièces à fabriquer', svg: domeSheet(205) },
      { key: 'tige', group: 'Pièces à fabriquer', svg: tigeSheet() },
      { key: 'tambour-155-R195-3vis', group: 'Variante proposée', svg: tambourSheet(155, 195, 3) },
      { key: 'visserie', group: 'Pièces du commerce', svg: visserieSheet() },
      { key: 'douille', group: 'Pièces du commerce', svg: douilleSheet() },
      { key: 'anneau', group: 'Pièces du commerce', svg: anneauSheet() },
      { key: 'rosace', group: 'Pièces du commerce', svg: rosaceSheet() }
    ];
  }

  const D = { allSheets, ensembleSheet, tambourSheet, domeSheet };
  if (typeof module !== 'undefined' && module.exports) module.exports = D; else root.D = D;
})(this);
