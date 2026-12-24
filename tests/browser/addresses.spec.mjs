import assert from "node:assert/strict";
import { test } from "./fixtures.mjs";
import catalogue from "../../src/concepts/2/catalogue.ts";
import { crestPath } from "../../concepts/2/names.js";
import { empty } from "../../src/concepts/2/data/book-families.ts";

test("crest aliases share one address and search works with Back and Forward", async ({ page, baseURL: origin }) => {
  const canonical = "/mon/885/ura-yamabuki";
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", { value: ({ url }) => (window.sharedUrl = url) });
  });
  for (const path of [canonical, "/mon/885", "/mon/ura-yamabuki"]) {
    await page.goto(`${origin}${path}?lang=en`);
    await page.locator(".crest-poster").waitFor();
    await page.waitForURL(`${origin}${canonical}?lang=en`);
    assert.equal(await page.locator(".crest-poster .p-number > b").textContent(), "885");
    const heading = page.locator(".crest-poster .p-title ruby");
    assert.equal(await heading.evaluate((node) => node.firstChild.textContent), "裏山吹");
    assert.equal(await heading.locator("rt").textContent(), "うらやまぶき");
    await page.locator(".p-share").click();
    assert.equal(await page.evaluate(() => window.sharedUrl), `https://hyakumon.com${canonical}`);
  }
  await page.goto(`${origin}${canonical}?lang=ja`);
  assert.equal(await page.locator(".crest-poster .p-title rt").textContent(), "うらやまぶき");
  const firstSearch = `${origin}/search?q=${encodeURIComponent("裏山吹")}&lang=en`;
  const secondSearch = `${origin}/search?q=paulownia+crest&lang=en`;
  const thirdSearch = `${origin}/search?q=yabuki&lang=en`;
  const response = await page.goto(firstSearch);
  assert((await response.text()).includes('<link rel="canonical" href="https://hyakumon.com/search" />'));
  const field = page.getByRole("searchbox", { name: "Search crests" });
  const kerria = page.locator('#finder .crests [data-go$="/ura-yamabuki"]');
  await kerria.waitFor();
  assert.equal(await kerria.locator(".row-ja rt").textContent(), "うらやまぶき");
  assert.equal(await field.inputValue(), "裏山吹");
  const historyLength = await page.evaluate(() => history.length);
  await field.fill("paulownia crest");
  await page.waitForURL(secondSearch);
  assert.equal(await page.evaluate(() => history.length), historyLength);
  await field.press("Enter");
  assert.equal(await page.evaluate(() => history.length), historyLength + 1);
  await field.fill("yabuki");
  await page.waitForURL(thirdSearch);
  await page.getByRole("button", { name: "Search crests", exact: true }).click();
  await page.goBack();
  await page.waitForURL(secondSearch);
  assert.equal(await field.inputValue(), "paulownia crest");
  await page.goBack();
  await page.waitForURL(firstSearch);
  await kerria.waitFor();
  assert.equal(await field.inputValue(), "裏山吹");
  await page.goForward();
  await page.waitForURL(secondSearch);
  await page.goBack();
  await kerria.click();
  await page.waitForURL(`${origin}/gallery/yamabuki/ura-yamabuki?lang=en`);
  await page.goBack();
  await page.waitForURL(firstSearch);
  await kerria.waitFor();

});

test("a renamed crest opens from its old name, on its page and in the halls", async ({ page, baseURL: origin }) => {
  for (const [old, now] of [
    ["/mon/kiku-no-eda", crestPath("kiku-no-orieda")],
    [`/mon/${catalogue.crests.choban[4]}/chochin`, crestPath("choban")],
  ]) {
    await page.goto(`${origin}${old}?lang=en`);
    await page.locator(".crest-poster").waitFor();
    await page.waitForURL(`${origin}${now}?lang=en`);
  }
  for (const [old, now] of [["kiku/kiku-no-eda", "kiku/kiku-no-orieda"], ["chochin/chochin", "choban/choban"]]) {
    await page.goto(`${origin}/gallery/${old}?lang=en`);
    await page.waitForURL(`${origin}/gallery/${now}?lang=en`);
  }
});

test("the museum plan lists source details for families still waiting", async ({ page, baseURL: origin }) => {
  await page.goto(`${origin}/building?lang=en`);
  const count = page.locator("#building-empty-count");
  await count.waitFor();
  assert.equal(await count.textContent(), "Families with no crest yet");
  assert.equal(await count.locator("+ dd").textContent(), String(empty.length));
  const labels = page.locator(".building-empty-families li");
  assert.equal(await labels.count(), empty.length);
  for (const [i, record] of empty.entries()) {
    const label = labels.nth(i);
    const side = record.page === "L" ? "left" : "right";
    assert(await label.isVisible(), record.family);
    assert.equal(await label.locator("[lang=ja]").textContent(), record.family);
    assert.equal(await label.locator(".building-coming").textContent(), "Coming");
    assert.equal(await label.locator("small").textContent(),
      `1892 book · frame ${record.frame}, ${side} page, row ${record.row}, column ${record.col} from the right`);
  }
});
