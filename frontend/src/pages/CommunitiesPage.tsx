import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Compass, Users, FileText, Plus, X } from 'lucide-react';
import { api } from '../lib/api';
import { ACCENT_COLORS, Community } from '../lib/types';
import { useAuth } from '../components/AuthContext';

export default function CommunitiesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(params.get('create') === 'true');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [accentColor, setAccentColor] = useState(ACCENT_COLORS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .getCommunities()
      .then((res) => setCommunities(res.communities || []))
      .finally(() => setLoading(false));
  }, [user]);

  const toggleJoin = async (slug: string) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const res = await api.toggleJoinCommunity(slug);
    setCommunities((prev) =>
      prev.map((c) =>
        c.slug === slug ? { ...c, isMember: res.isMember, membersCount: res.membersCount } : c
      )
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    if (name.trim().length < 2) {
      setError('Please enter a community name (at least 2 characters).');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await api.createCommunity({ name: name.trim(), description: description.trim(), accentColor });
      setCommunities((prev) => [res.community, ...prev]);
      setName('');
      setDescription('');
      setShowCreate(false);
      navigate(`/c/${res.community.slug}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 mb-7 border-b border-stone-200 dark:border-stone-800">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700 dark:text-teal-400 mb-1.5 flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" /> Reddit-style Hubs
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold">Explore Communities</h1>
          <p className="text-sm text-stone-500 mt-1">
            Join topics you care about to personalize your feed with articles, discussions, and Q&amp;A.
          </p>
        </div>
        <button
          onClick={() => (user ? setShowCreate((v) => !v) : navigate('/login'))}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
        >
          {showCreate ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          {showCreate ? 'Cancel' : 'Create community'}
        </button>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="mb-8 p-6 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 space-y-4"
        >
          <h2 className="font-serif text-xl font-bold">Start a new community</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-stone-600 dark:text-stone-300">
                Community Name
              </label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., System Design"
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1.5 text-stone-600 dark:text-stone-300">
                Accent Color
              </label>
              <div className="flex items-center gap-2 pt-1.5">
                {ACCENT_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setAccentColor(col)}
                    className={`w-7 h-7 rounded-full transition ${
                      accentColor === col ? 'ring-2 ring-offset-2 ring-stone-900 dark:ring-stone-100 scale-110' : ''
                    }`}
                    style={{ backgroundColor: col }}
                  />
                ))}
              </div>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5 text-stone-600 dark:text-stone-300">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What articles, discussions, and questions belong here?"
              className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
            />
          </div>
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {error}
            </div>
          )}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 rounded-full bg-teal-700 text-white text-xs font-bold"
            >
              {busy ? 'Creating...' : 'Create & open community'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-stone-200 dark:bg-stone-800" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {communities.map((c) => (
            <div
              key={c._id}
              className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 overflow-hidden flex flex-col"
            >
              <div className="h-2" style={{ backgroundColor: c.accentColor }} />
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <Link to={`/c/${c.slug}`} className="flex items-center gap-2.5 group min-w-0">
                    <span
                      className="w-9 h-9 rounded-xl text-white text-xs font-bold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: c.accentColor }}
                    >
                      c/
                    </span>
                    <div className="min-w-0">
                      <h3 className="font-serif text-lg font-bold truncate group-hover:text-teal-700 dark:group-hover:text-teal-400">
                        c/{c.slug}
                      </h3>
                      <p className="text-[11px] text-stone-500">{c.name}</p>
                    </div>
                  </Link>
                  <button
                    onClick={() => toggleJoin(c.slug)}
                    className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 transition ${
                      c.isMember
                        ? 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                        : 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:opacity-90'
                    }`}
                  >
                    {c.isMember ? 'Joined' : 'Join'}
                  </button>
                </div>
                <p className="text-xs text-stone-600 dark:text-stone-400 line-clamp-2 flex-1 mt-1">
                  {c.description || 'Community hub for sharing stories, discussions, and answers.'}
                </p>
                <div className="flex items-center justify-between text-[11px] text-stone-500 pt-4 mt-4 border-t border-stone-100 dark:border-stone-800">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> {c.membersCount} members
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" /> {c.postsCount ?? 0} posts
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
