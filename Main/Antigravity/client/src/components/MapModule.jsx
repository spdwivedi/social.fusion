import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { motion } from 'framer-motion';
import { MapPin, Navigation, Compass, ShieldCheck, RefreshCw, Radio } from 'lucide-react';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// Create custom animated div icon for map markers
const createCustomIcon = (avatarUrl, isOnline, name) => {
  return L.divIcon({
    className: 'custom-map-marker',
    html: `
      <div class="relative group cursor-pointer">
        <div class="w-10 h-10 rounded-full border-2 ${isOnline ? 'border-emerald-400 shadow-[0_0_12px_#34d399]' : 'border-slate-500'} bg-slate-900 overflow-hidden shadow-2xl">
          <img src="${avatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'}" class="w-full h-full object-cover" />
        </div>
        <div class="absolute -bottom-1 -right-1 w-3 h-3 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-slate-500'} ring-2 ring-slate-900"></div>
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

  return (
    <div className="h-full w-full flex flex-col bg-slate-900/40 rounded-3xl border border-white/10 overflow-hidden backdrop-blur-xl relative">
      {/* Map Control Floating Header */}
      <div className="absolute top-4 left-4 right-4 z-[400] flex items-center justify-between bg-slate-950/80 backdrop-blur-md p-3.5 rounded-2xl border border-white/10 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-rose-500/20 border border-rose-500/30">
            <Radio className="w-5 h-5 text-rose-400 animate-pulse" />
          </div>
          <div>
            <h4 className="font-extrabold text-sm text-white">Live Geolocation Map</h4>
            <p className="text-[10px] text-slate-400">
              Refresh Frequency: <span className="text-rose-300 font-semibold">{currentUser?.locationUpdateMode || '5min'}</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={requestLocation}
            disabled={locating}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600/30 border border-purple-500/40 text-purple-300 hover:text-white text-xs font-bold transition-all shadow-md"
          >
            <Navigation className={`w-3.5 h-3.5 ${locating ? 'animate-spin' : ''}`} />
            {locating ? 'Locating...' : 'My Location'}
          </button>
        </div>
      </div>

      {/* Leaflet Map Display */}
      <div className="flex-1 w-full h-full relative">
        <MapContainer
          center={userLocation}
          zoom={13}
          scrollWheelZoom={true}
          className="w-full h-full z-0"
          style={{ background: '#090d16' }}
        >
          <ChangeView center={userLocation} />
          {/* Dark Mode CartoDB TileLayer */}
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          />

          {/* Current User Marker */}
          <Marker
            position={userLocation}
            icon={createCustomIcon(currentUser?.avatarUrl, true, currentUser?.username)}
          >
            <Popup className="custom-popup">
              <div className="p-1 text-slate-900 font-sans">
                <p className="font-bold text-xs">{currentUser?.username} (You)</p>
                <p className="text-[10px] text-slate-600">Location Live Synced</p>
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
                <div className="p-1 text-slate-900 font-sans">
                  <p className="font-bold text-xs">{friend.username}</p>
                  <p className="text-[10px] text-emerald-600 font-semibold">{friend.status === 'online' ? 'Online Now' : 'Offline'}</p>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}
