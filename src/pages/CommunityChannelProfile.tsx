import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
  collection, 
  query, 
  where, 
  getDocs, 
  doc, 
  getDoc,
  orderBy
} from 'firebase/firestore';
import { db } from '../firebase';
import { CommunityChannel, UserUpload, Track } from '../types';
import { 
  Users, 
  Music, 
  Loader2, 
  ArrowLeft, 
  CheckCircle2, 
  Share2, 
  Heart,
  Info,
  Disc,
  Play
} from 'lucide-react';
import TrackCard from '../components/TrackCard';
import { motion } from 'motion/react';
import { extractYoutubeId } from '../lib/youtube-utils';

interface CommunityChannelProfileProps {
  onPlay: (track: Track, queue?: Track[]) => void;
}

const CommunityChannelProfile: React.FC<CommunityChannelProfileProps> = ({ onPlay }) => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [channel, setChannel] = useState<CommunityChannel | null>(null);
  const [uploads, setUploads] = useState<UserUpload[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'uploads' | 'about'>('uploads');

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      setLoading(true);
      try {
        // Fetch channel info
        const channelDoc = await getDoc(doc(db, 'channels', id));
        if (channelDoc.exists()) {
          setChannel({ id: channelDoc.id, ...channelDoc.data() } as CommunityChannel);
        }

        // Fetch channel uploads
        const uploadsQuery = query(
          collection(db, 'uploads'), 
          where('channelId', '==', id),
          orderBy('createdAt', 'desc')
        );
        const uploadsSnap = await getDocs(uploadsQuery);
        setUploads(uploadsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserUpload)));
      } catch (error) {
        console.error("Error fetching community channel data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  const convertToTrack = (upload: UserUpload): Track => ({
    id: upload.id,
    title: upload.title,
    artist: upload.artist,
    thumbnail: upload.thumbnail,
    youtubeId: extractYoutubeId(upload.url) || upload.id,
    duration: upload.duration || '0:00',
    category: 'Community'
  });

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-accent animate-spin" />
      </div>
    );
  }

  if (!channel) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
        <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6">
          <Music className="w-10 h-10 text-gray-500" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Channel Not Found</h2>
        <p className="text-gray-400 mb-8 max-w-md">The community channel you're looking for doesn't exist.</p>
        <button 
          onClick={() => navigate('/communities')}
          className="bg-white text-black px-8 py-3 rounded-full font-bold hover:scale-105 transition-transform"
        >
          Back to Communities
        </button>
      </div>
    );
  }

  const tracks = uploads.map(convertToTrack);

  return (
    <div className="flex-1 overflow-y-auto spotify-scrollbar pb-32">
      {/* Banner */}
      <div className="relative h-[300px] w-full overflow-hidden">
        {channel.banner ? (
          <img 
            src={channel.banner} 
            alt="Banner" 
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-accent/20 to-primary" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/40 to-transparent" />
        
        <button 
          onClick={() => navigate(-1)}
          className="absolute top-8 left-8 p-2 bg-black/40 backdrop-blur-md rounded-full hover:bg-black/60 transition-colors z-10"
        >
          <ArrowLeft className="w-6 h-6" />
        </button>

        <div className="absolute bottom-8 left-8 right-8 flex flex-col md:flex-row items-center md:items-end gap-6">
          <div className="relative group flex-shrink-0">
            <img 
              src={channel.thumbnail} 
              alt={channel.name} 
              className="w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-primary shadow-2xl object-cover"
              referrerPolicy="no-referrer"
            />
          </div>

          <div className="flex-1 text-center md:text-left">
            <div className="flex items-center justify-center md:justify-start gap-3 mb-2">
              <h1 className="text-3xl md:text-6xl font-black tracking-tight">{channel.name}</h1>
              <CheckCircle2 className="w-6 h-6 md:w-8 md:h-8 text-accent fill-current" />
            </div>
            
            <div className="flex items-center justify-center md:justify-start gap-6 text-sm font-bold text-gray-300">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-accent" />
                <span>{channel.subscribersCount} Community Members</span>
              </div>
              <div className="flex items-center gap-2">
                <Music className="w-4 h-4 text-accent" />
                <span>{uploads.length} Uploads</span>
              </div>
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
            onClick={() => setActiveTab('uploads')}
            className={`pb-4 text-sm font-bold transition-all relative ${activeTab === 'uploads' ? 'text-white' : 'text-gray-400 hover:text-white'}`}
          >
            Uploads
            {activeTab === 'uploads' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" />}
          </button>
          <button 
            onClick={() => setActiveTab('about')}
            className={`pb-4 text-sm font-bold transition-all relative ${activeTab === 'about' ? 'text-white' : 'text-gray-400 hover:text-white'}`}
          >
            About
            {activeTab === 'about' && <motion.div layoutId="tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent" />}
          </button>
        </div>

        {activeTab === 'uploads' ? (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {uploads.map((upload, index) => (
                <motion.div
                  key={upload.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <TrackCard track={convertToTrack(upload)} onPlay={(t) => onPlay(t, tracks)} />
                </motion.div>
              ))}
            </div>
            {uploads.length === 0 && (
              <div className="py-20 text-center bg-white/5 rounded-3xl border border-dashed border-white/10">
                <Music className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-400 font-medium">No uploads yet.</p>
              </div>
            )}
          </div>
        ) : (
          <div className="max-w-4xl">
            <div className="bg-white/5 rounded-3xl p-8 md:p-12 border border-white/5">
              <h2 className="text-3xl font-bold mb-8 flex items-center gap-3">
                <Info className="w-8 h-8 text-accent" />
                About {channel.name}
              </h2>
              <p className="text-gray-300 text-lg leading-relaxed whitespace-pre-wrap">
                {channel.description || "No description available."}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CommunityChannelProfile;
