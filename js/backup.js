// Sauvegarde et restauration en .zip (sans compression).
// Les médias ne sont jamais chargés tous ensemble en mémoire : le zip est un Blob composé
// des Blob déjà stockés, et la restauration découpe le fichier (Blob.slice) sans le lire en entier.
// Le contenu des souvenirs reste encodé : rien n'apparaît en clair dans le fichier.
import { all, put, get, kvGet, kvSet } from './db.js';

const FORMAT = 1;
const MANIFESTE = 'the-jar.json';
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp', 'image/heic': 'heic', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm', 'audio/webm': 'weba', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg', 'audio/mpeg': 'mp3' };

// ---------- CRC32 ----------
const TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
async function crc32(blob) {
  let c = 0xFFFFFFFF;
  const PAS = 4 << 20;
  for (let o = 0; o < blob.size; o += PAS) {
    const b = new Uint8Array(await blob.slice(o, o + PAS).arrayBuffer());
    for (let i = 0; i < b.length; i++) c = TABLE[(c ^ b[i]) & 0xFF] ^ (c >>> 8);
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}

// ---------- écriture ----------
function dosTime(d) {
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    date: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}
async function creerZip(entrees, onProgres) {
  const enc = new TextEncoder();
  const { time, date } = dosTime(new Date());
  const parts = [], central = [];
  let offset = 0;
  for (let i = 0; i < entrees.length; i++) {
    const { nom, blob } = entrees[i];
    onProgres?.(i + 1, entrees.length);
    const n = enc.encode(nom), crc = await crc32(blob), size = blob.size;
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
    lh.setUint16(10, time, true); lh.setUint16(12, date, true); lh.setUint32(14, crc, true);
    lh.setUint32(18, size, true); lh.setUint32(22, size, true); lh.setUint16(26, n.length, true); lh.setUint16(28, 0, true);
    parts.push(lh.buffer, n, blob);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
    ch.setUint16(10, 0, true); ch.setUint16(12, time, true); ch.setUint16(14, date, true); ch.setUint32(16, crc, true);
    ch.setUint32(20, size, true); ch.setUint32(24, size, true); ch.setUint16(28, n.length, true);
    ch.setUint32(42, offset, true);
    central.push(ch.buffer, n);
    offset += 30 + n.length + size;
    if (offset > 0xFFFFFFFF) throw new Error('La sauvegarde dépasse 4 Go.');
  }
  const cdSize = central.reduce((s, p) => s + p.byteLength, 0);
  const eo = new DataView(new ArrayBuffer(22));
  eo.setUint32(0, 0x06054b50, true); eo.setUint16(8, entrees.length, true); eo.setUint16(10, entrees.length, true);
  eo.setUint32(12, cdSize, true); eo.setUint32(16, offset, true);
  return new Blob([...parts, ...central, eo.buffer], { type: 'application/zip' });
}

// ---------- lecture ----------
async function lireZip(file) {
  const fin = Math.max(0, file.size - 65557);
  const queue = new DataView(await file.slice(fin).arrayBuffer());
  let p = -1;
  for (let i = queue.byteLength - 22; i >= 0; i--) if (queue.getUint32(i, true) === 0x06054b50) { p = i; break; }
  if (p < 0) throw new Error('Ce fichier n’est pas une sauvegarde The jar.');
  const nb = queue.getUint16(p + 10, true), cdSize = queue.getUint32(p + 12, true), cdOff = queue.getUint32(p + 16, true);
  const cd = new DataView(await file.slice(cdOff, cdOff + cdSize).arrayBuffer());
  const dec = new TextDecoder();
  const entrees = new Map();
  let o = 0;
  for (let i = 0; i < nb; i++) {
    if (cd.getUint32(o, true) !== 0x02014b50) throw new Error('Sauvegarde abîmée.');
    const methode = cd.getUint16(o + 10, true), size = cd.getUint32(o + 20, true);
    const nl = cd.getUint16(o + 28, true), xl = cd.getUint16(o + 30, true), cl = cd.getUint16(o + 32, true);
    const lo = cd.getUint32(o + 42, true);
    const nom = dec.decode(new Uint8Array(cd.buffer, o + 46, nl));
    if (methode !== 0) throw new Error('Sauvegarde dans un format non reconnu.');
    entrees.set(nom, { lo, size });
    o += 46 + nl + xl + cl;
  }
  return async (nom, type = '') => {
    const e = entrees.get(nom);
    if (!e) return null;
    const lh = new DataView(await file.slice(e.lo, e.lo + 30).arrayBuffer());
    if (lh.getUint32(0, true) !== 0x04034b50) throw new Error('Sauvegarde abîmée.');
    const debut = e.lo + 30 + lh.getUint16(26, true) + lh.getUint16(28, true);
    return file.slice(debut, debut + e.size, type);
  };
}

// ---------- export / import ----------
export async function exporter(onProgres) {
  const [jar, medias, ouverts] = await Promise.all([all('jar'), all('jarMedias'), kvGet('ouverts', [])]);
  const entrees = [];
  const liste = medias.map(({ blob, ...rest }) => {
    const mime = blob.type || '';
    const fichier = `medias/${rest.id}.${EXT[mime] || 'bin'}`;
    entrees.push({ nom: fichier, blob });
    return { ...rest, mime, fichier };
  });
  const manifeste = { app: 'the-jar', format: FORMAT, exporte: Date.now(), ouverts, jar, medias: liste };
  entrees.unshift({ nom: MANIFESTE, blob: new Blob([JSON.stringify(manifeste)], { type: 'application/json' }) });
  const zip = await creerZip(entrees, onProgres);
  await kvSet('derniereSauvegarde', Date.now());
  return { zip, souvenirs: jar.length, medias: medias.length };
}

const ok = (r) => r && typeof r.id === 'string' && typeof r.at === 'number' && typeof r.annee === 'number' && typeof r.scelle === 'string' && typeof r.date === 'string';

// Fusionne la sauvegarde avec ce qui est déjà sur le téléphone (rien n'est supprimé)
export async function importer(file, onProgres) {
  const lire = await lireZip(file);
  const mb = await lire(MANIFESTE);
  if (!mb) throw new Error('Ce fichier n’est pas une sauvegarde The jar.');
  let m;
  try { m = JSON.parse(await mb.text()); } catch { throw new Error('Sauvegarde abîmée.'); }
  if (m.app !== 'the-jar' || !Array.isArray(m.jar) || !Array.isArray(m.medias)) throw new Error('Ce fichier n’est pas une sauvegarde The jar.');
  if (m.format > FORMAT) throw new Error('Sauvegarde faite avec une version plus récente de l’app.');
  const souvenirs = m.jar.filter(ok);
  const ids = new Set(souvenirs.map((r) => r.id));
  let nouveaux = 0, i = 0;
  // Médias d'abord, puis les souvenirs qui les référencent
  for (const { fichier, mime, ...rest } of m.medias) {
    onProgres?.(++i, m.medias.length);
    if (typeof rest.id !== 'string' || !ids.has(rest.souvenir) || !['image', 'video', 'audio'].includes(rest.type)) continue;
    if (await get('jarMedias', rest.id)) continue;
    const blob = await lire(fichier, mime);
    if (!blob) continue;
    await put('jarMedias', { ...rest, blob });
  }
  for (const r of souvenirs) {
    if (await get('jar', r.id)) continue;
    await put('jar', { id: r.id, at: r.at, date: r.date, annee: r.annee, avecMedia: !!r.avecMedia, scelle: r.scelle });
    nouveaux++;
  }
  if (Array.isArray(m.ouverts)) {
    const deja = await kvGet('ouverts', []);
    await kvSet('ouverts', [...new Set([...deja, ...m.ouverts.filter((y) => typeof y === 'number')])]);
  }
  return { nouveaux, total: souvenirs.length };
}
