export const companionEnabled = () =>
  process.env.AFTERHOURS_COMPANIONS_ENABLED === "true";
export const companionMocked = () =>
  process.env.NODE_ENV !== "production" &&
  process.env.VERCEL_ENV !== "production" &&
  process.env.AFTERHOURS_COMPANION_MOCK === "true";
export const companionConfigured = () =>
  companionEnabled() &&
  Boolean(
    companionMocked() ||
    (process.env.ANTHROPIC_API_KEY &&
      (process.env.AFTERHOURS_COMPANION_BUDGET_SECRET ||
        process.env.SESSION_SECRET)),
  );
export async function companionSchemaReady(c) {
  const result = await c.query(
    "SELECT 1 FROM information_schema.columns WHERE table_schema='afterhours' AND table_name='profiles' AND column_name='is_companion'",
  );
  return result.rows.length > 0;
}
export const companionId = (key) => {
  const i = ["mara", "ellis", "tobi", "jules", "noa"].indexOf(key);
  return i < 0
    ? null
    : `ae000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`;
};
