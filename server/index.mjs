import express from "express";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { attachRealtime } from "./realtime.mjs";
import { createApiRouter } from "./database.mjs";

const app = express();
const dist = fileURLToPath(new URL("../dist/", import.meta.url));
app.disable("x-powered-by");
app.use(createApiRouter());
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "same-origin");
  next();
});
app.use(express.static(dist));
app.get("/{*path}", (_req, res) => res.sendFile(`${dist}/index.html`));
const server = createServer(app);
attachRealtime(server);
const port = Number(process.env.PORT) || 3000;
const host = process.env.HOST || "127.0.0.1";
server.listen(port, host, () =>
  process.stdout.write(`Afterhours is open at http://${host}:${port}\n`),
);
