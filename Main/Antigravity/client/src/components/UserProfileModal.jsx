import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  X, 
  UserPlus, 
  UserMinus, 
  UserCheck, 
  MessageSquare, 
  Ban, 
  Heart, 
  MessageCircle, 
  Lock, 
  ShieldCheck, 
  Users, 
  Grid 
} from 'lucide-react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';

const API_URL = `${import.meta.env.VITE_API_URL || 'https://api-social-fusion.spdwivedi.me'}/api`;

export default function UserProfileModal({ isOpen, onClose, userId, token, onStartChat }) {
  const { showToast } = useToast();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (isOpen && userId && token) {
      fetchUserProfile();
    }
  }, [isOpen, userId, token]);

  const fetchUserProfile = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/users/profile/${userId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProfile(res.data);
    } catch (err) {
      console.error('Error fetching user profile:', err);
      showToast('Failed to load profile', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFollow = async () => {
    if (!profile) return;
    setActionLoading(true);
    try {
      const res = await axios.post(
        `${API_URL}/users/follow`,
        { targetId: profile.user._id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast(res.data.message);
      setProfile({
        ...profile,
        isFollowing: res.data.isFollowing,
        user: { ...profile.user, followersCount: res.data.followersCount }
      });
    } catch (err) {
      showToast('Follow toggle failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleAddOrRemoveFriend = async () => {
    if (!profile) return;
    setActionLoading(true);
    try {
      if (profile.isFriend) {
        // Remove Friend
        const res = await axios.post(
          `${API_URL}/users/remove-friend`,
          { friendId: profile.user._id },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        showToast(res.data.message);
        setProfile({ ...profile, isFriend: false });
      } else {
        // Add Friend
        const res = await axios.post(
          `${API_URL}/users/add-friend`,
          { friendId: profile.user._id },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        showToast(res.data.message);
        if (res.data.status === 'friends') {
          setProfile({ ...profile, isFriend: true });
        } else {
          setProfile({ ...profile, hasPendingRequest: true });
        }
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Friend action failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleBlockUser = async () => {
    if (!profile) return;
    try {
      const res = await axios.post(
        `${API_URL}/users/block-user`,
        { targetId: profile.user._id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast(res.data.message, 'info');
      onClose();
    } catch (err) {
      showToast('Failed to block user', 'error');
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9990] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          transition={{ type: 'spring', stiffness: 500, damping: 25 }}
          className="relative w-full max-w-lg glass-panel rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]"
        >
          {/* Top Banner & Avatar */}
          <div className="h-28 bg-gradient-to-r from-rose-500 via-purple-600 to-cyan-500 relative flex justify-between p-4 shadow-lg">
            <motion.button
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              className="p-1.5 rounded-full bg-black/40 text-white hover:bg-black/60 transition-all ml-auto self-start"
            >
              <X className="w-5 h-5" />
            </motion.button>
          </div>

          <div className="px-6 pb-6 flex-1 overflow-y-auto space-y-5 -mt-12">
            {loading ? (
              <p className="text-center text-xs text-slate-400 py-12 font-bold">Loading profile details...</p>
            ) : profile ? (
              <>
                {/* Avatar & Info */}
                <div className="flex items-end justify-between">
                  <div className="relative">
                    <img
                      src={profile.user.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                      alt={profile.user.username}
                      className="w-20 h-20 rounded-full object-cover border-4 border-slate-950 shadow-xl bg-slate-800"
                    />
                    <div
                      className={`absolute bottom-1 right-1 w-4 h-4 rounded-full border-2 border-slate-950 ${
                        profile.user.status === 'online' ? 'bg-emerald-400' : 'bg-slate-500'
                      }`}
                    />
                  </div>

                  {/* Primary Action Buttons */}
                  <div className="flex items-center gap-2">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={handleToggleFollow}
                      disabled={actionLoading}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all shadow-md ${
                        profile.isFollowing
                          ? 'glass-card text-purple-300'
                          : 'bg-purple-600 text-white hover:bg-purple-500'
                      }`}
                    >
                      {profile.isFollowing ? 'Following' : 'Follow'}
                    </motion.button>

                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.92 }}
                      onClick={handleAddOrRemoveFriend}
                      disabled={actionLoading}
                      className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all shadow-md flex items-center gap-1.5 ${
                        profile.isFriend
                          ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30 hover:bg-rose-500 hover:text-white'
                          : profile.hasPendingRequest
                          ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                          : 'bg-indigo-600 text-white hover:bg-indigo-500'
                      }`}
                    >
                      {profile.isFriend ? (
                        <><UserMinus className="w-3.5 h-3.5" /> Remove Friend</>
                      ) : profile.hasPendingRequest ? (
                        <><UserCheck className="w-3.5 h-3.5" /> Request Sent</>
                      ) : (
                        <><UserPlus className="w-3.5 h-3.5" /> Add Friend</>
                      )}
                    </motion.button>
                  </div>
                </div>

                {/* Username & Bio */}
                <div>
                  <h3 className="text-lg font-extrabold flex items-center gap-2">
                    {profile.user.username}
                    {profile.user.role === 'developer' && (
                      <span className="px-2 py-0.5 text-[9px] font-extrabold rounded bg-purple-500/20 text-purple-400 border border-purple-500/30">
                        DEV
                      </span>
                    )}
                  </h3>
                  <p className="text-xs font-bold text-slate-400">{profile.user.fullName || profile.user.email}</p>
                  <p className="text-xs font-semibold mt-2 leading-relaxed">{profile.user.bio}</p>
                </div>

                {/* Stats Bar */}
                <div className="grid grid-cols-4 gap-2 glass-card p-3 rounded-2xl text-center">
                  <div>
                    <p className="text-xs font-extrabold text-white">{profile.user.postsCount}</p>
                    <p className="text-[10px] text-slate-400 font-bold">Posts</p>
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-white">{profile.user.friendsCount}</p>
                    <p className="text-[10px] text-slate-400 font-bold">Friends</p>
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-white">{profile.user.followersCount}</p>
                    <p className="text-[10px] text-slate-400 font-bold">Followers</p>
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-white">{profile.user.followingCount}</p>
                    <p className="text-[10px] text-slate-400 font-bold">Following</p>
                  </div>
                </div>

                {/* Action Secondary Row */}
                <div className="flex gap-2">
                  <motion.button
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={() => {
                      if (onStartChat) onStartChat(profile.user);
                      onClose();
                    }}
                    className="flex-1 py-2.5 rounded-xl glass-card text-xs font-extrabold text-cyan-400 transition-all flex items-center justify-center gap-2"
                  >
                    <MessageSquare className="w-4 h-4" /> Direct Message
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={handleBlockUser}
                    className="px-4 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500 text-rose-400 hover:text-white text-xs font-extrabold transition-all flex items-center gap-1.5"
                  >
                    <Ban className="w-3.5 h-3.5" /> Block
                  </motion.button>
                </div>

                {/* Media Posts Stream Grid */}
                <div className="space-y-2 pt-2 border-t border-purple-500/20">
                  <h4 className="font-extrabold text-xs text-slate-300 flex items-center gap-1.5">
                    <Grid className="w-3.5 h-3.5 text-purple-400" /> Uploaded Media & Feed Posts
                  </h4>
                  {profile.posts.length === 0 ? (
                    <p className="text-center text-xs text-slate-500 py-6 font-bold">No public posts yet.</p>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {profile.posts.map((p) => (
                        <div
                          key={p._id}
                          className="aspect-square bg-slate-950 rounded-xl overflow-hidden border border-purple-500/20 relative group"
                        >
                          {p.mediaUrls && p.mediaUrls.length > 0 ? (
                            <img src={p.mediaUrls[0]} alt="Post" className="w-full h-full object-cover" />
                          ) : (
                            <div className="p-2 text-[10px] text-slate-400 flex items-center justify-center h-full text-center font-bold">
                              {p.content}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
