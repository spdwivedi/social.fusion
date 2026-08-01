import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageSquare, 
  Camera, 
  Newspaper, 
  MapPin, 
  Film,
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
  Users,
  Crown
} from 'lucide-react';
import axios from 'axios';
import io from 'socket.io-client';

import Auth from './components/Auth';
import CreatorDashboard from './components/CreatorDashboard';
import AdminDashboard from './components/AdminDashboard';
import ProfileModal from './components/ProfileModal';
import SettingsModal from './components/SettingsModal';
import FriendsModal from './components/FriendsModal';
import UserProfileModal from './components/UserProfileModal';
import CameraModal from './components/CameraModal';
import CallModal from './components/CallModal';
import NotificationCenter from './components/NotificationCenter';
import ChatModule from './components/ChatModule';
import FeedModule from './components/FeedModule';
import MapModule from './components/MapModule';
import ReelsModule from './components/ReelsModule';
import { useTheme } from './context/ThemeContext';
import { useToast } from './context/ToastContext';

const API_URL = `${import.meta.env.VITE_API_URL || 'https://api-social-fusion.spdwivedi.me'}/api`;
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'https://api-social-fusion.spdwivedi.me';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const [token, setToken] = useState(localStorage.getItem('sf_token') || '');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [guestMode, setGuestMode] = useState(false);
  const [exploreData, setExploreData] = useState(null);
  const [currentView, setCurrentView] = useState('user'); // 'user' | 'admin' | 'creator'

  const [activeTab, setActiveTab] = useState('chats');
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);

  // Unread badge counters per tab for inactive notifications
  const [unreadTabs, setUnreadTabs] = useState({ chats: 0, feed: 0, reels: 0, map: 0 });

  // Modals state
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isFriendsOpen, setIsFriendsOpen] = useState(false);
  const [isGlobalCameraOpen, setIsGlobalCameraOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState(null);

  // WebRTC Call state
  const [callData, setCallData] = useState(null);
  const [isCallOpen, setIsCallOpen] = useState(false);

  // Global Search state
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
    setUnreadTabs((prev) => ({ ...prev, [activeTab]: 0 }));
  }, [activeTab]);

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

      newSocket.on('receive_message', () => {
        if (activeTab !== 'chats') {
          setUnreadTabs((prev) => ({ ...prev, chats: prev.chats + 1 }));
        }
      });

      newSocket.on('receive_snap', () => {
        if (activeTab !== 'chats') {
          setUnreadTabs((prev) => ({ ...prev, chats: prev.chats + 1 }));
        }
      });

      newSocket.on('incoming_call', ({ fromUserId, callerInfo, signalData, callType }) => {
        setCallData({
          callType: callType || 'video',
          isIncoming: true,
          targetUser: callerInfo || { _id: fromUserId, username: 'Incoming Caller' },
          signalData
        });
        setIsCallOpen(true);
      });

      setSocket(newSocket);

      return () => newSocket.disconnect();
    }
  }, [user, token, activeTab]);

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
    showToast(`Welcome back, ${userProfile.name || userProfile.username}! (${userProfile.role.toUpperCase()})`);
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
        <p className="text-slate-400 text-sm font-bold">Loading Social Fusion...</p>
      </div>
    );
  }

  if ((!token || !user) && !guestMode) {
    return (
      <div className="relative">
        <div className="fixed top-4 right-4 z-50">
          <motion.button
            whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: "spring", stiffness: 600, damping: 28 }}
            onClick={() => setGuestMode(true)}
            className="px-4 py-2 rounded-xl bg-purple-600/40 border border-purple-400/50 text-purple-200 hover:text-white font-extrabold text-xs shadow-lg backdrop-blur-md"
          >
            Explore as Guest Preview Mode
          </motion.button>
        </div>
        <Auth onAuthSuccess={handleAuthSuccess} />
      </div>
    );
  }

  // STAGE 3: Dynamic Single Sign-In Role Routing
  if (user && user.role === 'creator') {
    return <CreatorDashboard currentUser={user} token={token} onLogout={handleLogout} />;
  }

  if (user && user.role === 'admin') {
    return <AdminDashboard currentUser={user} token={token} onLogout={handleLogout} />;
  }

  const navItems = [
    { id: 'chats', label: 'Chats', icon: MessageSquare, color: 'text-emerald-400' },
    { id: 'feed', label: 'Feed', icon: Newspaper, color: 'text-cyan-400' },
    { id: 'reels', label: 'Reels', icon: Film, color: 'text-amber-400' },
    { id: 'map', label: 'Live Map', icon: MapPin, color: 'text-rose-400' }
  ];

  return (
    <div className={`min-h-screen w-full transition-colors duration-500 flex flex-col font-sans overflow-hidden relative ${theme}`}>
      {/* Full-Bleed Animated Liquid Canvas Layer */}
      <div
        className={`fixed inset-0 -z-20 ${
          theme === 'dark' ? 'liquid-canvas-dark' : 'liquid-canvas-light'
        }`}
      />

      {/* Floating Gradient Orbs */}
      <div className="fixed inset-0 -z-10 pointer-events-none opacity-40 blur-3xl overflow-hidden">
        <motion.div
          animate={{
            x: [0, 140, -70, 0],
            y: [0, -100, 80, 0],
            scale: [1, 1.3, 0.9, 1]
          }}
          transition={{ duration: 16, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
          className="absolute -top-40 -left-40 w-[36rem] h-[36rem] rounded-full bg-gradient-to-br from-cyan-400 to-emerald-500 opacity-80"
        />

        <motion.div
          animate={{
            x: [0, -160, 100, 0],
            y: [0, 120, -90, 0],
            scale: [1, 1.35, 0.95, 1]
          }}
          transition={{ duration: 20, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
          className="absolute top-1/3 -right-40 w-[38rem] h-[38rem] rounded-full bg-gradient-to-br from-fuchsia-500 to-violet-600 opacity-80"
        />

        <motion.div
          animate={{
            x: [0, 100, -110, 0],
            y: [0, 130, 60, 0],
            scale: [1, 1.25, 0.85, 1]
          }}
          transition={{ duration: 18, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
          className="absolute -bottom-40 left-1/3 w-[34rem] h-[34rem] rounded-full bg-gradient-to-br from-rose-500 to-amber-500 opacity-80"
        />
      </div>

      {/* Top Header Bar */}
      <header className="h-16 px-6 flex items-center justify-between sticky top-0 z-30 shadow-lg bg-white/40 dark:bg-slate-950/40 backdrop-blur-3xl border-b border-white/30 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-tr from-rose-500 via-purple-600 to-cyan-500 shadow-lg shadow-purple-500/20">
            <Layers className="w-5 h-5 text-white" />
          </div>
          <span className="font-extrabold text-2xl tracking-tight text-gradient-flow">
            social.fusion
          </span>

          {guestMode && (
            <span className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-600 dark:text-amber-300 text-xs font-extrabold animate-pulse">
              Guest Preview Mode
            </span>
          )}

          {/* Dynamic Navigation View Switcher Menu */}
          {!guestMode && user && (user.role === 'admin' || user.role === 'creator' || user.role === 'supreme_creator') && (
            <div className="flex items-center gap-1 p-1 rounded-2xl glass-panel border border-white/10 text-xs font-extrabold ml-4">
              <button
                onClick={() => setCurrentView('user')}
                className={`px-3 py-1 rounded-xl transition-all ${
                  currentView === 'user'
                    ? 'bg-gradient-to-r from-rose-500 to-purple-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                🌐 User View
              </button>
              <button
                onClick={() => setCurrentView('admin')}
                className={`px-3 py-1 rounded-xl transition-all ${
                  currentView === 'admin'
                    ? 'bg-gradient-to-r from-rose-500 to-purple-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                🛡️ Admin Console
              </button>
              {(user.role === 'creator' || user.role === 'supreme_creator') && (
                <button
                  onClick={() => setCurrentView('creator')}
                  className={`px-3 py-1 rounded-xl transition-all ${
                    currentView === 'creator'
                      ? 'bg-gradient-to-r from-amber-500 to-cyan-500 text-slate-950 font-black shadow-md'
                      : 'text-amber-400 hover:text-amber-300'
                  }`}
                >
                  ⚡ Creator Telemetry
                </button>
              )}
            </div>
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
              className="w-full border rounded-2xl py-2 pl-10 pr-4 text-xs font-semibold transition-all focus:outline-none focus:border-purple-500 shadow-inner"
            />

            {searchQuery.trim().length > 0 && (
              <div className="absolute top-12 left-0 right-0 glass-panel rounded-2xl p-2 shadow-2xl z-50 max-h-72 overflow-y-auto space-y-1">
                {isSearching ? (
                  <p className="text-xs text-slate-400 p-2 text-center font-bold">Searching...</p>
                ) : searchResults.length > 0 ? (
                  searchResults.map((u) => (
                    <div
                      key={u._id}
                      className="flex items-center justify-between p-2 rounded-xl hover:bg-purple-500/20 text-xs"
                    >
                      <div
                        onClick={() => { setSelectedUserId(u._id); setSearchQuery(''); }}
                        className="flex items-center gap-2 cursor-pointer group"
                      >
                        <img
                          src={u.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                          alt={u.username}
                          className="w-8 h-8 rounded-full object-cover group-hover:border-purple-500 border border-transparent transition-all"
                        />
                        <div>
                          <p className="font-extrabold leading-tight group-hover:text-purple-500 transition-all">{u.username}</p>
                          <p className="text-[10px] text-slate-400 font-semibold">{u.name || u.fullName || u.email}</p>
                        </div>
                      </div>
                      <motion.button
                        whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
                        whileTap={{ scale: 0.92 }}
                        transition={{ type: "spring", stiffness: 600, damping: 28 }}
                        onClick={() => handleAddFriend(u._id)}
                        className="p-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600 text-purple-400 hover:text-white transition-all"
                        title="Add Friend"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                      </motion.button>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-400 p-2 text-center font-bold">No matching users found</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {!guestMode && user && (
            <motion.button
              whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
              whileTap={{ scale: 0.92 }}
              transition={{ type: "spring", stiffness: 600, damping: 28 }}
              onClick={() => setIsGlobalCameraOpen(true)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-500 via-purple-600 to-cyan-500 text-white font-extrabold text-xs shadow-lg shadow-purple-500/25"
            >
              <Camera className="w-4 h-4" /> Camera
            </motion.button>
          )}

          {!guestMode && user && (
            <NotificationCenter
              token={token}
              socket={socket}
              onOpenFriendsModal={() => setIsFriendsOpen(true)}
            />
          )}

          {!guestMode && user && (
            <motion.button
              whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
              whileTap={{ scale: 0.92 }}
              transition={{ type: "spring", stiffness: 600, damping: 28 }}
              onClick={() => setIsFriendsOpen(true)}
              title="Friends & Request Center"
              className="p-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 transition-all border border-purple-500/20 relative"
            >
              <Users className="w-4 h-4" />
            </motion.button>
          )}

          <motion.button
            whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: "spring", stiffness: 600, damping: 28 }}
            onClick={toggleTheme}
            className="p-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 transition-all border border-purple-500/20"
            title="Toggle Theme"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-purple-600" />}
          </motion.button>

          {guestMode ? (
            <motion.button
              whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
              whileTap={{ scale: 0.92 }}
              transition={{ type: "spring", stiffness: 600, damping: 28 }}
              onClick={() => setGuestMode(false)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 text-white font-extrabold text-xs shadow-lg"
            >
              <LogIn className="w-3.5 h-3.5" /> Sign In / Register
            </motion.button>
          ) : (
            <div className="flex items-center gap-3 pl-2 border-l border-white/20">
              <motion.button
                whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
                whileTap={{ scale: 0.92 }}
                transition={{ type: "spring", stiffness: 600, damping: 28 }}
                onClick={() => setIsProfileOpen(true)}
                className="flex items-center gap-2 p-1.5 rounded-xl border border-purple-500/20 transition-all text-left glass-card"
              >
                <div className="w-7 h-7 rounded-full bg-purple-500 overflow-hidden">
                  <img
                    src={user.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                    alt={user.username}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-xs font-extrabold hidden sm:block">{user.name || user.username}</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
                whileTap={{ scale: 0.92 }}
                transition={{ type: "spring", stiffness: 600, damping: 28 }}
                onClick={() => setIsSettingsOpen(true)}
                className="p-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 transition-all border border-purple-500/20"
              >
                <Settings className="w-4 h-4 text-purple-300 dark:text-purple-300" />
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
                whileTap={{ scale: 0.92 }}
                transition={{ type: "spring", stiffness: 600, damping: 28 }}
                onClick={handleLogout}
                className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 transition-all border border-rose-500/20"
              >
                <LogOut className="w-4 h-4" />
              </motion.button>
            </div>
          )}
        </div>
      </header>

      {/* Main Layout Area */}
      <div className="flex-1 flex overflow-hidden z-10">
        {currentView === 'admin' ? (
          <div className="flex-1 p-6 overflow-y-auto">
            <AdminDashboard currentUser={user} token={token} onLogout={handleLogout} />
          </div>
        ) : currentView === 'creator' ? (
          <div className="flex-1 p-6 overflow-y-auto">
            <CreatorDashboard currentUser={user} token={token} onLogout={handleLogout} />
          </div>
        ) : (
          <>
            {/* Navigation Sidebar */}
            <aside className="w-64 p-4 flex flex-col justify-between hidden md:flex shrink-0 bg-white/35 dark:bg-slate-950/35 backdrop-blur-3xl border-r border-white/30 dark:border-white/10">
              <div className="space-y-2">
                <p className="px-3 text-[11px] font-extrabold uppercase tracking-wider text-purple-500 dark:text-purple-400 mb-2">
                  Social Modules
                </p>
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  const unreadCount = unreadTabs[item.id] || 0;

                  return (
                    <motion.button
                      key={item.id}
                      whileHover={{ scale: 1.04, filter: "brightness(1.15)" }}
                      whileTap={{ scale: 0.92 }}
                      transition={{ type: "spring", stiffness: 600, damping: 28 }}
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-extrabold transition-all relative ${
                        isActive
                          ? 'bg-gradient-to-r from-rose-500 via-purple-600 to-cyan-500 text-white shadow-lg shadow-purple-500/30'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-purple-500/10 hover:text-purple-500'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <Icon className={`w-5 h-5 ${isActive ? 'text-white' : item.color}`} />
                        <span>{item.label}</span>
                      </div>

                      {unreadCount > 0 && !isActive && (
                        <motion.span
                          animate={{ scale: [1, 1.25, 1], rotate: [0, -8, 8, 0] }}
                          transition={{ duration: 0.4, type: "spring" }}
                          className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold shadow-md animate-pulse"
                        >
                          {unreadCount}
                        </motion.span>
                      )}

                      {isActive && (
                        <motion.div
                          layoutId="sidebarActive"
                          className="absolute right-2 w-1.5 h-5 rounded-full bg-white shadow-[0_0_12px_#ffffff]"
                        />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </aside>

            {/* Workspace Display Container */}
            <main className="flex-1 bg-transparent p-4 sm:p-6 overflow-hidden relative flex flex-col">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.2 }}
                  className="h-full flex-1 overflow-hidden"
                >
                  {activeTab === 'chats' && (
                    <ChatModule
                      currentUser={user || { username: 'Guest' }}
                      socket={socket}
                      token={token}
                      onSelectUser={(uId) => setSelectedUserId(uId)}
                      onStartCall={(targetUser, callType) => {
                        setCallData({ callType, isIncoming: false, targetUser });
                        setIsCallOpen(true);
                      }}
                    />
                  )}
                  {activeTab === 'feed' && (
                    <FeedModule
                      currentUser={user || { username: 'Guest' }}
                      token={token}
                      onSelectUser={(uId) => setSelectedUserId(uId)}
                    />
                  )}
                  {activeTab === 'reels' && (
                    <ReelsModule
                      currentUser={user || { username: 'Guest' }}
                      token={token}
                      onSelectUser={(uId) => setSelectedUserId(uId)}
                    />
                  )}
                  {activeTab === 'map' && (
                    <MapModule
                      currentUser={user || { username: 'Guest' }}
                      token={token}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </main>
          </>
        )}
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
          onSelectUser={(uId) => { setSelectedUserId(uId); setIsFriendsOpen(false); }}
        />
      )}

      {user && selectedUserId && (
        <UserProfileModal
          isOpen={Boolean(selectedUserId)}
          onClose={() => setSelectedUserId(null)}
          userId={selectedUserId}
          token={token}
          onStartChat={(targetUser) => {
            setActiveTab('chats');
            setSelectedUserId(null);
          }}
        />
      )}

      <CameraModal
        isOpen={isGlobalCameraOpen}
        onClose={() => setIsGlobalCameraOpen(false)}
        token={token}
        onCapture={(dataUrl) => console.log('Global photo captured:', dataUrl)}
      />

      <CallModal
        isOpen={isCallOpen}
        onClose={() => { setIsCallOpen(false); setCallData(null); }}
        callData={callData}
        socket={socket}
        currentUser={user || { username: 'Guest' }}
      />
    </div>
  );
}
