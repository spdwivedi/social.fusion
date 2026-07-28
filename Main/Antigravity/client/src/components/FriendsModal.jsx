import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, UserCheck, UserX, ShieldOff, Users, Clock, Trash2, Ban } from 'lucide-react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';

const API_URL = 'http://localhost:5000/api';

export default function FriendsModal({ isOpen, onClose, token }) {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('requests');
  const [requests, setRequests] = useState([]);
  const [friends, setFriends] = useState([]);
  const [blocked, setBlocked] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && token) {
      fetchData();
    }
  }, [isOpen, token, activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'requests') {
        const res = await axios.get(`${API_URL}/users/friend-requests`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setRequests(res.data);
      } else if (activeTab === 'friends') {
        const res = await axios.get(`${API_URL}/users/friends`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setFriends(res.data);
      } else if (activeTab === 'blocked') {
        const res = await axios.get(`${API_URL}/users/blocked`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setBlocked(res.data);
      }
    } catch (err) {
      console.error('Error fetching friends data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (senderId) => {
    try {
      const res = await axios.post(
        `${API_URL}/users/accept-request`,
        { senderId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast(res.data.message || 'Friend request accepted!');
      setRequests((prev) => prev.filter((r) => r.sender._id !== senderId));
    } catch (err) {
      showToast('Failed to accept friend request', 'error');
    }
  };

  const handleDecline = async (senderId) => {
    try {
      const res = await axios.post(
        `${API_URL}/users/decline-request`,
        { senderId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast('Friend request declined', 'info');
      setRequests((prev) => prev.filter((r) => r.sender._id !== senderId));
    } catch (err) {
      showToast('Failed to decline request', 'error');
    }
  };

  const handleBlock = async (targetId) => {
    try {
      const res = await axios.post(
        `${API_URL}/users/block-user`,
        { targetId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast('User blocked successfully', 'info');
      setFriends((prev) => prev.filter((f) => f._id !== targetId));
      fetchData();
    } catch (err) {
      showToast('Failed to block user', 'error');
    }
  };

  const handleUnblock = async (targetId) => {
    try {
      const res = await axios.post(
        `${API_URL}/users/unblock-user`,
        { targetId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast('User unblocked', 'success');
      setBlocked((prev) => prev.filter((b) => b._id !== targetId));
    } catch (err) {
      showToast('Failed to unblock user', 'error');
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative w-full max-w-lg bg-slate-900 border border-white/10 rounded-3xl overflow-hidden shadow-2xl text-white flex flex-col h-[520px]"
        >
          {/* Header */}
          <div className="p-5 border-b border-white/10 flex items-center justify-between bg-slate-950/60">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-purple-400" />
              <h3 className="font-extrabold text-base">Friend & Request Center</h3>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex bg-slate-950 border-b border-white/10 text-xs font-bold">
            <button
              onClick={() => setActiveTab('requests')}
              className={`flex-1 py-3 transition-all border-b-2 ${
                activeTab === 'requests'
                  ? 'border-purple-500 text-purple-400 bg-purple-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Pending Requests ({requests.length})
            </button>
            <button
              onClick={() => setActiveTab('friends')}
              className={`flex-1 py-3 transition-all border-b-2 ${
                activeTab === 'friends'
                  ? 'border-purple-500 text-purple-400 bg-purple-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              My Friends ({friends.length})
            </button>
            <button
              onClick={() => setActiveTab('blocked')}
              className={`flex-1 py-3 transition-all border-b-2 ${
                activeTab === 'blocked'
                  ? 'border-purple-500 text-purple-400 bg-purple-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Blocked ({blocked.length})
            </button>
          </div>

          {/* Body List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {loading ? (
              <p className="text-center text-xs text-slate-400 py-8">Loading...</p>
            ) : activeTab === 'requests' ? (
              requests.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs">
                  <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No pending friend requests</p>
                </div>
              ) : (
                requests.map((r) => (
                  <div
                    key={r.sender._id}
                    className="p-3 bg-slate-950/60 border border-white/5 rounded-2xl flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={r.sender.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                        alt={r.sender.username}
                        className="w-10 h-10 rounded-full object-cover border border-white/10"
                      />
                      <div>
                        <p className="font-bold text-xs text-white">{r.sender.username}</p>
                        <p className="text-[10px] text-slate-400">{r.sender.fullName || r.sender.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleAccept(r.sender._id)}
                        className="p-2 rounded-xl bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white transition-all text-xs font-bold flex items-center gap-1"
                      >
                        <UserCheck className="w-4 h-4" /> Accept
                      </button>
                      <button
                        onClick={() => handleDecline(r.sender._id)}
                        className="p-2 rounded-xl bg-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white transition-all text-xs font-bold flex items-center gap-1"
                      >
                        <UserX className="w-4 h-4" /> Decline
                      </button>
                    </div>
                  </div>
                ))
              )
            ) : activeTab === 'friends' ? (
              friends.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs">
                  <Users className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>You haven't added any friends yet. Use Global Search to add users!</p>
                </div>
              ) : (
                friends.map((f) => (
                  <div
                    key={f._id}
                    className="p-3 bg-slate-950/60 border border-white/5 rounded-2xl flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={f.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                        alt={f.username}
                        className="w-10 h-10 rounded-full object-cover border border-white/10"
                      />
                      <div>
                        <p className="font-bold text-xs text-white">{f.username}</p>
                        <p className="text-[10px] text-emerald-400 font-semibold">{f.status === 'online' ? 'Online' : 'Offline'}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleBlock(f._id)}
                      className="p-2 rounded-xl bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white transition-all text-xs font-semibold flex items-center gap-1"
                    >
                      <Ban className="w-3.5 h-3.5" /> Block
                    </button>
                  </div>
                ))
              )
            ) : (
              blocked.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs">
                  <ShieldOff className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No blocked users</p>
                </div>
              ) : (
                blocked.map((b) => (
                  <div
                    key={b._id}
                    className="p-3 bg-slate-950/60 border border-white/5 rounded-2xl flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={b.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                        alt={b.username}
                        className="w-10 h-10 rounded-full object-cover border border-white/10"
                      />
                      <div>
                        <p className="font-bold text-xs text-white">{b.username}</p>
                        <p className="text-[10px] text-slate-400">{b.email}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => handleUnblock(b._id)}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold transition-all"
                    >
                      Unblock
                    </button>
                  </div>
                ))
              )
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
