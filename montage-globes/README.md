# Montage laiton — globes Murano Ø340 à Ø450 (avant-projet du 16/12/2026)

Dossier pour Max. **Avant-projet : rien ne part en devis sans validation de Max.**

Version 3, recalculée d'après le cahier des globes (transcription du 16/12, à valider) :
48 globes lus (Ø340/350 × 23, Ø400 × 12, Ø450 × 13), XLIX et L vides.
Proposition : 2 coupelles Ø200 (R175 pour Ø340–350, R210 pour Ø400–450),
2 tambours × 25 (Ø155 pour les ouvertures 160–185, Ø110 pour 113–125), vis M5 serrées de l'intérieur.

- `index.html` : la page complète (tableau globe par globe, vue 3D, options de coupelles, 16 planches, pièces et quantités, points à confirmer, calculateur). La vue 3D charge three.js depuis cdn.jsdelivr.net.
- `globes.js` : le cahier transcrit (à corriger ici si une lecture est fausse, puis `node build.cjs`).
- `dessins/*.svg` : planches techniques (face, côté en coupe, dessus), FR + EN.
- `stl/` : coupelles R175 et R210, tambours Ø155 et Ø110.
- `geometry.js` : cotes et statuts ([C] croquis/cahier, [P] proposition, [?] à mesurer, [=] calculé).
- `drawings.js`, `page.src.html`, `build.cjs` : sources.
