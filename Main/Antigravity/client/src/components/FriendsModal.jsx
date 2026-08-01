import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, UserCheck, UserX, ShieldOff, Users, Clock, Trash2, Ban, UserMinus } from 'lucide-react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';

const API_URL = `${import.meta.env.VITE_API_URL || 'https://api-social-fusion.spdwivedi.me'}/api`;

export default function FriendsModal({ isOpen, onClose, token, onSelectUser }) {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('requests');
  const [requests, setRequests] = useState([]);
  const [friends, setFriends] = useState([]);
  const [blocked, setBlocked] = useState([]);
  const [loading, setLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (isOpen && token) {
      fetchData();
    }
  }, [isOpen, token, activeTab]);

  const handleSearch = async (q) => {
    setSearchQuery(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const res = await axios.get(`${API_URL}/users/search?q=${encodeURIComponent(q.trim())}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSearchResults(res.data || []);
    } catch (err) {
      console.error('Search error:', err);
    } finally {
      setSearching(false);
    }
  };

  const handleToggleFollow = async (targetId, currentIsFollowing) => {
    try {
      const endpoint = currentIsFollowing ? `/users/unfollow/${targetId}` : `/users/follow/${targetId}`;
      const res = await axios.post(`${API_URL}${endpoint}`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showToast(res.data.message || (currentIsFollowing ? 'Unfollowed user' : 'Following user'), 'success');
      setSearchResults(prev => prev.map(u => u._id === targetId ? {
        ...u,
        isFollowing: !currentIsFollowing,
        isMutual: !currentIsFollowing && u.isFollowedBy
      } : u));
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update follow status', 'error');
    }
  };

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

  const handleRemoveFriend = async (friendId) => {
    try {
      const res = await axios.post(
        `${API_URL}/users/remove-friend`,
        { friendId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast(res.data.message);
      setFriends((prev) => prev.filter((f) => f._id !== friendId));
    } catch (err) {
      showToast('Failed to remove friend', 'error');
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
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          transition={{ type: 'spring', stiffness: 500, damping: 25 }}
          className="relative w-full max-w-lg glass-panel rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[520px]"
        >
          {/* Header */}
          <div className="p-5 border-b border-purple-500/20 flex items-center justify-between glass-panel">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-purple-400" />
              <h3 className="font-extrabold text-base">Friend & Request Center</h3>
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

          {/* Tabs */}
          <div className="flex glass-panel border-b border-purple-500/20 text-xs font-extrabold">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setActiveTab('discovery')}
              className={`flex-1 py-3 transition-all border-b-2 ${
                activeTab === 'discovery'
                  ? 'border-purple-500 text-purple-400 bg-purple-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              🔍 Discovery
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setActiveTab('requests')}
              className={`flex-1 py-3 transition-all border-b-2 ${
                activeTab === 'requests'
                  ? 'border-purple-500 text-purple-400 bg-purple-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Requests ({requests.length})
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setActiveTab('friends')}
              className={`flex-1 py-3 transition-all border-b-2 ${
                activeTab === 'friends'
                  ? 'border-purple-500 text-purple-400 bg-purple-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Friends ({friends.length})
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setActiveTab('blocked')}
              className={`flex-1 py-3 transition-all border-b-2 ${
                activeTab === 'blocked'
                  ? 'border-purple-500 text-purple-400 bg-purple-500/10'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Blocked ({blocked.length})
            </motion.button>
          </div>

          {/* Body List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {activeTab === 'discovery' ? (
              <div className="space-y-3">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder="Search by username, email, or phone..."
                  className="w-full bg-slate-900 border border-purple-500/30 rounded-xl py-2 px-3 text-xs font-semibold text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                />
                {searching ? (
                  <p className="text-center text-xs text-slate-400 py-4 font-bold">Searching users...</p>
                ) : searchResults.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 py-6 font-bold">
                    {searchQuery ? 'No matching users found' : 'Type a username, email, or phone to discover users'}
                  </p>
                ) : (
                  searchResults.map((u) => (
                    <div key={u._id} className="flex items-center justify-between p-3 rounded-2xl glass-card border border-purple-500/20">
                      <div className="flex items-center gap-3">
                        <img
                          src={u.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                          alt={u.username}
                          className="w-9 h-9 rounded-full object-cover border border-purple-500/30"
                        />
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-extrabold text-xs text-white">{u.name}</p>
                            <span className="text-[10px] text-purple-400 font-mono">@{u.username}</span>
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            {u.isMutual ? (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-extrabold">⚡ Mutual Follow</span>
                            ) : u.isFollowing ? (
                              <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 text-[9px] font-extrabold">Following</span>
                            ) : u.isFollowedBy ? (
                              <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 text-[9px] font-extrabold">Follows You</span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-[9px] font-bold">Not Following</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.93 }}
                        onClick={() => handleToggleFollow(u._id, u.isFollowing)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                          u.isFollowing
                            ? 'bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white border border-rose-500/30'
                            : 'bg-purple-600 hover:bg-purple-500 text-white shadow-md'
                        }`}
                      >
                        {u.isFollowing ? 'Unfollow' : 'Follow'}
                      </motion.button>
                    </div>
                  ))
                )}
              </div>
            ) : loading ? (
              <p className="text-center text-xs text-slate-400 py-8 font-bold">Loading...</p>
            ) : activeTab === 'requests' ? (
              requests.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs font-bold">
                  <Clock className="w-8 h-8 mx-auto mb-2 opacity-50 text-purple-400" />
                  <p>No pending friend requests</p>
                </div>
              ) : (
                requests.map((r) => (
                  <div
                    key={r.sender._id}
                    className="p-3 glass-card rounded-2xl flex items-center justify-between"
                  >
                    <div
                      onClick={() => onSelectUser && onSelectUser(r.sender._id)}
                      className="flex items-center gap-3 cursor-pointer group"
                    >
                      <img
                        src={r.sender.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                        alt={r.sender.username}
                        className="w-10 h-10 rounded-full object-cover border border-purple-500/40 group-hover:border-purple-600 transition-all"
                      />
                      <div>
                        <p className="font-extrabold text-xs group-hover:text-purple-400 transition-all">{r.sender.username}</p>
                        <p className="text-[10px] text-slate-400 font-semibold">{r.sender.fullName || r.sender.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.92 }}
                        onClick={() => handleAccept(r.sender._id)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-white transition-all text-xs font-extrabold flex items-center gap-1"
                      >
                        <UserCheck className="w-4 h-4" /> Accept
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.92 }}
                        onClick={() => handleDecline(r.sender._id)}
                        className="px-3 py-1.5 rounded-xl bg-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white transition-all text-xs font-extrabold flex items-center gap-1"
                      >
                        <UserX className="w-4 h-4" /> Decline
                      </motion.button>
                    </div>
                  </div>
                ))
              )
            ) : activeTab === 'friends' ? (
              friends.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs font-bold">
                  <Users className="w-8 h-8 mx-auto mb-2 opacity-50 text-purple-400" />
                  <p>You haven't added any friends yet. Use Global Search to add users!</p>
                </div>
              ) : (
                friends.map((f) => (
                  <div
                    key={f._id}
                    className="p-3 glass-card rounded-2xl flex items-center justify-between"
                  >
                    <div
                      onClick={() => onSelectUser && onSelectUser(f._id)}
                      className="flex items-center gap-3 cursor-pointer group"
                    >
                      <img
                        src={f.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                        alt={f.username}
                        className="w-10 h-10 rounded-full object-cover border border-purple-500/40 group-hover:border-purple-600 transition-all"
                      />
                      <div>
                        <p className="font-extrabold text-xs group-hover:text-purple-400 transition-all">{f.username}</p>
                        <p className="text-[10px] text-emerald-500 font-extrabold">{f.status === 'online' ? 'Online' : 'Offline'}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.92 }}
                        onClick={() => handleRemoveFriend(f._id)}
                        className="px-2.5 py-1.5 rounded-xl bg-purple-500/10 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 text-xs font-bold transition-all flex items-center gap-1"
                        title="Remove Friend"
                      >
                        <UserMinus className="w-3.5 h-3.5" /> Remove
                      </motion.button>

                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.92 }}
                        onClick={() => handleBlock(f._id)}
                        className="p-1.5 rounded-xl bg-rose-500/10 text-rose-400 hover:bg-rose-500 hover:text-white transition-all text-xs font-bold"
                        title="Block User"
                      >
                        <Ban className="w-3.5 h-3.5" />
                      </motion.button>
                    </div>
                  </div>
                ))
              )
            ) : (
              blocked.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs font-bold">
                  <ShieldOff className="w-8 h-8 mx-auto mb-2 opacity-50 text-rose-400" />
                  <p>No blocked users</p>
                </div>
              ) : (
                blocked.map((b) => (
                  <div
                    key={b._id}
                    className="p-3 glass-card rounded-2xl flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={b.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                        alt={b.username}
                        className="w-10 h-10 rounded-full object-cover border border-purple-500/40"
                      />
                      <div>
                        <p className="font-extrabold text-xs">{b.username}</p>
                        <p className="text-[10px] text-slate-400 font-semibold">{b.email}</p>
                      </div>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => handleUnblock(b._id)}
                      className="px-3 py-1.5 rounded-xl bg-purple-500/20 text-purple-300 hover:bg-purple-600 hover:text-white text-xs font-extrabold transition-all"
                    >
                      Unblock
                    </motion.button>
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
