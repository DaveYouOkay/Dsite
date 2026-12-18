---
title: '2D to 3D'
summary: 'Un add-on Blender qui transforme une image en modèle 3D texturé en quelques secondes, grâce à l’IA TripoSR'
---

Projet d’école à quatre. L’add-on ajoute un bouton dans Blender : on choisit une image, et quelques secondes plus tard un modèle 3D texturé apparaît dans la scène.

## Le principe

- **Génération par IA :** l’image part vers notre serveur Node.js, qui la passe à TripoSR, un modèle open source qui crée un objet 3D à partir d’une seule image.
- **Deux moteurs :** le serveur peut appeler TripoSR hébergé sur Hugging Face, ou le faire tourner sur notre propre machine avec une carte NVIDIA. Changer de modèle d’IA ne demande pas de toucher à l’add-on.
- **Nettoyage du modèle :** dépliage des UV, couleurs converties en texture PNG, export en OBJ.
- **Réglages :** résolution du maillage, part de l’objet dans l’image, suppression de l’arrière-plan, format du fichier.

## Ma part

- L’interface de l’add-on dans Blender.
- Le lien entre toutes les parties : add-on, serveur et traitement du modèle.
- Le logo du projet.
- Le rapport du projet.

## Résultats

Entre 3 et 6 secondes par modèle selon la résolution choisie. Le rendu est bon de face, plus approximatif de dos, puisque l’IA doit deviner ce qu’elle ne voit pas.
