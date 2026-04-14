import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Heart, Music, Loader2, Search as SearchIcon, ListFilter, ChevronDown, Play } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import TrackCard from '../components/TrackCard';
import { Track } from '../types';
import axios from 'axios';
import { cn } from '../lib/utils';

export default function Library({ onPlay }: { onPlay: (track: Track, queue?: Track[]) => void }) {
  const { profile, loading: authLoading } = useAuth();
  const [searchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'all';
  
  const [likedTracks, setLikedTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);
  const [sortBy, setSortBy] = useState<'title' | 'artist' | 'date'>('date');

  const sortedTracks = [...likedTracks].sort((a, b) => {
    if (sortBy === 'title') {
      return a.title.localeCompare(b.title);
    } else if (sortBy === 'artist') {
      return a.artist.localeCompare(b.artist);
    } else {
      // For 'date', we use the original order from profile.favorites
      // which is preserved in likedTracks if we don't sort it otherwise.
      // However, since we fetch them in parallel, the order might be random.
      // We should map them back to the order in profile.favorites.
      const indexA = profile?.favorites?.indexOf(a.id) ?? 0;
      const indexB = profile?.favorites?.indexOf(b.id) ?? 0;
      return indexB - indexA; // Newest first (assuming end of array is newest)
    }
  });

  useEffect(() => {
    const fetchLiked = async () => {
      if (!profile?.favorites || profile.favorites.length === 0) {
        setLikedTracks([]);
        return;
      }
      
      setLoading(true);
      try {
        const trackPromises = profile.favorites.slice(0, 50).map(id => 
          axios.get(`/api/youtube/video?id=${id}`)
        );
        const responses = await Promise.all(trackPromises);
        const tracks: Track[] = responses.map(res => {
          const item = res.data.items?.[0];
          if (!item) return null;
          return {
            id: item.id,
            title: item.snippet.title,
            artist: item.snippet.channelTitle,
            thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.default?.url,
            youtubeId: item.id,
            duration: 'YouTube',
            category: 'Liked'
          };
        }).filter(t => t !== null) as Track[];
        
        setLikedTracks(tracks);
      } catch (err: any) {
        if (err.response?.status !== 403) {
          console.error("Error fetching liked tracks:", err);
        }
      } finally {
        setLoading(false);
      }
    };
    
    if (profile?.favorites) {
      fetchLiked();
    }
  }, [profile?.favorites]);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 text-accent animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8 pb-32">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <h1 className="text-4xl font-black tracking-tight">Your Library</h1>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 bg-white/5 p-1 rounded-xl border border-white/10">
            <Link 
              to="/library?tab=all"
              className={cn(
                "px-6 py-2 rounded-lg text-sm font-bold transition-all",
                activeTab === 'all' ? "bg-white text-black shadow-lg" : "text-gray-400 hover:text-white"
              )}
            >
              All
            </Link>
            <Link 
              to="/library?tab=liked"
              className={cn(
                "px-6 py-2 rounded-lg text-sm font-bold transition-all",
                activeTab === 'liked' ? "bg-white text-black shadow-lg" : "text-gray-400 hover:text-white"
              )}
            >
              Liked Songs
            </Link>
          </div>

          {activeTab === 'liked' && likedTracks.length > 0 && (
            <div className="flex items-center gap-4">
              <button 
                onClick={() => sortedTracks.length > 0 && onPlay(sortedTracks[0], sortedTracks)}
                className="px-6 py-2 bg-accent text-black font-black rounded-xl hover:scale-105 transition-all shadow-lg flex items-center gap-2 active:scale-95"
              >
                <Play className="w-4 h-4 fill-current" /> Play All
              </button>
              <div className="relative group">
                <button className="flex items-center gap-2 px-4 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-sm font-medium transition-colors">
                  <ListFilter className="w-4 h-4 text-accent" />
                  <span>Sort by: <span className="text-white capitalize">{sortBy === 'date' ? 'Date Added' : sortBy}</span></span>
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                </button>
                <div className="absolute right-0 top-full mt-2 w-48 bg-secondary border border-white/10 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-50 py-1 overflow-hidden">
                  <button 
                    onClick={() => setSortBy('date')}
                    className={cn(
                      "w-full text-left px-4 py-2 text-sm hover:bg-white/5 transition-colors",
                      sortBy === 'date' ? "text-accent bg-accent/5" : "text-gray-400"
                    )}
                  >
                    Date Added
                  </button>
                  <button 
                    onClick={() => setSortBy('title')}
                    className={cn(
                      "w-full text-left px-4 py-2 text-sm hover:bg-white/5 transition-colors",
                      sortBy === 'title' ? "text-accent bg-accent/5" : "text-gray-400"
                    )}
                  >
                    Title
                  </button>
                  <button 
                    onClick={() => setSortBy('artist')}
                    className={cn(
                      "w-full text-left px-4 py-2 text-sm hover:bg-white/5 transition-colors",
                      sortBy === 'artist' ? "text-accent bg-accent/5" : "text-gray-400"
                    )}
                  >
                    Artist
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Loader2 className="w-10 h-10 text-accent animate-spin" />
          <p className="text-gray-400 font-medium">Loading your library...</p>
        </div>
      ) : activeTab === 'liked' || activeTab === 'all' ? (
        likedTracks.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {sortedTracks.map(track => (
              <TrackCard key={track.id} track={track} onPlay={(t) => onPlay(t, sortedTracks)} />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6">
              <Heart className="w-10 h-10 text-gray-500" />
            </div>
            <h3 className="text-2xl font-bold mb-2">No liked songs yet</h3>
            <p className="text-gray-400 max-w-md mb-8">
              Tracks you heart will appear here. Start exploring to find your favorite edits.
            </p>
            <Link to="/search" className="px-8 py-3 bg-accent text-black font-bold rounded-full hover:scale-105 transition-transform shadow-xl neon-glow">
              Find Music
            </Link>
          </div>
        )
      ) : null}
    </div>
  );
}
