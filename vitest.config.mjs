import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const modules = fileURLToPath(new URL("./node_modules", import.meta.url));

export default defineConfig({
  resolve: {
    alias: [{ find: /^https:\/\/cdn\.jsdelivr\.net\/npm\/(@johnmorrisdotca\/[^@/]+)@[^/]+\//, replacement: `${modules}/$1/` }],
  },
  test: {
    include: ["scripts/*.test.mjs", "tests/unit/*.test.mjs"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json-summary"],
      include: [
        "src/concepts/2/**/*.ts",
        "src/scripts/*.mts",
        "scripts/{coverage,growth,make-*,manifest,tower-growth}.mjs",
        "concepts/2/scripts/{make-*,png-palette,serve}.mjs",
      ],
      exclude: [
        "**/*.d.ts",
        "scripts/{make-kanji,make-sky}.mjs",
        "src/concepts/2/{building,catalogue,halls,works}.ts",
        "src/concepts/2/data/**",
        "src/concepts/2/i18n/crests.*.ts",
      ],
      thresholds: { lines: 29, branches: 20, functions: 30, statements: 28 },
    },
  },
});
