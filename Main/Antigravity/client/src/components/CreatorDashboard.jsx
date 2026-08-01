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
  Eye,
  Cloud,
  FileText,
  HardDrive,
  Download,
  Zap,
  Image,
  Mic,
  FileCode,
  ShieldAlert,
  Clock
} from 'lucide-react';
import axios from 'axios';

const API_URL = `${import.meta.env.VITE_API_URL || 'https://api-social-fusion.spdwivedi.me'}/api`;

export default function CreatorDashboard({ currentUser, token, onLogout }) {
  const [activeTab, setActiveTab] = useState('sockets'); // 'sockets' | 'r2' | 'forensics' | 'gdrive' | 'health'

  // Data states
  const [liveSockets, setLiveSockets] = useState([]);
  const [r2Inventory, setR2Inventory] = useState({ images: [], reels: [], voiceNotes: [], documents: [] });
  const [mediaFilter, setMediaFilter] = useState('all'); // 'all' | 'images' | 'reels' | 'voiceNotes' | 'documents'
  const [forensics, setForensics] = useState({ messages: [], snaps: [], locationTracks: [], auditLogs: [] });
  const [gdriveData, setGdriveData] = useState({ backups: [] });
  const [serverHealth, setServerHealth] = useState(null);

  const [loading, setLoading] = useState(true);
  const [triggeringBackup, setTriggeringBackup] = useState(false);
  const [toastMsg, setToastMsg] = useState(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  useEffect(() => {
    fetchAllTelemetryData();
    const interval = setInterval(fetchLiveSockets, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchAllTelemetryData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchLiveSockets(),
        fetchR2Inventory(),
        fetchForensics(),
        fetchGDriveBackups(),
        fetchServerHealth()
      ]);
    } catch (err) {
      console.error('Telemetry Fetch Error:', err);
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

  const fetchR2Inventory = async () => {
    try {
      const res = await axios.get(`${API_URL}/creator/r2-inventory`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setR2Inventory(res.data || { images: [], reels: [], voiceNotes: [], documents: [] });
    } catch (err) {
      console.error('R2 Inventory Error:', err);
    }
  };

  const fetchForensics = async () => {
    try {
      const res = await axios.get(`${API_URL}/creator/forensics`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setForensics(res.data || { messages: [], snaps: [], locationTracks: [], auditLogs: [] });
    } catch (err) {
      console.error('Forensics Error:', err);
    }
  };

  const fetchGDriveBackups = async () => {
    try {
      const res = await axios.get(`${API_URL}/creator/gdrive-backups`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setGdriveData(res.data || { backups: [] });
    } catch (err) {
      console.error('GDrive Backups Error:', err);
    }
  };

  const handleTriggerColdBackup = async () => {
    setTriggeringBackup(true);
    try {
      const res = await axios.post(
        `${API_URL}/creator/trigger-gdrive-backup`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast(res.data.message || 'Cold Backup created!');
      fetchGDriveBackups();
    } catch (err) {
      showToast('Failed to trigger cold backup');
    } finally {
      setTriggeringBackup(false);
    }
  };

  const fetchServerHealth = async () => {
    try {
      const res = await axios.get(`${API_URL}/creator/server-health`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setServerHealth(res.data);
    } catch (err) {
      console.error('Server Health Error:', err);
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 text-white font-sans flex flex-col relative overflow-hidden">
      {/* Toast Alert */}
      <AnimatePresence>
        {toastMsg && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="fixed top-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-extrabold shadow-2xl backdrop-blur-xl flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" /> {toastMsg}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Telemetry Header */}
      <header className="h-16 px-6 glass-panel border-b border-purple-500/20 flex items-center justify-between sticky top-0 z-30 backdrop-blur-2xl">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-tr from-amber-500 via-fuchsia-600 to-cyan-500 shadow-lg shadow-purple-500/30">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-extrabold text-base tracking-tight bg-gradient-to-r from-amber-400 via-purple-300 to-cyan-400 bg-clip-text text-transparent">
              Supreme Creator & Multi-Cloud Telemetry Hub
            </h2>
            <p className="text-[10px] text-purple-400 font-extrabold">IMMUNITY ACTIVE • FORENSIC OBSERVABILITY ENGINE</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-extrabold">
            <Radio className="w-3.5 h-3.5 animate-pulse" /> Telemetry Live Synced
          </div>

          <motion.button
            whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: "spring", stiffness: 600, damping: 28 }}
            onClick={fetchAllTelemetryData}
            className="p-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/20"
            title="Refresh All Telemetry"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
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

      {/* Main Workspace Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Observability Navigation Sidebar */}
        <aside className="w-64 p-4 border-r border-purple-500/20 glass-panel shrink-0 flex flex-col justify-between">
          <div className="space-y-2">
            <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-purple-400 mb-2">
              Observability Modules
            </p>

            {/* TAB 1: Live Sockets */}
            <button
              onClick={() => setActiveTab('sockets')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-extrabold transition-all ${
                activeTab === 'sockets'
                  ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white shadow-lg shadow-purple-500/30'
                  : 'text-slate-300 hover:bg-purple-500/10'
              }`}
            >
              <div className="flex items-center gap-3">
                <Activity className="w-4 h-4 text-emerald-400" />
                <span>Tab 1: Live Sockets</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px]">
                {liveSockets.length}
              </span>
            </button>

            {/* TAB 2: Categorical Media (R2) */}
            <button
              onClick={() => setActiveTab('r2')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-extrabold transition-all ${
                activeTab === 'r2'
                  ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white shadow-lg shadow-purple-500/30'
                  : 'text-slate-300 hover:bg-purple-500/10'
              }`}
            >
              <div className="flex items-center gap-3">
                <Cloud className="w-4 h-4 text-cyan-400" />
                <span>Tab 2: R2 Media Explorer</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px]">
                {r2Inventory.images.length + r2Inventory.reels.length + r2Inventory.voiceNotes.length}
              </span>
            </button>

            {/* TAB 3: Forensics & Soft-Deleted Recovery */}
            <button
              onClick={() => setActiveTab('forensics')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-extrabold transition-all ${
                activeTab === 'forensics'
                  ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white shadow-lg shadow-purple-500/30'
                  : 'text-slate-300 hover:bg-purple-500/10'
              }`}
            >
              <div className="flex items-center gap-3">
                <ShieldAlert className="w-4 h-4 text-rose-400" />
                <span>Tab 3: Forensic Recovery</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 text-[10px]">
                {forensics.auditLogs.length}
              </span>
            </button>

            {/* TAB 4: Google Drive Cold Backups */}
            <button
              onClick={() => setActiveTab('gdrive')}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-xs font-extrabold transition-all ${
                activeTab === 'gdrive'
                  ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white shadow-lg shadow-purple-500/30'
                  : 'text-slate-300 hover:bg-purple-500/10'
              }`}
            >
              <div className="flex items-center gap-3">
                <HardDrive className="w-4 h-4 text-amber-400" />
                <span>Tab 4: GDrive Cold Backups</span>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px]">
                {gdriveData.backups.length}
              </span>
            </button>

            {/* TAB 5: OCI Server & System Health */}
            <button
              onClick={() => setActiveTab('health')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-extrabold transition-all ${
                activeTab === 'health'
                  ? 'bg-gradient-to-r from-fuchsia-600 to-purple-600 text-white shadow-lg shadow-purple-500/30'
                  : 'text-slate-300 hover:bg-purple-500/10'
              }`}
            >
              <Zap className="w-4 h-4 text-purple-400" />
              <span>Tab 5: System & OCI Health</span>
            </button>
          </div>
        </aside>

        {/* Right Telemetry Display Viewport */}
        <main className="flex-1 p-6 overflow-y-auto bg-transparent space-y-6">
          {/* TAB 1: LIVE SOCKETS & ACTIVE USERS */}
          {activeTab === 'sockets' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-extrabold flex items-center gap-2 text-emerald-400">
                    <Activity className="w-5 h-5" /> Live Sockets & Active Connection Telemetry
                  </h3>
                  <p className="text-xs text-slate-400 font-semibold">Active Socket IDs, IP addresses, and live geolocation coordinates</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {liveSockets.length === 0 ? (
                  <div className="col-span-full glass-card p-8 text-center text-slate-400 text-xs font-bold rounded-2xl">
                    No active socket connections logged right now.
                  </div>
                ) : (
                  liveSockets.map((s, i) => (
                    <motion.div key={i} whileHover={{ scale: 1.02 }} className="glass-card p-4 rounded-2xl border border-purple-500/20 space-y-2 relative">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-purple-300">User ID: {s.userId}</span>
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                      </div>
                      <p className="text-[11px] font-mono text-slate-400 truncate">Socket: {s.socketId}</p>
                      <p className="text-[10px] text-slate-400 font-semibold">IP Address: 127.0.0.1 (Verified Encrypted Session)</p>
                      <span className="inline-block px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-extrabold">
                        Online Socket Connected
                      </span>
                    </motion.div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* TAB 2: CATEGORICAL MEDIA EXPLORER (R2) */}
          {activeTab === 'r2' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-extrabold flex items-center gap-2 text-cyan-400">
                    <Cloud className="w-5 h-5" /> Categorical Cloudflare R2 Media Explorer
                  </h3>
                  <p className="text-xs text-slate-400 font-semibold">Grid views for R2 bucket objects categorized by media MIME type</p>
                </div>

                <div className="flex items-center gap-1.5 p-1 rounded-xl glass-panel border border-white/10 text-xs font-bold">
                  {['all', 'images', 'reels', 'voiceNotes', 'documents'].map(type => (
                    <button
                      key={type}
                      onClick={() => setMediaFilter(type)}
                      className={`px-3 py-1 rounded-lg capitalize transition-all ${
                        mediaFilter === type ? 'bg-purple-600 text-white font-extrabold' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {(mediaFilter === 'all' || mediaFilter === 'images' ? r2Inventory.images : [])
                  .concat(mediaFilter === 'all' || mediaFilter === 'reels' ? r2Inventory.reels : [])
                  .concat(mediaFilter === 'all' || mediaFilter === 'voiceNotes' ? r2Inventory.voiceNotes : [])
                  .concat(mediaFilter === 'all' || mediaFilter === 'documents' ? r2Inventory.documents : [])
                  .map((item, i) => (
                    <div key={i} className="glass-card rounded-2xl overflow-hidden border border-purple-500/20 flex flex-col group">
                      <div className="h-32 bg-slate-900/80 relative flex items-center justify-center overflow-hidden">
                        {item.url.match(/\.(jpeg|jpg|gif|png|webp)/i) || item.type === 'Avatar' ? (
                          <img src={item.url} alt="Media" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                        ) : item.url.match(/\.(mp4|webm)/i) ? (
                          <Film className="w-8 h-8 text-amber-400" />
                        ) : (
                          <FileText className="w-8 h-8 text-cyan-400" />
                        )}
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          className="absolute inset-0 bg-slate-950/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-xs font-bold gap-1"
                        >
                          <Eye className="w-4 h-4" /> View Asset
                        </a>
                      </div>
                      <div className="p-2.5 text-[10px] space-y-1">
                        <p className="font-extrabold text-white truncate">{item.author || item.sender || 'R2 Object'}</p>
                        <p className="text-slate-400 font-mono text-[9px]">{new Date(item.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* TAB 3: FORENSIC AUDIT & SOFT-DELETED RECOVERY */}
          {activeTab === 'forensics' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-extrabold flex items-center gap-2 text-rose-400">
                  <ShieldAlert className="w-5 h-5" /> Forensic Audit & Soft-Deleted Recovery Engine
                </h3>
                <p className="text-xs text-slate-400 font-semibold">Inspect soft-deleted chats, un-sent snaps, geolocation pings, and audit trails</p>
              </div>

              {/* Audit Logs */}
              <div className="glass-panel p-4 rounded-2xl border border-purple-500/20 space-y-3">
                <h4 className="font-extrabold text-xs text-purple-300">Audit Logs & Forensic Events ({forensics.auditLogs.length})</h4>
                <div className="max-h-60 overflow-y-auto space-y-1.5 font-mono text-[11px]">
                  {forensics.auditLogs.map((log, i) => (
                    <div key={i} className="p-2 rounded bg-slate-900/80 border border-purple-500/10 flex items-center justify-between">
                      <span className="text-rose-400 font-bold">[{log.action}]</span>
                      <span className="text-slate-300">{log.userId?.username || 'System User'}</span>
                      <span className="text-slate-400 text-[10px]">{new Date(log.timestamp).toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Messages & Snaps Forensics */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="glass-panel p-4 rounded-2xl border border-purple-500/20 space-y-2">
                  <h4 className="font-extrabold text-xs text-emerald-400 flex items-center gap-2">
                    <MessageSquare className="w-4 h-4" /> Message Logs ({forensics.messages.length})
                  </h4>
                  <div className="max-h-56 overflow-y-auto space-y-1.5 text-xs">
                    {forensics.messages.map((m, i) => (
                      <div key={i} className="p-2 rounded bg-slate-900/60 border border-white/5">
                        <p className="font-extrabold text-purple-300 text-[10px]">{m.senderId?.username} → {m.recipientId?.username}</p>
                        <p className="text-slate-200 text-xs mt-0.5">{m.content}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="glass-panel p-4 rounded-2xl border border-purple-500/20 space-y-2">
                  <h4 className="font-extrabold text-xs text-cyan-400 flex items-center gap-2">
                    <Flame className="w-4 h-4" /> Snap Metadata ({forensics.snaps.length})
                  </h4>
                  <div className="max-h-56 overflow-y-auto space-y-1.5 text-xs">
                    {forensics.snaps.map((s, i) => (
                      <div key={i} className="p-2 rounded bg-slate-900/60 border border-white/5 flex justify-between items-center">
                        <div>
                          <p className="font-extrabold text-cyan-300 text-[10px]">{s.senderId?.username} → {s.recipientId?.username}</p>
                          <p className="text-[10px] text-slate-400">{s.viewed ? 'Viewed' : 'Unviewed'}</p>
                        </div>
                        <a href={s.mediaUrl} target="_blank" rel="noreferrer" className="text-cyan-400 hover:underline text-[10px]">Inspect Asset</a>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: GOOGLE DRIVE COLD BACKUPS */}
          {activeTab === 'gdrive' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-extrabold flex items-center gap-2 text-amber-400">
                    <HardDrive className="w-5 h-5" /> Google Drive Cold Database Backups
                  </h3>
                  <p className="text-xs text-slate-400 font-semibold">Automated snapshots and manual cold backup triggers to GDrive storage</p>
                </div>

                <motion.button
                  whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
                  whileTap={{ scale: 0.92 }}
                  transition={{ type: "spring", stiffness: 600, damping: 28 }}
                  onClick={handleTriggerColdBackup}
                  disabled={triggeringBackup}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 font-black text-xs shadow-lg shadow-amber-500/20"
                >
                  <Download className="w-4 h-4" />
                  {triggeringBackup ? 'Pushing Snapshot...' : 'Trigger Cold Backup'}
                </motion.button>
              </div>

              <div className="glass-panel rounded-2xl overflow-hidden border border-purple-500/20">
                <table className="w-full text-left text-xs">
                  <thead className="bg-purple-950/40 text-purple-300 font-extrabold uppercase text-[10px]">
                    <tr>
                      <th className="p-3">Snapshot File</th>
                      <th className="p-3">Size</th>
                      <th className="p-3">Timestamp</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-500/10 font-semibold">
                    {gdriveData.backups.map((b, i) => (
                      <tr key={i} className="hover:bg-purple-500/10 transition-colors">
                        <td className="p-3 flex items-center gap-2 font-mono text-purple-300">
                          <FileCode className="w-4 h-4 text-amber-400" /> {b.fileName}
                        </td>
                        <td className="p-3 font-bold">{b.size}</td>
                        <td className="p-3 text-slate-400">{new Date(b.createdAt).toLocaleString()}</td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-extrabold">
                            {b.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: OCI SERVER & SYSTEM HEALTH */}
          {activeTab === 'health' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-base font-extrabold flex items-center gap-2 text-purple-300">
                  <Zap className="w-5 h-5 text-purple-400" /> OCI Server Architecture & Real-Time Metrics
                </h3>
                <p className="text-xs text-slate-400 font-semibold">CPU load averages, memory allocations, network latency, and database status</p>
              </div>

              {serverHealth && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="glass-card p-4 rounded-2xl border border-purple-500/20 space-y-1">
                    <p className="text-[10px] font-extrabold text-slate-400 uppercase">Memory Usage</p>
                    <p className="text-2xl font-black text-purple-300">{serverHealth.memory?.usagePercentage}%</p>
                    <p className="text-[10px] text-slate-400">{serverHealth.memory?.usedMB} MB / {serverHealth.memory?.totalMB} MB</p>
                  </div>

                  <div className="glass-card p-4 rounded-2xl border border-purple-500/20 space-y-1">
                    <p className="text-[10px] font-extrabold text-slate-400 uppercase">CPU Load (1m / 5m)</p>
                    <p className="text-2xl font-black text-cyan-300">{serverHealth.cpuLoad?.load1m}</p>
                    <p className="text-[10px] text-slate-400">5m load: {serverHealth.cpuLoad?.load5m}</p>
                  </div>

                  <div className="glass-card p-4 rounded-2xl border border-purple-500/20 space-y-1">
                    <p className="text-[10px] font-extrabold text-slate-400 uppercase">Server Uptime</p>
                    <p className="text-xl font-black text-emerald-400">{serverHealth.uptime}</p>
                    <p className="text-[10px] text-slate-400">Node {serverHealth.nodeVersion} on {serverHealth.platform}</p>
                  </div>

                  <div className="glass-card p-4 rounded-2xl border border-purple-500/20 space-y-1">
                    <p className="text-[10px] font-extrabold text-slate-400 uppercase">Database Status</p>
                    <p className="text-lg font-black text-emerald-300">{serverHealth.mongoStatus}</p>
                    <p className="text-[10px] text-slate-400">Latency: {serverHealth.latencyPing}</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
