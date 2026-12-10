# The jar

Un bocal de souvenirs. On y glisse un texte, des photos, des vidéos ou des vocaux ; le bocal reste scellé jusqu’au 31 décembre, puis s’ouvre et les souvenirs défilent un par un.

PWA en HTML, CSS et JavaScript simples (modules ES), sans framework ni compilation. Tout reste sur le téléphone (IndexedDB).

## Règles
- Un bocal par an. Le bocal de l’année A reçoit les dépôts jusqu’au 30/12/A à 23:59 et s’ouvre le 31/12/A à 00:00, heure du téléphone. Les dépôts faits à partir du 31/12 vont dans le bocal A+1. Le premier bocal est celui de 2026 (ouverture le 31/12/2026).
- Annulation possible dans les 8 s qui suivent un dépôt, puis plus rien.
- Photos réduites à 2000 px (JPEG 0,86), vidéos limitées à 32 Mo, vocaux enregistrés dans l’app (5 min max).
- Après l’ouverture : relecture à volonté, « Retirer ce souvenir » en deux appuis.
- Sauvegarde : un .zip (sans compression) avec tous les bocaux ; la restauration fusionne sans rien effacer.

## Limites du scellement (choix 100 % local)
- Le verrou est assuré par l’app et repose sur l’horloge du téléphone.
- Le contenu est encodé (base64), pas chiffré : une personne technique avec le téléphone déverrouillé ou la sauvegarde peut le lire.

## Fichiers
- `js/jar.js` : données et règle de scellement (seul accès aux souvenirs).
- `js/screen.js` : l’écran. `js/backup.js` : zip. `js/db.js`, `js/util.js` : outils.
- `sw.js` : cache hors ligne. **Changer `VERSION` à chaque mise à jour.**
- Base IndexedDB `the-jar`, version 1 : ne jamais faire redescendre ce numéro.

## Lancer en local
```
python3 -m http.server 8765
```
Test de bout en bout (Playwright, horloge simulée du 10/12/2026 au 31/12/2027) : `node tests/e2e.js` avec le serveur lancé. Il attend `photo.jpg`, `clip.webm` et `big.mp4` dans le dossier indiqué par `S` en haut du script.

## Installer
En ligne : https://allcoolusernametaken.github.io/the-jar/

- **Android (Chrome)** : ouvrir l’adresse, menu ⋮ → « Installer l’application » (ou « Ajouter à l’écran d’accueil »).
- **iPhone (Safari)** : Partager → « Sur l’écran d’accueil ». iOS peut effacer les données d’un site non installé après quelques semaines sans visite.

Les souvenirs sont dans les données du navigateur : « Effacer les données du site » ou désinstaller le navigateur les supprime. Exporter une sauvegarde régulièrement.
