import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(fileURLToPath(new URL("../out/", import.meta.url)));
const mime = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
};
export function startServer(port = 3000) {
  return http
    .createServer(async (request, response) => {
      try {
        const pathname = decodeURIComponent(
          new URL(request.url, "http://localhost").pathname,
        );
        let file = path.resolve(root, `.${pathname}`);
        if (file !== root && !file.startsWith(`${root}${path.sep}`)) {
          response.writeHead(403);
          return response.end();
        }
        if ((await stat(file)).isDirectory())
          file = path.join(file, "index.html");
        const data = await readFile(file);
        response.writeHead(200, {
          "Content-Type":
            mime[path.extname(file)] || "application/octet-stream",
        });
        response.end(data);
      } catch {
        response.writeHead(404);
        response.end("Not found");
      }
    })
    .listen(port, "127.0.0.1");
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const port = Number(process.env.PORT || 3000);
  startServer(port).on("listening", () =>
    console.log(`KAIROS preview: http://127.0.0.1:${port}`),
  );
}
