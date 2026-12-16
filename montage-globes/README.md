# Montage laiton — globes Murano Ø340 à Ø450 (avant-projet du 16/12/2026)

Dossier pour Max. **Avant-projet : rien ne part en devis sans validation de Max.**

Version 4, redessinée d'après les pièces originales photographiées (cotes estimées sur photo, marquées [O], à mesurer)
et recalculée d'après le cahier des globes (transcription du 16/12, à valider) :
48 globes lus (Ø340/350 × 23, Ø400 × 12, Ø450 × 13), XLIX et L vides.

Principe de l'original : un tambour à jupe d'une seule pièce plonge dans l'ouverture, et sa jupe bombée Ø200 pose sur le verre.
4 vis moletées M4, serrées de l'intérieur, viennent se bloquer sous le bord du verre. Un dôme brossé à 7 trous couvre le tout
et se serre par un écrou moleté. La suspension est rigide : tige M10×1, anneau à olive et rosace boule.

Proposition : 3 tambours à jupe (Ø155/R175 × 15, Ø155/R210 × 25, Ø110/R175 × 8), 2 dômes (R176 et R211), une seule vis M4×35.

- `index.html` : la page complète (l'original, tableau globe par globe, vue 3D, options de jupes, 17 planches, pièces et quantités, points à confirmer, calculateur). La vue 3D charge three.js depuis cdn.jsdelivr.net.
- `globes.js` : le cahier transcrit (à corriger ici si une lecture est fausse, puis `node build.cjs`).
- `dessins/*.svg` : planches techniques (face, côté en coupe, dessus), FR + EN.
- `stl/` : les 3 tambours à jupe et les 2 dômes.
- `geometry.js` : cotes et statuts ([C] croquis/cahier, [O] vu sur l'original, [P] proposition, [?] inconnu, [=] calculé).
- `drawings.js`, `page.src.html`, `build.cjs` : sources.
