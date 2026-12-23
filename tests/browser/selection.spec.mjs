import assert from "node:assert/strict";
import { expect, test } from "./fixtures.mjs";

// A drag or a long press over a control, or over a label on the plan or the model, must select nothing. A search field must still select.
const CONTROLS = 'button, summary, select, label, [role="button"], [role="tab"], [role="switch"], [role="checkbox"], [role="radio"], [role="menuitem"], [role="option"], input[type="range"], input[type="checkbox"], input[type="radio"], a.tool, .building-views a, .lbl, output, .set-name, .building-layers > span, #building-model-help, .building-legend, .building-plan-scroll text, .building-facade text, .model-label, #hint, #walk-label';
const FIELDS = 'textarea, input[type="search"], input[type="text"]';
const PAGES = ["/", "/gallery/fuji", "/today", "/mon/885/ura-yamabuki", "/book", "/building", "/building?view=3d&floor=4", "/directory", "/search?q=fuji", "/credits", "/works"];

const walk = ([controls, fields]) => {
  const effective = (node) => {
    for (let at = node; at; at = at.assignedSlot ?? at.parentElement ?? at.getRootNode().host) {
      const style = getComputedStyle(at);
      const value = style.userSelect || style.webkitUserSelect;
      if (value !== "auto") return value;
    }
    return "auto";
  };
  const wrong = [];
  const say = (node) => `${node.localName}${node.id ? `#${node.id}` : ""}${node.classList[0] ? `.${node.classList[0]}` : ""}`;
  const visit = (root) => {
    for (const node of root.querySelectorAll(controls)) if (effective(node) !== "none") wrong.push(`selectable: ${say(node)}`);
    for (const node of root.querySelectorAll(fields)) if (effective(node) === "none") wrong.push(`field not selectable: ${say(node)}`);
    for (const node of root.querySelectorAll("*")) if (node.shadowRoot) visit(node.shadowRoot);
  };
  visit(document);
  return wrong;
};

test("no control or scene label on the main pages can be selected", async ({ page, baseURL: origin }) => {
  test.setTimeout(180_000);
  const wrong = new Set();
  const look = async (name) => {
    for (const line of await page.evaluate(walk, [CONTROLS, FIELDS])) wrong.add(`${name} ${line}`);
  };
  for (const path of PAGES) {
    await page.goto(`${origin}${path}`);
    await page.waitForLoadState("networkidle");
    await look(path);
  }
  await page.goto(`${origin}/`);
  await page.locator("#splash [data-lang-button]").click();
  const languages = page.locator("dialog:has(.langs)");
  await expect(languages).toBeVisible();
  await look("language");
  await page.keyboard.press("Escape");
  await expect(languages).toBeHidden();
  await page.locator("#enter").click();
  await page.locator("#open-settings").click();
  await look("settings");
  assert.deepEqual([...wrong].sort(), []);
});
