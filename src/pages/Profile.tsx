import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Crown, Mail, User, Heart, Settings as SettingsIcon, ShieldCheck, Download, Loader2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import TrackCard from '../components/TrackCard';
import { Track } from '../types';

export default function Profile({ onPlay }: { onPlay: (track: Track, queue?: Track[]) => void }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 text-accent animate-spin" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center">
        <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6">
          <User className="w-10 h-10 text-gray-500" />
        </div>
        <h1 className="text-3xl font-bold mb-4">Please Login</h1>
        <p className="text-gray-400 max-w-md mb-8">
          Login to view your profile, manage your subscription, and access your favorite tracks.
        </p>
      </div>
    );
  }

  // Mock favorites for display if real ones aren't available yet
  const favoriteTracks: Track[] = [
    {
      id: '1',
      title: 'Midnight City (Slowed + Reverb)',
      artist: 'AudioXEditz',
      thumbnail: 'https://picsum.photos/seed/music1/400/400',
      youtubeId: 'dQw4w9WgXcQ',
      duration: '4:20',
      isPremium: true
    }
  ];

  return (
    <div className="p-4 md:p-8 pb-32 max-w-6xl mx-auto">
      {/* Profile Header */}
      <div className="flex flex-col md:flex-row items-center gap-6 md:gap-8 mb-8 md:mb-12 bg-gradient-to-br from-white/5 to-transparent p-6 md:p-10 rounded-2xl md:rounded-3xl border border-white/5">
        <div className="relative group flex-shrink-0">
          <img 
            src={user.photoURL || ''} 
            alt={user.displayName || ''} 
            className="w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-white/10 group-hover:border-accent transition-all duration-500 shadow-2xl"
            referrerPolicy="no-referrer"
          />
          {profile?.isPremium && (
            <div className="absolute bottom-1 right-1 md:bottom-2 md:right-2 bg-accent p-1.5 md:p-2 rounded-full shadow-xl neon-glow">
              <Crown className="w-4 h-4 md:w-5 md:h-5 text-black" />
            </div>
          )}
        </div>
        
        <div className="flex-1 text-center md:text-left">
          <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4 mb-4">
            <h1 className="text-3xl md:text-5xl font-black tracking-tighter truncate">{user.displayName}</h1>
            <div className="flex items-center justify-center md:justify-start gap-2">
              {profile?.isPremium ? (
                <span className="px-3 md:px-4 py-1 bg-accent text-black text-[10px] md:text-xs font-bold rounded-full shadow-lg">PREMIUM</span>
              ) : (
                <span className="px-3 md:px-4 py-1 bg-white/10 text-white text-[10px] md:text-xs font-bold rounded-full">FREE PLAN</span>
              )}
            </div>
          </div>
          
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 md:gap-6 text-gray-400">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4" />
              <span className="text-xs md:text-sm truncate max-w-[200px]">{user.email}</span>
            </div>
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4" />
              <span className="text-xs md:text-sm">{profile?.favorites?.length || 0} Favorites</span>
            </div>
          </div>

          <div className="mt-6 md:mt-8 flex flex-col sm:flex-row items-center justify-center md:justify-start gap-3 md:gap-4">
            {!profile?.isPremium && (
              <Link to="/premium" className="w-full sm:w-auto px-8 py-2 bg-accent text-black font-bold rounded-full hover:scale-105 transition-transform shadow-xl neon-glow text-center">
                Upgrade Now
              </Link>
            )}
            <Link to="/creator" className="w-full sm:w-auto px-8 py-2 bg-white text-black font-bold rounded-full hover:scale-105 transition-transform shadow-xl text-center">
              {profile?.isCreator ? 'Creator Dashboard' : 'Become a Creator'}
            </Link>
            <Link to="/settings" className="w-full sm:w-auto px-8 py-2 bg-white/5 border border-white/10 text-white font-bold rounded-full hover:bg-white/10 transition-colors flex items-center justify-center gap-2">
              <SettingsIcon className="w-4 h-4" /> Edit Profile
            </Link>
          </div>
        </div>
      </div>

      {/* Subscription Status */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
        <div className="p-6 bg-secondary rounded-2xl border border-white/5">
          <div className="flex items-center gap-3 mb-4">
            <ShieldCheck className="w-5 h-5 text-accent" />
            <h3 className="font-bold">Subscription</h3>
          </div>
          <p className="text-2xl font-black mb-1">{profile?.isPremium ? 'Premium' : 'Free'}</p>
          <p className="text-xs text-gray-500">Next billing date: N/A</p>
        </div>
        <div className="p-6 bg-secondary rounded-2xl border border-white/5">
          <div className="flex items-center gap-3 mb-4">
            <Download className="w-5 h-5 text-neon-blue" />
            <h3 className="font-bold">Downloads</h3>
          </div>
          <p className="text-2xl font-black mb-1">{profile?.isPremium ? 'Unlimited' : 'None'}</p>
          <p className="text-xs text-gray-500">Available in high-fidelity</p>
        </div>
        <div className="p-6 bg-secondary rounded-2xl border border-white/5">
          <div className="flex items-center gap-3 mb-4">
            <Crown className="w-5 h-5 text-neon-purple" />
            <h3 className="font-bold">Member Since</h3>
          </div>
          <p className="text-2xl font-black mb-1">April 2026</p>
          <p className="text-xs text-gray-500">AudioXEditz Community</p>
        </div>
      </div>

      {/* Favorites Section */}
      <section>
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-3xl font-black tracking-tight">Your Favorites</h2>
          <button className="text-sm font-bold text-gray-400 hover:text-white transition-colors">Manage all</button>
        </div>
        
        {profile?.favorites && profile.favorites.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {/* In a real app, we would fetch the track metadata for these IDs */}
            {favoriteTracks.map(track => (
              <TrackCard key={track.id} track={track} onPlay={(t) => onPlay(t, favoriteTracks)} />
            ))}
          </div>
        ) : (
          <div className="bg-white/5 border border-dashed border-white/10 rounded-3xl p-20 text-center">
            <Heart className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">No favorites yet</h3>
            <p className="text-gray-400 mb-8">Start exploring and heart your favorite tracks to see them here.</p>
            <Link to="/search" className="px-8 py-3 bg-white text-black font-bold rounded-full hover:bg-gray-200 transition-colors">
              Explore Music
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
