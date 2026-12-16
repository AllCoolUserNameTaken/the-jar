/* Montage laiton globes Murano — géométrie paramétrée (mm).
   v4 : redessiné d'après les pièces originales photographiées par Max le 16/12.
   Repère : axe z vertical, z = 0 au plan de l'ouverture du globe (bord extérieur).
   Statuts : C = croquis 15/12 ou cahier (à confirmer), O = vu sur l'original, cote estimée sur photo (À MESURER),
             P = proposition Claude (à valider), Q = inconnu (dessin indicatif), K = calculé. */
(function (root) {
  const S = {
    C: 'croquis 15/12 ou cahier — À CONFIRMER',
    O: 'vu sur l’original, cote estimée sur photo — À MESURER',
    P: 'proposition Claude — à valider',
    Q: 'inconnu — dessin indicatif',
    K: 'calculé'
  };
  const P = {
    glassT: { v: 4, s: 'Q' },                        // épaisseur du verre
    opening: { v: 170, min: 113, max: 185, s: 'C' },  // ouverture du globe
    // Jupe : collerette bombée brasée sur le haut du tambour, elle pose sur l'épaule du verre (la « coupelle Ø200 » des croquis)
    jupe: { D: { v: 200, s: 'C' }, t: { v: 1.0, s: 'O' } },
    // Tambour : cylindre ouvert en haut, fond percé, plongé dans l'ouverture du globe
    disque: { D: { v: 155, s: 'P' }, Dsmall: { v: 110, s: 'C' }, H: { v: 25, s: 'C' }, t: { v: 1.0, s: 'O' }, hole: { v: 10.5, s: 'P' },
              vent: { n: 24, nSmall: 16, rk: 0.8, d: 6, s: 'O' },
              insert: { d: 8, L: 5, s: 'O' }, nScrews: { v: 4, s: 'O' } },
    // Vis de serrage : vis moletées, tête à l'intérieur du tambour, radiales, à 90°
    vis: { d: { v: 4, s: 'O' }, L: { v: 35, s: 'P' }, Lsmall: { v: 35, s: 'P' }, head: { v: 7, s: 'O' }, headH: { v: 7, s: 'O' },
           z: { v: -14, s: 'P' } },                    // axe des vis sous le haut du tambour
    // Dôme : coupelle bombée brossée à 7 trous, posée sur la jupe, serrée par l'écrou moleté
    dome: { D: { v: 200, s: 'O' }, t: { v: 1.0, s: 'P' }, hole: { v: 10.5, s: 'P' }, vent: { n: 6, r: 40, d: 12, s: 'O' } },
    molete: { D: { v: 18, s: 'O' }, H: { v: 9, s: 'O' } },          // écrou rond moleté à face conique
    ecrou: { s: { v: 14, s: 'O' }, h: { v: 6, s: 'O' } },            // écrous six pans M10×1 sous et sur le fond
    nipple: { v: 15, s: 'O' },                                       // filetage qui dépasse sous le tambour pour la douille
    douille: { D: { v: 40, s: 'C' }, L: { v: 75, s: 'C' } },         // douille E27 métal + cache
    tige: { d: { v: 10, s: 'C' }, show: { v: 140, s: 'Q' } },        // tube fileté creux ; longueur réelle = hauteur sous plafond
    anneau: { D: { v: 40, s: 'O' }, w: { v: 4, s: 'O' }, olive: { v: 13, s: 'O' } },
    rosace: { D: { v: 110, s: 'O' }, open: { v: 90, s: 'O' }, collar: { d: 16, L: 14, s: 'O' } }
  };

  const sq = x => Math.sqrt(Math.max(0, x));

  /* Globe : sphère de rayon R, ouverture de diamètre A au sommet. */
  function globe(D, A, tw) {
    const R = D / 2, a = A / 2, d = sq(R * R - a * a), Ri = R - tw;
    return { D, R, a, tw, d, center: -d, bottom: -d - R, zEdgeIn: -d + sq(Ri * Ri - a * a) };
  }

  /* Jupe de rayon de bombage Rc (face intérieure) posée sur un globe Dg : on la descend jusqu'au contact. */
  function fit(Dg, A, Rc, Dc) {
    Dc = Dc || P.jupe.D.v;
    const g = globe(Dg, A, P.glassT.v), rr = Dc / 2;
    let zc = -Infinity, cr = g.a;
    for (let i = 0; i <= 600; i++) {
      const r = g.a + (rr - g.a) * i / 600;
      const v = (g.center + sq(g.R * g.R - r * r)) - sq(Rc * Rc - r * r);
      if (v > zc + 1e-9) { zc = v; cr = r; }
    }
    const gap = r => zc + sq(Rc * Rc - r * r) - (g.center + sq(g.R * g.R - r * r));
    const tJ = P.jupe.t.v, tD = P.dome.t.v;
    return {
      Rc, zc, contactR: cr, gapEdge: gap(g.a), gapRim: gap(rr),
      apexIn: zc + Rc + tJ, apexOut: zc + Rc + tJ + tD,          // dessous et dessus du dôme au centre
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
  function capProfile(zc, R, t, r0, r1, n) {
    n = n || 40; const pts = [];
    for (let i = 0; i <= n; i++) { const r = r0 + (r1 - r0) * i / n; pts.push([r, zc + sq(R * R - r * r)]); }
    for (let i = n; i >= 0; i--) { const r = r0 + (r1 - r0) * i / n; pts.push([r, zc + sq((R + t) ** 2 - r * r)]); }
    return pts;
  }
  /* Tambour à jupe, d'une seule pièce : fond percé + paroi + jupe bombée. */
  function drumJupeProfile(ft, dD) {
    const d = P.disque, rD = dD / 2, t = d.t.v, tJ = P.jupe.t.v, R = ft.Rc;
    const zTop = ft.zc + sq(R * R - rD * rD), zB = zTop - d.H.v, r0 = d.hole.v / 2, r1 = P.jupe.D.v / 2;
    const pts = [[r0, zB], [rD, zB], [rD, zTop]];
    for (let i = 1; i <= 30; i++) { const r = rD + (r1 - rD) * i / 30; pts.push([r, ft.zc + sq(R * R - r * r)]); }
    for (let i = 30; i >= 0; i--) { const r = (rD - t) + (r1 - rD + t) * i / 30; pts.push([r, ft.zc + sq((R + tJ) ** 2 - r * r)]); }
    pts.push([rD - t, zB + t], [r0, zB + t]);
    return { pts, zTop, zB };
  }
  function domeProfile(ft) { return capProfile(ft.zc, ft.Rc + P.jupe.t.v, P.dome.t.v, P.dome.hole.v / 2, P.dome.D.v / 2); }

  /* Rayon intérieur du verre à la hauteur z */
  function innerR(g, z) { const Ri = g.R - g.tw, h = z - g.center; return sq(Ri * Ri - h * h); }

  function drumFor(A) { return A < 140 ? P.disque.Dsmall.v : P.disque.D.v; }
  function cupFor(Dg) { return Dg < 380 ? 175 : 210; }
  function screwL(dD) { return dD < 140 ? P.vis.Lsmall.v : P.vis.L.v; }
  function ventN(dD) { return dD < 140 ? P.disque.vent.nSmall : P.disque.vent.n; }

  /* Pièces positionnées pour un montage (globe Dg, jupe de rayon Rc, ouverture A, nS vis, tambour dD) */
  function assembly(Dg, Rc, A, nS, dD) {
    A = A || P.opening.v; nS = nS || P.disque.nScrews.v; dD = dD || drumFor(A); Rc = Rc || cupFor(Dg);
    const g = globe(Dg, A, P.glassT.v), ft = fit(Dg, A, Rc);
    const dq = P.disque, v = P.vis, VL = screwL(dD), rD = dD / 2, t = dq.t.v, ins = dq.insert;
    const dj = drumJupeProfile(ft, dD), zT = dj.zTop, zB = dj.zB, zS = zT + v.z.v;
    const parts = [];
    parts.push({ id: 'globe', kind: 'lathe', mat: 'glass', pts: globeProfile(g) });
    parts.push({ id: 'tambour', kind: 'lathe', mat: 'brass', pts: dj.pts });
    const nv = ventN(dD);
    for (let k = 0; k < nv; k++) parts.push({ id: 'tambour', kind: 'dot', ang: (k + 0.5) * 2 * Math.PI / nv, r: rD * dq.vent.rk, d: dq.vent.d, z: zB });
    const tip = innerR(g, zS);
    for (let k = 0; k < nS; k++) {
      const ang = k * 2 * Math.PI / nS;
      parts.push({ id: 'tambour', kind: 'rod', mat: 'brass2', ang, r0: rD - t - ins.L, r1: rD + 0.3, d: ins.d, z: zS });
      parts.push({ id: 'vis', kind: 'rod', mat: 'brass2', ang, r0: tip - VL, r1: tip, d: v.d.v, z: zS });
      parts.push({ id: 'vis', kind: 'rod', mat: 'brass2', ang, r0: tip - VL - v.headH.v, r1: tip - VL, d: v.head.v, z: zS, knurl: true });
    }
    const dm = domeProfile(ft);
    parts.push({ id: 'dome', kind: 'lathe', mat: 'brass', pts: dm });
    const dv = P.dome.vent, Rd = ft.Rc + P.jupe.t.v + P.dome.t.v;
    for (let k = 0; k < dv.n; k++) parts.push({ id: 'dome', kind: 'dot', ang: k * 2 * Math.PI / dv.n, r: dv.r, d: dv.d, z: ft.zc + sq(Rd * Rd - dv.r * dv.r) + 0.4 });
    // douille + cache, écrous, tige
    const dl = P.douille, e = P.ecrou, zNb = zB - e.h.v;
    parts.push({ id: 'ecrou', kind: 'nut', mat: 'brass2', s: e.s.v, z0: zB + t, z1: zB + t + e.h.v });
    parts.push({ id: 'ecrou', kind: 'nut', mat: 'brass2', s: e.s.v, z0: zNb, z1: zB });
    const zDl = zNb - 2;
    parts.push({ id: 'douille', kind: 'lathe', mat: 'socket', pts: [[0, zDl], [dl.D.v / 2 - 1, zDl], [dl.D.v / 2, zDl - 2], [dl.D.v / 2, zDl - dl.L.v], [dl.D.v / 2 - 1, zDl - dl.L.v], [dl.D.v / 2 - 1, zDl - 3], [0, zDl - 3]] });
    const mo = P.molete, zMo = ft.apexOut, tg = P.tige;
    const zTb = zB - P.nipple.v, zTt = zMo + mo.H.v + tg.show.v;
    parts.push({ id: 'tige', kind: 'lathe', mat: 'brass2', pts: [[3, zTb], [tg.d.v / 2, zTb], [tg.d.v / 2, zTt], [3, zTt]] });
    parts.push({ id: 'molete', kind: 'lathe', mat: 'brass2', knurl: true, pts: [[tg.d.v / 2, zMo], [mo.D.v / 2 - 3, zMo], [mo.D.v / 2, zMo + 3], [mo.D.v / 2, zMo + mo.H.v], [tg.d.v / 2, zMo + mo.H.v]] });
    // anneau à olive taraudée vissée en haut de la tige, logé dans la rosace
    const an = P.anneau, ol = an.olive.v, Rm = (an.D.v - an.w.v) / 2, zOl = zTt - 6;
    const olp = []; for (let i = 0; i <= 12; i++) { const f = Math.PI * i / 12; olp.push([Math.max(tg.d.v / 2 - 1, (ol / 2) * Math.sin(f)), zOl + ol / 2 - (ol / 2) * Math.cos(f)]); }
    parts.push({ id: 'anneau', kind: 'lathe', mat: 'brass', pts: [[tg.d.v / 2 - 1, zOl]].concat(olp).concat([[tg.d.v / 2 - 1, zOl + ol]]) });
    const zA = zOl + ol - 1 + Rm;
    parts.push({ id: 'anneau', kind: 'torus', mat: 'brass', R: Rm, r: an.w.v / 2, z: zA });
    // rosace : boule ouverte en haut, bague à vis de pression sur la tige
    const ro = P.rosace, Rr = ro.D.v / 2, hOpen = sq(Rr * Rr - (ro.open.v / 2) ** 2), zRtop = zA + Rm + an.w.v + 4, zRc = zRtop - hOpen;
    const rp = []; const fTop = Math.asin((ro.open.v / 2) / Rr);
    for (let i = 0; i <= 30; i++) { const f = Math.PI - (Math.PI - fTop) * i / 30; rp.push([Math.max(tg.d.v / 2 + 1, Rr * Math.sin(f)), zRc + Rr * Math.cos(f)]); }
    const rpi = rp.slice().reverse().map(p => [Math.max(tg.d.v / 2 + 1, p[0] - 0.8), p[1] + (p[1] < zRc ? 0.8 : 0)]);
    parts.push({ id: 'rosace', kind: 'lathe', mat: 'brass', pts: rp.concat(rpi) });
    const co = ro.collar, zCb = zRc - Rr;
    parts.push({ id: 'rosace', kind: 'lathe', mat: 'brass', pts: [[tg.d.v / 2 + 0.5, zCb - co.L], [co.d / 2, zCb - co.L], [co.d / 2, zCb + 2], [tg.d.v / 2 + 0.5, zCb + 2]] });
    parts.push({ id: 'rosace', kind: 'rod', mat: 'brass2', ang: Math.PI / 2, r0: co.d / 2 - 1, r1: co.d / 2 + 3, d: 4, z: zCb - co.L / 2 });
    return { g, ft, parts, tip, dD, VL, zS, zDrumTop: zT, zDrumBot: zB, zTop: zRtop, zBottom: Math.min(g.bottom, zDl - dl.L.v),
             zTigeTop: zTt, zTigeBot: zTb, zRosaceBot: zCb - co.L, zDouilleBot: zDl - dl.L.v };
  }

  /* Course de vis nécessaire : du tambour au verre, à la hauteur des vis */
  function screwReach(Dg, A, dD, Rc) {
    dD = dD || drumFor(A); Rc = Rc || cupFor(Dg);
    const g = globe(Dg, A, P.glassT.v), ft = fit(Dg, A, Rc), zT = ft.zc + sq(Rc * Rc - (dD / 2) ** 2);
    return innerR(g, zT + P.vis.z.v) - dD / 2;
  }

  const G = { S, P, globe, fit, innerR, drumFor, cupFor, screwL, ventN, assembly, globeProfile, capProfile, drumJupeProfile, domeProfile, screwReach };
  if (typeof module !== 'undefined' && module.exports) module.exports = G; else root.G = G;
})(this);
