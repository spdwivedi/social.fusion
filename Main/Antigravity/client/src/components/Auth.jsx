import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Mail, 
  Lock, 
  User, 
  LogIn, 
  UserPlus, 
  Sparkles, 
  AlertCircle, 
  CheckCircle2, 
  KeyRound, 
  Smartphone, 
  ArrowRight,
  ShieldCheck,
  Crown,
  Info,
  Sun,
  Moon
} from 'lucide-react';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';

const API_URL = `${import.meta.env.VITE_API_URL || 'https://api-social-fusion.spdwivedi.me'}/api/auth`;

export default function Auth({ onAuthSuccess, onGuestMode }) {
  const { theme, toggleTheme } = useTheme();
  const enableAdmin = import.meta.env.VITE_ENABLE_ADMIN_REGISTRATION === 'true' || import.meta.env.VITE_ENABLE_ADMIN_REGISTRATION === true;
  const enableCreator = import.meta.env.VITE_ENABLE_CREATOR_REGISTRATION === 'true' || import.meta.env.VITE_ENABLE_CREATOR_REGISTRATION === true;

  // Selected portal role: 'user' | 'admin' | 'creator'
  const [selectedRole, setSelectedRole] = useState('user');
  // mode: 'login' | 'register' | 'forgot_password'
  const [mode, setMode] = useState('login');

  // OTP delivery channel: 'email' | 'phone'
  const [otpChannel, setOtpChannel] = useState('email');

  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    phoneNumber: '',
    identifier: '',
    target: '',
    otp: '',
    newPassword: '',
    devSecretPasscode: ''
  });

  const [pendingRegistration, setPendingRegistration] = useState(null); // { target, devOTP }
  const [twoFactorData, setTwoFactorData] = useState(null); // { userId, target, devOTP }
  const [forgotPasswordData, setForgotPasswordData] = useState(null); // { target, devOTP }
  
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 5000);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Helper for extracting exact backend error messages
  const getErrorMessage = (err, defaultMsg = 'Authentication failed') => {
    if (err.response && err.response.data && err.response.data.message) {
      return err.response.data.message;
    }
    return defaultMsg;
  };

  // STAGE 2: Registration Submission & Resilient OTP Modal Trigger
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!formData.username || !formData.password) {
      showToast('Please fill in username and password');
      return;
    }
    if (!formData.email.trim() && !formData.phoneNumber.trim()) {
      showToast('Registration requires at least one contact method: Email or Phone Number');
      return;
    }
    setLoading(true);
    setToast(null);

    try {
      const res = await axios.post(`${API_URL}/register`, {
        name: formData.name || formData.username,
        username: formData.username,
        email: formData.email,
        password: formData.password,
        phoneNumber: formData.phoneNumber,
        role: selectedRole,
        devSecretPasscode: formData.devSecretPasscode
      });

      if (res.data.requiresOTP) {
        const receivedOtp = res.data.devOTP || '';
        const target = res.data.target || formData.email || formData.phoneNumber;
        const channel = res.data.channel || (formData.email ? 'email' : 'phone');

        setPendingRegistration({
          target,
          channel,
          devOTP: receivedOtp
        });
        if (receivedOtp) {
          setFormData((prev) => ({ ...prev, otp: receivedOtp }));
        }
        showToast(res.data.message || `Enter 6-Digit ${channel === 'email' ? 'Email' : 'Phone'} OTP`, 'info');
      } else if (res.data.token && res.data.user) {
        showToast(`Registration successful! Welcome to Social Fusion`, 'success');
        setTimeout(() => onAuthSuccess(res.data.token, res.data.user), 800);
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  // Verify Registration 6-Digit OTP
  const handleVerifyRegistrationOTP = async (e) => {
    e.preventDefault();
    if (!formData.otp) {
      showToast('Please enter the 6-digit OTP code');
      return;
    }
    setLoading(true);
    try {
      const target = pendingRegistration?.target || formData.email;
      const res = await axios.post(`${API_URL}/verify-otp`, {
        target,
        otp: formData.otp
      });
      showToast('OTP Verified! Registration complete.', 'success');
      setTimeout(() => onAuthSuccess(res.data.token, res.data.user), 800);
    } catch (err) {
      showToast(getErrorMessage(err, 'OTP verification failed'));
    } finally {
      setLoading(false);
    }
  };

  // Login Submission
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!formData.identifier || !formData.password) {
      showToast('Please enter your credentials');
      return;
    }
    setLoading(true);
    setToast(null);

    try {
      const res = await axios.post(`${API_URL}/login`, {
        identifier: formData.identifier,
        password: formData.password
      });

      if (res.data.requires2FA) {
        const receivedOtp = res.data.devOTP || '';
        setTwoFactorData({ 
          userId: res.data.userId, 
          target: res.data.target, 
          devOTP: receivedOtp 
        });
        if (receivedOtp) {
          setFormData((prev) => ({ ...prev, otp: receivedOtp }));
          showToast(`2FA OTP Sent! Code: [${receivedOtp}] (Dev Mode)`, 'info');
        } else {
          showToast(res.data.message || '2FA OTP Sent!', 'success');
        }
        return;
      }

      showToast('Login successful! Redirecting...', 'success');
      setTimeout(() => onAuthSuccess(res.data.token, res.data.user), 800);
    } catch (err) {
      showToast(getErrorMessage(err, 'Login failed'));
    } finally {
      setLoading(false);
    }
  };

  // Verify 2FA OTP
  const handleVerify2FA = async (e) => {
    e.preventDefault();
    if (!formData.otp) {
      showToast('Please enter the 6-digit 2FA OTP code');
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/verify-2fa`, {
        userId: twoFactorData.userId,
        otp: formData.otp
      });
      showToast('2FA Verified! Access granted.', 'success');
      setTimeout(() => onAuthSuccess(res.data.token, res.data.user), 800);
    } catch (err) {
      showToast(getErrorMessage(err, '2FA verification failed'));
    } finally {
      setLoading(false);
    }
  };

  // Forgot Password Request OTP
  const handleSendForgotPasswordOTP = async (e) => {
    if (e) e.preventDefault();
    if (!formData.target) {
      showToast(`Please enter your ${otpChannel === 'email' ? 'email address' : 'phone number'}`);
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/forgot-password/request`, { 
        target: formData.target,
        channel: otpChannel
      });

      const receivedOtp = res.data.devOTP || '';
      setForgotPasswordData({ target: formData.target, devOTP: receivedOtp });
      if (receivedOtp) {
        setFormData((prev) => ({ ...prev, otp: receivedOtp }));
        showToast(`OTP Code: [${receivedOtp}] (Dev Mode)`, 'info');
      } else {
        showToast(res.data.message || 'OTP sent successfully!', 'success');
      }
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to send OTP'));
    } finally {
      setLoading(false);
    }
  };

  // Forgot Password Confirm Reset
  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    if (!formData.target || !formData.otp || !formData.newPassword) {
      showToast('Please enter your contact target, OTP code, and new password');
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/forgot-password/verify`, {
        target: formData.target,
        otp: formData.otp,
        newPassword: formData.newPassword
      });
      showToast(res.data.message || 'Password reset successfully!', 'success');
      setTimeout(() => {
        setForgotPasswordData(null);
        setMode('login');
      }, 1200);
    } catch (err) {
      showToast(getErrorMessage(err, 'Password reset failed'));
    } finally {
      setLoading(false);
    }
  };

  const portalCards = [
    { role: 'user', title: 'User Portal', subtitle: 'Standard Social Feed & Messaging', icon: User, color: 'from-purple-500 to-indigo-600' }
  ];

  if (enableAdmin) {
    portalCards.push({ role: 'admin', title: 'Admin Portal', subtitle: 'System Moderation & Health', icon: ShieldCheck, color: 'from-rose-500 to-pink-600' });
  }

  if (enableCreator) {
    portalCards.push({ role: 'creator', title: 'Creator Portal', subtitle: 'Master Observability & Telemetry', icon: Crown, color: 'from-fuchsia-600 to-cyan-500' });
  }

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center p-4 pt-20 overflow-hidden font-sans">
      {/* Universal Fixed Top Header Bar */}
      <header className="h-16 px-6 flex items-center justify-between fixed top-0 left-0 right-0 z-40 bg-white/40 dark:bg-slate-950/40 backdrop-blur-3xl border-b border-white/30 dark:border-white/10 shrink-0">
        {/* Brand Badge */}
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-tr from-rose-500 via-purple-600 to-cyan-500 shadow-lg shadow-purple-500/20">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="font-extrabold text-2xl tracking-tight text-gradient-flow">
            social.fusion
          </span>
        </div>

        {/* Top Right Utility Control Cluster */}
        <div className="flex items-center gap-3">
          {/* Position 1: Theme Toggle Button */}
          <motion.button
            whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
            whileTap={{ scale: 0.92 }}
            onClick={toggleTheme}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/20 text-xs font-extrabold shadow-sm transition-all"
            title="Toggle Theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-purple-600" />}
            <span>{theme === 'dark' ? '🌙 Dark' : '☀️ Light'}</span>
          </motion.button>

          {/* Position 3: Guest Mode Action */}
          {onGuestMode && (
            <motion.button
              whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
              whileTap={{ scale: 0.92 }}
              onClick={onGuestMode}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-purple-600/30 hover:bg-purple-600 text-purple-600 dark:text-purple-300 hover:text-white border border-purple-500/40 text-xs font-extrabold shadow-lg transition-all"
            >
              Explore as Guest Preview Mode →
            </motion.button>
          )}
        </div>
      </header>

      {/* Background Orbs */}
      <motion.div
        animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/30 rounded-full blur-[120px] pointer-events-none"
      />
      <motion.div
        animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0.5, 0.3] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/30 rounded-full blur-[120px] pointer-events-none"
      />

      {/* Toast Alert */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className={`fixed top-20 z-50 flex items-center gap-3 px-5 py-3 rounded-xl border shadow-2xl backdrop-blur-xl ${
              toast.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : toast.type === 'info'
                ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
            }`}
          >
            {toast.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : toast.type === 'info' ? <Info className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            <span className="text-xs font-extrabold">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header Title */}
      <div className="text-center mb-8 relative z-10">
        <div className="inline-flex items-center justify-center p-3 mb-3 rounded-2xl bg-gradient-to-tr from-purple-500/20 to-cyan-500/20 border border-white/10 shadow-inner">
          <Sparkles className="w-8 h-8 text-cyan-400" />
        </div>
        <h1 className="text-4xl font-extrabold text-gradient-flow tracking-tight">
          Social Fusion Architecture
        </h1>
        <p className="text-slate-400 dark:text-slate-400 light:text-slate-600 text-xs mt-1 font-semibold">
          Unified 6-Digit OTP Engine & Resilient Security Portals
        </p>
      </div>

      {/* Main Single Unified Auth Form Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="w-full max-w-md mx-auto relative z-10 p-8 rounded-3xl transition-all duration-300 dark:bg-slate-900/80 dark:border-slate-800 dark:text-slate-100 dark:shadow-2xl dark:shadow-indigo-950/50 light:bg-white/85 light:border-slate-200 light:text-slate-900 light:shadow-xl light:shadow-slate-200/50 backdrop-blur-2xl border"
      >
          {/* VIEW 1: Pending Registration OTP Modal View */}
          {pendingRegistration ? (
            <form onSubmit={handleVerifyRegistrationOTP} className="space-y-4">
              <div className="text-center space-y-2">
                <KeyRound className="w-10 h-10 text-cyan-400 mx-auto animate-bounce" />
                <h3 className="font-extrabold text-lg">Enter 6-Digit Registration OTP</h3>
                <p className="text-xs text-slate-400">An OTP code has been sent to <span className="text-cyan-400 font-bold">{pendingRegistration.target}</span></p>
              </div>

              {pendingRegistration.devOTP && (
                <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-center">
                  <span className="text-[11px] font-extrabold text-cyan-300">
                    Dev Mode OTP Code: <strong className="text-white tracking-widest text-sm">{pendingRegistration.devOTP}</strong>
                  </span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 light:text-slate-700 dark:text-slate-300 ml-1">6-Digit OTP Passcode</label>
                <input
                  type="text"
                  name="otp"
                  value={formData.otp}
                  onChange={handleChange}
                  placeholder="123456"
                  maxLength={6}
                  className="w-full rounded-xl py-3 text-center text-lg font-mono font-bold tracking-widest bg-slate-50 light:bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 border border-slate-300 light:border-slate-300 dark:border-slate-700/80 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <motion.button
                whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
                whileTap={{ scale: 0.92 }}
                transition={{ type: "spring", stiffness: 600, damping: 28 }}
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-500 via-purple-600 to-cyan-500 text-white font-extrabold text-xs shadow-lg shadow-purple-500/25"
              >
                {loading ? 'Verifying OTP...' : 'Verify OTP & Complete Account Setup'}
              </motion.button>
              
              <button
                type="button"
                onClick={() => setPendingRegistration(null)}
                className="w-full text-center text-[11px] text-slate-400 hover:underline font-bold"
              >
                ← Back to Registration Form
              </button>
            </form>
          ) : twoFactorData ? (
            /* VIEW 2: 2FA Verification Modal View */
            <form onSubmit={handleVerify2FA} className="space-y-4">
              <div className="text-center space-y-2">
                <KeyRound className="w-10 h-10 text-cyan-400 mx-auto animate-bounce" />
                <h3 className="font-extrabold text-lg">Two-Factor Verification Required</h3>
                <p className="text-xs text-slate-400">An OTP code has been issued to <span className="text-cyan-400 font-bold">{twoFactorData.target}</span></p>
              </div>

              {twoFactorData.devOTP && (
                <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-center">
                  <span className="text-[11px] font-extrabold text-cyan-300">
                    2FA Dev Mode Code: <strong className="text-white tracking-widest text-sm">{twoFactorData.devOTP}</strong>
                  </span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 light:text-slate-700 dark:text-slate-300 ml-1">6-Digit 2FA OTP Code</label>
                <input
                  type="text"
                  name="otp"
                  value={formData.otp}
                  onChange={handleChange}
                  placeholder="123456"
                  maxLength={6}
                  className="w-full rounded-xl py-3 text-center text-lg font-mono font-bold tracking-widest bg-slate-50 light:bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 border border-slate-300 light:border-slate-300 dark:border-slate-700/80 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <motion.button
                whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
                whileTap={{ scale: 0.92 }}
                transition={{ type: "spring", stiffness: 600, damping: 28 }}
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-500 via-purple-600 to-cyan-500 text-white font-extrabold text-xs shadow-lg shadow-purple-500/25"
              >
                {loading ? 'Verifying 2FA...' : 'Complete 2FA Authentication'}
              </motion.button>

              <button
                type="button"
                onClick={() => setTwoFactorData(null)}
                className="w-full text-center text-[11px] text-slate-400 hover:underline font-bold"
              >
                ← Back to Login
              </button>
            </form>
          ) : (
            /* VIEW 3: Standard Login / Register / Forgot Password View */
            <>
              {/* Form Mode Switcher */}
              <div className="flex p-1.5 rounded-2xl border transition-all text-xs font-bold bg-slate-100/90 light:bg-slate-100/90 dark:bg-slate-950/80 border-slate-200 light:border-slate-200 dark:border-slate-800/80 mb-6">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className={`flex-1 py-2 rounded-xl transition-all ${
                    mode === 'login'
                      ? 'bg-purple-600 text-white font-extrabold shadow-md'
                      : 'text-slate-600 light:text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className={`flex-1 py-2 rounded-xl transition-all ${
                    mode === 'register'
                      ? 'bg-purple-600 text-white font-extrabold shadow-md'
                      : 'text-slate-600 light:text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  Register
                </button>
              </div>

              {mode === 'login' && (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 light:text-slate-700 dark:text-slate-300 ml-1">Email, Username, or Phone</label>
                    <input
                      type="text"
                      name="identifier"
                      value={formData.identifier}
                      onChange={handleChange}
                      placeholder="username, email or phone"
                      className="w-full rounded-xl py-2.5 px-4 text-xs font-semibold bg-slate-50 light:bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 border border-slate-300 light:border-slate-300 dark:border-slate-700/80 placeholder-slate-400 dark:placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none transition-all"
                    />
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between items-center ml-1">
                      <label className="text-xs font-bold text-slate-700 light:text-slate-700 dark:text-slate-300">Password</label>
                      <button
                        type="button"
                        onClick={() => setMode('forgot_password')}
                        className="text-[11px] text-indigo-600 light:text-indigo-600 dark:text-cyan-400 hover:underline font-bold"
                      >
                        Forgot Password?
                      </button>
                    </div>
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="••••••••"
                      className="w-full rounded-xl py-2.5 px-4 text-xs font-semibold bg-slate-50 light:bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 border border-slate-300 light:border-slate-300 dark:border-slate-700/80 placeholder-slate-400 dark:placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none transition-all"
                    />
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
                    whileTap={{ scale: 0.92 }}
                    transition={{ type: "spring", stiffness: 600, damping: 28 }}
                    type="submit"
                    disabled={loading}
                    className="w-full mt-4 py-3 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:opacity-90 text-white font-extrabold text-xs shadow-lg shadow-indigo-500/25"
                  >
                    {loading ? 'Processing...' : 'Sign In'}
                  </motion.button>
                </form>
              )}

              {mode === 'register' && (
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  {(enableAdmin || enableCreator) && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-700 dark:text-slate-300 ml-1">Account Role Registration</label>
                      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-950/60 border border-slate-300 dark:border-white/10 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => setSelectedRole('user')}
                          className={`flex-1 py-1.5 rounded-lg transition-all ${
                            selectedRole === 'user'
                              ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-extrabold shadow-md'
                              : 'text-slate-700 bg-slate-100 dark:text-slate-300 dark:bg-slate-800/60 font-bold hover:text-purple-500'
                          }`}
                        >
                          👤 User
                        </button>
                        {enableAdmin && (
                          <button
                            type="button"
                            onClick={() => setSelectedRole('admin')}
                            className={`flex-1 py-1.5 rounded-lg transition-all ${
                              selectedRole === 'admin'
                                ? 'bg-gradient-to-r from-rose-600 to-pink-600 text-white font-extrabold shadow-md'
                                : 'text-slate-700 bg-slate-100 dark:text-slate-300 dark:bg-slate-800/60 font-bold hover:text-purple-500'
                            }`}
                          >
                            🛡️ Admin
                          </button>
                        )}
                        {enableCreator && (
                          <button
                            type="button"
                            onClick={() => setSelectedRole('creator')}
                            className={`flex-1 py-1.5 rounded-lg transition-all ${
                              selectedRole === 'creator'
                                ? 'bg-gradient-to-r from-amber-500 to-cyan-500 text-slate-950 font-black shadow-md'
                                : 'text-slate-700 bg-slate-100 dark:text-slate-300 dark:bg-slate-800/60 font-bold hover:text-purple-500'
                            }`}
                          >
                            ⚡ Creator
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 ml-1">Full Name</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Alex Vance"
                      className="w-full rounded-xl py-2.5 px-4 text-xs font-semibold bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 placeholder-slate-400 dark:placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none transition-all"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 ml-1">Username *</label>
                    <input
                      type="text"
                      name="username"
                      value={formData.username}
                      onChange={handleChange}
                      placeholder="alexvance"
                      required
                      className="w-full rounded-xl py-2.5 px-4 text-xs font-semibold bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 placeholder-slate-400 dark:placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none transition-all"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 ml-1">Email Address {formData.phoneNumber ? '(Optional)' : '*'}</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="alex@example.com"
                      className="w-full rounded-xl py-2.5 px-4 text-xs font-semibold bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 placeholder-slate-400 dark:placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none transition-all"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 ml-1">Phone Number {formData.email ? '(Optional)' : '*'}</label>
                    <input
                      type="text"
                      name="phoneNumber"
                      value={formData.phoneNumber}
                      onChange={handleChange}
                      placeholder="+1234567890"
                      className="w-full rounded-xl py-2.5 px-4 text-xs font-semibold bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 placeholder-slate-400 dark:placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none transition-all"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-300 ml-1">Password *</label>
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="••••••••"
                      required
                      className="w-full rounded-xl py-2.5 px-4 text-xs font-semibold bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 placeholder-slate-400 dark:placeholder-slate-500 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none transition-all"
                    />
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
                    whileTap={{ scale: 0.92 }}
                    transition={{ type: "spring", stiffness: 600, damping: 28 }}
                    type="submit"
                    disabled={loading}
                    className="w-full mt-4 py-3 rounded-xl bg-gradient-to-r from-rose-500 via-purple-600 to-cyan-500 text-white font-extrabold text-xs shadow-lg shadow-purple-500/25"
                  >
                    {loading ? 'Processing...' : `Register as ${(selectedRole || 'user').toUpperCase()}`}
                  </motion.button>
                </form>
              )}

              {mode === 'forgot_password' && (
                <div className="space-y-4">
                  {/* OTP Channel Selector Toggle */}
                  <div className="flex items-center justify-between bg-slate-950/60 p-1 rounded-xl border border-white/10">
                    <button
                      type="button"
                      onClick={() => setOtpChannel('email')}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
                        otpChannel === 'email' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-400'
                      }`}
                    >
                      <Mail className="w-3.5 h-3.5" /> Email (SMTP)
                    </button>
                    <button
                      type="button"
                      onClick={() => setOtpChannel('phone')}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
                        otpChannel === 'phone' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-400'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" /> Phone (Zero-Cost / SMS)
                    </button>
                  </div>

                  <form onSubmit={handleResetPasswordSubmit} className="space-y-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-300 ml-1">
                        {otpChannel === 'email' ? 'Email Address' : 'Phone Number (+1...)'}
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          name="target"
                          value={formData.target}
                          onChange={handleChange}
                          placeholder={otpChannel === 'email' ? 'user@example.com' : '+1234567890'}
                          className="flex-1 bg-slate-950/80 border border-white/10 rounded-xl py-2.5 px-4 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-semibold"
                        />
                        <button
                          type="button"
                          onClick={handleSendForgotPasswordOTP}
                          disabled={loading}
                          className="px-3.5 py-2 rounded-xl bg-purple-600 text-white font-extrabold text-xs hover:bg-purple-500 transition-all"
                        >
                          {forgotPasswordData ? 'Resend' : 'Send Code'}
                        </button>
                      </div>
                    </div>

                    {forgotPasswordData?.devOTP && (
                      <div className="p-2.5 bg-cyan-500/10 border border-cyan-500/30 rounded-xl text-center">
                        <span className="text-[11px] font-extrabold text-cyan-300">
                          Dev Mode OTP: <strong className="text-white tracking-widest text-xs">{forgotPasswordData.devOTP}</strong>
                        </span>
                      </div>
                    )}

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-300 ml-1">6-Digit Passcode (OTP)</label>
                      <input
                        type="text"
                        name="otp"
                        value={formData.otp}
                        onChange={handleChange}
                        placeholder="123456"
                        maxLength={6}
                        className="w-full bg-slate-950/80 border border-white/10 rounded-xl py-2.5 px-4 text-xs text-white font-mono font-bold tracking-widest focus:border-cyan-500 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-300 ml-1">New Password</label>
                      <input
                        type="password"
                        name="newPassword"
                        value={formData.newPassword}
                        onChange={handleChange}
                        placeholder="••••••••"
                        className="w-full bg-slate-950/80 border border-white/10 rounded-xl py-2.5 px-4 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-semibold"
                      />
                    </div>

                    <motion.button
                      whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
                      whileTap={{ scale: 0.92 }}
                      transition={{ type: "spring", stiffness: 600, damping: 28 }}
                      type="submit"
                      disabled={loading}
                      className="w-full mt-4 py-3 rounded-xl bg-gradient-to-r from-rose-500 via-purple-600 to-cyan-500 text-white font-extrabold text-xs shadow-lg shadow-purple-500/25"
                    >
                      {loading ? 'Processing...' : 'Reset Password'}
                    </motion.button>

                    <button
                      type="button"
                      onClick={() => setMode('login')}
                      className="w-full text-center text-[11px] text-slate-400 hover:underline font-bold mt-2"
                    >
                      ← Back to Sign In
                    </button>
                  </form>
                </div>
              )}
            </>
          )}
        </motion.div>
    </div>
  );
}
