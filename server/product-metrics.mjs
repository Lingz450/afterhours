import { createHash } from "node:crypto";
// Content-free first-party measurement. Cohort identity expires after 30 days;
// no account, partner, card, answer, URL, message or audio enters event payloads.
const properties = {
  profile_ready: ["via"],
  invite_opened: [],
  table_created: ["game", "mood", "rounds", "deep", "via"],
  table_ready: ["via"],
  qualifying_round: ["game", "round"],
  night_finished: ["rounds", "ended"],
  reaction_sent: ["kind"],
  regular_formed: [],
  night_picked: [],
  nudge_sent: [],
  nudge_resolved: ["result"],
  report_filed: ["reason"],
  night_rating: ["rating"],
};
export async function event(
  c,
  name,
  key,
  profileId,
  nightId = null,
  input = {},
) {
  const allowed = properties[name];
  if (!allowed) throw new Error("Unknown product milestone");
  const props = {};
  for (const field of allowed) {
    const v = input[field];
    if (
      ["string", "number", "boolean"].includes(typeof v) &&
      String(v).length <= 40
    )
      props[field] = v;
  }
  let cohort = null;
  if (profileId) {
    const human = (
      await c.query(
        "SELECT 1 FROM afterhours.profiles p WHERE id=$1 AND auth_user_id IS NOT NULL AND NOT coalesce((to_jsonb(p)->>'is_companion')::boolean,false)",
        [profileId],
      )
    ).rows.length;
    if (!human) return;
    await c.query(
      "INSERT INTO afterhours.cohort_keys(profile_id) VALUES($1) ON CONFLICT DO NOTHING",
      [profileId],
    );
    cohort =
      (
        await c.query(
          "SELECT key FROM afterhours.cohort_keys WHERE profile_id=$1 AND expires_at>now()",
          [profileId],
        )
      ).rows[0]?.key ?? null;
  }
  // The dedup key is opaque; callers never persist an account or room ID here.
  await c.query(
    "INSERT INTO afterhours.product_events(event_key,event,cohort_key,night_key,properties) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING",
    [
      createHash("sha256")
        .update(name === "profile_ready" ? `${name}:${cohort}` : key)
        .digest("hex"),
      name,
      cohort,
      nightId,
      props,
    ],
  );
}
export async function metrics(c) {
  const counts = (
    await c.query(
      "SELECT event,count(*)::int count FROM afterhours.product_events WHERE created_at>now()-interval '30 days' GROUP BY event ORDER BY event",
    )
  ).rows;
  const cohorts = (
    await c.query(
      `WITH ready AS(SELECT cohort_key,min(created_at) at FROM afterhours.product_events WHERE event='profile_ready' AND cohort_key IS NOT NULL GROUP BY cohort_key), activation AS(SELECT r.cohort_key,r.at,count(e.*) FILTER(WHERE e.event='qualifying_round') n FROM ready r LEFT JOIN afterhours.product_events e ON e.cohort_key=r.cohort_key AND e.created_at BETWEEN r.at AND r.at+interval '7 days' WHERE r.at<now()-interval '7 days' GROUP BY r.cohort_key,r.at) SELECT count(*)::int mature,count(*) FILTER(WHERE n>=1)::int activated_one,count(*) FILTER(WHERE n>=3)::int activated_three FROM activation`,
    )
  ).rows[0];
  const returns = (
    await c.query(
      `WITH ready AS(SELECT cohort_key,min(created_at) at FROM afterhours.product_events WHERE event='profile_ready' AND cohort_key IS NOT NULL GROUP BY cohort_key), first AS(SELECT DISTINCT ON(r.cohort_key) r.cohort_key,e.created_at at,e.night_key FROM ready r JOIN afterhours.product_events e ON e.cohort_key=r.cohort_key AND e.event='qualifying_round' AND e.created_at BETWEEN r.at AND r.at+interval '7 days' ORDER BY r.cohort_key,e.created_at,e.event_key), mature AS(SELECT * FROM first WHERE at<now()-interval '14 days') SELECT count(*)::int mature,count(*) FILTER(WHERE EXISTS(SELECT 1 FROM afterhours.product_events e WHERE e.cohort_key=m.cohort_key AND e.event='qualifying_round' AND e.created_at>=m.at+interval '24 hours' AND e.created_at<=m.at+interval '14 days' AND e.night_key<>m.night_key))::int returned FROM mature m`,
    )
  ).rows[0];
  const routes = (
    await c.query(
      `WITH ready AS(SELECT DISTINCT ON(cohort_key) cohort_key,created_at at,coalesce(properties->>'via','direct') via FROM afterhours.product_events WHERE event='profile_ready' AND cohort_key IS NOT NULL ORDER BY cohort_key,created_at), activation AS(SELECT r.cohort_key,r.via,count(e.*) n FROM ready r LEFT JOIN afterhours.product_events e ON e.cohort_key=r.cohort_key AND e.event='qualifying_round' AND e.created_at BETWEEN r.at AND r.at+interval '7 days' WHERE r.at<now()-interval '7 days' GROUP BY r.cohort_key,r.via) SELECT via,count(*)::int mature,count(*) FILTER(WHERE n>=1)::int activated_one,count(*) FILTER(WHERE n>=3)::int activated_three FROM activation GROUP BY via ORDER BY via`,
    )
  ).rows;
  return {
    counts,
    outcomes: (
      await c.query(
        "SELECT event,coalesce(properties->>'result',properties->>'rating') value,count(*)::int count FROM afterhours.product_events WHERE event IN('nudge_resolved','night_rating') AND created_at>now()-interval '30 days' GROUP BY event,coalesce(properties->>'result',properties->>'rating') ORDER BY event,value",
      )
    ).rows,
    activation: cohorts,
    returns,
    routes,
    windowDays: 30,
    notes:
      "Completed rounds only. Seven-day activation and 14-day return rates use mature cohorts. Data starts with this release; small samples are shown as counts.",
  };
}
