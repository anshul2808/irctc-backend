const asyncHandler = require("../utils/asyncHandler");
const bookingService = require("../services/booking.service");
const { BadRequestError } = require("../utils/error");

// POST /bookings
exports.createBooking = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const {
    scheduleId,
    seatIds,
    passengers,
    idempotencyKey,
    fromStationId,
    toStationId,
    fromSeq,
    toSeq,
  } = req.body;

  if (!scheduleId || !seatIds || !passengers || !idempotencyKey) {
    throw new BadRequestError(
      "scheduleId, seatIds, passengers and idempotencyKey are required",
    );
  }

  const result = await bookingService.createBooking(
    userId,
    scheduleId,
    seatIds,
    passengers,
    idempotencyKey,
    fromStationId,
    toStationId,
    fromSeq,
    toSeq,
  );

  res.status(201).json({
    success: true,
    data: result,
  });
});

// GET /bookings/:bookingId
exports.getBooking = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { bookingId } = req.params;

  const result = await bookingService.getBooking(bookingId, userId);

  res.status(200).json({
    success: true,
    data: result,
  });
});

// GET /bookings
exports.getUserBookings = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const result = await bookingService.getUserBookings(userId, req.query);

  res.status(200).json({
    success: true,
    data: result,
  });
});

// POST /bookings/:bookingId/verify-payment
exports.verifyPayment = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { bookingId } = req.params;
  const { razorpayPaymentId, razorpaySignature } = req.body;

  if (!razorpayPaymentId || !razorpaySignature) {
    throw new BadRequestError(
      "razorpayPaymentId and razorpaySignature are required",
    );
  }

  const result = await bookingService.verifyPayment(
    bookingId,
    userId,
    razorpayPaymentId,
    razorpaySignature,
  );

  res.status(200).json({
    success: true,
    data: result,
  });
});

// POST /bookings/:bookingId/cancel
exports.cancelBooking = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { bookingId } = req.params;

  const result = await bookingService.cancelBooking(bookingId, userId);

  res.status(200).json({
    success: true,
    data: result,
  });
});
