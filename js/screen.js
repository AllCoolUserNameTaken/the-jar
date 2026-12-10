// Écran The jar : le bocal de l'année en cours (dépôts), le bocal à ouvrir le 31/12,
// les bocaux déjà ouverts (relecture) et la sauvegarde.
import { kvGet, kvSet } from './db.js';
import * as J from './jar.js';
import { exporter, importer } from './backup.js';
import { esc, dkey, pad, pluriel, toast, vibrate } from './util.js';

const $ = (s, r) => r.querySelector(s);
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const n = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - n);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 864e5 + 1) / 7);
}
const fmtQuand = (ts) => `${new Date(ts).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} à ${new Date(ts).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;

// ---------- dessin du bocal ----------
function papiersSVG(list) {
  const per = list.length > 60 ? 7 : 5;
  const rows = Math.ceil(list.length / per);
  const step = Math.min(12.5, rows > 1 ? 178 / (rows - 1) : 12.5);
  const w = per === 7 ? 24 : 34;
  return list.map((n, i) => {
    const h = J.hash(n.id);
    const row = Math.floor(i / per), col = i % per;
    const x = 52 + col * (156 / (per - 1)) * 0.8 + (row % 2 ? 10 : 0) + ((h % 7) - 3);
    const y = Math.max(84, 266 - row * step + ((h % 5) - 2));
    const r = (h % 44) - 22;
    const c = J.PALETTE[h % J.PALETTE.length];
    return n.avecMedia
      ? `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-${w * 0.4}" y="-${w * 0.45}" width="${w * 0.8}" height="${w * 0.9}" rx="1.5" fill="#fbfbf8" stroke="#000" stroke-opacity=".15"/><rect x="-${w * 0.32}" y="-${w * 0.37}" width="${w * 0.64}" height="${w * 0.6}" fill="${c}"/></g>`
      : `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-${w / 2}" y="-7" width="${w}" height="14" rx="2" fill="${c}" stroke="#000" stroke-opacity=".12"/><path d="M-6 -7 V7" stroke="#000" stroke-opacity=".1"/></g>`;
  }).join('');
}

// `cle` rend les identifiants uniques quand plusieurs bocaux sont à l'écran
const bocalSVG = (list, cle) => `<svg class="jar-svg" viewBox="0 0 240 300" role="img" aria-label="Bocal en verre contenant ${pluriel(list.length, 'souvenir')}">
  <defs><clipPath id="jb-${cle}"><rect x="32" y="72" width="176" height="214" rx="38"/></clipPath>
  <linearGradient id="jg-${cle}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset=".85" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs>
  <ellipse cx="120" cy="290" rx="96" ry="7" fill="var(--ink)" opacity=".12"/>
  <rect x="32" y="72" width="176" height="214" rx="38" fill="var(--jar-glass)" fill-opacity=".55"/>
  <g clip-path="url(#jb-${cle})">${papiersSVG(list)}</g>
  <rect x="32" y="72" width="176" height="214" rx="38" fill="url(#jg-${cle})" stroke="var(--jar-rim)" stroke-width="2.5"/>
  <rect x="56" y="54" width="128" height="22" rx="8" fill="var(--jar-glass)" stroke="var(--jar-rim)" stroke-width="2.5"/>
  <path d="M50 100 Q46 180 52 250" stroke="#fff" stroke-opacity=".6" stroke-width="5" fill="none" stroke-linecap="round"/>
  <g class="jar-lid"><rect x="50" y="30" width="140" height="28" rx="7" fill="var(--accent)"/><rect x="50" y="30" width="140" height="9" rx="5" fill="#fff" fill-opacity=".28"/><path d="M60 50 H180" stroke="#000" stroke-opacity=".15" stroke-width="2"/></g>
</svg>`;

function compteARebours(annee) {
  const ms = J.ouverture(annee).getTime() - Date.now();
  if (ms <= 0) return null;
  return { j: Math.floor(ms / 864e5), h: Math.floor((ms % 864e5) / 36e5), m: Math.floor((ms % 36e5) / 6e4) };
}
const MAX_VOCAL = 300; // secondes
const duree = (s) => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
const fmtCompte = (cd) => `${cd.j} j ${pad(cd.h)} h ${pad(cd.m)} min`;

export async function render(view) {
  let fichiers = [];        // { file, type: 'image'|'video', url }
  let occupe = false;
  let dernier = null;       // { id, at, texte, fichiers }
  let undoTimer = null, undoTick = null;
  let anneeAffichee = null;
  let rec = null;           // enregistrement vocal en cours : { mr, stream, t0, tick, stop }
  await J.rangerAnciens();
  const brouillon = await kvGet('jarBrouillon', '');

  view.innerHTML = `
    <header class="jar-top"><h1 class="hand">The jar</h1><span class="small muted">Sur ce téléphone</span></header>
    <section data-pret></section>
    <section class="jar-courant">
      <h2 class="hand jar-h2">Bocal <span data-annee></span></h2>
      <figure class="jar-fig" data-fig></figure>
      <div class="card jar-depot">
        <div class="jar-wk"><span>Aujourd’hui : <b data-today>0</b> dépôt<span data-pl></span></span><span>Scellé jusqu’au 31/12/<span data-annee></span></span></div>
        <label for="jar-txt" class="small muted jar-lbl">Quelque chose de beau à garder ?</label>
        <textarea id="jar-txt" class="hand jar-txt" maxlength="600" placeholder="Un détail, un moment, une personne…">${esc(brouillon)}</textarea>
        <div class="jar-thumbs" data-thumbs></div>
        <div class="row-btns mt">
          <label class="btn jar-pick">📷 Photo / vidéo<input type="file" accept="image/*,video/*" multiple data-pick></label>
          <button class="btn jar-rec" data-act="rec" ${window.MediaRecorder && navigator.mediaDevices?.getUserMedia ? '' : 'hidden'}>🎙️ Vocal</button>
          <button class="btn primary" data-act="add" disabled>Glisser dans le bocal</button>
        </div>
        <p class="small muted jar-hint" data-hint aria-live="polite"></p>
      </div>
      <div class="jar-openbox"><p data-cd></p></div>
    </section>
    <section data-anciens></section>
    <section class="card jar-save">
      <h3>Sauvegarde</h3>
      <p class="small muted">Un fichier .zip avec tous les bocaux, photos et vidéos. Le texte des souvenirs n’y apparaît pas en clair. À garder hors du téléphone (Google Drive, ordinateur…).</p>
      <div class="row-btns mt">
        <button class="btn" data-act="export">Exporter</button>
        <label class="btn jar-pick">Restaurer<input type="file" accept=".zip,application/zip" data-restore></label>
      </div>
      <p class="small muted jar-hint" data-savemsg aria-live="polite"></p>
    </section>
    <div class="jar-undo" data-undo role="status"><span>Souvenir déposé</span><button class="btn sm" data-act="undo">Annuler <span data-usec></span></button></div>`;

  const txt = $('#jar-txt', view);
  const hint = $('[data-hint]', view);
  const saveMsg = $('[data-savemsg]', view);

  const majBouton = () => { $('[data-act=add]', view).disabled = occupe || !!rec || (!txt.value.trim() && !fichiers.length); };

  // ---------- vocal ----------
  const boutonRec = () => $('[data-act=rec]', view);
  async function demarrerVocal() {
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { hint.textContent = e.name === 'NotAllowedError' ? 'Micro refusé. Autorise-le dans les réglages du site pour enregistrer un vocal.' : 'Impossible d’utiliser le micro.'; return; }
    const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported?.(t));
    const mr = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 64000 } : undefined);
    const morceaux = [];
    mr.ondataavailable = (e) => { if (e.data.size) morceaux.push(e.data); };
    const t0 = Date.now();
    rec = { mr, stream, t0 };
    mr.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      clearInterval(rec?.tick); clearTimeout(rec?.limite);
      const d = (Date.now() - t0) / 1000;
      const annule = rec?.annule;
      rec = null;
      const b = boutonRec(); if (b) { b.classList.remove('on'); b.textContent = '🎙️ Vocal'; }
      if (!annule && morceaux.length && d >= 0.5) {
        const blob = new Blob(morceaux, { type: (mr.mimeType || type || 'audio/webm').split(';')[0] });
        fichiers.push({ file: blob, type: 'audio', url: URL.createObjectURL(blob), duree: d });
        dessinerMiniatures();
        hint.textContent = '';
      }
      majBouton();
    };
    mr.start(1000);
    const b = boutonRec();
    b.classList.add('on');
    const maj = () => { b.textContent = `⏹ Arrêter ${duree((Date.now() - t0) / 1000)} / ${duree(MAX_VOCAL)}`; };
    maj();
    rec.tick = setInterval(maj, 500);
    rec.limite = setTimeout(() => { if (rec?.mr === mr) { mr.stop(); hint.textContent = 'Vocal limité à 5 minutes.'; } }, MAX_VOCAL * 1000);
    hint.textContent = 'Enregistrement… Appuie sur Arrêter quand tu as fini.';
    majBouton();
  }
  const arreterVocal = (annule = false) => { if (rec && rec.mr.state !== 'inactive') { rec.annule = annule; rec.mr.stop(); } };

  const majSauvegarde = async () => {
    const t = await kvGet('derniereSauvegarde', null);
    if (!saveMsg.dataset.busy) saveMsg.textContent = t ? `Dernière sauvegarde : ${fmtQuand(t)}` : 'Aucune sauvegarde pour l’instant.';
  };

  const dessiner = async () => {
    const now = Date.now();
    const annee = J.anneeCourante(now);
    anneeAffichee = annee;
    const [list, n, tous, ouverts] = await Promise.all([J.apercu(annee), J.depotsDuJour(dkey()), J.bocaux(), J.ouverts()]);

    // Bocal de l'année en cours : métadonnées seulement, jamais le contenu
    view.querySelectorAll('[data-annee]').forEach((e) => { e.textContent = annee; });
    $('[data-fig]', view).innerHTML = `${bocalSVG(list, 'c')}<figcaption class="jar-count">${list.length ? `<b>${list.length}</b> souvenir${list.length > 1 ? 's' : ''} dans le bocal` : 'Le bocal est vide. Dépose ton premier souvenir.'}</figcaption>`;
    $('[data-today]', view).textContent = n;
    $('[data-pl]', view).textContent = n > 1 ? 's' : '';
    const cd = compteARebours(annee);
    $('[data-cd]', view).innerHTML = `Scellé jusqu’au 31 décembre ${annee}<br><b class="jar-cd">${cd ? fmtCompte(cd) : ''}</b>`;

    // Bocaux dont la date est passée
    const prets = tous.filter((b) => b.annee !== annee && J.estOuvert(b.annee, now));
    const aOuvrir = prets.filter((b) => !ouverts.includes(b.annee));
    const relire = prets.filter((b) => ouverts.includes(b.annee)).sort((a, b) => b.annee - a.annee);

    const pret = $('[data-pret]', view);
    if (aOuvrir.length) {
      const b = aOuvrir[0];
      pret.innerHTML = `<div class="card jar-hero">
        <p class="hand jar-hero-t">C’est le jour.</p>
        <p class="muted">Le bocal ${b.annee} peut s’ouvrir : ${pluriel(b.n, 'souvenir')} t’attend${b.n > 1 ? 'ent' : ''}.</p>
        <figure class="jar-fig" data-herofig>${bocalSVG(await J.apercu(b.annee), 'h')}</figure>
        <button class="btn primary big" data-act="open" data-y="${b.annee}">🫙 Ouvrir le bocal ${b.annee}</button>
      </div>`;
    } else pret.innerHTML = '';

    $('[data-anciens]', view).innerHTML = relire.length ? `<div class="card"><h3>Bocaux ouverts</h3><ul class="jar-list">${relire.map((b) => `<li><span>Bocal ${b.annee} · ${pluriel(b.n, 'souvenir')}</span><button class="btn sm" data-act="reread" data-y="${b.annee}">Relire</button></li>`).join('')}</ul></div>` : '';
  };

  const dessinerMiniatures = () => {
    $('[data-thumbs]', view).innerHTML = fichiers.map((f, i) => `<div class="jar-th">${f.type === 'audio' ? `<span class="jar-th-ic" aria-hidden="true">🎙️</span><span>vocal ${duree(f.duree)}</span>` : f.type === 'video' ? `<video src="${f.url}" muted playsinline preload="metadata"></video><span>vidéo</span>` : `<img src="${f.url}" alt="">`}<button type="button" data-act="rm" data-i="${i}" aria-label="Retirer ce fichier">×</button></div>`).join('');
  };

  const fermerUndo = (restaure = false) => {
    if (dernier && !restaure) dernier.fichiers.forEach((f) => URL.revokeObjectURL(f.url));
    clearTimeout(undoTimer); clearInterval(undoTick);
    $('[data-undo]', view)?.classList.remove('show');
    dernier = null;
  };

  const montrerUndo = () => {
    const box = $('[data-undo]', view);
    box.classList.add('show');
    const sec = $('[data-usec]', view);
    const tick = () => { if (!dernier) return; const r = Math.ceil((J.UNDO_MS - (Date.now() - dernier.at)) / 1000); sec.textContent = r > 0 ? `(${r})` : ''; };
    tick();
    clearInterval(undoTick); undoTick = setInterval(tick, 250);
    clearTimeout(undoTimer); undoTimer = setTimeout(() => fermerUndo(), J.UNDO_MS);
  };

  txt.addEventListener('input', () => { majBouton(); kvSet('jarBrouillon', txt.value); });

  $('[data-pick]', view).addEventListener('change', (e) => {
    let tropGros = 0, autres = 0;
    for (const f of e.target.files) {
      if (!/^(image|video)\//.test(f.type)) { autres++; continue; }
      if (f.type.startsWith('video') && f.size > J.MAX_VIDEO) { tropGros++; continue; }
      fichiers.push({ file: f, type: f.type.startsWith('video') ? 'video' : 'image', url: URL.createObjectURL(f) });
    }
    e.target.value = '';
    dessinerMiniatures(); majBouton();
    hint.textContent = tropGros ? `${tropGros > 1 ? 'Certaines vidéos dépassent' : 'Une vidéo dépasse'} 32 Mo : raccourcis-la avant de l’ajouter.` : autres ? 'Seules les photos et vidéos sont acceptées.' : '';
  });

  $('[data-restore]', view).addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    saveMsg.dataset.busy = '1';
    try {
      const r = await importer(f, (i, n) => { saveMsg.textContent = `Restauration ${i}/${n}…`; });
      await J.rangerAnciens();
      saveMsg.textContent = r.nouveaux ? `${pluriel(r.nouveaux, 'souvenir')} restauré${r.nouveaux > 1 ? 's' : ''}.` : 'Tout était déjà sur ce téléphone.';
      await dessiner();
    } catch (err) {
      saveMsg.textContent = err.name === 'QuotaExceededError' ? 'Plus assez de place sur le téléphone.' : err.message || 'La restauration a échoué.';
    }
    delete saveMsg.dataset.busy;
  });

  view.onclick = async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;

    if (act === 'rec') { if (rec) arreterVocal(); else await demarrerVocal(); return; }

    if (act === 'rm') { const i = +b.dataset.i; URL.revokeObjectURL(fichiers[i].url); fichiers.splice(i, 1); dessinerMiniatures(); majBouton(); }

    if (act === 'add') {
      const texte = txt.value.trim();
      if ((!texte && !fichiers.length) || occupe) return;
      occupe = true; majBouton();
      if (dernier) fermerUndo();
      try {
        const prets = [];
        for (let i = 0; i < fichiers.length; i++) {
          hint.textContent = fichiers.length > 1 ? `Préparation ${i + 1}/${fichiers.length}…` : 'Préparation…';
          const f = fichiers[i];
          const blob = f.type === 'image' ? await J.reduirePhoto(f.file) : f.file;
          if (blob.size > J.MAX_VIDEO) throw new Error('taille');
          prets.push({ blob, type: f.type });
        }
        const r = await J.deposer(texte, prets);
        dernier = { ...r, texte, fichiers };
        txt.value = ''; kvSet('jarBrouillon', '');
        fichiers = []; dessinerMiniatures();
        hint.textContent = '';
        vibrate(40);
        await dessiner();
        $('[data-fig]', view).animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.03)' }, { transform: 'scale(1)' }], { duration: 400 });
        montrerUndo();
      } catch (err) {
        hint.textContent = err.message === 'taille' ? 'Un fichier dépasse 32 Mo.'
          : err.name === 'QuotaExceededError' ? 'Plus assez de place sur le téléphone. Libère de l’espace et réessaie.'
          : 'Le dépôt a échoué. Réessaie.';
      }
      occupe = false; majBouton();
    }

    if (act === 'undo' && dernier) {
      const d = dernier;
      try {
        await J.annuler(d.id);
        txt.value = d.texte; kvSet('jarBrouillon', d.texte);
        fichiers = d.fichiers; dessinerMiniatures();
        toast('Dépôt annulé');
        fermerUndo(true);
      } catch (err) { toast(err.message); fermerUndo(); }
      majBouton(); await dessiner();
    }

    if (act === 'open') {
      const y = +b.dataset.y;
      if (!J.estOuvert(y)) return;
      b.disabled = true;
      await ouvrir(y, $('[data-herofig]', view));
    }
    if (act === 'reread') { const y = +b.dataset.y; if (J.estOuvert(y)) lecteur(y, await J.lireSouvenirs(y)); }

    if (act === 'export') {
      b.disabled = true; saveMsg.dataset.busy = '1';
      try {
        const r = await exporter((i, n) => { saveMsg.textContent = `Préparation ${i}/${n}…`; });
        const nom = `the-jar-sauvegarde-${dkey()}.zip`;
        const file = new File([r.zip], nom, { type: 'application/zip' });
        let partage = false;
        if (navigator.canShare?.({ files: [file] })) {
          try { await navigator.share({ files: [file], title: 'Sauvegarde The jar' }); partage = true; }
          catch (err) { if (err.name === 'AbortError') { saveMsg.textContent = 'Sauvegarde annulée.'; delete saveMsg.dataset.busy; b.disabled = false; return; } }
        }
        if (!partage) {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(file); a.download = nom;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 60000);
        }
        delete saveMsg.dataset.busy;
        await majSauvegarde();
        toast(`Sauvegarde prête : ${pluriel(r.souvenirs, 'souvenir')}`);
      } catch (err) {
        saveMsg.textContent = err.message || 'La sauvegarde a échoué.';
        delete saveMsg.dataset.busy;
      }
      b.disabled = false;
    }
  };

  // ---------- ouverture et lecture ----------
  async function ouvrir(annee, fig) {
    const souvenirs = await J.lireSouvenirs(annee);   // lève une erreur si le bocal est encore scellé
    if (!souvenirs.length) return;
    if (fig) {
      fig.scrollIntoView({ behavior: 'smooth', block: 'center' });
      await attendre(450);
      fig.classList.add('open');
      await attendre(1000);
    }
    await J.marquerOuvert(annee);
    lecteur(annee, souvenirs);
  }

  function lecteur(annee, souvenirs) {
    if (!souvenirs.length) return;
    let idx = 0, armer = false;
    const retour = document.activeElement;
    const el = document.createElement('div');
    el.className = 'jar-reader';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `Souvenirs du bocal ${annee}`);
    document.body.appendChild(el);
    document.body.style.overflow = 'hidden';
    const fermer = () => {
      el.remove(); document.body.style.overflow = '';
      document.removeEventListener('keydown', clavier);
      dessiner().then(() => retour?.isConnected && retour.focus?.());
    };
    const montrer = async () => {
      if (!souvenirs.length) return fermer();
      idx = Math.max(0, Math.min(idx, souvenirs.length - 1));
      const n = souvenirs[idx];
      const h = J.hash(n.id);
      armer = false;
      el.innerHTML = `
        <div class="jar-slip" style="background:${J.PALETTE[h % J.PALETTE.length]};transform:rotate(${(h % 5) - 2}deg)">
          <div class="jar-media">${(n.media || []).map((m) => (m.type === 'video' ? `<video controls playsinline preload="metadata" data-jm="${esc(m.id)}"></video>` : m.type === 'audio' ? `<audio controls preload="metadata" data-jm="${esc(m.id)}"></audio>` : `<img alt="" data-jm="${esc(m.id)}">`)).join('')}</div>
          ${n.texte ? `<p class="hand">${esc(n.texte)}</p>` : ''}
          <small>Semaine ${isoWeek(new Date(n.at))} — ${fmtQuand(n.at)}</small>
        </div>
        <div class="jar-nav"><button class="btn" data-r="prev" aria-label="Souvenir précédent" ${idx === 0 ? 'disabled' : ''}>‹</button><span>${idx + 1} / ${souvenirs.length}</span><button class="btn" data-r="next" aria-label="Souvenir suivant" ${idx === souvenirs.length - 1 ? 'disabled' : ''}>›</button></div>
        <div class="jar-nav"><button class="btn" data-r="close">Fermer</button><button class="link small muted" data-r="del">Retirer ce souvenir</button></div>`;
      $('[data-r=close]', el).focus({ preventScroll: true });
      for (const m of el.querySelectorAll('[data-jm]')) { const u = await J.urlMedia(m.dataset.jm); if (u) m.src = u; }
    };
    const clavier = (e) => {
      if (e.key === 'ArrowLeft' && idx > 0) { idx--; montrer(); }
      else if (e.key === 'ArrowRight' && idx < souvenirs.length - 1) { idx++; montrer(); }
      else if (e.key === 'Escape') fermer();
    };
    document.addEventListener('keydown', clavier);
    let x0 = null;
    el.addEventListener('touchstart', (e) => { x0 = e.target.closest('video, audio') ? null : e.touches[0].clientX; }, { passive: true });
    el.addEventListener('touchend', (e) => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) < 60) return;
      if (dx < 0 && idx < souvenirs.length - 1) { idx++; montrer(); }
      if (dx > 0 && idx > 0) { idx--; montrer(); }
    });
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-r]');
      if (!b) return;
      const r = b.dataset.r;
      if (r === 'prev' && idx > 0) { idx--; montrer(); }
      if (r === 'next' && idx < souvenirs.length - 1) { idx++; montrer(); }
      if (r === 'close') fermer();
      if (r === 'del') {
        if (!armer) { armer = true; b.textContent = 'Confirmer : retirer définitivement'; return; }
        await J.retirer(souvenirs[idx].id);
        souvenirs.splice(idx, 1);
        toast('Souvenir retiré');
        montrer();
      }
    });
    montrer();
  }

  // ---------- rafraîchissement ----------
  const rafraichir = () => {
    if (!view.isConnected) return;
    if (J.anneeCourante() !== anneeAffichee) { if (!document.querySelector('.jar-reader')) dessiner(); return; }
    const cd = compteARebours(anneeAffichee);
    const el = $('.jar-cd', view);
    if (el && cd) el.textContent = fmtCompte(cd);
  };
  const cdTimer = setInterval(rafraichir, 30000);
  const auRetour = () => { if (document.visibilityState === 'visible') rafraichir(); };
  document.addEventListener('visibilitychange', auRetour);

  await dessiner();
  majBouton();
  majSauvegarde();
  return () => { arreterVocal(true); clearInterval(cdTimer); clearTimeout(undoTimer); clearInterval(undoTick); document.removeEventListener('visibilitychange', auRetour); fichiers.forEach((f) => URL.revokeObjectURL(f.url)); };
}
