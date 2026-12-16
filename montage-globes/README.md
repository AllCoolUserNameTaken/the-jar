# Montage laiton — globes Murano Ø300 / Ø400 (avant-projet du 16/12/2026)

Dossier pour Max. **Avant-projet : rien ne part en devis sans validation de Max.**

- `index.html` : la page complète (vue 3D à faire pivoter, verdict coupelle, 12 planches, descriptif, points à confirmer, calculateur). La vue 3D charge three.js depuis cdn.jsdelivr.net.
- `dessins/*.svg` : planches techniques (face, côté en coupe, dessus), FR + EN, pour le métallier.
- `stl/` : coupelles R150 et R200, disque à griffes (à ouvrir dans n'importe quel visualiseur 3D).
- `geometry.js` : toutes les cotes et leur statut ([C] croquis, [P] proposition, [?] à mesurer, [=] calculé).
- `drawings.js`, `page.src.html`, `build.cjs` : sources. Après modification d'une cote dans `geometry.js` : `node build.cjs`.

Les photos et croquis du 15/12 n'ont pas été reçus : les dessins reposent seulement sur les cotes écrites dans le prompt.
