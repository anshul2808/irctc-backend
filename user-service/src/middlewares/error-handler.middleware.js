const { AppError } = require("../utils/error");

const errorHandlerMiddleware = (err, req, res, next) => {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      status: "error",
      error: err.message,
      message: err.message,
    });
  }
  console.log("UNHANDLED ERROR:", err);
};

module.exports = { errorHandlerMiddleware };
