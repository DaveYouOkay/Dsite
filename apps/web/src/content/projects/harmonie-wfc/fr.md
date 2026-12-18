---
title: 'Harmonie WFC'
summary: 'Des paysages en 3D générés par Wave Function Collapse, en Rust avec Bevy, inspirés du jeu de société Harmonies'
---

Projet d’école à quatre, inspiré du jeu de société _Harmonies_, où l’on construit un paysage en posant des tuiles sur une grille hexagonale. Ici, c’est l’algorithme qui construit le paysage.

## Le principe

- **Wave Function Collapse :** chaque case de la grille hexagonale commence avec toutes les tuiles possibles (eau, champ, roche, arbre, ville…). L’algorithme en fixe une, retire de ses voisines les tuiles incompatibles, et recommence jusqu’à remplir la carte.
- **Monde vivant :** oiseaux en vol groupé (boids), nuages, effets d’eau et de feuilles qui tombent, musique.
- **Assets :** tuiles modélisées dans Blender, effets créés dans Houdini.
- **Jouable dans le navigateur :** le jeu complet est compilé en WebAssembly.

Le Lab en haut de cette page fait tourner le même solveur, porté en WebAssembly pour ce site. Change la graine ou les poids des tuiles pour voir un nouveau monde se construire.

## Ma part

- Le menu principal.
- Le sound design.
- Les captures vidéo pour présenter le projet.
- La direction artistique, construite avec les idées de toute l’équipe.
- Des corrections de bugs.
