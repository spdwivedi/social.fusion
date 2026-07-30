import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mail, Lock, User, LogIn, UserPlus, Sparkles, AlertCircle, CheckCircle2, KeyRound, Smartphone, ArrowRight } from 'lucide-react';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api/auth';

export default function Auth({ onAuthSuccess }) {
  // mode: 'login' | 'register' | 'otp_login' | 'forgot_password'
  const [mode, setMode] = useState('login');
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    identifier: '',
    target: '',
    otp: '',
    newPassword: ''
  });
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSendOTP = async () => {
    if (!formData.target) {
      showToast('Please enter your email, username, or phone number');
      return;
    }
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/send-otp`, { target: formData.target });
      showToast(res.data.message || 'OTP sent successfully!', 'success');
      setOtpSent(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setToast(null);

    try {
      if (mode === 'login') {
        if (!formData.identifier || !formData.password) {
          showToast('Please fill in all required fields');
          setLoading(false);
          return;
        }
        const res = await axios.post(`${API_URL}/login`, {
          identifier: formData.identifier,
          password: formData.password
        });
        showToast('Login successful! Redirecting...', 'success');
        setTimeout(() => onAuthSuccess(res.data.token, res.data.user), 1000);
      } else if (mode === 'register') {
        if (!formData.username || !formData.email || !formData.password) {
          showToast('Please fill in all required fields');
          setLoading(false);
          return;
        }
        const res = await axios.post(`${API_URL}/register`, {
          username: formData.username,
          email: formData.email,
          password: formData.password
        });
        showToast('Registration successful! Welcome to Social Fusion', 'success');
        setTimeout(() => onAuthSuccess(res.data.token, res.data.user), 1000);
      } else if (mode === 'otp_login') {
        if (!formData.target || !formData.otp) {
          showToast('Please enter target and OTP code');
          setLoading(false);
          return;
        }
        const res = await axios.post(`${API_URL}/verify-otp`, {
          target: formData.target,
          otp: formData.otp
        });
        showToast('OTP verified! Access granted.', 'success');
        setTimeout(() => onAuthSuccess(res.data.token, res.data.user), 1000);
      } else if (mode === 'forgot_password') {
        if (!formData.target || !formData.otp || !formData.newPassword) {
          showToast('Please fill in all fields including new password');
          setLoading(false);
          return;
        }
        const res = await axios.post(`${API_URL}/reset-password`, {
          target: formData.target,
          otp: formData.otp,
          newPassword: formData.newPassword
        });
        showToast(res.data.message || 'Password reset successfully! Please sign in.', 'success');
        setTimeout(() => setMode('login'), 1500);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Authentication failed. Please check inputs.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-slate-950 flex items-center justify-center p-4 overflow-hidden text-white font-sans">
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
            className={`fixed top-6 z-50 flex items-center gap-3 px-5 py-3 rounded-xl border shadow-2xl backdrop-blur-xl ${
              toast.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
            }`}
          >
            {toast.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            <span className="text-sm font-medium">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 20 }}
        transition={{ type: 'spring', stiffness: 500, damping: 25 }}
        className="relative z-10 w-full max-w-md bg-slate-900/60 backdrop-blur-2xl border border-white/10 p-8 rounded-3xl shadow-2xl"
      >
        {/* Header */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center p-3 mb-3 rounded-2xl bg-gradient-to-tr from-purple-500/20 to-cyan-500/20 border border-white/10 shadow-inner">
            <Sparkles className="w-8 h-8 text-cyan-400" />
          </div>
          <h1 className="text-3xl font-extrabold bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
            Social Fusion
          </h1>
          <p className="text-slate-400 text-xs mt-1 font-semibold">
            Camera uploads, OTP auth & live presence
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-slate-950/60 p-1.5 rounded-2xl border border-white/5 mb-6 text-xs font-bold relative">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={() => { setMode('login'); setOtpSent(false); setToast(null); }}
            className={`flex-1 py-2 rounded-xl transition-colors relative z-10 ${mode === 'login' ? 'text-white font-extrabold bg-purple-600/40' : 'text-slate-400'}`}
          >
            Sign In
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={() => { setMode('register'); setOtpSent(false); setToast(null); }}
            className={`flex-1 py-2 rounded-xl transition-colors relative z-10 ${mode === 'register' ? 'text-white font-extrabold bg-purple-600/40' : 'text-slate-400'}`}
          >
            Register
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.94 }}
            type="button"
            onClick={() => { setMode('otp_login'); setOtpSent(false); setToast(null); }}
            className={`flex-1 py-2 rounded-xl transition-colors relative z-10 ${mode === 'otp_login' ? 'text-white font-extrabold bg-purple-600/40' : 'text-slate-400'}`}
          >
            OTP Login
          </motion.button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-300 ml-1">Username</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="johndoe"
                  className="w-full bg-slate-950/80 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-semibold"
                />
              </div>
            </div>
          )}

          {mode === 'register' && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-300 ml-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="user@example.com"
                  className="w-full bg-slate-950/80 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-semibold"
                />
              </div>
            </div>
          )}

          {mode === 'login' && (
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-300 ml-1">Email or Username</label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  name="identifier"
                  value={formData.identifier}
                  onChange={handleChange}
                  placeholder="email or username"
                  className="w-full bg-slate-950/80 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-semibold"
                />
              </div>
            </div>
          )}

          {(mode === 'login' || mode === 'register') && (
            <div className="space-y-1">
              <div className="flex justify-between items-center ml-1">
                <label className="text-xs font-bold text-slate-300">Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => { setMode('forgot_password'); setOtpSent(false); }}
                    className="text-[11px] text-cyan-400 hover:underline font-bold"
                  >
                    Forgot?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="w-full bg-slate-950/80 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-semibold"
                />
              </div>
            </div>
          )}

          {(mode === 'otp_login' || mode === 'forgot_password') && (
            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300 ml-1">Email / Phone / Username</label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Smartphone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      name="target"
                      value={formData.target}
                      onChange={handleChange}
                      placeholder="user@example.com"
                      className="w-full bg-slate-950/80 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-semibold"
                    />
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.92 }}
                    type="button"
                    onClick={handleSendOTP}
                    disabled={loading}
                    className="px-3.5 py-2.5 rounded-xl bg-purple-600/30 border border-purple-500/40 text-purple-300 hover:text-white text-xs font-extrabold transition-all whitespace-nowrap"
                  >
                    {otpSent ? 'Resend' : 'Send Code'}
                  </motion.button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300 ml-1">6-Digit Passcode (OTP)</label>
                <div className="relative">
                  <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    name="otp"
                    value={formData.otp}
                    onChange={handleChange}
                    placeholder="123456"
                    maxLength={6}
                    className="w-full bg-slate-950/80 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none tracking-widest font-mono font-bold"
                  />
                </div>
              </div>

              {mode === 'forgot_password' && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 ml-1">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type="password"
                      name="newPassword"
                      value={formData.newPassword}
                      onChange={handleChange}
                      placeholder="••••••••"
                      className="w-full bg-slate-950/80 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-semibold"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 500, damping: 25 }}
            type="submit"
            disabled={loading}
            className="w-full mt-6 py-3 px-4 rounded-xl bg-gradient-to-r from-rose-500 via-purple-600 to-cyan-500 text-white font-extrabold text-sm shadow-lg shadow-purple-500/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : mode === 'login' ? (
              <>
                <LogIn className="w-4 h-4" /> Sign In
              </>
            ) : mode === 'register' ? (
              <>
                <UserPlus className="w-4 h-4" /> Create Account
              </>
            ) : mode === 'otp_login' ? (
              <>
                <KeyRound className="w-4 h-4" /> Verify & Login
              </>
            ) : (
              <>
                <ArrowRight className="w-4 h-4" /> Reset Password
              </>
            )}
          </motion.button>
        </form>
      </motion.div>
    </div>
  );
}
