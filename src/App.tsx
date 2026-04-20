import React, { useState, useRef, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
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
import { useAuth } from './context/AuthContext';
import { db } from './firebase';
import { doc, getDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import FullPlayer from './components/FullPlayer';
import Admin from './pages/Admin';
import Login from './pages/Login';
import { Settings as SettingsIcon } from 'lucide-react';
import { AnimatePresence } from 'motion/react';
import ReactPlayer from 'react-player';
import { cn } from './lib/utils';

const Player = ReactPlayer as any;

export default function App() {
  const { user, loading } = useAuth();
  const [playerUrl, setPlayerUrl] = useState<string>('');
  const [currentTrack, setCurrentTrack] = useState<Track | null>({
    id: 'dQw4w9WgXcQ',
    title: 'Discovery Mix',
    artist: 'AudioX',
    thumbnail: 'https://picsum.photos/seed/music1/400/400',
    youtubeId: 'dQw4w9WgXcQ',
    duration: 'YouTube',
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
  const [showVideo, setShowVideo] = useState(false);
  const [videoRect, setVideoRect] = useState<{ top: number, left: number, width: number, height: number } | null>(null);
  const [globalSettings, setGlobalSettings] = useState({
    maintenanceMode: false,
    announcement: '',
    platformName: 'AudioX',
    featuredTrackId: ''
  });
  const [queue, setQueue] = useState<Track[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isAutoplay, setIsAutoplay] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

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
    if (!currentTrack) {
      setPlayerUrl('');
    } else {
      setPlayerUrl(`https://www.youtube.com/watch?v=${currentTrack.youtubeId}`);
    }
  }, [currentTrack]);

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
    
    setIsPlaying(true);
    setCurrentTrack(track);
    setIsPlayerReady(false); // Force re-ready logic
    setShowVideo(false);
    setPlayed(0);
    setDuration(0);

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

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      switch (e.code) {
        case 'Space':
          e.preventDefault();
          handleTogglePlay();
          break;
        case 'ArrowRight':
          handleSeek(Math.min(played + 0.05, 0.999999));
          break;
        case 'ArrowLeft':
          handleSeek(Math.max(played - 0.05, 0));
          break;
        case 'ArrowUp':
          e.preventDefault();
          setVolume(prev => Math.min(prev + 0.1, 1));
          break;
        case 'ArrowDown':
          e.preventDefault();
          setVolume(prev => Math.max(prev - 0.1, 0));
          break;
        case 'KeyN':
          if (e.shiftKey) handleNext();
          break;
        case 'KeyP':
          if (e.shiftKey) handlePrevious();
          break;
        case 'KeyM':
          setVolume(prev => prev > 0 ? 0 : 0.8);
          break;
        case 'KeyF':
          setIsFullPlayerOpen(prev => !prev);
          break;
        case 'KeyL':
          setIsLooping(prev => !prev);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [played, isFullPlayerOpen]);

  useEffect(() => {
    let interval: any;
    if (isPlaying && currentTrack && isPlayerReady) {
      interval = setInterval(() => {
        if (playerRef.current) {
          try {
            const internal = playerRef.current.getInternalPlayer();
            if (internal && typeof internal.getPlayerState === 'function') {
              const state = internal.getPlayerState();
              // YT.PlayerState.PLAYING is 1, BUFFERING is 3
              if (state !== 1 && state !== 3) {
                if (typeof internal.playVideo === 'function') {
                  internal.playVideo();
                }
              }
            }
          } catch (e) {
            // Silently ignore player API errors
          }
        }
      }, 2000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isPlaying, currentTrack, isPlayerReady]);

  const handleProgress = (state: any) => {
    if (!isDragging) {
      setPlayed(state.played);
    }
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

  if (loading) {
    return (
      <div className="min-h-screen bg-primary flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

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
                  "fixed transition-all duration-500 z-[110] overflow-hidden bg-black rounded-2xl",
                  isFullPlayerOpen && showVideo && videoRect
                    ? "shadow-2xl opacity-100" 
                    : "opacity-[0.001] pointer-events-none w-[200px] h-[200px] -left-[1000px] top-0"
                )}
                style={isFullPlayerOpen && showVideo && videoRect ? {
                  top: videoRect.top,
                  left: videoRect.left,
                  width: videoRect.width,
                  height: videoRect.height,
                } : {}}
              >
                <Player
                  ref={playerRef}
                  url={playerUrl}
                  playing={isPlaying}
                  volume={volume}
                  loop={isLooping}
                  progressInterval={100}
                  onProgress={handleProgress}
                  onDuration={(d) => setDuration(d)}
                  onEnded={() => isAutoplay ? handleNext() : setIsPlaying(false)}
                  onReady={(p: any) => {
                    handleReady();
                    if (isPlaying) {
                      const internal = p.getInternalPlayer();
                      if (internal && internal.playVideo) {
                        internal.playVideo();
                      }
                    }
                  }}
                  playsinline
                  onStart={() => setIsPlaying(true)}
                  width="100%"
                  height="100%"
                  config={{
                    youtube: {
                      playerVars: { 
                        showinfo: 0, 
                        controls: 0, 
                        modestbranding: 1,
                        rel: 0,
                        autoplay: 1,
                        iv_load_policy: 3,
                        disablekb: 1,
                        origin: window.location.origin,
                        enablejsapi: 1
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
                  <Route path="/admin" element={<Admin />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/library" element={<Library onPlay={(track, q) => handlePlayTrack(track, q)} />} />
                  <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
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
              duration={duration}
              onNext={handleNext}
              onPrevious={handlePrevious}
              isShuffled={isShuffled}
              onToggleShuffle={() => setIsShuffled(!isShuffled)}
              isLooping={isLooping}
              onToggleLoop={() => setIsLooping(!isLooping)}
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
                  duration={duration}
                  onNext={handleNext}
                  onPrevious={handlePrevious}
                  isShuffled={isShuffled}
                  onToggleShuffle={() => setIsShuffled(!isShuffled)}
                  isLooping={isLooping}
                  onToggleLoop={() => setIsLooping(!isLooping)}
                  showVideo={showVideo}
                  onToggleVideo={() => setShowVideo(!showVideo)}
                  setVideoRect={setVideoRect}
                />
              )}
            </AnimatePresence>
      </div>
    </div>
  );
}
