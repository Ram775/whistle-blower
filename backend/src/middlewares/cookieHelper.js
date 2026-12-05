const isProd = process.env.NODE_ENV === "production";

// ==========================================
// 1. COOKIE CONFIGURATION
// ==========================================

const cookiePath = process.env.COOKIE_PATH || "/";

const cookieDomain = process.env.COOKIE_DOMAIN || undefined;

const sameSite = (
  process.env.COOKIE_SAME_SITE || (isProd ? "strict" : "lax")
).toLowerCase();

const secure =
  process.env.COOKIE_SECURE !== undefined
    ? process.env.COOKIE_SECURE === "true"
    : isProd;

const httpOnly =
  process.env.COOKIE_HTTP_ONLY !== undefined
    ? process.env.COOKIE_HTTP_ONLY === "true"
    : true;

// ==========================================
// 2. CONFIGURATION VALIDATION
// ==========================================

const allowedSameSite = ["strict", "lax", "none"];

if (!allowedSameSite.includes(sameSite)) {
  throw new Error("Invalid COOKIE_SAME_SITE. Use strict, lax or none.");
}

if (sameSite === "none" && !secure) {
  throw new Error("COOKIE_SECURE must be true when COOKIE_SAME_SITE is none.");
}

if (!httpOnly) {
  throw new Error("COOKIE_HTTP_ONLY must be true for authentication cookies.");
}

// ==========================================
// 3. COMMON COOKIE OPTIONS
// ==========================================

const baseCookieOptions = {
  httpOnly,
  secure,
  sameSite,
  path: cookiePath,
  ...(cookieDomain ? { domain: cookieDomain } : {}),
};

// ==========================================
// 4. ACCESS TOKEN COOKIE
// ==========================================

export const setAuthCookie = (res, token, maxAgeSeconds) => {
  if (!token || !Number.isFinite(maxAgeSeconds) || maxAgeSeconds <= 0) {
    throw new Error("Invalid access token or cookie expiry.");
  }

  res.cookie("access_token", token, {
    ...baseCookieOptions,
    maxAge: Math.floor(maxAgeSeconds * 1000),
  });
};

// ==========================================
// 5. OTP COOKIE
// ==========================================

export const setOtpCookie = (res, otpToken, maxAgeSeconds = 300) => {
  if (!otpToken || !Number.isFinite(maxAgeSeconds) || maxAgeSeconds <= 0) {
    throw new Error("Invalid OTP token or cookie expiry.");
  }

  res.cookie("otp_token", otpToken, {
    ...baseCookieOptions,
    maxAge: Math.floor(maxAgeSeconds * 1000),
  });
};

// ==========================================
// 6. CLEAR AUTH COOKIES
// ==========================================

export const clearAuthCookies = (res) => {
  res.clearCookie("access_token", baseCookieOptions);
  res.clearCookie("otp_token", baseCookieOptions);
};

// ==========================================
// 7. CLEAR OTP COOKIE
// ==========================================

export const clearOtpCookie = (res) => {
  res.clearCookie("otp_token", baseCookieOptions);
};
