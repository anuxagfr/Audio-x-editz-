import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Track } from '../types';
import TrackCard from '../components/TrackCard';
import { Crown, Sparkles, TrendingUp, Radio, Loader2, CheckCircle2, History } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { MOCK_TRACKS } from '../constants';

// Predefined Playlists for Discovery
const DISCOVERY_PLAYLIST_ID = 'PL4fGSI1pDJn6puJdseH2Rt9sMvt9E2M4i'; // Example: Popular Music

export default function Home({ onPlay }: { onPlay: (track: Track, queue?: Track[]) => void }) {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [discoveryTracks, setDiscoveryTracks] = useState<Track[]>([]);
  const [topVideos, setTopVideos] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [topLoading, setTopLoading] = useState(true);
  const [featuredChannel, setFeaturedChannel] = useState<any>(null);
  const [quotaError, setQuotaError] = useState(false);

  useEffect(() => {
    const fetchDiscovery = async () => {
      try {
        const response = await axios.get(`/api/youtube/playlistItems?playlistId=${DISCOVERY_PLAYLIST_ID}&maxResults=10`);
        const items = response.data.items || [];
        
        const tracks: Track[] = items.map((item: any) => ({
          id: item.contentDetails.videoId,
          title: item.snippet.title,
          artist: item.snippet.videoOwnerChannelTitle || 'YouTube Artist',
          artistId: item.snippet.videoOwnerChannelId,
          thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.default?.url,
          youtubeId: item.contentDetails.videoId,
          duration: 'YouTube',
          category: 'Discovery'
        }));
        
        setDiscoveryTracks(tracks);
      } catch (error: any) {
        if (error.response?.status === 403) {
          setQuotaError(true);
        } else {
          console.error("Error fetching discovery tracks:", error);
        }
        // Fallback to mock data for any error to keep the UI functional
        setDiscoveryTracks(MOCK_TRACKS.slice(0, 5));
      } finally {
        setLoading(false);
      }
    };

    const fetchTopVideos = async () => {
      try {
        const response = await axios.get(`/api/youtube/search?q=@audioxeditz&maxResults=10&order=viewCount`);
        const items = response.data.items || [];
        
        const tracks: Track[] = items.map((item: any) => ({
          id: item.id.videoId,
          title: item.snippet.title,
          artist: item.snippet.channelTitle || 'AudioXEditz',
          artistId: item.snippet.channelId,
          thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.default?.url,
          youtubeId: item.id.videoId,
          duration: 'YouTube',
          category: 'Top Edits'
        }));
        
        setTopVideos(tracks);
      } catch (error: any) {
        if (error.response?.status === 403) {
          setQuotaError(true);
        } else {
          console.error("Error fetching top videos:", error);
        }
        // Fallback to mock data for any error
        setTopVideos(MOCK_TRACKS);
      } finally {
        setTopLoading(false);
      }
    };

    const fetchFeaturedChannel = async () => {
      try {
        const response = await axios.get(`/api/youtube/channel?id=UC-9-kyTW8ZkZNDHQJ6FgpwQ`);
        if (response.data.items && response.data.items.length > 0) {
          setFeaturedChannel(response.data.items[0]);
        }
      } catch (error: any) {
        if (error.response?.status === 403) {
          setQuotaError(true);
        } else {
          console.error("Error fetching featured channel:", error);
        }
        // No explicit fallback needed as the UI handles null featuredChannel
      }
    };

    fetchDiscovery();
    fetchTopVideos();
    fetchFeaturedChannel();
  }, []);

  return (
    <div className="p-4 md:p-8 pb-32">
      {/* Quota Error Banner */}
      {quotaError && (
        <div className="mb-8 bg-accent/10 border border-accent/20 rounded-2xl p-4 flex items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-accent" />
            <p className="text-sm font-medium text-gray-300">YouTube API Quota Exceeded. Showing featured edits instead.</p>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="relative h-[350px] md:h-[450px] rounded-2xl md:rounded-[2rem] overflow-hidden mb-8 md:mb-12 group shadow-2xl">
        <img 
          src="https://picsum.photos/seed/hero/1600/600" 
          alt="Hero" 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-[2s] ease-out"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-transparent flex flex-col justify-end p-6 md:p-12">
          <div className="flex items-center gap-3 mb-4 md:mb-6">
            <span className="px-3 md:px-4 py-1 bg-accent text-black text-[8px] md:text-[10px] font-black rounded-full flex items-center gap-1.5 shadow-[0_0_20px_rgba(var(--accent-rgb),0.4)]">
              <Crown className="w-3 md:w-3.5 h-3 md:h-3.5" /> FEATURED
            </span>
            <span className="px-3 md:px-4 py-1 bg-white/10 backdrop-blur-xl border border-white/10 text-white text-[8px] md:text-[10px] font-black rounded-full">
              NEW RELEASE
            </span>
          </div>
          <h1 className="text-4xl md:text-7xl font-black tracking-tighter mb-4 md:mb-6 leading-none">
            AudioX<span className="text-accent">Editz</span> <br className="hidden md:block" />
            <span className="text-white/90"> Originals</span>
          </h1>
          <p className="hidden md:block text-gray-300 max-w-2xl mb-8 text-lg font-medium leading-relaxed">
            Experience music like never before. High-quality edits, bass boosted tracks, and immersive 8D audio experiences crafted for the ultimate listener.
          </p>
          <div className="flex items-center gap-4 md:gap-6">
            <button 
              onClick={() => onPlay(MOCK_TRACKS[0], MOCK_TRACKS)}
              className="px-6 md:px-10 py-3 md:py-4 bg-accent text-black text-sm md:text-base font-black rounded-full hover:scale-105 transition-all shadow-[0_10px_40px_rgba(var(--accent-rgb),0.3)] hover:shadow-[0_15px_50px_rgba(var(--accent-rgb),0.5)] active:scale-95"
            >
              Listen Now
            </button>
            <button className="px-6 md:px-10 py-3 md:py-4 bg-white/5 backdrop-blur-xl border border-white/10 text-white text-sm md:text-base font-black rounded-full hover:bg-white/10 transition-all hover:border-white/20 active:scale-95">
              Explore
            </button>
          </div>
        </div>
      </section>

      {/* Featured Sections */}
      <div className="space-y-12">
        {/* Recently Played Section */}
        {profile?.recentlyPlayed && profile.recentlyPlayed.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-accent/10 rounded-lg">
                  <History className="w-5 h-5 text-accent" />
                </div>
                <h2 className="text-2xl font-bold tracking-tight">Recently Played</h2>
              </div>
            </div>
            
            <div className="flex gap-6 overflow-x-auto pb-4 spotify-scrollbar -mx-2 px-2">
              {profile.recentlyPlayed.map(track => (
                <div key={track.id} className="min-w-[240px] max-w-[240px]">
                  <TrackCard track={track} onPlay={(t) => onPlay(t, profile.recentlyPlayed || [])} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* AudioXEditz Top Videos Section */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-accent/10 rounded-lg">
                <Sparkles className="w-5 h-5 text-accent" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight">AudioXEditz Top Videos</h2>
            </div>
            <button className="text-sm font-bold text-gray-400 hover:text-white transition-colors">See all</button>
          </div>
          
          {topLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 text-accent animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {topVideos.length > 0 ? (
                topVideos.map(track => (
                  <TrackCard key={track.id} track={track} onPlay={(t) => onPlay(t, topVideos)} />
                ))
              ) : (
                MOCK_TRACKS.map(track => (
                  <TrackCard key={track.id} track={track} onPlay={(t) => onPlay(t, MOCK_TRACKS)} />
                ))
              )}
            </div>
          )}
        </section>

        <section>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-accent/10 rounded-lg">
                <TrendingUp className="w-5 h-5 text-accent" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight">Trending Edits</h2>
            </div>
            <button className="text-sm font-bold text-gray-400 hover:text-white transition-colors">See all</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {MOCK_TRACKS.map(track => (
              <TrackCard key={track.id} track={track} onPlay={(t) => onPlay(t, MOCK_TRACKS)} />
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-neon-blue/10 rounded-lg">
                <Radio className="w-5 h-5 text-neon-blue" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight">Discovery Mix</h2>
            </div>
            <button className="text-sm font-bold text-gray-400 hover:text-white transition-colors">See all</button>
          </div>
          
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 text-accent animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {discoveryTracks.map(track => (
                <TrackCard key={track.id} track={track} onPlay={(t) => onPlay(t, discoveryTracks)} />
              ))}
            </div>
          )}
        </section>

        <section className="bg-gradient-to-br from-secondary to-black p-8 rounded-3xl border border-white/5">
          <div className="flex flex-col md:flex-row items-center gap-8">
            <div className="w-48 h-48 rounded-2xl overflow-hidden shadow-2xl flex-shrink-0 bg-white/5">
              <img 
                src={featuredChannel?.snippet?.thumbnails?.high?.url || "https://picsum.photos/seed/creator/400/400"} 
                alt="Creator" 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex-1 text-center md:text-left">
              <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
                <h3 className="text-3xl font-bold">Featured Creator: <span className="text-accent">{featuredChannel?.snippet?.title || "BassMaster"}</span></h3>
                {featuredChannel && <CheckCircle2 className="w-6 h-6 text-accent fill-current" />}
              </div>
              <p className="text-gray-400 mb-6 max-w-2xl line-clamp-2">
                {featuredChannel?.snippet?.description || "The king of bass boosted edits. Check out their latest collaboration with AudioXEditz and experience the deepest lows in the industry."}
              </p>
              <div className="flex items-center justify-center md:justify-start gap-4">
                <button 
                  onClick={() => featuredChannel && navigate(`/artist/${featuredChannel.id}`)}
                  className="px-6 py-2 bg-white text-black font-bold rounded-full hover:bg-gray-200 transition-colors"
                >
                  View Artist
                </button>
                <button className="px-6 py-2 bg-white/5 border border-white/10 text-white font-bold rounded-full hover:bg-white/10 transition-colors">
                  Follow
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
