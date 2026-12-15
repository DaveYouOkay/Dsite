---
title: 'Dcv'
summary: 'Modèle de CV LaTeX d’une page avec 14 thèmes de couleurs et une compilation en une commande sur Windows, Linux et macOS'
---

## Contexte

Dcv part de [Simple Hipster CV](https://github.com/latex-ninja/hipster-cv) de LaTeX Ninja. Je voulais un CV que je peux garder en texte brut, versionner avec Git et changer de style sans toucher au contenu.

## Le concept

Tout le contenu est dans un seul fichier, `main.tex`. Le style se choisit à la compilation : une commande génère le PDF dans l’un des 14 thèmes de couleurs (Light, Midnight, Sakura, Nordic, Edgerunner…), une autre les génère tous d’un coup.

## Résultats

- **14 thèmes** définis dans un seul fichier de style, interchangeables sans modifier le CV.
- **Compilation en une commande** sur Windows (double-clic sur `build.bat`), Linux et macOS.
- **Nommage automatique :** le script lit ton nom dans `main.tex` et produit par exemple `CV_Doe_Jane_Light.pdf`.
- **Espace de travail propre :** les fichiers temporaires LaTeX vont dans `build/`, les PDF dans `output/`.

## Pourquoi

LaTeX donne une mise en page précise et prête à imprimer, mais l’installation est souvent la partie difficile, surtout sur Windows. Le but : un modèle que n’importe qui peut cloner, remplir et compiler sans apprendre toute la chaîne d’outils.

## Architecture

- `resume.cls` : la mise en page et les commandes utilisées dans le contenu (`\cvheader`, `\cvWorkEvent`, `\cvProjectEvent`, `\cvEduEvent`…).
- `resume-themes.sty` : chaque thème est un bloc `\DeclareOption` de couleurs hexadécimales. Les scripts détectent automatiquement les nouveaux thèmes.
- Des scripts de compilation en trois versions : `.sh` pour Linux/macOS, `.ps1` pour PowerShell et des `.bat` qui contournent la politique d’exécution pour qu’un double-clic suffise sur Windows. Ils utilisent `latexmk` s’il est installé, sinon `pdflatex`.

## Ce que j’en retiens

Écrire la même logique de compilation en Bash, PowerShell et Batch m’a beaucoup appris sur les scripts multiplateformes, et faire un outil pour d’autres m’a fait passer autant de temps sur le README et les messages d’erreur que sur le modèle lui-même.
