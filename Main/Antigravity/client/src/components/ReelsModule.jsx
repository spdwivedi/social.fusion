import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Heart, 
  MessageCircle, 
  Share2, 
  Plus, 
  Volume2, 
  VolumeX, 
  Film, 
  X, 
  Send, 
  UserPlus, 
  Check, 
  Flame,
  Link as LinkIcon,
  Video as VideoIcon
} from 'lucide-react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';

const API_URL = `${import.meta.env.VITE_API_URL || 'https://api-social-fusion.spdwivedi.me'}/api`;

function getYouTubeId(url) {
  if (!url) return null;
  const match = url.match(/(?:shorts\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*)/);
  return match && match[1].length === 11 ? match[1] : null;
}

export default function ReelsModule({ currentUser, token, onSelectUser }) {
  const { showToast } = useToast();
  const [reels, setReels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [activeCommentDrawer, setActiveCommentDrawer] = useState(null);
  const [commentInputs, setCommentInputs] = useState({});
  const [followingMap, setFollowingMap] = useState({});

  // Post Reel Modal state
  const [isPostReelOpen, setIsPostReelOpen] = useState(false);
  const [reelCaption, setReelCaption] = useState('');
  const [reelEmbedUrl, setReelEmbedUrl] = useState('');
  const [reelFile, setReelFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchReels();
  }, []);

  const fetchReels = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/posts/reels`);
      let fetched = res.data || [];

      if (fetched.length === 0) {
        fetched = [
          {
            _id: 'default_reel_1',
            authorId: { _id: 'dev_1', username: 'Alex Morgan', avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80', role: 'creator' },
            content: 'Cruising through the neon city skyline 🌆🔥',
            embedUrl: 'https://www.youtube.com/shorts/30Y9uKx1vF4',
            mediaUrls: [],
            likes: [],
            comments: []
          },
          {
            _id: 'default_reel_2',
            authorId: { _id: 'dev_2', username: 'Elena Vance', avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80', role: 'developer' },
            content: 'Building social.fusion WebRTC video calling pipeline! 🚀',
            embedUrl: 'https://www.youtube.com/shorts/5qap5aO4i9A',
            mediaUrls: [],
            likes: [],
            comments: []
          }
        ];
      }

      setReels(fetched);
    } catch (err) {
      console.error('Error fetching reels:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleLike = async (reelId) => {
    if (!token) {
      showToast('Please sign in to like reels', 'info');
      return;
    }
    try {
      const res = await axios.post(
        `${API_URL}/posts/${reelId}/like`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setReels((prev) =>
        prev.map((r) => {
          if (r._id === reelId) {
            return {
              ...r,
              likes: res.data.likes,
              isLiked: res.data.isLiked
            };
          }
          return r;
        })
      );
    } catch (err) {
      showToast('Failed to toggle like', 'error');
    }
  };

  const handleToggleFollow = (authorId) => {
    setFollowingMap((prev) => {
      const isFollowing = !prev[authorId];
      showToast(isFollowing ? 'Followed creator!' : 'Unfollowed creator');
      return { ...prev, [authorId]: isFollowing };
    });
  };

  const handleAddComment = async (reelId) => {
    const text = commentInputs[reelId];
    if (!text || !text.trim()) return;

    if (!token) {
      showToast('Please sign in to comment', 'info');
      return;
    }

    try {
      const res = await axios.post(
        `${API_URL}/posts/${reelId}/comment`,
        { text: text.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setReels((prev) => prev.map((r) => (r._id === reelId ? res.data : r)));
      setCommentInputs({ ...commentInputs, [reelId]: '' });
      showToast('Comment added!');
    } catch (err) {
      showToast('Failed to add comment', 'error');
    }
  };

  const handleShare = (reelId) => {
    navigator.clipboard.writeText(`${window.location.origin}/reel/${reelId}`);
    showToast('Reel link copied to clipboard!', 'info');
  };

  const handlePostReelSubmit = async (e) => {
    e.preventDefault();
    if (!reelCaption.trim() && !reelEmbedUrl.trim() && !reelFile) {
      showToast('Please provide a caption, video file, or video link', 'error');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('content', reelCaption);
      formData.append('embedUrl', reelEmbedUrl);
      formData.append('isReel', 'true');

      if (reelFile) {
        formData.append('media', reelFile);
      }

      const res = await axios.post(`${API_URL}/posts`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      setReels([res.data, ...reels]);
      setIsPostReelOpen(false);
      setReelCaption('');
      setReelEmbedUrl('');
      setReelFile(null);
      showToast('Reel published to feed! 🔥');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to publish Reel', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="h-full w-full flex flex-col items-center justify-center relative">
      {/* Floating Header Actions */}
      <div className="absolute top-4 right-6 z-30 flex items-center gap-3">
        <motion.button
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 450, damping: 22 }}
          onClick={() => setIsMuted(!isMuted)}
          className="p-3 rounded-full glass-card border border-white/20 text-white backdrop-blur-xl shadow-xl"
          title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
        >
          {isMuted ? <VolumeX className="w-5 h-5 text-rose-400" /> : <Volume2 className="w-5 h-5 text-emerald-400" />}
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.04, brightness: 1.15 }}
          whileTap={{ scale: 0.93 }}
          transition={{ type: 'spring', stiffness: 450, damping: 22 }}
          onClick={() => setIsPostReelOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-rose-500 via-purple-600 to-cyan-500 text-white font-extrabold text-xs shadow-xl shadow-purple-500/25"
        >
          <Film className="w-4 h-4" /> Create Reel
        </motion.button>
      </div>

      {/* Snap-Y Vertical Reels Feed Container */}
      <div className="w-full h-[calc(100vh-120px)] overflow-y-scroll snap-y snap-mandatory scrollbar-none py-2 space-y-6">
        {loading ? (
          <p className="text-center text-xs text-slate-400 py-24 font-bold">Loading Reels Feed...</p>
        ) : (
          reels.map((reel) => {
            const author = reel.authorId || {};
            const isLiked = Array.isArray(reel.likes) && reel.likes.includes(currentUser?._id);
            const isFollowing = followingMap[author._id];

            const ytId = getYouTubeId(reel.embedUrl);
            const mediaUrl = reel.mediaUrls && reel.mediaUrls[0];

            return (
              <div
                key={reel._id}
                className="snap-start h-full w-full max-w-md mx-auto relative rounded-3xl overflow-hidden shadow-2xl bg-black border border-white/20 shrink-0 flex items-center justify-center group"
              >
                {ytId ? (
                  <iframe
                    src={`https://www.youtube.com/embed/${ytId}?autoplay=1&controls=0&loop=1&mute=${isMuted ? 1 : 0}&playlist=${ytId}`}
                    title="YouTube Short"
                    className="w-full h-full object-cover pointer-events-auto"
                    allow="autoplay; encrypted-media"
                  />
                ) : mediaUrl ? (
                  <video
                    src={mediaUrl}
                    autoPlay
                    loop
                    muted={isMuted}
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="relative w-full h-full bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950 flex flex-col items-center justify-center p-8 text-center">
                    <Film className="w-16 h-16 text-purple-400 opacity-60 mb-4 animate-pulse" />
                    <p className="text-sm font-bold text-white max-w-xs">{reel.content}</p>
                  </div>
                )}

                {/* Left Bottom Creator & Caption Info Overlay */}
                <div className="absolute bottom-0 left-0 right-16 p-6 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex flex-col space-y-2 z-10 pointer-events-auto">
                  <div
                    onClick={() => onSelectUser && author._id && onSelectUser(author._id)}
                    className="flex items-center gap-3 cursor-pointer"
                  >
                    <img
                      src={author.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                      alt={author.username}
                      className="w-10 h-10 rounded-full object-cover border-2 border-purple-500 shadow-xl"
                    />
                    <div>
                      <h4 className="font-extrabold text-sm text-white flex items-center gap-1.5">
                        @{author.username || 'Creator'}
                        {author.role === 'developer' && (
                          <span className="px-1.5 py-0.5 text-[9px] font-extrabold rounded bg-purple-500/30 text-purple-200 border border-purple-400/40">
                            DEV
                          </span>
                        )}
                      </h4>
                    </div>
                  </div>

                  <p className="text-xs text-slate-200 line-clamp-2 leading-relaxed font-semibold">
                    {reel.content}
                  </p>
                </div>

                {/* Right Side Action Floating Bar with Glowing Pink/Cyan Icons */}
                <div className="absolute bottom-8 right-3 flex flex-col items-center space-y-5 z-20 pointer-events-auto">
                  {/* Follow Creator Avatar Button */}
                  <div className="relative">
                    <img
                      src={author.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                      alt={author.username}
                      className="w-11 h-11 rounded-full object-cover border-2 border-white shadow-xl"
                    />
                    <motion.button
                      whileHover={{ scale: 1.2 }}
                      whileTap={{ scale: 0.9 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                      onClick={() => handleToggleFollow(author._id)}
                      className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center text-white text-[10px] shadow-lg ${
                        isFollowing ? 'bg-emerald-500' : 'bg-rose-500'
                      }`}
                    >
                      {isFollowing ? <Check className="w-3 h-3" /> : <Plus className="w-3.5 h-3.5" />}
                    </motion.button>
                  </div>

                  {/* Heart Button */}
                  <div className="flex flex-col items-center">
                    <motion.button
                      whileHover={{ scale: 1.15 }}
                      whileTap={{ scale: 1.4 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                      onClick={() => handleToggleLike(reel._id)}
                      className={`p-3 rounded-full backdrop-blur-xl border transition-all ${
                        isLiked
                          ? 'bg-rose-500/30 border-rose-500 text-rose-500 shadow-[0_0_20px_#f43f5e]'
                          : 'bg-black/60 border-white/20 text-rose-400 hover:bg-black/80 shadow-[0_0_15px_rgba(244,63,94,0.3)]'
                      }`}
                    >
                      <Heart className={`w-6 h-6 ${isLiked ? 'fill-rose-500' : ''}`} />
                    </motion.button>
                    <span className="text-[11px] font-extrabold text-white mt-1">
                      {reel.likes?.length || 0}
                    </span>
                  </div>

                  {/* Comment Button */}
                  <div className="flex flex-col items-center">
                    <motion.button
                      whileHover={{ scale: 1.15 }}
                      whileTap={{ scale: 0.9 }}
                      transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                      onClick={() => setActiveCommentDrawer(activeCommentDrawer === reel._id ? null : reel._id)}
                      className="p-3 rounded-full bg-black/60 border border-white/20 text-cyan-400 hover:bg-black/80 backdrop-blur-xl shadow-[0_0_15px_rgba(6,182,212,0.35)]"
                    >
                      <MessageCircle className="w-6 h-6" />
                    </motion.button>
                    <span className="text-[11px] font-extrabold text-white mt-1">
                      {reel.comments?.length || 0}
                    </span>
                  </div>

                  {/* Share Button */}
                  <motion.button
                    whileHover={{ scale: 1.15 }}
                    whileTap={{ scale: 0.9 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                    onClick={() => handleShare(reel._id)}
                    className="p-3 rounded-full bg-black/60 border border-white/20 text-purple-400 hover:bg-black/80 backdrop-blur-xl shadow-[0_0_15px_rgba(168,85,247,0.35)]"
                  >
                    <Share2 className="w-6 h-6" />
                  </motion.button>
                </div>

                {/* Comment Drawer Overlay */}
                <AnimatePresence>
                  {activeCommentDrawer === reel._id && (
                    <motion.div
                      initial={{ y: '100%' }}
                      animate={{ y: 0 }}
                      exit={{ y: '100%' }}
                      transition={{ type: 'spring', damping: 25 }}
                      className="absolute inset-x-0 bottom-0 max-h-[60%] glass-panel border-t border-purple-500/30 p-4 rounded-t-3xl backdrop-blur-2xl z-30 flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2">
                        <h4 className="font-extrabold text-xs">Reel Comments</h4>
                        <button
                          onClick={() => setActiveCommentDrawer(null)}
                          className="p-1 rounded-full text-slate-400 hover:text-white"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex-1 overflow-y-auto space-y-2 pr-1 mb-3">
                        {(reel.comments || []).map((c, i) => (
                          <div key={i} className="p-2 glass-card rounded-xl border border-white/10 text-xs">
                            <span className="font-extrabold text-purple-400 mr-2">
                              {c.userId?.username || 'User'}:
                            </span>
                            <span className="font-semibold">{c.text}</span>
                          </div>
                        ))}
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={commentInputs[reel._id] || ''}
                          onChange={(e) => setCommentInputs({ ...commentInputs, [reel._id]: e.target.value })}
                          placeholder="Add a comment..."
                          className="flex-1 border border-white/20 rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-purple-500 font-semibold"
                        />
                        <motion.button
                          whileHover={{ scale: 1.04, brightness: 1.15 }}
                          whileTap={{ scale: 0.93 }}
                          transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                          onClick={() => handleAddComment(reel._id)}
                          className="px-4 py-2 bg-purple-600 text-white font-extrabold text-xs rounded-xl hover:bg-purple-500"
                        >
                          Send
                        </motion.button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>

      {/* Post Reel Action Modal */}
      <AnimatePresence>
        {isPostReelOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 25 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 25 }}
              transition={{ type: 'spring', stiffness: 450, damping: 22 }}
              className="relative w-full max-w-md glass-panel rounded-3xl overflow-hidden shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-purple-500/20 pb-3">
                <div className="flex items-center gap-2">
                  <Film className="w-5 h-5 text-purple-400" />
                  <h3 className="font-extrabold text-base">Create & Publish Reel</h3>
                </div>
                <button
                  onClick={() => setIsPostReelOpen(false)}
                  className="p-1 rounded-full text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handlePostReelSubmit} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Reel Caption</label>
                  <textarea
                    rows={2}
                    value={reelCaption}
                    onChange={(e) => setReelCaption(e.target.value)}
                    placeholder="Write a catchy caption..."
                    className="w-full border border-purple-500/20 rounded-xl p-3 text-xs font-semibold placeholder-slate-500 focus:outline-none focus:border-purple-500 resize-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 flex items-center gap-1">
                    <LinkIcon className="w-3.5 h-3.5 text-cyan-400" /> YouTube Shorts / Reel Link
                  </label>
                  <input
                    type="url"
                    value={reelEmbedUrl}
                    onChange={(e) => setReelEmbedUrl(e.target.value)}
                    placeholder="https://www.youtube.com/shorts/..."
                    className="w-full border border-purple-500/20 rounded-xl py-2 px-3 text-xs font-semibold placeholder-slate-500 focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300 flex items-center gap-1">
                    <VideoIcon className="w-3.5 h-3.5 text-purple-400" /> OR Upload Video File (.mp4, .webm)
                  </label>
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    onChange={(e) => setReelFile(e.target.files[0])}
                    className="w-full border border-purple-500/20 rounded-xl p-2 text-xs font-semibold text-slate-400"
                  />
                </div>

                <motion.button
                  whileHover={{ scale: 1.04, brightness: 1.15 }}
                  whileTap={{ scale: 0.93 }}
                  transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                  type="submit"
                  disabled={uploading}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-rose-500 via-purple-600 to-cyan-500 text-white font-extrabold text-xs shadow-lg shadow-purple-500/25 disabled:opacity-50"
                >
                  {uploading ? 'Publishing Reel...' : 'Publish Reel Now'}
                </motion.button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
