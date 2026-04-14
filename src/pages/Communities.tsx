import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, limit, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { CommunityChannel, UserUpload, Track } from '../types';
import { Users, Music, Video, Sparkles, Loader2, PlayCircle } from 'lucide-react';
import TrackCard from '../components/TrackCard';
import { useNavigate } from 'react-router-dom';
import { extractYoutubeId } from '../lib/youtube-utils';

export default function Communities({ onPlay }: { onPlay: (track: Track, queue?: Track[]) => void }) {
  const navigate = useNavigate();
  const [channels, setChannels] = useState<CommunityChannel[]>([]);
  const [recentUploads, setRecentUploads] = useState<UserUpload[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const channelsSnap = await getDocs(query(collection(db, 'channels'), limit(10)));
        const uploadsSnap = await getDocs(query(collection(db, 'uploads'), orderBy('createdAt', 'desc'), limit(12)));

        setChannels(channelsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as CommunityChannel)));
        setRecentUploads(uploadsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserUpload)));
      } catch (error) {
        console.error("Error fetching community data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 text-accent animate-spin" />
      </div>
    );
  }

  const convertToTrack = (upload: UserUpload): Track => ({
    id: upload.id,
    title: upload.title,
    artist: upload.artist,
    thumbnail: upload.thumbnail,
    youtubeId: extractYoutubeId(upload.url) || upload.id,
    duration: upload.duration || '0:00',
    category: 'Community'
  });

  return (
    <div className="p-4 md:p-8 pb-32">
      <div className="flex flex-col gap-12">
        {/* Hero Section */}
        <section className="relative h-[300px] rounded-3xl overflow-hidden bg-gradient-to-br from-accent/20 to-neon-purple/20 border border-white/5 flex flex-col justify-center p-8 md:p-12">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-accent mb-4">
              <Sparkles className="w-5 h-5" />
              <span className="text-sm font-bold uppercase tracking-widest">AudioX Communities</span>
            </div>
            <h1 className="text-4xl md:text-6xl font-black tracking-tighter mb-6">
              Discover the next <br /> <span className="text-accent">Generation</span> of Artists
            </h1>
            <p className="text-gray-400 text-lg font-medium">
              Explore independent channels, exclusive uploads, and a vibrant community of music creators.
            </p>
          </div>
        </section>

        {/* Featured Channels */}
        <section>
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-accent/10 rounded-lg">
                <Users className="w-5 h-5 text-accent" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight">Featured Channels</h2>
            </div>
          </div>
          
          {channels.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
              {channels.map(channel => (
                <div 
                  key={channel.id}
                  onClick={() => navigate(`/community/channel/${channel.id}`)}
                  className="flex flex-col items-center p-6 bg-white/5 rounded-2xl border border-white/5 hover:bg-white/10 transition-all cursor-pointer group"
                >
                  <div className="relative w-24 h-24 md:w-32 md:h-32 mb-4">
                    <img 
                      src={channel.thumbnail || `https://picsum.photos/seed/${channel.id}/200/200`} 
                      alt={channel.name}
                      className="w-full h-full rounded-full object-cover shadow-xl group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <h3 className="font-bold text-center line-clamp-1 group-hover:text-accent transition-colors">
                    {channel.name}
                  </h3>
                  <p className="text-[10px] text-gray-500 mt-1 font-bold uppercase tracking-widest">
                    {channel.subscribersCount} Subscribers
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white/5 border border-dashed border-white/10 rounded-3xl p-12 text-center">
              <p className="text-gray-500">No community channels yet. Be the first to create one!</p>
            </div>
          )}
        </section>

        {/* Recent Uploads */}
        <section>
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-accent/10 rounded-lg">
                <Music className="w-5 h-5 text-accent" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight">Recent Community Uploads</h2>
            </div>
          </div>

          {recentUploads.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {recentUploads.map(upload => (
                <TrackCard 
                  key={upload.id} 
                  track={convertToTrack(upload)} 
                  onPlay={(t) => onPlay(t, recentUploads.map(convertToTrack))} 
                />
              ))}
            </div>
          ) : (
            <div className="bg-white/5 border border-dashed border-white/10 rounded-3xl p-12 text-center">
              <p className="text-gray-500">No community uploads yet.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
