import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType, auth, googleProvider } from '../firebase';
import { doc, updateDoc, setDoc, collection, getDocs, query, where, serverTimestamp } from 'firebase/firestore';
import { signInWithPopup } from 'firebase/auth';
import { Crown, Upload, Plus, Music, Video, CheckCircle2, AlertCircle, Loader2, DollarSign, LayoutDashboard, Users, X, MoreHorizontal, Sparkles } from 'lucide-react';
import { cn } from '../lib/utils';
import { UserUpload, CommunityChannel } from '../types';

export default function CreatorDashboard() {
  const { user, profile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [channel, setChannel] = useState<CommunityChannel | null>(null);
  const [uploads, setUploads] = useState<UserUpload[]>([]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [canvaDesignType, setCanvaDesignType] = useState('Poster');
  const [uploadData, setUploadData] = useState({
    title: '',
    artist: '',
    url: '',
    type: 'song' as 'song' | 'video',
    thumbnail: '',
    genre: 'Pop',
    isExplicit: false
  });

  const CANVA_DESIGN_TYPES = [
    { label: 'Standard Poster', value: 'Poster' },
    { label: 'YouTube Thumbnail', value: 'YouTubeThumbnail' },
    { label: 'Social Media Post', value: 'InstagramPost' },
    { label: 'Square Logo', value: 'SquarePresentation' },
  ];

  useEffect(() => {
    if (user) {
      fetchCreatorData();
    }
  }, [user]);

  const fetchCreatorData = async () => {
    if (!user) return;
    try {
      const q = query(collection(db, 'channels'), where('ownerId', '==', user.uid));
      const channelsSnap = await getDocs(q);
      if (!channelsSnap.empty) {
        setChannel({ id: channelsSnap.docs[0].id, ...channelsSnap.docs[0].data() } as CommunityChannel);
      }

      const uq = query(collection(db, 'uploads'), where('creatorId', '==', user.uid));
      const uploadsSnap = await getDocs(uq);
      setUploads(uploadsSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as UserUpload)));
    } catch (error) {
      console.error("Error fetching creator data:", error);
      // We don't necessarily want to crash the whole dashboard if one fetch fails, 
      // but we should log it properly if it's a permission issue.
      if (error instanceof Error && error.message.includes('permission')) {
        handleFirestoreError(error, OperationType.LIST, 'channels/uploads');
      }
    }
  };

  const handleBecomeCreator = async () => {
    if (!user) return;
    setLoading(true);
    const path = `users/${user.uid}`;
    try {
      // Simulate payment process
      await updateDoc(doc(db, 'users', user.uid), {
        isCreator: true,
        creatorJoinFeePaid: true,
        uploadCount: profile?.uploadCount || 0
      });
      window.location.reload(); // Refresh to update profile state
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    const channelId = `channel_${Date.now()}`;
    const path = `channels/${channelId}`;
    try {
      const newChannel = {
        ownerId: user.uid,
        name: `${user.displayName}'s Channel`,
        description: 'Welcome to my official AudioX channel!',
        thumbnail: user.photoURL || '',
        subscribersCount: 0,
        createdAt: serverTimestamp()
      };
      await setDoc(doc(db, 'channels', channelId), newChannel);
      setChannel({ id: channelId, ...newChannel } as any);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    // Check upload limits
    const currentUploadCount = profile?.uploadCount || 0;
    if (!profile?.creatorJoinFeePaid && currentUploadCount >= 1) {
      return;
    }

    setLoading(true);
    const uploadId = `upload_${Date.now()}`;
    const uploadPath = `uploads/${uploadId}`;
    const userPath = `users/${user.uid}`;
    
    try {
      const newUpload = {
        creatorId: user.uid,
        channelId: channel?.id || null,
        ...uploadData,
        createdAt: serverTimestamp()
      };
      await setDoc(doc(db, 'uploads', uploadId), newUpload);
      
      // Update user upload count
      await updateDoc(doc(db, 'users', user.uid), {
        uploadCount: currentUploadCount + 1
      });

      setUploads(prev => [{ id: uploadId, ...newUpload } as any, ...prev]);
      setShowUploadModal(false);
      setUploadData({ title: '', artist: '', url: '', type: 'song', thumbnail: '' });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, uploadPath);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center max-w-md mx-auto">
        <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6">
          <LayoutDashboard className="w-10 h-10 text-gray-500" />
        </div>
        <h1 className="text-3xl font-black tracking-tighter mb-4">Creator Dashboard</h1>
        <p className="text-gray-400 mb-8">
          Join our community of artists! Login to create your channel, upload music, and manage your artist profile.
        </p>
        <button 
          onClick={async () => {
            try {
              googleProvider.setCustomParameters({ prompt: 'select_account' });
              await signInWithPopup(auth, googleProvider);
            } catch (error) {
              console.error("Login failed", error);
            }
          }}
          className="px-10 py-4 bg-accent text-black font-black rounded-full hover:scale-105 transition-all shadow-xl neon-glow"
        >
          Login with Google
        </button>
      </div>
    );
  }

  if (!profile?.isCreator) {
    return (
      <div className="p-8 pb-32 max-w-4xl mx-auto">
        <div className="bg-gradient-to-br from-accent/20 to-neon-purple/20 p-12 rounded-3xl border border-white/10 text-center">
          <Crown className="w-16 h-16 text-accent mx-auto mb-6" />
          <h1 className="text-4xl font-black tracking-tighter mb-4">Become an AudioX Creator</h1>
          <p className="text-gray-400 text-lg mb-8 max-w-2xl mx-auto">
            Join our community of artists and start sharing your music with the world. Create your own channel, upload albums, and grow your fanbase.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12 text-left">
            <div className="p-6 bg-black/40 rounded-2xl border border-white/5">
              <h3 className="font-bold mb-2 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-accent" /> Free Tier
              </h3>
              <p className="text-sm text-gray-400">Upload 1 song for free to try out our platform. No commitment required.</p>
            </div>
            <div className="p-6 bg-black/40 rounded-2xl border border-white/5">
              <h3 className="font-bold mb-2 flex items-center gap-2">
                <Crown className="w-4 h-4 text-accent" /> Creator Pro
              </h3>
              <p className="text-sm text-gray-400">Pay a one-time joining fee of $19.99 for unlimited uploads and channel customization.</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button 
              onClick={handleBecomeCreator}
              className="w-full sm:w-auto px-10 py-4 bg-accent text-black font-black rounded-full hover:scale-105 transition-all shadow-xl neon-glow"
            >
              Pay Joining Fee ($19.99)
            </button>
            <button 
              onClick={handleBecomeCreator} // For demo, both enable creator status
              className="w-full sm:w-auto px-10 py-4 bg-white/5 border border-white/10 text-white font-black rounded-full hover:bg-white/10 transition-all"
            >
              Try Free (1 Upload)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 pb-32 max-w-7xl mx-auto">
      <div className="flex flex-col gap-8">
        {/* Dashboard Header */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-accent/10 rounded-2xl">
              <LayoutDashboard className="w-8 h-8 text-accent" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tighter">Creator Dashboard</h1>
              <p className="text-gray-400 text-sm">Manage your channel and uploads</p>
            </div>
          </div>
          <button 
            onClick={() => setShowUploadModal(true)}
            className="w-full md:w-auto px-6 py-3 bg-accent text-black font-bold rounded-full flex items-center justify-center gap-2 hover:scale-105 transition-transform shadow-lg"
          >
            <Upload className="w-5 h-5" /> Upload Music
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Channel Info */}
          <div className="lg:col-span-1 space-y-8">
            <section className="bg-secondary p-6 rounded-3xl border border-white/5">
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <Users className="w-5 h-5 text-accent" /> Your Channel
              </h2>
              {channel ? (
                <div className="flex flex-col items-center text-center">
                  <img 
                    src={channel.thumbnail} 
                    alt={channel.name} 
                    className="w-32 h-32 rounded-full object-cover mb-4 border-4 border-white/5"
                  />
                  <h3 className="text-2xl font-bold mb-1">{channel.name}</h3>
                  <p className="text-gray-400 text-sm mb-6">{channel.subscribersCount} Subscribers</p>
                  <button className="w-full py-2 bg-white/5 border border-white/10 rounded-xl text-sm font-bold hover:bg-white/10 transition-colors">
                    Edit Channel
                  </button>
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-500 mb-6">You haven't created a channel yet.</p>
                  <button 
                    onClick={handleCreateChannel}
                    className="w-full py-3 bg-white text-black font-bold rounded-xl hover:bg-gray-200 transition-colors flex items-center justify-center gap-2"
                  >
                    <Plus className="w-5 h-5" /> Create Channel
                  </button>
                </div>
              )}
            </section>

            <section className="bg-secondary p-6 rounded-3xl border border-white/5">
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-accent" /> Stats
              </h2>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-black/20 rounded-2xl border border-white/5">
                  <p className="text-xs text-gray-500 uppercase font-bold mb-1">Uploads</p>
                  <p className="text-2xl font-black">{profile?.uploadCount || 0}</p>
                </div>
                <div className="p-4 bg-black/20 rounded-2xl border border-white/5">
                  <p className="text-xs text-gray-500 uppercase font-bold mb-1">Views</p>
                  <p className="text-2xl font-black">0</p>
                </div>
              </div>
            </section>
          </div>

          {/* Uploads List */}
          <div className="lg:col-span-2">
            <section className="bg-secondary p-6 rounded-3xl border border-white/5 min-h-[400px]">
              <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
                <Music className="w-5 h-5 text-accent" /> Your Uploads
              </h2>
              
              {uploads.length > 0 ? (
                <div className="space-y-4">
                  {uploads.map(upload => (
                    <div key={upload.id} className="flex items-center gap-4 p-4 bg-black/20 rounded-2xl border border-white/5 group hover:bg-black/40 transition-colors">
                      <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0">
                        <img src={upload.thumbnail || 'https://picsum.photos/seed/music/200/200'} alt={upload.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold truncate">{upload.title}</h4>
                        <p className="text-xs text-gray-500">{upload.type === 'song' ? 'Song' : 'Video'} • {new Date(upload.createdAt?.toDate()).toLocaleDateString()}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button className="p-2 text-gray-400 hover:text-white transition-colors">
                          <MoreHorizontal className="w-5 h-5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <Music className="w-12 h-12 text-gray-600 mb-4" />
                  <p className="text-gray-500">No uploads yet. Start sharing your music!</p>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-secondary w-full max-w-lg rounded-3xl border border-white/10 p-8 shadow-2xl animate-in fade-in zoom-in duration-300">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl font-black tracking-tight">Upload New Music</h2>
              <button onClick={() => setShowUploadModal(false)} className="p-2 text-gray-400 hover:text-white transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleUpload} className="space-y-6 max-h-[70vh] overflow-y-auto pr-4 spotify-scrollbar">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Title</label>
                  <input 
                    type="text" 
                    required
                    value={uploadData.title}
                    onChange={e => setUploadData({...uploadData, title: e.target.value})}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-accent transition-colors"
                    placeholder="Song or Video Title"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Artist</label>
                  <input 
                    type="text" 
                    required
                    value={uploadData.artist}
                    onChange={e => setUploadData({...uploadData, artist: e.target.value})}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-accent transition-colors"
                    placeholder="Artist Name"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">YouTube URL (or Audio Link)</label>
                <input 
                  type="url" 
                  required
                  value={uploadData.url}
                  onChange={e => setUploadData({...uploadData, url: e.target.value})}
                  className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-accent transition-colors"
                  placeholder="https://www.youtube.com/watch?v=..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Type</label>
                  <select 
                    value={uploadData.type}
                    onChange={e => setUploadData({...uploadData, type: e.target.value as any})}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-accent transition-colors"
                  >
                    <option value="song">Song</option>
                    <option value="video">Video</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Genre</label>
                  <select 
                    value={uploadData.genre}
                    onChange={e => setUploadData({...uploadData, genre: e.target.value})}
                    className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-accent transition-colors"
                  >
                    <option value="Pop">Pop</option>
                    <option value="Hip-Hop">Hip-Hop / Rap</option>
                    <option value="Electronic">Electronic / Bass</option>
                    <option value="Lo-Fi">Lo-Fi</option>
                    <option value="Soul">Soul / R&B</option>
                    <option value="Alt">Alternative</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Thumbnail URL</label>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-gray-500">Design Type:</span>
                    <select 
                      value={canvaDesignType}
                      onChange={(e) => setCanvaDesignType(e.target.value)}
                      className="bg-black/20 text-[10px] font-bold py-1 px-2 rounded-lg border border-white/10 focus:outline-none"
                    >
                      {CANVA_DESIGN_TYPES.map(t => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input 
                    type="url" 
                    value={uploadData.thumbnail}
                    onChange={e => setUploadData({...uploadData, thumbnail: e.target.value})}
                    className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-accent transition-colors"
                    placeholder="Optional image link"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      if (!(window as any).Canva) {
                        alert("Canva SDK not loaded yet. Please try again in a moment.");
                        return;
                      }
                      try {
                        const api = await (window as any).Canva.DesignButton.initialize({
                          apiKey: import.meta.env.VITE_CANVA_CLIENT_ID || 'DAXAfBNYHaWC72FM2w6Jvh84R96RfMYP',
                        });
                        api.createDesign({
                          design: {
                            type: canvaDesignType as any,
                          },
                          onDesignPublish: (opts: any) => {
                            setUploadData(prev => ({ ...prev, thumbnail: opts.exportUrl }));
                          },
                        });
                      } catch (err) {
                        console.error("Canva Error:", err);
                      }
                    }}
                    className="sm:px-6 py-3 bg-accent text-black rounded-xl text-xs font-black shadow-xl hover:scale-105 transition-all flex items-center justify-center gap-2"
                  >
                    <Sparkles className="w-4 h-4" /> Design in Canva
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3 p-4 bg-white/5 rounded-2xl border border-white/5">
                <input 
                  type="checkbox" 
                  id="explicit"
                  checked={uploadData.isExplicit}
                  onChange={e => setUploadData({...uploadData, isExplicit: e.target.checked})}
                  className="w-5 h-5 accent-accent"
                />
                <label htmlFor="explicit" className="text-sm font-bold text-gray-300 cursor-pointer">Contain Explicit Content (18+)</label>
              </div>

              {!profile?.creatorJoinFeePaid && (
                <div className="p-4 bg-accent/10 border border-accent/20 rounded-2xl flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-accent flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-accent font-medium">
                    You are on the free tier. You have {1 - (profile?.uploadCount || 0)} free uploads remaining.
                  </p>
                </div>
              )}

              <button 
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-accent text-black font-black rounded-full hover:scale-105 transition-all shadow-xl neon-glow disabled:opacity-50 disabled:hover:scale-100"
              >
                {loading ? <Loader2 className="w-6 h-6 animate-spin mx-auto" /> : 'Confirm Upload'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
