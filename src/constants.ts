import { Track } from './types';

export const MOCK_TRACKS: Track[] = [
  {
    id: 'demo-1',
    title: 'Starboy (Slowed + Reverb)',
    artist: 'AudioXEditz',
    thumbnail: 'https://i.ytimg.com/vi/34Na4j8AVgA/maxresdefault.jpg',
    youtubeId: '34Na4j8AVgA',
    duration: '4:30',
    category: 'Slowed & Reverb',
    isPremium: false
  },
  {
    id: 'demo-2',
    title: 'Midnight City (Slowed + Reverb)',
    artist: 'AudioXEditz',
    thumbnail: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/maxresdefault.jpg',
    youtubeId: 'dQw4w9WgXcQ',
    duration: '4:20',
    category: 'Slowed & Reverb',
    isPremium: true
  },
  {
    id: 'demo-3',
    title: 'Lo-Fi Beats for Studying',
    artist: 'Lofi Girl x AudioX',
    thumbnail: 'https://i.ytimg.com/vi/jfKfPfyJRdk/maxresdefault.jpg',
    youtubeId: 'jfKfPfyJRdk',
    duration: '3:45',
    category: 'Lo-Fi'
  },
  {
    id: 'demo-4',
    title: 'After Hours (Slowed)',
    artist: 'AudioXEditz',
    thumbnail: 'https://i.ytimg.com/vi/ygTZZI5B22c/maxresdefault.jpg',
    youtubeId: 'ygTZZI5B22c',
    duration: '6:01',
    category: 'Slowed & Reverb'
  },
  {
    id: 'demo-5',
    title: 'Blinding Lights (8D Audio)',
    artist: 'AudioXEditz',
    thumbnail: 'https://i.ytimg.com/vi/fHI8X4OXn-Q/maxresdefault.jpg',
    youtubeId: 'fHI8X4OXn-Q',
    duration: '3:22',
    category: '8D Audio'
  }
];
