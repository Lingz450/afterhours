import "dotenv/config";
import pg from "pg";
import { randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";

// Administrative release step. The resulting runtime role cannot create tables
// or roles. Its secret is written only to an ignored local environment file.
const url = new URL(process.env.DIRECT_DATABASE_URL);
url.searchParams.set("sslmode", "verify-full");
const client = new pg.Client({ connectionString: url.toString() });
const password = randomBytes(32).toString("hex");
try {
  await client.connect();
  const exists = await client.query("SELECT 1 FROM pg_roles WHERE rolname='afterhours_runtime'");
  if (exists.rows.length) throw new Error("Runtime role already exists; retrieve its existing secret instead of rotating implicitly.");
  await client.query(`CREATE ROLE afterhours_runtime LOGIN PASSWORD '${password}'`);
  await client.query("GRANT USAGE ON SCHEMA afterhours TO afterhours_runtime");
  const grants = {
    cards: "SELECT", profiles: "SELECT,INSERT,UPDATE", profile_credentials: "SELECT,INSERT",
    played_cards: "SELECT,INSERT,DELETE", live_rooms: "SELECT,INSERT,UPDATE,DELETE",
    live_members: "SELECT,INSERT,UPDATE,DELETE", live_messages: "SELECT,INSERT,UPDATE,DELETE",
  };
  for (const [table, actions] of Object.entries(grants)) {
    await client.query(`GRANT ${actions} ON afterhours.${table} TO afterhours_runtime`);
    await client.query(`CREATE POLICY runtime_server ON afterhours.${table} TO afterhours_runtime USING (true) WITH CHECK (true)`);
  }
  url.username = "afterhours_runtime";
  url.password = password;
  const parts = url.hostname.split(".");
  if (!parts[0].endsWith("-pooler")) parts[0] += "-pooler";
  url.hostname = parts.join(".");
  await writeFile(new URL("../.env.production.runtime.local", import.meta.url), `DATABASE_URL=${url}\nCRON_SECRET=${randomBytes(32).toString("hex")}\n`, { mode: 0o600 });
  console.log(JSON.stringify({ runtimeRoleCreated: true, credentialsPrinted: false }));
} finally { await client.end(); }
