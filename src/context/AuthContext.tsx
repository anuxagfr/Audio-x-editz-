import React, { createContext, useContext, useEffect, useState } from 'react';
import { auth, db } from '../firebase';
import { onAuthStateChanged, User, signOut, updateProfile as firebaseUpdateProfile } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, getDocFromServer, updateDoc, arrayUnion, arrayRemove, serverTimestamp, collection } from 'firebase/firestore';
import { UserProfile, Track } from '../types';
import { handleFirestoreError, OperationType } from '../lib/firestore-errors';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  toggleFavorite: (trackId: string) => Promise<void>;
  logout: () => Promise<void>;
  updateAccount: (data: { displayName?: string, photoURL?: string }) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  isAdmin: false,
  toggleFavorite: async () => {},
  logout: async () => {},
  updateAccount: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const toggleFavorite = async (trackId: string) => {
    if (!user) return;
    const userDocRef = doc(db, 'users', user.uid);
    const isFavorite = profile?.favorites?.includes(trackId);
    
    try {
      await updateDoc(userDocRef, {
        favorites: isFavorite ? arrayRemove(trackId) : arrayUnion(trackId)
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out:", error);
    }
  };

  const updateAccount = async (data: { displayName?: string, photoURL?: string }) => {
    if (!user) return;
    try {
      // Update Firebase Auth profile
      await firebaseUpdateProfile(user, data);
      
      // Update Firestore profile
      const userDocRef = doc(db, 'users', user.uid);
      await updateDoc(userDocRef, data);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  // Test Connection
  useEffect(() => {
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Firebase configuration error: The client is offline.");
        }
      }
    };
    testConnection();
  }, []);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      
      // Clean up previous profile listener if it exists
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      if (currentUser) {
        const userDocRef = doc(db, 'users', currentUser.uid);
        
        // Real-time profile listener
        unsubProfile = onSnapshot(userDocRef, (docSnap) => {
          if (docSnap.exists()) {
            setProfile(docSnap.data() as UserProfile);
          } else {
            // Create profile if it doesn't exist
            const newProfile: UserProfile = {
              uid: currentUser.uid,
              email: currentUser.email || '',
              displayName: currentUser.displayName || 'User',
              photoURL: currentUser.photoURL || '',
              isPremium: false,
              favorites: []
            };
            setDoc(userDocRef, newProfile).catch(err => handleFirestoreError(err, OperationType.CREATE, `users/${currentUser.uid}`));
            
            // Create welcome notification
            const notifRef = doc(collection(db, 'notifications'));
            setDoc(notifRef, {
              id: notifRef.id,
              userId: currentUser.uid,
              title: 'Welcome to AudioX!',
              message: 'Thanks for joining the ultimate high-fidelity music experience. Explore tracks, create playlists, and enjoy the bass!',
              type: 'success',
              read: false,
              createdAt: serverTimestamp()
            }).catch(console.error);

            setProfile(newProfile);
          }
          setLoading(false);
        }, (error) => {
          // Only handle error if we are still supposed to be listening
          if (auth.currentUser) {
            handleFirestoreError(error, OperationType.GET, `users/${currentUser.uid}`);
          }
          setLoading(false);
        });
      } else {
        setProfile(null);
        setLoading(false);
      }
    });

    return () => {
      unsubscribe();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const isAdmin = user?.email === "anuraggautam4570@gmail.com";

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin, toggleFavorite, logout, updateAccount }}>
      {children}
    </AuthContext.Provider>
  );
};
