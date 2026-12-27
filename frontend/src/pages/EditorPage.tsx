import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Eye, PenLine, Send, Save, BookOpen, MessageSquareText, HelpCircle } from 'lucide-react';
import { api } from '../lib/api';
import { Community, PostType } from '../lib/types';
import { useAuth } from '../components/AuthContext';
import MarkdownRenderer from '../components/MarkdownRenderer';

const COVER_PRESETS = [
  'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80',
];

const TYPE_META: Record<PostType, { label: string; desc: string; titlePlaceholder: string; bodyPlaceholder: string; cta: string; icon: React.ReactNode }> = {
  article: {
    label: 'Article',
    desc: 'Long-form story, guide, or essay (Medium-style)',
    titlePlaceholder: 'Title of your story...',
    bodyPlaceholder: 'Tell your story... (supports ## heading, **bold**, *italic*, `code`, - lists, > quotes)',
    cta: 'Publish Article',
    icon: <BookOpen className="w-4 h-4" />,
  },
  discussion: {
    label: 'Discussion',
    desc: 'Spark debate or share an opinion (Reddit-style)',
    titlePlaceholder: 'What do you want to discuss with the community?',
    bodyPlaceholder: 'Add context, your take, or a prompt to start the thread...',
    cta: 'Post Discussion',
    icon: <MessageSquareText className="w-4 h-4" />,
  },
  question: {
    label: 'Question',
    desc: 'Ask for answers & best solutions (Quora-style)',
    titlePlaceholder: 'Ask a clear, specific question...',
    bodyPlaceholder: 'Add optional details, constraints, or what you have already tried...',
    cta: 'Ask Question',
    icon: <HelpCircle className="w-4 h-4" />,
  },
};

export default function EditorPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const initialType = (searchParams.get('type') as PostType) || 'article';
  const [type, setType] = useState<PostType>(
    ['article', 'discussion', 'question'].includes(initialType) ? initialType : 'article'
  );
  const [communities, setCommunities] = useState<Community[]>([]);
  const [communitySlug, setCommunitySlug] = useState(searchParams.get('community') || 'technology');
  const [title, setTitle] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [tags, setTags] = useState('');
  const [coverImage, setCoverImage] = useState(initialType === 'article' ? COVER_PRESETS[0] : '');
  const [content, setContent] = useState('');
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && !user) navigate('/login');
  }, [authLoading, user, navigate]);

  useEffect(() => {
    api.getCommunities().then((res) => {
      const list = res.communities || [];
      setCommunities(list);
      if (!searchParams.get('community') && list.length > 0 && !id) {
        setCommunitySlug(list[0].slug);
      }
    }).catch(() => {});
  }, [id, searchParams]);

  useEffect(() => {
    if (!id) return;
    api.getPost(id).then((res) => {
      const p = res.post;
      setType(p.type || 'article');
      setTitle(p.title);
      setExcerpt(p.excerpt || '');
      setCommunitySlug(p.community?.slug || 'technology');
      setTags((p.tags || []).join(', '));
      setCoverImage(p.coverImage || '');
      setContent(p.content || '');
    });
  }, [id]);

  const handleTypeSelect = (next: PostType) => {
    setType(next);
    if (next === 'article' && !coverImage && !isEditing) setCoverImage(COVER_PRESETS[0]);
    if (next !== 'article' && COVER_PRESETS.includes(coverImage) && !isEditing) setCoverImage('');
  };

  const submit = async (status: 'published' | 'draft') => {
    if (!title.trim()) {
      setError('Please enter a title.');
      return;
    }
    if (type === 'article' && !content.trim()) {
      setError('Please write your article content.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const payload = {
        type,
        title,
        excerpt,
        community: communitySlug,
        tags,
        coverImage: type === 'article' ? coverImage : '',
        content,
        status,
      };
      const res = isEditing && id ? await api.updatePost(id, payload) : await api.createPost(payload);
      navigate(status === 'draft' ? '/my-posts' : `/post/${res.post.slug}`);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const meta = TYPE_META[type];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold">
          {isEditing ? `Edit ${meta.label.toLowerCase()}` : `Create a ${meta.label.toLowerCase()}`}
        </h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreview((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-stone-300 dark:border-stone-700 text-xs font-semibold"
          >
            {preview ? <PenLine className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {preview ? 'Editor' : 'Preview'}
          </button>
          {type === 'article' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => submit('draft')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-stone-300 dark:border-stone-700 text-xs font-semibold"
            >
              <Save className="w-3.5 h-3.5" /> Draft
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => submit('published')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-white text-xs font-bold ${
              type === 'question'
                ? 'bg-indigo-700 hover:bg-indigo-800'
                : type === 'discussion'
                  ? 'bg-amber-700 hover:bg-amber-800'
                  : 'bg-teal-700 hover:bg-teal-800'
            }`}
          >
            <Send className="w-3.5 h-3.5" /> {isEditing ? 'Update' : meta.cta}
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
        {(['article', 'discussion', 'question'] as PostType[]).map((t) => {
          const m = TYPE_META[t];
          const active = type === t;
          const activeCls =
            t === 'question'
              ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200'
              : t === 'discussion'
                ? 'border-amber-600 bg-amber-50/70 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                : 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/40 text-teal-900 dark:text-teal-200';
          return (
            <button
              key={t}
              type="button"
              onClick={() => handleTypeSelect(t)}
              className={`text-left p-3.5 rounded-2xl border transition ${
                active
                  ? activeCls
                  : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 hover:border-stone-400'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-bold mb-0.5">
                {m.icon} {m.label}
              </div>
              <p className="text-[11px] opacity-80">{m.desc}</p>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
          {error}
        </div>
      )}

      {preview ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
          {type === 'article' && coverImage && (
            <img src={coverImage} alt="cover" className="w-full h-64 object-cover rounded-xl mb-6" />
          )}
          <div className="text-xs font-bold text-stone-500 mb-2">c/{communitySlug}</div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold mb-3">{title || 'Untitled'}</h2>
          {excerpt && <p className="text-stone-500 text-lg mb-6">{excerpt}</p>}
          <MarkdownRenderer content={content || '*No details yet...*'} />
        </div>
      ) : (
        <div className="space-y-4">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={meta.titlePlaceholder}
            className="w-full bg-transparent font-serif text-2xl sm:text-4xl font-bold focus:outline-none border-b border-stone-200 dark:border-stone-800 pb-3"
          />

          {type !== 'question' && (
            <input
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder={type === 'article' ? 'Short subtitle (optional)' : 'TL;DR summary (optional)'}
              className="w-full bg-transparent text-base text-stone-600 dark:text-stone-400 focus:outline-none"
            />
          )}

          <div className={`grid grid-cols-1 ${type === 'article' ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3`}>
            <div>
              <label className="block text-[11px] font-semibold text-stone-500 mb-1">Community</label>
              <select
                value={communitySlug}
                onChange={(e) => setCommunitySlug(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm"
              >
                {communities.map((c) => (
                  <option key={c._id} value={c.slug}>
                    c/{c.slug} — {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-stone-500 mb-1">Tags</label>
              <input
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="react, system-design, career"
                className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm"
              />
            </div>
            {type === 'article' && (
              <div>
                <label className="block text-[11px] font-semibold text-stone-500 mb-1">Cover Image URL</label>
                <input
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm"
                />
              </div>
            )}
          </div>

          <textarea
            rows={type === 'article' ? 14 : 8}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={meta.bodyPlaceholder}
            className="w-full p-5 rounded-2xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-base focus:outline-none focus:ring-2 focus:ring-teal-600/50"
          />
        </div>
      )}
    </div>
  );
}
