import React, { useState } from 'react';
import { Home, Search, Library, PlusCircle, Heart, Download, Crown, User, Music, Plus, Users, LayoutDashboard, Settings as SettingsIcon, Youtube, ShieldAlert } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '../lib/utils';
import { Logo } from './Logo';
import { usePlaylists } from '../context/PlaylistContext';
import { useAuth } from '../context/AuthContext';

const SidebarItem = ({ icon: Icon, label, to, active }: { icon: any, label: string, to: string, active?: boolean }) => (
  <Link
    to={to}
    className={cn(
      "flex items-center gap-4 px-4 py-3 text-sm font-medium transition-colors rounded-lg group",
      active ? "text-white bg-white/10" : "text-gray-400 hover:text-white hover:bg-white/5"
    )}
  >
    <Icon className={cn("w-5 h-5", active ? "text-accent" : "group-hover:text-white")} />
    {label}
  </Link>
);

export default function Sidebar() {
  const location = useLocation();
  const { playlists, createPlaylist } = usePlaylists();
  const { user, profile, isAdmin } = useAuth();
  const [isCreating, setIsCreating] = useState(false);

  const handleCreatePlaylist = async () => {
    if (!user) return;
    setIsCreating(true);
    try {
      const name = `My Playlist #${playlists.length + 1}`;
      await createPlaylist(name);
    } catch (error) {
      console.error("Error creating playlist:", error);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <aside className="hidden md:flex w-64 h-full bg-black flex-col border-r border-white/5">
      <div className="p-6">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-10 h-10 flex items-center justify-center">
            <Logo className="w-8 h-8" />
          </div>
          <span className="text-xl font-bold tracking-tighter group-hover:text-accent transition-colors">
            AudioX<span className="text-accent">Editz</span>
          </span>
        </Link>
      </div>

      <nav className="flex-1 px-3 space-y-1 overflow-y-auto spotify-scrollbar">
        <SidebarItem icon={Home} label="Home" to="/" active={location.pathname === '/'} />
        <SidebarItem icon={Search} label="Search" to="/search" active={location.pathname === '/search'} />
        <SidebarItem icon={Users} label="Communities" to="/communities" active={location.pathname === '/communities'} />
        <SidebarItem icon={Youtube} label="YT Downloader" to="/downloader" active={location.pathname === '/downloader'} />
        <SidebarItem icon={LayoutDashboard} label="Creator Dashboard" to="/creator" active={location.pathname === '/creator'} />
        <SidebarItem icon={Library} label="Your Library" to="/library" active={location.pathname === '/library'} />
        <SidebarItem icon={Music} label="All Songs" to="/library?tab=all" active={location.pathname === '/library' && location.search === '?tab=all'} />
        <SidebarItem icon={User} label="Profile" to="/profile" active={location.pathname === '/profile'} />
        {isAdmin && (
          <SidebarItem icon={ShieldAlert} label="Admin Panel" to="/admin" active={location.pathname === '/admin'} />
        )}
        <SidebarItem icon={SettingsIcon} label="Settings" to="/settings" active={location.pathname === '/settings'} />

        <div className="mt-8 mb-4 px-4 text-xs font-bold text-gray-500 uppercase tracking-widest flex items-center justify-between">
          <span>Playlists</span>
          <button 
            onClick={handleCreatePlaylist}
            disabled={isCreating}
            className="p-1 hover:bg-white/10 rounded-full transition-colors text-gray-400 hover:text-white"
            title="Create Playlist"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
        
        <div className="space-y-1 max-h-48 overflow-y-auto spotify-scrollbar pr-1">
          {playlists.map(playlist => (
            <Link
              key={playlist.id}
              to={`/playlist/${playlist.id}`}
              className={cn(
                "flex items-center gap-3 px-4 py-2 text-sm font-medium transition-colors rounded-lg group",
                location.pathname === `/playlist/${playlist.id}` ? "text-white bg-white/10" : "text-gray-400 hover:text-white hover:bg-white/5"
              )}
            >
              <Music className="w-4 h-4 text-accent/60 group-hover:text-accent" />
              <span className="truncate">{playlist.name}</span>
            </Link>
          ))}
          {playlists.length === 0 && (
            <p className="px-4 py-2 text-xs text-gray-500 italic">No playlists yet</p>
          )}
        </div>

        <div className="mt-8 mb-4 px-4 text-xs font-bold text-gray-500 uppercase tracking-widest">
          Quick Access
        </div>
        <SidebarItem icon={Heart} label="Liked Songs" to="/library?tab=liked" />
        <SidebarItem icon={Download} label="Downloads" to="/downloads" active={location.pathname === '/downloads'} />
        
        <div className="mt-8 mb-4 px-4 text-xs font-bold text-gray-500 uppercase tracking-widest">
          Categories
        </div>
        <Link to="/category/audioxeditz" className="block px-4 py-2 text-sm text-accent font-bold hover:text-white transition-colors">AudioXEditz Originals</Link>
        <Link to="/category/bass-boosted" className="block px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors">Bass Boosted</Link>
        <Link to="/category/lo-fi" className="block px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors">Lo-Fi</Link>
        <Link to="/category/slowed-reverb" className="block px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors">Slowed & Reverb</Link>
        <Link to="/category/8d-audio" className="block px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors">8D Audio</Link>
      </nav>
    </aside>
  );
}
