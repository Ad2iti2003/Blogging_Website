import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Search,
  Clock,
  Flame,
  TrendingUp,
  BookOpen,
  MessageSquareText,
  HelpCircle,
  PenSquare,
  Users,
  Plus,
  Compass,
  Sparkles,
  CircleHelp,
} from 'lucide-react';
import { api } from '../lib/api';
import { Community, Post } from '../lib/types';
import { useAuth } from '../components/AuthContext';
import PostCard from '../components/PostCard';

type FeedTab = 'all' | 'article' | 'discussion' | 'question';
type SortMode = 'hot' | 'newest' | 'top' | 'unanswered';

export default function HomePage() {
  const { slug: communitySlug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const initialType = (searchParams.get('type') as FeedTab) || 'all';
  const [tab, setTab] = useState<FeedTab>(
    ['all', 'article', 'discussion', 'question'].includes(initialType) ? initialType : 'all'
  );
  const [sort, setSort] = useState<SortMode>('hot');
  const [joinedOnly, setJoinedOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');

  const [posts, setPosts] = useState<Post[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [activeCommunity, setActiveCommunity] = useState<Community | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const t = searchParams.get('type') as FeedTab | null;
    if (t && ['all', 'article', 'discussion', 'question'].includes(t)) {
      setTab(t);
    } else if (!t) {
      setTab('all');
    }
  }, [searchParams]);

  useEffect(() => {
    api.getCommunities().then((res) => setCommunities(res.communities || [])).catch(() => {});
  }, [user]);

  useEffect(() => {
    if (!communitySlug) {
      setActiveCommunity(null);
      return;
    }
    api.getCommunity(communitySlug).then((res) => setActiveCommunity(res.community)).catch(() => setActiveCommunity(null));
  }, [communitySlug, user]);

  useEffect(() => {
    setLoading(true);
    api
      .getPosts({
        type: tab,
        sort,
        community: communitySlug || undefined,
        joinedOnly: !communitySlug && joinedOnly && Boolean(user),
        search: query,
      })
      .then((res) => setPosts(res.posts || []))
      .finally(() => setLoading(false));
  }, [tab, sort, communitySlug, joinedOnly, user, query]);

  const handleTabChange = (next: FeedTab) => {
    setTab(next);
    if (sort === 'unanswered' && next !== 'question') setSort('hot');
    if (!communitySlug) {
      if (next === 'all') setSearchParams({});
      else setSearchParams({ type: next });
    }
  };

  const handleVote = async (postId: string, value: 1 | -1) => {
    if (!user) {
      navigate('/login');
      return;
    }
    const res = await api.votePost(postId, value);
    setPosts((prev) =>
      prev.map((p) => (p._id === postId ? { ...p, ...res } : p))
    );
  };

  const handleJoinToggle = async (slug: string) => {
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
    if (activeCommunity && activeCommunity.slug === slug) {
      setActiveCommunity((prev) =>
        prev ? { ...prev, isMember: res.isMember, membersCount: res.membersCount } : prev
      );
    }
  };

  const tabs: { id: FeedTab; label: string; icon: React.ReactNode }[] = [
    { id: 'all', label: 'All Feed', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'article', label: 'Articles', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'discussion', label: 'Discussions', icon: <MessageSquareText className="w-3.5 h-3.5" /> },
    { id: 'question', label: 'Q&A', icon: <HelpCircle className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7">
      {/* Community Header Banner OR Main Hero */}
      {activeCommunity ? (
        <div
          className="mb-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 overflow-hidden"
        >
          <div className="h-3" style={{ backgroundColor: activeCommunity.accentColor }} />
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span
                  className="w-9 h-9 rounded-xl text-white font-bold flex items-center justify-center text-sm"
                  style={{ backgroundColor: activeCommunity.accentColor }}
                >
                  c/
                </span>
                <div>
                  <h1 className="font-serif text-2xl sm:text-3xl font-bold leading-none">
                    c/{activeCommunity.slug}
                  </h1>
                  <p className="text-xs text-stone-500 mt-1">{activeCommunity.name}</p>
                </div>
              </div>
              <p className="text-sm text-stone-600 dark:text-stone-400 max-w-2xl pt-1">
                {activeCommunity.description || 'Community discussions, articles, and Q&A.'}
              </p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 pt-1">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Users className="w-3.5 h-3.5" /> {activeCommunity.membersCount} members
                </span>
                <span>·</span>
                <span>{activeCommunity.articlesCount ?? 0} articles</span>
                <span>·</span>
                <span>{activeCommunity.discussionsCount ?? 0} discussions</span>
                <span>·</span>
                <span>{activeCommunity.questionsCount ?? 0} questions</span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => handleJoinToggle(activeCommunity.slug)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition ${
                  activeCommunity.isMember
                    ? 'border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800'
                    : 'bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 hover:opacity-90'
                }`}
              >
                {activeCommunity.isMember ? 'Joined ✓' : '+ Join community'}
              </button>
              <Link
                to={`/write?community=${activeCommunity.slug}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
              >
                <PenSquare className="w-3.5 h-3.5" /> Post here
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="pb-6 mb-6 border-b border-stone-200 dark:border-stone-800 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-700 dark:text-teal-400 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" /> Medium · Reddit · Quora — Unified
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight leading-[1.1]">
              Write deep stories, spark discussions, and answer questions.
            </h1>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setQuery(search.trim());
            }}
            className="relative w-full lg:w-80 shrink-0"
          >
            <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                if (!e.target.value.trim()) setQuery('');
              }}
              placeholder="Search articles, threads, Q&A..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Main Feed Column */}
        <div className="lg:col-span-8 space-y-5">
          {/* Feed controls bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {tabs.map((t) => (
                <button
                  key={t.id}
                  onClick={() => handleTabChange(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition border ${
                    tab === t.id
                      ? 'bg-stone-900 text-white border-stone-900 dark:bg-stone-100 dark:text-stone-900'
                      : 'bg-white dark:bg-stone-900 text-stone-600 dark:text-stone-300 border-stone-200 dark:border-stone-700 hover:border-stone-400'
                  }`}
                >
                  {t.icon} {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!communitySlug && user && (
                <button
                  onClick={() => setJoinedOnly((v) => !v)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition ${
                    joinedOnly
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:border-stone-500'
                  }`}
                >
                  My Communities
                </button>
              )}
              <div className="inline-flex rounded-full border border-stone-300 dark:border-stone-700 p-0.5 text-xs font-semibold bg-white dark:bg-stone-900">
                <button
                  onClick={() => setSort('hot')}
                  className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1 ${
                    sort === 'hot' ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900' : 'text-stone-600 dark:text-stone-300'
                  }`}
                >
                  <Flame className="w-3 h-3" /> Hot
                </button>
                <button
                  onClick={() => setSort('newest')}
                  className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1 ${
                    sort === 'newest' ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900' : 'text-stone-600 dark:text-stone-300'
                  }`}
                >
                  <Clock className="w-3 h-3" /> New
                </button>
                <button
                  onClick={() => setSort('top')}
                  className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1 ${
                    sort === 'top' ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900' : 'text-stone-600 dark:text-stone-300'
                  }`}
                >
                  <TrendingUp className="w-3 h-3" /> Top
                </button>
                {tab === 'question' && (
                  <button
                    onClick={() => setSort('unanswered')}
                    className={`px-2.5 py-1 rounded-full inline-flex items-center gap-1 ${
                      sort === 'unanswered' ? 'bg-indigo-700 text-white' : 'text-stone-600 dark:text-stone-300'
                    }`}
                  >
                    <CircleHelp className="w-3 h-3" /> Unanswered
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Posts list */}
          {loading ? (
            <div className="space-y-4 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-36 rounded-2xl bg-stone-200/80 dark:bg-stone-800/70" />
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="py-16 px-6 text-center rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 bg-white/60 dark:bg-stone-900/40">
              <p className="font-serif text-xl font-bold mb-1">Nothing here yet</p>
              <p className="text-sm text-stone-500 mb-5">
                {joinedOnly
                  ? 'Join a few communities or switch off "My Communities" to explore everything.'
                  : 'Be the first to share an article, start a discussion, or ask a question.'}
              </p>
              <Link
                to={`/write${tab !== 'all' ? `?type=${tab}` : ''}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-teal-700 text-white text-xs font-bold"
              >
                <PenSquare className="w-3.5 h-3.5" /> Create post
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {posts.map((post) => (
                <PostCard key={post._id} post={post} onVote={handleVote} />
              ))}
            </div>
          )}
        </div>

        {/* Right Sidebar */}
        <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
          {/* Quick create card */}
          <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5 space-y-3">
            <h2 className="font-serif text-lg font-bold">Contribute to InkWell</h2>
            <p className="text-xs text-stone-500 leading-relaxed">
              Publish long-form essays, debate ideas in communities, or ask the community for answers.
            </p>
            <div className="grid grid-cols-1 gap-2 pt-1">
              <Link
                to="/write?type=article"
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 border border-teal-200/70 dark:border-teal-800/60 text-xs font-bold hover:opacity-90 transition"
              >
                <BookOpen className="w-4 h-4" /> Write an Article
              </Link>
              <Link
                to="/write?type=discussion"
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60 text-xs font-bold hover:opacity-90 transition"
              >
                <MessageSquareText className="w-4 h-4" /> Start a Discussion
              </Link>
              <Link
                to="/write?type=question"
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60 text-xs font-bold hover:opacity-90 transition"
              >
                <HelpCircle className="w-4 h-4" /> Ask a Question
              </Link>
            </div>
          </div>

          {/* Communities directory snippet */}
          <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-serif text-lg font-bold flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-teal-700" /> Communities
              </h2>
              <Link
                to="/communities"
                className="text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
              >
                See all
              </Link>
            </div>
            <div className="space-y-2.5">
              {communities.slice(0, 6).map((c) => (
                <div
                  key={c._id}
                  className="flex items-center justify-between gap-2 py-1"
                >
                  <Link to={`/c/${c.slug}`} className="flex items-center gap-2.5 min-w-0 group">
                    <span
                      className="w-7 h-7 rounded-lg text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                      style={{ backgroundColor: c.accentColor }}
                    >
                      c/
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate group-hover:text-teal-700 dark:group-hover:text-teal-400">
                        c/{c.slug}
                      </div>
                      <div className="text-[10px] text-stone-500">
                        {c.membersCount} members · {c.postsCount ?? 0} posts
                      </div>
                    </div>
                  </Link>
                  <button
                    onClick={() => handleJoinToggle(c.slug)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 transition ${
                      c.isMember
                        ? 'bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300'
                        : 'border border-stone-300 dark:border-stone-700 hover:bg-stone-900 hover:text-white dark:hover:bg-stone-100 dark:hover:text-stone-900'
                    }`}
                  >
                    {c.isMember ? 'Joined' : 'Join'}
                  </button>
                </div>
              ))}
            </div>
            <Link
              to="/communities?create=true"
              className="mt-4 w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-dashed border-stone-300 dark:border-stone-700 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:border-teal-600 hover:text-teal-700 transition"
            >
              <Plus className="w-3.5 h-3.5" /> Create a community
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
