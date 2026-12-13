# dnd-cards.github.io
Browse D&amp;D spell cards.

## Local development

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The Vite dev server listens on `127.0.0.1` and uses the synthetic fixture by default. To use an existing local export, set `DND_LOCAL_EXPORT_DIR` in `.env.development.local` and restart Vite. Point it at the **export** directory containing `catalogue.json`, `spells/` and `card-backs/`. Use forward slashes in Windows paths. The original catalogue, WebPs and PDFs are served in place by the dev server.

The production build loads the published catalogue when an asset URL is configured. The dev-only route and fixture directory are outside the build. Vite's public-directory copying is disabled. Keep production exports, artwork and credentials outside the checkout. The tracked PDFs and WebPs under `fixtures/synthetic/` are blank test files.

## App structure

- `src/app/` owns the dark Spells layout and its responsive sidebar.
- `src/components/ui/` owns the local shadcn components. `components.json` configures the CLI.
- `src/features/catalogue/` owns the publishing catalogue contract and loading. `src/features/spells/` owns the card grid, pagination and filters panel.
- `tooling/local-cards.ts` serves development fixtures and private exports.

The publishing contract uses schema v1, stable card IDs, 63 × 88 mm trim, per-side bleed, WebP previews and a reusable back referenced by ID. The target print profile is `jpeg-max` at 300 ppi. The app preserves the profile reported by older exports. The universal and alternate back IDs are available to the future print builder.

## Asset and Pages configuration

`VITE_CARD_ASSET_BASE_URL` optionally points to the directory containing `catalogue.json` and its relative files. It accepts a same-origin path or an HTTP(S) URL. Cross-origin asset hosting needs CORS support for catalogue fetches and future client-side PDF fetches. Treat Vite-prefixed variables as public. The Pages build reads this value from the GitHub Actions repository variable of the same name. A cloud account is optional for local development and the empty shell.

For approved card releases, deploy the catalogue and its referenced WebPs and PDFs to Cloudflare Workers Static Assets on the Free plan. Preserve their paths and include [`_headers`](tooling/cloudflare-assets/_headers) at the root of the upload folder. Use the resulting `workers.dev` address as `VITE_CARD_ASSET_BASE_URL` when connecting the release to GitHub Pages.

The organization site uses `/` as the Vite base. For a subdirectory build, set `VITE_BASE_PATH` with leading and trailing slashes.

The Pages workflow tests and builds on pull requests and pushes to `main`. Public deployment runs only when manually dispatched on the default branch. The repository's Pages source must be set to **GitHub Actions**. The first dispatch and any connection to actual card content require Frank's approval.
