import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Send, 
  Paperclip, 
  Camera, 
  MoreVertical,
  Users, 
  Phone, 
  Video, 
  Circle,
  Flame,
  EyeOff,
  MessageSquare,
  CheckCheck,
  Trash2
} from 'lucide-react';
import axios from 'axios';
import CameraModal from './CameraModal';
import { useToast } from '../context/ToastContext';
import { formatLastSeen } from '../utils/formatLastSeen';

const API_URL = `${import.meta.env.VITE_API_URL || 'https://api-social-fusion.spdwivedi.me'}/api`;

export default function ChatModule({ currentUser, socket, token, onSelectUser, onStartCall, onOpenFriendsModal }) {
  const { showToast } = useToast();
  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isSnapMode, setIsSnapMode] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [viewingSnapMedia, setViewingSnapMedia] = useState(null);
  const [loading, setLoading] = useState(true);

  // Typing indicator state
  const [isPeerTyping, setIsPeerTyping] = useState(false);
  const typingTimeoutRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (token) {
      fetchConversations();
    }
  }, [token]);

  useEffect(() => {
    if (activeChat && token) {
      fetchMessageThread(activeChat._id);
      setIsPeerTyping(false);
    }
  }, [activeChat, token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isPeerTyping]);

  useEffect(() => {
    if (!token) return;
    fetchConversations();
    
    const onReceiveMessage = (data) => {
      if (activeChat && (data.senderId === activeChat._id || data.recipientId === activeChat._id)) {
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now(),
            senderId: data.senderId,
            text: data.content,
            mediaUrl: data.mediaUrl,
            isSnap: data.isSnap,
            viewed: false,
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            status: 'delivered'
          }
        ]);
        setIsPeerTyping(false);
      }
    };

    const onUserTyping = ({ senderId }) => {
      if (activeChat && senderId === activeChat._id) {
        setIsPeerTyping(true);
      }
    };

    const onUserStopTyping = ({ senderId }) => {
      if (activeChat && senderId === activeChat._id) {
        setIsPeerTyping(false);
      }
    };

    const onMessageDeleted = ({ messageId }) => {
      setMessages((prev) => prev.filter(m => m.id !== messageId && m._id !== messageId));
    };

    const onUserStatusChange = ({ userId, status, lastSeen }) => {
      setConversations((prev) =>
        prev.map((c) => (c._id === userId ? { ...c, status, lastSeen } : c))
      );
      if (activeChat && activeChat._id === userId) {
        setActiveChat((prev) => (prev ? { ...prev, status, lastSeen } : prev));
      }
    };

    if (socket) {
      socket.on('receive_message', onReceiveMessage);
      socket.on('user_typing', onUserTyping);
      socket.on('user_stop_typing', onUserStopTyping);
      socket.on('message_deleted', onMessageDeleted);
      socket.on('user_status_change', onUserStatusChange);
    }

    return () => {
      if (socket) {
        try {
          socket.off('receive_message', onReceiveMessage);
          socket.off('user_typing', onUserTyping);
          socket.off('user_stop_typing', onUserStopTyping);
          socket.off('message_deleted', onMessageDeleted);
          socket.off('user_status_change', onUserStatusChange);
        } catch (e) {
          console.warn("Chat socket cleanup warning:", e);
        }
      }
    };
  }, [socket, activeChat]);

  const fetchConversations = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/messages/conversations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (Array.isArray(res.data)) {
        setConversations(res.data);
        if (res.data.length > 0 && !activeChat) {
          setActiveChat(res.data[0]);
        }
      } else {
        setConversations([]);
      }
    } catch (err) {
      console.warn('Non-fatal error fetching conversations:', err);
      setConversations([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessageThread = async (targetUserId) => {
    if (!targetUserId) return;
    try {
      const res = await axios.get(`${API_URL}/messages/${targetUserId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (Array.isArray(res.data)) {
        setMessages(
          res.data.map((m) => {
            const rawSender = m.senderId || m.sender;
            const extractedSenderId = typeof rawSender === 'object' ? rawSender?._id : rawSender;
            
            return {
              id: m._id || Date.now(),
              senderId: String(extractedSenderId || ''),
              text: m.content || m.text || '',
              mediaUrl: m.mediaUrl || null,
              isSnap: Boolean(m.isSnap),
              viewed: Boolean(m.viewed),
              time: m.timestamp ? new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              status: m.status || 'sent'
            };
          })
        );
      } else {
        setMessages([]);
      }
    } catch (err) {
      console.warn('Non-fatal error fetching thread:', err);
      setMessages([]); // Fail gracefully without crashing UI
    }
  };

  const handleInputChange = (e) => {
    setInputMessage(e.target.value);
    if (socket && activeChat) {
      socket.emit('typing', { recipientId: activeChat._id });
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('stop_typing', { recipientId: activeChat._id });
      }, 2000);
    }
  };

  const handleSendMessage = async (mediaUrl = null, forceSnap = false) => {
    const isSnap = forceSnap || isSnapMode;
    if (!inputMessage.trim() && !mediaUrl) return;
    if (!activeChat) {
      showToast('Select a conversation to message', 'info');
      return;
    }
    if (socket && activeChat) {
      socket.emit('stop_typing', { recipientId: activeChat._id });
    }
    const textToSend = inputMessage;
    setInputMessage('');
    setIsSnapMode(false);
    try {
      const res = await axios.post(
        `${API_URL}/messages`,
        {
          recipientId: activeChat._id,
          content: textToSend,
          mediaUrl,
          isSnap
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const currentUserIdStr = String(currentUser._id || currentUser.id || '');
      const newMsg = {
        id: res.data._id || Date.now(),
        senderId: currentUserIdStr,
        text: textToSend,
        mediaUrl,
        isSnap,
        viewed: false,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        status: 'sent'
      };
      setMessages((prev) => [...prev, newMsg]);
      if (socket) {
        socket.emit('send_message', {
          recipientId: activeChat._id,
          content: textToSend,
          mediaUrl,
          isSnap
        });
      }
    } catch (err) {
      showToast('Failed to send message', 'error');
    }
  };

  const handleDeleteMessage = async (messageId) => {
    if (!messageId) return;
    try {
      await axios.delete(`${API_URL}/messages/${messageId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages((prev) => prev.filter(m => m.id !== messageId && m._id !== messageId));
      if (socket && activeChat) {
        socket.emit('delete_message', { messageId, recipientId: activeChat._id });
      }
      showToast('Message unsent successfully');
    } catch (error) {
      showToast('Failed to unsend message', 'error');
    }
  };

  const handleCameraCapture = (dataUrl) => {
    handleSendMessage(dataUrl, isSnapMode);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file || !activeChat) return;
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await axios.put(`${API_URL}/auth/profile`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'multipart/form-data'
        }
      });
      if (res.data?.user?.avatarUrl) {
        handleSendMessage(res.data.user.avatarUrl, isSnapMode);
      }
    } catch (err) {
      showToast('Media upload failed', 'error');
    }
  };

  const handleOpenSnapMessage = (msg) => {
    if (msg.viewed) return;
    setViewingSnapMedia(msg.mediaUrl || 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80');
    setMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, viewed: true } : m))
    );
  };

  const filteredConversations = conversations.filter((c) =>
    c.username.toLowerCase().includes(debouncedSearchQuery.toLowerCase())
  );

  return (
    <div className="h-full w-full flex rounded-3xl overflow-hidden bg-white/40 dark:bg-slate-900/60 border border-white/80 dark:border-slate-800 text-slate-950 dark:text-slate-100 backdrop-blur-2xl shadow-xl relative">
      {/* Conversations Sidebar */}
      <div className="w-80 bg-white/20 dark:bg-slate-900/40 border-r border-white/60 dark:border-slate-800/60 flex flex-col shrink-0">
        <div className="p-4 border-b border-white/60 dark:border-slate-800/60 space-y-3">
          <h3 className="font-extrabold text-lg text-slate-950 dark:text-slate-100">Direct Messages</h3>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => onOpenFriendsModal && onOpenFriendsModal()}
            className="w-full flex items-center justify-center gap-2 py-2 mt-2 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 text-xs font-bold transition-all"
          >
            <Users className="w-4 h-4" /> View Friends / Contacts
          </motion.button>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"/>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats..."
              className="w-full rounded-xl py-2 pl-9 pr-4 text-xs focus:outline-none focus:border-purple-500 bg-white/80 dark:bg-slate-950/70 border border-white/90 dark:border-slate-800 text-slate-950 dark:text-slate-100 placeholder-slate-500 font-medium snappy-transition"
            />
          </div>
        </div>

        {/* Conversation List Items */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {loading ? (
            <p className="text-center text-xs text-slate-500 py-8 font-bold">Loading conversations...</p>
          ) : filteredConversations.length === 0 ? (
            <div className="text-center py-12 text-slate-600 dark:text-slate-400 text-xs font-bold">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50 text-purple-600"/>
              <p>No active chats yet.</p>
              <p className="text-[10px] text-slate-500 mt-1">Use Search in top header to add friends & start messaging!</p>
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isActive = activeChat?._id === conv._id;
              const isOnline = conv.status === 'online';
              return (
                <motion.button
                  key={conv._id}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setActiveChat(conv)}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all text-left relative ${
                    isActive
                      ? 'bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 text-white font-bold shadow-md shadow-purple-500/30'
                      : 'hover:bg-white/40 dark:hover:bg-slate-800/40 text-slate-900 dark:text-slate-200'
                  }`}
                >
                  <div className="relative shrink-0">
                    <img
                      src={conv.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                      alt={conv.username}
                      className="w-11 h-11 rounded-full object-cover border-2 border-white/40 shadow-sm"
                    />
                    {isOnline ? (
                      <span className="absolute bottom-0 right-0 flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"/>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-white"/>
                      </span>
                    ) : (
                      <div className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-slate-400 border-2 border-white"/>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-sm truncate">{conv.username}</span>
                      <span className="text-[10px] opacity-75">{conv.timestamp}</span>
                    </div>
                    <p className="text-xs opacity-80 truncate mt-0.5">{conv.lastMessage}</p>
                  </div>
                </motion.button>
              );
            })
          )}
        </div>
      </div>

      {/* Main Active Message Viewport */}
      {activeChat ? (
        <div className={`flex-1 flex-col bg-transparent ${!activeChat ? "hidden md:flex" : "flex"}`}>
          {/* Chat Header */}
          <div className="h-16 px-6 flex items-center justify-between bg-white/30 dark:bg-slate-900/50 border-b border-white/60 dark:border-slate-800/60 backdrop-blur-xl text-slate-950 dark:text-slate-100">
            <div
              onClick={() => onSelectUser && onSelectUser(activeChat._id)}
              className="flex items-center gap-3 cursor-pointer group"
            >
              <button 
                onClick={() => setActiveChat(null)} 
                className="md:hidden p-2 -ml-2 mr-1 rounded-xl bg-purple-500/10 text-slate-800 dark:text-slate-100 font-bold text-xs flex items-center gap-1"
              >
                ← Back
              </button>
              <div className="relative">
                <img
                  src={activeChat.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                  alt={activeChat.username}
                  className="w-10 h-10 rounded-full object-cover border-2 border-purple-500/40 group-hover:border-purple-600 transition-all"
                />
                {activeChat.status === 'online' && (
                  <span className="absolute bottom-0 right-0 flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"/>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"/>
                  </span>
                )}
              </div>
              <div>
                <h4 className="font-extrabold text-sm text-slate-950 dark:text-slate-100 group-hover:text-purple-600 transition-all">{activeChat.username}</h4>
                <p className="text-[11px] font-bold flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                  {activeChat.status === 'online' ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-extrabold flex items-center gap-1">
                      <Circle className="w-1.5 h-1.5 fill-emerald-500 animate-pulse"/> Online
                    </span>
                  ) : (
                    <span>
                      {formatLastSeen(activeChat.lastSeen, activeChat.status)}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <motion.button
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => onStartCall && onStartCall(activeChat, 'audio')}
                className="p-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-emerald-600 dark:text-emerald-400 transition-all"
                title="Start Voice Call"
              >
                <Phone className="w-4 h-4"/>
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => onStartCall && onStartCall(activeChat, 'video')}
                className="p-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-cyan-600 dark:text-cyan-400 transition-all"
                title="Start Video Call"
              >
                <Video className="w-4 h-4"/>
              </motion.button>
            </div>
          </div>

          {/* Message Thread Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="text-center text-slate-600 dark:text-slate-400 text-xs py-12 font-bold">
                No messages in this thread yet. Say hello! 👋
              </div>
            ) : (
              messages.map((msg) => {
                const currentUserIdStr = String(currentUser._id || currentUser.id || '');
                const msgSenderIdStr = String(msg.senderId || '');
                const isMe = msgSenderIdStr === currentUserIdStr;
                if (msg.isSnap) {
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, scale: 0.9, y: 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div className="p-3.5 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-600 dark:text-amber-400 shadow-lg max-w-sm flex items-center gap-3 backdrop-blur-xl">
                        <Flame className="w-6 h-6 text-amber-500 shrink-0 fill-amber-500 animate-pulse"/>
                        <div className="flex-1">
                          <p className="text-xs font-extrabold">
                            {msg.viewed ? 'Snap Auto-Destructed' : 'One-Time Ephemeral Snap'}
                          </p>
                          <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">
                            {msg.viewed ? 'Opened & Archived in Audit Log' : 'Click to view (single view limit)'}
                          </p>
                        </div>
                        {!msg.viewed ? (
                          <motion.button
                            whileHover={{ scale: 1.08 }}
                            whileTap={{ scale: 0.92 }}
                            onClick={() => handleOpenSnapMessage(msg)}
                            className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-extrabold text-xs shadow-md"
                          >
                            View
                          </motion.button>
                        ) : (
                          <EyeOff className="w-4 h-4 text-slate-500"/>
                        )}
                      </div>
                    </motion.div>
                  );
                }
                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, scale: 0.9, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-md p-3.5 rounded-3xl text-sm shadow-md ${
                        isMe
                          ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-br-none font-bold'
                          : 'bg-white/90 dark:bg-slate-800/90 text-slate-950 dark:text-slate-100 font-bold rounded-bl-none border border-white/80 dark:border-slate-700'
                      }`}
                    >
                      {msg.mediaUrl && (
                        <img
                          src={msg.mediaUrl}
                          alt="Attachment"
                          className="w-full max-h-60 object-cover rounded-2xl mb-2 border border-white/20 shadow-md"
                        />
                      )}
                      {msg.text && <p className="leading-relaxed">{msg.text}</p>}
                      <div className="flex items-center justify-end gap-1.5 text-[10px] opacity-80 mt-1">
                        {isMe && (
                          <button onClick={() => handleDeleteMessage(msg.id || msg._id)} className="hover:text-rose-300 transition-colors mr-1" title="Unsend Message">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <span>{msg.time}</span>
                        {isMe && <CheckCheck className="w-3.5 h-3.5 text-cyan-200"/>}
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}

            {/* Bouncing Typing Indicator */}
            <AnimatePresence>
              {isPeerTyping && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.9 }}
                  className="flex items-center gap-2 p-3 rounded-2xl bg-purple-500/10 border border-purple-500/30 w-fit text-xs font-extrabold text-purple-600 dark:text-purple-400 shadow-md"
                >
                  <span>{activeChat.username} is typing</span>
                  <div className="flex items-center gap-1 pl-1">
                    {[0, 1, 2].map((dot) => (
                      <motion.div
                        key={dot}
                        animate={{ y: [0, -5, 0] }}
                        transition={{ duration: 0.6, repeat: Infinity, delay: dot * 0.15 }}
                        className="w-1.5 h-1.5 rounded-full bg-purple-500"
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
            <div ref={messagesEndRef} />
          </div>

          {/* Bottom Input Bar */}
          <div className="p-4 bg-white/30 dark:bg-slate-900/50 border-t border-white/60 dark:border-slate-800/60 backdrop-blur-xl">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <div className="flex items-center gap-1">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  type="button"
                  onClick={() => setIsSnapMode(!isSnapMode)}
                  title={isSnapMode ? 'Snap Mode Enabled' : 'Enable Ephemeral One-Time Snap'}
                  className={`p-2.5 rounded-xl transition-all ${
                    isSnapMode
                      ? 'bg-amber-500/20 border border-amber-500 text-amber-500 shadow-[0_0_15px_#f59e0b]'
                      : 'hover:bg-purple-500/10 text-slate-500'
                  }`}
                >
                  <Flame className={`w-5 h-5 ${isSnapMode ? 'fill-amber-500' : ''}`} />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  type="button"
                  onClick={() => setIsCameraOpen(true)}
                  className="p-2.5 rounded-xl hover:bg-purple-500/10 text-cyan-600 dark:text-cyan-400 transition-all"
                  title="Open Camera"
                >
                  <Camera className="w-5 h-5"/>
                </motion.button>
                <label className="p-2.5 rounded-xl hover:bg-purple-500/10 text-purple-600 dark:text-purple-400 cursor-pointer transition-all">
                  <Paperclip className="w-5 h-5"/>
                  <input type="file" onChange={handleFileUpload} className="hidden"/>
                </label>
              </div>
              <input
                type="text"
                value={inputMessage}
                onChange={handleInputChange}
                placeholder={isSnapMode ? 'Type one-time snap message...' : 'Type a message...'}
                className={`flex-1 rounded-2xl py-3 px-4 text-sm focus:outline-none bg-white/80 dark:bg-slate-950/70 border border-white/90 dark:border-slate-800 text-slate-950 dark:text-slate-100 placeholder-slate-500 font-medium snappy-transition ${
                  isSnapMode ? 'border-amber-500/50 focus:border-amber-400' : 'focus:border-purple-500'
                }`}
              />
              <motion.button
                whileHover={{ scale: 1.04, brightness: 1.15 }}
                whileTap={{ scale: 0.93 }}
                type="submit"
                className={`p-3 rounded-2xl text-white font-extrabold shadow-lg ${
                  isSnapMode
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-amber-500/25'
                    : 'bg-gradient-to-r from-rose-500 via-purple-600 to-cyan-500 shadow-purple-500/30'
                }`}
              >
                <Send className="w-4 h-4"/>
              </motion.button>
            </form>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-600 dark:text-slate-400 bg-transparent">
          <MessageSquare className="w-12 h-12 mb-3 text-purple-600 opacity-60"/>
          <h4 className="text-base font-extrabold text-slate-950 dark:text-slate-100 mb-1">Select a Conversation</h4>
          <p className="text-xs max-w-sm font-semibold">Choose a friend from the left sidebar or add new friends using the search bar to start messaging.</p>
        </div>
      )}

      {/* Snap Viewer Modal */}
      <AnimatePresence>
        {viewingSnapMedia && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-lg flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.9 }}
              className="relative max-w-md w-full aspect-square rounded-3xl overflow-hidden border border-white/20 shadow-2xl flex flex-col justify-between p-4"
            >
              <img src={viewingSnapMedia} alt="Snap Media" className="absolute inset-0 w-full h-full object-cover"/>
              <button
                onClick={() => setViewingSnapMedia(null)}
                className="absolute top-4 right-4 z-10 px-3 py-1.5 bg-black/60 text-white text-xs font-extrabold rounded-xl backdrop-blur-md"
              >
                Close & Destruct
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      <CameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        token={token}
        onCapture={handleCameraCapture}
      />
    </div>
  );
}