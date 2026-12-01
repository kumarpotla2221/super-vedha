import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { parse } from "dotenv";
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".wasm": "application/wasm",
  ".json": "application/json",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".ttf": "font/ttf",
  ".ico": "image/x-icon",
};
const loopback = (address) =>
  address === "127.0.0.1" ||
  address === "::1" ||
  address === "::ffff:127.0.0.1";
function json(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(JSON.stringify(body));
}
export function createPreviewServer({
  root = path.resolve("mobile/dist"),
  readConfig = () => parse(fs.readFileSync("backend/.env")),
  fetchBackend = fetch,
} = {}) {
  root = path.resolve(root);
  return http.createServer(async (req, res) => {
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Cross-Origin-Embedder-Policy", "require-corp");
    res.setHeader("X-Content-Type-Options", "nosniff");
    let pathname;
    try {
      pathname = decodeURIComponent(
        new URL(req.url, "http://localhost").pathname,
      );
    } catch {
      res.writeHead(400);
      res.end();
      return;
    }
    if (pathname === "/__local/pair") {
      const host = req.headers.host ?? "",
        origin = req.headers.origin;
      const trusted =
        /^(localhost|127\.0\.0\.1):[0-9]+$/.test(host) &&
        origin === "http://" + host &&
        loopback(req.socket.remoteAddress) &&
        req.headers["x-vedha-local-pair"] === "1" &&
        (!req.headers["sec-fetch-site"] ||
          req.headers["sec-fetch-site"] === "same-origin");
      if (!trusted) {
        json(res, 403, {
          error: "Local preview pairing requires this app on localhost.",
        });
        return;
      }
      if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        json(res, 405, { error: "Use POST for local pairing." });
        return;
      }
      try {
        const config = await readConfig(),
          token = config.BACKEND_ACCESS_TOKEN?.trim(),
          port = Number(config.PORT ?? 8787);
        if (
          !token ||
          token.length < 16 ||
          !Number.isInteger(port) ||
          port < 1 ||
          port > 65535
        )
          throw new Error("configuration");
        const origins = (config.ALLOWED_ORIGINS ?? "http://localhost:8081")
          .split(",")
          .map((v) => v.trim());
        if (!origins.includes(origin)) {
          json(res, 409, {
            error:
              "Open the preview at " +
              origins.find((v) => /^http:\/\/localhost:[0-9]+$/.test(v)) +
              " to connect this PC.",
          });
          return;
        }
        const url = "http://localhost:" + port;
        const check = await fetchBackend(url + "/api/pair", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          body: "{}",
          signal: AbortSignal.timeout(4000),
        });
        if (!check.ok) throw new Error("pairing");
        const state = await check.json();
        json(res, 200, { url, token, ready: state.ready === true });
      } catch {
        json(res, 503, {
          error:
            "Start your backend with npm.cmd run backend, then retry connecting this PC.",
        });
      }
      return;
    }
    if (!["GET", "HEAD"].includes(req.method)) {
      res.writeHead(405);
      res.end();
      return;
    }
    let file = path.resolve(root, "." + pathname);
    if (file !== root && !file.startsWith(root + path.sep)) {
      res.writeHead(403);
      res.end();
      return;
    }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory())
      file = path.join(root, "index.html");
    if (!fs.existsSync(file)) {
      res.writeHead(503);
      res.end(
        "Export the web app first: cd mobile and run npx.cmd expo export --platform web.",
      );
      return;
    }
    res.setHeader(
      "Content-Type",
      types[path.extname(file)] ?? "application/octet-stream",
    );
    if (path.extname(file) === ".html")
      res.setHeader("Cache-Control", "no-store");
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    const stream = fs.createReadStream(file);
    stream.on("error", () => {
      res.destroy();
    });
    stream.pipe(res);
  });
}
