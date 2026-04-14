import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Play, Heart, MoreHorizontal, Crown, Download, Plus, Music, CheckCircle2, Loader2 } from 'lucide-react';
import { Track } from '../types';
import { cn } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { usePlaylists } from '../context/PlaylistContext';
import { useDownloads } from '../context/DownloadContext';

interface TrackCardProps {
  track: Track;
  onPlay: (track: Track) => void;
  isActive?: boolean;
}

const TrackCard: React.FC<TrackCardProps> = ({ track, onPlay, isActive }) => {
  const navigate = useNavigate();
  const { profile, toggleFavorite } = useAuth();
  const { playlists, addToPlaylist } = usePlaylists();
  const { downloadTrack, isDownloaded, removeDownload, downloadingIds } = useDownloads();
  const [showPlaylists, setShowPlaylists] = useState(false);
  
  const isFavorite = profile?.favorites?.includes(track.id);
  const downloaded = isDownloaded(track.id);
  const isDownloading = downloadingIds.has(track.id);

  const handleAddToPlaylist = async (playlistId: string) => {
    try {
      await addToPlaylist(playlistId, track.id);
      setShowPlaylists(false);
    } catch (error) {
      console.error("Error adding to playlist:", error);
    }
  };

  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    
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

  return (
    <div 
      className={cn(
        "group relative p-4 rounded-xl transition-all duration-300 hover:bg-white/5 border border-transparent hover:border-white/5",
        isActive && "bg-white/10 border-white/10"
      )}
    >
      <div className="relative aspect-video mb-3 overflow-hidden rounded-xl shadow-lg bg-white/5">
        <img 
          src={track.thumbnail} 
          alt={track.title} 
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
          referrerPolicy="no-referrer"
        />
        
        {/* Play Overlay */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center backdrop-blur-[2px]">
          <button 
            onClick={() => onPlay(track)}
            className="w-14 h-14 bg-accent text-black rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(var(--accent-rgb),0.5)] transform scale-90 group-hover:scale-100 transition-all duration-300 hover:scale-110 active:scale-95"
          >
            <Play className="w-7 h-7 fill-current ml-1" />
          </button>
        </div>

        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {track.isPremium && (
            <div className="bg-accent/90 backdrop-blur-md px-2 py-0.5 rounded-md flex items-center gap-1 shadow-lg">
              <Crown className="w-3 h-3 text-black" />
              <span className="text-[10px] font-black text-black">PREMIUM</span>
            </div>
          )}
        </div>

        {track.duration && (
          <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-md px-1.5 py-0.5 rounded text-[10px] font-bold text-white border border-white/10">
            {track.duration}
          </div>
        )}

        {downloaded && (
          <div className="absolute top-2 right-2 bg-accent p-1 rounded-full shadow-lg">
            <CheckCircle2 className="w-3 h-3 text-black" />
          </div>
        )}
      </div>

      <div className="flex gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className={cn(
              "font-bold leading-tight line-clamp-2 group-hover:text-accent transition-colors mb-1",
              track.title.length > 30 ? "text-[10px]" : "text-xs"
            )}>
              {track.title}
            </h3>
            <div className="relative flex-shrink-0">
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setShowPlaylists(!showPlaylists);
                }}
                className="text-gray-400 hover:text-white p-1 hover:bg-white/10 rounded-full transition-colors"
              >
                <MoreHorizontal className="w-4 h-4" />
              </button>
              
              {showPlaylists && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-secondary border border-white/10 rounded-xl shadow-2xl z-50 py-2 animate-in fade-in slide-in-from-top-2">
                  <div className="px-3 py-1 text-[10px] font-bold text-gray-500 uppercase tracking-widest border-b border-white/5 mb-1">
                    Add to Playlist
                  </div>
                  <div className="max-h-40 overflow-y-auto spotify-scrollbar">
                    {playlists.map(playlist => (
                      <button
                        key={playlist.id}
                        onClick={() => handleAddToPlaylist(playlist.id)}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-300 hover:bg-white/10 hover:text-white transition-colors text-left"
                      >
                        <Plus className="w-3 h-3" />
                        <span className="truncate">{playlist.name}</span>
                      </button>
                    ))}
                    {playlists.length === 0 && (
                      <div className="px-3 py-2 text-[10px] text-gray-500 italic">
                        No playlists found
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <span 
              onClick={(e) => {
                e.stopPropagation();
                if (track.artistId) {
                  navigate(`/artist/${track.artistId}`);
                }
              }}
              className="truncate hover:text-white transition-colors cursor-pointer"
            >
              {track.artist}
            </span>
            {track.category && (
              <>
                <span className="w-1 h-1 bg-gray-600 rounded-full" />
                <span className="text-accent/80">{track.category}</span>
              </>
            )}
          </div>

          <div className="mt-3 flex items-center gap-4">
            <button 
              onClick={(e) => {
                e.stopPropagation();
                toggleFavorite(track.id);
              }}
              className={cn(
                "flex items-center gap-1.5 text-[11px] font-bold transition-all",
                isFavorite ? "text-accent" : "text-gray-500 hover:text-white"
              )}
            >
              <Heart className={cn("w-3.5 h-3.5", isFavorite && "fill-current")} />
              {isFavorite ? 'LIKED' : 'LIKE'}
            </button>

            <button 
              onClick={handleDownload}
              disabled={isDownloading}
              className={cn(
                "flex items-center gap-1.5 text-[11px] font-bold transition-all",
                downloaded ? "text-neon-blue" : "text-gray-500 hover:text-neon-blue"
              )}
            >
              {isDownloading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              {downloaded ? 'SAVED' : 'OFFLINE'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrackCard;
