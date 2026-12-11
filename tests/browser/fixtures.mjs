import { fileURLToPath } from "node:url";
import { test as base } from "@playwright/test";
import manifest from "../../package.json" with { type: "json" };

export const test = base.extend({
  page: async ({ page }, use) => {
    // Serve the same pinned modules as the live site from the lockfile, including all crest artwork.
    await page.route("https://cdn.jsdelivr.net/npm/**", async (route) => {
      const { pathname } = new URL(route.request().url());
      const match = /^\/npm\/(@johnmorrisdotca\/[^/@]+)@([^/]+)\/(dist\/[\w./-]+)$/.exec(pathname);
      if (!match || manifest.devDependencies[match[1]] !== match[2] || match[3].split("/").includes("..")) {
        await route.abort();
        return;
      }
      await route.fulfill({
        path: fileURLToPath(new URL(`../../node_modules/${match[1]}/${match[3]}`, import.meta.url)),
        headers: { "access-control-allow-origin": "*" },
      });
    });
    await use(page);
  },
});

export { expect } from "@playwright/test";
