---
title: 'Raid & Conquer: God’s Fury'
summary: 'A simplified real-time strategy game in VR and multiplayer, using an ECS to handle a large number of units'
---

A three-person school project: a simplified real-time strategy (RTS) game, played in virtual reality and multiplayer.

## The technical challenge

An RTS has to move many units at once, and VR can’t afford dropped frames. The game relies on Unity’s ECS (Entity Component System), which processes units in bulk instead of one at a time.
