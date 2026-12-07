import { createApiRouter } from "../server/database.mjs";
import { expireRooms } from "../server/room-api.mjs";
import pg from "pg";
import { productCleanup } from "../server/account-lifecycle.mjs";
import { flushMail } from "../server/product-mail.mjs";
import { flushSupportMail } from "../server/support-mail.mjs";

const app = createApiRouter();
app.get("/api/cleanup", async (req, res) => {
  if (
    !process.env.CRON_SECRET ||
    req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`
  )
    return res.status(401).end();
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL?.replace(
      /sslmode=require\b/,
      "sslmode=verify-full",
    ),
    max: 1,
  });
  try {
    await expireRooms(pool);
    await productCleanup(pool);
    const mail = await flushMail(pool);
    const supportMail = await flushSupportMail(pool);
    res.json({ cleaned: true, mail, supportMail });
  } finally {
    await pool.end();
  }
});
export default app;
