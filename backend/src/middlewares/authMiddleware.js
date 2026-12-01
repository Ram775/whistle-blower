// middlewares/authMiddleware.js
import jwt from "jsonwebtoken";
import { User } from "../models/index.js";
import {
  setAuthCookie,
  setRefreshCookie,
  clearAuthCookies,
} from "./cookieHelper.js";

export const auth = async (req, res, next) => {
  try {
    let accessToken = req.cookies?.access_token;
    let refreshToken = req.cookies?.refresh_token;
    let decoded = null;

    // ==========================================
    // STEP 1: Try to verify Access Token
    // ==========================================
    if (accessToken) {
      try {
        decoded = jwt.verify(accessToken, process.env.JWT_SECRET);
      } catch (err) {
        if (err.name !== "TokenExpiredError") {
          return res
            .status(401)
            .json({
              status: false,
              message: "Invalid token",
              code: "INVALID_TOKEN",
            });
        }
        // Agar TokenExpiredError hai, to decoded null rahega, hum aage badhenge
      }
    }

    // ==========================================
    // STEP 2: If Access Token Expired, try Refresh Token
    // ==========================================
    if (!decoded) {
      if (!refreshToken) {
        clearAuthCookies(res);
        return res.status(401).json({
          status: false,
          message: "Session expired. Please login again.",
          code: "TOKEN_EXPIRED",
        });
      }

      try {
        // Verify Refresh Token
        const refreshDecoded = jwt.verify(
          refreshToken,
          process.env.JWT_REFRESH_SECRET,
        );
        const newAccessToken = jwt.sign(
          {
            id: refreshDecoded.id,
            role_id: refreshDecoded.role_id,
            type: refreshDecoded.type,
          },
          process.env.JWT_SECRET,
          { expiresIn: process.env.JWT_EXPIRES_IN || "15m" },
        );

        const newRefreshToken = jwt.sign(
          {
            id: refreshDecoded.id,
            role_id: refreshDecoded.role_id,
            type: refreshDecoded.type,
          },
          process.env.JWT_REFRESH_SECRET,
          { expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d" },
        );

        const newDecAccess = jwt.decode(newAccessToken);
        const newDecRefresh = jwt.decode(newRefreshToken);

        // ✅ Naye Cookies set karo
        setAuthCookie(
          res,
          newAccessToken,
          newDecAccess.exp - Math.floor(Date.now() / 1000),
        );
        setRefreshCookie(
          res,
          newRefreshToken,
          newDecRefresh.exp - Math.floor(Date.now() / 1000),
        );

        decoded = refreshDecoded;
      } catch (err) {
        // Refresh token bhi invalid ya expire hai
        clearAuthCookies(res);
        return res.status(401).json({
          status: false,
          message: "Session expired. Please login again.",
          code: "REFRESH_TOKEN_EXPIRED",
        });
      }
    }

    // ==========================================
    // STEP 3: Fetch User from DB
    // ==========================================
    const user = await User.findByPk(decoded.id, {
      attributes: { exclude: ["password", "remember_token", "id_number_hash"] },
    });

    if (!user) {
      clearAuthCookies(res);
      return res
        .status(401)
        .json({ status: false, message: "Unauthorized: User not found" });
    }

    if (user.status !== "1") {
      clearAuthCookies(res);
      return res
        .status(403)
        .json({ status: false, message: "Account is inactive" });
    }

    req.user = user;
    req.userType = decoded.type;
    next();
  } catch (error) {
    console.error("Auth Middleware Error:", error);
    return res
      .status(401)
      .json({ status: false, message: "Authentication failed" });
  }
};

export const allowRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ status: false, message: "Unauthorized" });
    }
    if (!allowedRoles.includes(Number(req.user.role_id))) {
      return res.status(403).json({
        status: false,
        message:
          "Forbidden: You do not have permission to access this resource",
      });
    }
    next();
  };
};
