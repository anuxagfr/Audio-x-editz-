import React, { useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, MoreHorizontal, Heart, Play, Pause, Shuffle, SkipBack, SkipForward, Repeat, Share2, Cast, Monitor, Tv, Smartphone, Info, ListPlus, Flag, Globe, Check, Loader2, Maximize2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Track } from '../types';
import { cn } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { usePlaylists } from '../context/PlaylistContext';

interface FullPlayerProps {
  track: Track;
  isPlaying: boolean;
  onPlayPause: () => void;
  onClose: () => void;
  progress: number;
  onSeek: (amount: number) => void;
  volume: number;
  onVolumeChange: (volume: number) => void;
  duration: number;
  onNext?: () => void;
  onPrevious?: () => void;
  isShuffled?: boolean;
  onToggleShuffle?: () => void;
  isLooping?: boolean;
  onToggleLoop?: () => void;
  showVideo?: boolean;
  onToggleVideo?: () => void;
  setVideoRect?: (rect: { top: number, left: number, width: number, height: number } | null) => void;
}

export default function FullPlayer({ 
  track, 
  isPlaying, 
  onPlayPause, 
  onClose,
  progress,
  onSeek,
  volume,
  onVolumeChange,
  duration,
  onNext,
  onPrevious,
  isShuffled,
  onToggleShuffle,
  isLooping,
  onToggleLoop,
  showVideo,
  onToggleVideo,
  setVideoRect
}: FullPlayerProps) {
  const navigate = useNavigate();
  const { profile, toggleFavorite } = useAuth();
  const { playlists, addToPlaylist } = usePlaylists();
  
  const isFavorite = profile?.favorites?.includes(track.id);
  const artRef = useRef<HTMLDivElement>(null);
  const videoOverlayRef = useRef<HTMLDivElement>(null);
  const [showCopyFeedback, setShowCopyFeedback] = React.useState(false);
  const [isTrueFullScreen, setIsTrueFullScreen] = React.useState(false);
  const [showCastMenu, setShowCastMenu] = React.useState(false);
  const [showUtilityMenu, setShowUtilityMenu] = React.useState(false);
  const [showPlaylistPicker, setShowPlaylistPicker] = React.useState(false);
  const [isCasting, setIsCasting] = React.useState<string | null>(null);
  const [isCastingLoading, setIsCastingLoading] = React.useState(false);
  const [isCastAvailable, setIsCastAvailable] = React.useState(false);

  const handleShare = async () => {
    const shareData = {
      title: track.title,
      text: `Listening to ${track.title} by ${track.artist} on AudioX`,
      url: window.location.href,
    };

    try {
      if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
        await navigator.share(shareData);
      } else {
        throw new Error('Share API not available');
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      try {
        await navigator.clipboard.writeText(window.location.href);
        setShowCopyFeedback(true);
        setTimeout(() => setShowCopyFeedback(false), 2000);
      } catch (clipErr) {
        console.error('Share fallback failed:', clipErr);
      }
    }
  };

  const loadTrackOnCast = (session: any) => {
    if (!session || !session.loadMedia) return;

    const win = window as any;
    const chrome = win.chrome;
    if (!chrome || !chrome.cast || !chrome.cast.media) return;

    const mediaInfo = new chrome.cast.media.MediaInfo(`https://www.youtube.com/watch?v=${track.youtubeId}`, 'video/mp4');
    mediaInfo.metadata = new chrome.cast.media.MusicTrackMediaMetadata();
    mediaInfo.metadata.metadataType = chrome.cast.media.MetadataType.MUSIC_TRACK;
    mediaInfo.metadata.title = track.title;
    mediaInfo.metadata.artist = track.artist;
    mediaInfo.metadata.images = [{ url: track.thumbnail }];

    const request = new chrome.cast.media.LoadRequest(mediaInfo);
    request.autoplay = isPlaying;
    request.currentTime = progress * duration;

    session.loadMedia(request).then(
      () => console.log('Media load successful'),
      (errorCode: any) => console.log('Media load error: ' + errorCode)
    );
  };

  const handleCast = () => {
    // If the Google Cast SDK is loaded, try to trigger the native session request
    const win = window as any;
    if (win.cast && win.cast.framework) {
      try {
        const context = win.cast.framework.CastContext.getInstance();
        context.requestSession().then(
          () => {
            console.log('Cast session starting');
            const session = context.getCurrentSession();
            if (session) {
              loadTrackOnCast(session);
            }
            setIsCasting('TV/External Device');
            setShowCastMenu(false);
          },
          (err: any) => {
            if (err !== 'cancel') {
              console.error('Error starting cast session', err);
            }
            // If session request fails or is cancelled, we fall back to showing the simulated menu
            setShowCastMenu(!showCastMenu);
          }
        );
      } catch (e) {
        console.error('Failed to open cast dialog:', e);
        setShowCastMenu(!showCastMenu);
      }
    } else {
      // Fallback to the simulated menu if SDK is not yet available or blocked
      setShowCastMenu(!showCastMenu);
    }
    setShowUtilityMenu(false);
    setShowPlaylistPicker(false);
  };

  const handleUtilityMenu = () => {
    setShowUtilityMenu(!showUtilityMenu);
    setShowCastMenu(false);
    setShowPlaylistPicker(false);
  };

  const selectDevice = (deviceName: string) => {
    if (deviceName === 'This Browser') {
      setIsCasting(null);
      setShowCastMenu(false);
      return;
    }
    
    setIsCastingLoading(true);
    setIsCasting(deviceName);
    setTimeout(() => {
      setIsCastingLoading(false);
      setShowCastMenu(false);
    }, 1500);
  };

  const handleAddToPlaylist = async (playlistId: string) => {
    await addToPlaylist(playlistId, track.id);
    setShowPlaylistPicker(false);
    setShowUtilityMenu(false);
    setShowCopyFeedback(true); // Reuse the toast state for feedback
    // We should probably have a separate toast message, but for now this works as "Added!"
  };

  useEffect(() => {
    // Initialize Cast API
    const win = window as any;
    let initialized = false;
    
    const initializeCast = () => {
      if (initialized) return;
      if (win.cast && win.cast.framework) {
        try {
          const context = win.cast.framework.CastContext.getInstance();
          context.setOptions({
            receiverApplicationId: 'CC1AD845', // Default Media Receiver
            autoJoinPolicy: 'origin_scoped'
          });
          
          // Listen for availability changes
          context.addEventListener(win.cast.framework.CastContextEventType.CAST_STATE_CHANGED, (event: any) => {
             // NO_DEVICES_AVAILABLE is "NO_DEVICES_AVAILABLE" string usually in framework
             setIsCastAvailable(event.castState !== 'NO_DEVICES_AVAILABLE');
          });

          // Initial check
          setIsCastAvailable(context.getCastState() !== 'NO_DEVICES_AVAILABLE');
          
          // Check for existing session
          const session = context.getCurrentSession();
          if (session) {
             setIsCasting('Connected Device');
          }
          
          initialized = true;
          console.log('Cast SDK Initialized');
        } catch (err) {
          console.error("Error initializing Cast SDK:", err);
        }
      }
    };

    // Case 1: SDK is already loaded
    if (win.cast && win.cast.framework) {
      initializeCast();
    }

    // Case 2: SDK is still loading
    win.__onGCastApiAvailable = (isAvailable: boolean) => {
      if (isAvailable) {
        initializeCast();
      }
    };
  }, []);

  // Sync track metadata to Cast if session exists
  useEffect(() => {
    const win = window as any;
    if (win.cast && win.cast.framework && isCasting) {
      const context = win.cast.framework.CastContext.getInstance();
      const session = context.getCurrentSession();
      if (session) {
        loadTrackOnCast(session);
      }
    }
  }, [track.id, isCasting]);

  useEffect(() => {
    if (!setVideoRect) return;

    const updateRect = () => {
      if (artRef.current) {
        const rect = artRef.current.getBoundingClientRect();
        setVideoRect({
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height
        });
      }
    };

    updateRect();
    window.addEventListener('resize', updateRect);
    
    const observer = new ResizeObserver(updateRect);
    if (artRef.current) {
      observer.observe(artRef.current);
    }

    return () => {
      window.removeEventListener('resize', updateRect);
      observer.disconnect();
      setVideoRect(null);
    };
  }, [setVideoRect, showVideo, isPlaying, isTrueFullScreen]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <motion.div
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', damping: 25, stiffness: 200 }}
      className={cn(
        "fixed inset-0 z-[100] bg-black flex flex-col items-center transition-all duration-300",
        isTrueFullScreen ? "cursor-none" : ""
      )}
    >
      {/* Header */}
      <header className="w-full h-20 flex items-center justify-between px-4 sm:px-8 flex-shrink-0 z-10">
        <button 
          onClick={onClose}
          className="p-2 hover:bg-white/10 rounded-full transition-colors text-white"
        >
          <ChevronDown className="w-6 h-6 sm:w-7 sm:h-7" />
        </button>

        <div className="flex-1 flex justify-center">
          <div className="flex items-center bg-white/5 border border-white/10 p-1 rounded-full">
            <button 
              onClick={() => onToggleVideo && showVideo && onToggleVideo()}
              className={cn(
                "px-6 py-2 rounded-full text-xs font-bold transition-all uppercase tracking-widest",
                !showVideo ? "bg-white/10 text-white" : "text-gray-400 hover:text-white"
              )}
            >
              song
            </button>
            <button 
              onClick={() => onToggleVideo && !showVideo && onToggleVideo()}
              className={cn(
                "px-6 py-2 rounded-full text-xs font-bold transition-all uppercase tracking-widest",
                showVideo ? "bg-white/10 text-white" : "text-gray-400 hover:text-white"
              )}
            >
              video
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={handleCast}
            className={cn("p-2 rounded-full transition-colors", showCastMenu ? "bg-white/20 text-accent" : "hover:bg-white/10 text-white")}
          >
            <Cast className={cn("w-6 h-6", isCastAvailable && !isCasting && "text-accent")} />
          </button>
          <button 
            onClick={handleUtilityMenu}
            className={cn("p-2 rounded-full transition-colors", showUtilityMenu ? "bg-white/20 text-accent" : "hover:bg-white/10 text-white")}
          >
            <MoreHorizontal className="w-6 h-6" />
          </button>
        </div>
      </header>

      {/* Cast Menu Dropdown */}
      {showCastMenu && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-20 right-4 w-64 bg-[#111] border border-white/10 rounded-2xl shadow-2xl z-[120] overflow-hidden"
        >
          <div className="p-4 border-b border-white/5 bg-white/5">
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Connect to a device</p>
          </div>
          <div className="p-2">
            {[
              { name: 'This Browser', icon: Smartphone, id: 'browser' },
              { name: 'Living Room TV', icon: Tv, id: 'tv' },
              { name: 'Office Speaker', icon: Monitor, id: 'speaker' },
            ].map((device) => (
              <button 
                key={device.id}
                className={cn(
                  "w-full flex items-center gap-3 p-3 rounded-xl transition-colors relative",
                  isCasting === device.name ? "text-accent bg-accent/5" : "text-white hover:bg-white/10"
                )}
                onClick={() => selectDevice(device.name)}
                disabled={isCastingLoading}
              >
                <device.icon className="w-5 h-5" />
                <span className="text-sm font-medium">{device.name}</span>
                {isCasting === device.name && !isCastingLoading && <Check className="ml-auto w-4 h-4 text-accent" />}
                {isCasting === device.name && isCastingLoading && <Loader2 className="ml-auto w-4 h-4 animate-spin text-accent" />}
              </button>
            ))}
          </div>
          <div className="p-3 bg-white/5 text-[10px] text-gray-500 text-center">
            Looking for nearby devices...
          </div>
        </motion.div>
      )}

      {/* Utility Menu Dropdown */}
      {showUtilityMenu && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute top-20 right-4 w-56 bg-[#111] border border-white/10 rounded-2xl shadow-2xl z-[120] overflow-hidden"
        >
          <div className="p-2">
            {!showPlaylistPicker ? (
              <>
                <button 
                  className="w-full flex items-center gap-3 p-3 text-white hover:bg-white/10 rounded-xl transition-colors"
                  onClick={() => setShowPlaylistPicker(true)}
                >
                  <ListPlus className="w-5 h-5 opacity-60" />
                  <span className="text-sm font-medium">Add to Playlist</span>
                </button>
                {[
                  { label: 'View Album', icon: Info },
                  { label: 'Sleep Timer', icon: Globe },
                  { label: 'Report Issue', icon: Flag },
                ].map((item) => (
                  <button 
                    key={item.label}
                    className="w-full flex items-center gap-3 p-3 text-white hover:bg-white/10 rounded-xl transition-colors"
                    onClick={() => setShowUtilityMenu(false)}
                  >
                    <item.icon className="w-5 h-5 opacity-60" />
                    <span className="text-sm font-medium">{item.label}</span>
                  </button>
                ))}
              </>
            ) : (
              <div className="space-y-1">
                <div className="flex items-center gap-2 p-3 border-b border-white/5 mb-1">
                  <button onClick={() => setShowPlaylistPicker(false)} className="p-1 hover:bg-white/10 rounded-full transition-colors">
                    <ChevronDown className="w-4 h-4 rotate-90" />
                  </button>
                  <span className="text-xs font-bold uppercase text-gray-500">Pick a playlist</span>
                </div>
                <div className="max-h-64 overflow-y-auto spotify-scrollbar">
                  {playlists.map(playlist => (
                    <button
                      key={playlist.id}
                      onClick={() => handleAddToPlaylist(playlist.id)}
                      className="w-full flex items-center gap-3 p-3 text-white hover:bg-white/10 rounded-xl transition-colors text-left"
                    >
                      <div className="w-8 h-8 bg-white/5 rounded flex items-center justify-center">
                        <ListPlus className="w-4 h-4 text-accent" />
                      </div>
                      <span className="text-sm font-medium truncate">{playlist.name}</span>
                    </button>
                  ))}
                  {playlists.length === 0 && (
                    <div className="p-4 text-center text-xs text-gray-500 italic">
                      No playlists found
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Feedback Toast */}
      <AnimatePresence>
        {showCopyFeedback && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute top-24 bg-accent text-white px-6 py-2.5 rounded-full text-xs font-black shadow-2xl z-[110] border border-white/10 flex items-center gap-2"
          >
            <Check className="w-4 h-4" />
            SUCCESSFUL ACTION
          </motion.div>
        )}
      </AnimatePresence>

      {/* Content Container */}
      <main className="flex-1 w-full max-w-6xl px-6 md:px-12 flex flex-col md:flex-row items-center justify-center gap-8 md:gap-16 pt-8 pb-12 overflow-y-auto md:overflow-visible spotify-scrollbar">
        
        {/* Left Side: Cover Art / Video Container */}
        <div 
          ref={artRef}
          className={cn(
            "w-full max-w-[320px] md:max-w-md aspect-square rounded-xl overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.8)] relative bg-white/5 flex-shrink-0 transition-all duration-500",
            showVideo && !isTrueFullScreen ? "opacity-0" : "opacity-100",
            isTrueFullScreen ? "fixed inset-0 max-w-none rounded-none aspect-auto z-[105]" : ""
          )}
        >
          {!showVideo && (
            <motion.img 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              src={track.thumbnail} 
              alt={track.title} 
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          )}
          
          {showVideo && (
            <div className="absolute inset-0 flex items-center justify-center bg-black">
               {/* Video is rendered in App.tsx using setVideoRect portal */}
               {isTrueFullScreen && (
                 <button 
                  onClick={() => setIsTrueFullScreen(false)}
                  className="absolute top-8 right-8 p-3 bg-black/60 hover:bg-black/80 rounded-full text-white z-[110] transition-all opacity-0 hover:opacity-100"
                 >
                   <ChevronDown className="w-8 h-8" />
                 </button>
               )}
            </div>
          )}
        </div>

        {/* Right Side: Track Metadata and Controls */}
        <div className="w-full max-w-lg flex flex-col items-center md:items-start text-center md:text-left">
          <div className="w-full flex items-center justify-between mb-8">
            <div className="flex-1 min-w-0 pr-4 text-left">
              <h1 className="text-2xl md:text-4xl font-black text-white tracking-tight truncate leading-tight">
                {track.title}
              </h1>
              <p className="text-base md:text-xl font-bold text-gray-400 truncate mt-1">
                {track.artist}
              </p>
            </div>
            <div className="flex items-center gap-4 md:gap-6">
              {showVideo && (
                <button 
                  onClick={() => setIsTrueFullScreen(!isTrueFullScreen)}
                  className="text-white hover:text-accent transition-colors"
                  title="Full Screen Video"
                >
                  <Maximize2 className="w-6 h-6 md:w-7 md:h-7" />
                </button>
              )}
              <button 
                onClick={handleShare}
                className="text-white hover:text-accent transition-colors"
                title="Share"
              >
                <Share2 className="w-6 h-6 md:w-7 md:h-7" />
              </button>
              <button 
                onClick={() => toggleFavorite(track.id)}
                className={cn("transition-colors", isFavorite ? "text-accent" : "text-white hover:text-accent")}
              >
                <Heart className={cn("w-6 h-6 md:w-7 md:h-7", isFavorite && "fill-current")} />
              </button>
            </div>
          </div>

          {/* Progress Slider */}
          <div className="w-full mb-10 group">
            <div className="relative h-1 w-full bg-white/20 rounded-full mb-3">
              <div 
                className="absolute h-full bg-white rounded-full transition-all duration-100"
                style={{ width: `${progress * 100}%` }}
              />
              <div 
                className="absolute h-3 w-3 bg-white rounded-full shadow-[0_0_10px_rgba(0,0,0,0.5)] top-1/2 -translate-y-1/2 -ml-1.5"
                style={{ left: `${progress * 100}%` }}
              />
              <input
                type="range"
                min={0}
                max={0.999999}
                step="any"
                value={progress}
                onChange={(e) => onSeek(parseFloat(e.target.value))}
                className="absolute inset-0 w-full h-4 opacity-0 cursor-pointer -translate-y-1.5"
              />
            </div>
            <div className="flex justify-between text-xs font-bold text-gray-400 uppercase tracking-widest">
              <span>{formatTime(progress * duration)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Playback Controls */}
          <div className="w-full flex items-center justify-between px-2 md:px-0 mb-16">
            <button 
              onClick={onToggleShuffle}
              className={cn("p-2 transition-colors", isShuffled ? "text-accent" : "text-white/60 hover:text-white")}
            >
              <Shuffle className="w-6 h-6" />
            </button>

            <div className="flex items-center gap-8 md:gap-12">
              <button 
                onClick={onPrevious}
                className="text-white hover:scale-110 active:scale-95 transition-all"
              >
                <SkipBack className="w-8 h-8 md:w-10 md:h-10 fill-current" />
              </button>

              <button 
                onClick={onPlayPause}
                className="w-16 h-16 md:w-24 md:h-24 bg-white rounded-full flex items-center justify-center transform hover:scale-105 active:scale-95 transition-all shadow-2xl"
              >
                {isPlaying ? 
                  <Pause className="w-8 h-8 md:w-12 md:h-12 text-black fill-current" /> : 
                  <Play className="w-8 h-8 md:w-12 md:h-12 text-black fill-current ml-1" />
                }
              </button>

              <button 
                onClick={onNext}
                className="text-white hover:scale-110 active:scale-95 transition-all"
              >
                <SkipForward className="w-8 h-8 md:w-10 md:h-10 fill-current" />
              </button>
            </div>

            <button 
              onClick={onToggleLoop}
              className={cn("p-2 transition-colors", isLooping ? "text-accent" : "text-white/60 hover:text-white")}
            >
              <Repeat className="w-6 h-6" />
            </button>
          </div>

          {/* Footer Next Indicator (Visible only on mobile to match screenshot feel) */}
          <div className="md:hidden flex flex-col items-center w-full gap-1 opacity-60">
            <div className="w-10 h-1 bg-white/40 rounded-full mb-1" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white">next</span>
          </div>
        </div>
      </main>
    </motion.div>

  );
}
