import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, UserPlus, Heart, MessageCircle, Flame, Check, CheckCheck, X } from 'lucide-react';
import axios from 'axios';

const API_URL = `${import.meta.env.VITE_API_URL || 'https://api-social-fusion.spdwivedi.me'}/api`;

export default function NotificationCenter({ token, socket, onOpenFriendsModal }) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (token) {
      fetchNotifications();
    }
  }, [token]);

  useEffect(() => {
    if (socket) {
      socket.on('friend_request_received', (data) => {
        addNotification({
          id: Date.now(),
          type: 'friend_request',
          title: 'New Friend Request',
          message: `${data.senderName || 'Someone'} sent you a friend request.`,
          time: 'Just now',
          read: false
        });
      });

      socket.on('receive_snap', (data) => {
        addNotification({
          id: Date.now(),
          type: 'snap',
          title: 'New Ephemeral Snap',
          message: `${data.senderName || 'Someone'} sent you a snap!`,
          time: 'Just now',
          read: false
        });
      });

      return () => {
        socket.off('friend_request_received');
        socket.off('receive_snap');
      };
    }
  }, [socket]);

  const fetchNotifications = async () => {
    try {
      const res = await axios.get(`${API_URL}/users/friend-requests`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const pendingReqs = (res.data || []).map((req) => ({
        id: req.sender._id,
        type: 'friend_request',
        title: 'Pending Friend Request',
        message: `${req.sender.username} wants to connect with you.`,
        time: new Date(req.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        read: false,
        senderId: req.sender._id
      }));

      setNotifications(pendingReqs);
      setUnreadCount(pendingReqs.filter((n) => !n.read).length);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  const addNotification = (n) => {
    setNotifications((prev) => [n, ...prev]);
    setUnreadCount((prev) => prev + 1);
  };

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  const getIcon = (type) => {
    switch (type) {
      case 'friend_request':
        return <UserPlus className="w-4 h-4 text-purple-400" />;
      case 'like':
        return <Heart className="w-4 h-4 text-rose-400 fill-rose-400" />;
      case 'comment':
        return <MessageCircle className="w-4 h-4 text-cyan-400" />;
      case 'snap':
        return <Flame className="w-4 h-4 text-amber-400 fill-amber-400" />;
      default:
        return <Bell className="w-4 h-4 text-slate-400" />;
    }
  };

  return (
    <div className="relative">
      <motion.button
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        transition={{ type: 'spring', stiffness: 450, damping: 22 }}
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 transition-all border border-purple-500/20 relative"
        title="Notification Center"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center animate-pulse shadow-lg shadow-rose-500/50">
            {unreadCount}
          </span>
        )}
      </motion.button>

      {/* Notifications Drawer Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute right-0 top-12 w-80 glass-panel rounded-2xl p-4 shadow-2xl z-50 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-purple-500/20 pb-2">
              <h4 className="font-extrabold text-xs flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-purple-400" /> Notifications
              </h4>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-[10px] text-purple-400 hover:text-purple-300 font-extrabold flex items-center gap-1"
                >
                  <CheckCheck className="w-3 h-3" /> Mark all read
                </button>
              )}
            </div>

            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
              {notifications.length === 0 ? (
                <div className="text-center py-6 text-slate-500 text-xs font-bold">
                  No new notifications right now
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => {
                      if (n.type === 'friend_request' && onOpenFriendsModal) {
                        onOpenFriendsModal();
                        setIsOpen(false);
                      }
                    }}
                    className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all flex items-start gap-3 ${
                      n.read
                        ? 'glass-card opacity-60'
                        : 'glass-card border-purple-500/30 text-purple-200 hover:bg-purple-600/20'
                    }`}
                  >
                    <div className="p-1.5 rounded-lg bg-purple-500/20 shrink-0 mt-0.5">
                      {getIcon(n.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-[11px] truncate">{n.title}</span>
                        <span className="text-[9px] text-slate-400 font-semibold">{n.time}</span>
                      </div>
                      <p className="text-[10px] text-slate-300 truncate mt-0.5 font-semibold">{n.message}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
