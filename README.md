# Nachlicht

Ein 3D-Survival-Spiel im Browser. Farbe ist Leben, Schatten hat Gewicht, und dein Gestern läuft nachts noch einmal.

Kein Build-Schritt: Der Ordner läuft auf jedem Webserver, lokal zum Beispiel mit `python3 -m http.server`.

- `js/world.js` Inselform, Orte, Kollisionen
- `js/nature.js`, `js/props.js` Gelände, Gras, Wasser, Bäume, Bauwerke, Wesen
- `js/shade.js`, `js/post.js` Himmel, Materialien, Nachbearbeitung
- `js/data.js` Gegenstände, Rezepte, Geschichte
- `js/game.js` Spielablauf, Steuerung, Speichern
- `js/cloud.js`, `js/cloud-config.js`, `firestore.rules` Google-Anmeldung und Online-Spielstand
- `sw.js` Offline-Speicher, bei Änderungen `VERSION` erhöhen

Verwendet [three.js](https://threejs.org) r170 (MIT-Lizenz).
