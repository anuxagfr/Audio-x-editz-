import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Pause, Maximize2, Heart, Volume2, Volume1, VolumeX, Plus, Minus, Shuffle, SkipBack, SkipForward, Repeat } from 'lucide-react';
import { cn } from '../lib/utils';
import { Track } from '../types';
import { useAuth } from '../context/AuthContext';

interface MusicPlayerProps {
  currentTrack: Track | null;
  isPlaying: boolean;
  onPlayPause: () => void;
  onExpand: () => void;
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
  duration,
  onNext,
  onPrevious,
  isShuffled,
  onToggleShuffle,
  isLooping,
  onToggleLoop
}: MusicPlayerProps) {
  const navigate = useNavigate();
  const { profile, toggleFavorite } = useAuth();
  
  if (!currentTrack) return null;

  const isFavorite = profile?.favorites?.includes(currentTrack.id);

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
      </div>

      {/* Controls */}
      <div className="flex flex-col items-center gap-1 md:gap-2 flex-1 md:w-1/3">
        <div className="flex items-center gap-4 md:gap-6">
          <button 
            onClick={onToggleShuffle}
            className={cn(
              "hidden md:block transition-colors",
              isShuffled ? "text-accent" : "text-gray-400 hover:text-white"
            )}
            title="Shuffle"
          >
            <Shuffle className="w-4 h-4" />
          </button>
          
          <button 
            onClick={onPrevious}
            className="text-gray-400 hover:text-white transition-colors"
            title="Previous"
          >
            <SkipBack className="w-5 h-5 fill-current" />
          </button>

          <button 
            onClick={onPlayPause}
            className="w-12 h-12 md:w-10 md:h-10 bg-white rounded-full flex items-center justify-center hover:scale-105 transition-transform shadow-[0_0_20px_rgba(255,255,255,0.2)]"
          >
            {isPlaying ? <Pause className="w-6 h-6 md:w-5 md:h-5 text-black fill-current" /> : <Play className="w-6 h-6 md:w-5 md:h-5 text-black fill-current ml-0.5" />}
          </button>

          <button 
            onClick={onNext}
            className="text-gray-400 hover:text-white transition-colors"
            title="Next"
          >
            <SkipForward className="w-5 h-5 fill-current" />
          </button>

          <button 
            onClick={onToggleLoop}
            className={cn(
              "hidden md:block transition-colors",
              isLooping ? "text-accent" : "text-gray-400 hover:text-white"
            )}
            title="Repeat"
          >
            <Repeat className="w-4 h-4" />
          </button>

          <button 
            onClick={() => toggleFavorite(currentTrack.id)}
            className={cn(
              "transition-all hover:scale-110 active:scale-95 ml-2 md:ml-4",
              isFavorite ? "text-accent" : "text-gray-400 hover:text-white"
            )}
            title={isFavorite ? "Unlike" : "Like"}
          >
            <Heart className={cn("w-6 h-6", isFavorite && "fill-current")} />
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
        <button className="text-gray-400 hover:text-white transition-colors" onClick={onExpand}><Maximize2 className="w-4 h-4" /></button>
      </div>
    </footer>
  );
}
