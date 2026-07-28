import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  ShieldCheck, 
  Lock, 
  Eye, 
  Bell, 
  HelpCircle, 
  Bug, 
  Smartphone, 
  Key, 
  Check, 
  MapPin, 
  Moon, 
  Sun, 
  FileText,
  Send,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';

const API_URL = 'http://localhost:5000/api';

export default function SettingsModal({ isOpen, onClose, user, token, onUpdateUser }) {
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState('privacy');

  // Privacy states
  const [readReceipts, setReadReceipts] = useState(true);
  const [lastSeenVisibility, setLastSeenVisibility] = useState('Everyone');
  const [typingBroadcast, setTypingBroadcast] = useState(true);
  const [locationMode, setLocationMode] = useState(user?.locationUpdateMode || '5min');

  // Security states
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phoneNumber || '');
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');

  // Bug report states
  const [bugTitle, setBugTitle] = useState('');
  const [bugCategory, setBugCategory] = useState('UI/UX');
  const [bugDesc, setBugDesc] = useState('');
  const [bugLoading, setBugLoading] = useState(false);

  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleSavePrivacy = async () => {
    try {
      const res = await axios.put(
        `${API_URL}/auth/profile`,
        { locationUpdateMode: locationMode },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data?.user) {
        onUpdateUser(res.data.user);
      }
      showToast('Privacy & Status settings updated!');
    } catch (err) {
      showToast('Failed to save settings');
    }
  };

  const handleBugSubmit = async (e) => {
    e.preventDefault();
    if (!bugTitle || !bugDesc) {
      showToast('Please fill in title and description');
      return;
    }
    setBugLoading(true);
    try {
      const res = await axios.post(
        `${API_URL}/support/bug-report`,
        { title: bugTitle, category: bugCategory, description: bugDesc },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast(res.data.message || 'Bug report submitted!');
      setBugTitle('');
      setBugDesc('');
    } catch (err) {
      showToast('Failed to submit bug report');
    } finally {
      setBugLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/80 backdrop-blur-md">
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 250 }}
          className="w-full max-w-md h-full bg-slate-900 border-l border-white/10 flex flex-col shadow-2xl text-white"
        >
          {/* Header */}
          <div className="p-6 border-b border-white/10 flex items-center justify-between bg-slate-950/60">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-purple-600/20 border border-purple-500/30">
                <ShieldCheck className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <h3 className="font-extrabold text-base">Settings & Control</h3>
                <p className="text-[11px] text-slate-400">Manage privacy, security & theme</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Toast */}
          {toast && (
            <div className="mx-6 mt-4 p-3 rounded-xl bg-purple-600/20 border border-purple-500/40 text-purple-300 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span>{toast}</span>
            </div>
          )}

          {/* Tab Navigation */}
          <div className="flex bg-slate-950 border-b border-white/10 text-xs font-bold">
            <button
              onClick={() => setActiveTab('privacy')}
              className={`flex-1 py-3 border-b-2 transition-all ${
                activeTab === 'privacy'
                  ? 'border-purple-500 text-purple-400 bg-purple-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Privacy & Status
            </button>
            <button
              onClick={() => setActiveTab('security')}
              className={`flex-1 py-3 border-b-2 transition-all ${
                activeTab === 'security'
                  ? 'border-purple-500 text-purple-400 bg-purple-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Security
            </button>
            <button
              onClick={() => setActiveTab('help')}
              className={`flex-1 py-3 border-b-2 transition-all ${
                activeTab === 'help'
                  ? 'border-purple-500 text-purple-400 bg-purple-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Help & Support
            </button>
          </div>

          {/* Tab Contents */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {activeTab === 'privacy' && (
              <div className="space-y-6">
                {/* Theme Mode Toggle */}
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-white/5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {theme === 'dark' ? <Moon className="w-5 h-5 text-purple-400" /> : <Sun className="w-5 h-5 text-amber-400" />}
                    <div>
                      <h4 className="text-xs font-bold text-white">Appearance Theme</h4>
                      <p className="text-[10px] text-slate-400">Switch between Light and Dark mode</p>
                    </div>
                  </div>
                  <button
                    onClick={toggleTheme}
                    className="px-3 py-1.5 rounded-xl bg-purple-600/30 border border-purple-500/40 text-xs font-bold text-purple-300 hover:text-white"
                  >
                    {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                  </button>
                </div>

                {/* Read Receipts */}
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-white/5 flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-white">Read Receipts (Blue Ticks)</h4>
                    <p className="text-[10px] text-slate-400">Show when you have read messages</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={readReceipts}
                    onChange={(e) => setReadReceipts(e.target.checked)}
                    className="w-4 h-4 accent-purple-500"
                  />
                </div>

                {/* Last Seen Visibility */}
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-white/5 space-y-2">
                  <h4 className="text-xs font-bold text-white">Last Seen Visibility</h4>
                  <div className="grid grid-cols-3 gap-2">
                    {['Everyone', 'Friends', 'Nobody'].map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setLastSeenVisibility(opt)}
                        className={`py-1.5 rounded-xl text-xs font-bold border transition-all ${
                          lastSeenVisibility === opt
                            ? 'bg-purple-600/30 border-purple-500 text-white'
                            : 'bg-slate-900 border-white/5 text-slate-400'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Location Refresh */}
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-white/5 space-y-2">
                  <h4 className="text-xs font-bold text-white">Live Location Tracking Mode</h4>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: '5min', label: '5 min' },
                      { id: '5sec', label: 'Fast 5 sec' },
                      { id: 'off', label: 'Disabled' }
                    ].map((m) => (
                      <button
                        key={m.id}
                        onClick={() => setLocationMode(m.id)}
                        className={`py-1.5 rounded-xl text-xs font-bold border transition-all ${
                          locationMode === m.id
                            ? 'bg-purple-600/30 border-purple-500 text-white'
                            : 'bg-slate-900 border-white/5 text-slate-400'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={handleSavePrivacy}
                  className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 font-bold text-xs shadow-lg shadow-purple-500/25 transition-all"
                >
                  Save Privacy Controls
                </button>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-4">
                {/* Session Card */}
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-white/5 space-y-2">
                  <h4 className="text-xs font-bold text-white flex items-center gap-2">
                    <Key className="w-4 h-4 text-cyan-400" /> Active Session Token
                  </h4>
                  <p className="text-[10px] text-slate-400 break-all font-mono bg-slate-900 p-2 rounded-xl border border-white/5">
                    {token ? `${token.substring(0, 45)}...` : 'No Token'}
                  </p>
                  <p className="text-[10px] text-emerald-400 font-semibold">Status: Authenticated (JWT 7d)</p>
                </div>

                {/* Email / Phone */}
                <div className="space-y-3 p-4 rounded-2xl bg-slate-950/60 border border-white/5">
                  <h4 className="text-xs font-bold text-white">Contact Verification</h4>
                  <div className="space-y-2">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Email Address"
                      className="w-full bg-slate-900 border border-white/10 rounded-xl p-2.5 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="Phone Number"
                      className="w-full bg-slate-900 border border-white/10 rounded-xl p-2.5 text-xs text-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'help' && (
              <form onSubmit={handleBugSubmit} className="space-y-4">
                <div className="p-4 rounded-2xl bg-purple-600/10 border border-purple-500/30 text-xs">
                  <h4 className="font-bold text-purple-300 mb-1">Developer Portal & Bug Reporter</h4>
                  <p className="text-slate-400 text-[11px]">
                    Submitting this form dispatches telemetry directly to the backend AuditLog supervision system.
                  </p>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Category</label>
                  <select
                    value={bugCategory}
                    onChange={(e) => setBugCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 rounded-xl p-2.5 text-xs text-white"
                  >
                    <option value="UI/UX">UI/UX Animation</option>
                    <option value="Socket.io">Socket.io Connection</option>
                    <option value="Cloudflare R2">Cloudflare R2 Media</option>
                    <option value="Auth/OTP">Auth & OTP</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Issue Title</label>
                  <input
                    type="text"
                    value={bugTitle}
                    onChange={(e) => setBugTitle(e.target.value)}
                    placeholder="Short summary..."
                    className="w-full bg-slate-950 border border-white/10 rounded-xl p-2.5 text-xs text-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-300">Description</label>
                  <textarea
                    rows={3}
                    value={bugDesc}
                    onChange={(e) => setBugDesc(e.target.value)}
                    placeholder="Provide details about the issue..."
                    className="w-full bg-slate-950 border border-white/10 rounded-xl p-2.5 text-xs text-white resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={bugLoading}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xs shadow-lg flex items-center justify-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" /> Submit Bug Telemetry
                </button>
              </form>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
