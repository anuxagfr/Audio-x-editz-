import React, { useState, useRef, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import MobileNav from './components/MobileNav';
import Header from './components/Header';
import MusicPlayer from './components/MusicPlayer';
import Home from './pages/Home';
import Search from './pages/Search';
import Profile from './pages/Profile';
import Library from './pages/Library';
import PlaylistView from './pages/PlaylistView';
import ChannelProfile from './pages/ChannelProfile';
import ArtistProfile from './pages/ArtistProfile';
import CommunityChannelProfile from './pages/CommunityChannelProfile';
import Communities from './pages/Communities';
import CreatorDashboard from './pages/CreatorDashboard';
import Settings from './pages/Settings';
import { Track } from './types';
import { useDownloads } from './context/DownloadContext';
import { useAuth } from './context/AuthContext';
import { db } from './firebase';
import { doc, getDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import FullPlayer from './components/FullPlayer';
import Downloads from './pages/Downloads';
import YoutubeDownloader from './pages/YoutubeDownloader';
import Admin from './pages/Admin';
import { Settings as SettingsIcon } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import ReactPlayer from 'react-player';
import { cn } from './lib/utils';

const Player = ReactPlayer as any;

export default function App() {
  const { user } = useAuth();
  const { getDownloadUrl, isDownloaded } = useDownloads();
  const [playerUrl, setPlayerUrl] = useState<string>('');
  const [currentTrack, setCurrentTrack] = useState<Track | null>({
    id: '1',
    title: 'Midnight City (Slowed + Reverb)',
    artist: 'AudioXEditz',
    thumbnail: 'https://picsum.photos/seed/music1/400/400',
    youtubeId: 'dQw4w9WgXcQ',
    duration: '4:20',
    isPremium: true
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [isFullPlayerOpen, setIsFullPlayerOpen] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [played, setPlayed] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLooping, setIsLooping] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [isPlayerReady, setIsPlayerReady] = useState(false);
  const [showVideo, setShowVideo] = useState(true);
  const [videoRect, setVideoRect] = useState<{ top: number, left: number, width: number, height: number } | null>(null);
  const [globalSettings, setGlobalSettings] = useState({
    maintenanceMode: false,
    announcement: '',
    platformName: 'AudioX',
    featuredTrackId: ''
  });
  const [queue, setQueue] = useState<Track[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isAutoplay, setIsAutoplay] = useState(false);

  useEffect(() => {
    const unsubSettings = onSnapshot(doc(db, 'settings', 'global'), (docSnap) => {
      if (docSnap.exists()) {
        setGlobalSettings(docSnap.data() as any);
      }
    });

    return () => unsubSettings();
  }, []);

  useEffect(() => {
    if (globalSettings.platformName) {
      document.title = globalSettings.platformName;
    }
  }, [globalSettings.platformName]);

  const playerRef = useRef<any>(null);
  const lastToggleTime = useRef<number>(0);

  useEffect(() => {
    const updateUrl = async () => {
      if (!currentTrack) {
        setPlayerUrl('');
        return;
      }

      if (isDownloaded(currentTrack.id)) {
        const localUrl = await getDownloadUrl(currentTrack.id);
        if (localUrl) {
          setPlayerUrl(localUrl);
          return;
        }
      }
      
      setPlayerUrl(`https://www.youtube.com/watch?v=${currentTrack.youtubeId}`);
    };

    updateUrl();
  }, [currentTrack, isDownloaded, getDownloadUrl]);

  const handlePlayTrack = (track: Track, newQueue?: Track[]) => {
    if (newQueue && newQueue.length > 0) {
      setQueue(newQueue);
      const index = newQueue.findIndex(t => t.id === track.id || t.youtubeId === track.youtubeId);
      setCurrentIndex(index !== -1 ? index : 0);
    } else if (queue.length === 0 || !queue.find(t => t.id === track.id)) {
      setQueue([track]);
      setCurrentIndex(0);
    } else {
      const index = queue.findIndex(t => t.id === track.id || t.youtubeId === track.youtubeId);
      setCurrentIndex(index !== -1 ? index : 0);
    }
    
    setIsPlayerReady(false);
    setCurrentTrack(track);
    setIsPlaying(true);
    setPlayed(0);

    // Update Recently Played
    if (user) {
      const userDocRef = doc(db, 'users', user.uid);
      getDoc(userDocRef).then(docSnap => {
        if (docSnap.exists()) {
          const currentRecentlyPlayed = docSnap.data().recentlyPlayed || [];
          const filtered = currentRecentlyPlayed.filter((t: Track) => t.id !== track.id && t.youtubeId !== track.youtubeId);
          const updated = [track, ...filtered].slice(0, 10);
          updateDoc(userDocRef, { recentlyPlayed: updated });
        }
      });
    }
  };

  const handleSeek = (amount: number) => {
    setPlayed(amount);
    if (playerRef.current) {
      try {
        if (typeof playerRef.current.seekTo === 'function') {
          playerRef.current.seekTo(amount);
        } else if (typeof playerRef.current.getInternalPlayer === 'function') {
          const internal = playerRef.current.getInternalPlayer();
          if (internal && typeof internal.seekTo === 'function') {
            internal.seekTo(amount, true);
          }
        }
      } catch (err) {
        console.error("Seek error:", err);
      }
    }
  };

  const handleProgress = (state: any) => {
    setPlayed(state.played);
    if (!duration && playerRef.current) {
      try {
        if (typeof playerRef.current.getDuration === 'function') {
          const d = playerRef.current.getDuration();
          if (d) setDuration(d);
        } else if (typeof playerRef.current.getInternalPlayer === 'function') {
          const internal = playerRef.current.getInternalPlayer();
          if (internal && typeof internal.getDuration === 'function') {
            const d = internal.getDuration();
            if (d) setDuration(d);
          }
        }
      } catch (err) {
        console.error("Duration fetch error in progress:", err);
      }
    }
  };

  const handleTogglePlay = () => {
    const now = Date.now();
    if (now - lastToggleTime.current < 300) return; // Prevent rapid toggling
    lastToggleTime.current = now;
    setIsPlaying(prev => !prev);
  };

  const handleReady = () => {
    console.log("Player is ready");
    setIsPlayerReady(true);
    if (playerRef.current) {
      try {
        if (typeof playerRef.current.getDuration === 'function') {
          const d = playerRef.current.getDuration();
          if (d) setDuration(d);
        } else if (typeof playerRef.current.getInternalPlayer === 'function') {
          const internal = playerRef.current.getInternalPlayer();
          if (internal && typeof internal.getDuration === 'function') {
            const d = internal.getDuration();
            if (d) setDuration(d);
          }
        }
      } catch (err) {
        console.error("Duration fetch error in ready:", err);
      }
    }
  };

  const handleNext = () => {
    if (queue.length === 0) return;
    
    let nextIndex;
    if (isShuffled) {
      nextIndex = Math.floor(Math.random() * queue.length);
    } else {
      nextIndex = (currentIndex + 1) % queue.length;
    }
    
    const nextTrack = queue[nextIndex];
    if (nextTrack) {
      setCurrentIndex(nextIndex);
      setCurrentTrack(nextTrack);
      setIsPlayerReady(false);
      setIsPlaying(true);
      setPlayed(0);
    }
  };

  const handlePrevious = () => {
    if (queue.length === 0) return;
    
    let prevIndex = (currentIndex - 1 + queue.length) % queue.length;
    const prevTrack = queue[prevIndex];
    
    if (prevTrack) {
      setCurrentIndex(prevIndex);
      setCurrentTrack(prevTrack);
      setIsPlayerReady(false);
      setIsPlaying(true);
      setPlayed(0);
    }
  };

  return (
    <div className="min-h-screen bg-primary text-white font-sans selection:bg-accent selection:text-black">
      {/* Maintenance Mode Overlay */}
      {globalSettings.maintenanceMode && user?.email !== 'anuraggautam4570@gmail.com' && (
        <div className="fixed inset-0 z-[9999] bg-primary flex flex-col items-center justify-center p-8 text-center">
          <div className="max-w-md space-y-6">
            <div className="w-20 h-20 bg-accent/10 rounded-full flex items-center justify-center mx-auto">
              <SettingsIcon className="w-10 h-10 text-accent animate-spin-slow" />
            </div>
            <h1 className="text-4xl font-black tracking-tighter">Under Maintenance</h1>
            <p className="text-gray-400 leading-relaxed">
              We're currently performing some scheduled updates to improve your experience. We'll be back online shortly.
            </p>
            <div className="pt-4">
              <button 
                onClick={() => window.location.reload()}
                className="px-8 py-3 bg-accent text-black font-black rounded-xl hover:scale-105 transition-all"
              >
                Check Again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Global Announcement */}
      {globalSettings.announcement && (
        <div className="bg-accent text-black py-2 px-4 text-center text-xs font-black uppercase tracking-widest relative z-50">
          {globalSettings.announcement}
        </div>
      )}

      <div className="flex h-screen overflow-hidden">
            {/* Player Instance */}
            {currentTrack && (
              <div 
                className={cn(
                  "fixed transition-all duration-500 z-[110] overflow-hidden bg-black",
                  isFullPlayerOpen && showVideo && videoRect
                    ? "rounded-2xl shadow-2xl" 
                    : "opacity-0 pointer-events-none -left-[2000px] w-[300px] h-[300px]"
                )}
                style={isFullPlayerOpen && showVideo && videoRect ? {
                  top: videoRect.top,
                  left: videoRect.left,
                  width: videoRect.width,
                  height: videoRect.height,
                } : undefined}
              >
                <Player
                  ref={playerRef}
                  url={playerUrl}
                  playing={isPlaying}
                  volume={volume}
                  loop={isLooping}
                  onProgress={handleProgress}
                  onEnded={() => isAutoplay ? handleNext() : setIsPlaying(false)}
                  onReady={handleReady}
                  onStart={() => {
                    console.log("Player started playing");
                  }}
                  onPlay={() => {
                    console.log("Player is playing");
                  }}
                  onPause={() => {
                    console.log("Player paused");
                  }}
                  onError={(e: any) => {
                    console.error("Player error:", e);
                    setIsPlaying(false);
                  }}
                  width="100%"
                  height="100%"
                  config={{
                    youtube: {
                      playerVars: { 
                        showinfo: 0, 
                        controls: 0, 
                        modestbranding: 1,
                        rel: 0,
                        autoplay: 0
                      }
                    }
                  } as any}
                />
              </div>
            )}

            {/* Sidebar */}
            <Sidebar />

            {/* Mobile Nav */}
            <MobileNav />

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden relative">
              <Header />
              
              <main className="flex-1 overflow-y-auto spotify-scrollbar">
                <Routes>
                  <Route path="/" element={<Home onPlay={(track, q) => handlePlayTrack(track, q)} />} />
                  <Route path="/search" element={<Search onPlay={(track, q) => handlePlayTrack(track, q)} />} />
                  <Route path="/profile" element={<Profile onPlay={(track, q) => handlePlayTrack(track, q)} />} />
                  <Route path="/playlist/:id" element={<PlaylistView onPlay={(track, q) => handlePlayTrack(track, q)} />} />
                  <Route path="/channel/:id" element={<ChannelProfile onPlay={(track, q) => handlePlayTrack(track, q)} />} />
                  <Route path="/artist/:id" element={<ArtistProfile onPlay={(track, q) => handlePlayTrack(track, q)} />} />
                  <Route path="/community/channel/:id" element={<CommunityChannelProfile onPlay={(track, q) => handlePlayTrack(track, q)} />} />
                  <Route path="/communities" element={<Communities onPlay={(track, q) => handlePlayTrack(track, q)} />} />
                  <Route path="/creator" element={<CreatorDashboard />} />
                  <Route path="/downloader" element={<YoutubeDownloader onPlay={(track) => handlePlayTrack(track)} />} />
                  <Route path="/admin" element={<Admin />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/downloads" element={<Downloads onPlay={(track, q) => handlePlayTrack(track, q)} />} />
                  <Route path="/library" element={<Library onPlay={(track, q) => handlePlayTrack(track, q)} />} />
                  <Route path="/category/:id" element={<div className="p-8 text-center text-gray-400 mt-20">Category view coming soon...</div>} />
                </Routes>
              </main>
            </div>

            {/* Music Player */}
            <MusicPlayer 
              currentTrack={currentTrack} 
              isPlaying={isPlaying} 
              onPlayPause={handleTogglePlay} 
              onExpand={() => setIsFullPlayerOpen(true)}
              progress={played}
              onSeek={handleSeek}
              volume={volume}
              onVolumeChange={setVolume}
              onNext={handleNext}
              onPrevious={handlePrevious}
              isLooping={isLooping}
              onToggleLoop={() => setIsLooping(!isLooping)}
              isShuffled={isShuffled}
              onToggleShuffle={() => setIsShuffled(!isShuffled)}
              isAutoplay={isAutoplay}
              onToggleAutoplay={() => setIsAutoplay(!isAutoplay)}
              duration={duration}
            />

            {/* Full Player Overlay */}
            <AnimatePresence>
              {isFullPlayerOpen && currentTrack && (
                <FullPlayer 
                  track={currentTrack}
                  isPlaying={isPlaying}
                  onPlayPause={handleTogglePlay}
                  onClose={() => setIsFullPlayerOpen(false)}
                  progress={played}
                  onSeek={handleSeek}
                  volume={volume}
                  onVolumeChange={setVolume}
                  onNext={handleNext}
                  onPrevious={handlePrevious}
                  isLooping={isLooping}
                  onToggleLoop={() => setIsLooping(!isLooping)}
                  isShuffled={isShuffled}
                  onToggleShuffle={() => setIsShuffled(!isShuffled)}
                  isAutoplay={isAutoplay}
                  onToggleAutoplay={() => setIsAutoplay(!isAutoplay)}
                  duration={duration}
                  showVideo={showVideo}
                  onToggleVideo={() => setShowVideo(!showVideo)}
                  onUpdateVideoRect={setVideoRect}
                />
              )}
            </AnimatePresence>
      </div>
    </div>
  );
}
