import works from "../concepts/2/works.js";

const scope = "@johnmorrisdotca/";
const search = `https://registry.npmjs.org/-/v1/search?text=${scope.slice(0, -1)}&size=250`;
const npmBase = "https://www.npmjs.com/package/";

async function request(url, source, method) {
  try {
    return await fetch(url, { method, redirect: "manual", signal: AbortSignal.timeout(10_000) });
  } catch (error) {
    throw new Error(`${source} is unavailable at ${url}: ${error.cause?.message ?? error.message}`);
  }
}

async function checkWorks() {
  const response = await request(search, "npm registry search", "GET");
  if (response.status !== 200) throw new Error(`npm registry search is unavailable (HTTP ${response.status})`);
  const { total, objects } = await response.json();
  if (!Array.isArray(objects) || objects.length !== total) throw new Error("npm registry search did not return a complete result set");
  const published = new Map(objects.map(({ package: entry }) => [entry.name, entry.links])
    .filter(([name]) => name.startsWith(scope)));
  if (!published.size) throw new Error(`npm registry search returned no ${scope} packages`);

  const entries = works.flatMap((group) => group.works);
  const names = new Set();
  const problems = [];
  const demos = [];
  for (const work of entries) {
    const name = scope + work.name;
    if (names.has(name)) problems.push(`${name} appears more than once`);
    names.add(name);

    if (!published.has(name)) {
      if (work.npm) problems.push(`${name} has an npm link but is not published`);
      else if (work.nonNpm !== true) problems.push(`${name} is not published and is missing the nonNpm flag`);
      continue;
    }
    if (work.nonNpm) problems.push(`${name} is published but marked nonNpm`);
    if (work.npm !== npmBase + name) problems.push(`${name} needs its published npm link`);

    const homepage = published.get(name)?.homepage;
    const [, owner, repo] = work.github ? new URL(work.github).pathname.split("/") : [];
    const pages = /^https:\/\/[^/]+\.github\.io\//.test(homepage ?? "") ? homepage : owner && `https://${owner}.github.io/${repo}/`;
    if (work.demo || pages) demos.push({ work, url: work.demo || pages });
  }
  for (const name of published.keys()) {
    if (!names.has(name)) problems.push(`${name} is published but missing from the catalogue`);
  }

  const demoResults = await Promise.all(demos.map(async ({ work, url }) => {
    try {
      const { status } = await request(url, "Demo check", "HEAD");
      if (status === 200) {
        if (!work.demo || work.demo === work.site) return `${work.name} needs a Demo link to ${url}`;
      } else if (work.demo || ![404, 410].includes(status)) {
        return `${work.name}: demo check returned HTTP ${status} at ${url}`;
      }
    } catch (error) {
      return `${work.name}: ${error.message}`;
    }
  }));
  problems.push(...demoResults.filter(Boolean));
  if (problems.length) throw new Error(problems.join("\n  "));
  console.log(`check-works: ${entries.length} works, ${published.size} published packages, ${demos.length} demo URLs checked`);
}

try {
  await checkWorks();
} catch (error) {
  console.error(`check-works: ${error.message}`);
  process.exitCode = 1;
}
