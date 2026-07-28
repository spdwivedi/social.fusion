import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  Send, 
  Paperclip, 
  Camera, 
  Mic, 
  CheckCheck, 
  MoreVertical, 
  Phone, 
  Video, 
  Circle,
  Flame,
  EyeOff,
  Square,
  MessageSquare
} from 'lucide-react';
import axios from 'axios';
import CameraModal from './CameraModal';
import { useToast } from '../context/ToastContext';

const API_URL = 'http://localhost:5000/api';

export default function ChatModule({ currentUser, socket, token }) {
  const { showToast } = useToast();
  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isSnapMode, setIsSnapMode] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [recordTimer, setRecordTimer] = useState(0);
  const [viewingSnapMedia, setViewingSnapMedia] = useState(null);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (token) {
      fetchConversations();
    }
  }, [token]);

  useEffect(() => {
    if (activeChat && token) {
      fetchMessageThread(activeChat._id);
    }
  }, [activeChat, token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    let timer;
    if (recordingVoice) {
      timer = setInterval(() => setRecordTimer((prev) => prev + 1), 1000);
    } else {
      setRecordTimer(0);
    }
    return () => clearInterval(timer);
  }, [recordingVoice]);

  useEffect(() => {
    if (socket) {
      socket.on('receive_message', (data) => {
        if (activeChat && data.senderId === activeChat._id) {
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
        }
      });

      return () => socket.off('receive_message');
    }
  }, [socket, activeChat]);

  const fetchConversations = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_URL}/messages/conversations`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setConversations(res.data || []);
      if (res.data && res.data.length > 0 && !activeChat) {
        setActiveChat(res.data[0]);
      }
    } catch (err) {
      console.error('Error fetching conversations:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMessageThread = async (targetUserId) => {
    try {
      const res = await axios.get(`${API_URL}/messages/${targetUserId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(
        (res.data || []).map((m) => ({
          id: m._id,
          senderId: m.senderId,
          text: m.content,
          time: new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          status: m.status
        }))
      );
    } catch (err) {
      console.error('Error fetching thread:', err);
    }
  };

  const handleSendMessage = async (mediaUrl = null, forceSnap = false) => {
    const isSnap = forceSnap || isSnapMode;
    if (!inputMessage.trim() && !mediaUrl) return;

    if (!activeChat) {
      showToast('Select a conversation to message', 'info');
      return;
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

      const newMsg = {
        id: res.data._id || Date.now(),
        senderId: currentUser._id,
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
    c.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="h-full w-full flex bg-slate-900/40 rounded-3xl border border-white/10 overflow-hidden backdrop-blur-xl shadow-2xl relative">
      {/* Conversations Sidebar */}
      <div className="w-80 bg-slate-950/60 border-r border-white/10 flex flex-col shrink-0">
        <div className="p-4 border-b border-white/10 space-y-3">
          <h3 className="font-extrabold text-lg text-white">Direct Messages</h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search chats..."
              className="w-full bg-slate-900 border border-white/10 rounded-xl py-2 pl-9 pr-4 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-500"
            />
          </div>
        </div>

        {/* Conversation Items */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {loading ? (
            <p className="text-center text-xs text-slate-400 py-8">Loading conversations...</p>
          ) : filteredConversations.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p>No active chats yet.</p>
              <p className="text-[10px] text-slate-400 mt-1">Use Search in top header to add friends & start messaging!</p>
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isActive = activeChat?._id === conv._id;
              return (
                <button
                  key={conv._id}
                  onClick={() => setActiveChat(conv)}
                  className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-all text-left relative ${
                    isActive
                      ? 'bg-purple-600/20 border border-purple-500/30 text-white'
                      : 'hover:bg-slate-900/80 text-slate-300'
                  }`}
                >
                  <div className="relative shrink-0">
                    <img
                      src={conv.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                      alt={conv.username}
                      className="w-11 h-11 rounded-full object-cover border border-white/10 shadow-md"
                    />
                    <div
                      className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 ring-1 ring-slate-950 ${
                        conv.status === 'online' ? 'bg-emerald-400' : 'bg-slate-500'
                      }`}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm truncate text-white">{conv.username}</span>
                      <span className="text-[10px] text-slate-400">{conv.timestamp}</span>
                    </div>
                    <p className="text-xs text-slate-400 truncate mt-0.5">{conv.lastMessage}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      {activeChat ? (
        <div className="flex-1 flex flex-col bg-slate-950/40">
          {/* Chat Header */}
          <div className="h-16 px-6 bg-slate-900/60 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src={activeChat.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                alt={activeChat.username}
                className="w-10 h-10 rounded-full object-cover border border-white/10"
              />
              <div>
                <h4 className="font-bold text-sm text-white">{activeChat.username}</h4>
                <p className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                  <Circle className="w-1.5 h-1.5 fill-emerald-400" />
                  {activeChat.status === 'online' ? 'Online' : 'Offline'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-slate-400">
              <button className="p-2 rounded-xl hover:bg-slate-800 hover:text-emerald-400 transition-all">
                <Phone className="w-4 h-4" />
              </button>
              <button className="p-2 rounded-xl hover:bg-slate-800 hover:text-cyan-400 transition-all">
                <Video className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Message Thread */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="text-center text-slate-500 text-xs py-12">
                No messages in this thread yet. Say hello! 👋
              </div>
            ) : (
              messages.map((msg) => {
                const isMe = msg.senderId === currentUser._id;

                if (msg.isSnap) {
                  return (
                    <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                      <div className="p-3.5 rounded-2xl bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/40 text-amber-300 shadow-xl max-w-sm flex items-center gap-3">
                        <Flame className="w-6 h-6 text-amber-400 shrink-0 fill-amber-400 animate-pulse" />
                        <div className="flex-1">
                          <p className="text-xs font-bold text-white">
                            {msg.viewed ? 'Snap Auto-Destructed' : 'One-Time Ephemeral Snap'}
                          </p>
                          <p className="text-[10px] text-amber-300">
                            {msg.viewed ? 'Opened & Archived in Audit Log' : 'Click to view (single view limit)'}
                          </p>
                        </div>
                        {!msg.viewed ? (
                          <button
                            onClick={() => handleOpenSnapMessage(msg)}
                            className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs hover:scale-105 transition-all"
                          >
                            View
                          </button>
                        ) : (
                          <EyeOff className="w-4 h-4 text-slate-500" />
                        )}
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`max-w-md p-3.5 rounded-2xl text-sm shadow-xl ${
                        isMe
                          ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-br-none'
                          : 'bg-slate-900 border border-white/10 text-slate-100 rounded-bl-none'
                      }`}
                    >
                      {msg.mediaUrl && (
                        <img
                          src={msg.mediaUrl}
                          alt="Attachment"
                          className="w-full max-h-60 object-cover rounded-xl mb-2 border border-white/10"
                        />
                      )}
                      {msg.text && <p className="leading-relaxed">{msg.text}</p>}

                      <div className="flex items-center justify-end gap-1 text-[10px] opacity-70 mt-1">
                        <span>{msg.time}</span>
                        {isMe && <CheckCheck className="w-3.5 h-3.5 text-cyan-300" />}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Bar */}
          <div className="p-4 bg-slate-900/60 border-t border-white/10">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center gap-2"
            >
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setIsSnapMode(!isSnapMode)}
                  title={isSnapMode ? 'Snap Mode Enabled' : 'Enable Ephemeral One-Time Snap'}
                  className={`p-2.5 rounded-xl transition-all ${
                    isSnapMode
                      ? 'bg-amber-500/20 border border-amber-500 text-amber-400 shadow-[0_0_15px_#f59e0b]'
                      : 'hover:bg-slate-800 text-slate-400'
                  }`}
                >
                  <Flame className={`w-5 h-5 ${isSnapMode ? 'fill-amber-400' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={() => setIsCameraOpen(true)}
                  className="p-2.5 rounded-xl hover:bg-slate-800 text-cyan-400 transition-all"
                  title="Open Camera"
                >
                  <Camera className="w-5 h-5" />
                </button>

                <label className="p-2.5 rounded-xl hover:bg-slate-800 text-purple-400 cursor-pointer transition-all">
                  <Paperclip className="w-5 h-5" />
                  <input type="file" onChange={handleFileUpload} className="hidden" />
                </label>
              </div>

              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder={isSnapMode ? 'Type one-time snap message...' : 'Type a message...'}
                className={`flex-1 bg-slate-950 border rounded-2xl py-3 px-4 text-sm text-white placeholder-slate-500 focus:outline-none transition-all ${
                  isSnapMode ? 'border-amber-500/50 focus:border-amber-400' : 'border-white/10 focus:border-purple-500'
                }`}
              />

              <button
                type="submit"
                className={`p-3 rounded-2xl text-white shadow-lg hover:scale-105 transition-all ${
                  isSnapMode
                    ? 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-amber-500/25'
                    : 'bg-gradient-to-r from-purple-600 to-indigo-600 shadow-purple-500/20'
                }`}
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-400">
          <MessageSquare className="w-12 h-12 mb-3 text-purple-400 opacity-60" />
          <h4 className="text-base font-bold text-white mb-1">Select a Conversation</h4>
          <p className="text-xs max-w-sm">Choose a friend from the left sidebar or add new friends using the search bar to start messaging.</p>
        </div>
      )}

      {/* Snap Viewer Modal */}
      <AnimatePresence>
        {viewingSnapMedia && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-2xl flex items-center justify-center p-4"
          >
            <div className="relative max-w-md w-full aspect-square bg-slate-900 rounded-3xl overflow-hidden border border-white/20 shadow-2xl flex flex-col justify-between p-4">
              <img src={viewingSnapMedia} alt="Snap Media" className="absolute inset-0 w-full h-full object-cover" />
              <button
                onClick={() => setViewingSnapMedia(null)}
                className="absolute top-4 right-4 z-10 px-3 py-1.5 bg-black/60 text-white text-xs font-bold rounded-xl backdrop-blur-md"
              >
                Close & Destruct
              </button>
            </div>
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
