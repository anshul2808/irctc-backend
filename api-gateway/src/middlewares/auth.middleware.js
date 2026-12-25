const jwt = require("jsonwebtoken");
const { config } = require("../config");
const { UnauthorizedError } = require("../utils/error");
const logger = require("../config/logger");

/**
 * Middleware to verify access token from Authorization header
 * or httpOnly cookie.
 * Extracts user ID and attaches it to request headers
 * for downstream services.
 */
function requireAuth(req, res, next) {
  try {
    let accessToken;

    // 1. Try Authorization header
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      accessToken = authHeader.split(" ")[1];
    }

    // 2. Fall back to httpOnly cookie
    if (!accessToken && req.cookies) {
      accessToken = req.cookies.accessToken;
    }

    if (!accessToken) {
      throw new UnauthorizedError("Authorization token missing");
    }

    // Temporary debugging: do not print the actual token
    console.log("JWT Debug - Token received:", !!accessToken);

    // Verify access token
    const payload = jwt.verify(accessToken, config.JWT_ACCESS_SECRET);

    // Temporary debugging: inspect payload structure only
    console.log("JWT Debug - Payload keys:", Object.keys(payload));

    if (!payload.id) {
      throw new UnauthorizedError("Invalid token payload");
    }

    // Attach user context to request
    req.user = {
      id: payload.id,
    };

    // Forward user ID to downstream services
    req.headers["x-user-id"] = payload.id.toString();

    logger.debug(`User ${payload.id} authenticated successfully`);

    next();
  } catch (err) {
    // Temporary debugging: identify exact failure
    console.log("JWT Error:", err.name, err.message);

    if (err.name === "TokenExpiredError") {
      return next(
        new UnauthorizedError("Access token expired", "TOKEN_EXPIRED"),
      );
    }

    if (err.name === "JsonWebTokenError") {
      return next(
        new UnauthorizedError("Invalid access token", "TOKEN_INVALID"),
      );
    }

    return next(err);
  }
}

module.exports = { requireAuth };
