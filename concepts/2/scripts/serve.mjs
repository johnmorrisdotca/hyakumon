// A small static server that answers like the site does: /mon/<no>/<id> is mon/<no>/<id>.html,
// /today is today-page.html (each under its language's folder, as /ja/today is), and the gallery's other rewrites show the entrance page, which reads the path.
// node concepts/2/scripts/serve.mjs <port> [folder]     (the folder is public/ unless one is given)
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { DEFAULT, splitPath } from "../i18n/languages.js";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".png": "image/png", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".json": "application/json" };

const REWRITES = [/^\/(mon|kamei)\/[^/]+(?:\/[^/]+)?\/?$/, /^\/(gallery|tower|samurai|golden)(\/.*)?$/, /^\/(book|directory|search|credits|works|building|kamei)\/?$/];

/** Starts the server and resolves to it once it is listening. Rejects if the port is taken. */
export function serve(dir, port) {
  const server = createServer(async (request, response) => {
    const raw = new URL(request.url, "http://localhost").pathname;
    const url = /^\/kamei\//.test(splitPath(raw).path) ? raw : decodeURIComponent(raw);
    const { code, path: page } = splitPath(url);
    const home = code === DEFAULT ? "" : `/${code}`;
    const pathname = /^\/today(\/[^/]+)?\/?$/.test(page) ? `${home}/today-page` : url;
    const entrance = path.join(dir, home, "index.html");
    const file = path.join(dir, path.normalize(pathname));
    const tries = file.startsWith(dir) ? [file, file + ".html", path.join(file, "index.html"), ...(REWRITES.some((pattern) => pattern.test(page)) ? [entrance] : [])] : [];
    for (const candidate of tries) {
      try {
        let body = await readFile(candidate);
        if (candidate === entrance && url !== "/" && !body.includes("<base ")) body = Buffer.from(body.toString().replace("<head>", '<head>\n<base href="/">'));
        response.writeHead(200, { "Content-Type": TYPES[path.extname(candidate)] ?? "application/octet-stream", "Cache-Control": "no-store" });
        return response.end(body);
      } catch {
        /* try the next */
      }
    }
    response.writeHead(404, { "Content-Type": "text/plain" });
    response.end("not found");
  });
  return new Promise((done, fail) => {
    server.once("error", fail);
    server.listen(port, () => done(server));
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.argv[2]);
  if (!port) throw new Error("name the port: node serve.mjs 8480");
  const dir = path.resolve(process.argv[3] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), "../../../public"));
  await serve(dir, port);
  console.log(`http://localhost:${port}  (${dir})`);
}
