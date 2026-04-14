import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  Play, 
  Users, 
  Music, 
  Loader2, 
  ArrowLeft, 
  CheckCircle2, 
  Share2, 
  Heart,
  Info,
  Disc,
  TrendingUp,
  Download
} from 'lucide-react';
import axios from 'axios';
import { Track, Artist } from '../types';
import TrackCard from '../components/TrackCard';
import { motion } from 'motion/react';
import { MOCK_TRACKS } from '../constants';
import { useDownloads } from '../context/DownloadContext';

interface ArtistProfileProps {
  onPlay: (track: Track, queue?: Track[]) => void;
}

const ArtistProfile: React.FC<ArtistProfileProps> = ({ onPlay }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { downloadAll, downloadingIds } = useDownloads();
  const [artist, setArtist] = useState<Artist | null>(null);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'discography' | 'about'>('discography');

  useEffect(() => {
    const fetchArtistData = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        // Fetch channel/artist details from YouTube
        const channelRes = await axios.get(`/api/youtube/channel?id=${id}`);
        if (channelRes.data.items && channelRes.data.items.length > 0) {
          const item = channelRes.data.items[0];
          
          // Fetch biography from Gemini
          let bio = "Biography not available.";
          try {
            const bioRes = await axios.get(`/api/artist/bio?name=${encodeURIComponent(item.snippet.title)}`);
            bio = bioRes.data.bio;
          } catch (bioErr) {
            console.warn("Failed to fetch bio:", bioErr);
          }

          setArtist({
            id: item.id,
            name: item.snippet.title,
            bio: bio,
            thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.medium?.url,
            banner: item.brandingSettings?.image?.bannerExternalUrl,
            subscribers: item.statistics.subscriberCount,
            viewCount: item.statistics.viewCount,
          });
        }

        // Fetch artist tracks
        const videosRes = await axios.get(`/api/youtube/channelVideos?channelId=${id}&maxResults=20`);
        if (videosRes.data.items) {
          const mappedTracks: Track[] = videosRes.data.items.map((v: any) => ({
            id: v.id.videoId,
            title: v.snippet.title,
            artist: v.snippet.channelTitle,
            thumbnail: v.snippet.thumbnails.high?.url || v.snippet.thumbnails.medium?.url,
            youtubeId: v.id.videoId,
            category: 'Artist'
          }));
          setTracks(mappedTracks);
        }
      } catch (err: any) {
        console.error("Error fetching artist data:", err);
        setError("Failed to load artist profile. Please try again later.");
        // Fallback to mock tracks if API fails
        setTracks(MOCK_TRACKS);
      } finally {
        setLoading(false);
      }
    };

    fetchArtistData();
  }, [id]);

  const formatCount = (count?: string) => {
    if (!count) return '0';
    const num = parseInt(count);
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-accent animate-spin" />
      </div>
    );
  }

  if (error && !artist) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6">
          <Music className="w-10 h-10 text-gray-500" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Artist Not Found</h2>
        <p className="text-gray-400 mb-8 max-w-md">{error}</p>
        <button 
          onClick={() => navigate(-1)}
          className="bg-white text-black px-8 py-3 rounded-full font-bold hover:scale-105 transition-transform"
        >
          Go Back
        </button>
      </div>
    );
  }

  const displayArtist = artist || {
    id: 'mock-artist',
    name: 'Featured Artist',
    bio: 'Artist information currently unavailable.',
    thumbnail: 'https://picsum.photos/seed/artist/400/400',
    subscribers: '1000000'
  };

  return (
    <div className="flex-1 overflow-y-auto spotify-scrollbar pb-32">
      {/* Header / Banner Section */}
      <div className="relative h-[300px] md:h-[400px] w-full overflow-hidden">
        {displayArtist.banner ? (
          <img 
            src={displayArtist.banner} 
            alt="Banner" 
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-accent/30 via-primary to-primary" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/40 to-transparent" />
        
        <button 
          onClick={() => navigate(-1)}
          className="absolute top-8 left-8 p-2 bg-black/40 backdrop-blur-md rounded-full hover:bg-black/60 transition-colors z-10"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>

        <div className="absolute bottom-8 left-8 right-8 flex flex-col md:flex-row items-center md:items-end gap-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="relative group flex-shrink-0"
          >
            <img 
              src={displayArtist.thumbnail} 
              alt={displayArtist.name} 
              className="w-32 h-32 md:w-48 md:h-48 rounded-full border-4 border-primary shadow-2xl object-cover"
              referrerPolicy="no-referrer"
            />
          </motion.div>

          <div className="flex-1 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
              <span className="px-3 py-1 bg-accent/20 text-accent text-[10px] font-black rounded-full border border-accent/20">
                VERIFIED ARTIST
              </span>
            </div>
            <h1 className="text-4xl md:text-7xl font-black tracking-tighter mb-4 flex items-center justify-center md:justify-start gap-3">
              {displayArtist.name}
              <CheckCircle2 className="w-8 h-8 md:w-10 md:h-10 text-accent fill-current" />
            </h1>
            <div className="flex items-center justify-center md:justify-start gap-6 text-sm font-bold text-gray-300">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-accent" />
                <span>{formatCount(displayArtist.subscribers)} Monthly Listeners</span>
              </div>
              {displayArtist.viewCount && (
                <div className="hidden sm:flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-accent" />
                  <span>{formatCount(displayArtist.viewCount)} Total Plays</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="px-4 md:px-8 py-8 flex flex-wrap items-center gap-4 md:gap-6">
        <button 
          onClick={() => tracks.length > 0 && onPlay(tracks[0], tracks)}
          disabled={tracks.length === 0}
          className="w-full md:w-auto px-10 py-4 bg-accent text-black font-black rounded-full hover:scale-105 transition-all shadow-[0_10px_40px_rgba(var(--accent-rgb),0.3)] flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
        >
          <Play className="w-6 h-6 fill-current" /> Play All
        </button>
        <button 
          onClick={() => downloadAll(tracks)}
          disabled={tracks.length === 0 || downloadingIds.size > 0}
          className="w-full md:w-auto px-10 py-4 bg-white/5 border border-white/10 text-white font-black rounded-full hover:bg-white/10 transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
        >
          {downloadingIds.size > 0 ? <Loader2 className="w-6 h-6 animate-spin" /> : <Download className="w-6 h-6" />}
          Download All
        </button>
        <button className="p-4 bg-white/5 border border-white/10 rounded-full hover:bg-white/10 transition-all">
          <Heart className="w-6 h-6" />
        </button>
        <button className="p-4 bg-white/5 border border-white/10 rounded-full hover:bg-white/10 transition-all">
          <Share2 className="w-6 h-6" />
        </button>
      </div>

      {/* Tabs */}
      <div className="px-4 md:px-8">
        <div className="flex items-center gap-8 border-b border-white/10 mb-8">
          <button 
            onClick={() => setActiveTab('discography')}
            className={`pb-4 text-sm font-bold transition-all relative ${activeTab === 'discography' ? 'text-white' : 'text-gray-400 hover:text-white'}`}
          >
            Discography
            {activeTab === 'discography' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" />}
          </button>
          <button 
            onClick={() => setActiveTab('about')}
            className={`pb-4 text-sm font-bold transition-all relative ${activeTab === 'about' ? 'text-white' : 'text-gray-400 hover:text-white'}`}
          >
            About
            {activeTab === 'about' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" />}
          </button>
        </div>

        {activeTab === 'discography' ? (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <Disc className="w-6 h-6 text-accent" />
                Popular Releases
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {tracks.map((track, index) => (
                <motion.div
                  key={track.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <TrackCard track={track} onPlay={(t) => onPlay(t, tracks)} />
                </motion.div>
              ))}
            </div>
            {tracks.length === 0 && (
              <div className="py-20 text-center bg-white/5 rounded-3xl border border-dashed border-white/10">
                <Music className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-500">No releases found for this artist.</p>
              </div>
            )}
          </div>
        ) : (
          <div className="max-w-4xl">
            <div className="bg-white/5 rounded-3xl p-8 md:p-12 border border-white/5 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
                <Info className="w-32 h-32" />
              </div>
              <h2 className="text-3xl font-bold mb-8 flex items-center gap-3">
                <Info className="w-8 h-8 text-accent" />
                Biography
              </h2>
              <div className="prose prose-invert max-w-none">
                <p className="text-gray-300 text-lg leading-relaxed whitespace-pre-wrap">
                  {displayArtist.bio}
                </p>
              </div>
              
              <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8 pt-12 border-t border-white/10">
                <div>
                  <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-2">Monthly Listeners</p>
                  <p className="text-2xl font-black">{formatCount(displayArtist.subscribers)}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-2">Total Plays</p>
                  <p className="text-2xl font-black">{formatCount(displayArtist.viewCount)}</p>
                </div>
                <div>
                  <p className="text-gray-500 text-xs font-bold uppercase tracking-widest mb-2">Verified</p>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-accent fill-current" />
                    <p className="text-lg font-bold">Official Artist</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ArtistProfile;
