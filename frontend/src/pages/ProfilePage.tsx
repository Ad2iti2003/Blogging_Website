import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Award, CheckCircle2, Flame, BookOpen, MessageSquareText, HelpCircle, Users } from 'lucide-react';
import { api, formatDate, getInitials } from '../lib/api';
import { Answer, Post, UserProfile } from '../lib/types';
import { useAuth } from '../components/AuthContext';
import PostCard from '../components/PostCard';

export default function ProfilePage() {
  const { username } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [tab, setTab] = useState<'posts' | 'answers'>('posts');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!username) return;
    setLoading(true);
    api
      .getProfile(username)
      .then((res) => {
        setProfile(res.profile);
        setPosts(res.posts || []);
        setAnswers(res.answers || []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [username]);

  const handleVote = async (postId: string, value: 1 | -1) => {
    if (!user) { navigate('/login'); return; }
    const res = await api.votePost(postId, value);
    setPosts((prev) => prev.map((p) => (p._id === postId ? { ...p, ...res } : p)));
  };

  if (loading) return <div className="max-w-4xl mx-auto px-4 py-16 text-center text-stone-500">Loading profile...</div>;
  if (error || !profile) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-3">
        <p className="font-serif text-2xl font-bold">{error || 'User not found'}</p>
        <Link to="/" className="text-sm text-teal-700 hover:underline">← Back to feed</Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      {/* Header card */}
      <div className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-6 mb-7">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div
            className="w-20 h-20 rounded-full text-white text-2xl font-bold flex items-center justify-center shrink-0"
            style={{ backgroundColor: profile.avatarColor || '#0f766e' }}
          >
            {getInitials(profile.name)}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-serif text-3xl font-bold">{profile.name}</h1>
            <p className="text-xs text-stone-500">@{profile.username}</p>
            <p className="text-sm text-stone-600 dark:text-stone-400 mt-2 max-w-2xl">
              {profile.bio}
            </p>
          </div>
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 px-5 py-3 text-center shrink-0">
            <div className="flex items-center justify-center gap-1 text-2xl font-bold text-amber-700 dark:text-amber-300">
              <Flame className="w-5 h-5" /> {profile.karma}
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-amber-800/80 dark:text-amber-400">
              Karma Score
            </div>
          </div>
        </div>

        {/* Stats strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-6 pt-5 border-t border-stone-100 dark:border-stone-800 text-center">
          <div>
            <div className="text-lg font-bold flex items-center justify-center gap-1">
              <BookOpen className="w-4 h-4 text-teal-700" /> {profile.counts.articles}
            </div>
            <div className="text-[11px] text-stone-500">Articles</div>
          </div>
          <div>
            <div className="text-lg font-bold flex items-center justify-center gap-1">
              <MessageSquareText className="w-4 h-4 text-amber-700" /> {profile.counts.discussions}
            </div>
            <div className="text-[11px] text-stone-500">Discussions</div>
          </div>
          <div>
            <div className="text-lg font-bold flex items-center justify-center gap-1">
              <HelpCircle className="w-4 h-4 text-indigo-700" /> {profile.counts.questions}
            </div>
            <div className="text-[11px] text-stone-500">Questions</div>
          </div>
          <div>
            <div className="text-lg font-bold flex items-center justify-center gap-1">
              <Award className="w-4 h-4 text-emerald-700" /> {profile.counts.answers}
            </div>
            <div className="text-[11px] text-stone-500">Answers ({profile.counts.acceptedAnswers} best)</div>
          </div>
          <div>
            <div className="text-lg font-bold flex items-center justify-center gap-1">
              <Users className="w-4 h-4 text-stone-500" /> {profile.counts.communities}
            </div>
            <div className="text-[11px] text-stone-500">Communities</div>
          </div>
        </div>

        {profile.communities.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-stone-100 dark:border-stone-800">
            <span className="text-[11px] font-semibold text-stone-500 mr-1">Joined:</span>
            {profile.communities.map((c) => (
              <Link
                key={c._id}
                to={`/c/${c.slug}`}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-[11px] font-semibold hover:underline"
              >
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: c.accentColor }} />
                c/{c.slug}
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 mb-5">
        <button
          onClick={() => setTab('posts')}
          className={`px-4 py-1.5 rounded-full text-xs font-bold border transition ${
            tab === 'posts'
              ? 'bg-stone-900 text-white border-stone-900 dark:bg-stone-100 dark:text-stone-900'
              : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300'
          }`}
        >
          Posts ({posts.length})
        </button>
        <button
          onClick={() => setTab('answers')}
          className={`px-4 py-1.5 rounded-full text-xs font-bold border transition ${
            tab === 'answers'
              ? 'bg-stone-900 text-white border-stone-900 dark:bg-stone-100 dark:text-stone-900'
              : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300'
          }`}
        >
          Answers ({answers.length})
        </button>
      </div>

      {tab === 'posts' ? (
        posts.length === 0 ? (
          <div className="p-12 text-center rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 text-sm text-stone-500">
            No published posts yet.
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((p) => (
              <PostCard key={p._id} post={p} onVote={handleVote} />
            ))}
          </div>
        )
      ) : answers.length === 0 ? (
        <div className="p-12 text-center rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 text-sm text-stone-500">
          No answers submitted yet.
        </div>
      ) : (
        <div className="space-y-4">
          {answers.map((a) => {
            const q = typeof a.question === 'object' ? a.question : null;
            return (
              <div
                key={a._id}
                className="rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  {q && (
                    <Link
                      to={`/post/${q.slug}#answers`}
                      className="font-serif text-lg font-bold hover:text-indigo-700 dark:hover:text-indigo-400"
                    >
                      {q.title}
                    </Link>
                  )}
                  {a.isAccepted && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">
                      <CheckCircle2 className="w-3 h-3" /> Best Answer
                    </span>
                  )}
                </div>
                <p className="text-sm text-stone-600 dark:text-stone-400 line-clamp-3 whitespace-pre-line">
                  {a.content}
                </p>
                <div className="flex items-center gap-3 text-[11px] text-stone-500 mt-3 pt-2 border-t border-stone-100 dark:border-stone-800">
                  <span className="font-bold text-stone-700 dark:text-stone-300">{a.score} votes</span>
                  <span>·</span>
                  <span>{formatDate(a.createdAt)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
