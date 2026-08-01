import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, RefreshCw, X, Check, Flame, Send, Users, Sparkles, Newspaper } from 'lucide-react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';

const API_URL = `${import.meta.env.VITE_API_URL || 'https://api-social-fusion.spdwivedi.me'}/api`;

export default function CameraModal({ isOpen, onClose, token, onCapture }) {
  const { showToast } = useToast();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [facingMode, setFacingMode] = useState('user');
  const [capturedImage, setCapturedImage] = useState(null);
  const [error, setError] = useState(null);

  // Destination Selector state: 'snap' | 'feed' | 'story'
  const [destinationTab, setDestinationTab] = useState('snap');
  const [friends, setFriends] = useState([]);
  const [selectedFriends, setSelectedFriends] = useState([]);
  const [postCaption, setPostCaption] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (isOpen) {
      startCamera();
      if (token) fetchFriends();
    } else {
      stopCamera();
      setCapturedImage(null);
      setError(null);
      setSelectedFriends([]);
      setDestinationTab('snap');
      setPostCaption('');
    }
    return () => stopCamera();
  }, [isOpen, facingMode]);

  const fetchFriends = async () => {
    try {
      const res = await axios.get(`${API_URL}/users/friends`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setFriends(res.data || []);
    } catch (err) {
      console.error('Error fetching friends for camera selector:', err);
    }
  };

  const startCamera = async () => {
    stopCamera();
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error('Camera access error:', err);
      setError('Unable to access camera. Please allow camera permissions.');
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
  };

  const handleCapture = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    if (facingMode === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setCapturedImage(dataUrl);
  };

  const toggleFriendSelect = (fId) => {
    if (selectedFriends.includes(fId)) {
      setSelectedFriends(selectedFriends.filter((id) => id !== fId));
    } else {
      setSelectedFriends([...selectedFriends, fId]);
    }
  };

  const handleDispatchMedia = async () => {
    if (!capturedImage) return;
    setSending(true);

    try {
      if (onCapture) {
        onCapture(capturedImage);
      }

      if (token) {
        if (destinationTab === 'snap') {
          if (selectedFriends.length === 0) {
            showToast('Select at least one friend to send direct snap', 'error');
            setSending(false);
            return;
          }
          const res = await axios.post(
            `${API_URL}/snaps/send`,
            { recipientIds: selectedFriends, isStory: false, mediaUrl: capturedImage },
            { headers: { Authorization: `Bearer ${token}` } }
          );
          showToast(res.data.message || 'Snap dispatched!');
        } else if (destinationTab === 'feed') {
          const res = await axios.post(
            `${API_URL}/posts`,
            { content: postCaption || 'Captured via Social Fusion Camera 📷', mediaUrl: capturedImage },
            { headers: { Authorization: `Bearer ${token}` } }
          );
          showToast('Published camera capture directly to Feed!');
        } else if (destinationTab === 'story') {
          const res = await axios.post(
            `${API_URL}/snaps/send`,
            { recipientIds: [], isStory: true, mediaUrl: capturedImage },
            { headers: { Authorization: `Bearer ${token}` } }
          );
          showToast('Published to Snapchat Story Feed! 🔥');
        }
      } else {
        showToast('Media captured successfully!');
      }

      onClose();
    } catch (err) {
      showToast(err.response?.data?.message || 'Media dispatch failed', 'error');
    } finally {
      setSending(false);
    }
  };

  const toggleCamera = () => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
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
          className="relative w-full max-w-md glass-panel rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-purple-500/20 glass-panel">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-cyan-400" />
              <span className="font-extrabold text-sm">
                {capturedImage ? 'Select Destination & Publish' : 'Live Camera Studio'}
              </span>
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

          {/* Camera Viewport / Preview */}
          <div className="relative aspect-video w-full bg-slate-950 flex items-center justify-center overflow-hidden shrink-0">
            {error ? (
              <div className="p-6 text-center text-rose-400 text-sm font-bold">
                <p>{error}</p>
              </div>
            ) : capturedImage ? (
              <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
            ) : (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
              />
            )}
            <canvas ref={canvasRef} className="hidden" />
          </div>

          {/* Controls & Destination Selector */}
          <div className="p-4 glass-panel border-t border-purple-500/20 flex flex-col space-y-4 overflow-y-auto">
            {capturedImage ? (
              <>
                {/* Destination Selector Tabs */}
                <div className="grid grid-cols-3 gap-1 glass-card p-1 rounded-2xl text-[11px] font-extrabold">
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={() => setDestinationTab('snap')}
                    className={`py-2 rounded-xl transition-all flex items-center justify-center gap-1 ${
                      destinationTab === 'snap'
                        ? 'bg-purple-600 text-white shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" /> Direct Snap
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={() => setDestinationTab('feed')}
                    className={`py-2 rounded-xl transition-all flex items-center justify-center gap-1 ${
                      destinationTab === 'feed'
                        ? 'bg-purple-600 text-white shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Newspaper className="w-3.5 h-3.5" /> Public Feed
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={() => setDestinationTab('story')}
                    className={`py-2 rounded-xl transition-all flex items-center justify-center gap-1 ${
                      destinationTab === 'story'
                        ? 'bg-purple-600 text-white shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" /> My Story
                  </motion.button>
                </div>

                {/* Tab 1: Direct Snap Friend Checklist */}
                {destinationTab === 'snap' && (
                  <div className="space-y-2">
                    <label className="text-[11px] font-extrabold uppercase text-purple-400 ml-1">
                      Send to Friends ({selectedFriends.length})
                    </label>
                    <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                      {friends.length === 0 ? (
                        <p className="text-xs text-slate-500 p-2 font-semibold">No friends added yet.</p>
                      ) : (
                        friends.map((f) => {
                          const isSelected = selectedFriends.includes(f._id);
                          return (
                            <motion.button
                              key={f._id}
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.97 }}
                              type="button"
                              onClick={() => toggleFriendSelect(f._id)}
                              className={`w-full flex items-center justify-between p-2 rounded-xl text-xs font-bold border transition-all ${
                                isSelected
                                  ? 'bg-purple-600/30 border-purple-500 text-white shadow-md'
                                  : 'glass-card text-slate-300 hover:bg-purple-500/10'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <img
                                  src={f.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                                  alt={f.username}
                                  className="w-7 h-7 rounded-full object-cover"
                                />
                                <span>{f.username}</span>
                              </div>
                              <div
                                className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                                  isSelected ? 'border-purple-500 bg-purple-500' : 'border-slate-500'
                                }`}
                              >
                                {isSelected && <Check className="w-3 h-3 text-white" />}
                              </div>
                            </motion.button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* Tab 2: Feed Caption Input */}
                {destinationTab === 'feed' && (
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase text-purple-400 ml-1">
                      Feed Post Caption
                    </label>
                    <input
                      type="text"
                      value={postCaption}
                      onChange={(e) => setPostCaption(e.target.value)}
                      placeholder="Write a caption for your post..."
                      className="w-full border border-purple-500/20 rounded-xl py-2 px-3 text-xs font-semibold focus:outline-none focus:border-purple-500"
                    />
                  </div>
                )}

                {/* Tab 3: Story Confirmation */}
                {destinationTab === 'story' && (
                  <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-500 text-xs font-extrabold">
                    🔥 This capture will be published to your 24-hour Snapchat Story Feed!
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2">
                  <motion.button
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.94 }}
                    type="button"
                    onClick={() => setCapturedImage(null)}
                    className="flex-1 py-2.5 rounded-xl glass-card text-xs font-extrabold transition-all flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4" /> Retake
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.94 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                    type="button"
                    onClick={handleDispatchMedia}
                    disabled={sending}
                    className="flex-[2] py-2.5 rounded-xl bg-gradient-to-r from-rose-500 via-purple-600 to-cyan-500 text-white text-xs font-extrabold shadow-lg shadow-purple-500/20 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {sending ? 'Publishing...' : <><Send className="w-4 h-4" /> Publish Now</>}
                  </motion.button>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-around py-2">
                <motion.button
                  whileHover={{ scale: 1.15 }}
                  whileTap={{ scale: 0.9 }}
                  type="button"
                  onClick={toggleCamera}
                  title="Switch Camera"
                  className="p-3 rounded-full glass-card text-purple-400 transition-all"
                >
                  <RefreshCw className="w-5 h-5" />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.15 }}
                  whileTap={{ scale: 0.9 }}
                  type="button"
                  onClick={handleCapture}
                  title="Take Snapshot"
                  className="w-14 h-14 rounded-full bg-gradient-to-tr from-rose-500 via-purple-600 to-cyan-400 p-1 shadow-lg shadow-purple-500/30 flex items-center justify-center"
                >
                  <div className="w-full h-full rounded-full bg-white flex items-center justify-center shadow-inner">
                    <div className="w-10 h-10 rounded-full bg-slate-950" />
                  </div>
                </motion.button>
                <div className="w-11" />
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
