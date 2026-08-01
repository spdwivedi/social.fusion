import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, 
  Activity, 
  Users, 
  Database, 
  MessageSquare, 
  Flame, 
  Film, 
  PhoneCall, 
  MapPin, 
  Lock, 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  Radio, 
  LogOut,
  Search,
  Eye
} from 'lucide-react';
import axios from 'axios';

const API_URL = `${import.meta.env.VITE_API_URL || 'https://api-social-fusion.spdwivedi.me'}/api`;

export default function CreatorDashboard({ currentUser, token, onLogout }) {
  const [activeTab, setActiveTab] = useState('live_users');
  const [directory, setDirectory] = useState([]);
  const [liveSockets, setLiveSockets] = useState([]);
  const [systemLogs, setSystemLogs] = useState({ messages: [], snaps: [], posts: [], auditLogs: [] });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchCreatorData();
    const interval = setInterval(fetchLiveSockets, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchCreatorData = async () => {
    setLoading(true);
    try {
      const [usersRes, logsRes] = await Promise.all([
        axios.get(`${API_URL}/creator/users`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/creator/logs`, { headers: { Authorization: `Bearer ${token}` } })
      ]);
      setDirectory(usersRes.data || []);
      setSystemLogs(logsRes.data || { messages: [], snaps: [], posts: [], auditLogs: [] });
      await fetchLiveSockets();
    } catch (err) {
      console.error('Error fetching creator data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchLiveSockets = async () => {
    try {
      const res = await axios.get(`${API_URL}/creator/live-sockets`);
      setLiveSockets(res.data || []);
    } catch (err) {
      console.error('Error fetching live sockets:', err);
    }
  };

  const filteredDirectory = directory.filter((u) =>
    (u.username || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (u.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (u.role || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen w-full bg-slate-950 text-white font-sans flex flex-col relative overflow-hidden">
      {/* Top Telemetry Header */}
      <header className="h-16 px-6 glass-panel border-b border-purple-500/20 flex items-center justify-between sticky top-0 z-30 backdrop-blur-2xl">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-tr from-fuchsia-600 to-purple-600 shadow-lg shadow-purple-500/30">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-extrabold text-base tracking-tight bg-gradient-to-r from-fuchsia-400 via-purple-300 to-cyan-400 bg-clip-text text-transparent">
              Creator Master Telemetry Console
            </h2>
            <p className="text-[10px] text-purple-400 font-extrabold">FULL SYSTEM OBSERVABILITY ARCHITECTURE</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-extrabold">
            <Radio className="w-3.5 h-3.5 animate-pulse" /> Live Telemetry Synced
          </div>

          <motion.button
            whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: "spring", stiffness: 600, damping: 28 }}
            onClick={fetchCreatorData}
            className="p-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/20"
            title="Refresh Telemetry"
          >
            <RefreshCw className="w-4 h-4" />
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: "spring", stiffness: 600, damping: 28 }}
            onClick={onLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-extrabold"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </motion.button>
        </div>
      </header>

      {/* Main Master Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Telemetry Navigation Sidebar */}
        <aside className="w-64 p-4 border-r border-purple-500/20 glass-panel shrink-0 flex flex-col justify-between">
          <div className="space-y-2">
            <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-purple-400 mb-2">
              Observability Modules
            </p>

            <button
              onClick={() => setActiveTab('live_users')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-extrabold transition-all ${
                activeTab === 'live_users'
                  ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white shadow-lg shadow-purple-500/30'
                  : 'text-slate-300 hover:bg-purple-500/10'
              }`}
            >
              <div className="flex items-center gap-3">
                <Activity className="w-4 h-4 text-emerald-400" />
                <span>Live Active Sockets</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px]">
                {liveSockets.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('directory')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-extrabold transition-all ${
                activeTab === 'directory'
                  ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white shadow-lg shadow-purple-500/30'
                  : 'text-slate-300 hover:bg-purple-500/10'
              }`}
            >
              <div className="flex items-center gap-3">
                <Users className="w-4 h-4 text-cyan-400" />
                <span>User Master Directory</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 text-[10px]">
                {directory.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('logs')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-extrabold transition-all ${
                activeTab === 'logs'
                  ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white shadow-lg shadow-purple-500/30'
                  : 'text-slate-300 hover:bg-purple-500/10'
              }`}
            >
              <Database className="w-4 h-4 text-amber-400" />
              <span>Full System Backups</span>
            </button>
          </div>
        </aside>

        {/* Workspace Display */}
        <main className="flex-1 p-6 overflow-y-auto bg-transparent space-y-6">
          {activeTab === 'live_users' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold flex items-center gap-2">
                  <Activity className="w-5 h-5 text-emerald-400" /> Real-Time Active Socket Connections
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {liveSockets.length === 0 ? (
                  <p className="text-xs text-slate-400 py-8 text-center col-span-full font-bold">No active socket connections right now.</p>
                ) : (
                  liveSockets.map((s, i) => (
                    <div key={i} className="glass-card p-4 rounded-2xl border border-purple-500/20 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-purple-300">User ID: {s.userId}</span>
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                      </div>
                      <p className="text-[11px] font-mono text-slate-400">Socket ID: {s.socketId}</p>
                      <p className="text-[10px] text-emerald-400 font-bold">Connected Active Session</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'directory' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold flex items-center gap-2">
                  <Users className="w-5 h-5 text-cyan-400" /> User Master Credentials & Role Directory
                </h3>

                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search users..."
                    className="w-full bg-slate-900 border border-purple-500/20 rounded-xl py-1.5 pl-9 pr-3 text-xs font-semibold focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="glass-panel rounded-2xl overflow-hidden border border-purple-500/20">
                <table className="w-full text-left text-xs">
                  <thead className="bg-purple-950/40 text-purple-300 font-extrabold uppercase text-[10px]">
                    <tr>
                      <th className="p-3">User</th>
                      <th className="p-3">Role</th>
                      <th className="p-3">Email & Verification</th>
                      <th className="p-3">Phone & Verification</th>
                      <th className="p-3">Password Hash</th>
                      <th className="p-3">2FA</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-500/10 font-semibold">
                    {filteredDirectory.map((u) => (
                      <tr key={u._id} className="hover:bg-purple-500/10 transition-colors">
                        <td className="p-3 flex items-center gap-2.5">
                          <img
                            src={u.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                            alt={u.username}
                            className="w-8 h-8 rounded-full object-cover border border-purple-500/30"
                          />
                          <div>
                            <p className="font-extrabold text-white">{u.username}</p>
                            <p className="text-[10px] text-slate-400">{u.name || u.fullName}</p>
                          </div>
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            u.role === 'creator' ? 'bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30' :
                            u.role === 'admin' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                            'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="p-3">
                          <p>{u.email}</p>
                          <span className="text-[10px] flex items-center gap-1 font-bold text-emerald-400">
                            {u.isEmailVerified ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3 text-slate-500" />}
                            {u.isEmailVerified ? 'Verified' : 'Unverified'}
                          </span>
                        </td>
                        <td className="p-3">
                          <p>{u.phoneNumber || 'N/A'}</p>
                          <span className="text-[10px] flex items-center gap-1 font-bold text-emerald-400">
                            {u.isPhoneVerified ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3 text-slate-500" />}
                            {u.isPhoneVerified ? 'Verified' : 'Unverified'}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-[10px] text-slate-400 truncate max-w-[140px]">
                          {u.passwordHash}
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${u.twoFactorEnabled ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-400'}`}>
                            {u.twoFactorEnabled ? 'Enabled' : 'Off'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'logs' && (
            <div className="space-y-4">
              <h3 className="text-base font-extrabold flex items-center gap-2">
                <Database className="w-5 h-5 text-amber-400" /> Full System Audit Logs & Backups
              </h3>

              <div className="glass-panel p-4 rounded-2xl border border-purple-500/20 space-y-3">
                <h4 className="font-extrabold text-xs text-purple-300">Full Audit Event Trail ({systemLogs.auditLogs?.length || 0})</h4>
                <div className="max-h-96 overflow-y-auto space-y-1.5 font-mono text-[11px]">
                  {(systemLogs.auditLogs || []).map((log, i) => (
                    <div key={i} className="p-2 rounded bg-slate-900/80 border border-purple-500/10 flex justify-between">
                      <span className="text-purple-400 font-bold">[{log.action || log.eventType}]</span>
                      <span className="text-slate-300">{log.userId?.username || 'System'}</span>
                      <span className="text-slate-400">{new Date(log.timestamp).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
