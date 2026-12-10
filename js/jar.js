// The jar — données des souvenirs scellés. Seul point d'accès au stockage des souvenirs.
// Un bocal par an : le bocal de l'année A reçoit les dépôts jusqu'au 30/12/A à 23:59 et s'ouvre
// le 31/12/A à 00:00 (heure du téléphone). Les dépôts faits à partir du 31/12 vont dans le bocal A+1.
// Le premier bocal est celui de 2026 (il s'ouvre le 31/12/2026).
//
// Règle : tant qu'un bocal est scellé, aucune fonction de ce module ne renvoie le contenu de ses
// souvenirs (texte, photos, vidéos). L'écran ne reçoit que des métadonnées.
// Limite connue : le verrou repose sur l'horloge du téléphone, et le contenu est encodé (base64),
// pas chiffré.
import { put, get, del, all, byIndex, kvGet, kvSet } from './db.js';
import { uid, dkey } from './util.js';

export const PREMIERE_ANNEE = 2026;
export const UNDO_MS = 8000;
export const MAX_VIDEO = 32 * 1024 * 1024;
export const MAX_PX = 2000;
export const PALETTE = ['#fff1a8', '#ffd6cb', '#cfe6ff', '#e2d9ff', '#fcdcec', '#d9f2e2'];

export const ouverture = (annee) => new Date(annee, 11, 31, 0, 0, 0);
export const estOuvert = (annee, now = Date.now()) => now >= ouverture(annee).getTime();
// Bocal qui reçoit les dépôts à l'instant `now`
export function anneeCourante(now = Date.now()) {
  let y = new Date(now).getFullYear();
  if (estOuvert(y, now)) y++;
  return Math.max(y, PREMIERE_ANNEE);
}

class Scelle extends Error {
  constructor(annee) { super(`Le bocal ${annee} est scellé jusqu’au 31 décembre ${annee}.`); this.name = 'Scelle'; }
}
const verifierOuvert = (annee) => { if (!estOuvert(annee)) throw new Scelle(annee); };

// Encodage (pas un chiffrement) : le texte n'apparaît pas en clair dans le stockage ni dans la sauvegarde.
const encoder = (obj) => { const b = new TextEncoder().encode(JSON.stringify(obj)); let s = ''; b.forEach((x) => { s += String.fromCharCode(x); }); return btoa(s); };
const decoder = (str) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(str), (c) => c.charCodeAt(0))));

export function hash(s) { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); }

// ---------- préparation des fichiers ----------
export async function reduirePhoto(file) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  try {
    let src;
    try { src = await createImageBitmap(file); } catch {
      const url = URL.createObjectURL(file);
      try { src = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; }); }
      finally { URL.revokeObjectURL(url); }
    }
    const w = src.width || src.naturalWidth, h = src.height || src.naturalHeight;
    const k = Math.min(1, MAX_PX / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.round(w * k); c.height = Math.round(h * k);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    src.close?.();
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.86));
    // On garde l'original s'il est déjà plus léger et qu'il n'a pas eu besoin d'être réduit
    return b && (b.size < file.size || k < 1) ? b : file;
  } catch {
    return file;
  }
}

// ---------- dépôt ----------
// fichiers : [{ blob, type: 'image' | 'video' | 'audio' }] déjà préparés
export async function deposer(texte, fichiers = []) {
  const at = Date.now();
  const id = uid();
  const annee = anneeCourante(at);
  const media = [];
  try {
    for (const f of fichiers) {
      const mid = uid();
      await put('jarMedias', { id: mid, souvenir: id, type: f.type, blob: f.blob });
      media.push({ id: mid, type: f.type });
    }
    await put('jar', { id, at, date: dkey(new Date(at)), annee, avecMedia: media.length > 0, scelle: encoder({ texte, media }) });
  } catch (e) {
    for (const m of media) await del('jarMedias', m.id).catch(() => {});
    throw e;
  }
  return { id, at, annee };
}

// Annulation : uniquement dans les 8 secondes qui suivent le dépôt (1 s de tolérance)
export async function annuler(id) {
  const r = await get('jar', id);
  if (!r) return false;
  if (Date.now() - r.at > UNDO_MS + 1000) throw new Error('Trop tard pour annuler : le souvenir est scellé.');
  await supprimer(r);
  return true;
}
async function supprimer(r) {
  const { media } = decoder(r.scelle);
  for (const m of media) await del('jarMedias', m.id);
  await del('jar', r.id);
}

// Le premier bocal était d'abord celui de 2027 : les souvenirs déposés avant le 31/12/2026
// (y compris ceux d'une ancienne sauvegarde restaurée) passent dans le bocal 2026.
export async function rangerAnciens() {
  const limite = ouverture(2026).getTime();
  for (const r of await byIndex('jar', 'annee', 2027)) {
    if (r.at < limite) await put('jar', { ...r, annee: 2026 });
  }
}

// ---------- ce qui est visible à tout moment : métadonnées seulement ----------
export async function apercu(annee) {
  return (await byIndex('jar', 'annee', annee)).map((r) => ({ id: r.id, at: r.at, avecMedia: r.avecMedia })).sort((a, b) => a.at - b.at);
}
export async function depotsDuJour(date = dkey()) { return (await byIndex('jar', 'date', date)).length; }
// [{ annee, n }] pour chaque bocal qui contient au moins un souvenir
export async function bocaux() {
  const n = new Map();
  for (const r of await all('jar')) n.set(r.annee, (n.get(r.annee) || 0) + 1);
  return [...n].map(([annee, c]) => ({ annee, n: c })).sort((a, b) => a.annee - b.annee);
}
export const ouverts = () => kvGet('ouverts', []);
export async function marquerOuvert(annee) {
  verifierOuvert(annee);
  const l = await ouverts();
  if (!l.includes(annee)) await kvSet('ouverts', [...l, annee]);
}

// ---------- lecture : seulement une fois le bocal ouvert ----------
export async function lireSouvenirs(annee) {
  verifierOuvert(annee);
  return (await byIndex('jar', 'annee', annee)).sort((a, b) => a.at - b.at).map((r) => ({ id: r.id, at: r.at, ...decoder(r.scelle) }));
}
const urls = new Map();
export async function urlMedia(id) {
  if (urls.has(id)) return urls.get(id);
  const m = await get('jarMedias', id);
  if (!m) return null;
  const r = await get('jar', m.souvenir);
  if (!r) return null;
  verifierOuvert(r.annee);
  const u = URL.createObjectURL(m.blob);
  urls.set(id, u);
  return u;
}
export async function retirer(id) {
  const r = await get('jar', id);
  if (!r) return;
  verifierOuvert(r.annee);
  await supprimer(r);
}
