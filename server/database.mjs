import "dotenv/config";
import pg from "pg";
import express from "express";
import { createHash, randomBytes } from "node:crypto";
import {
  attachOnlineApi,
  performAction,
  membersFor,
  snapshot,
} from "./online-api.mjs";
import { createCompanionHooks } from "./companion/engine.mjs";
import { attachCompanionApi } from "./companion/api.mjs";
import { attachAuthProxy } from "./auth-proxy.mjs";
import { attachDiscoveryApi } from "./discovery-api.mjs";
import { attachCommunityApi } from "./community-api.mjs";
import { attachUnsubscribe } from "./product-mail.mjs";
import { attachAccountLifecycle } from "./account-lifecycle.mjs";

const connectionString = process.env.DATABASE_URL?.replace(
  /sslmode=require\b/,
  "sslmode=verify-full",
);
const pool = connectionString
  ? new pg.Pool({
      connectionString,
      max: 4,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    })
  : null;
// Idle connections may be closed by the network or a suspended compute. The
// pool removes that connection; a listener prevents an unhandled process exit.
pool?.on("error", () => {
  process.stderr.write(
    "Afterhours: an idle database connection closed; reconnecting on demand.\n",
  );
});
// A checked-out connection can also drop between awaited queries. Queries still
// reject and their route returns a retryable error; do not crash the process.
pool?.on("connect", (client) => {
  client.on("error", () => {});
});
const hash = (value) => createHash("sha256").update(value).digest("hex");
function identityToken(req) {
  const value = (req.headers.cookie ?? "")
    .split(";")
    .map((v) => v.trim())
    .find((v) => v.startsWith("afterhours_identity="))
    ?.split("=")[1];
  return value && /^[a-f0-9]{64}$/.test(value) ? value : null;
}
async function identity(req, client = pool) {
  const token = identityToken(req);
  if (!token || !client) return null;
  const result = await client.query(
    "SELECT p.id,p.display_name,p.bio,p.avatar,p.color FROM afterhours.profile_credentials c JOIN afterhours.profiles p ON p.id=c.profile_id WHERE c.token_hash=$1",
    [hash(token)],
  );
  return result.rows[0] ?? null;
}
const present = (p) => ({
  name: p.display_name,
  bio: p.bio,
  avatar: p.avatar,
  color: p.color,
});
const valid = (p) =>
  p &&
  typeof p.name === "string" &&
  p.name.trim().length > 0 &&
  p.name.length <= 20 &&
  typeof p.bio === "string" &&
  p.bio.length <= 120 &&
  Number.isInteger(p.avatar) &&
  p.avatar >= 0 &&
  p.avatar <= 5 &&
  Number.isInteger(p.color) &&
  p.color >= 0 &&
  p.color <= 5;

export function createApiRouter() {
  const router = express();
  router.disable("x-powered-by");
  router.use(
    "/api",
    (req, res, next) => {
      const origin = req.headers.origin;
      if (origin) {
        try {
          if (new URL(origin).host !== req.headers.host)
            return res
              .status(403)
              .json({ error: "This request is not from your game." });
        } catch {
          return res.status(403).json({ error: "Invalid origin." });
        }
      }
      res.setHeader("Cache-Control", "no-store");
      next();
    },
    express.json({ limit: "3mb" }),
  );
  const route = (fn) => async (req, res, next) => {
    if (!pool)
      return res.status(503).json({
        error: "Cloud sync is not configured. Your local game still works.",
        database: "local",
      });
    try {
      await fn(req, res, next);
    } catch {
      res.status(503).json({
        error: "Cloud sync is taking a break. Your local copy is still here.",
      });
    }
  };
  router.get(
    "/api/health",
    route(async (_req, res) => {
      await pool.query("SELECT 1");
      res.json({ database: "neon", status: "connected" });
    }),
  );
  router.get(
    "/api/profile",
    route(async (req, res) => {
      const p = await identity(req);
      res.json({ profile: p ? present(p) : null, database: "neon" });
    }),
  );
  router.put(
    "/api/profile",
    route(async (req, res) => {
      if (!valid(req.body))
        return res
          .status(400)
          .json({ error: "Check your name, bio, and avatar choices." });
      const client = await pool.connect();
      let token;
      try {
        await client.query("BEGIN");
        let p = await identity(req, client);
        const values = [
          req.body.name.trim(),
          req.body.bio.trim(),
          req.body.avatar,
          req.body.color,
        ];
        if (p)
          p = (
            await client.query(
              "UPDATE afterhours.profiles SET display_name=$1,bio=$2,avatar=$3,color=$4,updated_at=now() WHERE id=$5 RETURNING id,display_name,bio,avatar,color",
              [...values, p.id],
            )
          ).rows[0];
        else {
          p = (
            await client.query(
              "INSERT INTO afterhours.profiles(display_name,bio,avatar,color) VALUES($1,$2,$3,$4) RETURNING id,display_name,bio,avatar,color",
              values,
            )
          ).rows[0];
          token = randomBytes(32).toString("hex");
          await client.query(
            "INSERT INTO afterhours.profile_credentials(token_hash,profile_id) VALUES($1,$2)",
            [hash(token), p.id],
          );
        }
        await client.query("COMMIT");
        if (token)
          res.cookie("afterhours_identity", token, {
            httpOnly: true,
            sameSite: "strict",
            secure: req.secure || process.env.VERCEL === "1",
            maxAge: 31536000000,
            path: "/",
          });
        res.json({ profile: present(p), database: "neon" });
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }),
  );
  router.get(
    "/api/history",
    route(async (req, res) => {
      const p = await identity(req);
      if (!p)
        return res
          .status(401)
          .json({ error: "Set up your profile to sync history." });
      const result = await pool.query(
        "SELECT card_id FROM afterhours.played_cards WHERE profile_id=$1 ORDER BY first_seen_at LIMIT 5000",
        [p.id],
      );
      res.json({ ids: result.rows.map((r) => r.card_id) });
    }),
  );
  router.post(
    "/api/history",
    route(async (req, res) => {
      const p = await identity(req);
      if (!p)
        return res
          .status(401)
          .json({ error: "Set up your profile to sync history." });
      const ids = req.body?.ids;
      if (
        !Array.isArray(ids) ||
        ids.length > 2000 ||
        !ids.every((id) => typeof id === "string" && id.length <= 100)
      )
        return res.status(400).json({ error: "Invalid card history." });
      await pool.query(
        "INSERT INTO afterhours.played_cards(profile_id,card_id) SELECT $1,c.id FROM afterhours.cards c WHERE c.id=ANY($2::text[]) ON CONFLICT DO NOTHING",
        [p.id, ids],
      );
      res.json({ synced: true });
    }),
  );
  router.post(
    "/api/history/reset",
    route(async (req, res) => {
      const p = await identity(req);
      if (!p) return res.status(401).json({ error: "No synced profile." });
      await pool.query(
        "DELETE FROM afterhours.played_cards WHERE profile_id=$1",
        [p.id],
      );
      res.json({ reset: true });
    }),
  );
  router.get(
    "/api/cards/count",
    route(async (_req, res) => {
      const result = await pool.query(
        "SELECT count(*)::int AS total,count(*) FILTER(WHERE adult)::int AS adult,count(*) FILTER(WHERE deep)::int AS deep,count(*) FILTER(WHERE spicy)::int AS spicy FROM afterhours.cards WHERE owner_profile_id IS NULL",
      );
      res.json(result.rows[0]);
    }),
  );
  attachAuthProxy(router);
  // Retire nickname/capability rooms: all playable rooms now require accounts.
  router.use("/api/room", (_req, res) =>
    res.status(410).json({
      error: "This guest room has closed. Sign in to create an account room.",
    }),
  );
  const companionHooks = createCompanionHooks({
    performAction,
    membersFor,
    snapshot,
  });
  attachCompanionApi(router, pool, {
    hooks: companionHooks,
    membersFor,
    snapshot,
    performAction,
  });
  attachOnlineApi(router, pool, { companionHooks });
  attachDiscoveryApi(router, pool);
  attachCommunityApi(router, pool, { companionHooks });
  attachUnsubscribe(router, pool);
  attachAccountLifecycle(router, pool);
  router.use((error, _req, res, _next) => {
    const status =
      error.type === "entity.too.large"
        ? 413
        : error.type === "entity.parse.failed"
          ? 400
          : 503;
    res.status(status).json({
      ok: false,
      error:
        status === 413
          ? "This request is too large. Try a shorter message or upload the voice note in parts."
          : status === 400
            ? "This request could not be read. Try again."
            : "The service is taking a moment. Try again.",
    });
  });
  return router;
}
