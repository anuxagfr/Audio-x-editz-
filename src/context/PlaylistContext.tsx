import React, { createContext, useContext, useEffect, useState } from 'react';
import { db } from '../firebase';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  arrayUnion, 
  arrayRemove, 
  deleteDoc,
  serverTimestamp 
} from 'firebase/firestore';
import { Playlist } from '../types';
import { useAuth } from './AuthContext';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

interface PlaylistContextType {
  playlists: Playlist[];
  createPlaylist: (name: string, description?: string) => Promise<string>;
  addToPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  removeFromPlaylist: (playlistId: string, trackId: string) => Promise<void>;
  updatePlaylist: (playlistId: string, data: Partial<Playlist>) => Promise<void>;
  deletePlaylist: (playlistId: string) => Promise<void>;
  loading: boolean;
}

const PlaylistContext = createContext<PlaylistContextType>({
  playlists: [],
  createPlaylist: async () => '',
  addToPlaylist: async () => {},
  removeFromPlaylist: async () => {},
  updatePlaylist: async () => {},
  deletePlaylist: async () => {},
  loading: true,
});

export const usePlaylists = () => useContext(PlaylistContext);

export const PlaylistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setPlaylists([]);
      setLoading(false);
      return;
    }

    const q = query(
      collection(db, 'playlists'),
      where('userId', '==', user.uid)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const p: Playlist[] = [];
      snapshot.forEach((doc) => {
        p.push({ id: doc.id, ...doc.data() } as Playlist);
      });
      setPlaylists(p.sort((a, b) => b.createdAt?.seconds - a.createdAt?.seconds));
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'playlists');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const createPlaylist = async (name: string, description?: string) => {
    if (!user) throw new Error("User must be logged in to create a playlist");
    
    try {
      const docRef = await addDoc(collection(db, 'playlists'), {
        userId: user.uid,
        name,
        description: description || '',
        trackIds: [],
        createdAt: serverTimestamp(),
      });
      
      return docRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'playlists');
      return '';
    }
  };

  const addToPlaylist = async (playlistId: string, trackId: string) => {
    const docRef = doc(db, 'playlists', playlistId);
    try {
      await updateDoc(docRef, {
        trackIds: arrayUnion(trackId)
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `playlists/${playlistId}`);
    }
  };

  const removeFromPlaylist = async (playlistId: string, trackId: string) => {
    const docRef = doc(db, 'playlists', playlistId);
    try {
      await updateDoc(docRef, {
        trackIds: arrayRemove(trackId)
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `playlists/${playlistId}`);
    }
  };

  const updatePlaylist = async (playlistId: string, data: Partial<Playlist>) => {
    const docRef = doc(db, 'playlists', playlistId);
    try {
      await updateDoc(docRef, data);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `playlists/${playlistId}`);
    }
  };

  const deletePlaylist = async (playlistId: string) => {
    try {
      await deleteDoc(doc(db, 'playlists', playlistId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `playlists/${playlistId}`);
    }
  };

  return (
    <PlaylistContext.Provider value={{ 
      playlists, 
      createPlaylist, 
      addToPlaylist, 
      removeFromPlaylist, 
      updatePlaylist,
      deletePlaylist,
      loading 
    }}>
      {children}
    </PlaylistContext.Provider>
  );
};
