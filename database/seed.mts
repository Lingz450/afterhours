import "dotenv/config";
import pg from "pg";
import { prompts } from "../src/data/prompts.ts";
import { fingerprint } from "../src/lib/game.ts";

if (!process.env.DIRECT_DATABASE_URL)
  throw new Error(
    "DIRECT_DATABASE_URL is required to seed the development database.",
  );
const client = new pg.Client({
  connectionString: process.env.DIRECT_DATABASE_URL.replace(
    /sslmode=require\b/,
    "sslmode=verify-full",
  ),
  connectionTimeoutMillis: 15000,
});
try {
  await client.connect();
  await client.query("BEGIN");
  const data = prompts.map((p) => ({
    id: p.id,
    kind: p.kind,
    intensity: p.heat,
    prompt: p.text,
    option_a: p.options?.[0] ?? null,
    option_b: p.options?.[1] ?? null,
    deep: !!p.deep,
    adult: !!p.adult,
    spicy: !!p.spicy,
    content_fingerprint: fingerprint(p),
  }));
  await client.query(
    `INSERT INTO afterhours.cards (id,kind,intensity,prompt,option_a,option_b,deep,adult,spicy,content_fingerprint)
    SELECT id,kind,intensity,prompt,option_a,option_b,deep,adult,spicy,content_fingerprint
    FROM jsonb_to_recordset($1::jsonb) AS x(id text,kind text,intensity text,prompt text,option_a text,option_b text,deep boolean,adult boolean,spicy boolean,content_fingerprint text)
    ON CONFLICT (id) DO UPDATE SET
      prompt=EXCLUDED.prompt,
      option_a=EXCLUDED.option_a,
      option_b=EXCLUDED.option_b,
      spicy=EXCLUDED.spicy,
      content_fingerprint=EXCLUDED.content_fingerprint
    WHERE afterhours.cards.owner_profile_id IS NULL
      AND (afterhours.cards.prompt,afterhours.cards.option_a,afterhours.cards.option_b,afterhours.cards.spicy,afterhours.cards.content_fingerprint)
      IS DISTINCT FROM (EXCLUDED.prompt,EXCLUDED.option_a,EXCLUDED.option_b,EXCLUDED.spicy,EXCLUDED.content_fingerprint)`,
    [JSON.stringify(data)],
  );
  await client.query("COMMIT");
  const result = await client.query(
    "SELECT count(*)::int AS cards, count(*) FILTER (WHERE adult)::int AS adult_cards, count(*) FILTER (WHERE deep)::int AS deep_cards FROM afterhours.cards",
  );
  console.log(JSON.stringify({ seeded: true, ...result.rows[0] }));
} finally {
  await client.end();
}
