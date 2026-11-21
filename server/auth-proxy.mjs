import { handleAuthProxyRequest } from "@neon/auth/server";

const routes = new Map([
  ["get-session", "GET"],
  ["token", "GET"],
  ["sign-up/email", "POST"],
  ["sign-in/email", "POST"],
  ["sign-in/email-otp", "POST"],
  ["sign-out", "POST"],
  ["delete-user", "POST"],
  ["email-otp/verify-email", "POST"],
  ["email-otp/send-verification-otp", "POST"],
  ["email-otp/check-verification-otp", "POST"],
  ["forget-password/email-otp", "POST"],
  ["email-otp/reset-password", "POST"],
  ["send-verification-email", "POST"],
]);
export function attachAuthProxy(router) {
  router.all("/api/auth/{*path}", async (req, res) => {
    const path = req.path.replace(/^\/api\/auth\//, "");
    if (routes.get(path) !== req.method)
      return res
        .status(404)
        .json({ message: "This sign-in route is not available." });
    const baseUrl = process.env.NEON_AUTH_BASE_URL;
    const cookieSecret = process.env.NEON_AUTH_COOKIE_SECRET;
    if (!baseUrl || !cookieSecret)
      return res
        .status(503)
        .json({ message: "Online sign-in is not configured yet." });
    try {
      const protocol = process.env.VERCEL ? "https" : req.protocol;
      const headers = new Headers();
      for (const [name, value] of Object.entries(req.headers))
        if (typeof value === "string") headers.set(name, value);
      headers.set("referer", `${protocol}://${req.headers.host}/`);
      const request = new Request(
        `${protocol}://${req.headers.host}${req.originalUrl}`,
        {
          method: req.method,
          headers,
          ...(req.method === "GET"
            ? {}
            : { body: JSON.stringify(req.body ?? {}) }),
        },
      );
      const response = await handleAuthProxyRequest({
        request,
        path,
        baseUrl,
        cookieSecret,
        sessionDataTtl: 60,
        sameSite: "lax",
      });
      for (const [name, value] of response.headers)
        if (
          ![
            "set-cookie",
            "content-length",
            "content-encoding",
            "transfer-encoding",
            "connection",
          ].includes(name)
        )
          res.setHeader(name, value);
      const cookies = response.headers.getSetCookie();
      if (cookies.length) res.setHeader("Set-Cookie", cookies);
      res.setHeader("Cache-Control", "private, no-store");
      res.setHeader("Vary", "Cookie, Origin");
      return res
        .status(response.status)
        .send(Buffer.from(await response.arrayBuffer()));
    } catch {
      return res
        .status(503)
        .json({ message: "Sign-in is taking a moment. Try again." });
    }
  });
}
