const config = {
  // Server
  PORT: Number(process.env.PORT) || 4001,
  SERVICE_NAME: process.env.SERVICE_NAME || "user_service",
  NODE_ENV: process.env.NODE_ENV || "development",
  LOG_LEVEL: process.env.LOG_LEVEL || "info",

  // Database
  DATABASE_URL: process.env.DATABASE_URL,

  // Redis
  REDIS_URL: process.env.REDIS_URL || "redis://:irctcpass@localhost:6379",

  // OTP
  OTP_TTL: Number(process.env.OTP_TTL) || 300,
  OTP_RATE_MAX_PER_HOUR: Number(process.env.OTP_RATE_MAX_PER_HOUR) || 5,
  OTP_MAX_VERIFY_ATTEMPTS: Number(process.env.OTP_MAX_VERIFY_ATTEMPTS) || 5,
  OTP_HMAC_SECRET: process.env.OTP_HMAC_SECRET,

  //jwt access secret kyes
  JWT_ACCESS_SECRET:
    process.env.JWT_ACCESS_SECRET ||
    "1a2a17d43d292b6fd1e65d27c2299937e34a6b8892ca9c4d3278b82a5e119e1f09edd475ec",
  JWT_REFRESH_SECRET:
    process.env.JWT_REFRESH_SECRET ||
    "6be0f652523204b14d5274f5ac24a383a31d9a460cff99e9993107",
  ACCESS_TOKEN_EXP: process.env.ACCESS_TOKEN_EXP || "15m",
  REFRESH_TOKEN_EXP: process.env.REFRESH_TOKEN_EXP || "7d",
  ACCESS_TOKEN_EXP_SEC: Number(process.env.ACCESS_TOKEN_EXP_SEC || 900),
  REFRESH_TOKEN_EXP_SEC: Number(process.env.REFRESH_TOKEN_EXP_SEC || 604800),
  REDIS_USER_TTL: Number(process.env.REDIS_USER_TTL || 86400),

  // SendGrid
  SENDGRID_API_KEY: process.env.SENDGRID_API_KEY,
  SENDGRID_TEMPLATE_ID: process.env.SENDGRID_TEMPLATE_ID,
  SENDGRID_FROM_EMAIL: process.env.SENDGRID_FROM_EMAIL,
  SENDGRID_FROM_NAME: process.env.SENDGRID_FROM_NAME || "IRCTC",

  // Kafka
  // Kafka
  KAFKA_BROKERS: process.env.KAFKA_BROKERS || "localhost:9093",
  KAFKA_CLIENT_ID: process.env.KAFKA_CLIENT_ID || "user-service",
  KAFKA_BROKER_LIST: (process.env.KAFKA_BROKERS || "localhost:9093")
    .split(",")
    .map((broker) => broker.trim())
    .filter(Boolean),

  // CORS
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || "http://localhost:4000",
  //GOOGLE CLIENT ID
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRETS,
};

module.exports = { config };
