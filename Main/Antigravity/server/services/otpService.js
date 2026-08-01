const { sendOTPEmail } = require('../utils/mailer');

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
  // Tier 1: Firebase Token Verification (when token passed from frontend)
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

  // Tier 2: Dev/Console Logging (USE_DEV_OTP=true or fallback logging)
  console.log(`=======================================================`);
  console.log(`[DEV OTP] Code for ${phoneNumber} is: ${otp}`);
  console.log(`=======================================================`);
  return { success: true, tier: 'dev_console', mode: 'Zero-Cost Dev Mode' };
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
