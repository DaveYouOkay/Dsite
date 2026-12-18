---
title: '2D to 3D'
summary: 'A Blender add-on that turns an image into a textured 3D model in seconds, using the TripoSR AI'
---

A four-person school project. The add-on adds a button to Blender: pick an image, and a few seconds later a textured 3D model appears in the scene.

## How it works

- **AI generation:** the image goes to our Node.js server, which passes it to TripoSR, an open-source model that builds a 3D object from a single image.
- **Two back ends:** the server can call TripoSR hosted on Hugging Face, or run it on our own machine with an NVIDIA GPU. Swapping the AI model doesn’t require changing the add-on.
- **Model clean-up:** UV unwrapping, colours baked into a PNG texture, OBJ export.
- **Settings:** mesh resolution, how much of the image the object fills, background removal, output format.

## My part

- The add-on’s interface in Blender.
- Connecting all the parts: add-on, server and model processing.
- The project logo.
- The project report.

## Results

3 to 6 seconds per model depending on the chosen resolution. The front looks good, the back is rougher, since the AI has to guess what it can’t see.
