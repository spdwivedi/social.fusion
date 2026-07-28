const nodemailer = require('nodemailer');

const sendOTPEmail = async (email, otp) => {
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });

      await transporter.sendMail({
        from: '"Social Fusion Security" <noreply@socialfusion.me>',
        to: email,
        subject: 'Your Social Fusion Security OTP Code',
        html: `<div style="font-family: sans-serif; padding: 20px; background: #0f172a; color: #fff; border-radius: 12px;">
          <h2 style="color: #c084fc;">Social Fusion Verification Code</h2>
          <p>Your one-time passcode is:</p>
          <h1 style="color: #38bdf8; letter-spacing: 6px; font-size: 36px; margin: 16px 0;">${otp}</h1>
          <p style="color: #94a3b8; font-size: 13px;">This code will expire in 10 minutes. If you did not request this, please ignore.</p>
        </div>`
      });
      console.log(`[MAILER] OTP email successfully sent to ${email}`);
    } catch (err) {
      console.error('[MAILER] Error sending email, fallback log:', err.message);
      console.log(`\n==========================================`);
      console.log(`[OTP DISPATCH] Destination: ${email} | Code: ${otp}`);
      console.log(`==========================================\n`);
    }
  } else {
    console.log(`\n==========================================`);
    console.log(`[OTP DISPATCH] Destination: ${email} | Code: ${otp}`);
    console.log(`==========================================\n`);
  }
};

module.exports = { sendOTPEmail };
