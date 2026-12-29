# Hyakumon 百紋

Hyakumon is a static museum of Japanese family crests from [`@johnmorrisdotca/kamon-crests`](https://github.com/johnmorrisdotca/kamon-crests). The [White Room notes](concepts/2/README.md) describe the gallery, and the [museum plan](docs/building.md) describes the building and how it grows. Vercel serves the locally assembled `public/` directory without running the build or installing dependencies.

## Unreleased

- 地下の「名字の間」で、216の名字をふりがな、ローマ字、家紋と一緒に見られます。 / Visit the basement Hall of Names to see 216 surnames with their readings, romaji and recorded crests. [Hall of Names](https://hyakumon.com/kamei)

## Develop and check

Use Node.js 24 and pnpm 10.34.10 from the checkout root.

```sh
pnpm install --frozen-lockfile
pnpm exec playwright install chromium
lsof -iTCP:8476 -sTCP:LISTEN
HYAKUMON_TEST_PORT=8476 pnpm check
```

Use an available port from 8475 to 8499. `pnpm check` runs Biome lint, strict TypeScript checks, the static build, Vitest with V8 coverage, the release checks, and Playwright. The browser suite tests navigation and desktop and phone layouts, compares reference screenshots, and runs axe accessibility checks. All of these run locally.

- `pnpm lint` runs Biome's recommended lint rules. The formatter is disabled because applying it would reformat existing files.
- `pnpm test` runs the unit and data tests. `pnpm test:coverage` enforces the coverage floors in `vitest.config.mjs` and writes an HTML report to `coverage/index.html`. The floors may only rise.
- `python3 scripts/release.py` builds `public/` and checks the dictionaries, catalogue and generated routes. Serve the resulting site with `node concepts/2/scripts/serve.mjs 8475` after checking that port is free.
- `HYAKUMON_TEST_PORT=8476 pnpm test:browser` runs just the browser checks against the built site. After an intentional visual change, use `HYAKUMON_TEST_PORT=8476 pnpm test:browser --update-snapshots=changed` on macOS and review the resulting changes in `tests/browser/screenshots/`.

The browser tests load the same pinned crest and interface packages as the gallery from the local dependency installation. The static site keeps its own module URLs.
