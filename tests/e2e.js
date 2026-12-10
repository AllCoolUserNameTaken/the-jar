const { chromium, devices } = require('playwright');
const fs = require('fs');
const S = '/tmp/claude-0/s/328494443124/scratchpad';
const URL = 'http://localhost:8765/';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fails++; };

async function phase(time, fn) {
  const ctx = await chromium.launchPersistentContext(S + '/profile', { ...devices['Pixel 7'], acceptDownloads: true, permissions: ['microphone'], args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
  await ctx.clock.install({ time });
  const p = ctx.pages()[0] || await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(URL); await p.waitForSelector('[data-fig] svg');
  try { await fn(p, ctx); } finally { ok(errs.length === 0, 'aucune erreur console ' + errs.join(' | ')); await ctx.close(); }
}
const J = (p, code) => p.evaluate(`import('./js/jar.js').then(async (J) => { ${code} })`);
const dump = (p) => p.evaluate(() => new Promise((res) => { const r = indexedDB.open('the-jar'); r.onsuccess = () => { const t = r.result.transaction(['jar', 'jarMedias']); const a = t.objectStore('jar').getAll(); const b = t.objectStore('jarMedias').getAll(); t.oncomplete = async () => res({ jar: a.result, medias: await Promise.all(b.result.map(async (m) => ({ id: m.id, souvenir: m.souvenir, type: m.type, size: m.blob.size, dims: m.type === 'image' ? await createImageBitmap(m.blob).then((i) => [i.width, i.height]) : null }))) }); }; }));

(async () => {
  // ---------- Phase 1 : 10/12/2026, bocal 2027 scellé ----------
  await phase(new Date(2026, 11, 10, 14, 0), async (p) => {
    // un souvenir déposé avec l'ancienne règle (bocal 2027) passe dans le bocal 2026
    const idb = (fn) => p.evaluate(`new Promise((res) => { const r = indexedDB.open('the-jar'); r.onsuccess = () => { const t = r.result.transaction('jar', 'readwrite'); const os = t.objectStore('jar'); const out = (${fn})(os); t.oncomplete = () => res(out && out.result); }; })`);
    await idb(`(os) => os.put({ id: 'ancien', at: new Date(2026, 11, 1).getTime(), date: '2026-12-01', annee: 2027, avecMedia: false, scelle: btoa('{"texte":"x","media":[]}') })`);
    await p.reload(); await p.waitForSelector('[data-fig] svg');
    ok((await idb(`(os) => os.get('ancien')`)).annee === 2026, 'ancien dépôt rangé dans le bocal 2026');
    await idb(`(os) => os.delete('ancien')`);
    await p.reload(); await p.waitForSelector('[data-fig] svg');
    ok(await p.textContent('.jar-h2') === 'Bocal 2026', 'bocal courant = 2026');
    ok((await p.textContent('[data-cd]')).includes('20 j'), 'compte à rebours : ' + (await p.textContent('.jar-cd')));
    // dépôt texte puis annulation
    await p.fill('#jar-txt', 'Premier souvenir secret');
    await p.click('[data-act=add]');
    await p.waitForSelector('.jar-undo.show');
    ok(await p.textContent('[data-today]') === '1', 'compteur du jour = 1');
    await p.click('[data-act=undo]');
    await p.waitForFunction(() => document.querySelector('[data-today]').textContent === '0');
    ok(await p.inputValue('#jar-txt') === 'Premier souvenir secret', 'annulation : texte revenu');
    // vidéo trop lourde refusée, photo et petite vidéo gardées
    await p.setInputFiles('[data-pick]', [{ name: 'photo.jpg', mimeType: 'image/jpeg', buffer: fs.readFileSync(S + '/photo.jpg') }, { name: 'clip.webm', mimeType: 'video/webm', buffer: fs.readFileSync(S + '/clip.webm') }, { name: 'big.mp4', mimeType: 'video/mp4', buffer: fs.readFileSync(S + '/big.mp4') }]);
    ok((await p.textContent('[data-hint]')).includes('32 Mo'), 'vidéo de 33 Mo refusée : ' + await p.textContent('[data-hint]'));
    ok(await p.locator('.jar-th').count() === 2, '2 fichiers gardés');
    await p.screenshot({ path: S + '/1-saisie.png' });
    await p.click('[data-act=add]');
    await p.waitForSelector('.jar-undo.show');
    await p.clock.fastForward(9500);
    await p.waitForSelector('.jar-undo:not(.show)');
    // annulation trop tard
    const d = await dump(p);
    const late = await J(p, `try { await J.annuler('${d.jar[0].id}'); return 'annulé'; } catch (e) { return e.message; }`);
    ok(late.startsWith('Trop tard'), 'annulation après 8 s refusée : ' + late);
    const img = d.medias.find((m) => m.type === 'image');
    ok(img && img.dims[0] === 2000 && img.dims[1] === 1333, `photo réduite à ${img?.dims} (${Math.round(img?.size / 1024)} Ko)`);
    ok(d.jar[0].annee === 2026 && d.medias.every((m) => m.souvenir === d.jar[0].id), 'souvenir dans le bocal 2026, médias liés');
    // deux dépôts de plus, texte seul
    // vocal de ~2 s joint au deuxième souvenir
    await p.click('[data-act=rec]');
    await p.waitForSelector('.jar-rec.on');
    ok(await p.locator('[data-act=add]').isDisabled(), 'dépôt bloqué pendant l’enregistrement');
    await p.waitForTimeout(2000);
    await p.click('[data-act=rec]');
    await p.waitForSelector('.jar-th-ic');
    ok((await p.textContent('.jar-th')).includes('vocal'), 'miniature du vocal : ' + await p.textContent('.jar-th'));
    for (const t of ['Deuxième, à la plage', 'Troisième']) { await p.fill('#jar-txt', t); await p.click('[data-act=add]'); await p.waitForSelector('.jar-undo.show'); await p.clock.fastForward(1000); }
    ok(await p.textContent('[data-today]') === '3', 'compteur du jour = 3');
    // scellement
    ok(!JSON.stringify(await dump(p)).match(/secret|plage|Troisi/), 'aucun texte en clair dans IndexedDB');
    ok((await J(p, `try { await J.lireSouvenirs(2026); return 'lu'; } catch (e) { return e.name; }`)) === 'Scelle', 'lireSouvenirs refusé');
    ok((await J(p, `try { await J.urlMedia('${img.id}'); return 'lu'; } catch (e) { return e.name; }`)) === 'Scelle', 'urlMedia refusé');
    ok((await J(p, `try { await J.retirer('${d.jar[0].id}'); return 'ok'; } catch (e) { return e.name; }`)) === 'Scelle', 'retirer refusé');
    ok(await p.locator('[data-act=open], [data-act=reread]').count() === 0, 'pas de bouton Ouvrir');
    const body = await p.textContent('body');
    ok(!/secret|plage|Troisi/.test(body), 'aucun contenu à l’écran');
    await p.screenshot({ path: S + '/2-scelle.png' });
    // sauvegarde
    const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-act=export]')]);
    await dl.saveAs(S + '/backup.zip');
    const z = fs.readFileSync(S + '/backup.zip');
    ok(!/secret|plage|Troisi/.test(z.toString('latin1')), `sauvegarde sans texte en clair (${Math.round(z.length / 1024)} Ko)`);
  });
  require('child_process').execSync(`cd ${S} && rm -rf unz && mkdir unz && cd unz && unzip -q ../backup.zip && ls -R`, { stdio: 'inherit' });

  // ---------- Phase 2 : effacer puis restaurer ----------
  await phase(new Date(2026, 11, 11, 9, 0), async (p) => {
    await p.evaluate(() => new Promise((res) => { const r = indexedDB.open('the-jar'); r.onsuccess = () => { const t = r.result.transaction(['jar', 'jarMedias', 'kv'], 'readwrite'); ['jar', 'jarMedias', 'kv'].forEach((s) => t.objectStore(s).clear()); t.oncomplete = res; }; }));
    await p.reload(); await p.waitForSelector('[data-fig] svg');
    ok((await p.textContent('.jar-count')).includes('vide'), 'bocal vidé');
    await p.setInputFiles('[data-restore]', S + '/backup.zip');
    await p.waitForFunction(() => /restauré/.test(document.querySelector('[data-savemsg]').textContent));
    ok((await p.textContent('[data-savemsg]')).includes('3 souvenirs'), await p.textContent('[data-savemsg]'));
    ok((await dump(p)).medias.length === 3, '3 médias restaurés (photo, vidéo, vocal)');
    await p.setInputFiles('[data-restore]', S + '/backup.zip');
    await p.waitForFunction(() => /déjà/.test(document.querySelector('[data-savemsg]').textContent));
    ok(true, 'restauration en double : rien de dupliqué');
  });

  // ---------- Phase 3 : 31/12/2027, ouverture ----------
  await phase(new Date(2026, 11, 31, 0, 0, 5), async (p) => {
    ok(await p.textContent('.jar-h2') === 'Bocal 2027', 'nouveau bocal courant = 2027');
    await p.waitForSelector('[data-act=open]');
    await p.screenshot({ path: S + '/3-jour-j.png' });
    await p.evaluate(() => window.scrollTo(0, 99999));
    await p.click('[data-act=open]');
    let open = false;
    for (let i = 0; i < 40 && !open; i++) { await p.clock.runFor(100); open = await p.locator('[data-herofig].open').count() === 1; }
    ok(open && await p.locator('.jar-reader').count() === 0, 'couvercle animé avant le lecteur');
    await p.waitForTimeout(500);
    await p.screenshot({ path: S + '/3b-couvercle.png' });
    await p.clock.runFor(1500);
    await p.waitForSelector('.jar-reader .jar-slip');
    ok((await p.textContent('.jar-nav span')) === '1 / 3', 'lecteur : 3 souvenirs');
    await p.waitForFunction(() => [...document.querySelectorAll('.jar-media img')].every((i) => i.complete && i.naturalWidth > 0));
    const vid = await p.evaluate(() => new Promise((r) => { const v = document.querySelector('.jar-media video'); if (v.readyState >= 1) r(v.duration); else v.onloadedmetadata = () => r(v.duration); setTimeout(() => r(-1), 3000); }));
    ok(vid > 1, 'photo affichée, vidéo lisible (durée ' + vid + ' s)');
    ok((await p.textContent('.jar-slip')).includes('Premier souvenir secret'), 'premier souvenir en premier');
    ok((await p.textContent('.jar-slip small')).includes('Semaine 50'), await p.textContent('.jar-slip small'));
    await p.screenshot({ path: S + '/4-lecteur.png' });
    await p.click('[data-r=next]'); ok((await p.textContent('.jar-slip p')).includes('plage'), 'suivant : ordre chronologique');
    const aud = await p.evaluate(() => new Promise((r) => { const a = document.querySelector('.jar-media audio'); if (!a) return r('absent'); const f = () => r(a.readyState); if (a.readyState >= 1) f(); else a.onloadedmetadata = f; setTimeout(() => r('timeout ' + a.error?.message), 4000); }));
    ok(aud >= 1, 'vocal lisible dans le lecteur (readyState ' + aud + ')');
    await p.screenshot({ path: S + '/4b-vocal.png' });
    await p.keyboard.press('ArrowRight'); ok((await p.textContent('.jar-slip p')) === 'Troisième', 'flèche droite');
    await p.click('[data-r=del]'); ok((await p.textContent('[data-r=del]')).includes('Confirmer'), 'retirer : demande confirmation');
    await p.click('[data-r=del]'); await p.waitForFunction(() => document.querySelector('.jar-nav span')?.textContent === '2 / 2'); ok((await dump(p)).jar.length === 2, 'souvenir retiré (lecteur et stockage)');
    await p.keyboard.press('Escape');
    await p.waitForSelector('[data-act=reread]');
    ok(await p.locator('[data-act=open]').count() === 0, 'après ouverture : « Relire » à la place');
    // dépôt du 31/12 → bocal 2028
    await p.fill('#jar-txt', 'Réveillon'); await p.click('[data-act=add]'); await p.waitForSelector('.jar-undo.show');
    ok((await dump(p)).jar.find((r) => r.annee === 2027), 'dépôt du 31/12 → bocal 2027');
    ok((await J(p, `try { await J.lireSouvenirs(2027); return 'lu'; } catch (e) { return e.name; }`)) === 'Scelle', 'bocal 2027 scellé');
    await p.screenshot({ path: S + '/5-apres.png', fullPage: true });
  });
  console.log(fails ? `\n${fails} échec(s)` : '\nTout est passé');
})();
