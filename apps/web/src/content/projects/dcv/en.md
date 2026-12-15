---
title: 'Dcv'
summary: 'One-page LaTeX resume template with 14 colour themes and one-command builds on Windows, Linux and macOS'
---

## Context

Dcv started from [Simple Hipster CV](https://github.com/latex-ninja/hipster-cv) by LaTeX Ninja. I wanted a resume I could keep in plain text, version with Git and restyle without touching the content.

## The concept

All the content lives in a single file, `main.tex`. The look is chosen at build time: one command builds the PDF in any of the 14 colour themes (Light, Midnight, Sakura, Nordic, Edgerunner…), and another builds all of them at once.

## Results

- **14 themes** defined in one style file, switched without editing the resume.
- **One-command builds** on Windows (double-click `build.bat`), Linux and macOS.
- **Automatic naming:** the script reads your name from `main.tex` and outputs e.g. `CV_Doe_Jane_Light.pdf`.
- **Clean workspace:** temporary LaTeX files go to `build/`, PDFs to `output/`.

## Why

LaTeX gives a precise, print-ready layout, but setting it up is often the hard part, especially on Windows. The goal was a template anyone can clone, fill in and build without learning the toolchain first.

## Architecture

- `resume.cls`: the layout and the commands used in the content (`\cvheader`, `\cvWorkEvent`, `\cvProjectEvent`, `\cvEduEvent`…).
- `resume-themes.sty`: each theme is a `\DeclareOption` block of hex colours. The build scripts detect new themes automatically.
- Build scripts in three flavours: `.sh` for Linux/macOS, `.ps1` for PowerShell and `.bat` wrappers that bypass the execution policy so Windows users can just double-click. They use `latexmk` when available and fall back to `pdflatex`.

## Takeaways

Writing the same build logic for Bash, PowerShell and Batch taught me a lot about cross-platform scripting, and making a tool for other people meant spending as much time on the README and error messages as on the template itself.
