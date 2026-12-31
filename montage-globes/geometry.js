/* Montage laiton globes Murano — géométrie paramétrée (mm).
   v4 : redessiné d'après les pièces originales photographiées par Max le 16/12.
   Repère : axe z vertical, z = 0 au plan de l'ouverture du globe (bord extérieur).
   v6 : cotes de l'original mesurées par Max (fiche de relevé), statut M.
   Statuts : M = mesuré sur l'original par Max, C = croquis 15/12 ou cahier (à confirmer), O = vu sur l'original, cote estimée sur photo (À MESURER),
             P = proposition Claude (à valider), Q = inconnu (dessin indicatif), K = calculé. */
(function (root) {
  const S = {
    C: 'croquis 15/12 ou cahier — À CONFIRMER',
    M: 'mesuré sur l’original (relevé de Max)',
    O: 'vu sur l’original, cote estimée sur photo — À MESURER',
    P: 'proposition Claude — à valider',
    Q: 'inconnu — dessin indicatif',
    K: 'calculé'
  };
  const P = {
    glassT: { v: 4, s: 'Q' },                        // épaisseur du verre
    opening: { v: 170, min: 113, max: 185, s: 'C' },  // ouverture du globe
    // Lèvre : retour bombé embouti/repoussé d'une pièce avec le tambour, posé sur le dessus du globe.
    // La lèvre empêche seulement le tambour de tomber dans le globe (la coupelle repose sur le verre, précision de Max).
    // Original : 20 à 22 mm de large. Ø200 sur le tambour Ø155 (22,5 de large, 7,5 mm sur le verre à l'ouverture 185), choix de Max le 31/12,
    // Ø150 sur le tambour Ø110 (20 de large, ≥ 12,5 mm sur le verre à l'ouverture 125), choix de Max le 31/12.
    jupe: { D: { v: 200, s: 'C' }, Dsmall: { v: 150, s: 'C' }, t: { v: 0.8, s: 'M' }, R: { v: 195, s: 'C' }, Rsmall: { v: 170, s: 'C' } },  // un seul bombage par tambour
    // Tambour : cylindre ouvert en haut, fond percé, plongé dans l'ouverture du globe
    // Original mesuré : Ø157 × 22, tôle 0,8, lèvre Ø200 (20 de large, 5 de retombée), 24 trous Ø6 sur Ø115, trou central Ø12.
    disque: { D: { v: 155, s: 'P' }, Dsmall: { v: 110, s: 'C' }, H: { v: 27, s: 'C' }, t: { v: 0.8, s: 'M' }, hole: { v: 12.5, s: 'P' },
              vent: { n: 12, nSmall: 12, rk: 0.73, d: 8, s: 'P' },
              insert: { d: 8, L: 5, s: 'M' }, nScrews: { v: 4, s: 'M' } },
    // Vis de serrage : vis moletées horizontales, tête à l'intérieur du tambour, à 90°.
    // Axe des vis sous le haut du tambour : plus bas = le bout des vis passe plus loin sous le bord du verre.
    // Original mesuré : M4 × 28, tête moletée Ø6 × 8, bout conique.
    vis: { d: { v: 4, s: 'M' }, L: { v: 55, s: 'C' }, Lsmall: { v: 35, s: 'P' }, head: { v: 6, s: 'M' }, headH: { v: 8, s: 'M' },
           z: { v: -18, s: 'C' }, zSmall: { v: -14, s: 'P' } },
    // Dôme (coupelle) : bombé brossé, trou central + 6 trous d'aération, posé sur la lèvre, serré par l'écrou moleté
    // Original mesuré : Ø222, flèche 34 (rayon ≈ 198), 1 mm, bord droit, trou central Ø14, 6 trous Ø10 sur Ø80.
    dome: { D: { v: 240, s: 'P' }, t: { v: 1.0, s: 'M' }, hole: { v: 14, s: 'M' }, vent: { n: 6, r: 40, d: 10, s: 'M' } },
    molete: { D: { v: 18, s: 'M' }, H: { v: 10, s: 'M' } },          // écrou rond moleté M12, face conique
    // Écrous six pans M12 minces sous et sur le fond, clé de 18 (Max). Tous les filetages en pas standard (choix de Max).
    ecrou: { s: { v: 18, s: 'M' }, h: { v: 3, s: 'M' } },
    nipple: { v: 10, s: 'P' },                                       // bout de tige vissé dans la douille (pas de raccord sur l'original)
    douille: { D: { v: 45, s: 'M' }, L: { v: 102, s: 'M' } },        // douille E27 métal, taraudée M12
    // Tige creuse sur mesure, mesurée : 150 de long, M12 sur 60 (douille, tambour, coupelle, écrou moleté),
    // puis Ø9 sur 85 jusqu'à la noix, filetée M9 sur les 10 derniers mm. Alésage Ø7 pour le câble.
    // Choix de Max le 31/12 : corps M12 × 1,75 ISO, bouts M10 × 1 (pas luminaire) pour la douille, la bague de terre et la noix.
    // Proposition v6 : M12 sur 70 (au lieu de 60) pour que l'écrou moleté reste sur le filetage avec le tambour Ø155 à lèvre, 160 de long au total.
    tige: { d: { v: 12, s: 'M' }, dThin: { v: 10, s: 'C' }, dEnd: { v: 10, s: 'C' }, Lthick: { v: 75, s: 'C' }, L: { v: 162, s: 'C' }, top: { v: 10, s: 'M' }, bore: { v: 7, s: 'M' } },
    anneau: { D: { v: 80, s: 'M' }, w: { v: 8, s: 'M' }, olive: { v: 20, s: 'M' }, oliveH: { v: 15, s: 'M' }, crans: { v: 5, s: 'M' } },
    filin: { show: { v: 120, s: 'Q' }, d: { v: 1.5, s: 'M' }, L: { v: 1000, s: 'M' } },  // longueur réelle au choix du client
    // Rosace mesurée : Ø120 × 100 de haut, ouverture non mesurée ; tube Ø13 × 145 ; collier Ø17 × 7, vis pointeau M3.
    rosace: { D: { v: 120, s: 'M' }, H: { v: 100, s: 'M' }, tube: { d: 13, L: 145, s: 'M' }, collar: { d: 17, L: 7, s: 'M' } }
  };

  const sq = x => Math.sqrt(Math.max(0, x));

  /* Globe : sphère de rayon R, ouverture de diamètre A au sommet. */
  function globe(D, A, tw) {
    const R = D / 2, a = A / 2, d = sq(R * R - a * a), Ri = R - tw;
    return { D, R, a, tw, d, center: -d, bottom: -d - R, zEdgeIn: -d + sq(Ri * Ri - a * a) };
  }

  /* Jupe de rayon de bombage Rc (face intérieure) posée sur un globe Dg : on la descend jusqu'au contact. */
  function fit(Dg, A, Rc, Dc) {
    Dc = Dc || lipD(drumFor(A));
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
      fleche: Rc - sq(Rc * Rc - rr * rr), overlap: rr - g.a,
      gapDome: (() => { const r = P.dome.D.v / 2; return zc + sq((Rc + tJ) ** 2 - r * r) - (g.center + sq(g.R * g.R - r * r)); })()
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
    const zTop = ft.zc + sq(R * R - rD * rD), zB = zTop - d.H.v, r0 = d.hole.v / 2, r1 = lipD(dD) / 2;
    const pts = [[r0, zB], [rD, zB], [rD, zTop]];
    for (let i = 1; i <= 30; i++) { const r = rD + (r1 - rD) * i / 30; pts.push([r, ft.zc + sq(R * R - r * r)]); }
    for (let i = 30; i >= 0; i--) { const r = (rD - t) + (r1 - rD + t) * i / 30; pts.push([r, ft.zc + sq((R + tJ) ** 2 - r * r)]); }
    pts.push([rD - t, zB + t], [r0, zB + t]);
    return { pts, zTop, zB };
  }
  function domeProfile(ft) { return capProfile(ft.zcCup ?? ft.zc, (ft.Rcup ?? ft.Rc) + P.jupe.t.v, P.dome.t.v, P.dome.hole.v / 2, P.dome.D.v / 2); }
  /* Montage : tambour à lèvre unique (rayon lipR) posé sur le verre, coupelle de rayon Rc posée sur le verre ou, si elle touche avant, sur la lèvre. */
  function seat(Dg, A, Rc, dD) {
    dD = dD || drumFor(A); Rc = Rc || cupFor(Dg);
    const Rl = lipR(dD), ft = fit(Dg, A, Rl, lipD(dD)), tJ = P.jupe.t.v, tD = P.dome.t.v, Ri = Rc + tJ, g = globe(Dg, A, P.glassT.v);
    const fg = fit(Dg, A, Ri, P.dome.D.v), rD = dD / 2, r1 = lipD(dD) / 2;
    let zl = -Infinity; for (let i = 0; i <= 100; i++) { const r = rD - P.disque.t.v + (r1 - rD + P.disque.t.v) * i / 100; zl = Math.max(zl, ft.zc + sq((Rl + tJ) ** 2 - r * r) - sq(Ri * Ri - r * r)); }
    const zcCup = Math.max(fg.zc, zl), rr = P.dome.D.v / 2;
    return Object.assign({}, ft, { Rcup: Rc, zcCup, cupOnLip: zl > fg.zc, apexIn: zcCup + Ri, apexOut: zcCup + Ri + tD,
      gapDome: zcCup + sq(Ri * Ri - rr * rr) - (g.center + sq(g.R * g.R - rr * rr)) }); }

  /* Rayon intérieur du verre à la hauteur z */
  function innerR(g, z) { const Ri = g.R - g.tw, h = z - g.center; return sq(Ri * Ri - h * h); }

  function lipD(dD) { return dD < 140 ? P.jupe.Dsmall.v : P.jupe.D.v; }
  function lipR(dD) { return dD < 140 ? P.jupe.Rsmall.v : P.jupe.R.v; }
  function drumFor(A) { return A < 140 ? P.disque.Dsmall.v : P.disque.D.v; }
  function cupFor(Dg) { return Dg < 380 ? 170 : 205; }
  function screwL(dD) { return dD < 140 ? P.vis.Lsmall.v : P.vis.L.v; }
  function screwZ(dD) { return dD < 140 ? P.vis.zSmall.v : P.vis.z.v; }
  function ventN(dD) { return dD < 140 ? P.disque.vent.nSmall : P.disque.vent.n; }

  /* Pièces positionnées pour un montage (globe Dg, jupe de rayon Rc, ouverture A, nS vis, tambour dD) */
  function assembly(Dg, Rc, A, nS, dD) {
    A = A || P.opening.v; nS = nS || P.disque.nScrews.v; dD = dD || drumFor(A); Rc = Rc || cupFor(Dg);
    const g = globe(Dg, A, P.glassT.v), ft = seat(Dg, A, Rc, dD);
    const dq = P.disque, v = P.vis, VL = screwL(dD), rD = dD / 2, t = dq.t.v, ins = dq.insert;
    const dj = drumJupeProfile(ft, dD), zT = dj.zTop, zB = dj.zB, zS = zT + screwZ(dD);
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
    const dv = P.dome.vent, Rd = ft.Rcup + P.jupe.t.v + P.dome.t.v;
    for (let k = 0; k < dv.n; k++) parts.push({ id: 'dome', kind: 'dot', ang: k * 2 * Math.PI / dv.n, r: dv.r, d: dv.d, z: ft.zcCup + sq(Rd * Rd - dv.r * dv.r) + 0.4 });
    // douille + cache, écrous, tige
    const dl = P.douille, e = P.ecrou, zNb = zB - e.h.v;
    parts.push({ id: 'ecrou', kind: 'nut', mat: 'brass2', s: e.s.v, z0: zB + t, z1: zB + t + e.h.v });
    parts.push({ id: 'ecrou', kind: 'nut', mat: 'brass2', s: e.s.v, z0: zNb, z1: zB });
    const zDl = zNb - 2;
    parts.push({ id: 'douille', kind: 'lathe', mat: 'socket', pts: [[0, zDl], [dl.D.v / 2 - 1, zDl], [dl.D.v / 2, zDl - 2], [dl.D.v / 2, zDl - dl.L.v], [dl.D.v / 2 - 1, zDl - dl.L.v], [dl.D.v / 2 - 1, zDl - 3], [0, zDl - 3]] });
    const mo = P.molete, zMo = ft.apexOut, tg = P.tige, rT = tg.d.v / 2, rt = tg.dThin.v / 2;
    const zTb = zNb - P.nipple.v, zSh = zTb + tg.Lthick.v, zTt = zTb + tg.L.v;
    parts.push({ id: 'tige', kind: 'lathe', mat: 'brass2', pts: [[tg.bore.v / 2, zTb], [tg.dEnd.v / 2, zTb], [tg.dEnd.v / 2, zTb + P.nipple.v], [rT, zTb + P.nipple.v], [rT, zSh], [rt, zSh + 1], [rt, zTt], [tg.bore.v / 2, zTt]] });
    parts.push({ id: 'molete', kind: 'lathe', mat: 'brass2', knurl: true, pts: [[rt, zMo], [mo.D.v / 2 - 3, zMo], [mo.D.v / 2, zMo + 3], [mo.D.v / 2, zMo + mo.H.v], [rt, zMo + mo.H.v]] });
    // anneau à noix taraudée vissée en haut de la tige ; crans de réglage en haut de l'anneau
    const an = P.anneau, ol = an.olive.v, oh = an.oliveH.v, Rm = (an.D.v - an.w.v) / 2, zOl = zTt - tg.top.v;
    const olp = []; for (let i = 0; i <= 12; i++) { const f = Math.PI * i / 12; olp.push([Math.max(2.5, (ol / 2) * Math.sin(f)), zOl + oh / 2 - (oh / 2) * Math.cos(f)]); }
    parts.push({ id: 'anneau', kind: 'lathe', mat: 'brass', pts: [[2.5, zOl]].concat(olp).concat([[2.5, zOl + oh]]) });
    const zA = zOl + oh - 1 + Rm, zAt = zA + Rm + an.w.v / 2;
    parts.push({ id: 'anneau', kind: 'torus', mat: 'brass', R: Rm, r: an.w.v / 2, z: zA });
    // filin (longueur au choix du client, représenté raccourci) puis rosace : boule ouverte au plafond, tube et bague de serrage
    const ro = P.rosace, Rr = ro.D.v / 2, tu = ro.tube, co = ro.collar, zTu0 = zAt + P.filin.show.v, zCb = zTu0 + tu.L - 10;
    parts.push({ id: 'filin', kind: 'lathe', mat: 'cable', pts: [[0, zAt - an.w.v / 2], [P.filin.d.v / 2, zAt - an.w.v / 2], [P.filin.d.v / 2, zTu0 + 5], [0, zTu0 + 5]] });
    const hOpen = Math.min(Rr - 1, ro.H.v - Rr), zRc = zCb + Rr, zRtop = zRc + hOpen, fTop = Math.acos(hOpen / Rr);
    const rp = []; for (let i = 0; i <= 30; i++) { const f = Math.PI - (Math.PI - fTop) * i / 30; rp.push([Math.max(tu.d / 2, Rr * Math.sin(f)), zRc + Rr * Math.cos(f)]); }
    const rpi = rp.slice().reverse().map(p => [Math.max(tu.d / 2, p[0] - 0.8), p[1] + (p[1] < zRc ? 0.8 : 0)]);
    parts.push({ id: 'rosace', kind: 'lathe', mat: 'brass', pts: rp.concat(rpi) });
    parts.push({ id: 'rosace', kind: 'lathe', mat: 'brass2', pts: [[3, zTu0], [tu.d / 2, zTu0], [tu.d / 2, zCb + 12], [3, zCb + 12]] });
    parts.push({ id: 'rosace', kind: 'lathe', mat: 'brass', pts: [[tu.d / 2, zCb - co.L], [co.d / 2, zCb - co.L], [co.d / 2, zCb + 1], [tu.d / 2, zCb + 1]] });
    parts.push({ id: 'rosace', kind: 'rod', mat: 'brass2', ang: Math.PI / 2, r0: co.d / 2 - 1, r1: co.d / 2 + 3, d: 4, z: zCb - co.L / 2 });
    const zRosaceBot = zTu0;
    return { g, ft, parts, tip, dD, VL, zS, zMolete: zMo, zDrumTop: zT, zDrumBot: zB, zTop: zRtop, zBottom: Math.min(g.bottom, zDl - dl.L.v),
             zTigeTop: zTt, zTigeBot: zTb, zShoulder: zSh, zRingTop: zAt, zRosaceBot, zDouilleBot: zDl - dl.L.v };
  }

  /* Course de vis nécessaire : du tambour au verre, à la hauteur des vis */
  function screwReach(Dg, A, dD, Rc) {
    dD = dD || drumFor(A); Rc = Rc || cupFor(Dg);
    const g = globe(Dg, A, P.glassT.v), Rl = lipR(dD), ft = fit(Dg, A, Rl, lipD(dD)), zT = ft.zc + sq(Rl * Rl - (dD / 2) ** 2);
    return innerR(g, zT + screwZ(dD)) - dD / 2;
  }

  const G = { S, P, globe, fit, seat, innerR, lipD, lipR, drumFor, cupFor, screwL, screwZ, ventN, assembly, globeProfile, capProfile, drumJupeProfile, domeProfile, screwReach };
  if (typeof module !== 'undefined' && module.exports) module.exports = G; else root.G = G;
})(this);
