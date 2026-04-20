import React, { useState } from 'react';
import { Home, Search, Library, PlusCircle, Heart, Crown, User, Music, Plus, Users, LayoutDashboard, Settings as SettingsIcon, Youtube, ShieldAlert, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '../lib/utils';
import { Logo } from './Logo';
import { usePlaylists } from '../context/PlaylistContext';
import { useAuth } from '../context/AuthContext';

const SidebarItem = ({ icon: Icon, label, to, active, isCollapsed }: { icon: any, label: string, to: string, active?: boolean, isCollapsed: boolean }) => (
  <Link
    to={to}
    className={cn(
      "flex items-center gap-4 px-4 py-3 text-sm font-medium transition-all duration-300 rounded-lg group whitespace-nowrap overflow-hidden",
      active ? "text-white bg-white/10" : "text-gray-400 hover:text-white hover:bg-white/5",
      isCollapsed ? "justify-center px-0" : ""
    )}
    title={isCollapsed ? label : undefined}
  >
    <Icon className={cn("w-5 h-5 flex-shrink-0", active ? "text-accent" : "group-hover:text-white")} />
    {!isCollapsed && <span className="truncate">{label}</span>}
  </Link>
);

export default function Sidebar() {
  const location = useLocation();
  const { playlists, createPlaylist } = usePlaylists();
  const { user, profile, isAdmin } = useAuth();
  const [isCreating, setIsCreating] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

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
    <aside className={cn(
      "hidden md:flex h-full bg-black flex-col border-r border-white/5 transition-all duration-300 relative",
      isCollapsed ? "w-20" : "w-64"
    )}>
      <div className={cn("p-6 flex items-center transition-all duration-300", isCollapsed ? "justify-center px-4" : "gap-2")}>
        <Link to="/" className="flex items-center gap-2 group w-full justify-center">
          <div className="w-10 h-10 flex items-center justify-center flex-shrink-0">
            <Logo className="w-8 h-8" />
          </div>
          {!isCollapsed && (
            <span className="text-xl font-bold tracking-tighter group-hover:text-accent transition-colors truncate">
              Audio<span className="text-accent">X</span>
            </span>
          )}
        </Link>
      </div>

      <nav className="flex-1 px-3 space-y-1 overflow-y-auto spotify-scrollbar pb-20">
        <SidebarItem icon={Home} label="Home" to="/" active={location.pathname === '/'} isCollapsed={isCollapsed} />
        <SidebarItem icon={Search} label="Search" to="/search" active={location.pathname === '/search'} isCollapsed={isCollapsed} />
        <SidebarItem icon={Users} label="Communities" to="/communities" active={location.pathname === '/communities'} isCollapsed={isCollapsed} />
        <SidebarItem icon={LayoutDashboard} label="Creator Dashboard" to="/creator" active={location.pathname === '/creator'} isCollapsed={isCollapsed} />
        <SidebarItem icon={Library} label="Your Library" to="/library" active={location.pathname === '/library'} isCollapsed={isCollapsed} />
        <SidebarItem icon={Music} label="All Songs" to="/library?tab=all" active={location.pathname === '/library' && location.search === '?tab=all'} isCollapsed={isCollapsed} />
        <SidebarItem icon={User} label="Profile" to="/profile" active={location.pathname === '/profile'} isCollapsed={isCollapsed} />
        {isAdmin && (
          <SidebarItem icon={ShieldAlert} label="Admin Panel" to="/admin" active={location.pathname === '/admin'} isCollapsed={isCollapsed} />
        )}
        <SidebarItem icon={SettingsIcon} label="Settings" to="/settings" active={location.pathname === '/settings'} isCollapsed={isCollapsed} />

        <div className={cn("mt-8 mb-4 font-bold text-gray-500 flex items-center transition-all duration-300", isCollapsed ? "justify-center px-0 text-[10px]" : "justify-between px-4 text-xs uppercase tracking-widest")}>
          {!isCollapsed && <span>Playlists</span>}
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
                "flex items-center px-4 py-2 text-sm font-medium transition-colors rounded-lg group whitespace-nowrap overflow-hidden",
                location.pathname === `/playlist/${playlist.id}` ? "text-white bg-white/10" : "text-gray-400 hover:text-white hover:bg-white/5",
                isCollapsed ? "justify-center gap-0 px-0" : "gap-3"
              )}
              title={isCollapsed ? playlist.name : undefined}
            >
              <Music className="w-4 h-4 text-accent/60 group-hover:text-accent flex-shrink-0" />
              {!isCollapsed && <span className="truncate">{playlist.name}</span>}
            </Link>
          ))}
          {!isCollapsed && playlists.length === 0 && (
            <p className="px-4 py-2 text-xs text-gray-500 italic">No playlists yet</p>
          )}
        </div>

        <div className={cn("mt-8 mb-4 font-bold text-gray-500 transition-all duration-300", isCollapsed ? "text-center text-[10px] px-0" : "px-4 text-xs uppercase tracking-widest")}>
          {!isCollapsed ? "Quick Access" : "..."}
        </div>
        <SidebarItem icon={Heart} label="Liked Songs" to="/library?tab=liked" isCollapsed={isCollapsed} />
      </nav>

      {/* Collapse Toggle */}
      <div className="absolute bottom-4 w-full flex justify-center px-4">
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className={cn(
            "p-2 rounded-full border border-white/10 bg-black hover:bg-white/10 transition-all text-gray-400 hover:text-white flex items-center justify-center",
            isCollapsed ? "" : "w-full gap-2"
          )}
        >
          {isCollapsed ? <PanelLeftOpen className="w-5 h-5" /> : <><PanelLeftClose className="w-5 h-5" /><span className="text-sm font-medium">Collapse</span></>}
        </button>
      </div>
    </aside>
  );
}
