---
title: 'Verking'
summary: 'A Worms-like in Python with Pygame: procedural destructible terrain, grenades, rockets and up to 8 teams'
---

A project for the Python scripting course at ESGI, built by three of us in two weeks. The brief: remake a game in the spirit of _Worms_, where teams fight turn by turn on a side-view battlefield.

Here the worms are replaced by Vikings, hence the name: _ver_ (French for “worm”) + _king_, which sounds like “Viking”.

## The game

- **Procedural terrain:** the map is generated from Perlin noise, so every match is different.
- **Destructible terrain:** every explosion digs a hole in the map.
- **Two weapons:** the grenade, affected by gravity, and the rocket, affected by gravity and wind. Right-click shows the trajectory before you fire.
- **2 to 8 teams** of up to 4 characters each, with a timer on every turn.

## My part

- The character class and the code layout (settings file, separate modules).
- The grenade: throwing it and the trajectory preview.
- The main menu, the title screen and the art overhaul.
- Refactoring, bug fixes and the README.
