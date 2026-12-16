/* Cahier des globes — transcription du 16/12/2026 (à valider par Max).
   Ø globe et Ø ouverture en mm (le cahier est en cm). note = annotation du cahier. « Fr » = finition givrée (frosted), confirmé par Max le 16/12. */
(function (root) {
  const raw = `I 35 17.3|II 35 17.5|III 35 12.4|IV 35 12|V 45 16.7|VI 45 16.8|VII 45 17.6|VIII 40 16.5|IX 34 12.5|X 34 12.5|XI 35 16.8|XII 45 17.8 2 Fr|XIII 40 17.5|XIV 35 18|XV 35 17.5|XVI 40 16|XVII 45 16.5|XVIII 35 16.5|XIX 35 16.5|XX 45 17|XXI 40 17.6|XXII 35 12|XXIII 35 16.3|XXIV 40 17.6|XXV 45 17|XXVI 35 12|XXVII 45 17|XXVIII 35 11.3|XXIX 45 16.7|XXX 35 12|XXXI 40 18|XXXII 40 18|XXXIII 35 17.6|XXXIV 35 17.6|XXXV 35 16|XXXVI 35 16.4|XXXVII 40 18.5 FR|XXXVIII 35 17|XXXIX 45 17.4|XL 45 16.8|XLI 40 16.3|XLII 40 18|XLIII 45 17.5|XLIV 40 17.8|XLV 40 16.5|XLVI 35 17|XLVII 35 17|XLVIII 45 17|XLIX ? ?|L ? ?`;
  const L = raw.split('|').map(s => { const p = s.split(' '); return { n: p[0], D: p[1] === '?' ? null : +p[1] * 10, A: p[2] === '?' ? null : +p[2] * 10, note: p.slice(3).join(' ') }; }).map(g => /fr/i.test(g.note) ? Object.assign(g, { frosted: true, note: 'Givré (frosted)' + (g.note.startsWith('2') ? ' — « 2 » à préciser' : '') }) : g);
  if (typeof module !== 'undefined' && module.exports) module.exports = L; else root.GLOBES = L;
})(this);
