import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ShieldCheck, 
  Users, 
  Activity, 
  UserX, 
  UserCheck, 
  Trash2, 
  LogOut, 
  RefreshCw, 
  Server, 
  Database, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';

const API_URL = `${import.meta.env.VITE_API_URL || 'https://api-social-fusion.spdwivedi.me'}/api`;

export default function AdminDashboard({ currentUser, token, onLogout }) {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [systemHealth, setSystemHealth] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [usersRes, healthRes] = await Promise.all([
        axios.get(`${API_URL}/admin/users`, { headers: { Authorization: `Bearer ${token}` } }),
        axios.get(`${API_URL}/system/status`)
      ]);
      setUsers(usersRes.data || []);
      setSystemHealth(healthRes.data || null);
    } catch (err) {
      console.error('Error fetching admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleBlockUser = async (userId) => {
    try {
      const res = await axios.post(
        `${API_URL}/admin/users/${userId}/block`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast(res.data.message || 'User blocked');
      fetchAdminData();
    } catch (err) {
      showToast('Failed to block user', 'error');
    }
  };

  const handleUnblockUser = async (userId) => {
    try {
      const res = await axios.post(
        `${API_URL}/admin/users/${userId}/unblock`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast(res.data.message || 'User unblocked');
      fetchAdminData();
    } catch (err) {
      showToast('Failed to unblock user', 'error');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to permanently delete this user?')) return;
    try {
      const res = await axios.delete(`${API_URL}/admin/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showToast(res.data.message || 'User deleted');
      fetchAdminData();
    } catch (err) {
      showToast('Failed to delete user', 'error');
    }
  };

  return (
    <div className="min-h-screen w-full bg-slate-950 text-white font-sans flex flex-col relative overflow-hidden">
      {/* Admin Top Bar */}
      <header className="h-16 px-6 glass-panel border-b border-rose-500/20 flex items-center justify-between sticky top-0 z-30 backdrop-blur-2xl">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-rose-600 shadow-lg shadow-rose-500/30">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div>
            <h2 className="font-extrabold text-base tracking-tight text-gradient-flow">
              Admin Moderation & System Portal
            </h2>
            <p className="text-[10px] text-rose-400 font-extrabold">ADMIN CONTROL & ACCOUNT MODERATION</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <motion.button
            whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: "spring", stiffness: 600, damping: 28 }}
            onClick={fetchAdminData}
            className="p-2 rounded-xl bg-purple-500/10 text-purple-300 border border-purple-500/20"
          >
            <RefreshCw className="w-4 h-4" />
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: "spring", stiffness: 600, damping: 28 }}
            onClick={onLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/30 text-xs font-extrabold"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </motion.button>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="p-6 space-y-6 flex-1 overflow-y-auto">
        {/* System Health Section */}
        {systemHealth && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="glass-card p-4 rounded-2xl border border-rose-500/20 flex items-center gap-3">
              <Server className="w-8 h-8 text-emerald-400" />
              <div>
                <p className="text-[10px] font-extrabold text-slate-400 uppercase">Server Status</p>
                <p className="text-sm font-extrabold text-emerald-400">{systemHealth.server}</p>
              </div>
            </div>

            <div className="glass-card p-4 rounded-2xl border border-rose-500/20 flex items-center gap-3">
              <Database className="w-8 h-8 text-cyan-400" />
              <div>
                <p className="text-[10px] font-extrabold text-slate-400 uppercase">MongoDB Database</p>
                <p className="text-sm font-extrabold text-cyan-400">{systemHealth.mongoStatus}</p>
              </div>
            </div>

            <div className="glass-card p-4 rounded-2xl border border-rose-500/20 flex items-center gap-3">
              <Activity className="w-8 h-8 text-purple-400" />
              <div>
                <p className="text-[10px] font-extrabold text-slate-400 uppercase">Uptime</p>
                <p className="text-sm font-extrabold text-purple-300">{systemHealth.uptime}</p>
              </div>
            </div>

            <div className="glass-card p-4 rounded-2xl border border-rose-500/20 flex items-center gap-3">
              <CheckCircle2 className="w-8 h-8 text-amber-400" />
              <div>
                <p className="text-[10px] font-extrabold text-slate-400 uppercase">System Latency Ping</p>
                <p className="text-sm font-extrabold text-amber-300">{systemHealth.ping}</p>
              </div>
            </div>
          </div>
        )}

        {/* User Moderation Directory */}
        <div className="space-y-4">
          <h3 className="text-base font-extrabold flex items-center gap-2">
            <Users className="w-5 h-5 text-rose-400" /> User Accounts Moderation Directory ({users.length})
          </h3>

          <div className="glass-panel rounded-2xl overflow-hidden border border-rose-500/20">
            <table className="w-full text-left text-xs">
              <thead className="bg-rose-950/40 text-rose-300 font-extrabold uppercase text-[10px]">
                <tr>
                  <th className="p-3">User Account</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Contact Information</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Moderation Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-rose-500/10 font-semibold">
                {users.map((u) => (
                  <tr key={u._id} className="hover:bg-rose-500/10 transition-colors">
                    <td className="p-3 flex items-center gap-2.5">
                      <img
                        src={u.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                        alt={u.username}
                        className="w-8 h-8 rounded-full object-cover border border-rose-500/30"
                      />
                      <div>
                        <p className="font-extrabold text-white">{u.username}</p>
                        <p className="text-[10px] text-slate-400">{u.name || u.fullName}</p>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/20 text-rose-300">
                        {u.role}
                      </span>
                    </td>
                    <td className="p-3">
                      <p>{u.email}</p>
                      <p className="text-[10px] text-slate-400">{u.phoneNumber || 'No phone'}</p>
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${u.status === 'online' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'}`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="p-3 text-right space-x-2">
                      <motion.button
                        whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
                        whileTap={{ scale: 0.92 }}
                        onClick={() => handleBlockUser(u._id)}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-400 hover:bg-rose-600 hover:text-white font-extrabold text-[10px] transition-all"
                      >
                        Block
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
                        whileTap={{ scale: 0.92 }}
                        onClick={() => handleUnblockUser(u._id)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-600 hover:text-white font-extrabold text-[10px] transition-all"
                      >
                        Unblock
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
                        whileTap={{ scale: 0.92 }}
                        onClick={() => handleDeleteUser(u._id)}
                        className="p-1 rounded-lg bg-slate-800 text-slate-400 hover:text-rose-400 transition-all"
                        title="Delete User Account"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </motion.button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
