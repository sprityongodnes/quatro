# Mise à jour : langue, compteur de sources, liens courts

## Ce qui change
1. **Langue du jeu** : français ou anglais selon la langue du téléphone ou du navigateur (le néerlandais et les autres langues tombent sur l'anglais). Choix manuel dans **Profil > Réglages > Langue** (Auto, Français, English).
2. **Compteur de sources** : chaque appareil est compté une fois, avec la source du lien (`?src=...`). Il note la première visite, la première partie finie, le retour un autre jour et l'installation. Aucune donnée personnelle.
3. **Chiffres** : ouvre `https://sprityongodnes.github.io/quatro/?stats` pour voir le tableau par source (Tout, 7 jours, 30 jours).
4. **Liens courts** pour les vidéos : `/quatro/l1/` à `/quatro/l8/`, plus `yt`, `long1`, `itch`, `ph`, `hn`. Chacun ouvre le jeu avec la bonne source.
5. **Aperçu des liens** (image et texte quand on colle le lien dans Discord, Reddit, etc.) : fichier `og.png`.
6. Le bouton Partager ajoute `?src=partage` au lien.

## À envoyer sur GitHub (Add file > Upload files)
Glisse **tout le contenu de ce dossier** sauf `rulesim`, `database.rules.json` et `database.rules.ANCIEN.json` (ces trois-là sont pour Firebase ou pour info) :
- `index.html`, `net.js`, `og.png`
- les 13 dossiers de liens courts (`l1` … `hn`)

**Ne remplace pas `config.js`** : celui du site contient ta vraie clé.

## À publier dans Firebase
Realtime Database > **Règles** : efface tout, colle `database.rules.json`, **Publier**.
Il ajoute le dossier `acq` (provenance). Retour en arrière possible avec `database.rules.ANCIEN.json`.

## À tester après la mise en ligne (5 minutes)
1. Ouvre `.../quatro/l4/` sur un téléphone : le jeu s'ouvre.
2. Joue une partie jusqu'au bout.
3. Ouvre `.../quatro/?stats` : la ligne `yt-l4` doit afficher 1 visiteur et 1 première partie.
4. Si le tableau affiche « Impossible de charger », les règles ne sont pas publiées.

Les tests ont été faits sur un faux Firebase qui applique les règles (74 scénarios), pas sur le vrai.
