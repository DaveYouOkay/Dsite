---
title: 'Verking'
summary: 'Un Worms-like en Python avec Pygame : terrain procédural et destructible, grenades, roquettes et jusqu’à 8 équipes'
---

Projet du cours de scripting Python à l’ESGI, fait à trois en deux semaines. Le sujet : refaire un jeu dans l’esprit de _Worms_, où des équipes s’affrontent au tour par tour sur un terrain vu de profil.

Ici, les vers sont remplacés par des Vikings, d’où le nom : _Ver_ + _King_, qui sonne comme « Viking ».

## Le jeu

- **Terrain procédural :** la carte est générée à partir de bruit de Perlin, différente à chaque partie.
- **Terrain destructible :** chaque explosion creuse un trou dans la carte.
- **Deux armes :** la grenade, soumise à la gravité, et la roquette, soumise à la gravité et au vent. Un clic droit affiche la trajectoire avant de tirer.
- **De 2 à 8 équipes**, jusqu’à 4 personnages chacune, avec un chrono par tour.

## Ma part

- La classe du personnage et l’organisation du code (fichier de réglages, modules séparés).
- La grenade : le lancer et l’aperçu de trajectoire.
- Le menu principal, l’écran titre et la refonte graphique.
- Des refactorisations et corrections de bugs, et le README.
