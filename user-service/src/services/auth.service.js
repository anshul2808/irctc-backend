const { ConflictError, BadRequestError } = require("../utils/error");
const { generateAndStoreOtp, verifyOtp } = require("../utils/otp");
const { sendOtpEmail, sendVerificationEmail } = require("../utils/email");
const bcrypt = require("bcrypt");
const prisma = require("../config/prisma");
const { config } = require("../config");
const logger = require("../config/logger");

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

module.exports = { sendOTP, verifyOTP };
