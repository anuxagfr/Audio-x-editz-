import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Users, Video, Eye, Calendar, ArrowLeft, CheckCircle2, Share2, MoreHorizontal, Loader2, Music } from 'lucide-react';
import axios from 'axios';
import { Track, Channel } from '../types';
import TrackCard from '../components/TrackCard';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';
import { MOCK_TRACKS } from '../constants';

interface ChannelProfileProps {
  onPlay: (track: Track, queue?: Track[]) => void;
}

const ChannelProfile: React.FC<ChannelProfileProps> = ({ onPlay }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [channel, setChannel] = useState<Channel | null>(null);
  const [videos, setVideos] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchChannelData = async () => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        // Fetch channel details
        const channelRes = await axios.get(`/api/youtube/channel?id=${id}`);
        if (channelRes.data.items && channelRes.data.items.length > 0) {
          const item = channelRes.data.items[0];
          setChannel({
            id: item.id,
            title: item.snippet.title,
            description: item.snippet.description,
            customUrl: item.snippet.customUrl,
            publishedAt: item.snippet.publishedAt,
            thumbnails: item.snippet.thumbnails,
            bannerImageUrl: item.brandingSettings?.image?.bannerExternalUrl,
            statistics: item.statistics
          });
        }

        // Fetch channel videos
        const videosRes = await axios.get(`/api/youtube/channelVideos?channelId=${id}`);
        if (videosRes.data.items) {
          const mappedVideos: Track[] = videosRes.data.items.map((v: any) => ({
            id: v.id.videoId,
            title: v.snippet.title,
            artist: v.snippet.channelTitle,
            thumbnail: v.snippet.thumbnails.high?.url || v.snippet.thumbnails.medium?.url,
            youtubeId: v.id.videoId,
            isPremium: Math.random() > 0.7 // Mock premium status
          }));
          setVideos(mappedVideos);
        }
      } catch (err: any) {
        if (err.response?.status !== 403) {
          console.error("Error fetching channel data:", err);
        }
        
        // Fallback to mock tracks to keep UI functional
        setVideos(MOCK_TRACKS);
        
        if (err.response?.status === 403) {
          setError("YouTube API limit reached. Showing featured edits instead.");
        } else {
          setError("Failed to load channel profile. Showing featured edits instead.");
        }
      } finally {
        setLoading(false);
      }
    };

    fetchChannelData();
  }, [id]);

  const formatCount = (count: string) => {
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

  if (!channel && !videos.length) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6">
          <Music className="w-10 h-10 text-gray-500" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Channel Not Found</h2>
        <p className="text-gray-400 mb-8 max-w-md">{error || "The channel you're looking for doesn't exist or is unavailable."}</p>
        <button 
          onClick={() => navigate(-1)}
          className="bg-white text-black px-8 py-3 rounded-full font-bold hover:scale-105 transition-transform"
        >
          Go Back
        </button>
      </div>
    );
  }

  const displayChannel = channel || {
    id: 'mock-channel',
    title: 'Featured Creator',
    description: 'YouTube API limit reached. Showing featured content.',
    thumbnails: { high: { url: 'https://picsum.photos/seed/creator/400/400' } },
    statistics: { subscriberCount: '1000000', videoCount: '500', viewCount: '10000000' }
  };

  return (
    <div className="flex-1 overflow-y-auto spotify-scrollbar pb-32">
      {/* Banner */}
      <div className="relative h-[300px] w-full overflow-hidden">
        {displayChannel.bannerImageUrl ? (
          <img 
            src={displayChannel.bannerImageUrl} 
            alt="Banner" 
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-b from-accent/20 to-primary" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/40 to-transparent" />
        
        <button 
          onClick={() => navigate(-1)}
          className="absolute top-8 left-8 p-2 bg-black/40 backdrop-blur-md rounded-full hover:bg-black/60 transition-colors z-10"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>
      </div>

      {/* Profile Info */}
      <div className="px-4 md:px-8 -mt-16 md:-mt-20 relative z-10">
        <div className="flex flex-col md:flex-row items-center md:items-end gap-6 md:gap-8">
          <div className="relative group flex-shrink-0">
            <img 
              src={displayChannel.thumbnails.high.url} 
              alt={displayChannel.title} 
              className="w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-primary shadow-2xl object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 rounded-full bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <Eye className="w-8 h-8 text-white" />
            </div>
          </div>

          <div className="flex-1 pb-4 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
              <h1 className="text-3xl md:text-6xl font-black tracking-tight">{displayChannel.title}</h1>
              <CheckCircle2 className="w-6 h-6 md:w-8 md:h-8 text-accent fill-current" />
            </div>
            
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 md:gap-6 text-xs md:text-sm font-bold text-gray-300">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-accent" />
                <span>{formatCount(displayChannel.statistics.subscriberCount)} Subscribers</span>
              </div>
              <div className="flex items-center gap-2">
                <Video className="w-4 h-4 text-accent" />
                <span>{formatCount(displayChannel.statistics.videoCount)} Videos</span>
              </div>
              <div className="hidden sm:flex items-center gap-2">
                <Eye className="w-4 h-4 text-accent" />
                <span>{formatCount(displayChannel.statistics.viewCount)} Views</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 md:gap-4 pb-4 w-full md:w-auto justify-center">
            <button 
              onClick={() => videos.length > 0 && onPlay(videos[0], videos)}
              disabled={videos.length === 0}
              className="flex-1 md:flex-none bg-white text-black px-6 md:px-8 py-2 md:py-3 rounded-full text-sm md:text-base font-bold hover:scale-105 transition-transform shadow-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:hover:scale-100 disabled:cursor-not-allowed"
            >
              <Play className="w-4 h-4 md:w-5 md:h-5 fill-current" /> Play All
            </button>
            <button className="flex-1 md:flex-none bg-accent text-black px-6 md:px-8 py-2 md:py-3 rounded-full text-sm md:text-base font-bold hover:scale-105 transition-transform shadow-lg shadow-accent/20">
              Subscribe
            </button>
          </div>
        </div>

        {/* Description */}
        <div className="mt-12 max-w-3xl">
          <h2 className="text-xl font-bold mb-4">About</h2>
          <p className="text-gray-400 leading-relaxed whitespace-pre-wrap">
            {displayChannel.description || "No description available."}
          </p>
        </div>

        {/* Content Tabs */}
        <div className="mt-16">
          <div className="flex items-center gap-8 border-b border-white/10 mb-8">
            <button className="pb-4 text-sm font-bold border-b-2 border-accent text-white">Videos</button>
            <button className="pb-4 text-sm font-bold text-gray-400 hover:text-white transition-colors">Playlists</button>
            <button className="pb-4 text-sm font-bold text-gray-400 hover:text-white transition-colors">Community</button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {videos.map((video, index) => (
              <motion.div
                key={video.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <TrackCard 
                  track={video} 
                  onPlay={() => onPlay(video, videos)} 
                />
              </motion.div>
            ))}
          </div>

          {videos.length === 0 && (
            <div className="py-20 text-center">
              <Video className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-500">No videos found for this channel.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChannelProfile;
