import jwt from "jsonwebtoken";

const ACCESS_EXPIRES   = process.env.ACCESS_TOKEN_EXPIRES_IN   || "15m";
const REFRESH_EXPIRES  = process.env.REFRESH_TOKEN_EXPIRES_IN  || "7d";
const REFRESH_SECRET   = process.env.JWT_REFRESH_SECRET        || process.env.JWT_SECRET;
const REFRESH_COOKIE   = process.env.REFRESH_COOKIE_NAME       || "gicre_refresh_token";
const ACCESS_COOKIE    = process.env.ACCESS_COOKIE_NAME        || "gicre_access_token";
const COOKIE_SECURE    = process.env.COOKIE_SECURE === "true";
const COOKIE_SAME_SITE = process.env.COOKIE_SAME_SITE          || "lax";
const COOKIE_PATH      = process.env.COOKIE_PATH                || "/";

// ─── Tokens Generate Karna ───
export const generateTokens = (user, userType = "admin") => {
  const accessToken = jwt.sign(
    {
      id: user.id,
      role_id: user.role_id,
      type: userType, // "admin" ya "customer"
      first_name: user.first_name,
      last_name: user.last_name,
      email_id: user.email_id,
    },
    process.env.JWT_SECRET,
    { expiresIn: ACCESS_EXPIRES }
  );

  const refreshToken = jwt.sign(
    { id: user.id, type: "refresh" },
    REFRESH_SECRET,
    { expiresIn: REFRESH_EXPIRES }
  );

  return { accessToken, refreshToken };
};

// ─── Cookies Set Karna ───
export const setAuthCookies = (res, accessToken, refreshToken) => {
  const accessMaxAge = parseExpiryToMs(ACCESS_EXPIRES);
  const refreshMaxAge = parseExpiryToMs(REFRESH_EXPIRES);

  res.cookie(ACCESS_COOKIE, accessToken, {
    httpOnly: true,
    secure: COOKIE_SECURE,
    sameSite: COOKIE_SAME_SITE,
    maxAge: accessMaxAge,
    path: COOKIE_PATH,
  });

  res.cookie(REFRESH_COOKIE, refreshToken, {
    httpOnly: true,
    secure: COOKIE_SECURE,
    sameSite: COOKIE_SAME_SITE,
    maxAge: refreshMaxAge,
    path: COOKIE_PATH,
  });
};

// ─── Cookies Clear Karna (Logout) ───
export const clearAuthCookies = (res) => {
  res.clearCookie(ACCESS_COOKIE,  { path: COOKIE_PATH });
  res.clearCookie(REFRESH_COOKIE, { path: COOKIE_PATH });
};

// ─── Config Export Kar Rahe Hain Middleware Ke Liye ───
export const TOKEN_CONFIG = {
  accessExpires:  ACCESS_EXPIRES,
  refreshExpires: REFRESH_EXPIRES,
  refreshSecret:  REFRESH_SECRET,
  refreshCookie:  REFRESH_COOKIE,
  accessCookie:   ACCESS_COOKIE,
  threshold:      parseFloat(process.env.TOKEN_REFRESH_THRESHOLD || "0.5"),
};

// Helper: "15m" ko milliseconds me badalna
function parseExpiryToMs(str) {
  if (!str) return 0;
  const match = String(str).trim().match(/^(\d+)\s*([smhd])$/i);
  if (!match) return 0;
  const val = parseInt(match[1], 10);
  const unit = match[2].toLowerCase();
  const m = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return val * (m[unit] || 0);
}