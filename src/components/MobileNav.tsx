import React from 'react';
import { Home, Search, Library, User, Users, Youtube, ShieldAlert } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '../lib/utils';
import { useAuth } from '../context/AuthContext';

export default function MobileNav() {
  const location = useLocation();
  const { isAdmin } = useAuth();

  const navItems = [
    { icon: Home, label: 'Home', to: '/' },
    { icon: Search, label: 'Search', to: '/search' },
    { icon: Youtube, label: 'Downloader', to: '/downloader' },
    { icon: Library, label: 'Library', to: '/library' },
    { icon: User, label: 'Profile', to: '/profile' },
  ];

  if (isAdmin) {
    navItems.push({ icon: ShieldAlert, label: 'Admin', to: '/admin' });
  }

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-black/80 backdrop-blur-xl border-t border-white/5 flex items-center justify-around px-2 z-[60] pb-safe">
      {navItems.map((item) => {
        const isActive = location.pathname === item.to;
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            className={cn(
              "flex flex-col items-center justify-center gap-1 flex-1 h-full transition-colors",
              isActive ? "text-accent" : "text-gray-500 hover:text-white"
            )}
          >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] font-bold uppercase tracking-tighter">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
