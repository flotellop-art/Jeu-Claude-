# Le Phare

Un jeu d'adresse pour navigateur, sur ordinateur et sur téléphone. La nuit tombe : dirige le faisceau du phare pour guider les navires entre les récifs jusqu'au port, et repousse ce qui rôde dans le noir. À chaque aube, choisis une amélioration. La septième nuit, le Léviathan arrive. Ensuite, la veille continue sans fin.

Chaque jour, le « Défi du jour » donne les mêmes nuits et les mêmes choix à chaque essai. Le carnet de bord garde les exploits et les totaux.

## Jouer en local

Il faut Node 20 ou plus récent. Aucune dépendance à installer.

```
npm start
```

Ouvre ensuite http://localhost:8080.

| Action | Téléphone | Ordinateur |
| --- | --- | --- |
| Diriger la lumière | glisser le doigt | souris, ou flèches |
| Éclat | bouton éclair, ou deuxième doigt | Espace, ou clic droit |
| Pause | bouton pause | Échap |
| Choisir une amélioration | toucher la carte | clic, ou touches 1, 2, 3 |

## Organisation

- `js/sim.js` : les règles d'une nuit, sans affichage, avancées par petits pas de temps.
- `js/nights.js`, `js/upgrades.js` : contenu des nuits, météo, améliorations.
- `js/feats.js` : exploits du carnet de bord.
- `js/scene.js`, `js/shaders.js`, `js/models.js` : image 3D. Tous les modèles sont construits par le code.
- `js/ui.js`, `js/icons.js`, `css/style.css` : compteurs et écrans.
- `js/quality.js` : finesse de l'image adaptée à l'appareil.
- `js/audio.js` : sons et musique, synthétisés par le navigateur.
- `js/main.js` : boucle de jeu et commandes.

## Vérifier

```
npm test        # règles du jeu
npm run bots    # difficulté, mesurée par des joueurs automatiques
node tools/upgrades.mjs    # effet de chaque amélioration
```

## Licences des éléments inclus

- [Three.js](https://threejs.org) r187, réduit aux classes utilisées, dans `vendor/` (MIT).
- Polices Limelight et Jost, dans `fonts/` (SIL Open Font License 1.1).
