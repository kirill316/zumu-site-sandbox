# Redline Carriers sample site

Synthetic test site for Site Beaver end-to-end tests. Every name, number and address is invented.

- `npm run build` writes the site to `dist/` and fails on a broken link or a page without a title.
- Pages live in `src/pages`, shared parts in `src/partials`, facts in `src/site.json`, styles in `src/assets/site.css`.
- `main` is the live site; every change is made on a branch and published by merging it into `main`.
