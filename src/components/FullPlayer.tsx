import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, MoreHorizontal, Heart, Share2, Shuffle, SkipBack, Play, Pause, SkipForward, Repeat, ListMusic, Volume2, Volume1, VolumeX, Plus, Minus, Languages, Loader2, Video, VideoOff, Download, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Track } from '../types';
import { cn } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { useDownloads } from '../context/DownloadContext';
import axios from 'axios';

interface FullPlayerProps {
  track: Track;
  isPlaying: boolean;
  onPlayPause: () => void;
  onClose: () => void;
  progress: number;
  onSeek: (amount: number) => void;
  volume: number;
  onVolumeChange: (volume: number) => void;
  onNext: () => void;
  onPrevious: () => void;
  isLooping: boolean;
  onToggleLoop: () => void;
  isShuffled: boolean;
  onToggleShuffle: () => void;
  isAutoplay: boolean;
  onToggleAutoplay: () => void;
  duration: number;
  showVideo: boolean;
  onToggleVideo: () => void;
  onUpdateVideoRect: (rect: { top: number, left: number, width: number, height: number } | null) => void;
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
  onNext,
  onPrevious,
  isLooping,
  onToggleLoop,
  isShuffled,
  onToggleShuffle,
  isAutoplay,
  onToggleAutoplay,
  duration,
  showVideo,
  onToggleVideo,
  onUpdateVideoRect
}: FullPlayerProps) {
  const navigate = useNavigate();
  const { profile, toggleFavorite } = useAuth();
  const { downloadTrack, isDownloaded, removeDownload, downloadingIds } = useDownloads();
  const [showLyrics, setShowLyrics] = useState(false);
  const [lyrics, setLyrics] = useState<string | null>(null);
  const [loadingLyrics, setLoadingLyrics] = useState(false);
  const placeholderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateRect = () => {
      if (placeholderRef.current) {
        const rect = placeholderRef.current.getBoundingClientRect();
        onUpdateVideoRect({
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height
        });
      }
    };

    updateRect();
    window.addEventListener('resize', updateRect);
    // Also update on scroll just in case, though FullPlayer is fixed
    return () => window.removeEventListener('resize', updateRect);
  }, [showVideo, onUpdateVideoRect]);
  const [isEditingLyrics, setIsEditingLyrics] = useState(false);
  const [editedLyrics, setEditedLyrics] = useState('');
  const isFavorite = profile?.favorites?.includes(track.id);
  const downloaded = isDownloaded(track.id);
  const isDownloading = downloadingIds.has(track.id);

  useEffect(() => {
    if (showLyrics && !lyrics) {
      fetchLyrics();
    }
  }, [showLyrics, track]);

  useEffect(() => {
    setLyrics(null);
    setIsEditingLyrics(false);
    if (showLyrics) {
      fetchLyrics();
    }
  }, [track]);

  const fetchLyrics = async () => {
    setLoadingLyrics(true);
    try {
      const response = await axios.get(`/api/lyrics?title=${encodeURIComponent(track.title)}&artist=${encodeURIComponent(track.artist)}`);
      setLyrics(response.data.lyrics);
      setEditedLyrics(response.data.lyrics);
    } catch (error) {
      console.error("Error fetching lyrics:", error);
      setLyrics("Could not load lyrics.");
      setEditedLyrics("Could not load lyrics.");
    } finally {
      setLoadingLyrics(false);
    }
  };

  const handleSaveLyrics = () => {
    setLyrics(editedLyrics);
    setIsEditingLyrics(false);
  };

  const handleDownload = async () => {
    if (downloaded) {
      await removeDownload(track.id);
      return;
    }
    try {
      await downloadTrack(track);
    } catch (error: any) {
      console.error("Download failed:", error);
      alert(`Download failed: ${error.message || "Unknown error"}`);
    }
  };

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
      className="fixed inset-0 z-[100] bg-gradient-to-b from-secondary to-black flex flex-col"
    >
      {/* Header */}
      <header className="h-20 flex items-center justify-between px-8">
        <button 
          onClick={onClose}
          className="p-2 hover:bg-white/10 rounded-full transition-colors"
        >
          <ChevronDown className="w-8 h-8" />
        </button>
        <div className="text-center">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Playing from Discovery</p>
          <p 
            onClick={() => {
              if (track.artistId) {
                onClose();
                navigate(`/artist/${track.artistId}`);
              }
            }}
            className={cn("text-sm font-bold transition-colors", track.artistId && "hover:text-accent cursor-pointer")}
          >
            {track.artist}
          </p>
        </div>
        <button className="p-2 hover:bg-white/10 rounded-full transition-colors">
          <MoreHorizontal className="w-6 h-6" />
        </button>
      </header>

      {/* Content */}
      <main className="flex-1 flex flex-col md:flex-row items-center justify-center gap-12 px-8 max-w-6xl mx-auto w-full overflow-y-auto md:overflow-hidden spotify-scrollbar">
        {/* Cover Art / Lyrics Toggle */}
        <div className="w-full max-w-md aspect-square rounded-2xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] group relative bg-black/20">
          <AnimatePresence mode="wait">
            {showVideo ? (
              <motion.div 
                key="video-placeholder"
                ref={placeholderRef}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="w-full h-full bg-black flex items-center justify-center"
              >
                {/* The actual video is rendered in App.tsx and positioned over this area */}
              </motion.div>
            ) : !showLyrics ? (
              <motion.img 
                key="art"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                src={track.thumbnail} 
                alt={track.title} 
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                referrerPolicy="no-referrer"
              />
            ) : (
              <motion.div 
                key="lyrics"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="w-full h-full p-8 overflow-y-auto spotify-scrollbar bg-black/40 backdrop-blur-xl relative group/lyrics"
              >
                {loadingLyrics ? (
                  <div className="flex flex-col items-center justify-center h-full gap-4">
                    <Loader2 className="w-8 h-8 text-accent animate-spin" />
                    <p className="text-gray-400 text-sm font-bold animate-pulse">Fetching lyrics...</p>
                  </div>
                ) : isEditingLyrics ? (
                  <div className="h-full flex flex-col gap-4">
                    <textarea 
                      value={editedLyrics}
                      onChange={(e) => setEditedLyrics(e.target.value)}
                      className="flex-1 bg-white/5 border border-white/10 rounded-xl p-4 text-white focus:outline-none focus:border-accent resize-none font-bold leading-relaxed"
                      placeholder="Enter lyrics manually..."
                    />
                    <div className="flex gap-2">
                      <button 
                        onClick={handleSaveLyrics}
                        className="flex-1 py-2 bg-accent text-black font-bold rounded-lg hover:scale-[1.02] transition-transform"
                      >
                        Save Lyrics
                      </button>
                      <button 
                        onClick={() => setIsEditingLyrics(false)}
                        className="px-4 py-2 bg-white/10 text-white font-bold rounded-lg hover:bg-white/20 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="whitespace-pre-wrap text-xl font-bold leading-relaxed text-gray-300">
                      {lyrics || "No lyrics found."}
                    </div>
                    <button 
                      onClick={() => setIsEditingLyrics(true)}
                      className="absolute top-4 right-4 p-2 bg-white/10 rounded-full opacity-0 group-hover/lyrics:opacity-100 transition-opacity hover:bg-white/20"
                      title="Edit Lyrics"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
        </div>

        {/* Track Info & Controls */}
        <div className="flex-1 flex flex-col w-full max-w-md">
          <div className="flex items-center justify-between mb-8">
            <div className="flex flex-col gap-1">
              <h1 className={cn(
                "font-black tracking-tight line-clamp-2",
                track.title.length > 40 ? "text-xl" : "text-2xl"
              )}>
                {track.title}
              </h1>
              <p 
                onClick={() => {
                  if (track.artistId) {
                    onClose();
                    navigate(`/artist/${track.artistId}`);
                  }
                }}
                className={cn("text-lg text-gray-400 font-medium transition-colors", track.artistId && "hover:text-accent cursor-pointer")}
              >
                {track.artist}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={onToggleVideo}
                className={cn(
                  "p-3 rounded-full transition-all",
                  showVideo ? "text-accent bg-accent/10" : "text-gray-400 hover:text-white hover:bg-white/10"
                )}
                title={showVideo ? "Hide Video" : "Show Video"}
              >
                {showVideo ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
              </button>
              <button 
                onClick={() => setShowLyrics(!showLyrics)}
                className={cn(
                  "p-3 rounded-full transition-all",
                  showLyrics ? "text-accent bg-accent/10" : "text-gray-400 hover:text-white hover:bg-white/10"
                )}
                title="Lyrics"
              >
                <Languages className="w-6 h-6" />
              </button>
              <button 
                onClick={() => toggleFavorite(track.id)}
                className={cn(
                  "p-3 rounded-full transition-all",
                  isFavorite ? "text-accent bg-accent/10" : "text-gray-400 hover:text-white hover:bg-white/10"
                )}
              >
                <Heart className={cn("w-8 h-8", isFavorite && "fill-current")} />
              </button>
              <button 
                onClick={handleDownload}
                disabled={isDownloading}
                className={cn(
                  "p-3 rounded-full transition-all",
                  downloaded ? "text-neon-blue bg-neon-blue/10" : "text-gray-400 hover:text-white hover:bg-white/10"
                )}
                title={downloaded ? "Remove Download" : "Download for Offline"}
              >
                {isDownloading ? (
                  <Loader2 className="w-8 h-8 animate-spin" />
                ) : downloaded ? (
                  <CheckCircle2 className="w-8 h-8" />
                ) : (
                  <Download className="w-8 h-8" />
                )}
              </button>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2 mb-8">
            <input
              type="range"
              min={0}
              max={0.999999}
              step="any"
              value={progress}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-white/10 rounded-full appearance-none cursor-pointer accent-white hover:accent-accent"
            />
            <div className="flex justify-between text-xs font-bold text-gray-500">
              <span>{formatTime(progress * duration)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Playback Controls */}
          <div className="flex items-center justify-between mb-12">
            <button 
              onClick={onToggleShuffle}
              className={cn("transition-colors", isShuffled ? "text-accent" : "text-gray-400 hover:text-white")}
            >
              <Shuffle className="w-6 h-6" />
            </button>
            <button 
              onClick={onPrevious}
              className="text-white hover:scale-110 transition-transform"
            >
              <SkipBack className="w-10 h-10 fill-current" />
            </button>
            <button 
              onClick={onPlayPause}
              className="w-20 h-20 bg-white rounded-full flex items-center justify-center hover:scale-105 transition-transform shadow-2xl"
            >
              {isPlaying ? <Pause className="w-10 h-10 text-black fill-current" /> : <Play className="w-10 h-10 text-black fill-current ml-1.5" />}
            </button>
            <button 
              onClick={onNext}
              className="text-white hover:scale-110 transition-transform"
            >
              <SkipForward className="w-10 h-10 fill-current" />
            </button>
            <button 
              onClick={onToggleLoop}
              className={cn("transition-colors", isLooping ? "text-accent" : "text-gray-400 hover:text-white")}
            >
              <Repeat className="w-6 h-6" />
            </button>
          </div>

          {/* Footer Controls */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button className="text-gray-400 hover:text-white transition-colors"><Share2 className="w-5 h-5" /></button>
              <button 
                onClick={onToggleAutoplay}
                className={cn("transition-colors", isAutoplay ? "text-accent" : "text-gray-400 hover:text-white")}
                title={isAutoplay ? "Autoplay On" : "Autoplay Off"}
              >
                <Play className="w-5 h-5" />
              </button>
            </div>
            <div className="flex items-center gap-4">
              <button className="text-gray-400 hover:text-white transition-colors"><ListMusic className="w-5 h-5" /></button>
              <div className="flex items-center gap-4 w-48">
                <button 
                  onClick={() => onVolumeChange(Math.max(0, volume - 0.1))}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <div className="flex items-center gap-2 flex-1">
                  {volume === 0 ? <VolumeX className="w-5 h-5 text-gray-400" /> : volume < 0.5 ? <Volume1 className="w-5 h-5 text-gray-400" /> : <Volume2 className="w-5 h-5 text-gray-400" />}
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step="any"
                    value={volume}
                    onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
                    className="flex-1 h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-white hover:accent-accent"
                  />
                </div>
                <button 
                  onClick={() => onVolumeChange(Math.min(1, volume + 0.1))}
                  className="text-gray-400 hover:text-white transition-colors"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </motion.div>
  );
}
