
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";
import fs from "fs";
import morgan from "morgan";
import "dotenv/config";

import routes from "./routes/index.js";
import { multerErrorHandler } from "./middlewares/uploadMiddleware.js";
import logger from "./utils/logger.js";

const app = express();

// ==========================================
// 1. BASIC CONFIGURATION
// ==========================================

// Only configure this when running behind a trusted reverse proxy.
// Example: TRUST_PROXY=1 for exactly one trusted proxy.
const trustProxy = process.env.TRUST_PROXY;

if (trustProxy !== undefined && trustProxy !== "") {
  const normalized = trustProxy.trim().toLowerCase();

  if (normalized === "true") {
    app.set("trust proxy", true);
  } else if (normalized === "false") {
    app.set("trust proxy", false);
  } else if (/^\d+$/.test(normalized)) {
    app.set("trust proxy", Number(normalized));
  } else {
    app.set("trust proxy", trustProxy);
  }
} else {
  app.set("trust proxy", false);
}

// ==========================================
// 2. DIRECTORIES
// ==========================================

const logDir = path.join(process.cwd(), "logs");
const uploadsDir = path.join(process.cwd(), "uploads");

for (const dir of [logDir, uploadsDir]) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// ==========================================
// 3. FRONTEND ORIGIN CONFIGURATION
// ==========================================

const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((url) => url.trim().replace(/\/$/, ""))
  .filter(Boolean);

const normalizeOrigin = (origin) => origin.replace(/\/$/, "");

// ==========================================
// 4. CORS CONFIGURATION
// ==========================================

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser clients such as Postman and server-to-server calls.
      if (!origin) {
        return callback(null, true);
      }

      if (allowedOrigins.includes(normalizeOrigin(origin))) {
        return callback(null, true);
      }

      const error = new Error("Origin not allowed by CORS");
      error.status = 403;

      return callback(error);
    },

    credentials: true,

    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],

    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
    ],

    optionsSuccessStatus: 204,
  })
);

// ==========================================
// 5. BODY PARSERS
// ==========================================

app.use(
  express.json({
    limit: process.env.JSON_BODY_LIMIT || "2mb",
  })
);

app.use(
  express.urlencoded({
    extended: true,
    limit: process.env.URLENCODED_BODY_LIMIT || "2mb",
  })
);

// ==========================================
// 6. COOKIE PARSER
// ==========================================

app.use(cookieParser());

// ==========================================
// 7. CSRF / ORIGIN PROTECTION
// ==========================================

// For requests authenticated through access_token cookies,
// unsafe browser requests must come from an allowed frontend origin.

const safeMethods = ["GET", "HEAD", "OPTIONS"];

app.use((req, res, next) => {
  if (safeMethods.includes(req.method.toUpperCase())) {
    return next();
  }

  const accessToken = req.cookies?.access_token;

  // Requests without an access cookie, such as login, can continue.
  if (!accessToken) {
    return next();
  }

  const origin = req.get("Origin");
  const referer = req.get("Referer");

  let requestOrigin = origin;

  if (!requestOrigin && referer) {
    try {
      requestOrigin = new URL(referer).origin;
    } catch {
      return res.status(403).json({
        status: false,
        message: "Invalid request origin",
      });
    }
  }

  // Do not accept cookie-authenticated state-changing requests
  // without a verifiable browser origin.
  if (!requestOrigin) {
    return res.status(403).json({
      status: false,
      message: "Request origin is required",
    });
  }

  if (!allowedOrigins.includes(normalizeOrigin(requestOrigin))) {
    return res.status(403).json({
      status: false,
      message: "Request origin is not allowed",
    });
  }

  return next();
});

// ==========================================
// 8. REQUEST LOGGING
// ==========================================

const accessLogStream = fs.createWriteStream(
  path.join(logDir, "access.log"),
  { flags: "a" }
);

if (process.env.NODE_ENV === "production") {
  app.use(morgan("combined", { stream: accessLogStream }));
} else {
  app.use(morgan("dev"));
}

// ==========================================
// 9. STATIC UPLOADS
// ==========================================

app.use(
  "/uploads",
  express.static(uploadsDir, {
    dotfiles: "deny",
    index: false,
    fallthrough: true,
  })
);

// ==========================================
// 10. API ROUTES
// ==========================================

app.use("/api", routes);

// ==========================================
// 11. 404 HANDLER
// ==========================================

app.use((req, res) => {
  return res.status(404).json({
    status: false,
    message: "Route Not Found",
  });
});

// ==========================================
// 12. MULTER ERROR HANDLER
// ==========================================

app.use(multerErrorHandler);

// ==========================================
// 13. GLOBAL ERROR HANDLER
// ==========================================

app.use((err, req, res, next) => {
  const statusCode = Number(err.status || err.statusCode) || 500;

  logger.error(
    `${err.message} | ${req.method} ${req.originalUrl} | IP: ${req.ip}`
  );

  if (res.headersSent) {
    return next(err);
  }

  return res.status(statusCode).json({
    status: false,
    message:
      process.env.NODE_ENV === "production" && statusCode >= 500
        ? "Internal Server Error"
        : err.message || "Internal Server Error",
  });
});

export default app;
