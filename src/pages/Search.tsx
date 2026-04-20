import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Search as SearchIcon, Filter, SlidersHorizontal, Music, User, PlayCircle, Loader2, Sparkles, Calendar, Clock, ChevronDown, CheckCircle2 } from 'lucide-react';
import { Track, Channel } from '../types';
import axios from 'axios';
import { cn } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import TrackCard from '../components/TrackCard';
import { MOCK_TRACKS } from '../constants';

const CATEGORIES = ['All', 'Liked Songs', 'Music', 'Trending', 'New Releases', 'Discovery', 'Radio'];

const DURATION_OPTIONS = [
  { label: 'Any Duration', value: 'any' },
  { label: 'Short (< 4 min)', value: 'short' },
  { label: 'Medium (4-20 min)', value: 'medium' },
  { label: 'Long (> 20 min)', value: 'long' },
];

const DATE_OPTIONS = [
  { label: 'Any Time', value: 'any' },
  { label: 'Today', value: 'today' },
  { label: 'This Week', value: 'this_week' },
  { label: 'This Month', value: 'this_month' },
  { label: 'This Year', value: 'this_year' },
];

export default function Search({ onPlay }: { onPlay: (track: Track, queue?: Track[]) => void }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile } = useAuth();
  
  // URL Param Parsing
  const params = new URLSearchParams(location.search);
  const q = params.get('q') || '';
  const category = params.get('category') || 'All';
  const durationParam = params.get('duration') || 'any';
  const dateParam = params.get('date') || 'any';

  // Internal states for the UI inputs (to allow typing before searching)
  const [localSearchQuery, setLocalSearchQuery] = useState(q);
  
  // Sync local search query with URL if it changes externally (e.g. from Header)
  useEffect(() => {
    setLocalSearchQuery(q);
  }, [q]);

  const [showFilters, setShowFilters] = useState(false);
  const [results, setResults] = useState<Track[]>([]);
  const [channels, setChannels] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [topResult, setTopResult] = useState<Track | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Function to update URL with new params
  const updateParams = (newParams: Record<string, string>) => {
    const nextParams = new URLSearchParams(location.search);
    Object.entries(newParams).forEach(([key, value]) => {
      if (value) nextParams.set(key, value);
      else nextParams.delete(key);
    });
    navigate(`/search?${nextParams.toString()}`);
  };

  const getPublishedAfter = (option: string) => {
    if (option === 'any') return undefined;
    const now = new Date();
    switch (option) {
      case 'today':
        now.setHours(0, 0, 0, 0);
        break;
      case 'this_week':
        now.setDate(now.getDate() - 7);
        break;
      case 'this_month':
        now.setMonth(now.getMonth() - 1);
        break;
      case 'this_year':
        now.setFullYear(now.getFullYear() - 1);
        break;
      default:
        return undefined;
    }
    return now.toISOString();
  };

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    // If e is present, it means it's a manual form submission
    if (e && localSearchQuery !== q) {
      updateParams({ q: localSearchQuery });
      return;
    }

    if (category === 'Liked Songs') {
      setResults([]);
      setChannels([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      let searchQuery = q.trim();
      if (category !== 'All' && category !== 'Liked Songs') {
        searchQuery = searchQuery ? `${searchQuery} ${category}` : category;
      }
      
      if (!searchQuery) {
        searchQuery = "Music Trending";
      }

      const publishedAfter = getPublishedAfter(dateParam);
      
      // Fetch Videos
      let videoUrl = `/api/youtube/search?q=${encodeURIComponent(searchQuery)}&maxResults=12&type=video`;
      if (durationParam !== 'any') videoUrl += `&videoDuration=${durationParam}`;
      if (publishedAfter) videoUrl += `&publishedAfter=${publishedAfter}`;

      // Fetch Channels
      let channelUrl = `/api/youtube/search?q=${encodeURIComponent(searchQuery)}&maxResults=4&type=channel`;

      const [videoRes, channelRes] = await Promise.all([
        axios.get(videoUrl),
        axios.get(channelUrl)
      ]);

      const videoItems = videoRes.data.items || [];
      const channelItems = channelRes.data.items || [];
      
      const tracks: Track[] = videoItems.map((item: any) => ({
        id: item.id.videoId,
        title: item.snippet.title,
        artist: item.snippet.channelTitle,
        artistId: item.snippet.channelId,
        thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.default?.url,
        youtubeId: item.id.videoId,
        duration: 'YouTube',
        category: category
      }));

      setResults(tracks);
      setChannels(channelItems);
      if (tracks.length > 0) {
        setTopResult(tracks[0]);
      }
    } catch (err: any) {
      console.error("Error searching YouTube:", err);
      
      if (err.response?.status === 403 || !q) {
        setResults(MOCK_TRACKS);
        setTopResult(MOCK_TRACKS[0]);
        if (err.response?.status === 403) {
          setError("YouTube API Quota Exceeded. Showing featured edits instead.");
        }
      } else if (err.response?.status === 401) {
        setError("YouTube API Key is missing. Please add YOUTUBE_API_KEY to Secrets.");
      } else {
        setError("Failed to fetch results from YouTube. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Trigger search when URL params change
  useEffect(() => {
    handleSearch();
  }, [q, category, durationParam, dateParam]);

  // Handle Liked Songs display
  const [likedTracks, setLikedTracks] = useState<Track[]>([]);
  
  useEffect(() => {
    if (category === 'Liked Songs' && profile?.favorites) {
      const fetchLiked = async () => {
        if (!profile.favorites || profile.favorites.length === 0) {
          setLikedTracks([]);
          return;
        }
        
        setLoading(true);
        try {
          const trackPromises = profile.favorites.slice(0, 20).map(id => 
            axios.get(`/api/youtube/videos?id=${id}`)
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
        } catch (err) {
          console.error("Error fetching liked tracks:", err);
        } finally {
          setLoading(false);
        }
      };
      
      fetchLiked();
    }
  }, [category, profile?.favorites]);

  const displayResults = category === 'Liked Songs' ? likedTracks : results;

  return (
    <div className="p-4 md:p-8 pb-32">
      <div className="flex flex-col gap-6 md:gap-8">
        {/* Search Header */}
        <div className="flex flex-col gap-4 md:gap-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 md:gap-6">
            <div className="flex-1 w-full max-w-2xl relative group">
              <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-accent transition-colors" />
              <form onSubmit={handleSearch}>
                <input 
                  type="text" 
                  placeholder="Search tracks, artists..."
                  value={localSearchQuery}
                  onChange={(e) => setLocalSearchQuery(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-full py-2.5 md:py-3 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-accent/50 focus:bg-white/10 transition-all"
                />
              </form>
            </div>
            <div className="flex items-center gap-3 w-full md:w-auto">
              <button 
                onClick={() => setShowFilters(!showFilters)}
                className={cn(
                  "flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2 border rounded-lg transition-all text-sm font-medium",
                  showFilters 
                    ? "bg-accent text-black border-accent" 
                    : "bg-white/5 border-white/10 text-gray-400 hover:text-white hover:bg-white/10"
                )}
              >
                <Filter className="w-4 h-4" />
                Filters
                <ChevronDown className={cn("w-4 h-4 transition-transform", showFilters && "rotate-180")} />
              </button>
            </div>
          </div>

          {/* Expanded Filters */}
          {showFilters && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-6 bg-white/5 rounded-2xl border border-white/10 animate-in fade-in slide-in-from-top-4 duration-300">
              <div className="space-y-3">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                  <Clock className="w-3 h-3" /> Duration
                </label>
                <div className="flex flex-wrap gap-2">
                  {DURATION_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => updateParams({ duration: opt.value })}
                      className={cn(
                        "px-4 py-1.5 rounded-full text-xs font-bold transition-all border",
                        durationParam === opt.value
                          ? "bg-white text-black border-white"
                          : "bg-transparent text-gray-400 border-white/10 hover:border-white/30 hover:text-white"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-3">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2">
                  <Calendar className="w-3 h-3" /> Upload Date
                </label>
                <div className="flex flex-wrap gap-2">
                  {DATE_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => updateParams({ date: opt.value })}
                      className={cn(
                        "px-4 py-1.5 rounded-full text-xs font-bold transition-all border",
                        dateParam === opt.value
                          ? "bg-white text-black border-white"
                          : "bg-transparent text-gray-400 border-white/10 hover:border-white/30 hover:text-white"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          <div className="relative group w-full md:w-64">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 mb-2 block ml-1">
              Browse Category
            </label>
            <select
              value={category}
              onChange={(e) => updateParams({ category: e.target.value })}
              className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-sm font-bold text-white outline-none focus:border-accent appearance-none transition-all cursor-pointer hover:bg-white/10"
            >
              {CATEGORIES.map(opt => (
                <option key={opt} value={opt} className="bg-secondary text-white">
                  {opt}
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-4 bottom-3.5 w-4 h-4 text-gray-400 pointer-events-none group-focus-within:text-accent transition-colors" />
          </div>
          
          {category === 'Liked Songs' && (
            <div className="hidden md:flex items-center gap-2 px-4 py-3 bg-accent/10 border border-accent/20 rounded-xl animate-in fade-in slide-in-from-left-2">
              <CheckCircle2 className="w-4 h-4 text-accent" />
              <span className="text-sm font-bold text-accent uppercase tracking-wider">Viewing Collection</span>
            </div>
          )}
        </div>

        {/* Error Banner for Quota */}
        {error && error.includes("Quota") && (
          <div className="bg-accent/10 border border-accent/20 rounded-2xl p-4 flex items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-accent" />
              <p className="text-sm font-medium text-gray-300">{error}</p>
            </div>
            <button 
              onClick={() => handleSearch()}
              className="text-xs font-bold text-accent hover:underline"
            >
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 className="w-10 h-10 text-accent animate-spin" />
            <p className="text-gray-400 font-medium">Searching YouTube...</p>
          </div>
        ) : error && !error.includes("Quota") ? (
          <div className="flex flex-col items-center justify-center py-20 text-center gap-4">
            <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mb-2">
              <SearchIcon className="w-10 h-10 text-red-500" />
            </div>
            <h3 className="text-2xl font-bold text-white">Search Error</h3>
            <p className="text-gray-400 max-w-md">{error}</p>
            {error.includes("Secrets") && (
              <div className="mt-4 p-4 bg-white/5 border border-white/10 rounded-xl text-sm text-gray-300 text-left max-w-lg">
                <p className="font-bold mb-2 text-accent">Quick Fix:</p>
                <ol className="list-decimal list-inside space-y-1">
                  <li>Open the <b>Secrets</b> panel (key icon 🔑)</li>
                  <li>Add <b>YOUTUBE_API_KEY</b></li>
                  <li>Paste your YouTube Data API v3 key</li>
                </ol>
              </div>
            )}
          </div>
        ) : displayResults.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-4">
            {/* Top Result */}
            {topResult && category !== 'Liked Songs' && (
              <div 
                onClick={() => onPlay(topResult, displayResults)}
                className="md:col-span-2 lg:col-span-1 bg-gradient-to-br from-white/10 to-transparent p-10 rounded-[2rem] border border-white/10 group cursor-pointer hover:bg-white/15 transition-all relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 blur-[60px] rounded-full -mr-16 -mt-16" />
                
                <h2 className="text-xl font-black mb-8 flex items-center gap-2 uppercase tracking-widest text-gray-400">
                  <Sparkles className="w-5 h-5 text-accent" /> Top Result
                </h2>
                
                <div className="flex flex-col items-center text-center relative z-10">
                  <div className="relative w-56 h-56 mb-8 rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] group-hover:scale-105 transition-transform duration-700">
                    <img 
                      src={topResult.thumbnail} 
                      alt={topResult.title} 
                      className="w-full h-full object-cover" 
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                      <PlayCircle className="w-20 h-20 text-accent fill-current shadow-2xl" />
                    </div>
                  </div>
                  <h3 className="text-3xl font-black mb-2 line-clamp-1 tracking-tight">{topResult.title}</h3>
                  <p className="text-xl text-gray-400 mb-8 flex items-center gap-2 font-medium">
                    {topResult.artist}
                  </p>
                  <button className="w-full py-4 bg-accent text-black font-black rounded-full hover:scale-105 transition-all shadow-[0_10px_30px_rgba(var(--accent-rgb),0.3)] active:scale-95">
                    Play Now
                  </button>
                </div>
              </div>
            )}

            {/* Browse All Section */}
            <div className={cn("md:col-span-2", category === 'Liked Songs' ? "lg:col-span-3" : "lg:col-span-2")}>
              {channels.length > 0 && category === 'All' && (
                <div className="mb-12">
                  <h2 className="text-xl font-bold mb-6">Channels</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {channels.map(channel => (
                      <div 
                        key={channel.id.channelId}
                        onClick={() => navigate(`/channel/${channel.id.channelId}`)}
                        className="flex flex-col items-center p-6 bg-white/5 rounded-2xl border border-white/5 hover:bg-white/10 transition-all cursor-pointer group"
                      >
                        <div className="relative w-24 h-24 mb-4">
                          <img 
                            src={channel.snippet.thumbnails.high?.url || channel.snippet.thumbnails.default?.url} 
                            alt={channel.snippet.title}
                            className="w-full h-full rounded-full object-cover shadow-xl group-hover:scale-105 transition-transform"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute -bottom-1 -right-1 bg-accent p-1 rounded-full shadow-lg">
                            <CheckCircle2 className="w-3 h-3 text-black fill-current" />
                          </div>
                        </div>
                        <h3 className="font-bold text-sm text-center line-clamp-1 group-hover:text-accent transition-colors">
                          {channel.snippet.title}
                        </h3>
                        <p className="text-[10px] text-gray-500 mt-1 font-bold uppercase tracking-widest">Channel</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <h2 className="text-xl font-bold mb-6">{category === 'Liked Songs' ? 'Your Liked Songs' : 'Search Results'}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {(category === 'Liked Songs' ? displayResults : displayResults.slice(1)).map(track => (
                  <TrackCard 
                    key={track.id} 
                    track={track} 
                    onPlay={(t) => onPlay(t, displayResults)} 
                  />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6">
              <SearchIcon className="w-10 h-10 text-gray-500" />
            </div>
            <h3 className="text-2xl font-bold mb-2">Search for your favorite tracks</h3>
            <p className="text-gray-400 max-w-md">
              Find your favorite songs, artists, or any other immersive audio experience directly from YouTube.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
