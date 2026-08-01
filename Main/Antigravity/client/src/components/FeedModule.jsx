import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
 Heart, 
 MessageCircle, 
 Share2, 
 Image as ImageIcon, 
 Video as VideoIcon,
 Camera, 
 Send, 
 User, 
 MoreHorizontal,
  X, 
  Newspaper,
  Trash2,
  Edit3
} from 'lucide-react';
import axios from 'axios';
import CameraModal from './CameraModal';
import { useToast } from '../context/ToastContext';

const API_URL = `${import.meta.env.VITE_API_URL || 'https://api-social-fusion.spdwivedi.me'}/api`;

 export default function FeedModule({ currentUser, token, onSelectUser, socket }) {
  const { showToast } = useToast();
  const [posts, setPosts] = useState([]);
 const [newPostText, setNewPostText] = useState('');
 const [postMedia, setPostMedia] = useState(null);
 const [postFile, setPostFile] = useState(null);
 const [isVideo, setIsVideo] = useState(false);
 const [isCameraOpen, setIsCameraOpen] = useState(false);
 const [activePostDetail, setActivePostDetail] = useState(null);
 const [commentInputs, setCommentInputs] = useState({});
 const [loading, setLoading] = useState(true);
 const [posting, setPosting] = useState(false);

 // Double tap heart animation state
 const [heartAnimPostId, setHeartAnimPostId] = useState(null);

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
 setIsVideo(false);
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

 const handleDoubleTapMedia = (postId) => {
 setHeartAnimPostId(postId);
 handleToggleLike(postId);
 setTimeout(() => setHeartAnimPostId(null), 1000);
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
  if (activePostDetail && activePostDetail._id === postId) {
    setActivePostDetail(res.data);
  }
  setCommentInputs({ ...commentInputs, [postId]: '' });
  showToast('Comment added!');
  } catch (err) {
  showToast('Failed to add comment', 'error');
  }
  };

  const handleDeletePost = async (postId) => {
    if (!window.confirm('Are you sure you want to delete this post?')) return;
    try {
      await axios.delete(`${API_URL}/posts/${postId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPosts((prev) => prev.filter(p => p._id !== postId));
      if (activePostDetail && activePostDetail._id === postId) setActivePostDetail(null);
      if (socket) socket.emit('delete_post', { postId });
      showToast('Post deleted', 'success');
    } catch (err) {
      showToast('Failed to delete post', 'error');
    }
  };

  const handleEditPost = async (postId, oldContent) => {
    const newContent = window.prompt('Edit post caption:', oldContent);
    if (newContent === null || newContent.trim() === oldContent) return;
    try {
      const res = await axios.put(`${API_URL}/posts/${postId}`, { content: newContent.trim() }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPosts((prev) => prev.map(p => p._id === postId ? res.data : p));
      if (activePostDetail && activePostDetail._id === postId) setActivePostDetail(res.data);
      showToast('Post updated', 'success');
    } catch (err) {
      showToast('Failed to edit post', 'error');
    }
  };

  const handleDeleteComment = async (postId, commentId) => {
    try {
      const res = await axios.delete(`${API_URL}/posts/${postId}/comment/${commentId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPosts((prev) => prev.map(p => p._id === postId ? res.data : p));
      if (activePostDetail && activePostDetail._id === postId) setActivePostDetail(res.data);
      showToast('Comment deleted', 'success');
    } catch (err) {
      showToast('Failed to delete comment', 'error');
    }
  };

  useEffect(() => {
    if (socket) {
      socket.on('post_deleted', ({ postId }) => {
        setPosts((prev) => prev.filter(p => p._id !== postId));
        if (activePostDetail && activePostDetail._id === postId) setActivePostDetail(null);
      });
    }
    return () => {
      if (socket) socket.off('post_deleted');
    };
  }, [socket, activePostDetail]);

  const handleShare = (postId) => {
 navigator.clipboard.writeText(`${window.location.origin}/post/${postId}`);
 showToast('Post link copied to clipboard!', 'info');
 };

 return (
 <div className="h-full w-full max-w-xl mx-auto flex flex-col space-y-6 overflow-y-auto pr-1">
 {/* Post Creation Card */}
 <div className="bg-amber-100/30 border-white/50 dark:border-slate-800/60 backdrop-blur-2xl text-slate-950 shadow-2xl shadow-orange-500/10 dark:bg-slate-950/60 dark:border-slate-800/60 dark:text-slate-100 rounded-3xl p-5 shadow-2xl shrink-0">
 <form onSubmit={handleCreatePost} className="space-y-4">
 <div className="flex gap-3">
 <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-purple-500 to-cyan-500 flex items-center justify-center font-extrabold text-white overflow-hidden shrink-0 border-2 border-white/20">
 {currentUser?.avatarUrl ? (
 <img src={currentUser.avatarUrl} alt={currentUser.username} className="w-full h-full object-cover"/>
 ) : (
 (currentUser?.username || 'G').charAt(0).toUpperCase()
 )}
 </div>
 <textarea
 rows={3}
 value={newPostText}
 onChange={(e) => setNewPostText(e.target.value)}
 placeholder={`What's on your mind, ${currentUser?.username || 'Guest'}?`}
 className="w-full bg-white/70 dark:bg-slate-950/70 border border-white/90 dark:border-slate-800 text-slate-950 dark:text-slate-100 placeholder-slate-500 font-medium snappy-transition rounded-2xl p-3 text-sm font-semibold focus:outline-none focus:border-purple-500 resize-none transition-all"
 />
 </div>

 {/* Attached Media Preview */}
 {postMedia && (
 <div className="relative w-full max-h-64 rounded-2xl overflow-hidden bg-white/70 dark:bg-slate-950/70 border border-white/90 dark:border-slate-800 text-slate-950 dark:text-slate-100 placeholder-slate-500 font-medium snappy-transition ">
 {isVideo ? (
 <video src={postMedia} controls className="w-full max-h-64 object-contain"/>
 ) : (
 <img src={postMedia} alt="Preview"className="w-full h-full object-cover"/>
 )}
 <button
 type="button"
 onClick={() => { setPostMedia(null); setPostFile(null); setIsVideo(false); }}
 className="absolute top-2 right-2 p-1.5 rounded-full text-white hover: z-10"
 >
 ✕
 </button>
 </div>
 )}

 {/* Action Row */}
 <div className="flex items-center justify-between pt-2 border-t border-purple-500/10">
 <div className="flex items-center gap-2">
 <motion.button
 whileHover={{ scale: 1.04, brightness: 1.15 }}
 whileTap={{ scale: 0.93 }}
 transition={{ type: 'spring', stiffness: 450, damping: 22 }}
 type="button"
 onClick={() => setIsCameraOpen(true)}
 className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-xs font-extrabold text-cyan-500 transition-all"
 >
 <Camera className="w-4 h-4"/> Camera
 </motion.button>
 <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 text-xs font-extrabold text-purple-400 cursor-pointer transition-all">
 <ImageIcon className="w-4 h-4"/> Image / Video
 <input
 type="file"
 accept="image/*,video/mp4,video/webm"
 onChange={(e) => {
 const file = e.target.files[0];
 if (file) {
 setPostFile(file);
 setPostMedia(URL.createObjectURL(file));
 setIsVideo(file.type.startsWith('video/'));
 }
 }}
 className="hidden"
 />
 </label>
 </div>

 <motion.button
 whileHover={{ scale: 1.04, brightness: 1.15 }}
 whileTap={{ scale: 0.93 }}
 transition={{ type: 'spring', stiffness: 450, damping: 22 }}
 type="submit"
 disabled={posting}
 className="flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-rose-500 via-purple-600 to-cyan-500 text-white font-extrabold text-xs shadow-lg shadow-purple-500/25 disabled:opacity-50"
 >
 <Send className="w-3.5 h-3.5"/> {posting ? 'Posting...' : 'Post Feed'}
 </motion.button>
 </div>
 </form>
 </div>

 {/* Posts Stream */}
 <div className="space-y-6">
 {loading ? (
 <p className="text-center text-xs text-slate-400 py-12 font-bold">Loading real-time feed...</p>
 ) : posts.length === 0 ? (
 <div className="bg-amber-100/30 border-white/50 dark:border-slate-800/60 backdrop-blur-2xl text-slate-950 shadow-2xl shadow-orange-500/10 dark:bg-slate-950/60 dark:border-slate-800/60 dark:text-slate-100 rounded-3xl p-12 text-center">
 <Newspaper className="w-12 h-12 mx-auto mb-3 text-purple-400 opacity-60"/>
 <h4 className="text-base font-extrabold mb-1">No Posts Yet</h4>
 <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Be the first to share an update, photo, video, or camera snapshot!</p>
 </div>
 ) : (
 posts.map((post) => {
 const author = post.authorId || {};
 const isLiked = Array.isArray(post.likes) && post.likes.includes(currentUser?._id);
 const mediaUrl = post.mediaUrls && post.mediaUrls[0];
 const isMediaVideo = mediaUrl && (mediaUrl.endsWith('.mp4') || mediaUrl.endsWith('.webm') || mediaUrl.includes('video'));

 return (
 <motion.div
 key={post._id}
 initial={{ opacity: 0, y: 15 }}
 animate={{ opacity: 1, y: 0 }}
 className="bg-amber-100/30 border-white/50 dark:border-slate-800/60 backdrop-blur-2xl text-slate-950 shadow-2xl shadow-orange-500/10 dark:bg-slate-950/60 dark:border-slate-800/60 dark:text-slate-100 rounded-3xl p-6 shadow-2xl space-y-4 hover:border-purple-500/50 transition-all font-medium"
 >
 {/* Author Bar */}
 <div className="flex items-center justify-between">
 <div
 onClick={() => onSelectUser && author._id && onSelectUser(author._id)}
 className="flex items-center gap-3 cursor-pointer group"
 >
 <img
 src={author.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
 alt={author.username}
 className="w-10 h-10 rounded-full object-cover border-2 border-purple-500/40 group-hover:border-purple-600 transition-all"
 />
 <div>
 <h4 className="font-extrabold text-sm flex items-center gap-1.5 group-hover:text-purple-500 transition-all text-slate-950 font-bold dark:text-slate-100">
 {author.username || 'Anonymous'}
 {author.role === 'developer' && (
 <span className="px-1.5 py-0.5 text-[9px] font-extrabold rounded bg-purple-500/20 text-purple-400 border border-purple-500/30">
 DEV
 </span>
 )}
 </h4>
 <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
 {new Date(post.createdAt).toLocaleDateString()} at {new Date(post.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
 </p>
 </div>
 </div>
 {((currentUser && author._id === currentUser._id) || currentUser?.role === 'admin') && (
   <div className="flex items-center gap-2">
     <button onClick={(e) => { e.stopPropagation(); handleEditPost(post._id, post.content); }} className="text-slate-400 hover:text-cyan-500 p-1 transition-colors" title="Edit Post">
       <Edit3 className="w-4 h-4"/>
     </button>
     <button onClick={(e) => { e.stopPropagation(); handleDeletePost(post._id); }} className="text-slate-400 hover:text-rose-500 p-1 transition-colors" title="Delete Post">
       <Trash2 className="w-4 h-4"/>
     </button>
   </div>
 )}
 </div>

 {/* Post Content */}
 {post.content && <p className="text-sm font-semibold leading-relaxed text-slate-950 font-bold dark:text-slate-100">{post.content}</p>}

 {/* Post Image with Double-Tap Animated Heart Overlay */}
 {mediaUrl && (
 <div
 onClick={() => setActivePostDetail(post)}
                onDoubleClick={(e) => { e.stopPropagation(); handleDoubleTapMedia(post._id); }}
 className="rounded-2xl overflow-hidden bg-white/70 dark:bg-slate-950/70 border border-white/90 dark:border-slate-800 text-slate-950 dark:text-slate-100 placeholder-slate-500 font-medium snappy-transition max-h-[480px] flex items-center justify-center relative cursor-pointer group shadow-lg"
 >
 {isMediaVideo ? (
 <video src={mediaUrl} controls className="w-full max-h-[480px] object-contain"/>
 ) : (
 <img src={mediaUrl} alt="Post Attachment"className="w-full h-full object-cover"/>
 )}

 <AnimatePresence>
 {heartAnimPostId === post._id && (
 <motion.div
 initial={{ opacity: 0, scale: 0.5 }}
 animate={{ opacity: 1, scale: 1.4 }}
 exit={{ opacity: 0, scale: 0.8 }}
 className="absolute pointer-events-none"
 >
 <Heart className="w-24 h-24 text-rose-500 fill-rose-500 drop-shadow-[0_0_25px_#f43f5e]"/>
 </motion.div>
 )}
 </AnimatePresence>
 </div>
 )}

 {/* Engagement Controls */}
 <div className="flex items-center justify-between pt-3 border-t border-purple-500/10 text-xs font-bold text-slate-600 dark:text-slate-400">
 <motion.button
 whileHover={{ scale: 1.04, brightness: 1.15 }}
 whileTap={{ scale: 0.93 }}
 transition={{ type: 'spring', stiffness: 450, damping: 22 }}
 onClick={() => handleToggleLike(post._id)}
 className={`flex items-center gap-2 px-3 py-1.5 rounded-xl transition-all ${
 isLiked ? 'text-rose-500 bg-rose-500/10' : 'hover:bg-purple-500/10 font-bold'
 }`}
 >
 <Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-500' : ''}`} />
 <span>{post.likes?.length || 0} Likes</span>
 </motion.button>

 <motion.button
 whileHover={{ scale: 1.04, brightness: 1.15 }}
 whileTap={{ scale: 0.93 }}
 transition={{ type: 'spring', stiffness: 450, damping: 22 }}
 onClick={() => setActivePostDetail(post)}
 className="flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-purple-500/10 font-bold transition-all"
 >
 <MessageCircle className="w-4 h-4 text-cyan-500"/>
 <span>{post.comments?.length || 0} Comments</span>
 </motion.button>

 <motion.button
 whileHover={{ scale: 1.04, brightness: 1.15 }}
 whileTap={{ scale: 0.93 }}
 transition={{ type: 'spring', stiffness: 450, damping: 22 }}
 onClick={() => handleShare(post._id)}
 className="flex items-center gap-2 px-3 py-1.5 rounded-xl hover:bg-purple-500/10 font-bold transition-all"
 >
 <Share2 className="w-4 h-4 text-purple-500"/>
 <span>Share</span>
 </motion.button>
 </div>

 </motion.div>
 );
 })
 )}
 </div>

 
      {/* Facebook-style Post Detail Modal */}
      <AnimatePresence>
        {activePostDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-6 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="w-full h-full md:max-w-5xl md:h-[85vh] bg-white dark:bg-slate-950 flex flex-col md:flex-row md:rounded-3xl overflow-hidden shadow-2xl relative"
            >
              {/* Close Button Mobile */}
              <button
                onClick={() => setActivePostDetail(null)}
                className="md:hidden absolute top-4 right-4 z-50 p-2 rounded-full bg-black/50 text-white"
              >
                <X className="w-5 h-5"/>
              </button>

              {/* Media Section (Left on Desktop, Top on Mobile) */}
              <div className="flex-1 bg-black flex items-center justify-center relative min-h-[40vh] md:min-h-full">
                {activePostDetail.mediaUrls && activePostDetail.mediaUrls[0] ? (
                  (activePostDetail.mediaUrls[0].endsWith('.mp4') || activePostDetail.mediaUrls[0].endsWith('.webm')) ? (
                    <video src={activePostDetail.mediaUrls[0]} controls autoPlay className="w-full h-full object-contain"/>
                  ) : (
                    <img src={activePostDetail.mediaUrls[0]} className="w-full h-full object-contain" />
                  )
                ) : (
                   <div className="text-slate-500 font-bold">No Media</div>
                )}
              </div>

              {/* Sidebar Section (Right on Desktop, Bottom on Mobile) */}
              <div className="w-full md:w-[400px] flex flex-col bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-[60vh] md:h-full">
                <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img src={activePostDetail.authorId?.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'} className="w-10 h-10 rounded-full"/>
                    <span className="font-extrabold text-sm text-slate-900 dark:text-white">{activePostDetail.authorId?.username || 'User'}</span>
                  </div>
                  <button onClick={() => setActivePostDetail(null)} className="hidden md:block p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500">
                    <X className="w-5 h-5"/>
                  </button>
                </div>
                
                <div className="p-4 border-b border-slate-200 dark:border-slate-800">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{activePostDetail.content}</p>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {(activePostDetail.comments || []).map((c, i) => (
                    <div key={i} className="flex gap-2">
                      <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-800 shrink-0 overflow-hidden">
                        <img src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80" className="w-full h-full object-cover"/>
                      </div>
                      <div className="bg-slate-100 dark:bg-slate-800 p-2.5 rounded-2xl rounded-tl-none group relative w-full">
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="font-extrabold text-xs text-slate-900 dark:text-white mr-2">{c.userId?.username || 'User'}</span>
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">{c.text}</span>
                          </div>
                          {((currentUser && c.userId?._id === currentUser._id) || (currentUser && activePostDetail.authorId?._id === currentUser._id) || currentUser?.role === 'admin') && (
                            <button 
                              onClick={() => handleDeleteComment(activePostDetail._id, c._id)}
                              className="opacity-0 group-hover:opacity-100 text-rose-500 hover:text-rose-600 transition-opacity p-1"
                              title="Delete Comment"
                            >
                              <Trash2 className="w-3.5 h-3.5"/>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="p-4 border-t border-slate-200 dark:border-slate-800">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={commentInputs[activePostDetail._id] || ''}
                      onChange={(e) => setCommentInputs({ ...commentInputs, [activePostDetail._id]: e.target.value })}
                      placeholder="Add a comment..."
                      className="flex-1 bg-slate-100 dark:bg-slate-800 rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-purple-500 font-semibold dark:text-white"
                    />
                    <button
                      onClick={async () => {
                        await handleAddComment(activePostDetail._id);
                        // Optimistically update activePostDetail if needed
                      }}
                      className="px-4 py-2 bg-purple-600 text-white font-extrabold text-xs rounded-xl hover:bg-purple-500"
                    >
                      Post
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
  
      <CameraModal
 isOpen={isCameraOpen}
 onClose={() => setIsCameraOpen(false)}
 token={token}
 onCapture={(dataUrl) => setPostMedia(dataUrl)}
 />
 </div>
 );
}
