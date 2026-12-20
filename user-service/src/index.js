require("dotenv").config();

console.log("ENV SECRET EXISTS:", Boolean(process.env.OTP_HMAC_SECRET));

const express = require("express");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const { config } = require("./config");
const logger = require("./config/logger");
const authRoutes = require("./routes/auth.routes");

const { corsMiddleware } = require("./middlewares/cors.middleware");
const {
  errorHandlerMiddleware,
} = require("./middlewares/error-handler.middleware");
const { reqLogger } = require("./middlewares/req-logger.middleware");

const app = express();

// Middlewares
app.use(helmet());
app.use(corsMiddleware);
app.use(express.json());
app.use(cookieParser());
app.use(reqLogger);
app.use("/api/v1/auth", authRoutes);

// Routes

app.get("/", (req, res) => {
  res.send("Hello from User index.js of user-service");
});

app.get("/health", (req, res) => {
  return res.status(200).json({ message: "ok" });
});

// Error handler
app.use(errorHandlerMiddleware);

const startServer = async () => {
  try {
    app.listen(config.PORT, () => {
      logger.info(`${config.SERVICE_NAME} is running on port ${config.PORT}`);
    });
  } catch (error) {
    logger.error(`Error starting server: ${error.message}`);
    process.exit(1);
  }
};

startServer();
