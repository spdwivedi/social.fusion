import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { motion } from 'framer-motion';
import { MapPin, Navigation, Compass, ShieldCheck, RefreshCw, Radio } from 'lucide-react';
import axios from 'axios';
import { useTheme } from '../context/ThemeContext';

const API_URL = `${import.meta.env.VITE_API_URL || 'https://api-social-fusion.spdwivedi.me'}/api`;

// Create custom animated div icon for map markers
const createCustomIcon = (avatarUrl, isOnline, name) => {
  return L.divIcon({
    className: 'custom-map-marker',
    html: `
      <div class="relative group cursor-pointer">
        <div class="w-10 h-10 rounded-full border-2 ${isOnline ? 'border-emerald-400 shadow-[0_0_12px_#34d399]' : 'border-slate-400'} overflow-hidden shadow-2xl bg-black/40">
          <img src="${avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}" class="w-full h-full object-cover" />
        </div>
        <div class="absolute -bottom-1 -right-1 w-3 h-3 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-slate-400'} ring-2 ring-white"></div>
      </div>
    `,
    iconSize: [40, 40],
    iconAnchor: [20, 40]
  });
};

function ChangeView({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, map.getZoom());
    }
  }, [center, map]);
  return null;
}

export default function MapModule({ currentUser, token }) {
  const { theme } = useTheme();
  const [userLocation, setUserLocation] = useState([20.5937, 78.9629]); // Default India center
  const [hasLocationPermission, setHasLocationPermission] = useState(false);
  const [locating, setLocating] = useState(false);
  const [friends, setFriends] = useState([
    {
      _id: 'f1',
      username: 'Alex Morgan',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      status: 'online',
      lat: 20.6137,
      lng: 78.9829
    },
    {
      _id: 'f2',
      username: 'Sarah Chen',
      avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
      status: 'online',
      lat: 20.5737,
      lng: 78.9429
    }
  ]);

  useEffect(() => {
    requestLocation();
    fetchFriends();
  }, []);

  const requestLocation = () => {
    if (navigator.geolocation) {
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation([pos.coords.latitude, pos.coords.longitude]);
          setHasLocationPermission(true);
          setLocating(false);
        },
        (err) => {
          console.warn('Geolocation denied/unavailable:', err.message);
          setLocating(false);
        }
      );
    }
  };

  const fetchFriends = async () => {
    if (!token) return;
    try {
      const res = await axios.get(`${API_URL}/users/friends`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.data && res.data.length > 0) {
        setFriends(
          res.data.map((f, i) => ({
            ...f,
            lat: userLocation[0] + (i + 1) * 0.015,
            lng: userLocation[1] + (i + 1) * 0.015
          }))
        );
      }
    } catch (err) {
      console.error('Error fetching friends for map:', err);
    }
  };

  const tileUrl = theme === 'dark'
    ? 'https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

  return (
    <div className="h-full w-full flex flex-col glass-panel rounded-3xl overflow-hidden relative">
      {/* Map Control Floating Translucent Header */}
      <div className="absolute top-4 left-4 right-4 z-[400] flex items-center justify-between glass-card p-3.5 rounded-2xl shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-rose-500/20 border border-rose-500/30">
            <Radio className="w-5 h-5 text-rose-500 animate-pulse" />
          </div>
          <div>
            <h4 className="font-extrabold text-sm">Live Geolocation Map</h4>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">
              Refresh Frequency: <span className="text-rose-500 font-extrabold">{currentUser?.locationUpdateMode || '5min'}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <motion.button
            whileHover={{ scale: 1.04, brightness: 1.15 }}
            whileTap={{ scale: 0.93 }}
            transition={{ type: 'spring', stiffness: 450, damping: 22 }}
            onClick={requestLocation}
            disabled={locating}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 text-white text-xs font-extrabold shadow-md"
          >
            <Navigation className={`w-3.5 h-3.5 ${locating ? 'animate-spin' : ''}`} />
            {locating ? 'Locating...' : 'My Location'}
          </motion.button>
        </div>
      </div>

      {/* Leaflet Map Display */}
      <div className="flex-1 w-full h-full relative">
        <MapContainer
          center={userLocation}
          zoom={13}
          scrollWheelZoom={true}
          className="w-full h-full z-0"
        >
          <ChangeView center={userLocation} />
          {/* Dynamic Theme CartoDB TileLayer */}
          <TileLayer
            key={theme}
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url={tileUrl}
          />

          {/* Current User Marker */}
          <Marker
            position={userLocation}
            icon={createCustomIcon(currentUser?.avatarUrl, true, currentUser?.username)}
          >
            <Popup className="custom-popup">
              <div className="p-1 font-sans">
                <p className="font-extrabold text-xs">{currentUser?.username} (You)</p>
                <p className="text-[10px] text-slate-500 font-bold">Location Live Synced</p>
              </div>
            </Popup>
          </Marker>

          {/* Online Friends Markers */}
          {friends.map((friend) => (
            <Marker
              key={friend._id}
              position={[friend.lat || userLocation[0] + 0.01, friend.lng || userLocation[1] + 0.01]}
              icon={createCustomIcon(friend.avatarUrl, friend.status === 'online', friend.username)}
            >
              <Popup>
                <div className="p-1 font-sans">
                  <p className="font-extrabold text-xs">{friend.username}</p>
                  <p className="text-[10px] text-emerald-500 font-extrabold">{friend.status === 'online' ? 'Online Now' : 'Offline'}</p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
