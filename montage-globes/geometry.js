/* Montage laiton globes Murano — géométrie paramétrée (mm).
   Repère : axe z vertical, z = 0 au plan de l'ouverture du globe (bord extérieur).
   Statuts : C = croquis 15/12 (à confirmer), P = proposition Claude (à valider),
             Q = inconnu, dessiné indicatif (à mesurer sur l'original), K = calculé. */
(function (root) {
  const S = {
    C: 'croquis 15/12 — À CONFIRMER',
    P: 'proposition Claude — à valider',
    Q: 'inconnu — dessin indicatif, À MESURER sur l’original',
    K: 'calculé'
  };
  const P = {
    glassT: { v: 4, s: 'Q' },                       // épaisseur du verre
    opening: { v: 170, min: 113, max: 185, s: 'C' }, // ouverture du globe
    coupelle: { D: { v: 200, s: 'C' }, t: { v: 1.0, s: 'P' }, hole: { v: 10.5, s: 'P' } },
    // tambour (le « disque » des croquis) : Ø165 × 25, ouvert en haut, fond percé
    disque: { D: { v: 155, s: 'P' }, Dsmall: { v: 110, s: 'C' }, H: { v: 25, s: 'C' }, t: { v: 1.5, s: 'P' }, hole: { v: 10.5, s: 'P' },
              zTop: { v: 0, s: 'P' }, vent: { n: 12, r: 50, d: 6, s: 'Q' },
              boss: { w: 10, h: 10, e: 6, s: 'P' }, nScrews: { v: 4, s: 'C' } },
    vis: { d: { v: 5, s: 'P' }, L: { v: 35, s: 'P' }, Lsmall: { v: 25, s: 'P' }, head: { v: 10, s: 'P' }, headH: { v: 4, s: 'P' },
           z: { v: -8, s: 'P' } },
    douille: { D: { v: 40, s: 'C' }, L: { v: 75, s: 'C' } },          // 100 − 25 du croquis
    tige: { d: { v: 10, s: 'C' }, above: { v: 50, s: 'C' }, below: { v: 10, s: 'P' } }, // 100 − anneau 50
    ecrou: { s: { v: 17, s: 'P' }, h: { v: 8, s: 'P' } },
    anneau: { D: { v: 50, s: 'C' }, w: { v: 5, s: 'Q' } },
    rosace: { D: { v: 100, s: 'Q' }, H: { v: 85, s: 'Q' }, drop: { v: 250, s: 'Q' } }
  };

  const sq = x => Math.sqrt(Math.max(0, x));

  /* Globe : sphère de rayon R, ouverture de diamètre A au sommet. */
  function globe(D, A, tw) {
    const R = D / 2, a = A / 2, d = sq(R * R - a * a), Ri = R - tw;
    return { D, R, a, tw, d, center: -d, bottom: -d - R, zEdgeIn: -d + sq(Ri * Ri - a * a) };
  }

  /* Coupelle de rayon de bombage Rc (face intérieure) posée sur un globe Dg.
     Elle descend jusqu'au contact ; on mesure les jours restants. */
  function fit(Dg, A, Rc, Dc) {
    Dc = Dc || P.coupelle.D.v;
    const g = globe(Dg, A, P.glassT.v), rr = Dc / 2;
    let zc = -Infinity, cr = g.a;
    for (let i = 0; i <= 600; i++) {
      const r = g.a + (rr - g.a) * i / 600;
      const v = (g.center + sq(g.R * g.R - r * r)) - sq(Rc * Rc - r * r);
      if (v > zc + 1e-9) { zc = v; cr = r; }
    }
    const gap = r => zc + sq(Rc * Rc - r * r) - (g.center + sq(g.R * g.R - r * r));
    return {
      Rc, zc, contactR: cr, gapEdge: gap(g.a), gapRim: gap(rr),
      apexIn: zc + Rc, apexOut: zc + Rc + P.coupelle.t.v,
      fleche: Rc - sq(Rc * Rc - rr * rr), overlap: rr - g.a
    };
  }

  /* Profils (r, z) pour révolution */
  function globeProfile(g, n) {
    n = n || 64; const pts = [], Ri = g.R - g.tw;
    const f0 = Math.asin(g.a / g.R), f1 = Math.asin(Math.min(1, g.a / Ri));
    for (let i = 0; i <= n; i++) { const f = f0 + (Math.PI - f0) * i / n; pts.push([g.R * Math.sin(f), g.center + g.R * Math.cos(f)]); }
    for (let i = n; i >= 0; i--) { const f = f1 + (Math.PI - f1) * i / n; pts.push([Ri * Math.sin(f), g.center + Ri * Math.cos(f)]); }
    return pts;
  }
  function coupelleProfile(ft, n) {
    n = n || 40; const pts = [], t = P.coupelle.t.v, r0 = P.coupelle.hole.v / 2, r1 = P.coupelle.D.v / 2, R = ft.Rc;
    for (let i = 0; i <= n; i++) { const r = r0 + (r1 - r0) * i / n; pts.push([r, ft.zc + sq(R * R - r * r)]); }
    for (let i = n; i >= 0; i--) { const r = r0 + (r1 - r0) * i / n; pts.push([r, ft.zc + sq((R + t) ** 2 - r * r)]); }
    return pts;
  }

  /* Rayon intérieur du verre à la hauteur z */
  function innerR(g, z) { const Ri = g.R - g.tw, h = z - g.center; return sq(Ri * Ri - h * h); }

  /* Liste des pièces positionnées pour un montage (globe Dg + coupelle de rayon Rc) */
  function drumFor(A) { return A < 140 ? P.disque.Dsmall.v : P.disque.D.v; }
  function screwL(dD) { return dD < 140 ? P.vis.Lsmall.v : P.vis.L.v; }
  function assembly(Dg, Rc, A, nS, dD) {
    A = A || P.opening.v; nS = nS || P.disque.nScrews.v; dD = dD || drumFor(A);
    const g = globe(Dg, A, P.glassT.v), ft = fit(Dg, A, Rc);
    const dq = P.disque, v = P.vis, VL = screwL(dD), rD = dD / 2, t = dq.t.v, zT = dq.zTop.v, zB = zT - dq.H.v, bs = dq.boss;
    const parts = [];
    parts.push({ id: 'globe', kind: 'lathe', mat: 'glass', pts: globeProfile(g) });
    parts.push({ id: 'coupelle', kind: 'lathe', mat: 'brass', pts: coupelleProfile(ft) });
    parts.push({ id: 'disque', kind: 'lathe', mat: 'brass', pts: [[dq.hole.v / 2, zB], [rD, zB], [rD, zT], [rD - t, zT], [rD - t, zB + t], [dq.hole.v / 2, zB + t]] });
    for (let k = 0; k < dq.vent.n; k++) parts.push({ id: 'disque', kind: 'dot', ang: k * 2 * Math.PI / dq.vent.n + Math.PI / dq.vent.n, r: rD * 0.62, d: dq.vent.d, z: zB });
    const tip = innerR(g, v.z.v);
    for (let k = 0; k < nS; k++) {
      const ang = k * 2 * Math.PI / nS;
      parts.push({ id: 'disque', kind: 'box', mat: 'brass2', ang, r0: rD - t - bs.e, r1: rD - t, w: bs.w, z0: v.z.v - bs.h / 2, z1: v.z.v + bs.h / 2 });
      parts.push({ id: 'vis', kind: 'rod', mat: 'brass2', ang, r0: tip - VL, r1: tip, d: v.d.v, z: v.z.v });
      parts.push({ id: 'vis', kind: 'rod', mat: 'brass2', ang, r0: tip - VL - v.headH.v, r1: tip - VL, d: v.head.v, z: v.z.v, knurl: true });
    }
    const dl = P.douille;
    parts.push({ id: 'douille', kind: 'lathe', mat: 'brass', pts: [[0, zB], [dl.D.v / 2 - 1, zB], [dl.D.v / 2, zB - 2], [dl.D.v / 2, zB - dl.L.v], [dl.D.v / 2 - 1.5, zB - dl.L.v], [dl.D.v / 2 - 1.5, zB - 3], [0, zB - 3]] });
    const tg = P.tige, zTb = zB - tg.below.v, zTt = ft.apexOut + tg.above.v;
    parts.push({ id: 'tige', kind: 'lathe', mat: 'brass2', pts: [[3, zTb], [tg.d.v / 2, zTb], [tg.d.v / 2, zTt], [3, zTt]] });
    const e = P.ecrou;
    parts.push({ id: 'ecrou', kind: 'nut', mat: 'brass2', s: e.s.v, z0: zB + t, z1: zB + t + e.h.v });
    parts.push({ id: 'ecrou', kind: 'nut', mat: 'brass2', s: e.s.v, z0: ft.apexOut, z1: ft.apexOut + e.h.v });
    const an = P.anneau, Rm = (an.D.v - an.w.v) / 2, zA = zTt + Rm;
    parts.push({ id: 'anneau', kind: 'torus', mat: 'brass', R: Rm, r: an.w.v / 2, z: zA });
    const ro = P.rosace, zR = zA + Rm + an.w.v / 2 + ro.drop.v;
    parts.push({ id: 'cable', kind: 'lathe', mat: 'cable', pts: [[0, zA + Rm], [2, zA + Rm], [2, zR], [0, zR]] });
    const rp = [], n = 24;
    for (let i = 0; i <= n; i++) { const f = (Math.PI / 2) * i / n; rp.push([(ro.D.v / 2) * Math.sin(f), zR + ro.H.v - ro.H.v * Math.cos(f)]); }
    rp.push([0, zR + ro.H.v]);
    parts.push({ id: 'rosace', kind: 'lathe', mat: 'brass', pts: [[0, zR]].concat(rp) });
    return { g, ft, parts, tip, dD, VL, zTop: zR + ro.H.v, zBottom: g.bottom, zTigeTop: zTt, zTigeBot: zTb, zDrumBot: zB };
  }

  /* Course de vis nécessaire : du tambour au verre, à la hauteur des vis */
  function screwReach(Dg, A, dD) { dD = dD || drumFor(A); const g = globe(Dg, A, P.glassT.v); return innerR(g, P.vis.z.v) - dD / 2; }

  const G = { S, P, globe, fit, innerR, drumFor, screwL, assembly, globeProfile, coupelleProfile, screwReach };
  if (typeof module !== 'undefined' && module.exports) module.exports = G; else root.G = G;
})(this);
