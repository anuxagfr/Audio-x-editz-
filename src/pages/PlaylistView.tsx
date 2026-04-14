import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { usePlaylists } from '../context/PlaylistContext';
import { useDownloads } from '../context/DownloadContext';
import { Track } from '../types';
import TrackCard from '../components/TrackCard';
import { Music, Trash2, Play, Clock, Loader2, Edit2, Check, X, Download } from 'lucide-react';
import axios from 'axios';

export default function PlaylistView({ onPlay }: { onPlay: (track: Track, queue?: Track[]) => void }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { playlists, deletePlaylist, removeFromPlaylist, updatePlaylist } = usePlaylists();
  const { downloadAll, downloadingIds } = useDownloads();
  const [playlist, setPlaylist] = useState(playlists.find(p => p.id === id));
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editedName, setEditedName] = useState('');

  useEffect(() => {
    const currentPlaylist = playlists.find(p => p.id === id);
    setPlaylist(currentPlaylist);
    if (currentPlaylist) {
      setEditedName(currentPlaylist.name);
      fetchTracks(currentPlaylist.trackIds);
    } else {
      setLoading(false);
    }
  }, [id, playlists]);

  const handleUpdateName = async () => {
    if (!editedName.trim()) return;
    try {
      await updatePlaylist(id!, { name: editedName });
      setIsEditing(false);
    } catch (error) {
      console.error("Error updating playlist name:", error);
    }
  };

  const fetchTracks = async (trackIds: string[]) => {
    if (!trackIds.length) {
      setTracks([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      // Fetch details for each track ID from YouTube via proxy
      const trackPromises = trackIds.map(async (trackId) => {
        const response = await axios.get(`/api/youtube/video?id=${trackId}`);
        const item = response.data.items[0];
        if (!item) return null;
        
        return {
          id: trackId,
          title: item.snippet.title,
          artist: item.snippet.channelTitle,
          artistId: item.snippet.channelId,
          thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.default?.url,
          youtubeId: trackId,
          duration: 'YouTube',
          category: 'Playlist'
        } as Track;
      });

      const results = await Promise.all(trackPromises);
      setTracks(results.filter((t): t is Track => t !== null));
    } catch (error: any) {
      console.error("Error fetching playlist tracks:", error);
      if (error.response?.status === 403) {
        // Handle quota or other 403 errors
        console.warn("YouTube API 403 error in PlaylistView. Using fallback or showing error.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deletePlaylist(id!);
      navigate('/');
    } catch (error) {
      console.error("Error deleting playlist:", error);
    }
  };

  const handleRemoveTrack = async (trackId: string) => {
    await removeFromPlaylist(id!, trackId);
  };

  if (!playlist) {
    return (
      <div className="p-8 text-center text-gray-400 mt-20">
        Playlist not found.
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 pb-32">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-center md:items-end gap-6 md:gap-8 mb-8 md:mb-12">
        <div className="w-48 h-48 md:w-64 md:h-64 bg-gradient-to-br from-accent/20 to-neon-blue/20 rounded-2xl md:rounded-3xl flex items-center justify-center shadow-2xl border border-white/5 group relative overflow-hidden flex-shrink-0">
          {tracks[0] ? (
            <img src={tracks[0].thumbnail} alt={playlist.name} className="w-full h-full object-cover opacity-60 group-hover:scale-110 transition-transform duration-700" />
          ) : (
            <Music className="w-16 h-16 md:w-24 md:h-24 text-accent/40" />
          )}
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <button 
              onClick={() => tracks[0] && onPlay(tracks[0], tracks)}
              className="w-12 h-12 md:w-16 md:h-16 bg-accent rounded-full flex items-center justify-center shadow-2xl transform translate-y-4 group-hover:translate-y-0 transition-all duration-300"
            >
              <Play className="w-6 h-6 md:w-8 md:h-8 text-black fill-current ml-1" />
            </button>
          </div>
        </div>

        <div className="flex-1 text-center md:text-left w-full">
          <p className="text-[10px] md:text-xs font-bold text-accent uppercase tracking-widest mb-2">Playlist</p>
          <div className="flex flex-col md:flex-row items-center gap-4 mb-4">
            {isEditing ? (
              <div className="flex items-center gap-2 w-full">
                <input 
                  type="text"
                  value={editedName}
                  onChange={(e) => setEditedName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleUpdateName()}
                  className="text-3xl md:text-6xl font-black tracking-tighter bg-white/5 border border-white/10 rounded-xl px-4 py-2 w-full focus:outline-none focus:border-accent"
                  autoFocus
                />
                <button 
                  onClick={handleUpdateName}
                  className="p-2 bg-accent text-black rounded-lg hover:scale-105 transition-transform"
                >
                  <Check className="w-6 h-6" />
                </button>
                <button onClick={() => setIsEditing(false)} className="p-2 bg-white/10 text-white rounded-lg hover:bg-white/20 transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-center md:justify-start gap-4 w-full">
                <h1 className="text-4xl md:text-6xl font-black tracking-tighter truncate">{playlist.name}</h1>
                <button onClick={() => setIsEditing(true)} className="p-2 text-gray-400 hover:text-white transition-colors flex-shrink-0">
                  <Edit2 className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
          <div className="flex flex-col md:flex-row items-center gap-4 md:gap-6 mt-4 md:mt-8">
            <button 
              onClick={() => tracks.length > 0 && onPlay(tracks[0], tracks)}
              disabled={tracks.length === 0}
              className="w-full md:w-auto px-8 py-3 bg-accent text-black font-black rounded-full hover:scale-105 transition-all shadow-[0_10px_40px_rgba(var(--accent-rgb),0.3)] flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50 disabled:hover:scale-100 disabled:cursor-not-allowed"
            >
              <Play className="w-5 h-5 fill-current" /> Play All
            </button>
            <button 
              onClick={() => downloadAll(tracks)}
              disabled={tracks.length === 0 || downloadingIds.size > 0}
              className="w-full md:w-auto px-8 py-3 bg-white/5 border border-white/10 text-white font-black rounded-full hover:bg-white/10 transition-all flex items-center justify-center gap-2 active:scale-95 disabled:opacity-50"
            >
              {downloadingIds.size > 0 ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
              Download All
            </button>
            <div className="flex items-center gap-4 text-sm text-gray-400 font-medium">
              <span>{tracks.length} tracks</span>
              <span>•</span>
              <button 
                onClick={handleDelete}
                className="flex items-center gap-2 text-red-500/60 hover:text-red-500 transition-colors"
              >
                <Trash2 className="w-4 h-4" /> Delete
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tracks List */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-accent animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {tracks.map(track => (
            <div key={track.id} className="relative group">
              <TrackCard track={track} onPlay={(t) => onPlay(t, tracks)} />
              <button 
                onClick={() => handleRemoveTrack(track.id)}
                className="absolute top-6 right-6 p-2 bg-black/60 backdrop-blur-md rounded-full text-red-500 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:text-white"
                title="Remove from playlist"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
          {tracks.length === 0 && (
            <div className="col-span-full py-20 text-center border-2 border-dashed border-white/5 rounded-3xl">
              <Music className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400 font-medium">This playlist is empty.</p>
              <p className="text-sm text-gray-500">Add tracks from search or home to get started!</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
