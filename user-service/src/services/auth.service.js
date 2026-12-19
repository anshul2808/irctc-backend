const {
  ConflictError,
  BadRequestError,
  ForbiddenError,
  ServiceUnavailableError,
} = require("../utils/error");

const { generateAndStoreOtp, verifyOtp } = require("../utils/otp");
const { sendOtpEmail, sendVerificationEmail } = require("../utils/email");

const {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
  verifyRefreshToken,
} = require("../utils/auth");

const bcrypt = require("bcrypt");
const prisma = require("../config/prisma");
const { config } = require("../config");
const logger = require("../config/logger");
const jwt = require("jsonwebtoken");
const { redis, RedisClient } = require("../config/redis");

// Redis dependency guard
const requireRedis = async (operation, callback) => {
  if (!RedisClient.isReady() || redis.status !== "ready") {
    throw new ServiceUnavailableError(
      `Redis unavailable during ${operation}`,
      "REDIS_UNAVAILABLE",
    );
  }

  try {
    return await callback();
  } catch (error) {
    if (
      error instanceof ForbiddenError ||
      error instanceof ServiceUnavailableError
    ) {
      throw error;
    }

    logger.error(`Redis operation failed during ${operation}`, {
      error: error.message,
    });

    throw new ServiceUnavailableError(
      "Redis temporarily unavailable. Please retry.",
      "REDIS_UNAVAILABLE",
    );
  }
};

const sendOTP = async (firstName, lastName, email, password) => {
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new ConflictError("user already exists");
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const meta = { firstName, lastName, email, hashedPassword };

  const { otp, otpSessionId } = await generateAndStoreOtp(meta);

  await sendOtpEmail(email, otp);
  logger.info(`OTP email sent to: ${email}`);

  return { otpSessionId };
};

const verifyOTP = async (otp, otpSessionId) => {
  const meta = await verifyOtp(otp, otpSessionId);

  if (meta === null) {
    throw new BadRequestError("Invalid or expired OTP", "OTP_INVALID");
  }

  const user = await prisma.user.create({
    data: {
      firstName: meta.firstName,
      lastName: meta.lastName,
      email: meta.email,
      password: meta.hashedPassword,
      emailVerified: true,
    },
  });

  await sendVerificationEmail(meta.email, meta.firstName);
  logger.info(`Verification email sent to: ${meta.email}`);

  return user;
};

const login = async (email, password, deviceId) => {
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (!existingUser) {
    throw new BadRequestError("Email not found");
  }

  const doesPasswordMatch = await bcrypt.compare(
    password,
    existingUser.password,
  );

  const accessToken = generateAccessToken(existingUser.id);
  const refreshToken = generateRefreshToken(existingUser.id);
  const { jti } = jwt.decode(refreshToken);

  await redis.set(
    `refresh:${existingUser.id}:${deviceId}`,
    jti,
    "EX",
    config.REFRESH_TOKEN_EXP_SEC,
  );

  const { password: _password, ...safeUser } = existingUser;

  await redis.set(
    `user:${existingUser.id}`,
    JSON.stringify(safeUser),
    "EX",
    config.REDIS_USER_TTL,
  );

  return { accessToken, refreshToken, loggedInUser: safeUser };
};

const rotateRefreshToken = async (refreshToken, deviceId) => {
  const payload = verifyRefreshToken(refreshToken);
  const { id: userId, jti } = payload;

  // Rotation is entirely Redis-backed. If the store is unreachable we must NOT
  // treat a missing JTI as "session expired" — that would log every user out
  // during a Redis blip. requireRedis surfaces a retryable 503 instead.
  return requireRedis("token rotation", async () => {
    const storedJti = await redis.get(`refresh:${userId}:${deviceId}`);

    if (!storedJti) {
      throw new ForbiddenError("Session Expired", "Login AGAIN");
    }

    if (storedJti !== jti) {
      await redis.del(`refresh:${userId}:${deviceId}`);
      throw new ForbiddenError("Refresh token reused", "LOGIN AGAIN");
    }

    const newAccessToken = generateAccessToken(payload.id);
    const newRefreshToken = generateRefreshToken(payload.id);
    const { jti: newJti } = jwt.decode(newRefreshToken);

    await redis.set(
      `refresh:${payload.id}:${deviceId}`,
      newJti,
      "EX",
      config.REFRESH_TOKEN_EXP_SEC,
    );

    return { newAccessToken, newRefreshToken };
  });
};

module.exports = { sendOTP, verifyOTP, login, rotateRefreshToken };
