import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Camera, Upload, User, FileText, MapPin, Check, Sparkles } from 'lucide-react';
import axios from 'axios';
import CameraModal from './CameraModal';

const API_URL = `${import.meta.env.VITE_API_URL || 'https://api-social-fusion.spdwivedi.me'}/api/auth`;

export default function ProfileModal({ isOpen, onClose, user, token, onProfileUpdate }) {
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [locationUpdateMode, setLocationUpdateMode] = useState(user?.locationUpdateMode || '5min');
  const [avatarPreview, setAvatarPreview] = useState(user?.avatarUrl || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleCameraCapture = (dataUrl) => {
    fetch(dataUrl)
      .then((res) => res.blob())
      .then((blob) => {
        const file = new File([blob], 'camera_avatar.jpg', { type: 'image/jpeg' });
        setAvatarFile(file);
        setAvatarPreview(dataUrl);
      });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const formData = new FormData();
      formData.append('username', username);
      formData.append('bio', bio);
      formData.append('locationUpdateMode', locationUpdateMode);

      if (avatarFile) {
        formData.append('avatar', avatarFile);
      } else if (avatarPreview) {
        formData.append('avatarUrl', avatarPreview);
      }

      const res = await axios.put(`${API_URL}/profile`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });

      setSuccess('Profile updated successfully!');
      setTimeout(() => {
        onProfileUpdate(res.data.user);
        onClose();
      }, 1000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <AnimatePresence>
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ type: 'spring', stiffness: 500, damping: 25 }}
            className="relative w-full max-w-md glass-panel rounded-3xl overflow-hidden shadow-2xl p-6"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-purple-500/20">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-400" />
                <h3 className="font-extrabold text-lg">Edit Profile</h3>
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

            {error && (
              <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold">
                {error}
              </div>
            )}
            {success && (
              <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
                {success}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Avatar Selector */}
              <div className="flex flex-col items-center gap-3">
                <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-purple-500/50 bg-slate-950 flex items-center justify-center shadow-lg group">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-10 h-10 text-slate-500" />
                  )}
                </div>

                {/* Avatar Actions */}
                <div className="flex gap-2">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.92 }}
                    type="button"
                    onClick={() => setIsCameraOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-purple-500/20 text-xs font-extrabold transition-all text-purple-600 dark:text-purple-300 hover:bg-purple-500/10"
                  >
                    <Camera className="w-3.5 h-3.5 text-cyan-400" /> Camera
                  </motion.button>
                  <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-purple-500/20 text-xs font-extrabold cursor-pointer transition-all text-purple-600 dark:text-purple-300 hover:bg-purple-500/10">
                    <Upload className="w-3.5 h-3.5 text-purple-400" /> Upload
                    <input type="file" accept="image/*" onChange={handleFileSelect} className="hidden" />
                  </label>
                </div>
              </div>

              {/* Username */}
              <div className="space-y-1">
                <label className="text-xs font-extrabold text-slate-300 ml-1">Username</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full border border-purple-500/20 rounded-xl py-2 pl-10 pr-4 text-sm font-semibold focus:border-purple-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Bio */}
              <div className="space-y-1">
                <label className="text-xs font-extrabold text-slate-300 ml-1">Bio / Status</label>
                <div className="relative">
                  <FileText className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full border border-purple-500/20 rounded-xl py-2 pl-10 pr-4 text-sm font-semibold focus:border-purple-500 focus:outline-none resize-none"
                  />
                </div>
              </div>

              {/* Location Update Mode */}
              <div className="space-y-1">
                <label className="text-xs font-extrabold text-slate-300 ml-1">Live Location Refresh Frequency</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: '5min', label: 'Standard (5 min)' },
                    { id: '5sec', label: 'Fast (5 sec)' },
                    { id: 'off', label: 'Disabled (Off)' }
                  ].map((mode) => (
                    <motion.button
                      key={mode.id}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.92 }}
                      type="button"
                      onClick={() => setLocationUpdateMode(mode.id)}
                      className={`py-2 px-2 text-[11px] font-extrabold rounded-xl border transition-all ${
                        locationUpdateMode === mode.id
                          ? 'bg-purple-600/40 border-purple-500 text-white shadow-md'
                          : 'border-white/10 text-slate-400 hover:bg-purple-500/10'
                      }`}
                    >
                      {mode.label}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Submit */}
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                type="submit"
                disabled={loading}
                className="w-full mt-4 py-3 rounded-xl bg-gradient-to-r from-rose-500 via-purple-600 to-cyan-500 text-white font-extrabold text-sm shadow-lg shadow-purple-500/25 transition-all flex items-center justify-center gap-2"
              >
                {loading ? 'Saving...' : 'Save Profile Changes'}
              </motion.button>
            </form>
          </motion.div>
        </div>
      </AnimatePresence>

      <CameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={handleCameraCapture}
      />
    </>
  );
}
