import React from 'react';
import { Track } from '../types';
import TrackCard from '../components/TrackCard';
import { Download, Music, Trash2, Play, Loader2 } from 'lucide-react';
import { useDownloads } from '../context/DownloadContext';

export default function Downloads({ onPlay }: { onPlay: (track: Track, queue?: Track[]) => void }) {
  const { downloadedTracks, removeDownload, loading } = useDownloads();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-8 h-8 text-accent animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-8 pb-32">
      <div className="flex items-center gap-4 mb-12">
        <div className="p-4 bg-accent/10 rounded-2xl">
          <Download className="w-8 h-8 text-accent" />
        </div>
        <div>
          <h1 className="text-4xl font-black tracking-tighter">Downloads</h1>
          <p className="text-gray-400 font-medium">{downloadedTracks.length} tracks available offline</p>
        </div>
      </div>

      {downloadedTracks.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-32 border-2 border-dashed border-white/5 rounded-3xl">
          <Music className="w-16 h-16 text-gray-600 mb-6" />
          <h2 className="text-2xl font-bold mb-2">No downloads yet</h2>
          <p className="text-gray-400 max-w-md text-center">
            Premium users can download their favorite tracks for offline listening. Start exploring and build your offline library!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
          {downloadedTracks.map(track => (
            <div key={track.id} className="relative group">
              <TrackCard track={track} onPlay={(t) => onPlay(t, downloadedTracks)} />
              <button 
                onClick={() => removeDownload(track.id)}
                className="absolute top-6 right-6 p-2 bg-black/60 backdrop-blur-md rounded-full text-red-500 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:text-white"
                title="Remove download"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
