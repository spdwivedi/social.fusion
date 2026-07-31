const { sendOTPEmail } = require('../utils/mailer');

const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_VERIFY_SERVICE_SID = process.env.TWILIO_VERIFY_SERVICE_SID;

let twilioClient = null;
if (TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN) {
  try {
    const twilio = require('twilio');
    twilioClient = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);
  } catch (err) {
    console.warn('Twilio module not available. Will fallback to Tier 1 Dev Mode OTP logging.');
  }
}

let firebaseAdmin = null;
if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
  try {
    const admin = require('firebase-admin');
    const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    firebaseAdmin = admin.initializeApp({
      credential: admin.credential.cert(serviceAccount)
    });
  } catch (err) {
    console.warn('Firebase Admin SDK not initialized:', err.message);
  }
}

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const sendPhoneOTP = async (phoneNumber, otp, firebaseToken = null) => {
  // Tier 1 (Dev Mode): If not production or USE_DEV_OTP=true or no Twilio SID
  if (process.env.NODE_ENV !== 'production' || process.env.USE_DEV_OTP === 'true' || !TWILIO_ACCOUNT_SID) {
    console.log(`=======================================================`);
    console.log(`[DEV OTP] Code for ${phoneNumber} is: ${otp}`);
    console.log(`=======================================================`);
    return { success: true, tier: 'dev_console', mode: 'Zero-Cost Dev Mode' };
  }

  // Tier 2 (Firebase Token Verification): If token provided
  if (firebaseToken && firebaseAdmin) {
    try {
      const decodedToken = await firebaseAdmin.auth().verifyIdToken(firebaseToken);
      if (decodedToken && decodedToken.phone_number === phoneNumber) {
        console.log(`[FIREBASE VERIFIED] Verified phone token for ${phoneNumber}`);
        return { success: true, tier: 'firebase', mode: 'Firebase Token Verified' };
      }
    } catch (err) {
      console.error('[FIREBASE VERIFY ERROR]:', err.message);
    }
  }

  // Tier 3 (Twilio / WhatsApp API): Send via Twilio Verify API or SMS
  if (twilioClient) {
    try {
      if (TWILIO_VERIFY_SERVICE_SID) {
        await twilioClient.verify.v2.services(TWILIO_VERIFY_SERVICE_SID)
          .verifications
          .create({ to: phoneNumber, channel: 'sms' });
      } else {
        await twilioClient.messages.create({
          body: `Your Social Fusion verification code is: ${otp}. Valid for 10 minutes.`,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: phoneNumber
        });
      }
      console.log(`[TWILIO SMS] Sent OTP to ${phoneNumber}`);
      return { success: true, tier: 'twilio', mode: 'Twilio SMS Gateway' };
    } catch (err) {
      console.error('[TWILIO ERROR] Falling back to console OTP:', err.message);
    }
  }

  // Fallback to console
  console.log(`[DEV OTP FALLBACK] Code for ${phoneNumber} is: ${otp}`);
  return { success: true, tier: 'dev_console', mode: 'Console Fallback' };
};

const sendEmailOTP = async (email, otp) => {
  console.log(`[OTP SERVICE] Sending Email OTP ${otp} to ${email}`);
  await sendOTPEmail(email, otp);
  return { success: true, tier: 'email' };
};

const sendOTP = async (target, otpCode, firebaseToken = null) => {
  const isEmail = target.includes('@');
  if (isEmail) {
    return await sendEmailOTP(target, otpCode);
  } else {
    return await sendPhoneOTP(target, otpCode, firebaseToken);
  }
};

module.exports = {
  generateOTP,
  sendPhoneOTP,
  sendEmailOTP,
  sendOTP
};
