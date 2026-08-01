import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
 Layers, 
 Search, 
 Camera, 
 Users, 
 Sun, 
 Moon, 
 LogIn, 
 Settings, 
 LogOut,
 UserPlus,
  MoreVertical,
  X
} from 'lucide-react';
import NotificationCenter from './NotificationCenter';

export default function Navbar({
 user,
 guestMode,
 token,
 socket,
 theme,
 toggleTheme,
 currentView,
 setCurrentView,
 searchQuery,
 setSearchQuery,
 isSearching,
 searchResults,
 onSelectSearchUser,
 onAddFriend,
 onOpenGlobalCamera,
 onOpenFriendsModal,
 onOpenProfile,
 onOpenSettings,
 onLogout,
 onExitGuestMode,
 onEnterGuestMode
}) {
 const [localSearch, setLocalSearch] = useState(searchQuery || '');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

 useEffect(() => {
 setLocalSearch(searchQuery || '');
 }, [searchQuery]);

 useEffect(() => {
 const timer = setTimeout(() => {
 if (localSearch !== searchQuery) {
 setSearchQuery(localSearch);
 }
 }, 250);
 return () => clearTimeout(timer);
 }, [localSearch, setSearchQuery, searchQuery]);

 // Determine exact Header State
 const isAuthPage = !user && !guestMode;
 const isGuestPage = !user && guestMode;
 const isAuthenticated = Boolean(user);

 return (
 <header className="fixed top-0 left-0 right-0 z-50 h-16 px-6 flex items-center justify-between shrink-0 bg-amber-50/40 dark:bg-slate-950/70 backdrop-blur-xl border-b border-orange-200/50 dark:border-slate-800 text-slate-950 dark:text-slate-100 shadow-xl shadow-orange-500/10 snappy-transition">
 {/* LEFT SECTION */}
 <div className="flex items-center gap-3">
 {/* Logo */}
 <div className="p-2 rounded-xl bg-gradient-to-tr from-rose-500 via-purple-600 to-cyan-500 shadow-lg shadow-purple-500/20">
 <Layers className="w-5 h-5 text-white"/>
 </div>
 <span className="font-extrabold text-2xl tracking-tight text-gradient-flow">
 social.fusion
 </span>

 {/* STATE B Badge: Guest Preview Mode */}
 {isGuestPage && (
  <button
    onClick={onExitGuestMode}
    className="px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-500/50 text-amber-600 dark:text-amber-400 text-[10px] font-extrabold hover:bg-amber-500/30 flex items-center gap-1 transition-all"
    title="Click to Exit Guest Mode"
  >
    <span>Guest Mode</span>
    <span className="text-rose-500 ml-1">✕ Exit</span>
  </button>
)}

 {/* STATE C Badge: Active User Role */}
 {isAuthenticated && (
 <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border ${
 user.role === 'supreme_creator'
 ? 'bg-gradient-to-r from-amber-500/20 to-cyan-500/20 border-cyan-500/40 text-cyan-600 dark:text-cyan-300'
 : user.role === 'creator'
 ? 'bg-purple-500/20 border-purple-500/40 text-purple-600 dark:text-purple-300'
 : user.role === 'admin'
 ? 'bg-rose-500/20 border-rose-500/40 text-rose-600 dark:text-rose-300'
 : 'bg-indigo-500/20 border-indigo-500/40 text-indigo-600 dark:text-indigo-300'
 }`}>
 {user.role === 'supreme_creator' ? '⚡ Supreme Creator' : user.role === 'creator' ? '⚡ Creator' : user.role === 'admin' ? '🛡️ Admin' : '👤 User'}
 </span>
 )}

 {/* STATE C Center View Switcher Pills */}
 {isAuthenticated && (user.role === 'admin' || user.role === 'creator' || user.role === 'supreme_creator') && (
 <div className="flex items-center gap-1 p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 text-xs font-extrabold ml-2">
 <button
 onClick={() => setCurrentView('user')}
 className={`px-3 py-1 rounded-xl transition-all ${
 currentView === 'user'
 ? 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-md shadow-indigo-500/25 snappy-transition font-black'
 : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-extrabold'
 }`}
 >
 🌐 User View
 </button>
 <button
 onClick={() => setCurrentView('admin')}
 className={`px-3 py-1 rounded-xl transition-all ${
 currentView === 'admin'
 ? 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-md shadow-indigo-500/25 snappy-transition font-black'
 : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white font-extrabold'
 }`}
 >
 🛡️ Admin Console
 </button>
 {(user.role === 'creator' || user.role === 'supreme_creator') && (
 <button
 onClick={() => setCurrentView('creator')}
 className={`px-3 py-1 rounded-xl transition-all ${
 currentView === 'creator'
 ? 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white shadow-md shadow-indigo-500/25 snappy-transition font-black'
 : 'text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 font-extrabold'
 }`}
 >
 ⚡ Creator Hub
 </button>
 )}
 </div>
 )}
 </div>

 {/* CENTER SECTION: Global Search Bar (State C User View) */}
 {isAuthenticated && currentView === 'user' && (
 <div className="relative hidden md:block w-72">
 <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"/>
 <input
 type="text"
 value={localSearch}
 onChange={(e) => setLocalSearch(e.target.value)}
 placeholder="Search users by name, email..."
 className="w-full rounded-2xl py-2 pl-10 pr-4 text-xs focus:outline-none focus:border-purple-500 shadow-inner bg-white/80 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 font-medium snappy-transition"
 />

 {searchQuery && searchQuery.trim().length > 0 && (
 <div className="absolute top-12 left-0 right-0 rounded-2xl p-2 z-50 max-h-72 overflow-y-auto space-y-1 bg-white/60 dark:bg-slate-900/80 backdrop-blur-xl border border-white/80 dark:border-slate-800 text-slate-900 dark:text-slate-100 shadow-xl shadow-indigo-500/10 snappy-transition">
 {isSearching ? (
 <p className="text-xs text-slate-400 p-2 text-center font-bold">Searching...</p>
 ) : searchResults && searchResults.length > 0 ? (
 searchResults.map((u) => (
 <div
 key={u._id}
 className="flex items-center justify-between p-2 rounded-xl hover:bg-purple-500/20 text-xs"
 >
 <div
 onClick={() => { onSelectSearchUser(u._id); setLocalSearch(''); setSearchQuery(''); }}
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
 whileHover={{ scale: 1.04, filter:"brightness(1.15)"}}
 whileTap={{ scale: 0.92 }}
 transition={{ type:"spring", stiffness: 600, damping: 28 }}
 onClick={() => onAddFriend(u._id)}
 className="p-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600 text-purple-400 hover:text-white transition-all"
 title="Add Friend"
 >
 <UserPlus className="w-3.5 h-3.5"/>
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

 {/* RIGHT UTILITY CONTROL CLUSTER */}
 <div className="hidden md:flex items-center gap-2.5">
 {/* State C Controls */}
 {isAuthenticated && currentView === 'user' && (
 <motion.button
 whileHover={{ scale: 1.04, filter:"brightness(1.15)"}}
 whileTap={{ scale: 0.92 }}
 transition={{ type:"spring", stiffness: 600, damping: 28 }}
 onClick={onOpenGlobalCamera}
 className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-gradient-to-r from-rose-500 via-purple-600 to-cyan-500 text-white font-extrabold text-xs shadow-lg shadow-purple-500/25"
 >
 <Camera className="w-4 h-4"/> Camera
 </motion.button>
 )}

 {isAuthenticated && (
 <NotificationCenter
 token={token}
 socket={socket}
 onOpenFriendsModal={onOpenFriendsModal}
 />
 )}

 {isAuthenticated && (
 <motion.button
 whileHover={{ scale: 1.04, filter:"brightness(1.15)"}}
 whileTap={{ scale: 0.92 }}
 transition={{ type:"spring", stiffness: 600, damping: 28 }}
 onClick={onOpenFriendsModal}
 title="Friends & Request Center"
 className="p-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 transition-all border border-purple-500/20 relative"
 >
 <Users className="w-4 h-4"/>
 </motion.button>
 )}

 {/* Universal Theme Toggle Button (ALWAYS Present in State A, B, and C) */}
 <motion.button
 whileHover={{ scale: 1.04, filter:"brightness(1.15)"}}
 whileTap={{ scale: 0.92 }}
 transition={{ type:"spring", stiffness: 600, damping: 28 }}
 onClick={toggleTheme}
 className="p-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 transition-all border border-purple-500/20"
 title="Toggle Theme"
 >
 {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400"/> : <Moon className="w-4 h-4 text-purple-600"/>}
 </motion.button>

 {/* STATE A: Auth Page Action */}
 {isAuthPage && (
 <motion.button
 whileHover={{ scale: 1.04, filter:"brightness(1.15)"}}
 whileTap={{ scale: 0.92 }}
 transition={{ type:"spring", stiffness: 600, damping: 28 }}
 onClick={onEnterGuestMode}
 className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-purple-600/30 hover:bg-purple-600 text-purple-600 dark:text-purple-300 hover:text-white border border-purple-500/40 text-xs font-extrabold shadow-lg transition-all"
 >
 Explore as Guest Preview Mode →
 </motion.button>
 )}

 {/* STATE B: Guest Mode Action */}
 {isGuestPage && (
 <motion.button
 whileHover={{ scale: 1.04, filter:"brightness(1.15)"}}
 whileTap={{ scale: 0.92 }}
 transition={{ type:"spring", stiffness: 600, damping: 28 }}
 onClick={onExitGuestMode}
 className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 text-white font-extrabold text-xs shadow-lg"
 >
 <LogIn className="w-3.5 h-3.5"/> Sign In / Register
 </motion.button>
 )}

 {/* STATE C: Authenticated User Controls */}
 {isAuthenticated && (
 <>
 {/* Position 2: ⚙️ Settings Gear Button */}
 <motion.button
 whileHover={{ scale: 1.04, filter:"brightness(1.15)"}}
 whileTap={{ scale: 0.92 }}
 transition={{ type:"spring", stiffness: 600, damping: 28 }}
 onClick={onOpenSettings}
 className="p-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-600 dark:text-purple-300 transition-all border border-purple-500/20"
 title="System Settings"
 >
 <Settings className="w-4 h-4"/>
 </motion.button>

 {/* Position 3: Profile Avatar & Sign Out */}
 <div className="flex items-center gap-2 pl-2 border-l border-slate-300 dark:border-white/20">
 <motion.button
 whileHover={{ scale: 1.04, filter:"brightness(1.15)"}}
 whileTap={{ scale: 0.92 }}
 transition={{ type:"spring", stiffness: 600, damping: 28 }}
 onClick={onOpenProfile}
 className="flex items-center gap-2 p-1.5 rounded-xl border border-purple-500/20 transition-all text-left glass-card"
 >
 <div className="w-7 h-7 rounded-full bg-purple-500 overflow-hidden">
 <img
 src={user.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
 alt={user.username}
 className="w-full h-full object-cover"
 />
 </div>
 <span className="text-xs font-extrabold hidden sm:block text-slate-900 dark:text-slate-100">{user.name || user.username}</span>
 </motion.button>

 <motion.button
 whileHover={{ scale: 1.04, filter:"brightness(1.15)"}}
 whileTap={{ scale: 0.92 }}
 transition={{ type:"spring", stiffness: 600, damping: 28 }}
 onClick={onLogout}
 className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 transition-all border border-rose-500/20"
 title="Sign Out"
 >
 <LogOut className="w-4 h-4"/>
 </motion.button>
 </div>
 </>
 )}
 
      {/* Mobile 3-Dot Menu Button */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        className="md:hidden p-2 rounded-xl bg-purple-500/10 text-slate-950 dark:text-slate-100 transition-all border border-purple-500/20"
      >
        {isMobileMenuOpen ? <X className="w-5 h-5" /> : <MoreVertical className="w-5 h-5" />}
      </motion.button>
      </div>

      {/* Mobile Dropdown Modal */}
      {isMobileMenuOpen && (
        <div className="absolute top-16 left-0 right-0 p-4 z-50 md:hidden animate-fade-in">
          <div className="bg-white/80 dark:bg-slate-900/90 backdrop-blur-2xl border border-white/60 dark:border-slate-800 rounded-3xl p-4 shadow-2xl flex flex-col gap-3">
            
            {/* Theme Toggle */}
            <button
              onClick={() => { toggleTheme(); setIsMobileMenuOpen(false); }}
              className="flex items-center gap-3 p-3 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-slate-950 dark:text-slate-100 font-bold text-sm transition-all"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-400"/> : <Moon className="w-5 h-5 text-purple-600"/>}
              Toggle Theme ({theme === 'dark' ? 'Light' : 'Dark'})
            </button>

            {isAuthenticated && (
              <>
                <button
                  onClick={() => { onOpenSettings(); setIsMobileMenuOpen(false); }}
                  className="flex items-center gap-3 p-3 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 font-bold text-sm transition-all"
                >
                  <Settings className="w-5 h-5"/> Settings
                </button>
                <button
                  onClick={() => { onOpenProfile(); setIsMobileMenuOpen(false); }}
                  className="flex items-center gap-3 p-3 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 font-bold text-sm transition-all"
                >
                  <div className="w-5 h-5 rounded-full overflow-hidden bg-purple-500">
                    <img src={user.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'} className="w-full h-full object-cover"/>
                  </div>
                  My Profile
                </button>
                <button
                  onClick={() => { onLogout(); setIsMobileMenuOpen(false); }}
                  className="flex items-center gap-3 p-3 rounded-xl bg-rose-500/10 text-rose-500 font-bold text-sm transition-all"
                >
                  <LogOut className="w-5 h-5"/> Sign Out
                </button>
              </>
            )}

            
            {isAuthPage && (
              <button
                onClick={() => { onEnterGuestMode(); setIsMobileMenuOpen(false); }}
                className="flex items-center justify-center gap-2 p-3 rounded-xl bg-purple-600/30 text-purple-600 dark:text-purple-300 font-bold text-sm border border-purple-500/40 shadow-lg"
              >
                <LogIn className="w-4 h-4"/> Enter Guest Mode
              </button>
            )}
            {isGuestPage && (
              <button
                onClick={() => { onExitGuestMode(); setIsMobileMenuOpen(false); }}
                className="flex items-center justify-center gap-2 p-3 rounded-xl bg-purple-600 text-white font-bold text-sm shadow-lg"
              >
                <LogIn className="w-4 h-4"/> Exit Guest Mode / Sign In
              </button>
            )}
  
          </div>
        </div>
      )}
  
    </header>
 );
}
