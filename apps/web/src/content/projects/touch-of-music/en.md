---
title: 'Touch of Music'
summary: 'A virtual reality piano whose sound is computed from string physics, played with your bare hands'
---

A two-person school project: an 88-key piano in VR, played with your hands through the headset’s hand tracking.

## How it works

- **No audio samples:** every note is synthesized. Its frequency comes from the string’s length, tension and density, as on a real piano.
- **A rich sound:** each note adds up several harmonics that fade over time.
- **Physical hands:** fingers push the keys down instead of passing through them.
- **Spatial audio:** the sound comes from where the piano stands in the room.

## My part

- **The ADSR envelope** (attack, decay, sustain, release): it gives each note its shape over time, tuned by frequency so low notes ring longer than high ones.
- A keyboard test scene, to play without a headset.
- Testing and bug fixing, pair-programming with my teammate.
