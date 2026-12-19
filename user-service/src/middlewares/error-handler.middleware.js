const { AppError } = require("../utils/error");

const errorHandlerMiddleware = (err, req, res, next) => {
  console.log("AppError type:", typeof AppError);

  if (typeof AppError === "function" && err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: "error",
      error: err.message,
      message: err.message,
    });
  }

  console.error("UNHANDLED ERROR:", err);

  return res.status(500).json({
    status: "error",
    message: "Internal Server Error",
  });
};

module.exports = { errorHandlerMiddleware };
