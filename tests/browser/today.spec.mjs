import assert from "node:assert/strict";
import { test } from "./fixtures.mjs";

for (const [width, height] of [[1280, 800], [390, 844]]) {
  const phone = width < 720;
  test.describe(`${width} × ${height}`, () => {
    test.use({ viewport: { width, height }, isMobile: phone, hasTouch: phone, reducedMotion: "reduce", timezoneId: "UTC" });
    test("the entrance and Today show the local date and change at midnight", async ({ page, baseURL: origin }) => {
      await page.clock.install({ time: new Date("2025-01-01T23:59:55Z") });
      await page.clock.pauseAt(new Date("2025-01-01T23:59:58Z"));
      await page.goto(`${origin}/?lang=en`);
      await page.locator("html:not(.pending)").waitFor();
      const entrance = page.locator("#splash");
      const enter = entrance.getByRole("button", { name: "Enter the gallery" });
      const poster = await entrance.innerText();
      for (const phrase of ["The crest gallery", "Seeing is believing.", "A hundred crests, each drawn before your eyes with compass and ruler."]) {
        assert(poster.toLowerCase().includes(phrase.toLowerCase()), `${width} × ${height}: ${phrase}`);
      }
      assert(await entrance.locator(".sun").isVisible());
      assert(await enter.isVisible());
      assert.equal(await entrance.locator('.today, a[href^="/today"]').count(), 0);
      assert(await entrance.locator(".poster").evaluate((node) => node.scrollWidth <= node.clientWidth));
      console.log(`${width} × ${height} entrance: gallery label, lead, line, sun and gallery entry`);

      await enter.click();
      await page.clock.runFor(20);
      await page.locator("#open-finder").click();
      const today = page.locator('#finder a[href="/today?lang=en"]');
      assert.equal(await today.count(), 1);
      await today.click();
      await page.waitForURL(`${origin}/today?lang=en`);
      const calendar = page.locator(".today-calendar");
      const exhibit = page.locator(".today-exhibit");
      const crest = exhibit.getByRole("link");
      const time = calendar.locator("time");
      await calendar.locator("svg").waitFor();
      await crest.locator("svg").waitFor();
      assert.equal(await page.title(), "Today");
      const a = await calendar.boundingBox();
      const b = await exhibit.boundingBox();
      if (phone) assert(a.y + a.height <= b.y && a.x === b.x, "The calendar stacks above the crest");
      else assert(a.x + a.width <= b.x && a.y === b.y, "The calendar sits to the left of the crest");
      assert(await page.locator("html").evaluate((node) => node.scrollWidth <= node.clientWidth));
      assert.equal(await time.getAttribute("datetime"), "2025-01-01");
      const first = await crest.getAttribute("href");
      await page.clock.runFor(4000);
      assert.equal(await time.getAttribute("datetime"), "2025-01-02");
      const next = await crest.getAttribute("href");
      assert.notEqual(first, next);
      assert.match(next, /^\/mon\/\d+\/[\w-]+\?lang=en$/);
      await crest.click();
      await page.waitForURL(origin + next);
      await page.locator(".crest-poster").waitFor();
    });
  });
}

test("a dated address keeps its day and its crest, with the days either side", async ({ page, baseURL: origin }) => {
  await page.clock.setFixedTime(new Date("2026-12-22T03:00:00Z"));
  await page.goto(`${origin}/today?lang=en`);
  const crest = page.locator(".today-exhibit a");
  const first = await crest.getAttribute("href");
  await page.getByRole("link", { name: "Link to this day" }).click();
  await page.waitForURL(`${origin}/today/2026-12-22?lang=en`);
  await page.clock.setFixedTime(new Date("2027-03-01T03:00:00Z"));
  await page.reload();
  assert.equal(await crest.getAttribute("href"), first);
  assert.equal(await page.locator(".today-calendar time").getAttribute("datetime"), "2026-12-22");
  await page.getByRole("link", { name: "Previous day" }).click();
  await page.waitForURL(`${origin}/today/2026-12-21?lang=en`);
  await page.getByRole("link", { name: "Next day" }).waitFor();
  for (const bad of ["2027-03-09", "2026-12-02", "soon"]) {
    await page.goto(`${origin}/today/${bad}?lang=en`);
    await page.waitForURL(`${origin}/today?lang=en`);
  }
});
