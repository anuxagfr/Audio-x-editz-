import React from 'react';
import { Search, Bell, User, LogIn, LogOut, Menu, Settings, ShieldAlert } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { signInWithPopup, signOut } from 'firebase/auth';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from './Logo';
import { cn } from '../lib/utils';

export default function Header() {
  const { user, profile, logout, isAdmin } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = React.useState(false);
  const [showNotifications, setShowNotifications] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const notifRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const [searchQuery, setSearchQuery] = React.useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const handleLogin = async () => {
    try {
      googleProvider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      console.error("Login failed", error);
      if (error.code === 'auth/popup-blocked') {
        alert("Login popup was blocked by your browser. Please allow popups for this site.");
      }
    }
  };

  const handleLogout = async () => {
    try {
      setShowUserMenu(false);
      await logout();
      navigate('/');
    } catch (error) {
      console.error("Logout failed", error);
    }
  };

  return (
    <header className="h-16 flex items-center justify-between px-4 md:px-8 bg-primary/80 backdrop-blur-md sticky top-0 z-10 border-b border-white/5">
      <div className="flex items-center gap-4 flex-1">
        <Link to="/" className="md:hidden flex items-center gap-2 group">
          <Logo className="w-6 h-6" />
        </Link>
        
        <div className="flex-1 max-w-xl">
          <form onSubmit={handleSearch} className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-white transition-colors" />
            <input
              type="text"
              placeholder="Search YouTube..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-white/10 focus:border-accent focus:bg-white/10 rounded-full py-1.5 md:py-2 pl-10 pr-4 text-xs md:text-sm outline-none transition-all"
            />
          </form>
        </div>
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        {user && (
          <div className="relative" ref={notifRef}>
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 text-gray-400 hover:text-white transition-colors relative"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-accent text-black text-[10px] font-black rounded-full flex items-center justify-center border-2 border-primary">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-secondary border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-[100] animate-in fade-in slide-in-from-top-2">
                <div className="p-4 border-b border-white/5 flex items-center justify-between">
                  <h3 className="font-bold">Notifications</h3>
                  {unreadCount > 0 && (
                    <button 
                      onClick={() => markAllAsRead()}
                      className="text-[10px] font-black uppercase tracking-widest text-accent hover:underline"
                    >
                      Mark all as read
                    </button>
                  )}
                </div>
                <div className="max-h-[400px] overflow-y-auto spotify-scrollbar">
                  {notifications.length > 0 ? (
                    notifications.map((notif) => (
                      <div 
                        key={notif.id}
                        onClick={() => {
                          markAsRead(notif.id);
                          if (notif.link) navigate(notif.link);
                          setShowNotifications(false);
                        }}
                        className={cn(
                          "p-4 border-b border-white/5 hover:bg-white/5 cursor-pointer transition-colors relative",
                          !notif.read && "bg-white/[0.02]"
                        )}
                      >
                        {!notif.read && (
                          <div className="absolute left-1 top-1/2 -translate-y-1/2 w-1 h-8 bg-accent rounded-full" />
                        )}
                        <p className="text-sm font-bold text-white mb-1">{notif.title}</p>
                        <p className="text-xs text-gray-400 line-clamp-2">{notif.message}</p>
                        <p className="text-[10px] text-gray-600 mt-2 uppercase font-bold">
                          {new Date(notif.createdAt?.seconds * 1000).toLocaleDateString()}
                        </p>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center">
                      <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-3">
                        <Bell className="w-6 h-6 text-gray-500" />
                      </div>
                      <p className="text-sm text-gray-500 font-medium">No notifications yet</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
        
        {user ? (
          <div className="flex items-center gap-3 md:pl-4 md:border-l md:border-white/10">
            <div className="text-right hidden lg:block">
              <p className="text-sm font-medium text-white">{user.displayName}</p>
              <p className="text-xs text-accent font-bold uppercase tracking-widest">
                {profile?.isPremium ? 'Premium' : 'Free Account'}
              </p>
            </div>
            <div className="relative" ref={menuRef}>
              <button 
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="group focus:outline-none"
              >
                <img 
                  src={user.photoURL || ''} 
                  alt={user.displayName || ''} 
                  className={cn(
                    "w-8 h-8 md:w-10 md:h-10 rounded-full border-2 transition-all cursor-pointer",
                    showUserMenu ? "border-accent" : "border-transparent group-hover:border-accent"
                  )}
                  referrerPolicy="no-referrer"
                />
              </button>
              
              {showUserMenu && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-secondary border border-white/10 rounded-lg shadow-2xl py-1 z-[100] animate-in fade-in slide-in-from-top-2">
                  <div className="px-4 py-2 border-b border-white/5 mb-1 lg:hidden">
                    <p className="text-sm font-medium text-white truncate">{user.displayName}</p>
                    <p className="text-[10px] text-accent font-bold uppercase tracking-widest">
                      {profile?.isPremium ? 'Premium' : 'Free Account'}
                    </p>
                  </div>
                  <Link 
                    to="/profile" 
                    onClick={() => setShowUserMenu(false)}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-white/5 flex items-center gap-2 transition-colors"
                  >
                    <User className="w-4 h-4" /> Profile
                  </Link>
                  {isAdmin && (
                    <Link 
                      to="/admin" 
                      onClick={() => setShowUserMenu(false)}
                      className="w-full text-left px-4 py-2 text-sm hover:bg-white/5 flex items-center gap-2 transition-colors text-accent"
                    >
                      <ShieldAlert className="w-4 h-4" /> Admin Panel
                    </Link>
                  )}
                  <Link 
                    to="/settings" 
                    onClick={() => setShowUserMenu(false)}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-white/5 flex items-center gap-2 transition-colors"
                  >
                    <Settings className="w-4 h-4" /> Settings
                  </Link>
                  <button 
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-sm hover:bg-white/5 text-red-400 flex items-center gap-2 transition-colors"
                  >
                    <LogOut className="w-4 h-4" /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <button 
            onClick={handleLogin}
            className="flex items-center gap-2 px-4 md:px-6 py-2 bg-white text-black text-sm md:text-base font-bold rounded-full hover:bg-gray-200 transition-colors"
          >
            <LogIn className="w-4 h-4" /> <span className="hidden sm:inline">Login</span>
          </button>
        )}
      </div>
    </header>
  );
}
