import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Edit3, Trash2, MessageCircle, PenSquare, ArrowBigUp, Award } from 'lucide-react';
import { api, formatDate } from '../lib/api';
import { Post, PostType } from '../lib/types';
import { useAuth } from '../components/AuthContext';
import { PostTypeBadge } from '../components/PostTypeBadge';

export default function MyPostsPage() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [posts, setPosts] = useState<Post[]>([]);
  const [filter, setFilter] = useState<'all' | PostType | 'draft'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) { navigate('/login'); return; }
    if (user) {
      api.getPosts({ mine: true }).then((res) => setPosts(res.posts || [])).finally(() => setLoading(false));
    }
  }, [authLoading, user, navigate]);

  const remove = async (id: string) => {
    if (!window.confirm('Delete this post permanently?')) return;
    await api.deletePost(id);
    setPosts((p) => p.filter((x) => x._id !== id));
  };

  const filtered = posts.filter((p) => {
    if (filter === 'all') return true;
    if (filter === 'draft') return p.status === 'draft';
    return (p.type || 'article') === filter;
  });

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-serif text-3xl font-bold">Your content</h1>
          <p className="text-sm text-stone-500 mt-1">
            Manage published articles, discussions, questions, and drafts.
          </p>
        </div>
        <Link
          to="/write"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-teal-700 text-white text-xs font-bold"
        >
          <PenSquare className="w-3.5 h-3.5" /> Create new
        </Link>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {(['all', 'article', 'discussion', 'question', 'draft'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize border transition ${
              filter === f
                ? 'bg-stone-900 text-white border-stone-900 dark:bg-stone-100 dark:text-stone-900'
                : 'border-stone-300 dark:border-stone-700 text-stone-600 dark:text-stone-300'
            }`}
          >
            {f === 'all' ? `All (${posts.length})` : f === 'draft' ? 'Drafts' : `${f}s`}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-stone-500">Loading...</p>
      ) : filtered.length === 0 ? (
        <div className="p-12 rounded-2xl border border-dashed border-stone-300 dark:border-stone-700 text-center">
          <p className="font-serif text-xl font-bold mb-3">Nothing in this view yet</p>
          <Link to="/write" className="px-5 py-2 rounded-full bg-stone-900 text-white text-xs font-bold">
            Create your first post
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((p) => (
            <div
              key={p._id}
              className="p-5 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <PostTypeBadge type={p.type || 'article'} />
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      p.status === 'published'
                        ? 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {p.status}
                  </span>
                  {p.community && (
                    <Link to={`/c/${p.community.slug}`} className="text-[11px] font-semibold text-stone-500 hover:underline">
                      c/{p.community.slug}
                    </Link>
                  )}
                  <span className="text-[11px] text-stone-500">{formatDate(p.createdAt)}</span>
                </div>
                <Link to={`/post/${p.slug}`} className="font-serif text-xl font-bold hover:text-teal-700 truncate block">
                  {p.title}
                </Link>
                <div className="flex items-center gap-4 text-xs text-stone-500 mt-1.5">
                  <span className="inline-flex items-center gap-1"><ArrowBigUp className="w-4 h-4" /> {p.score}</span>
                  {p.type === 'question' && (
                    <span className="inline-flex items-center gap-1"><Award className="w-3.5 h-3.5" /> {p.answersCount} answers</span>
                  )}
                  <span className="inline-flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> {p.commentsCount} comments</span>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  to={`/edit/${p._id}`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-stone-300 dark:border-stone-700 text-xs font-semibold"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </Link>
                <button
                  onClick={() => remove(p._id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-red-300 dark:border-red-800 text-red-600 text-xs font-semibold"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
