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
    opening: { v: 180, min: 170, max: 185, s: 'C' }, // ouverture du globe
    coupelle: { D: { v: 200, s: 'C' }, t: { v: 1.0, s: 'P' }, hole: { v: 10.5, s: 'P' } },
    disque: { D: { v: 165, s: 'C' }, t: { v: 2.0, s: 'P' }, hole: { v: 10.5, s: 'P' },
              zTop: { v: -9, s: 'P' }, tabW: { v: 14, s: 'P' }, tabTop: { v: 0, s: 'P' } },
    vis: { d: { v: 5, s: 'P' }, L: { v: 20, s: 'P' }, head: { v: 12, s: 'P' }, headH: { v: 4, s: 'P' },
           z: { v: -2.5, s: 'P' }, nutS: { v: 8, s: 'P' }, nutH: { v: 4, s: 'P' } },
    douille: { D: { v: 40, s: 'C' }, L: { v: 60, s: 'Q' } },
    tige: { d: { v: 10, s: 'C' }, above: { v: 90, min: 80, max: 100, s: 'C' }, below: { v: 10, s: 'P' } },
    ecrou: { s: { v: 17, s: 'P' }, h: { v: 8, s: 'P' } },
    anneau: { D: { v: 35, s: 'Q' }, w: { v: 5, s: 'Q' } },
    rosace: { D: { v: 110, s: 'Q' }, H: { v: 45, s: 'Q' }, drop: { v: 250, s: 'Q' } }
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

  /* Liste des pièces positionnées pour un montage (globe Dg + coupelle de rayon Rc) */
  function assembly(Dg, Rc, A) {
    A = A || P.opening.v;
    const g = globe(Dg, A, P.glassT.v), ft = fit(Dg, A, Rc);
    const dq = P.disque, v = P.vis, rD = dq.D.v / 2, tD = dq.t.v;
    const zDb = dq.zTop.v - tD;
    const parts = [];
    parts.push({ id: 'globe', kind: 'lathe', mat: 'glass', pts: globeProfile(g) });
    parts.push({ id: 'coupelle', kind: 'lathe', mat: 'brass', pts: coupelleProfile(ft) });
    // disque + 4 pattes relevées + écrous brasés + vis
    parts.push({ id: 'disque', kind: 'lathe', mat: 'brass', pts: [[dq.hole.v / 2, zDb], [rD, zDb], [rD, dq.zTop.v], [dq.hole.v / 2, dq.zTop.v]] });
    for (let k = 0; k < 4; k++) {
      const ang = k * Math.PI / 2;
      parts.push({ id: 'disque', kind: 'box', mat: 'brass', ang, r0: rD - tD, r1: rD, w: dq.tabW.v, z0: zDb, z1: dq.tabTop.v });
      parts.push({ id: 'vis', kind: 'hex', mat: 'brass2', ang, r0: rD - tD - v.nutH.v, r1: rD - tD, s: v.nutS.v, z: v.z.v });
      const tip = g.a; // pointe de vis en appui sur la tranche de l'ouverture
      parts.push({ id: 'vis', kind: 'rod', mat: 'brass2', ang, r0: tip - v.L.v, r1: tip, d: v.d.v, z: v.z.v });
      parts.push({ id: 'vis', kind: 'rod', mat: 'brass2', ang, r0: tip - v.L.v - v.headH.v, r1: tip - v.L.v, d: v.head.v, z: v.z.v, knurl: true });
    }
    // tube douille
    const dl = P.douille, zDl = zDb;
    parts.push({ id: 'douille', kind: 'lathe', mat: 'brass', pts: [[0, zDl], [dl.D.v / 2 - 1, zDl], [dl.D.v / 2, zDl - 2], [dl.D.v / 2, zDl - dl.L.v], [dl.D.v / 2 - 1.5, zDl - dl.L.v], [dl.D.v / 2 - 1.5, zDl - 3], [0, zDl - 3]] });
    // tige filetée creuse
    const tg = P.tige, zTb = zDl - tg.below.v, zTt = ft.apexOut + tg.above.v;
    parts.push({ id: 'tige', kind: 'lathe', mat: 'brass2', pts: [[3, zTb], [tg.d.v / 2, zTb], [tg.d.v / 2, zTt], [3, zTt]] });
    // écrous M10 : sur le disque et sur la coupelle
    const e = P.ecrou;
    parts.push({ id: 'ecrou', kind: 'nut', mat: 'brass2', s: e.s.v, z0: dq.zTop.v, z1: dq.zTop.v + e.h.v });
    parts.push({ id: 'ecrou', kind: 'nut', mat: 'brass2', s: e.s.v, z0: ft.apexOut, z1: ft.apexOut + e.h.v });
    // anneau
    const an = P.anneau, Rm = (an.D.v - an.w.v) / 2, zA = zTt + Rm;
    parts.push({ id: 'anneau', kind: 'torus', mat: 'brass', R: Rm, r: an.w.v / 2, z: zA });
    // câble + rosace
    const ro = P.rosace, zR = zA + Rm + an.w.v / 2 + ro.drop.v;
    parts.push({ id: 'cable', kind: 'lathe', mat: 'cable', pts: [[0, zA + Rm], [2, zA + Rm], [2, zR], [0, zR]] });
    const rp = [], n = 24;
    for (let i = 0; i <= n; i++) { const f = (Math.PI / 2) * i / n; rp.push([(ro.D.v / 2) * Math.sin(f), zR + ro.H.v - ro.H.v * Math.cos(f)]); }
    rp.push([0, zR + ro.H.v]);
    parts.push({ id: 'rosace', kind: 'lathe', mat: 'brass', pts: [[0, zR]].concat(rp) });
    return { g, ft, parts, zTop: zR + ro.H.v, zBottom: g.bottom, zTigeTop: zTt, zTigeBot: zTb };
  }

  /* Course de vis nécessaire selon l'ouverture */
  function screwReach(A) { return A / 2 - P.disque.D.v / 2; }

  const G = { S, P, globe, fit, assembly, globeProfile, coupelleProfile, screwReach };
  if (typeof module !== 'undefined' && module.exports) module.exports = G; else root.G = G;
})(this);
