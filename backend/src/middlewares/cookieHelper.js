// middlewares/cookieHelper.js
const isProd = process.env.NODE_ENV === "production";

const baseCookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "strict" : "lax",
  path: "/",
};

export const setAuthCookie = (res, token, maxAgeSeconds) => {
  res.cookie("access_token", token, { ...baseCookieOptions, maxAge: maxAgeSeconds * 1000 });
};

export const setRefreshCookie = (res, refreshToken, maxAgeSeconds) => {
  res.cookie("refresh_token", refreshToken, { ...baseCookieOptions, maxAge: maxAgeSeconds * 1000 });
};

export const setOtpCookie = (res, otpToken, maxAgeSeconds = 300) => {
  res.cookie("otp_token", otpToken, { ...baseCookieOptions, maxAge: maxAgeSeconds * 1000 });
};

export const clearAuthCookies = (res) => {
  res.clearCookie("access_token", baseCookieOptions);
  res.clearCookie("refresh_token", baseCookieOptions);
  res.clearCookie("otp_token", baseCookieOptions);
};

export const clearOtpCookie = (res) => {
  res.clearCookie("otp_token", baseCookieOptions);
};