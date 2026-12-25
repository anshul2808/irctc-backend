const crypto = require("node:crypto");
const { AppError, TooManyRequestsError } = require("./error");
const { config } = require("../config");
const { redis } = require("../config/redis");

const RATE_MAX = Number(config.OTP_RATE_MAX_PER_HOUR || 5);
const ATTEMPT_MAX = Number(config.OTP_MAX_ATTEMPTS || 5);
const OTP_TTL = Number(config.OTP_TTL || 300);
const HMAC_SECRET = config.OTP_HMAC_SECRET;

console.log("OTP HMAC secret loaded:", !!HMAC_SECRET);

function hmacFor(email, otp) {
  return crypto
    .createHmac("sha256", HMAC_SECRET)
    .update(email + ":" + otp)
    .digest("hex");
}

// GENERATE AND STORE OTP
async function generateAndStoreOtp(meta) {
  // 1. Rate limiting
  const email = meta.email.toLowerCase();
  const rateKey = `otp:rate:${email}`;

  const sentCount = await redis.incr(rateKey);

  if (sentCount === 1) {
    await redis.expire(rateKey, 3600);
  }

  if (sentCount > RATE_MAX) {
    throw new AppError("Too many OTP requests. Try again later.", 429);
  }

  // 2. Generate six-digit OTP
  const otp = crypto.randomInt(100000, 1000000).toString();

  // 3. Generate session ID
  const otpSessionId = crypto.randomUUID();

  // 4. Hash OTP
  const hashedOtp = hmacFor(email, otp);

  // 5. Store OTP session in Redis
  const sessionKey = `otp:session:${otpSessionId}`;

  const result = await redis.set(
    sessionKey,
    JSON.stringify({
      hashedOtp,
      meta,
      attempts: 0,
    }),
    "EX",
    OTP_TTL,
  );

  // 6. Debug Redis storage
  console.log("OTP REDIS WRITE:", result);

  const storedSession = await redis.get(sessionKey);

  console.log("OTP SESSION STORED:", Boolean(storedSession));
  console.log("OTP SESSION TTL:", await redis.ttl(sessionKey));

  // 7. Return OTP and session ID
  return {
    otp,
    otpSessionId,
  };
}

// VERIFY OTP
async function verifyOtp(otp, otpSessionId) {
  // 1. Retrieve OTP session
  const sessionKey = `otp:session:${otpSessionId}`;

  const rawData = await redis.get(sessionKey);

  if (!rawData) {
    console.log("OTP SESSION NOT FOUND");
    return null;
  }

  // 2. Extract stored information
  const { hashedOtp: storedOtp, meta } = JSON.parse(rawData);

  const email = meta.email.toLowerCase();

  // 3. Check verification attempts
  const attemptsKey = `otp:attempts:${email}`;

  const attemptsCount = parseInt((await redis.get(attemptsKey)) || "0", 10);

  if (attemptsCount >= ATTEMPT_MAX) {
    throw new TooManyRequestsError("Too many attempts to verify OTP");
  }

  // 4. Hash incoming OTP
  const hashedOtp = hmacFor(email, otp);

  // 5. Compare hashes safely
  const isValid = crypto.timingSafeEqual(
    Buffer.from(hashedOtp, "hex"),
    Buffer.from(storedOtp, "hex"),
  );

  if (isValid) {
    // 6. Delete OTP session and related counters
    await redis.del(sessionKey, attemptsKey, `otp:rate:${email}`);

    console.log("OTP VERIFIED SUCCESSFULLY");

    return meta;
  }

  // 7. Increment failed attempts
  const newAttempts = await redis.incr(attemptsKey);

  if (newAttempts === 1) {
    await redis.expire(attemptsKey, OTP_TTL);
  }

  console.log("OTP VERIFICATION FAILED. ATTEMPTS:", newAttempts);

  return null;
}

module.exports = {
  generateAndStoreOtp,
  verifyOtp,
};
