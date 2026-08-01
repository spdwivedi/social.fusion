import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  MessageSquare, 
  Newspaper, 
  MapPin, 
  Film 
} from 'lucide-react';
import axios from 'axios';
import io from 'socket.io-client';
import Auth from './components/Auth';
import CreatorDashboard from './components/CreatorDashboard';
import AdminDashboard from './components/AdminDashboard';
import Navbar from './components/Navbar';
import ProfileModal from './components/ProfileModal';
import SettingsModal from './components/SettingsModal';
import FriendsModal from './components/FriendsModal';
import UserProfileModal from './components/UserProfileModal';
import CameraModal from './components/CameraModal';
import CallModal from './components/CallModal';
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
    if (!user || !token) return;

    const newSocket = io(SOCKET_URL, {
      auth: { userId: user._id }
    });

    if (typeof newSocket.setMaxListeners === 'function') {
      newSocket.setMaxListeners(30);
    }

    const handleMessage = () => {
      if (activeTab !== 'chats') {
        setUnreadTabs((prev) => ({ ...prev, chats: prev.chats + 1 }));
      }
    };

    const handleSnap = () => {
      if (activeTab !== 'chats') {
        setUnreadTabs((prev) => ({ ...prev, chats: prev.chats + 1 }));
      }
    };

    const handleIncomingCall = ({ fromUserId, callerInfo, signalData, callType }) => {
      setCallData({
        callType: callType || 'video',
        isIncoming: true,
        targetUser: callerInfo || { _id: fromUserId, username: 'Incoming Caller' },
        signalData
      });
      setIsCallOpen(true);
    };

    newSocket.on('connect', () => setIsConnected(true));
    newSocket.on('disconnect', () => setIsConnected(false));
    newSocket.on('receive_message', handleMessage);
    newSocket.on('receive_snap', handleSnap);
    newSocket.on('incoming_call', handleIncomingCall);

    setSocket(newSocket);

    return () => {
      try {
        newSocket.off('connect');
        newSocket.off('disconnect');
        newSocket.off('receive_message', handleMessage);
        newSocket.off('receive_snap', handleSnap);
        newSocket.off('incoming_call', handleIncomingCall);
        newSocket.disconnect();
      } catch (e) {
        console.warn("Socket cleanup warning:", e);
      }
    };
  }, [user, token, activeTab]);

  const fetchUserProfile = async (authToken) => {
    try {
      const res = await axios.get(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      setUser(res.data);
      if (res.data.role === 'admin') {
        setCurrentView('admin');
      } else if (res.data.role === 'creator' || res.data.role === 'supreme_creator') {
        setCurrentView('creator');
      } else {
        setCurrentView('user');
      }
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
    if (userProfile.role === 'admin') {
      setCurrentView('admin');
    } else if (userProfile.role === 'creator' || userProfile.role === 'supreme_creator') {
      setCurrentView('creator');
    } else {
      setCurrentView('user');
    }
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
      <div className="min-h-screen flex flex-col items-center justify-center font-sans">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
          className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full mb-4"
        />
        <p className="text-slate-500 dark:text-slate-400 text-sm font-bold">Loading Social Fusion...</p>
      </div>
    );
  }

  const navItems = [
    { id: 'chats', label: 'Chats', icon: MessageSquare, color: 'text-emerald-400' },
    { id: 'feed', label: 'Feed', icon: Newspaper, color: 'text-cyan-400' },
    { id: 'reels', label: 'Reels', icon: Film, color: 'text-amber-400' },
    { id: 'map', label: 'Live Map', icon: MapPin, color: 'text-rose-400' }
  ];

  return (
    <div className={`min-h-screen w-full transition-colors snappy-transition flex flex-col font-sans overflow-hidden relative ${theme}`}>
      {/* Full-Bleed Animated Liquid Canvas Layer */}
      <div
        className={`fixed inset-0 -z-20 ${
          theme === 'dark' ? 'liquid-canvas-dark' : 'liquid-canvas-light'
        }`}
      />
      {/* Floating Gradient Orbs */}
      <div className="fixed inset-0 -z-10 pointer-events-none opacity-50 blur-3xl overflow-hidden">
        <motion.div
          animate={{
            x: [0, 140, -70, 0],
            y: [0, -100, 80, 0],
            scale: [1, 1.3, 0.9, 1]
          }}
          transition={{ duration: 16, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
          className="absolute -top-40 -left-40 w-[36rem] h-[36rem] rounded-full bg-gradient-to-br from-amber-300 via-orange-400 to-emerald-400 opacity-80"
        />
        <motion.div
          animate={{
            x: [0, -160, 100, 0],
            y: [0, 120, -90, 0],
            scale: [1, 1.35, 0.95, 1]
          }}
          transition={{ duration: 20, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
          className="absolute top-1/3 -right-40 w-[38rem] h-[38rem] rounded-full bg-gradient-to-br from-pink-400 via-purple-500 to-indigo-500 opacity-80"
        />
      </div>

      {/* Universal Top Header Bar */}
      <Navbar
        user={user}
        guestMode={guestMode}
        token={token}
        socket={socket}
        theme={theme}
        toggleTheme={toggleTheme}
        currentView={currentView}
        setCurrentView={setCurrentView}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        isSearching={isSearching}
        searchResults={searchResults}
        onSelectSearchUser={(userId) => setSelectedUserId(userId)}
        onAddFriend={(userId) => handleAddFriend(userId)}
        onOpenGlobalCamera={() => setIsGlobalCameraOpen(true)}
        onOpenFriendsModal={() => setIsFriendsOpen(true)}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onLogout={handleLogout}
        onExitGuestMode={() => setGuestMode(false)}
        onEnterGuestMode={() => setGuestMode(true)}
      />

      {/* Main View Area */}
      {(!token || !user) && !guestMode ? (
        <div className="flex-1 flex items-center justify-center p-4 pt-24 pb-12 z-10 overflow-y-auto w-full min-h-screen">
          <Auth onAuthSuccess={handleAuthSuccess} onGuestMode={() => setGuestMode(true)} />
        </div>
      ) : currentView === 'admin' ? (
        <div className="flex-1 p-6 pt-20 pb-12 overflow-y-auto z-10 w-full min-h-screen">
          <AdminDashboard currentUser={user} token={token} onLogout={handleLogout} />
        </div>
      ) : currentView === 'creator' ? (
        <div className="flex-1 p-6 pt-20 pb-12 overflow-y-auto z-10 w-full min-h-screen">
          <CreatorDashboard currentUser={user} token={token} onLogout={handleLogout} />
        </div>
      ) : (
        <div className="flex-1 flex pt-16 overflow-hidden z-10 w-full">
          {/* Navigation Sidebar */}
          <aside className="w-64 p-4 flex flex-col justify-between hidden md:flex shrink-0 bg-white/60 dark:bg-slate-900/80 backdrop-blur-2xl border-r border-white/80 dark:border-slate-800 text-slate-950 dark:text-slate-100 shadow-xl shadow-orange-500/10 snappy-transition">
            <div className="space-y-2">
              <p className="px-3 text-[11px] font-extrabold uppercase tracking-wider text-purple-600 dark:text-purple-400 mb-2">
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
                        ? 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-md shadow-indigo-500/25 snappy-transition'
                        : 'text-slate-800 dark:text-slate-200 hover:bg-purple-500/10 hover:text-purple-600'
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
          <main className="flex-1 bg-transparent p-4 sm:p-6 pb-24 md:pb-6 overflow-hidden relative flex flex-col">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                transition={{ duration: 0.2 }}
                className="flex-1 h-full min-h-0 overflow-y-auto rounded-3xl bg-white/50 border border-white/80 dark:bg-slate-950/70 dark:border-slate-800 text-slate-950 dark:text-slate-100 shadow-2xl transition-all duration-200 p-2 sm:p-6 pb-20 md:pb-6"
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
        </div>
      )}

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
      
      
      {/* Floating Mobile Bottom Navigation Bar */}
      {(user || guestMode) && (
        <nav className="fixed bottom-3 left-3 right-3 z-50 md:hidden bg-white/80 dark:bg-slate-900/90 backdrop-blur-2xl border border-white/90 dark:border-slate-800 rounded-2xl p-2 shadow-2xl flex items-center justify-around">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const unreadCount = unreadTabs[item.id] || 0;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white font-bold shadow-md'
                    : 'text-slate-800 dark:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5"/>
                <span className="text-[10px] font-extrabold mt-0.5">{item.label}</span>
                {unreadCount > 0 && !isActive && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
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