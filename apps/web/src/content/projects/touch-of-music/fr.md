---
title: 'Touch of Music'
summary: 'Un piano en réalité virtuelle dont le son est calculé à partir de la physique des cordes, joué avec les mains'
---

Projet d’école en binôme : un piano de 88 touches en VR, joué directement avec les mains grâce au suivi des mains du casque.

## Le principe

- **Pas d’échantillons audio :** chaque note est synthétisée. Sa fréquence vient de la longueur, de la tension et de la densité de la corde, comme sur un vrai piano.
- **Un son riche :** chaque note additionne plusieurs harmoniques, qui s’atténuent avec le temps.
- **Mains physiques :** les doigts poussent les touches au lieu de simplement les traverser.
- **Audio spatialisé :** le son vient de l’endroit où se trouve le piano dans la pièce.

## Ma part

- **L’enveloppe ADSR** (attaque, déclin, maintien, relâchement) : elle donne à chaque note sa forme dans le temps, réglée selon la fréquence pour que les graves résonnent plus longtemps que les aigus.
- Une scène de test au clavier, pour jouer sans casque.
- Les tests et la correction de bugs, en binôme sur le même code (peer coding).
