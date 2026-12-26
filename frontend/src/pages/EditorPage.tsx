import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Eye, PenLine, Send, Save } from 'lucide-react';
import { api } from '../lib/api';
import { CATEGORIES } from '../lib/types';
import { useAuth } from '../components/AuthContext';
import MarkdownRenderer from '../components/MarkdownRenderer';

const COVER_PRESETS = [
  'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80',
];

export default function EditorPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [title, setTitle] = useState(''); const [excerpt, setExcerpt] = useState('');
  const [category, setCategory] = useState('Technology'); const [tags, setTags] = useState('');
  const [coverImage, setCoverImage] = useState(COVER_PRESETS[0]); const [content, setContent] = useState('');
  const [preview, setPreview] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState('');

  useEffect(() => { if (!authLoading && !user) navigate('/login'); }, [authLoading, user, navigate]);
  useEffect(() => { if (!id) return; api.getPost(id).then((res) => { const p = res.post; setTitle(p.title); setExcerpt(p.excerpt); setCategory(p.category); setTags((p.tags || []).join(', ')); setCoverImage(p.coverImage || ''); setContent(p.content); }); }, [id]);

  const submit = async (status: 'published' | 'draft') => {
    if (!title.trim() || !content.trim()) { setError('Please enter both a title and body.'); return; }
    setBusy(true); setError('');
    try {
      const payload = { title, excerpt, category, tags, coverImage, content, status };
      const res = isEditing && id ? await api.updatePost(id, payload) : await api.createPost(payload);
      navigate(status === 'draft' ? '/my-posts' : `/post/${res.post.slug}`);
    } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <h1 className="font-serif text-2xl font-bold">{isEditing ? 'Edit story' : 'Write a new story'}</h1>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setPreview((v) => !v)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-stone-300 text-xs font-semibold">{preview ? <PenLine className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />} {preview ? 'Editor' : 'Preview'}</button>
          <button type="button" disabled={busy} onClick={() => submit('draft')} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-stone-300 text-xs font-semibold"><Save className="w-3.5 h-3.5" /> Draft</button>
          <button type="button" disabled={busy} onClick={() => submit('published')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-teal-700 text-white text-xs font-bold"><Send className="w-3.5 h-3.5" /> {isEditing ? 'Update' : 'Publish'}</button>
        </div>
      </div>
      {error && <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">{error}</div>}
      {preview ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
          {coverImage && <img src={coverImage} alt="cover" className="w-full h-64 object-cover rounded-xl mb-6" />}
          <h2 className="font-serif text-4xl font-bold mb-3">{title || 'Untitled'}</h2><p className="text-stone-500 text-lg mb-6">{excerpt}</p>
          <MarkdownRenderer content={content || '*Nothing written yet...*'} />
        </div>
      ) : (
        <div className="space-y-4">
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title of your story..." className="w-full bg-transparent font-serif text-3xl sm:text-4xl font-bold focus:outline-none border-b border-stone-200 pb-3" />
          <input value={excerpt} onChange={(e) => setExcerpt(e.target.value)} placeholder="Short subtitle (optional)" className="w-full bg-transparent text-base text-stone-600 focus:outline-none" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm">{CATEGORIES.filter((c) => c !== 'All').map((c) => <option key={c} value={c}>{c}</option>)}</select>
            <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags (comma separated)" className="px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm" />
            <input value={coverImage} onChange={(e) => setCoverImage(e.target.value)} placeholder="Cover Image URL" className="px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm" />
          </div>
          <textarea rows={14} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Tell your story... (supports ## heading, **bold**, *italic*, `code`, - lists, > quotes)" className="w-full p-5 rounded-2xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-base" />
        </div>
      )}
    </div>
  );
}
