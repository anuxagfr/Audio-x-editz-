import React, { useState } from 'react';
import { Download, Youtube, Loader2, Music, AlertCircle, CheckCircle2, Play, Search } from 'lucide-react';
import axios from 'axios';
import { Track } from '../types';
import { useDownloads } from '../context/DownloadContext';
import { cn } from '../lib/utils';
import { extractYoutubeId } from '../lib/youtube-utils';
import { motion, AnimatePresence } from 'motion/react';

export default function YoutubeDownloader({ onPlay }: { onPlay: (track: Track) => void }) {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [videoInfo, setVideoInfo] = useState<Track | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { downloadTrack, isDownloaded, removeDownload, downloadingIds } = useDownloads();

  const handleFetchInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    const videoId = extractYoutubeId(url);
    if (!videoId) {
      setError("Invalid YouTube URL. Please enter a valid link.");
      return;
    }

    setLoading(true);
    setError(null);
    setVideoInfo(null);

    try {
      const response = await axios.get(`/api/youtube/video?id=${videoId}`);
      const item = response.data.items?.[0];

      if (!item) {
        setError("Video not found. It might be private or deleted.");
        return;
      }

      const track: Track = {
        id: item.id,
        title: item.snippet.title,
        artist: item.snippet.channelTitle,
        artistId: item.snippet.channelId,
        thumbnail: item.snippet.thumbnails.high?.url || item.snippet.thumbnails.default?.url,
        youtubeId: item.id,
        duration: 'YouTube',
        category: 'Downloader'
      };

      setVideoInfo(track);
    } catch (err: any) {
      console.error("Error fetching video info:", err);
      setError(err.response?.data?.error || "Failed to fetch video information.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!videoInfo) return;

    if (isDownloaded(videoInfo.id)) {
      await removeDownload(videoInfo.id);
      return;
    }

    try {
      await downloadTrack(videoInfo);
    } catch (err: any) {
      console.error("Download failed:", err);
      setError(err.message || "Failed to download audio.");
    }
  };

  const downloaded = videoInfo ? isDownloaded(videoInfo.id) : false;
  const isDownloading = videoInfo ? downloadingIds.has(videoInfo.id) : false;

  return (
    <div className="p-4 md:p-8 pb-32 max-w-4xl mx-auto">
      <div className="flex flex-col gap-8">
        {/* Header */}
        <div className="flex items-center gap-4">
          <div className="p-3 bg-red-500/10 rounded-2xl">
            <Youtube className="w-8 h-8 text-red-500" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tighter">YouTube Downloader</h1>
            <p className="text-gray-400 text-sm">Convert any YouTube video to high-quality audio</p>
          </div>
        </div>

        {/* Input Section */}
        <section className="bg-secondary p-6 md:p-8 rounded-3xl border border-white/5 shadow-2xl">
          <form onSubmit={handleFetchInfo} className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">YouTube Video URL</label>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <Youtube className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                  <input 
                    type="text" 
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=..."
                    className="w-full bg-black/40 border border-white/10 rounded-2xl pl-12 pr-4 py-4 text-sm focus:outline-none focus:border-red-500 transition-all"
                  />
                </div>
                <button 
                  type="submit"
                  disabled={loading || !url.trim()}
                  className="px-8 py-4 bg-red-500 text-white font-black rounded-2xl hover:bg-red-600 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:hover:bg-red-500 shadow-[0_10px_30px_rgba(239,68,68,0.3)]"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
                  Fetch Info
                </button>
              </div>
            </div>
          </form>

          <AnimatePresence>
            {error && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-start gap-3"
              >
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-red-500 font-medium">{error}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Result Section */}
        <AnimatePresence>
          {videoInfo && (
            <motion.section 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-secondary p-6 md:p-8 rounded-3xl border border-white/5 shadow-2xl overflow-hidden relative"
            >
              <div className="flex flex-col md:flex-row gap-8 items-center md:items-start">
                <div className="w-48 h-48 md:w-56 md:h-56 rounded-2xl overflow-hidden shadow-2xl flex-shrink-0 relative group">
                  <img 
                    src={videoInfo.thumbnail} 
                    alt={videoInfo.title} 
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                    referrerPolicy="no-referrer"
                  />
                  <button 
                    onClick={() => onPlay(videoInfo)}
                    className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-2xl transform scale-90 group-hover:scale-100 transition-transform">
                      <Play className="w-8 h-8 text-black fill-current ml-1" />
                    </div>
                  </button>
                </div>

                <div className="flex-1 text-center md:text-left">
                  <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
                    <span className="px-3 py-1 bg-red-500/10 text-red-500 text-[10px] font-black rounded-full border border-red-500/20">
                      YOUTUBE SOURCE
                    </span>
                  </div>
                  <h2 className="text-2xl md:text-4xl font-black tracking-tighter mb-2 line-clamp-2">{videoInfo.title}</h2>
                  <p className="text-gray-400 font-bold mb-8 flex items-center justify-center md:justify-start gap-2">
                    <Music className="w-4 h-4 text-red-500" />
                    {videoInfo.artist}
                  </p>

                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <button 
                      onClick={handleDownload}
                      disabled={isDownloading}
                      className={cn(
                        "w-full sm:w-auto px-10 py-4 font-black rounded-full transition-all flex items-center justify-center gap-3 shadow-xl",
                        downloaded 
                          ? "bg-green-500 text-white hover:bg-green-600" 
                          : "bg-white text-black hover:scale-105"
                      )}
                    >
                      {isDownloading ? (
                        <Loader2 className="w-6 h-6 animate-spin" />
                      ) : downloaded ? (
                        <CheckCircle2 className="w-6 h-6" />
                      ) : (
                        <Download className="w-6 h-6" />
                      )}
                      {isDownloading ? 'Downloading...' : downloaded ? 'Saved Offline' : 'Download Audio'}
                    </button>
                    
                    <button 
                      onClick={() => onPlay(videoInfo)}
                      className="w-full sm:w-auto px-10 py-4 bg-white/5 border border-white/10 text-white font-black rounded-full hover:bg-white/10 transition-all flex items-center justify-center gap-2"
                    >
                      <Play className="w-5 h-5 fill-current" /> Preview
                    </button>
                  </div>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Info Section */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-white/5 rounded-2xl border border-white/5">
            <h3 className="font-bold mb-2 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-red-500" /> High Quality
            </h3>
            <p className="text-xs text-gray-500">Extracts the highest available audio bitrate directly from YouTube servers.</p>
          </div>
          <div className="p-6 bg-white/5 rounded-2xl border border-white/5">
            <h3 className="font-bold mb-2 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-red-500" /> Offline Mode
            </h3>
            <p className="text-xs text-gray-500">Downloaded tracks are saved in your browser's database for offline listening.</p>
          </div>
          <div className="p-6 bg-white/5 rounded-2xl border border-white/5">
            <h3 className="font-bold mb-2 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-red-500" /> Fast & Free
            </h3>
            <p className="text-xs text-gray-500">No subscription required. Download as many tracks as you want instantly.</p>
          </div>
        </section>
      </div>
    </div>
  );
}
