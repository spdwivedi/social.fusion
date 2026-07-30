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
  HardDrive 
} from 'lucide-react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';

const API_URL = 'http://localhost:5000/api';

export default function SettingsModal({ isOpen, onClose, user, token, onUpdateUser }) {
  const { showToast } = useToast();
  const [activeSection, setActiveSection] = useState('privacy');
  const [readReceipts, setReadReceipts] = useState(true);
  const [locationMode, setLocationMode] = useState(user?.locationUpdateMode || '5min');
  const [bugCategory, setBugCategory] = useState('UI Bug');
  const [bugDescription, setBugDescription] = useState('');
  const [submittingBug, setSubmittingBug] = useState(false);

  // System Health state
  const [systemStatus, setSystemStatus] = useState(null);
  const [loadingStatus, setLoadingStatus] = useState(false);

  useEffect(() => {
    if (isOpen && activeSection === 'status') {
      fetchSystemStatus();
    }
  }, [isOpen, activeSection]);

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
          className="relative w-full max-w-2xl glass-panel rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[560px]"
        >
          {/* Header */}
          <div className="p-5 border-b border-purple-500/20 flex items-center justify-between glass-panel">
            <div className="flex items-center gap-3">
              <Shield className="w-6 h-6 text-purple-400" />
              <h3 className="font-extrabold text-lg">System Settings & Telemetry</h3>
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
            <div className="w-48 border-r border-purple-500/20 p-3 space-y-1 text-xs font-bold glass-panel">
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
              {activeSection === 'privacy' && (
                <div className="space-y-4">
                  <h4 className="font-extrabold text-sm text-purple-400 uppercase tracking-wider">
                    Privacy Controls
                  </h4>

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
                              : 'border-white/10 text-slate-400 hover:bg-purple-500/10'
                          }`}
                        >
                          {mode === '5min' ? 'Every 5 Min' : mode === '5sec' ? 'Every 5 Sec' : 'Ghost / Off'}
                        </motion.button>
                      ))}
                    </div>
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
