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
        const response = await axios.get(`/api/youtube/search?q=Top+Music+Hits&maxResults=10&order=viewCount`);
        const items = response.data.items || [];
        
        const tracks: Track[] = items.map((item: any) => ({
          id: item.id.videoId,
          title: item.snippet.title,
          artist: item.snippet.channelTitle || 'AudioX Artist',
          artistId: item.snippet.channelId,
          thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.default?.url,
          youtubeId: item.id.videoId,
          duration: 'YouTube',
          category: 'Top Chart'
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
      <section className="relative w-full h-[400px] lg:h-[450px] rounded-[2.5rem] overflow-hidden mb-12 group shadow-[0_20px_50px_rgba(0,0,0,0.4)] animate-in fade-in zoom-in-95 duration-1000 max-w-[1400px] mx-auto flex-shrink-0">
        <img 
          src="https://picsum.photos/seed/ambience/1920/1080?blur=2" 
          alt="Hero" 
          id="hero-image"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-[4s] ease-out brightness-[0.7] contrast-[1.1]"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent flex flex-col justify-end p-8 sm:p-12">
          <div className="max-w-4xl">
            <div className="flex items-center gap-3 mb-6">
              <span className="px-5 py-1.5 bg-accent/90 backdrop-blur-md text-black text-[10px] sm:text-xs font-black rounded-full flex items-center gap-2 shadow-[0_0_30px_rgba(var(--accent-rgb),0.5)] tracking-widest uppercase">
                <Crown className="w-4 h-4" /> Editorial Choice
              </span>
            </div>
            <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tighter mb-6 leading-[0.9] animate-in slide-in-from-left-8 duration-700 delay-200">
              Pure <span className="text-accent underline decoration-accent/30 decoration-[6px] underline-offset-[8px]">Audio</span> Immersion
            </h1>
            <p className="hidden sm:block text-gray-300 max-w-xl mb-8 text-base md:text-lg font-medium leading-relaxed opacity-0 group-hover:opacity-100 transition-opacity duration-700 delay-300">
              Welcome to the new standard of streaming. High-fidelity audio, curated collections, and an interface designed for the focused listener.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              <button 
                id="hero-play-button"
                onClick={() => onPlay(MOCK_TRACKS[0], MOCK_TRACKS)}
                className="px-8 py-4 bg-accent text-black text-sm md:text-base font-black rounded-full hover:scale-105 transition-all shadow-[0_15px_60px_rgba(var(--accent-rgb),0.4)] hover:shadow-[0_20px_80px_rgba(var(--accent-rgb),0.6)] active:scale-95 text-center uppercase tracking-widest"
              >
                Start Stream
              </button>
              <button 
                onClick={() => navigate('/search')}
                className="px-8 py-4 bg-white/5 backdrop-blur-3xl border border-white/10 text-white text-sm md:text-base font-black rounded-full hover:bg-white/10 transition-all hover:border-white/20 active:scale-95 text-center uppercase tracking-widest"
              >
                Browse Mixes
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Sections */}
      <div className="space-y-12">
        {/* Recently Played Section */}
        {profile?.recentlyPlayed && profile.recentlyPlayed.length > 0 && (
          <section className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-accent/10 rounded-2xl border border-accent/20">
                  <History className="w-6 h-6 text-accent" />
                </div>
                <div>
                  <h2 className="text-3xl font-black tracking-tighter uppercase italic">Recently Played</h2>
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-1">Pick up where you left off</p>
                </div>
              </div>
              <button 
                onClick={() => navigate('/library?tab=all')}
                className="text-xs font-black text-gray-400 hover:text-white transition-colors uppercase tracking-widest border-b-2 border-transparent hover:border-accent"
              >
                View History
              </button>
            </div>
            
            <div className="flex gap-6 overflow-x-auto pb-6 spotify-scrollbar -mx-2 px-2">
              {profile.recentlyPlayed.map(track => (
                <div key={track.id} className="min-w-[280px] max-w-[280px]">
                  <TrackCard track={track} onPlay={(t) => onPlay(t, profile.recentlyPlayed || [])} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Top Trending Section */}
        <section className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-neon-purple/10 rounded-2xl border border-neon-purple/20">
                <Sparkles className="w-6 h-6 text-neon-purple" />
              </div>
              <div>
                <h2 className="text-3xl font-black tracking-tighter uppercase italic">Global Top Chart</h2>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-1">Trending across AudioX</p>
              </div>
            </div>
            <button 
              onClick={() => navigate('/search?q=Top+Music+Hits')}
              className="text-xs font-black text-gray-400 hover:text-white transition-colors uppercase tracking-widest border-b-2 border-transparent hover:border-accent"
            >
              See highlights
            </button>
          </div>
          
          {topLoading ? (
            <div className="flex items-center justify-center py-32 bg-white/[0.02] rounded-[2rem] border border-white/5">
              <Loader2 className="w-10 h-10 text-accent animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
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

        <section className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-accent/10 rounded-2xl border border-accent/20">
                <TrendingUp className="w-6 h-6 text-accent" />
              </div>
              <div>
                <h2 className="text-3xl font-black tracking-tighter uppercase italic">Curated For You</h2>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-1">Based on your atmosphere</p>
              </div>
            </div>
            <button 
              onClick={() => navigate('/search?category=Discovery')}
              className="text-xs font-black text-gray-400 hover:text-white transition-colors uppercase tracking-widest border-b-2 border-transparent hover:border-accent"
            >
              Explore all
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {MOCK_TRACKS.map(track => (
              <TrackCard key={track.id} track={track} onPlay={(t) => onPlay(t, MOCK_TRACKS)} />
            ))}
          </div>
        </section>

        <section className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-neon-blue/10 rounded-2xl border border-neon-blue/20">
                <Radio className="w-6 h-6 text-neon-blue" />
              </div>
              <div>
                <h2 className="text-3xl font-black tracking-tighter uppercase italic">Atmospheric Mix</h2>
                <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mt-1">Immersive soundscapes for you</p>
              </div>
            </div>
            <button 
              onClick={() => navigate('/search?category=Discovery')}
              className="text-xs font-black text-gray-400 hover:text-white transition-colors uppercase tracking-widest border-b-2 border-transparent hover:border-accent"
            >
              See all
            </button>
          </div>
          
          {loading ? (
            <div className="flex items-center justify-center py-32 bg-white/[0.02] rounded-[2rem] border border-white/5">
              <Loader2 className="w-10 h-10 text-accent animate-spin" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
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
                <h3 className="text-3xl font-bold">Featured Creator: <span className="text-accent">{featuredChannel?.snippet?.title || "AudioX Curator"}</span></h3>
                {featuredChannel && <CheckCircle2 className="w-6 h-6 text-accent fill-current" />}
              </div>
              <p className="text-gray-400 mb-6 max-w-2xl line-clamp-2">
                {featuredChannel?.snippet?.description || "An exceptional creator delivering high-fidelity audio experiences. Dive into their latest work and discover the future of sound."}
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
