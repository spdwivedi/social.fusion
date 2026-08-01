import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  Shield, 
  Lock, 
  Key, 
  Activity, 
  Server, 
  Database, 
  Cloud, 
  Zap, 
  CheckCircle2, 
  Send, 
  Bell, 
  Eye, 
  HardDrive,
  Mail,
  Smartphone,
  KeyRound,
  Sun,
  Moon
} from 'lucide-react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';
import { useTheme } from '../context/ThemeContext';

const API_URL = `${import.meta.env.VITE_API_URL || 'https://api-social-fusion.spdwivedi.me'}/api`;

export default function SettingsModal({ isOpen, onClose, user, token, onUpdateUser }) {
  const { showToast } = useToast();
  const { theme, toggleTheme } = useTheme();
  const [activeSection, setActiveSection] = useState('privacy');
  const [readReceipts, setReadReceipts] = useState(true);
  const [locationMode, setLocationMode] = useState(user?.locationUpdateMode || '5min');
  const [bugCategory, setBugCategory] = useState('UI Bug');
  const [bugDescription, setBugDescription] = useState('');
  const [submittingBug, setSubmittingBug] = useState(false);

  // System Health state
  const [systemStatus, setSystemStatus] = useState(null);
  const [loadingStatus, setLoadingStatus] = useState(false);

  // Supreme Creator Upgrade state
  const [supremeCount, setSupremeCount] = useState(0);
  const [supremePasscode, setSupremePasscode] = useState('');
  const [upgradingSupreme, setUpgradingSupreme] = useState(false);

  // Contact Method Link & OTP state
  const [contactType, setContactType] = useState('email');
  const [contactValue, setContactValue] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [contactOtpSent, setContactOtpSent] = useState(false);
  const [devOtpCode, setDevOtpCode] = useState('');
  const [loadingContact, setLoadingContact] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchSupremeCount();
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && activeSection === 'status') {
      fetchSystemStatus();
    }
  }, [isOpen, activeSection]);

  const fetchSupremeCount = async () => {
    try {
      const res = await axios.get(`${API_URL}/auth/supreme-count`);
      setSupremeCount(res.data.count || 0);
    } catch (err) {
      console.error('Error fetching supreme count:', err);
    }
  };

  const handleUpgradeSupreme = async (e) => {
    e.preventDefault();
    if (!supremePasscode.trim()) {
      showToast('Please enter the Supreme Creator passcode');
      return;
    }
    setUpgradingSupreme(true);
    try {
      const res = await axios.post(
        `${API_URL}/auth/upgrade-supreme`,
        { passcode: supremePasscode },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast(res.data.message || 'Upgraded to Supreme Creator!', 'success');
      if (res.data.token) {
        localStorage.setItem('sf_token', res.data.token);
      }
      if (onUpdateUser && res.data.user) {
        onUpdateUser(res.data.user);
      }
      setSupremePasscode('');
      fetchSupremeCount();
    } catch (err) {
      showToast(err.response?.data?.message || 'Supreme upgrade failed', 'error');
    } finally {
      setUpgradingSupreme(false);
    }
  };

  const fetchSystemStatus = async () => {
    setLoadingStatus(true);
    try {
      const res = await axios.get(`${API_URL}/system/status`);
      setSystemStatus(res.data);
    } catch (err) {
      console.error('Error fetching system status:', err);
    } finally {
      setLoadingStatus(false);
    }
  };

  const handleUpdateLocationMode = async (mode) => {
    setLocationMode(mode);
    try {
      const res = await axios.put(
        `${API_URL}/auth/profile`,
        { locationUpdateMode: mode },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (onUpdateUser && res.data.user) {
        onUpdateUser(res.data.user);
      }
      showToast(`Location mode updated to ${mode}`);
    } catch (err) {
      showToast('Failed to update location mode', 'error');
    }
  };

  const handleRequestContactOTP = async (e) => {
    e.preventDefault();
    if (!contactValue.trim()) {
      showToast(`Please enter a valid ${contactType === 'email' ? 'email' : 'phone number'}`);
      return;
    }
    setLoadingContact(true);
    try {
      const baseApi = API_URL.replace(/\/auth$/, '');
      const res = await axios.post(
        `${baseApi}/users/link-contact/request`,
        { type: contactType, value: contactValue },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const receivedDevOtp = res.data.devOTP || '';
      setDevOtpCode(receivedDevOtp);
      if (receivedDevOtp) setOtpCode(receivedDevOtp);
      setContactOtpSent(true);
      showToast(res.data.message || `OTP sent to ${contactValue}`, 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to request verification OTP', 'error');
    } finally {
      setLoadingContact(false);
    }
  };

  const handleConfirmContactOTP = async (e) => {
    e.preventDefault();
    if (!otpCode.trim()) {
      showToast('Please enter the 6-digit OTP code');
      return;
    }
    setLoadingContact(true);
    try {
      const baseApi = API_URL.replace(/\/auth$/, '');
      const res = await axios.post(
        `${baseApi}/users/link-contact/verify`,
        { type: contactType, value: contactValue, otp: otpCode },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast(res.data.message || 'Contact method verified and linked!', 'success');
      if (onUpdateUser && res.data.user) {
        onUpdateUser(res.data.user);
      }
      setContactOtpSent(false);
      setContactValue('');
      setOtpCode('');
      setDevOtpCode('');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to verify contact OTP', 'error');
    } finally {
      setLoadingContact(false);
    }
  };

  const handleSubmitBug = async (e) => {
    e.preventDefault();
    if (!bugDescription.trim()) return;

    setSubmittingBug(true);
    try {
      const res = await axios.post(
        `${API_URL}/support/bug-report`,
        { category: bugCategory, description: bugDescription },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast(res.data.message || 'Report submitted! Thank you.');
      setBugDescription('');
    } catch (err) {
      showToast('Failed to submit report', 'error');
    } finally {
      setSubmittingBug(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          transition={{ type: 'spring', stiffness: 500, damping: 25 }}
          className="relative w-full max-w-2xl glass-panel rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[580px]"
        >
          {/* Header */}
          <div className="p-5 border-b border-purple-500/20 flex items-center justify-between glass-panel">
            <div className="flex items-center gap-3">
              <Shield className="w-6 h-6 text-purple-400" />
              <h3 className="font-extrabold text-lg">System Settings & Contact Verification</h3>
            </div>
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-purple-500/20 text-slate-400 hover:text-white transition-all"
            >
              <X className="w-5 h-5" />
            </motion.button>
          </div>

          <div className="flex-1 flex overflow-hidden">
            {/* Sidebar Navigation */}
            <div className="w-52 border-r border-purple-500/20 p-3 space-y-1 text-xs font-bold glass-panel">
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => setActiveSection('privacy')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all ${
                  activeSection === 'privacy'
                    ? 'bg-purple-600/30 text-purple-300 border border-purple-500/40 font-extrabold shadow-md'
                    : 'text-slate-400 hover:bg-purple-500/10'
                }`}
              >
                <Lock className="w-4 h-4" /> Privacy Controls
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => setActiveSection('contact')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all ${
                  activeSection === 'contact'
                    ? 'bg-purple-600/30 text-purple-300 border border-purple-500/40 font-extrabold shadow-md'
                    : 'text-slate-400 hover:bg-purple-500/10'
                }`}
              >
                <Mail className="w-4 h-4" /> Link & Verify Contact
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => setActiveSection('session')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all ${
                  activeSection === 'session'
                    ? 'bg-purple-600/30 text-purple-300 border border-purple-500/40 font-extrabold shadow-md'
                    : 'text-slate-400 hover:bg-purple-500/10'
                }`}
              >
                <Key className="w-4 h-4" /> Active JWT Session
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => setActiveSection('status')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all ${
                  activeSection === 'status'
                    ? 'bg-purple-600/30 text-purple-300 border border-purple-500/40 font-extrabold shadow-md'
                    : 'text-slate-400 hover:bg-purple-500/10'
                }`}
              >
                <Activity className="w-4 h-4" /> Server & Status
              </motion.button>

              {user?.role === 'creator' && user?.role !== 'supreme_creator' && supremeCount < 2 && (
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={() => setActiveSection('supreme')}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all ${
                    activeSection === 'supreme'
                      ? 'bg-amber-500/30 text-amber-300 border border-amber-500/50 font-extrabold shadow-md'
                      : 'text-amber-400/80 hover:bg-amber-500/10'
                  }`}
                >
                  <Zap className="w-4 h-4 text-amber-400 animate-pulse" /> Supreme Upgrade
                </motion.button>
              )}

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.94 }}
                onClick={() => setActiveSection('bug')}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all ${
                  activeSection === 'bug'
                    ? 'bg-purple-600/30 text-purple-300 border border-purple-500/40 font-extrabold shadow-md'
                    : 'text-slate-400 hover:bg-purple-500/10'
                }`}
              >
                <Send className="w-4 h-4" /> Telemetry & Bug
              </motion.button>
            </div>

            {/* Main Content Area */}
            <div className="flex-1 p-6 overflow-y-auto space-y-6">
              {activeSection === 'supreme' && (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Zap className="w-6 h-6 text-amber-400 animate-bounce" />
                    <div>
                      <h4 className="font-extrabold text-sm text-amber-400 uppercase tracking-wider">
                        Supreme Creator Upgrade
                      </h4>
                      <p className="text-[11px] text-slate-400 font-semibold">
                        Gain full account immunity and master multi-cloud telemetry controls ({supremeCount}/2 active)
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleUpgradeSupreme} className="p-4 glass-card rounded-2xl border border-amber-500/30 space-y-3">
                    <label className="block text-xs font-bold text-slate-700 light:text-slate-700 dark:text-slate-300">
                      Supreme Creator Passcode Upgrade
                    </label>
                    <input
                      type="password"
                      value={supremePasscode}
                      onChange={(e) => setSupremePasscode(e.target.value)}
                      placeholder="Enter Secret Passcode..."
                      className="w-full border rounded-xl py-2 px-3 text-xs font-mono font-bold bg-slate-50 light:bg-slate-50 dark:bg-slate-950/60 text-slate-900 dark:text-white border-slate-300 dark:border-slate-700 focus:outline-none focus:border-amber-400 transition-all"
                    />
                    <motion.button
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.94 }}
                      type="submit"
                      disabled={upgradingSupreme}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 font-extrabold text-xs shadow-lg shadow-amber-500/20"
                    >
                      {upgradingSupreme ? 'Verifying Immunity Passcode...' : '⚡ Unlock Supreme Immunity'}
                    </motion.button>
                  </form>
                </div>
              )}
              {activeSection === 'privacy' && (
                <div className="space-y-4">
                  <h4 className="font-extrabold text-sm text-purple-400 uppercase tracking-wider">
                    Privacy Controls & Appearance
                  </h4>

                  {/* Theme Toggle Option */}
                  <div className="flex items-center justify-between p-4 glass-card rounded-2xl">
                    <div>
                      <p className="font-extrabold text-xs">Appearance Theme</p>
                      <p className="text-[11px] text-slate-400 font-semibold">Switch between Dark Obsidian and Light Prism themes</p>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={toggleTheme}
                      className="px-3.5 py-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-300 border border-purple-500/20 text-xs font-extrabold flex items-center gap-2"
                    >
                      {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-purple-600" />}
                      <span>{theme === 'dark' ? '🌙 Dark Mode' : '☀️ Light Mode'}</span>
                    </motion.button>
                  </div>

                  {/* Read Receipts */}
                  <div className="flex items-center justify-between p-4 glass-card rounded-2xl">
                    <div>
                      <p className="font-extrabold text-xs">Read Receipts</p>
                      <p className="text-[11px] text-slate-400 font-semibold">Allow friends to see when you view messages</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={readReceipts}
                      onChange={(e) => setReadReceipts(e.target.checked)}
                      className="w-4 h-4 accent-purple-500"
                    />
                  </div>

                  {/* Geolocation Update Mode */}
                  <div className="space-y-2 p-4 glass-card rounded-2xl">
                    <p className="font-extrabold text-xs">Map Geolocation Sync Interval</p>
                    <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                      {['5min', '5sec', 'off'].map((mode) => (
                        <motion.button
                          key={mode}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.92 }}
                          onClick={() => handleUpdateLocationMode(mode)}
                          className={`py-2 rounded-xl font-extrabold transition-all border ${
                            locationMode === mode
                              ? 'bg-purple-600/40 border-purple-500 text-white shadow-lg'
                              : 'border-slate-300 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:bg-purple-500/10'
                          }`}
                        >
                          {mode === '5min' ? 'Every 5 Min' : mode === '5sec' ? 'Every 5 Sec' : 'Ghost / Off'}
                        </motion.button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* STAGE 3: Link & Verify Contact Method */}
              {activeSection === 'contact' && (
                <div className="space-y-4">
                  <h4 className="font-extrabold text-sm text-purple-400 uppercase tracking-wider">
                    Link & Verify Contact Method
                  </h4>

                  <div className="p-4 glass-card rounded-2xl space-y-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setContactType('email')}
                        className={`flex-1 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
                          contactType === 'email' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-900/50'
                        }`}
                      >
                        <Mail className="w-4 h-4" /> Email Verification
                      </button>
                      <button
                        type="button"
                        onClick={() => setContactType('phone')}
                        className={`flex-1 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 transition-all ${
                          contactType === 'phone' ? 'bg-purple-600 text-white shadow-md' : 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-900/50'
                        }`}
                      >
                        <Smartphone className="w-4 h-4" /> Phone Verification
                      </button>
                    </div>

                    {!contactOtpSent ? (
                      <form onSubmit={handleRequestContactOTP} className="space-y-3 pt-2">
                        <label className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                          {contactType === 'email' ? 'New Email Address' : 'New Phone Number (+1...)'}
                        </label>
                        <input
                          type={contactType === 'email' ? 'email' : 'text'}
                          value={contactValue}
                          onChange={(e) => setContactValue(e.target.value)}
                          placeholder={contactType === 'email' ? 'newemail@example.com' : '+1234567890'}
                          className="w-full bg-slate-50 dark:bg-slate-950/80 border border-slate-300 dark:border-white/10 rounded-xl py-2.5 px-4 text-xs text-slate-900 dark:text-white focus:border-purple-500 focus:outline-none font-semibold transition-all"
                        />
                        <motion.button
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.94 }}
                          type="submit"
                          disabled={loadingContact}
                          className="w-full py-2.5 bg-gradient-to-r from-purple-600 to-cyan-500 text-white font-extrabold text-xs rounded-xl shadow-md"
                        >
                          {loadingContact ? 'Sending OTP...' : 'Send Verification OTP Code'}
                        </motion.button>
                      </form>
                    ) : (
                      <form onSubmit={handleConfirmContactOTP} className="space-y-3 pt-2">
                        <div className="text-center">
                          <p className="text-xs text-slate-400">OTP Sent to <strong className="text-cyan-400">{contactValue}</strong></p>
                          {devOtpCode && (
                            <p className="text-[11px] font-extrabold text-cyan-300 mt-1">
                              Dev OTP Code: <span className="text-white font-mono tracking-widest text-xs">{devOtpCode}</span>
                            </p>
                          )}
                        </div>

                        <input
                          type="text"
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          placeholder="123456"
                          maxLength={6}
                          className="w-full bg-slate-50 dark:bg-slate-950/80 border border-purple-500/30 rounded-xl py-2.5 px-4 text-center font-mono font-bold tracking-widest text-sm text-slate-900 dark:text-white focus:border-cyan-500 focus:outline-none transition-all"
                        />

                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setContactOtpSent(false)}
                            className="flex-1 py-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-white/10 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
                          >
                            Cancel
                          </button>
                          <motion.button
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.94 }}
                            type="submit"
                            disabled={loadingContact}
                            className="flex-1 py-2 bg-gradient-to-r from-emerald-500 to-cyan-500 text-white font-extrabold text-xs rounded-xl shadow-md"
                          >
                            {loadingContact ? 'Verifying...' : 'Confirm 6-Digit OTP'}
                          </motion.button>
                        </div>
                      </form>
                    )}
                  </div>
                </div>
              )}

              {activeSection === 'session' && (
                <div className="space-y-4">
                  <h4 className="font-extrabold text-sm text-purple-400 uppercase tracking-wider">
                    Active JWT Session Details
                  </h4>
                  <div className="p-4 glass-card rounded-2xl space-y-2 text-xs font-semibold">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Authenticated User:</span>
                      <span className="font-extrabold text-white">{user?.username}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Account Role:</span>
                      <span className="font-extrabold text-emerald-400 capitalize">{user?.role || 'User'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Token Issuer:</span>
                      <span className="font-mono text-purple-300">Social Fusion Auth Engine</span>
                    </div>
                    <div className="pt-2 border-t border-white/5 text-[10px] font-mono text-slate-500 break-all">
                      JWT Signature: {token ? token.substring(0, 40) + '...' : 'None'}
                    </div>
                  </div>
                </div>
              )}

              {activeSection === 'status' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-extrabold text-sm text-purple-400 uppercase tracking-wider">
                      Server & Cloud Infrastructure Status
                    </h4>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={fetchSystemStatus}
                      className="text-[10px] text-purple-400 hover:text-purple-300 font-extrabold"
                    >
                      Refresh
                    </motion.button>
                  </div>

                  {loadingStatus ? (
                    <p className="text-xs text-slate-400 py-6 text-center font-bold">Checking telemetry metrics...</p>
                  ) : systemStatus ? (
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-4 glass-card rounded-2xl flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Server className="w-5 h-5 text-cyan-400" />
                          <div>
                            <p className="text-xs font-extrabold text-white">Express Backend</p>
                            <p className="text-[10px] text-slate-400 font-semibold">{systemStatus.server}</p>
                          </div>
                        </div>
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      </div>

                      <div className="p-4 glass-card rounded-2xl flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Database className="w-5 h-5 text-emerald-400" />
                          <div>
                            <p className="text-xs font-extrabold text-white">MongoDB Atlas</p>
                            <p className="text-[10px] text-slate-400 font-semibold">{systemStatus.mongoStatus}</p>
                          </div>
                        </div>
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      </div>

                      <div className="p-4 glass-card rounded-2xl flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Cloud className="w-5 h-5 text-purple-400" />
                          <div>
                            <p className="text-xs font-extrabold text-white">Cloudflare R2</p>
                            <p className="text-[10px] text-slate-400 font-semibold">{systemStatus.r2Status}</p>
                          </div>
                        </div>
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      </div>

                      <div className="p-4 glass-card rounded-2xl flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Zap className="w-5 h-5 text-amber-400" />
                          <div>
                            <p className="text-xs font-extrabold text-white">Socket Ping Latency</p>
                            <p className="text-[10px] text-amber-400 font-extrabold">{systemStatus.ping}</p>
                          </div>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">{systemStatus.uptime}</span>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}

              {activeSection === 'bug' && (
                <form onSubmit={handleSubmitBug} className="space-y-4">
                  <h4 className="font-extrabold text-sm text-purple-400 uppercase tracking-wider">
                    Report Bug or Telemetry Issue
                  </h4>

                  <div className="space-y-1">
                    <label className="text-xs font-extrabold text-slate-300">Issue Category</label>
                    <select
                      value={bugCategory}
                      onChange={(e) => setBugCategory(e.target.value)}
                      className="w-full border border-purple-500/20 rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-purple-500"
                    >
                      <option value="UI Bug">UI & Visual Bug</option>
                      <option value="Chat Error">Chat & Ephemeral Snap Issue</option>
                      <option value="Map Error">Live Map / Geolocation Bug</option>
                      <option value="WebRTC Error">WebRTC Call Audio/Video Error</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-extrabold text-slate-300">Detailed Description</label>
                    <textarea
                      rows={4}
                      value={bugDescription}
                      onChange={(e) => setBugDescription(e.target.value)}
                      placeholder="Describe what went wrong..."
                      className="w-full border border-purple-500/20 rounded-xl p-3 text-xs font-semibold placeholder-slate-500 focus:outline-none focus:border-purple-500 resize-none"
                    />
                  </div>

                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.94 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                    type="submit"
                    disabled={submittingBug}
                    className="w-full py-2.5 bg-gradient-to-r from-rose-500 via-purple-600 to-cyan-500 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-purple-500/25 disabled:opacity-50"
                  >
                    {submittingBug ? 'Submitting...' : 'Submit Issue to Telemetry'}
                  </motion.button>
                </form>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
