import { createServer } from "node:http";
import { watch, readFileSync } from "node:fs";
import { loadProject, integer } from "./project.js";
import { prepare, raster } from "./runtime.js";
const page = readFileSync(new URL("../web/index.html", import.meta.url));
export async function live(
  root: string,
  id: string,
  options: { port?: number; scale?: number; plate?: string } = {},
) {
  const compile = () =>
    prepare(loadProject(root), id, options.scale ?? 50, options.plate);
  let runtime = await compile(),
    revision = 1,
    error = "",
    timer: NodeJS.Timeout,
    generation = 0;
  const cache = new Map<number, Promise<Buffer>>();
  const watcher = watch(root, { recursive: true }, () => {
    const token = ++generation;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try {
        const next = await compile();
        if (token !== generation) return;
        runtime = next;
        error = "";
      } catch (e) {
        if (token !== generation) return;
        error = String(e);
      }
      cache.clear();
      revision++;
    }, 100);
  });
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    try {
      if (req.headers.host !== "127.0.0.1:" + port) {
        res.writeHead(403).end();
        return;
      }
      if (req.url === "/") {
        res.setHeader("Content-Type", "text/html; charset=utf-8");
        res.end(page);
        return;
      }
      const { start, end, fps } = runtime.setup;
      if (req.url === "/state") {
        res.setHeader("Content-Type", "application/json");
        res.end(JSON.stringify({ start, end, fps, id, revision, error }));
        return;
      }
      const match = req.url?.match(/^\/frame\/(\d+)$/);
      if (!match) {
        res.writeHead(404).end();
        return;
      }
      const n = integer(+match[1], start, end);
      if (error) throw Error(error);
      if (!cache.has(n)) {
        if (cache.size >= 48) cache.delete(cache.keys().next().value!);
        cache.set(n, raster(runtime.sample(n), runtime.fonts));
      }
      const png = await cache.get(n);
      res.setHeader("Content-Type", "image/png");
      res.end(png);
    } catch (e) {
      res.writeHead(400).end(String(e));
    }
  });
  server.on("close", () => {
    watcher.close();
    clearTimeout(timer);
  });
  await new Promise<void>((ok, fail) => {
    server.once("error", fail);
    server.listen(options.port ?? 0, "127.0.0.1", ok);
  }).catch((e) => {
    watcher.close();
    throw e;
  });
  const port = (server.address() as { port: number }).port;
  return { server, url: "http://127.0.0.1:" + port };
}
