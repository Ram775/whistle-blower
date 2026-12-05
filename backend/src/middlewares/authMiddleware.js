import jwt from "jsonwebtoken";
import crypto from "crypto";

import { User, PersonalAccessToken } from "../models/index.js";

import { clearAuthCookies } from "./cookieHelper.js";

// ==========================================
// 1. TOKEN HASH
// ==========================================

const hashToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

// ==========================================
// 2. AUTH MIDDLEWARE
// ==========================================

export const auth = async (req, res, next) => {
  try {
    // ======================================
    // 1. JWT SECRET VALIDATION
    // ======================================

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing from environment");

      return res.status(500).json({
        status: false,
        message: "Authentication configuration error.",
      });
    }

    // ======================================
    // 2. GET ACCESS TOKEN FROM COOKIE
    // ======================================

    const accessToken = req.cookies?.access_token;

    if (!accessToken) {
      clearAuthCookies(res);

      return res.status(401).json({
        status: false,
        message: "Session expired. Please login again.",
        code: "TOKEN_MISSING",
      });
    }

    // ======================================
    // 3. VERIFY JWT
    // ======================================

    let decoded;

    try {
      decoded = jwt.verify(accessToken, process.env.JWT_SECRET, {
        algorithms: ["HS256"],
      });
    } catch (error) {
      clearAuthCookies(res);

      return res.status(401).json({
        status: false,
        message: "Session expired. Please login again.",
        code:
          error.name === "TokenExpiredError"
            ? "TOKEN_EXPIRED"
            : "INVALID_TOKEN",
      });
    }

    // ======================================
    // 4. VALIDATE JWT PAYLOAD
    // ======================================

    const isValidRole =
      (decoded?.type === "admin" &&
        ["1", "2"].includes(String(decoded?.role_id))) ||
      (decoded?.type === "customer" && String(decoded?.role_id) === "3");

    if (
      !decoded ||
      typeof decoded !== "object" ||
      !decoded.id ||
      typeof decoded.sid !== "string" ||
      !decoded.sid ||
      decoded.role_id === undefined ||
      decoded.role_id === null ||
      !decoded.exp ||
      !isValidRole
    ) {
      clearAuthCookies(res);

      return res.status(401).json({
        status: false,
        message: "Invalid session.",
        code: "INVALID_SESSION",
      });
    }

    // ======================================
    // 5. GENERATE TOKEN HASH
    // ======================================

    const tokenHash = hashToken(accessToken);

    // ======================================
    // 6. VERIFY DATABASE SESSION
    // ======================================

    const session = await PersonalAccessToken.findOne({
      where: {
        tokenable_type: "User",
        tokenable_id: String(decoded.id),
        name: decoded.sid,
        token: tokenHash,
      },
    });

    if (!session) {
      clearAuthCookies(res);

      return res.status(401).json({
        status: false,
        message: "Session revoked or invalid.",
        code: "SESSION_INVALID",
      });
    }

    // ======================================
    // 7. CHECK DATABASE SESSION EXPIRY
    // ======================================

    const sessionExpiry = session.expires_at
      ? new Date(session.expires_at).getTime()
      : 0;

    if (!sessionExpiry || sessionExpiry <= Date.now()) {
      await session.destroy();

      clearAuthCookies(res);

      return res.status(401).json({
        status: false,
        message: "Session expired. Please login again.",
        code: "SESSION_EXPIRED",
      });
    }

    // ======================================
    // 8. FIND USER
    // ======================================

    const user = await User.findByPk(String(decoded.id), {
      attributes: {
        exclude: ["password", "remember_token", "id_number_hash"],
      },
    });

    if (!user) {
      await session.destroy();

      clearAuthCookies(res);

      return res.status(401).json({
        status: false,
        message: "User not found.",
        code: "USER_NOT_FOUND",
      });
    }

    // ======================================
    // 9. CHECK ACCOUNT STATUS
    // ======================================

    if (String(user.status) !== "1") {
      await session.destroy();

      clearAuthCookies(res);

      return res.status(403).json({
        status: false,
        message: "Account is inactive.",
        code: "ACCOUNT_INACTIVE",
      });
    }

    // ======================================
    // 10. CHECK ROLE CONSISTENCY
    // ======================================

    if (String(user.role_id) !== String(decoded.role_id)) {
      await session.destroy();

      clearAuthCookies(res);

      return res.status(403).json({
        status: false,
        message: "User permissions have changed. Please login again.",
        code: "ROLE_CHANGED",
      });
    }

    // ======================================
    // 11. UPDATE LAST USED (5 MIN INTERVAL)
    // ======================================

    const lastUsed = session.last_used_at
      ? new Date(session.last_used_at).getTime()
      : 0;

    const fiveMinutes = 5 * 60 * 1000;

    if (Date.now() - lastUsed >= fiveMinutes) {
      await session.update({
        last_used_at: new Date(),
      });
    }

    // ======================================
    // 12. SET REQUEST USER
    // ======================================

    req.user = user;
    req.userType = decoded.type;
    req.sessionId = decoded.sid;
    req.accessToken = accessToken;
    req.accessTokenHash = tokenHash;

    return next();
  } catch (error) {
    console.error("Auth Middleware Error:", error);

    return res.status(500).json({
      status: false,
      message: "Authentication failed.",
      code: "AUTH_ERROR",
    });
  }
};

// ==========================================
// 3. ROLE-BASED AUTHORIZATION
// ==========================================

export const allowRoles = (...allowedRoles) => {
  const normalizedRoles = allowedRoles.map(Number);

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        status: false,
        message: "Unauthorized.",
      });
    }

    if (!normalizedRoles.includes(Number(req.user.role_id))) {
      return res.status(403).json({
        status: false,
        message:
          "Forbidden: You do not have permission to access this resource.",
      });
    }

    return next();
  };
};
