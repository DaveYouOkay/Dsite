---
title: 'Harmonie WFC'
summary: '3D landscapes generated with Wave Function Collapse, in Rust with Bevy, inspired by the board game Harmonies'
---

A four-person school project inspired by the board game _Harmonies_, where players build a landscape by placing tiles on a hex grid. Here, the algorithm builds the landscape.

## How it works

- **Wave Function Collapse:** every cell of the hex grid starts with every possible tile (water, field, rock, tree, city…). The algorithm picks one, removes the incompatible tiles from its neighbours, and repeats until the map is full.
- **A living world:** flocking birds (boids), clouds, water and falling-leaf effects, music.
- **Assets:** tiles modelled in Blender, effects made in Houdini.
- **Playable in the browser:** the full game is compiled to WebAssembly.

The Lab at the top of this page runs the same solver, ported to WebAssembly for this site. Change the seed or the tile weights to watch a new world build itself.

## My part

- The main menu.
- Sound design.
- Video captures to showcase the project.
- The overall art direction, shaped with ideas from the whole team.
- Bug fixes.
