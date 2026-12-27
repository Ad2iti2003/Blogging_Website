import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Feather,
  PenSquare,
  BookMarked,
  LogOut,
  Moon,
  Sun,
  HelpCircle,
  Compass,
  MessageSquareText,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { getInitials } from '../lib/api';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [dark, setDark] = useState(false);

  useEffect(() => {
    const s = localStorage.getItem('inkwell_theme') === 'dark';
    setDark(s);
    document.documentElement.classList.toggle('dark', s);
  }, []);

  const toggleTheme = () => {
    const n = !dark;
    setDark(n);
    document.documentElement.classList.toggle('dark', n);
    localStorage.setItem('inkwell_theme', n ? 'dark' : 'light');
  };

  const navLinkCls = (active: boolean) =>
    `hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
      active
        ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900'
        : 'text-stone-600 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#fcfbf8]/95 dark:bg-stone-950/95 backdrop-blur border-b border-stone-200 dark:border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-5">
          <Link to="/" className="flex items-center gap-2 group shrink-0">
            <div className="w-8 h-8 rounded-full bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 flex items-center justify-center">
              <Feather className="w-4 h-4" />
            </div>
            <div className="leading-none">
              <span className="font-serif text-2xl font-bold tracking-tight block">InkWell</span>
              <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-stone-500 hidden sm:block">
                Write · Discuss · Ask
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-1">
            <Link to="/" className={navLinkCls(location.pathname === '/' && !location.search)}>
              Feed
            </Link>
            <Link to="/communities" className={navLinkCls(location.pathname.startsWith('/communities') || location.pathname.startsWith('/c/'))}>
              <Compass className="w-3.5 h-3.5" /> Communities
            </Link>
            <Link to="/?type=discussion" className={navLinkCls(location.search.includes('type=discussion'))}>
              <MessageSquareText className="w-3.5 h-3.5" /> Discuss
            </Link>
            <Link to="/?type=question" className={navLinkCls(location.search.includes('type=question'))}>
              <HelpCircle className="w-3.5 h-3.5" /> Q&amp;A
            </Link>
          </nav>
        </div>

        <nav className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            title="Toggle theme"
            className="p-2 rounded-full text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-800"
          >
            {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <>
              <Link
                to="/write?type=question"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-indigo-200 dark:border-indigo-800/80 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-xs font-semibold"
              >
                <HelpCircle className="w-3.5 h-3.5" /> Ask
              </Link>
              <Link
                to="/write"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
              >
                <PenSquare className="w-3.5 h-3.5" /> Create
              </Link>
              <Link
                to="/my-posts"
                title="My posts & drafts"
                className="hidden lg:inline-flex items-center gap-1 p-2 rounded-full text-stone-600 dark:text-stone-300 hover:bg-stone-200/60 dark:hover:bg-stone-800"
              >
                <BookMarked className="w-4 h-4" />
              </Link>
              <Link
                to={`/u/${user.username}`}
                title={`${user.name} (@${user.username})`}
                className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 hover:ring-2 hover:ring-teal-500 transition"
                style={{ backgroundColor: user.avatarColor || '#0f766e' }}
              >
                {getInitials(user.name)}
              </Link>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                title="Sign out"
                className="p-2 rounded-full text-stone-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium hover:bg-stone-200/60 dark:hover:bg-stone-800"
              >
                Sign in
              </Link>
              <Link
                to="/login?mode=register"
                className="px-4 py-2 rounded-full bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 text-xs sm:text-sm font-semibold"
              >
                Get started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
