const { config } = require("../config");
const sgMail = require("@sendgrid/mail");

sgMail.setApiKey(config.SENDGRID_API_KEY);

const sender = {
  email: config.SENDGRID_FROM_EMAIL,
  name: config.SENDGRID_FROM_NAME || "IRCTC",
};

// Send OTP during signup
const sendOtpEmail = async (email, otp) => {
  console.log("Recipient email:", JSON.stringify(email));

  const minutes = (config.OTP_TTL || 300) / 60;

  const msg = {
    to: email,
    from: sender,
    subject: "Your IRCTC Verification Code",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 420px; margin: auto;">
        <h2>Email Verification</h2>
        <p>Hello,</p>
        <p>Your OTP for IRCTC account registration is:</p>
        <h1 style="letter-spacing: 5px; color: #2563eb;">
          ${otp}
        </h1>
        <p>This OTP is valid for ${minutes} minutes.</p>
        <p>Please do not share this OTP with anyone.</p>
        <p>Regards,<br>IRCTC Team</p>
      </div>
    `,
  };

  try {
    await sgMail.send(msg);
    console.log("OTP email sent successfully");
  } catch (error) {
    console.error(
      "Error sending OTP email:",
      error.response?.body || error.message,
    );
    throw error;
  }
};

// Send confirmation email after successful verification
const sendVerificationEmail = async (email, firstName) => {
  const msg = {
    to: email,
    from: sender,
    subject: "IRCTC Account Verified Successfully",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 420px; margin: auto;">
        <h2>Welcome to IRCTC!</h2>
        <p>Hello ${firstName},</p>
        <p>Your email has been successfully verified.</p>
        <p>Your IRCTC account has been created successfully.</p>
        <p>You can now proceed to log in.</p>
        <p>Regards,<br>IRCTC Team</p>
      </div>
    `,
  };

  try {
    await sgMail.send(msg);
    console.log("Verification confirmation email sent successfully");
  } catch (error) {
    console.error(
      "Error sending verification email:",
      error.response?.body || error.message,
    );
    throw error;
  }
};

module.exports = {
  sendOtpEmail,
  sendVerificationEmail,
};
