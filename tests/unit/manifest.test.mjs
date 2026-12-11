import { fileURLToPath } from "node:url";
import { afterEach, expect, test, vi } from "vitest";
import { readManifest } from "../../scripts/manifest.mjs";

afterEach(() => vi.unstubAllGlobals());

test("reads the pinned manifest and recovers motif families and chapters from the adjacent module", async () => {
  const path = fileURLToPath(new URL("../../node_modules/@johnmorrisdotca/kamon-crests/dist/manifest.json", import.meta.url));
  const manifest = await readManifest(path);
  expect(manifest.version).toBe("1.17.0");
  expect(manifest.crests).toEqual(expect.arrayContaining([expect.objectContaining({ id: "ura-yamabuki", family: "yamabuki" })]));
  expect(manifest.families).toEqual(expect.arrayContaining([expect.objectContaining({ id: "yamabuki", chapter: "plants" })]));
  expect(manifest.chapters).toEqual(expect.arrayContaining([expect.objectContaining({ id: "plants" })]));
});

test("reports a missing source before attempting to read anything", async () => {
  await expect(readManifest()).rejects.toThrow("Supply a package version or a local manifest JSON");
});

test("rejects incomplete published data with the failing request's address and status", async () => {
  const fetch = vi.fn(async (url) => ({
    ok: url.endsWith(".json"),
    status: url.endsWith(".json") ? 200 : 404,
    url,
    text: async () => '{"version":"1.17.0","crests":[]}',
  }));
  vi.stubGlobal("fetch", fetch);
  await expect(readManifest("1.17.0")).rejects.toThrow(/404 retrieving .*\/dist\/manifest\.js/);
  expect(fetch).toHaveBeenCalledTimes(2);
});
