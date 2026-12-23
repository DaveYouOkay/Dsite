# Changelog

Notable changes to [david-bezin.fr](https://david-bezin.fr), newest first.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The site deploys on every push to `main` and has no version numbers, so entries are grouped by commit date.

## Unreleased

### Added

- End-to-end tests for the contact form, and unit tests for the mail settings.

### Changed

- In production, the API refuses to start when required SMTP settings are missing, instead of accepting messages that would only reach the logs.
- The Harmonie WFC, 2D to 3D and R6SUE projects now have distinct positions in the project order.

### Fixed

- Contact form: a quick retry after a failed send is no longer mistaken for a bot and silently dropped.

## 2026-12-23

### Added

- Recommendation letters on the About page, linked from the matching timeline entries.
- Projects inside timeline entries, with role, stack and expandable details.

## 2026-12-20

### Added

- Player card banner for the GitHub profile README, in light and dark versions (`/github/banner.svg`, `/github/banner-dark.svg`).

## 2026-12-19

### Added

- Beszel server monitoring (CPU, RAM, disk) at `monitor.david-bezin.fr`, included in the nightly backups.
- Playwright checks in CI for mobile layout, the status page and accessibility (WCAG 2.2 AA).
- GitHub and demo links under the summary of project pages on phones.
- `favicon.ico` and Apple touch icon.

### Changed

- New favicon.

### Fixed

- Status page: heartbeat bars no longer overflow on phones, and long service names wrap.
- Layout on narrow phones and at 200% text size, including the header, mobile menu and WFC Lab.
- Accessibility: contrast of the status bars and the CV button, plus screen reader text for the player card, logo and language switch.

## 2026-12-18

### Added

- New projects: 2D to 3D, Multiverse and Verking.
- Structured data and wider SEO metadata across the site.
- `justfile` with common development commands.

### Changed

- Rewrote most project descriptions. Mindream is now DreamVault, and Rainbow Six Siege UE is now R6SUE.

### Security

- Updated `css-what` to 8.1.0 to clear known security advisories.

## 2026-12-15

### Added

- Image galleries and trailers on project pages.
- Generated link preview images for the site and each project.
- Dcv project.
- License: MIT for the source code, all rights reserved for personal content.
- Architecture documentation.

### Changed

- "Night garden" redesign with custom illustrations.
- Each project now has its own folder, with shared metadata and one text file per language.
- Upgraded to Astro 7.

## 2026-12-12

### Added

- WFC Lab: an in-browser Wave Function Collapse demo, written in Rust and compiled to WebAssembly.
- Public status page backed by Uptime Kuma, with server health in the footer.
- Skill details, linked to the projects that use them.

## 2026-12-11

### Added

- First version of the site in French and English: home, projects, about, blog, contact and legal pages, with light and dark themes.
- Contact API with validation, bot protection and rate limiting.
- Docker, Caddy and GitHub Actions setup for deployment to the VPS, with rollback and backups.
- First projects, the timeline, and the CV as a PDF in both languages.

### Fixed

- Caddy configuration changes now reach the running proxy on deploy.
- Empty `SMTP_FROM` and `CONTACT_TO` values fall back to the SMTP user.

### Security

- The contact API rejects requests larger than 32 KB.
