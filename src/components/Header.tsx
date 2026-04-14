import React from 'react';
import { Search, Bell, User, LogIn, LogOut, Menu, Settings, ShieldAlert } from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { signInWithPopup, signOut } from 'firebase/auth';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { Logo } from './Logo';
import { cn } from '../lib/utils';

export default function Header() {
  const { user, profile, logout, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [showUserMenu, setShowUserMenu] = React.useState(false);
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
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
        
        <div className="flex-1 max-w-xl hidden sm:block">
          <form onSubmit={handleSearch} className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 group-focus-within:text-white transition-colors" />
            <input
              type="text"
              placeholder="Search for tracks..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/5 border border-transparent focus:border-white/10 focus:bg-white/10 rounded-full py-2 pl-10 pr-4 text-sm outline-none transition-all"
            />
          </form>
        </div>
        
        <button 
          onClick={() => navigate('/search')}
          className="sm:hidden p-2 text-gray-400 hover:text-white transition-colors"
        >
          <Search className="w-5 h-5" />
        </button>
      </div>

      <div className="flex items-center gap-2 md:gap-4">
        <button 
          onClick={() => alert("Notifications coming soon!")}
          className="hidden sm:block p-2 text-gray-400 hover:text-white transition-colors"
        >
          <Bell className="w-5 h-5" />
        </button>
        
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
