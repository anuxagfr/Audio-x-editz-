import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Pause, SkipBack, SkipForward, Repeat, Shuffle, Volume2, Volume1, VolumeX, Maximize2, Heart, Download, Plus, Minus, Loader2, CheckCircle2 } from 'lucide-react';
import { cn } from '../lib/utils';
import { Track } from '../types';
import { useDownloads } from '../context/DownloadContext';

interface MusicPlayerProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayPause: () => void;
  onExpand: () => void;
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
}

export default function MusicPlayer({ 
  currentTrack, 
  isPlaying, 
  onPlayPause, 
  onExpand,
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
  duration
}: MusicPlayerProps) {
  const navigate = useNavigate();
  const { downloadTrack, isDownloaded, removeDownload, downloadingIds } = useDownloads();

  if (!currentTrack) return null;

  const downloaded = isDownloaded(currentTrack.id);
  const isDownloading = downloadingIds.has(currentTrack.id);

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (downloaded) {
      await removeDownload(currentTrack.id);
      return;
    }
    try {
      await downloadTrack(currentTrack);
    } catch (error) {
      console.error("Download failed:", error);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <footer className="h-20 md:h-24 bg-black/95 backdrop-blur-xl border-t border-white/10 px-4 flex items-center justify-between fixed bottom-16 md:bottom-0 left-0 right-0 z-50">
      {/* Track Info */}
      <div className="flex items-center gap-3 md:gap-4 w-1/2 md:w-1/3">
        <div 
          onClick={onExpand}
          className="relative group cursor-pointer flex-shrink-0"
        >
          <img 
            src={currentTrack.thumbnail} 
            alt={currentTrack.title} 
            className="w-12 h-12 md:w-14 md:h-14 rounded-md object-cover shadow-lg"
            referrerPolicy="no-referrer"
          />
          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-md">
            <Maximize2 className="w-4 h-4 text-white" />
          </div>
        </div>
        <div 
          onClick={onExpand}
          className="flex flex-col overflow-hidden cursor-pointer min-w-0"
        >
          <h4 className={cn(
            "font-semibold truncate hover:underline",
            currentTrack.title.length > 25 ? "text-[10px]" : "text-xs md:text-sm"
          )}>
            {currentTrack.title}
          </h4>
          <p 
            onClick={(e) => {
              e.stopPropagation();
              if (currentTrack.artistId) {
                navigate(`/artist/${currentTrack.artistId}`);
              }
            }}
            className={cn("text-[10px] md:text-xs text-gray-400 truncate transition-colors", currentTrack.artistId && "hover:text-white cursor-pointer")}
          >
            {currentTrack.artist}
          </p>
        </div>
        <button 
          onClick={handleDownload}
          disabled={isDownloading}
          className={cn(
            "ml-2 p-2 rounded-full transition-all",
            downloaded ? "text-neon-blue" : "text-gray-400 hover:text-white"
          )}
          title={downloaded ? "Remove Download" : "Download for Offline"}
        >
          {isDownloading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : downloaded ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <Download className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Controls */}
      <div className="flex flex-col items-center gap-1 md:gap-2 flex-1 md:w-1/3">
        <div className="flex items-center gap-4 md:gap-6">
          <button 
            onClick={onToggleShuffle}
            className={cn("hidden sm:block transition-colors", isShuffled ? "text-accent" : "text-gray-400 hover:text-white")}
            title="Shuffle"
          >
            <Shuffle className="w-4 h-4" />
          </button>
          <button 
            onClick={onToggleAutoplay}
            className={cn("hidden sm:block transition-colors", isAutoplay ? "text-accent" : "text-gray-400 hover:text-white")}
            title={isAutoplay ? "Autoplay On" : "Autoplay Off"}
          >
            <Play className="w-4 h-4" />
          </button>
          <button 
            onClick={onPrevious}
            className="hidden sm:block text-gray-400 hover:text-white transition-colors"
          >
            <SkipBack className="w-5 h-5 fill-current" />
          </button>
          <button 
            onClick={onPlayPause}
            className="w-10 h-10 md:w-8 md:h-8 bg-white rounded-full flex items-center justify-center hover:scale-105 transition-transform"
          >
            {isPlaying ? <Pause className="w-6 h-6 md:w-5 md:h-5 text-black fill-current" /> : <Play className="w-6 h-6 md:w-5 md:h-5 text-black fill-current ml-0.5" />}
          </button>
          <button 
            onClick={onNext}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <SkipForward className="w-5 h-5 fill-current" />
          </button>
          <button 
            onClick={onToggleLoop}
            className={cn("hidden sm:block transition-colors", isLooping ? "text-accent" : "text-gray-400 hover:text-white")}
          >
            <Repeat className="w-4 h-4" />
          </button>
        </div>
        
        <div className="hidden md:flex items-center gap-2 w-full max-w-md">
          <span className="text-[10px] text-gray-400 min-w-[30px]">{formatTime(progress * duration)}</span>
          <input
            type="range"
            min={0}
            max={0.999999}
            step="any"
            value={progress}
            onChange={(e) => onSeek(parseFloat(e.target.value))}
            className="flex-1 h-1 bg-white/10 rounded-full appearance-none cursor-pointer accent-accent hover:accent-neon-blue"
          />
          <span className="text-[10px] text-gray-400 min-w-[30px]">{formatTime(duration)}</span>
        </div>
      </div>

      {/* Volume & Extras */}
      <div className="hidden md:flex items-center justify-end gap-4 w-1/3">
        <div className="flex items-center gap-2 w-48">
          <button 
            onClick={() => onVolumeChange(Math.max(0, volume - 0.1))}
            className="text-gray-400 hover:text-white transition-colors"
            title="Decrease Volume"
          >
            <Minus className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-2 flex-1">
            {volume === 0 ? <VolumeX className="w-4 h-4 text-gray-400" /> : volume < 0.5 ? <Volume1 className="w-4 h-4 text-gray-400" /> : <Volume2 className="w-4 h-4 text-gray-400" />}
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
            title="Increase Volume"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        <button className="text-gray-400 hover:text-white transition-colors"><Maximize2 className="w-4 h-4" /></button>
      </div>
    </footer>
  );
}
