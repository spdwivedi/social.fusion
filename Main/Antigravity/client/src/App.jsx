import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageSquare, 
  Camera, 
  Newspaper, 
  MapPin, 
  LogOut, 
  Wifi, 
  User as UserIcon, 
  ShieldCheck, 
  Circle,
  Activity,
  Layers,
  Settings,
  Flame,
  Moon,
  Sun,
  Search,
  UserPlus,
  Compass,
  Sparkles,
  LogIn,
  Users
} from 'lucide-react';
import axios from 'axios';
import io from 'socket.io-client';

import Auth from './components/Auth';
import ProfileModal from './components/ProfileModal';
import SettingsModal from './components/SettingsModal';
import FriendsModal from './components/FriendsModal';
import CameraModal from './components/CameraModal';
import ChatModule from './components/ChatModule';
import FeedModule from './components/FeedModule';
import MapModule from './components/MapModule';
import { useTheme } from './context/ThemeContext';
import { useToast } from './context/ToastContext';

const API_URL = 'http://localhost:5000/api';
const SOCKET_URL = 'http://localhost:5000';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const [token, setToken] = useState(localStorage.getItem('sf_token') || '');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [guestMode, setGuestMode] = useState(false);
  const [exploreData, setExploreData] = useState(null);

  const [activeTab, setActiveTab] = useState('chats');
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  // Modals
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isFriendsOpen, setIsFriendsOpen] = useState(false);
  const [isGlobalCameraOpen, setIsGlobalCameraOpen] = useState(false);

  // Global Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (token) {
      fetchUserProfile(token);
    } else {
      fetchPublicExplore();
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (searchQuery.trim().length > 0 && token) {
      const timer = setTimeout(async () => {
        setIsSearching(true);
        try {
          const res = await axios.get(`${API_URL}/users/search?q=${searchQuery}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setSearchResults(res.data);
        } catch (err) {
          console.error('Search error:', err);
        } finally {
          setIsSearching(false);
        }
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setSearchResults([]);
    }
  }, [searchQuery, token]);

  useEffect(() => {
    if (user && token) {
      const newSocket = io(SOCKET_URL, {
        auth: { userId: user._id }
      });

      newSocket.on('connect', () => setIsConnected(true));
      newSocket.on('disconnect', () => setIsConnected(false));
      setSocket(newSocket);

      return () => newSocket.disconnect();
    }
  }, [user, token]);

  const fetchUserProfile = async (authToken) => {
    try {
      const res = await axios.get(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      setUser(res.data);
      setGuestMode(false);
    } catch (err) {
      console.error('Failed to fetch profile:', err);
      handleLogout();
    } finally {
      setLoading(false);
    }
  };

  const fetchPublicExplore = async () => {
    try {
      const res = await axios.get(`${API_URL}/public/explore`);
      setExploreData(res.data);
    } catch (err) {
      console.error('Failed to fetch public explore feed:', err);
    }
  };

  const handleAuthSuccess = (newToken, userProfile) => {
    localStorage.setItem('sf_token', newToken);
    setToken(newToken);
    setUser(userProfile);
    setGuestMode(false);
    showToast(`Welcome back, ${userProfile.username}!`);
  };

  const handleLogout = () => {
    localStorage.removeItem('sf_token');
    setToken('');
    setUser(null);
    if (socket) socket.disconnect();
    showToast('Signed out', 'info');
  };

  const handleAddFriend = async (friendId) => {
    if (!token) return;
    try {
      const res = await axios.post(
        `${API_URL}/users/add-friend`,
        { friendId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      showToast(res.data.message || 'Friend request sent!');
      setSearchQuery('');
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to add friend', 'error');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-white font-sans">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full mb-4"
        />
        <p className="text-slate-400 text-sm font-medium">Loading Social Fusion...</p>
      </div>
    );
  }

  if ((!token || !user) && !guestMode) {
    return (
      <div className="relative">
        <div className="fixed top-4 right-4 z-50">
          <button
            onClick={() => setGuestMode(true)}
            className="px-4 py-2 rounded-xl bg-purple-600/30 border border-purple-500/40 text-purple-300 hover:text-white font-bold text-xs shadow-lg backdrop-blur-md"
          >
            Explore as Guest Preview Mode
          </button>
        </div>
        <Auth onAuthSuccess={handleAuthSuccess} />
      </div>
    );
  }

  const navItems = [
    { id: 'chats', label: 'Chats', icon: MessageSquare, color: 'text-emerald-400' },
    { id: 'feed', label: 'Feed', icon: Newspaper, color: 'text-blue-400' },
    { id: 'map', label: 'Live Map', icon: MapPin, color: 'text-rose-400' }
  ];

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex flex-col font-sans overflow-hidden">
      {/* Top Header */}
      <header className="h-16 bg-slate-900/80 backdrop-blur-xl border-b border-white/10 px-6 flex items-center justify-between sticky top-0 z-30 shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 shadow-lg shadow-purple-500/20">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
            social.fusion
          </span>

          {guestMode && (
            <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold animate-pulse">
              Guest Preview Mode
            </span>
          )}
        </div>

        {/* Global Search Bar */}
        {!guestMode && user && (
          <div className="relative hidden md:block w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users by name, email..."
              className="w-full bg-slate-950/80 border border-white/10 rounded-2xl py-2 pl-10 pr-4 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-all"
            />

            {searchQuery.trim().length > 0 && (
              <div className="absolute top-12 left-0 right-0 bg-slate-900 border border-white/10 rounded-2xl p-2 shadow-2xl z-50 max-h-72 overflow-y-auto space-y-1">
                {isSearching ? (
                  <p className="text-xs text-slate-400 p-2 text-center">Searching...</p>
                ) : searchResults.length > 0 ? (
                  searchResults.map((u) => (
                    <div
                      key={u._id}
                      className="flex items-center justify-between p-2 rounded-xl hover:bg-slate-800 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <img
                          src={u.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                          alt={u.username}
                          className="w-8 h-8 rounded-full object-cover"
                        />
                        <div>
                          <p className="font-bold text-white leading-tight">{u.username}</p>
                          <p className="text-[10px] text-slate-400">{u.fullName || u.email}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleAddFriend(u._id)}
                        className="p-1.5 rounded-lg bg-purple-600/30 hover:bg-purple-600 text-purple-300 hover:text-white transition-all"
                        title="Add Friend"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 p-2 text-center">No matching users found</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {!guestMode && user && (
            <button
              onClick={() => setIsGlobalCameraOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-bold text-xs shadow-lg shadow-purple-500/20 hover:scale-105 transition-all"
            >
              <Camera className="w-4 h-4" /> Camera
            </button>
          )}

          {!guestMode && user && (
            <button
              onClick={() => setIsFriendsOpen(true)}
              title="Friends & Request Center"
              className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-purple-400 transition-all border border-white/5 relative"
            >
              <Users className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 transition-all border border-white/5"
            title="Toggle Theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-purple-400" />}
          </button>

          {guestMode ? (
            <button
              onClick={() => setGuestMode(false)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 text-white font-bold text-xs shadow-lg"
            >
              <LogIn className="w-3.5 h-3.5" /> Sign In / Register
            </button>
          ) : (
            <div className="flex items-center gap-3 pl-2 border-l border-white/10">
              <button
                onClick={() => setIsProfileOpen(true)}
                className="flex items-center gap-2 p-1.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-white/10 transition-all text-left"
              >
                <div className="w-7 h-7 rounded-full bg-purple-500 overflow-hidden">
                  <img
                    src={user.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                    alt={user.username}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-xs font-bold text-white hidden sm:block">{user.username}</span>
              </button>

              <button
                onClick={() => setIsSettingsOpen(true)}
                className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 transition-all border border-white/5"
              >
                <Settings className="w-4 h-4" />
              </button>

              <button
                onClick={handleLogout}
                className="p-2 rounded-xl bg-slate-800/80 hover:bg-rose-500/20 hover:text-rose-400 text-slate-400 transition-all border border-white/5"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Layout Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Navigation Sidebar */}
        <aside className="w-64 bg-slate-900/60 backdrop-blur-lg border-r border-white/10 p-4 flex flex-col justify-between hidden md:flex">
          <div className="space-y-2">
            <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Social Modules
            </p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-sm font-semibold transition-all relative ${
                    isActive
                      ? 'bg-gradient-to-r from-purple-600/30 to-indigo-600/30 text-white border border-purple-500/30 shadow-lg'
                      : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${item.color}`} />
                  <span>{item.label}</span>
                  {isActive && (
                    <motion.div
                      layoutId="sidebarActive"
                      className="absolute right-2 w-1.5 h-5 rounded-full bg-purple-500"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="bg-slate-950/60 p-3 rounded-2xl border border-white/5 text-xs text-slate-400 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-purple-400 shrink-0" />
            <div>
              <p className="font-semibold text-slate-300">Phase 2 Active</p>
              <p className="text-[10px] text-slate-400">Pure Real-Time Engine</p>
            </div>
          </div>
        </aside>

        {/* Workspace Display Container */}
        <main className="flex-1 bg-slate-950 p-4 sm:p-6 overflow-hidden relative flex flex-col">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="h-full flex-1 overflow-hidden"
            >
              {activeTab === 'chats' && <ChatModule currentUser={user || { username: 'Guest' }} socket={socket} token={token} />}
              {activeTab === 'feed' && <FeedModule currentUser={user || { username: 'Guest' }} token={token} />}
              {activeTab === 'map' && <MapModule currentUser={user || { username: 'Guest' }} token={token} />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {user && (
        <ProfileModal
          isOpen={isProfileOpen}
          onClose={() => setIsProfileOpen(false)}
          user={user}
          token={token}
          onProfileUpdate={(updated) => setUser(updated)}
        />
      )}

      {user && (
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          user={user}
          token={token}
          onUpdateUser={(updated) => setUser(updated)}
        />
      )}

      {user && (
        <FriendsModal
          isOpen={isFriendsOpen}
          onClose={() => setIsFriendsOpen(false)}
          token={token}
        />
      )}

      <CameraModal
        isOpen={isGlobalCameraOpen}
        onClose={() => setIsGlobalCameraOpen(false)}
        token={token}
        onCapture={(dataUrl) => console.log('Global photo captured:', dataUrl)}
      />
    </div>
  );
}
