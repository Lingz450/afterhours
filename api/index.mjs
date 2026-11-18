import { createApiRouter } from "../server/database.mjs";
import { expireRooms } from "../server/room-api.mjs";
import pg from "pg";

const app = createApiRouter();
app.get("/api/cleanup", async (req, res) => {
  if (!process.env.CRON_SECRET || req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) return res.status(401).end();
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
  try { await expireRooms(pool); res.json({ cleaned: true }); }
  finally { await pool.end(); }
});
export default app;
