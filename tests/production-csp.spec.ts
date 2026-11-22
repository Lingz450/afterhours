import { test, expect } from "@playwright/test";
import { createServer, type Server } from "node:http";
import { existsSync, readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

const dist = resolve("dist");
const config = JSON.parse(readFileSync("vercel.json", "utf8"));
let server: Server;
let origin: string;
const mime: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

test.beforeAll(async () => {
  test.skip(
    !existsSync(resolve(dist, "index.html")),
    "Run npm run build first.",
  );
  server = createServer(async (req, res) => {
    for (const { key, value } of config.headers[0].headers)
      res.setHeader(key, value);
    const pathname = new URL(req.url!, "http://localhost").pathname;
    // Vercel serves this same-origin endpoint on deployments. Local CSP checks
    // have no analytics service and must not send test traffic to production.
    if (pathname === "/_vercel/insights/script.js") {
      res.setHeader("Content-Type", "text/javascript");
      res.end("/* Analytics intake is isolated in local CSP checks. */");
      return;
    }
    // This test checks the built frontend under the real headers. It uses
    // anonymous session fixtures and never contacts Auth or a database.
    if (pathname === "/api/auth/get-session" || pathname === "/api/profile") {
      res.setHeader("Content-Type", "application/json");
      res.end(pathname.endsWith("get-session") ? "null" : '{"profile":null}');
      return;
    }
    const file = resolve(dist, `.${decodeURIComponent(pathname)}`);
    if (file !== dist && !file.startsWith(dist + sep)) {
      res.writeHead(403).end();
      return;
    }
    const target = pathname === "/" ? resolve(dist, "index.html") : file;
    try {
      const bytes = await readFile(target);
      res.setHeader(
        "Content-Type",
        mime[extname(target)] ?? "application/octet-stream",
      );
      res.end(bytes);
    } catch {
      res.writeHead(404).end();
    }
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("No test server.");
  origin = `http://127.0.0.1:${address.port}`;
});

test.afterAll(async () => {
  if (server) await new Promise<void>((done) => server.close(() => done()));
});

for (const width of [320, 1440]) {
  test(`built landing and account screens comply with the production CSP at ${width}px`, async ({
    page,
  }) => {
    const errors: string[] = [];
    const analyticsReferrers: (string | undefined)[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname === "/_vercel/insights/script.js")
        analyticsReferrers.push(request.headers().referer);
    });
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.setViewportSize({ width, height: 900 });
    await page.addInitScript(() => {
      const violations: string[] = [];
      Object.assign(window, { productionPolicyViolations: violations });
      document.addEventListener("securitypolicyviolation", (event) => {
        violations.push(`${event.effectiveDirective}: ${event.blockedURI}`);
      });
    });
    for (const path of [
      "/",
      "/?online&invite=private-invitation#private-fragment",
    ]) {
      await page.goto(origin + path, { waitUntil: "networkidle" });
      await expect(
        page.getByRole("heading", {
          name:
            path === "/" ? "Stay a little longer." : "Your seat starts here.",
          exact: true,
        }),
      ).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(
        await page.evaluate(
          () =>
            (window as Window & { productionPolicyViolations: string[] })
              .productionPolicyViolations,
        ),
      ).toEqual([]);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
      ).toBe(false);
    }
    expect(errors).toEqual([]);
    expect(analyticsReferrers).toHaveLength(2);
    expect(analyticsReferrers.every((referrer) => !referrer)).toBe(true);
  });
}
