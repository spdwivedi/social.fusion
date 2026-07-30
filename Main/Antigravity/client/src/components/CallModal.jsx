import React, { useRef, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff, RefreshCw, Volume2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export default function CallModal({
  isOpen,
  onClose,
  callData, // { callType: 'video' | 'audio', isIncoming: boolean, targetUser: {}, signalData: {} }
  socket,
  currentUser
}) {
  const { showToast } = useToast();
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerRef = useRef(null);
  const localStreamRef = useRef(null);

  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOff, setIsVideoOff] = useState(false);
  const [callStatus, setCallStatus] = useState('ringing'); // 'ringing' | 'connected' | 'ended'

  useEffect(() => {
    if (isOpen && callData) {
      initCall();
    } else {
      endCallCleanup();
    }
    return () => endCallCleanup();
  }, [isOpen, callData]);

  useEffect(() => {
    if (socket) {
      socket.on('call_accepted', async ({ signalData }) => {
        setCallStatus('connected');
        if (peerRef.current && signalData) {
          try {
            await peerRef.current.setRemoteDescription(new RTCSessionDescription(signalData));
          } catch (e) {
            console.error('Error setting remote description:', e);
          }
        }
      });

      socket.on('call_rejected', () => {
        showToast('Call declined by user', 'info');
        setCallStatus('ended');
        setTimeout(onClose, 1500);
      });

      socket.on('ice_candidate', async ({ candidate }) => {
        if (peerRef.current && candidate) {
          try {
            await peerRef.current.addIceCandidate(new RTCIceCandidate(candidate));
          } catch (e) {
            console.error('Error adding ICE candidate:', e);
          }
        }
      });

      socket.on('end_call', () => {
        showToast('Call ended', 'info');
        setCallStatus('ended');
        setTimeout(onClose, 1000);
      });

      return () => {
        socket.off('call_accepted');
        socket.off('call_rejected');
        socket.off('ice_candidate');
        socket.off('end_call');
      };
    }
  }, [socket]);

  const initCall = async () => {
    try {
      const constraints = {
        audio: true,
        video: callData.callType === 'video'
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      localStreamRef.current = stream;

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      const configuration = {
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
      };
      const pc = new RTCPeerConnection(configuration);
      peerRef.current = pc;

      stream.getTracks().forEach((track) => pc.addTrack(track, stream));

      pc.ontrack = (event) => {
        if (remoteVideoRef.current && event.streams[0]) {
          remoteVideoRef.current.srcObject = event.streams[0];
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate && socket && callData.targetUser) {
          socket.emit('ice_candidate', {
            toUserId: callData.targetUser._id,
            candidate: event.candidate
          });
        }
      };

      if (!callData.isIncoming) {
        // Outgoing Call: Create Offer
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        socket.emit('call_user', {
          toUserId: callData.targetUser._id,
          callerInfo: {
            _id: currentUser._id,
            username: currentUser.username,
            avatarUrl: currentUser.avatarUrl
          },
          signalData: offer,
          callType: callData.callType
        });
      } else if (callData.signalData) {
        // Incoming Call: Wait for user to click Accept
      }
    } catch (err) {
      console.error('WebRTC Init Error:', err);
      showToast('Camera/Microphone permission denied', 'error');
      onClose();
    }
  };

  const handleAcceptIncomingCall = async () => {
    if (!peerRef.current || !callData.signalData) return;
    try {
      await peerRef.current.setRemoteDescription(new RTCSessionDescription(callData.signalData));
      const answer = await peerRef.current.createAnswer();
      await peerRef.current.setLocalDescription(answer);

      socket.emit('accept_call', {
        toUserId: callData.targetUser._id,
        signalData: answer
      });

      setCallStatus('connected');
    } catch (e) {
      console.error('Accept call error:', e);
    }
  };

  const handleRejectCall = () => {
    if (socket && callData?.targetUser) {
      socket.emit('reject_call', { toUserId: callData.targetUser._id });
    }
    onClose();
  };

  const handleEndCall = () => {
    if (socket && callData?.targetUser) {
      socket.emit('end_call', { toUserId: callData.targetUser._id });
    }
    endCallCleanup();
    onClose();
  };

  const endCallCleanup = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => track.stop());
      localStreamRef.current = null;
    }
    if (peerRef.current) {
      peerRef.current.close();
      peerRef.current = null;
    }
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoOff(!videoTrack.enabled);
      }
    }
  };

  if (!isOpen || !callData) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-2xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.9 }}
          className="relative w-full max-w-2xl bg-slate-900 border border-white/20 rounded-3xl overflow-hidden shadow-2xl flex flex-col h-[580px] text-white"
        >
          {/* Main Remote Video Stream Viewport */}
          <div className="relative flex-1 bg-black overflow-hidden flex items-center justify-center">
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />

            {/* Local Camera Picture-in-Picture */}
            <div className="absolute top-4 right-4 w-36 aspect-[3/4] bg-slate-950 rounded-2xl overflow-hidden border-2 border-white/20 shadow-2xl z-20">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />
            </div>

            {/* Call Status Overlay (Ringing / Connecting) */}
            {callStatus === 'ringing' && (
              <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md flex flex-col items-center justify-center z-10 p-6 text-center space-y-4">
                <div className="relative">
                  <img
                    src={callData.targetUser?.avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}
                    alt={callData.targetUser?.username}
                    className="w-24 h-24 rounded-full object-cover border-4 border-purple-500 shadow-2xl animate-pulse"
                  />
                  <div className="absolute -inset-2 rounded-full border-2 border-purple-500/40 animate-ping" />
                </div>

                <div>
                  <h3 className="font-extrabold text-xl text-white">
                    {callData.targetUser?.username || 'User'}
                  </h3>
                  <p className="text-xs text-purple-400 font-semibold mt-1">
                    {callData.isIncoming
                      ? `Incoming ${callData.callType === 'video' ? 'Video' : 'Audio'} Call...`
                      : `Calling ${callData.targetUser?.username}...`}
                  </p>
                </div>

                {callData.isIncoming && (
                  <div className="flex items-center gap-6 pt-4">
                    <button
                      onClick={handleRejectCall}
                      className="p-4 rounded-full bg-rose-600 hover:bg-rose-500 text-white shadow-xl shadow-rose-600/40 hover:scale-110 transition-all"
                    >
                      <PhoneOff className="w-6 h-6" />
                    </button>
                    <button
                      onClick={handleAcceptIncomingCall}
                      className="p-4 rounded-full bg-emerald-500 hover:bg-emerald-400 text-white shadow-xl shadow-emerald-500/40 hover:scale-110 transition-all animate-bounce"
                    >
                      <Phone className="w-6 h-6" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Call Controls Bar */}
          <div className="h-20 bg-slate-950/90 border-t border-white/10 px-6 flex items-center justify-center gap-6">
            <button
              onClick={toggleMute}
              className={`p-3.5 rounded-full border transition-all ${
                isMuted
                  ? 'bg-rose-500/20 border-rose-500 text-rose-400'
                  : 'bg-slate-800 border-white/10 text-slate-200 hover:bg-slate-700'
              }`}
              title={isMuted ? 'Unmute Microphone' : 'Mute Microphone'}
            >
              {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            {callData.callType === 'video' && (
              <button
                onClick={toggleVideo}
                className={`p-3.5 rounded-full border transition-all ${
                  isVideoOff
                    ? 'bg-rose-500/20 border-rose-500 text-rose-400'
                    : 'bg-slate-800 border-white/10 text-slate-200 hover:bg-slate-700'
                }`}
                title={isVideoOff ? 'Turn Camera On' : 'Turn Camera Off'}
              >
                {isVideoOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
              </button>
            )}

            <button
              onClick={handleEndCall}
              className="p-4 rounded-full bg-rose-600 hover:bg-rose-500 text-white shadow-xl shadow-rose-600/40 hover:scale-110 transition-all"
              title="End Call"
            >
              <PhoneOff className="w-6 h-6" />
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
