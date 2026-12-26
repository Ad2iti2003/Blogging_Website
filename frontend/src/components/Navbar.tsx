import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Feather, PenSquare, BookMarked, LogOut, Moon, Sun } from 'lucide-react';
import { useAuth } from './AuthContext';
import { getInitials } from '../lib/api';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [dark, setDark] = useState(false);
  useEffect(() => { const s = localStorage.getItem('inkwell_theme') === 'dark'; setDark(s); document.documentElement.classList.toggle('dark', s); }, []);
  const toggleTheme = () => { const n = !dark; setDark(n); document.documentElement.classList.toggle('dark', n); localStorage.setItem('inkwell_theme', n ? 'dark' : 'light'); };
  return (
    <header className="sticky top-0 z-40 bg-[#fcfbf8]/95 dark:bg-stone-950/95 backdrop-blur border-b border-stone-200 dark:border-stone-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 rounded-full bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center"><Feather className="w-4 h-4" /></div>
          <span className="font-serif text-2xl font-bold tracking-tight">InkWell</span>
        </Link>
        <nav className="flex items-center gap-2 sm:gap-3">
          <button onClick={toggleTheme} className="p-2 rounded-full text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-800">{dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}</button>
          {user ? (
            <>
              <Link to="/write" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-teal-700 hover:bg-teal-800 text-white text-xs sm:text-sm font-semibold"><PenSquare className="w-4 h-4" /> Write</Link>
              <Link to="/my-posts" className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-stone-700 dark:text-stone-200 hover:bg-stone-200/60 dark:hover:bg-stone-800 text-sm font-medium"><BookMarked className="w-4 h-4" /> My Posts</Link>
              <div title={`${user.name} (@${user.username})`} className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0" style={{ backgroundColor: user.avatarColor || '#0f766e' }}>{getInitials(user.name)}</div>
              <button onClick={() => { logout(); navigate('/'); }} title="Sign out" className="p-2 rounded-full text-stone-500 hover:text-red-600 hover:bg-red-50"><LogOut className="w-4 h-4" /></button>
            </>
          ) : (
            <>
              <Link to="/login" className="px-3.5 py-2 rounded-full text-sm font-medium hover:bg-stone-200/60 dark:hover:bg-stone-800">Sign in</Link>
              <Link to="/login?mode=register" className="px-4 py-2 rounded-full bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-sm font-semibold">Get started</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
