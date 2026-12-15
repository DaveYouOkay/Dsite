# Projects

One folder per project. The folder name is the URL slug.

```
my-project/
  meta.yaml       shared data: category, stack, role, date, links, cover, gallery…
  fr.md           French text: title, summary + the case study body
  en.md           English text (optional: without it the project is FR only)
  cover.png       optional, referenced from meta.yaml as ./cover.png
  gallery/        optional screenshots, referenced from meta.yaml
```

The schemas (every allowed field) are in `src/content.config.ts`.

## meta.yaml

```yaml
category: [game, vr] # web | application | game | vr | tool
stack: [Unity, C#, VR] # skills from src/data/skills.ts, or declared topics
role: school # personal | school | work
date: 2025-06
cover: ./cover.png
featured: true # shown on the home page
ongoing: true # "In development" badge
order: 20 # lower comes first, then newest first
links: { github: 'https://…', demo: 'https://…', itch: 'https://…', video: 'https://…' }
trailer: 'https://www.youtube.com/watch?v=…' # or /media/clip.mp4 in public/; played on click
gallery:
  - src: ./gallery/boss-fight.png
    alt: { fr: 'Combat contre le boss', en: 'Boss fight' }
  - src: ./gallery/menu.gif # GIFs stay animated
```

## fr.md / en.md

```markdown
---
title: 'My project'
summary: 'One sentence, 220 characters max.'
draft: true # optional: hides this language in production
---

## Context

…
```
