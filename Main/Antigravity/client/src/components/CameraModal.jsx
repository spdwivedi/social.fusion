import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, RefreshCw, X, Check, Flame, Send, Users, Sparkles } from 'lucide-react';
import axios from 'axios';
import { useToast } from '../context/ToastContext';

const API_URL = 'http://localhost:5000/api';

export default function CameraModal({ isOpen, onClose, token, onCapture }) {
  const { showToast } = useToast();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [stream, setStream] = useState(null);
  const [facingMode, setFacingMode] = useState('user');
  const [capturedImage, setCapturedImage] = useState(null);
  const [error, setError] = useState(null);

  // Recipient Selection state
  const [friends, setFriends] = useState([]);
  const [selectedFriends, setSelectedFriends] = useState([]);
  const [addToStory, setAddToStory] = useState(false);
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
      setAddToStory(false);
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

  const handleSendSnap = async () => {
    if (!capturedImage) return;

    if (!addToStory && selectedFriends.length === 0) {
      showToast('Select at least one friend or toggle "Add to My Story"', 'error');
      return;
    }

    setSending(true);
    try {
      if (onCapture) {
        onCapture(capturedImage);
      }

      if (token) {
        const res = await axios.post(
          `${API_URL}/snaps/send`,
          {
            recipientIds: selectedFriends,
            isStory: addToStory,
            mediaUrl: capturedImage
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        showToast(res.data.message || 'Snap dispatched!');
      } else {
        showToast('Photo captured successfully!');
      }

      onClose();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to dispatch snap', 'error');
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
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative w-full max-w-md bg-slate-900 border border-white/10 rounded-3xl overflow-hidden shadow-2xl flex flex-col text-white max-h-[90vh]"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-white/10 bg-slate-950/60">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-cyan-400" />
              <span className="font-bold text-sm">
                {capturedImage ? 'Send Snap & Recipient Selector' : 'Live Camera Capture'}
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Viewport / Preview */}
          <div className="relative aspect-video w-full bg-slate-950 flex items-center justify-center overflow-hidden shrink-0">
            {error ? (
              <div className="p-6 text-center text-rose-400 text-sm">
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

          {/* Controls & Recipient Checklist */}
          <div className="p-4 bg-slate-950/90 border-t border-white/10 flex flex-col space-y-4 overflow-y-auto">
            {capturedImage ? (
              <>
                {/* Story Toggle */}
                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-900 border border-white/5">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <Flame className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <span>Add to My Story Feed</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={addToStory}
                    onChange={(e) => setAddToStory(e.target.checked)}
                    className="w-4 h-4 accent-purple-500"
                  />
                </div>

                {/* Send to Friends Checklist */}
                {friends.length > 0 && (
                  <div className="space-y-2">
                    <label className="text-[11px] font-bold uppercase text-slate-400 ml-1">
                      Send Direct Snap to Friends ({selectedFriends.length})
                    </label>
                    <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                      {friends.map((f) => {
                        const isSelected = selectedFriends.includes(f._id);
                        return (
                          <button
                            key={f._id}
                            type="button"
                            onClick={() => toggleFriendSelect(f._id)}
                            className={`w-full flex items-center justify-between p-2 rounded-xl text-xs font-semibold border transition-all ${
                              isSelected
                                ? 'bg-purple-600/20 border-purple-500 text-white'
                                : 'bg-slate-900 border-white/5 text-slate-300 hover:bg-slate-800'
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
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setCapturedImage(null)}
                    className="flex-1 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold transition-all flex items-center justify-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4" /> Retake
                  </button>
                  <button
                    type="button"
                    onClick={handleSendSnap}
                    disabled={sending}
                    className="flex-[2] py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 text-white text-xs font-extrabold shadow-lg shadow-purple-500/20 hover:scale-105 transition-all flex items-center justify-center gap-2"
                  >
                    {sending ? 'Dispatching...' : <><Send className="w-4 h-4" /> Send Snap Now</>}
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-around py-2">
                <button
                  type="button"
                  onClick={toggleCamera}
                  title="Switch Camera"
                  className="p-3 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 transition-all"
                >
                  <RefreshCw className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleCapture}
                  title="Take Snapshot"
                  className="w-14 h-14 rounded-full bg-gradient-to-tr from-purple-500 via-indigo-500 to-cyan-400 p-1 shadow-lg shadow-purple-500/30 hover:scale-105 transition-all flex items-center justify-center"
                >
                  <div className="w-full h-full rounded-full bg-white flex items-center justify-center shadow-inner">
                    <div className="w-10 h-10 rounded-full bg-slate-900" />
                  </div>
                </button>
                <div className="w-11" />
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
