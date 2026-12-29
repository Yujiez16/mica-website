# micasupply.ca

Static site served by Vercel from the repository root.

- Edit page content in `src/pages/` (English) and `src/pages/zh/` (Chinese), the shared header and footer in `src/layout.html`, styles in `assets/site.css`.
- Stock comes from the Google Sheet (columns: name, category, condition, description, specs, availability, badge, featured, sort, plus optional price and qty). A GitHub Action pulls it every hour and rebuilds; run it now from the Actions tab ("Update stock").
- Rebuild locally: `node build.mjs` (add `--fetch` to pull the sheet first). Commit the generated `*.html`, `sitemap.xml` and `stock.json`.
- Moving to a new domain: change `SITE` in `build.mjs`, the og:image URL in `src/layout.html`, `robots.txt` and `llms.txt`, then rebuild.
