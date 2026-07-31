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
  Info
} from 'lucide-react';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api/auth';

export default function Auth({ onAuthSuccess }) {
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

  const [twoFactorData, setTwoFactorData] = useState(null); // { userId, target }
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSendOTP = async () => {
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

      if (otpChannel === 'phone') {
        showToast("Dev Mode Active: Check server console for 6-digit OTP code.", 'info');
      } else {
        showToast(res.data.message || 'OTP sent successfully!', 'success');
      }
      setOtpSent(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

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
      showToast(err.response?.data?.message || '2FA Verification failed');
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
          showToast('Please fill in all required credentials');
          setLoading(false);
          return;
        }
        const res = await axios.post(`${API_URL}/login`, {
          identifier: formData.identifier,
          password: formData.password
        });

        if (res.data.requires2FA) {
          setTwoFactorData({ userId: res.data.userId, target: res.data.target });
          if (res.data.target && !res.data.target.includes('@')) {
            showToast("Dev Mode Active: Check server console for 6-digit OTP code.", 'info');
          } else {
            showToast(res.data.message, 'success');
          }
          setLoading(false);
          return;
        }

        showToast('Login successful! Redirecting...', 'success');
        setTimeout(() => onAuthSuccess(res.data.token, res.data.user), 800);
      } else if (mode === 'register') {
        if (!formData.username || !formData.email || !formData.password) {
          showToast('Please fill in all required fields');
          setLoading(false);
          return;
        }
        const res = await axios.post(`${API_URL}/register`, {
          name: formData.name || formData.username,
          username: formData.username,
          email: formData.email,
          password: formData.password,
          phoneNumber: formData.phoneNumber,
          role: selectedRole,
          devSecretPasscode: formData.devSecretPasscode
        });
        showToast(`Registration successful as ${selectedRole.toUpperCase()}! Welcome`, 'success');
        setTimeout(() => onAuthSuccess(res.data.token, res.data.user), 800);
      } else if (mode === 'forgot_password') {
        if (!formData.target || !formData.otp || !formData.newPassword) {
          showToast('Please fill in target, OTP, and new password');
          setLoading(false);
          return;
        }
        const res = await axios.post(`${API_URL}/forgot-password/verify`, {
          target: formData.target,
          otp: formData.otp,
          newPassword: formData.newPassword
        });
        showToast(res.data.message || 'Password reset successfully!', 'success');
        setTimeout(() => setMode('login'), 1200);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Authentication failed');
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
    <div className="relative min-h-screen w-full bg-slate-950 flex flex-col items-center justify-center p-4 overflow-hidden text-white font-sans">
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
        <p className="text-slate-400 text-xs mt-1 font-semibold">
          Hybrid OTP Engine & Zero-Cost Phone Verification
        </p>
      </div>

      {/* Side-by-Side Auth Portals Grid */}
      <div className="w-full max-w-5xl relative z-10 space-y-6">
        {portalCards.length > 1 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {portalCards.map((card) => {
              const Icon = card.icon;
              const isSelected = selectedRole === card.role;
              return (
                <motion.div
                  key={card.role}
                  whileHover={{ scale: 1.03, filter: "brightness(1.15)" }}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setSelectedRole(card.role)}
                  className={`cursor-pointer p-4 rounded-3xl border transition-all glass-panel flex flex-col justify-between ${
                    isSelected
                      ? 'border-purple-400 shadow-[0_0_30px_rgba(168,85,247,0.35)] bg-purple-950/40'
                      : 'border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-2xl bg-gradient-to-br ${card.color} shadow-lg`}>
                      <Icon className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-sm text-white">{card.title}</h3>
                      <p className="text-[10px] text-slate-400 font-semibold">{card.subtitle}</p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Main Auth Form Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="w-full max-w-md mx-auto glass-panel p-8 rounded-3xl border border-purple-500/20 shadow-2xl"
        >
          {/* 2FA Prompt Modal View */}
          {twoFactorData ? (
            <form onSubmit={handleVerify2FA} className="space-y-4">
              <div className="text-center space-y-2">
                <KeyRound className="w-10 h-10 text-cyan-400 mx-auto animate-bounce" />
                <h3 className="font-extrabold text-lg">Two-Factor Verification Required</h3>
                <p className="text-xs text-slate-400">An OTP code has been issued to <span className="text-cyan-400 font-bold">{twoFactorData.target}</span></p>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-300 ml-1">6-Digit 2FA OTP Code</label>
                <input
                  type="text"
                  name="otp"
                  value={formData.otp}
                  onChange={handleChange}
                  placeholder="123456"
                  maxLength={6}
                  className="w-full bg-slate-950/80 border border-purple-500/30 rounded-xl py-3 text-center text-lg font-mono font-bold tracking-widest text-white focus:border-cyan-500 focus:outline-none"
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
            </form>
          ) : (
            <>
              {/* Form Mode Switcher */}
              <div className="flex bg-slate-950/60 p-1.5 rounded-2xl border border-white/5 mb-6 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className={`flex-1 py-2 rounded-xl transition-all ${mode === 'login' ? 'bg-purple-600 text-white font-extrabold shadow-md' : 'text-slate-400'}`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className={`flex-1 py-2 rounded-xl transition-all ${mode === 'register' ? 'bg-purple-600 text-white font-extrabold shadow-md' : 'text-slate-400'}`}
                >
                  Register ({selectedRole.toUpperCase()})
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === 'register' && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 ml-1">Full Name</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Alex Vance"
                      className="w-full bg-slate-950/80 border border-white/10 rounded-xl py-2.5 px-4 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-semibold"
                    />
                  </div>
                )}

                {mode === 'register' && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 ml-1">Username</label>
                    <input
                      type="text"
                      name="username"
                      value={formData.username}
                      onChange={handleChange}
                      placeholder="alexvance"
                      className="w-full bg-slate-950/80 border border-white/10 rounded-xl py-2.5 px-4 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-semibold"
                    />
                  </div>
                )}

                {mode === 'register' && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 ml-1">Email Address</label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="alex@example.com"
                      className="w-full bg-slate-950/80 border border-white/10 rounded-xl py-2.5 px-4 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-semibold"
                    />
                  </div>
                )}

                {mode === 'register' && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 ml-1">Phone Number (Optional)</label>
                    <input
                      type="text"
                      name="phoneNumber"
                      value={formData.phoneNumber}
                      onChange={handleChange}
                      placeholder="+1234567890"
                      className="w-full bg-slate-950/80 border border-white/10 rounded-xl py-2.5 px-4 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-semibold"
                    />
                  </div>
                )}

                {mode === 'login' && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300 ml-1">Email, Username, or Phone</label>
                    <input
                      type="text"
                      name="identifier"
                      value={formData.identifier}
                      onChange={handleChange}
                      placeholder="username, email or phone"
                      className="w-full bg-slate-950/80 border border-white/10 rounded-xl py-2.5 px-4 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-semibold"
                    />
                  </div>
                )}

                {(mode === 'login' || mode === 'register') && (
                  <div className="space-y-1">
                    <div className="flex justify-between items-center ml-1">
                      <label className="text-xs font-bold text-slate-300">Password</label>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => setMode('forgot_password')}
                          className="text-[11px] text-cyan-400 hover:underline font-bold"
                        >
                          Forgot Password?
                        </button>
                      )}
                    </div>
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="••••••••"
                      className="w-full bg-slate-950/80 border border-white/10 rounded-xl py-2.5 px-4 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none font-semibold"
                    />
                  </div>
                )}

                {mode === 'forgot_password' && (
                  <div className="space-y-3">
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
                          onClick={handleSendOTP}
                          disabled={loading}
                          className="px-3.5 py-2 rounded-xl bg-purple-600 text-white font-extrabold text-xs"
                        >
                          {otpSent ? 'Resend' : 'Send Code'}
                        </button>
                      </div>
                    </div>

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
                  </div>
                )}

                <motion.button
                  whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
                  whileTap={{ scale: 0.92 }}
                  transition={{ type: "spring", stiffness: 600, damping: 28 }}
                  type="submit"
                  disabled={loading}
                  className="w-full mt-4 py-3 rounded-xl bg-gradient-to-r from-rose-500 via-purple-600 to-cyan-500 text-white font-extrabold text-xs shadow-lg shadow-purple-500/25"
                >
                  {loading ? 'Processing...' : mode === 'login' ? 'Sign In' : mode === 'register' ? `Register as ${selectedRole.toUpperCase()}` : 'Reset Password'}
                </motion.button>
              </form>
            </>
          )}
        </motion.div>
      </div>
    </div>
  );
}
