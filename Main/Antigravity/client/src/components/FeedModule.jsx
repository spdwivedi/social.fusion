import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Heart, 
  MessageCircle, 
  Share2, 
  Image as ImageIcon, 
  Camera, 
  Send, 
  User, 
  MoreHorizontal, 
  Newspaper 
} from 'lucide-react';
import axios from 'axios';
import CameraModal from './CameraModal';
import { useToast } from '../context/ToastContext';

const API_URL = 'http://localhost:5000/api';

export default function FeedModule({ currentUser, token }) {
  const { showToast } = useToast();
  const [posts, setPosts] = useState([]);
  const [newPostText, setNewPostText] = useState('');
  const [postMedia, setPostMedia] = useState(null);
  const [postFile, setPostFile] = useState(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [activeCommentDrawer, setActiveCommentDrawer] = useState(null);
  const [commentInputs, setCommentInputs] = useState({});
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  useEffect(() => {
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/posts`);
      setPosts(res.data || []);
    } catch (err) {
      console.error('Error fetching posts:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!newPostText.trim() && !postMedia && !postFile) return;

    setPosting(true);
    try {
      const formData = new FormData();
      formData.append('content', newPostText);

      if (postFile) {
        formData.append('media', postFile);
      } else if (postMedia) {
        formData.append('mediaUrl', postMedia);
      }

      const res = await axios.post(`${API_URL}/posts`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      setPosts([res.data, ...posts]);
      setNewPostText('');
      setPostMedia(null);
      setPostFile(null);
      showToast('Post published successfully!');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to create post', 'error');
    } finally {
      setPosting(false);
    }
  };

  const handleToggleLike = async (postId) => {
    if (!token) {
      showToast('Please sign in to like posts', 'info');
      return;
    }
    try {
      const res = await axios.post(
        `${API_URL}/posts/${postId}/like`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setPosts((prev) =>
        prev.map((p) => {
          if (p._id === postId) {
            return {
              ...p,
              likes: res.data.likes,
              isLiked: res.data.isLiked
            };
          }
          return p;
        })
      );
    } catch (err) {
      showToast('Failed to toggle like', 'error');
    }
  };

  const handleAddComment = async (postId) => {
    const text = commentInputs[postId];
    if (!text || !text.trim()) return;

    if (!token) {
      showToast('Please sign in to comment', 'info');
      return;
    }

    try {
      const res = await axios.post(
        `${API_URL}/posts/${postId}/comment`,
        { text: text.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setPosts((prev) => prev.map((p) => (p._id === postId ? res.data : p)));
      setCommentInputs({ ...commentInputs, [postId]: '' });
      showToast('Comment added!');
    } catch (err) {
      showToast('Failed to add comment', 'error');
    }
  };

  const handleShare = (postId) => {
    navigator.clipboard.writeText(`http://localhost:5173/post/${postId}`);
    showToast('Post link copied to clipboard!', 'info');
  };

  return (
    <div className="h-full w-full max-w-3xl mx-auto flex flex-col space-y-6 overflow-y-auto pr-1">
      {/* Post Creation Box */}
      <div className="bg-slate-900/60 rounded-3xl border border-white/10 p-5 backdrop-blur-xl shadow-xl shrink-0">
        <form onSubmit={handleCreatePost} className="space-y-4">
          <div className="flex gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-500 to-cyan-500 flex items-center justify-center font-bold text-white overflow-hidden shrink-0 border border-white/10">
              {currentUser?.avatarUrl ? (
                <img src={currentUser.avatarUrl} alt={currentUser.username} className="w-full h-full object-cover" />
              ) : (
                (currentUser?.username || 'G').charAt(0).toUpperCase()
              )}
            </div>
            <textarea
              rows={3}
              value={newPostText}
              onChange={(e) => setNewPostText(e.target.value)}
              placeholder={`What's on your mind, ${currentUser?.username || 'Guest'}?`}
              className="w-full bg-slate-950/80 border border-white/10 rounded-2xl p-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 resize-none transition-all"
            />
          </div>

          {/* Attached Media Preview */}
          {postMedia && (
            <div className="relative w-full max-h-60 rounded-2xl overflow-hidden border border-white/10">
              <img src={postMedia} alt="Preview" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={() => { setPostMedia(null); setPostFile(null); }}
                className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80"
              >
                ✕
              </button>
            </div>
          )}

          {/* Action Row */}
          <div className="flex items-center justify-between pt-2 border-t border-white/5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsCameraOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-cyan-400 transition-all"
              >
                <Camera className="w-4 h-4" /> Camera
              </button>
              <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-purple-400 cursor-pointer transition-all">
                <ImageIcon className="w-4 h-4" /> Photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    if (e.target.files[0]) {
                      setPostFile(e.target.files[0]);
                      setPostMedia(URL.createObjectURL(e.target.files[0]));
                    }
                  }}
                  className="hidden"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={posting}
              className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xs shadow-lg shadow-purple-500/25 hover:scale-105 transition-all disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> {posting ? 'Posting...' : 'Post Feed'}
            </button>
          </div>
        </form>
      </div>

      {/* Posts Stream */}
      <div className="space-y-6">
        {loading ? (
          <p className="text-center text-xs text-slate-400 py-12">Loading real-time feed...</p>
        ) : posts.length === 0 ? (
          <div className="bg-slate-900/40 border border-white/10 rounded-3xl p-12 text-center text-slate-400">
            <Newspaper className="w-12 h-12 mx-auto mb-3 text-purple-400 opacity-60" />
            <h4 className="text-base font-bold text-white mb-1">No Posts Yet</h4>
            <p className="text-xs text-slate-400">Be the first to share an update, photo, or camera snapshot!</p>
          </div>
        ) : (
          posts.map((post) => {
            const author = post.authorId || {};
            const isLiked = Array.isArray(post.likes) && post.likes.includes(currentUser?._id);

            return (
              <motion.div
                key={post._id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-slate-900/60 rounded-3xl border border-white/10 p-6 backdrop-blur-xl shadow-xl space-y-4"
              >
                {/* Author Bar */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img
                      src={author.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                      alt={author.username}
                      className="w-10 h-10 rounded-full object-cover border border-white/10"
                    />
                    <div>
                      <h4 className="font-bold text-sm text-white flex items-center gap-1.5">
                        {author.username || 'Anonymous'}
                        {author.role === 'developer' && (
                          <span className="px-1.5 py-0.5 text-[9px] font-extrabold rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                            DEV
                          </span>
                        )}
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        {new Date(post.createdAt).toLocaleDateString()} at {new Date(post.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  <button className="text-slate-400 hover:text-white p-1">
                    <MoreHorizontal className="w-5 h-5" />
                  </button>
                </div>

                {/* Post Content */}
                {post.content && <p className="text-sm text-slate-200 leading-relaxed">{post.content}</p>}

                {/* Post Image */}
                {post.mediaUrls && post.mediaUrls.length > 0 && (
                  <div className="rounded-2xl overflow-hidden border border-white/10 max-h-[450px]">
                    <img src={post.mediaUrls[0]} alt="Post Attachment" className="w-full h-full object-cover" />
                  </div>
                )}

                {/* Engagement Controls */}
                <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs font-semibold text-slate-400">
                  <button
                    onClick={() => handleToggleLike(post._id)}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all ${
                      isLiked ? 'text-rose-500 bg-rose-500/10' : 'hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-500' : ''}`} />
                    <span>{post.likes?.length || 0} Likes</span>
                  </button>

                  <button
                    onClick={() => setActiveCommentDrawer(activeCommentDrawer === post._id ? null : post._id)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-slate-800 hover:text-white transition-all"
                  >
                    <MessageCircle className="w-4 h-4 text-cyan-400" />
                    <span>{post.comments?.length || 0} Comments</span>
                  </button>

                  <button
                    onClick={() => handleShare(post._id)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-slate-800 hover:text-white transition-all"
                  >
                    <Share2 className="w-4 h-4 text-purple-400" />
                    <span>Share</span>
                  </button>
                </div>

                {/* Comment Drawer */}
                {activeCommentDrawer === post._id && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="pt-3 border-t border-white/5 space-y-3"
                  >
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {(post.comments || []).map((c, i) => (
                        <div key={i} className="bg-slate-950/60 p-2.5 rounded-xl border border-white/5 text-xs">
                          <span className="font-bold text-purple-400 mr-2">
                            {c.userId?.username || 'User'}:
                          </span>
                          <span className="text-slate-300">{c.text}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={commentInputs[post._id] || ''}
                        onChange={(e) => setCommentInputs({ ...commentInputs, [post._id]: e.target.value })}
                        placeholder="Write a comment..."
                        className="flex-1 bg-slate-950 border border-white/10 rounded-xl py-2 px-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
                      />
                      <button
                        onClick={() => handleAddComment(post._id)}
                        className="px-4 py-2 bg-purple-600 text-white font-bold text-xs rounded-xl hover:bg-purple-500 transition-all"
                      >
                        Reply
                      </button>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            );
          })
        )}
      </div>

      <CameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        token={token}
        onCapture={(dataUrl) => setPostMedia(dataUrl)}
      />
    </div>
  );
}
