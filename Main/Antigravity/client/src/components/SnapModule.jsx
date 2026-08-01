import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Plus, Eye, Clock, X, Flame, Check } from 'lucide-react';
import axios from 'axios';
import CameraModal from './CameraModal';

const API_URL = `${import.meta.env.VITE_API_URL || 'https://api-social-fusion.spdwivedi.me'}/api`;

export default function SnapModule({ currentUser, token }) {
  const [snaps, setSnaps] = useState([]);
  const [activeSnapIndex, setActiveSnapIndex] = useState(null);
  const [progress, setProgress] = useState(0);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) fetchActiveSnaps();
  }, [token]);

  useEffect(() => {
    let interval;
    if (activeSnapIndex !== null && snaps.length > 0) {
      setProgress(0);
      interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            handleNextSnap();
            return 0;
          }
          return prev + 2;
        });
      }, 100);
    }
    return () => clearInterval(interval);
  }, [activeSnapIndex, snaps]);

  const fetchActiveSnaps = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/snaps/active`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSnaps(res.data || []);
    } catch (err) {
      console.error('Error fetching active snaps:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenSnap = (index) => {
    setActiveSnapIndex(index);
    setSnaps((prev) =>
      prev.map((s, i) => (i === index ? { ...s, viewed: true } : s))
    );
  };

  const handleNextSnap = () => {
    if (activeSnapIndex !== null && activeSnapIndex < snaps.length - 1) {
      setActiveSnapIndex(activeSnapIndex + 1);
    } else {
      setActiveSnapIndex(null);
    }
  };

  const handlePrevSnap = () => {
    if (activeSnapIndex !== null && activeSnapIndex > 0) {
      setActiveSnapIndex(activeSnapIndex - 1);
    }
  };

  return (
    <div className="h-full w-full flex flex-col bg-slate-900/40 rounded-3xl border border-white/10 p-6 backdrop-blur-xl space-y-6 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-extrabold text-2xl text-white flex items-center gap-2">
            <Flame className="w-6 h-6 text-amber-400 fill-amber-400" /> Ephemeral Snaps & Stories
          </h3>
          <p className="text-slate-400 text-xs mt-1">
            Real-time auto-destructing media with audit log archiving
          </p>
        </div>

        <button
          onClick={() => setIsCameraOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white font-bold text-xs shadow-lg shadow-amber-500/20 hover:scale-105 transition-all"
        >
          <Camera className="w-4 h-4" /> Create Snap
        </button>
      </div>

      {/* Stories Carousel Bar */}
      <div className="p-4 bg-slate-950/60 rounded-3xl border border-white/10 flex items-center gap-4 overflow-x-auto">
        <button
          onClick={() => setIsCameraOpen(true)}
          className="flex flex-col items-center gap-2 shrink-0 group"
        >
          <div className="relative w-16 h-16 rounded-full border-2 border-dashed border-amber-400/60 p-1 flex items-center justify-center bg-slate-900 group-hover:scale-105 transition-all">
            <Plus className="w-6 h-6 text-amber-400" />
          </div>
          <span className="text-xs font-bold text-slate-300">Add Story</span>
        </button>

        {snaps.map((snap, idx) => {
          const sender = snap.senderId || {};
          return (
            <button
              key={snap._id || idx}
              onClick={() => handleOpenSnap(idx)}
              className="flex flex-col items-center gap-2 shrink-0 group"
            >
              <div
                className={`relative w-16 h-16 rounded-full p-0.5 transition-all group-hover:scale-105 ${
                  snap.viewed
                    ? 'border-2 border-slate-600'
                    : 'bg-gradient-to-tr from-amber-400 via-rose-500 to-purple-600 shadow-md shadow-amber-500/20'
                }`}
              >
                <img
                  src={sender.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                  alt={sender.username || 'User'}
                  className="w-full h-full rounded-full object-cover border-2 border-slate-950"
                />
              </div>
              <span className="text-xs font-semibold text-slate-300 truncate max-w-[70px]">
                {sender.username || 'User'}
              </span>
            </button>
          );
        })}
      </div>

      {/* Snap Feed Cards Grid */}
      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <p className="text-center text-xs text-slate-400 py-12">Loading active snaps...</p>
        ) : snaps.length === 0 ? (
          <div className="bg-slate-900/40 border border-white/10 rounded-3xl p-12 text-center text-slate-400">
            <Flame className="w-12 h-12 mx-auto mb-3 text-amber-400 opacity-60" />
            <h4 className="text-base font-bold text-white mb-1">No Active Snaps</h4>
            <p className="text-xs text-slate-400">Click "Create Snap" to send an ephemeral image or story to your friends!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {snaps.map((snap, idx) => {
              const sender = snap.senderId || {};
              return (
                <motion.div
                  key={snap._id || idx}
                  whileHover={{ scale: 1.02 }}
                  onClick={() => handleOpenSnap(idx)}
                  className="relative aspect-[3/4] rounded-3xl overflow-hidden border border-white/10 cursor-pointer group shadow-xl bg-slate-950"
                >
                  <img
                    src={snap.mediaUrl}
                    alt="Snap"
                    className="w-full h-full object-cover group-hover:scale-105 transition-all duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-black/40 p-4 flex flex-col justify-between">
                    <div className="flex items-center gap-2">
                      <img
                        src={sender.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                        alt={sender.username}
                        className="w-8 h-8 rounded-full object-cover border border-white/20"
                      />
                      <span className="text-xs font-bold text-white shadow-sm">{sender.username || 'User'}</span>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-300">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-400" /> {new Date(snap.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {snap.viewed ? (
                        <span className="text-slate-400 flex items-center gap-1">
                          <Check className="w-3 h-3" /> Viewed
                        </span>
                      ) : (
                        <span className="text-amber-400 font-bold flex items-center gap-1">
                          <Eye className="w-3 h-3" /> Unopened
                        </span>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Full-Screen Snap Viewer Modal */}
      <AnimatePresence>
        {activeSnapIndex !== null && snaps[activeSnapIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-2xl flex items-center justify-center p-4"
          >
            <div className="relative w-full max-w-sm aspect-[9/16] bg-black rounded-3xl overflow-hidden shadow-2xl border border-white/20 flex flex-col justify-between p-4">
              <div className="w-full bg-white/20 h-1 rounded-full overflow-hidden mb-3">
                <div
                  className="bg-amber-400 h-full transition-all duration-100 ease-linear"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="flex items-center justify-between z-10">
                <div className="flex items-center gap-2">
                  <img
                    src={snaps[activeSnapIndex].senderId?.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                    alt={snaps[activeSnapIndex].senderId?.username}
                    className="w-9 h-9 rounded-full object-cover border border-white/20"
                  />
                  <div>
                    <h5 className="font-bold text-xs text-white">{snaps[activeSnapIndex].senderId?.username || 'User'}</h5>
                  </div>
                </div>
                <button
                  onClick={() => setActiveSnapIndex(null)}
                  className="p-1.5 rounded-full bg-black/40 text-white hover:bg-black/60 transition-all"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <img
                src={snaps[activeSnapIndex].mediaUrl}
                alt="Snap"
                className="absolute inset-0 w-full h-full object-cover pointer-events-none"
              />

              <div className="absolute inset-0 flex z-0">
                <div className="w-1/2 h-full" onClick={handlePrevSnap} />
                <div className="w-1/2 h-full" onClick={handleNextSnap} />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <CameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        token={token}
        onCapture={fetchActiveSnaps}
      />
    </div>
  );
}
