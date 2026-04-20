export interface Track {
  id: string;
  title: string;
  artist: string;
  artistId?: string;
  thumbnail: string;
  duration?: string;
  category?: string;
  youtubeId: string;
  isPremium?: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  isPremium: boolean;
  isCreator?: boolean;
  creatorJoinFeePaid?: boolean;
  uploadCount?: number;
  favorites: string[]; // Track IDs
  recentlyPlayed?: Track[];
}

export interface UserUpload {
  id: string;
  creatorId: string;
  channelId?: string;
  title: string;
  artist: string;
  thumbnail: string;
  url: string;
  type: 'song' | 'video';
  duration?: string;
  createdAt: any;
}

export interface CommunityChannel {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  thumbnail: string;
  banner?: string;
  subscribersCount: number;
  createdAt: any;
}

export interface Playlist {
  id: string;
  userId: string;
  name: string;
  description?: string;
  thumbnail?: string;
  trackIds: string[];
  createdAt: any;
}

export interface Artist {
  id: string;
  name: string;
  bio: string;
  thumbnail: string;
  banner?: string;
  subscribers?: string;
  viewCount?: string;
  genres?: string[];
  socials?: {
    instagram?: string;
    twitter?: string;
    website?: string;
  };
}

export interface Channel {
  id: string;
  title: string;
  description: string;
  customUrl?: string;
  publishedAt: string;
  thumbnails: {
    default: { url: string };
    medium: { url: string };
    high: { url: string };
  };
  bannerImageUrl?: string;
  statistics: {
    viewCount: string;
    subscriberCount: string;
    videoCount: string;
  };
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: any;
  link?: string;
}
