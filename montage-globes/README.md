# Montage laiton — globes Murano Ø300 / Ø400 (avant-projet du 16/12/2026)

Dossier pour Max. **Avant-projet : rien ne part en devis sans validation de Max.**

- `index.html` : la page complète (vue 3D à faire pivoter, verdict coupelle, 12 planches, descriptif, points à confirmer, calculateur). La vue 3D charge three.js depuis cdn.jsdelivr.net.
- `dessins/*.svg` : planches techniques (face, côté en coupe, dessus), FR + EN, pour le métallier.
- `stl/` : coupelles R150 et R200, tambour à griffes (à ouvrir dans n'importe quel visualiseur 3D).
- `geometry.js` : toutes les cotes et leur statut ([C] croquis, [P] proposition, [?] à mesurer, [=] calculé).
- `drawings.js`, `page.src.html`, `build.cjs` : sources. Après modification d'une cote dans `geometry.js` : `node build.cjs`.

Version 2 : refaite d'après les croquis du 15/12 et la photo de référence (tambour Ø165 × 25 à vis serrées de l'intérieur). Variante 3 vis à 120° proposée. La liste des 40 globes (diamètre et ouverture) reste à fournir.
