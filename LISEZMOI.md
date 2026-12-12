# Quatro Puissance 4 : mettre le jeu en ligne

Ce dossier contient le jeu complet. Le solo, les puzzles et les leçons marchent dès que le site est en ligne.
Pour jouer entre amis et avoir le classement, il faut en plus une petite base de données gratuite (Firebase).
Compte une vingtaine de minutes, une seule fois.

## 1. Créer le projet Firebase
1. Va sur https://console.firebase.google.com et connecte-toi avec un compte Google.
2. **Ajouter un projet**, donne-lui un nom (par exemple `quatro-p4`).
3. Désactive Google Analytics (inutile), puis **Créer le projet**.

## 2. Créer la base de données
1. Menu de gauche : **Build > Realtime Database > Créer une base de données**.
2. Choisis l'emplacement **Belgique (europe-west1)** ou un autre proche de toi.
3. Choisis le **mode verrouillé** et valide.
4. Copie l'adresse affichée en haut de la page de données. Elle ressemble à
   `https://quatro-p4-default-rtdb.europe-west1.firebasedatabase.app`. C'est ton `databaseURL`.

## 3. Publier les règles de sécurité
1. Dans Realtime Database, onglet **Règles**.
2. Efface tout, colle le contenu du fichier `database.rules.json`, clique **Publier**.

Ces règles empêchent quelqu'un de modifier le niveau d'un autre joueur.

## 4. Activer la connexion anonyme
1. **Build > Authentication > Commencer**.
2. Onglet **Mode de connexion** (Sign-in method), choisis **Anonyme**, active-le, enregistre.

Les joueurs n'ont aucun compte à créer : chacun reçoit un identifiant automatique lié à son navigateur.

## 5. Récupérer la clé de l'application
1. Roue dentée en haut à gauche, **Paramètres du projet**, onglet **Général**.
2. En bas, **Vos applications**, clique sur l'icône web `</>`, donne un nom, **Enregistrer l'application**.
3. Dans le code affiché, copie la valeur de `apiKey`.

## 6. Remplir config.js
Ouvre `config.js` dans un éditeur de texte et remplace les deux valeurs :
```js
window.QUATRO_CONFIG = {
  apiKey: "ta-cle-apiKey",
  databaseURL: "https://ton-projet-default-rtdb.europe-west1.firebasedatabase.app"
};
```
Ces valeurs ne sont pas secrètes, c'est normal que le site les montre.

## 7. Mettre le site en ligne avec GitHub Pages
1. Sur https://github.com, **New repository**, nom `quatro`, visibilité **Public**, **Create**.
2. **uploading an existing file**, puis glisse **tout le contenu** de ce dossier (`index.html`, `config.js`, `net.js`, `sw.js`, `manifest.webmanifest` et le dossier `icons`). Clique **Commit changes**.
3. **Settings > Pages**, Source : **Deploy from a branch**, branche `main`, dossier `/ (root)`, **Save**.
4. Après environ une minute, ton jeu est en ligne sur `https://TON-PSEUDO.github.io/quatro/`.

## 8. Jouer avec les potes
Envoie le lien du site. Chacun va dans **En ligne**, choisit un pseudo, puis :
- **Créer une partie** : tu obtiens un code et un lien d'invitation à envoyer.
- **Chercher un adversaire** : file classée, il faut être au moins deux à chercher en même temps.
Sur téléphone, **Ajouter à l'écran d'accueil** pour l'avoir comme une appli.

## Bon à savoir
- **Gratuit** : le forfait gratuit de Firebase (Spark) suffit largement pour un groupe d'amis.
- **Identité** : ton pseudo et ton Elo sont liés à ton navigateur. Si tu effaces les données du site ou changes d'appareil, tu repars avec un nouveau profil.
- **Confiance** : les règles protègent les profils, mais pas contre quelqu'un qui bidouille ses propres parties. C'est un jeu entre amis, pas un tournoi.
- **Pseudos** : ils sont libres et non modérés. Tu peux supprimer un joueur depuis la console Firebase (Realtime Database > players).
- **Clé API** (facultatif) : dans la console Google Cloud (Identifiants), tu peux restreindre ta clé à l'adresse de ton site.
- **Si ça ne marche pas** : l'onglet En ligne affiche la raison. « Connexion anonyme refusée » veut dire que l'étape 4 manque, « Accès refusé » que l'étape 3 manque.
- **Mettre à jour le jeu** : remplace les fichiers dans ton dépôt GitHub (le jeu se recharge tout seul chez tes amis).
