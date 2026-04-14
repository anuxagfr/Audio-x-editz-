import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { get, set, del, keys } from 'idb-keyval';
import { Track } from '../types';
import { useAuth } from './AuthContext';

interface DownloadContextType {
  downloadedTracks: Track[];
  downloadingIds: Set<string>;
  downloadTrack: (track: Track) => Promise<void>;
  downloadAll: (tracks: Track[]) => Promise<void>;
  removeDownload: (trackId: string) => Promise<void>;
  isDownloaded: (trackId: string) => boolean;
  getDownloadUrl: (trackId: string) => Promise<string | null>;
  loading: boolean;
}

const DownloadContext = createContext<DownloadContextType>({
  downloadedTracks: [],
  downloadingIds: new Set(),
  downloadTrack: async () => {},
  downloadAll: async () => {},
  removeDownload: async () => {},
  isDownloaded: () => false,
  getDownloadUrl: async () => null,
  loading: true,
});

export const useDownloads = () => useContext(DownloadContext);

export const DownloadProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { profile } = useAuth();
  const [downloadedTracks, setDownloadedTracks] = useState<Track[]>([]);
  const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const blobUrls = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    loadDownloads();
    return () => {
      // Cleanup blob URLs
      blobUrls.current.forEach(url => URL.revokeObjectURL(url));
    };
  }, []);

  const loadDownloads = async () => {
    try {
      const tracks = await get('downloaded_tracks_list');
      if (Array.isArray(tracks)) {
        setDownloadedTracks(tracks);
      } else {
        // Fallback for old structure or first load
        const allKeys = await keys();
        const legacyTracks: Track[] = [];
        for (const key of allKeys) {
          if (typeof key === 'string' && key.startsWith('download_')) {
            const track = await get(key);
            if (track) legacyTracks.push(track);
          }
        }
        if (legacyTracks.length > 0) {
          setDownloadedTracks(legacyTracks);
          await set('downloaded_tracks_list', legacyTracks);
        }
      }
    } catch (error) {
      console.error("Error loading downloads:", error);
    } finally {
      setLoading(false);
    }
  };

  const getDownloadUrl = async (trackId: string) => {
    if (blobUrls.current.has(trackId)) {
      return blobUrls.current.get(trackId)!;
    }

    try {
      const blob = await get(`blob_${trackId}`);
      if (blob instanceof Blob) {
        const url = URL.createObjectURL(blob);
        blobUrls.current.set(trackId, url);
        return url;
      }
    } catch (error) {
      console.error("Error getting download URL:", error);
    }
    return null;
  };

  const downloadTrack = async (track: Track) => {
    if (downloadingIds.has(track.id)) return;

    setDownloadingIds(prev => new Set(prev).add(track.id));

    try {
      // Fetch the audio blob from our proxy using youtubeId
      const videoId = track.youtubeId || track.id;
      
      // Basic validation before sending to server
      if (!videoId || videoId.length < 5) {
        throw new Error("Invalid YouTube Video ID. This track might not be downloadable.");
      }

      const response = await fetch(`/api/download?id=${videoId}`);
      if (!response.ok) {
        let errorMessage = "Failed to fetch audio stream";
        try {
          const errorData = await response.json();
          errorMessage = errorData.details || errorData.error || errorMessage;
        } catch (e) {
          // If not JSON, try text
          const errorText = await response.text().catch(() => "");
          if (errorText) errorMessage = errorText;
        }
        throw new Error(errorMessage);
      }
      
      const blob = await response.blob();
      
      // Store the blob and metadata
      await set(`blob_${track.id}`, blob);
      
      setDownloadedTracks(prev => {
        const next = [...prev.filter(t => t.id !== track.id), track];
        set('downloaded_tracks_list', next); // Update persistent list
        return next;
      });
    } catch (error) {
      console.error("Error downloading track:", error);
      throw error;
    } finally {
      setDownloadingIds(prev => {
        const next = new Set(prev);
        next.delete(track.id);
        return next;
      });
    }
  };

  const downloadAll = async (tracks: Track[]) => {
    // Download tracks sequentially to avoid overwhelming the server/browser
    for (const track of tracks) {
      if (!isDownloaded(track.id)) {
        try {
          await downloadTrack(track);
          // Add a small delay between downloads to mitigate rate limiting
          await new Promise(resolve => setTimeout(resolve, 1500));
        } catch (error) {
          console.error(`Failed to download ${track.title}:`, error);
        }
      }
    }
  };

  const removeDownload = async (trackId: string) => {
    try {
      await del(`blob_${trackId}`);
      setDownloadedTracks(prev => {
        const next = prev.filter(t => t.id !== trackId);
        set('downloaded_tracks_list', next);
        return next;
      });
      if (blobUrls.current.has(trackId)) {
        URL.revokeObjectURL(blobUrls.current.get(trackId)!);
        blobUrls.current.delete(trackId);
      }
    } catch (error) {
      console.error("Error removing download:", error);
    }
  };

  const isDownloaded = (trackId: string) => {
    return downloadedTracks.some(t => t.id === trackId);
  };

  return (
    <DownloadContext.Provider value={{ 
      downloadedTracks, 
      downloadingIds,
      downloadTrack, 
      downloadAll,
      removeDownload, 
      isDownloaded,
      getDownloadUrl,
      loading 
    }}>
      {children}
    </DownloadContext.Provider>
  );
};
