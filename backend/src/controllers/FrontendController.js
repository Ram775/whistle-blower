import { User, Setting, PersonalAccessToken } from "../models/index.js";

import { decryptClientIdNumber } from "../utils/encryption.js";
import jwt from "jsonwebtoken";
import crypto from "crypto";

import { getSecurityContext } from "../utils/security.js";
import { sendSecurityAlertEmail } from "../utils/mailer.js";

import {
  setAuthCookie,
  clearAuthCookies,
} from "../middlewares/cookieHelper.js";

// ==========================================
// TOKEN HASH HELPER
// ==========================================

const hashAccessToken = (token) => {
  return crypto.createHash("sha256").update(token).digest("hex");
};

// ==========================================
// CUSTOMER LOGIN
// ==========================================

export const accountLogin = async (req, res) => {
  try {
    const { id_type, id_number, dob } = req.body;
    const security = getSecurityContext(req);

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is missing");

      return res.status(500).json({
        status: false,
        message: "Server configuration error",
      });
    }

    const memberId = decryptClientIdNumber(id_number);

    if (memberId === null) {
      return res.status(400).json({
        status: false,
        message: "Unable to verify ID Number.",
      });
    }

    const idHash = User.hashIdNumber(memberId);

    const user = await User.findOne({
      where: {
        id_type,
        id_number_hash: idHash,
        dob,
        role_id: 3,
        status: "1",
      },
    });

    if (!user) {
      const remaining = parseInt(req.rateLimit?.remaining || 4);

      return res.status(401).json({
        status: false,
        message: `Invalid Login Details. ${remaining} attempt${remaining !== 1 ? "s" : ""} remaining.`,
        attempts_remaining: remaining,
      });
    }

    // ======================================
    // GENERATE DEVICE SESSION ID
    // ======================================

    const sessionId = crypto.randomUUID();

    // ======================================
    // GENERATE ACCESS JWT
    // ======================================

    const token = jwt.sign(
      {
        id: String(user.id),
        role_id: user.role_id,
        type: "customer",
        sid: sessionId,
        first_name: user.first_name,
        last_name: user.last_name,
        email_id: user.email_id,
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "15m",
        algorithm: "HS256",
      },
    );

    // ======================================
    // DECODE TOKEN EXPIRY
    // ======================================

    const decoded = jwt.decode(token);

    if (!decoded || !decoded.exp) {
      throw new Error("Unable to determine access token expiry");
    }

    const expiresInSeconds = decoded.exp - Math.floor(Date.now() / 1000);

    if (expiresInSeconds <= 0) {
      throw new Error("Invalid access token expiry");
    }

    const expiresAt = new Date(decoded.exp * 1000);

    // ======================================
    // HASH ACCESS TOKEN
    // ======================================

    const tokenHash = hashAccessToken(token);

    // ======================================
    // SAVE DATABASE SESSION
    // ======================================

    await PersonalAccessToken.create({
      tokenable_type: "User",
      tokenable_id: String(user.id),
      name: sessionId,
      token: tokenHash,
      abilities: JSON.stringify(["*"]),
      last_used_at: new Date(),
      expires_at: expiresAt,
    });

    // ======================================
    // SET ACCESS COOKIE
    // ======================================

    setAuthCookie(res, token, expiresInSeconds);

    // ======================================
    // LOGIN ALERT EMAIL
    // ======================================

    try {
      await sendSecurityAlertEmail(user.email_id, {
        type: "LOGIN_SUCCESS",
        name: user.first_name || "User",
        ip: security.ip,
        userAgent: security.userAgent,
        timestamp: security.timestamp,
      });
    } catch (emailError) {
      console.error("Login alert email failed:", emailError.message);
    }

    // ======================================
    // RESPONSE
    // ======================================

    return res.status(200).json({
      status: true,
      message: "Successfully Login",
      expires_in: decoded.exp,
      expires_in_seconds: expiresInSeconds,
      user: {
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        role_id: user.role_id,
      },
    });
  } catch (error) {
    console.error("Customer Login Error:", error);

    return res.status(500).json({
      status: false,
      message: "Internal Server Error",
    });
  }
};

// ==========================================
// CUSTOMER LOGOUT
// ==========================================

export const logout = async (req, res) => {
  try {
    // Current device session only
    if (req.user?.id && req.sessionId) {
      await PersonalAccessToken.destroy({
        where: {
          tokenable_type: "User",
          tokenable_id: String(req.user.id),
          name: req.sessionId,
        },
      });
    }

    clearAuthCookies(res);

    return res.status(200).json({
      status: true,
      message: "Successfully Logout",
    });
  } catch (error) {
    console.error("Customer Logout Error:", error);

    return res.status(500).json({
      status: false,
      message: "Unable to logout",
    });
  }
};

// ==========================================
// CHECK CORRECT PASSWORD
// ==========================================

export const checkCorrectPassword = async (req, res) => {
  try {
    const { corrent_value_check } = req.body;
    const secret = process.env.BANNER_TOGGLE_SECRET;

    if (!secret) {
      return res.status(500).json({
        status: false,
        message: "Server configuration error",
      });
    }

    const submitted = Buffer.from(corrent_value_check || "");
    const serverSecret = Buffer.from(secret);

    let isMatch = false;

    if (submitted.length === serverSecret.length) {
      isMatch = crypto.timingSafeEqual(submitted, serverSecret);
    }

    if (isMatch) {
      await Setting.update(
        { config_value: "0" },
        { where: { config_key: "is_banner_active" } },
      );

      return res.status(200).json({ status: true });
    }

    return res.status(200).json({ status: false });
  } catch (error) {
    console.error("Check Correct Password Error:", error);

    return res.status(500).json({
      status: false,
      message: "Internal Server Error",
    });
  }
};

// ==========================================
// REGISTRATION DATA
// ==========================================

export const getRegistrationData = async (req, res) => {
  try {
    return res.status(200).json({
      status: true,
      message: "Data fetched successfully",
    });
  } catch (error) {
    console.error("Registration Data Error:", error);

    return res.status(500).json({
      status: false,
      message: "Internal Server Error",
    });
  }
};

// ==========================================
// CUSTOMER PROFILE
// ==========================================

export const getCustomerProfile = async (req, res) => {
  try {
    if (req.userType !== "customer" || String(req.user.role_id) !== "3") {
      return res.status(403).json({
        status: false,
        message: "Customer access only",
      });
    }

    return res.status(200).json({
      status: true,
      message: "Customer session restored successfully",
      data: {
        id: req.user.id,
        first_name: req.user.first_name,
        last_name: req.user.last_name,
        email_id: req.user.email_id,
        role_id: req.user.role_id,
      },
    });
  } catch (error) {
    console.error("Get Customer Profile Error:", error);

    return res.status(500).json({
      status: false,
      message: "Internal Server Error",
    });
  }
};
