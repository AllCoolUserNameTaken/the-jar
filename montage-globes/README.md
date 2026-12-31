# Montage laiton — globes Murano Ø340 à Ø450 (avant-projet du 16/12/2026)

Dossier pour Max. **Avant-projet : rien ne part en devis sans validation de Max.**

Version 6, d’après les pièces originales, les précisions de Max et son relevé de l’original (cotes marquées [M]),
recalculée d'après le cahier des globes (transcription du 16/12, à valider) : 48 globes lus, XLIX et L vides.

Principe : un tambour à lèvre, embouti et repoussé d'une seule pièce, entre dans l'ouverture du globe, et sa lèvre bombée Ø200 (Ø150 sur le petit tambour)
s'assoit sur le verre pour qu'il ne tombe pas dedans à la pose (appui ≥ 10 mm). 4 vis moletées horizontales, serrées de l'intérieur, appuient sous le bord du verre.
Une coupelle brossée Ø240 à 7 trous recouvre la lèvre et vient sur le verre, serrée par un écrou moleté sur une tige creuse sur mesure.
Suspension : anneau à noix vissé sur la tige, filin jusqu'au crochet du plafond, rosace avec tube et bague de serrage.

À fabriquer : 2 tambours à lèvre (Ø155/R195 × 40, Ø110/R170 × 8), 2 coupelles (R171 × 23 et R206 × 25), 1 tige de 162 (M12 sur 65).
Vis : M4×55 dans le Ø155, M4×35 dans le Ø110. Tige 162 : M10 × 1 (bague de terre et douille), M12 × 1,75, puis Ø10 et M10 × 1 (noix). Coupelle Ø240 pour tous.

- `index.html` : la page complète (l'original, tableau globe par globe, vue 3D, bombages, 14 planches, pièces et quantités, points à confirmer, calculateur). La vue 3D charge three.js depuis cdn.jsdelivr.net.
- `globes.js` : le cahier transcrit (à corriger ici si une lecture est fausse, puis `node build.cjs`).
- `dessins/*.svg` : planches techniques (face, côté en coupe, dessus), FR + EN.
- `stl/` : les 3 tambours à lèvre et les 2 coupelles.
- `geometry.js` : cotes et statuts ([M] mesuré sur l'original, [C] Max/croquis/cahier, [O] estimé sur photo, [P] proposition, [?] inconnu, [=] calculé).
- `drawings.js`, `page.src.html`, `build.cjs` : sources.
