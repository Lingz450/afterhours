import { createRemoteJWKSet, jwtVerify } from "jose";

/**
 * A message a player can read, an HTTP status, and optionally a short `code`
 * so the app can tell one problem from another (not seated, room closed,
 * room expired…) without matching on wording.
 */
export const onlineError = (message, status = 400, code) =>
  Object.assign(new Error(message), { status, ...(code ? { code } : {}) });
let keyUrl;
let keySet;
export async function verifiedIdentity(
  req,
  pool,
  { allowRestricted = false } = {},
) {
  const base = process.env.NEON_AUTH_BASE_URL;
  if (!base || !pool)
    throw onlineError("Online sign-in is not configured yet.", 503);
  const match = /^Bearer ([^\s]{20,16000})$/.exec(
    req.headers.authorization ?? "",
  );
  if (!match) throw onlineError("Sign in to play online.", 401);
  const url = process.env.NEON_AUTH_JWKS_URL ?? `${base}/.well-known/jwks.json`;
  if (keyUrl !== url) {
    keyUrl = url;
    keySet = createRemoteJWKSet(new URL(url));
  }
  let payload;
  const origin = new URL(base).origin;
  try {
    ({ payload } = await jwtVerify(match[1], keySet, {
      issuer: origin,
      audience: origin,
      algorithms: ["EdDSA"],
    }));
  } catch {
    throw onlineError("Your sign-in has expired. Sign in again.", 401);
  }
  if (typeof payload.sub !== "string" || !/^[a-f0-9-]{36}$/i.test(payload.sub))
    throw onlineError("This account could not be verified.", 401);
  const user = (
    await pool.query(
      'SELECT id,name,email,"emailVerified",banned,"banExpires" FROM neon_auth."user" WHERE id=$1',
      [payload.sub],
    )
  ).rows[0];
  if (!user || !user.emailVerified)
    throw onlineError("Verify your email before joining an online room.", 403);
  if (
    user.banned &&
    (!user.banExpires || new Date(user.banExpires) > new Date())
  )
    throw onlineError("This account cannot join rooms.", 403);
  const profile = (
    await pool.query(
      "SELECT disabled_at,review_hold FROM afterhours.profiles WHERE auth_user_id=$1",
      [user.id],
    )
  ).rows[0];
  if (!allowRestricted && (profile?.disabled_at || profile?.review_hold))
    throw onlineError(
      "Your profile is unavailable while a safety review is in progress.",
      403,
    );
  return user;
}
