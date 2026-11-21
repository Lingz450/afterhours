import "dotenv/config";
import pg from "pg";
import { readFile, readdir } from "node:fs/promises";

if (!process.env.DIRECT_DATABASE_URL)
  throw new Error("DIRECT_DATABASE_URL is required for migrations.");
// Session advisory locks must use a direct connection, not a transaction pool.
const migrationUrl = new URL(process.env.DIRECT_DATABASE_URL);
migrationUrl.hostname = migrationUrl.hostname.replace("-pooler.", ".");
migrationUrl.searchParams.set("sslmode", "verify-full");
const client = new pg.Client({
  connectionString: migrationUrl.href,
  connectionTimeoutMillis: 15000,
});
let locked = false;
try {
  await client.connect();
  await client.query(
    "SELECT pg_advisory_lock(hashtext('afterhours-migrations'))",
  );
  locked = true;
  await client.query("CREATE SCHEMA IF NOT EXISTS afterhours");
  await client.query(
    "CREATE TABLE IF NOT EXISTS afterhours.schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())",
  );
  for (const name of (await readdir(new URL("./migrations/", import.meta.url)))
    .filter((n) => n.endsWith(".sql"))
    .sort()) {
    const applied = await client.query(
      "SELECT name FROM afterhours.schema_migrations WHERE name=$1",
      [name],
    );
    if (!applied.rows.length) {
      const sql = await readFile(
        new URL(`./migrations/${name}`, import.meta.url),
        "utf8",
      );
      await client.query(sql);
      await client.query(
        "INSERT INTO afterhours.schema_migrations(name) VALUES ($1) ON CONFLICT DO NOTHING",
        [name],
      );
    }
  }
  const tables = await client.query(
    "SELECT count(*)::int AS tables FROM information_schema.tables WHERE table_schema='afterhours'",
  );
  console.log(
    JSON.stringify({
      migrated: true,
      tables: tables.rows[0].tables,
      credentialsPrinted: false,
    }),
  );
} finally {
  if (locked)
    await client
      .query("SELECT pg_advisory_unlock(hashtext('afterhours-migrations'))")
      .catch(() => {});
  await client.end();
}
