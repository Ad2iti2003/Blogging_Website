import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, MessageCircle, Edit3, Trash2, ArrowLeft, Send } from 'lucide-react';
import { api, formatDate, getInitials } from '../lib/api';
import { Comment, Post } from '../lib/types';
import { useAuth } from '../components/AuthContext';
import MarkdownRenderer from '../components/MarkdownRenderer';

export default function PostReaderPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api.getPost(slug).then((res) => { setPost(res.post); setComments(res.comments || []); }).catch((e) => setError(e.message)).finally(() => setLoading(false));
  }, [slug]);

  const handleLike = async () => { if (!user) { navigate('/login'); return; } if (!post) return; const res = await api.toggleLike(post._id); setPost((p) => (p ? { ...p, likedByMe: res.likedByMe, likesCount: res.likesCount } : p)); };
  const handleDeletePost = async () => { if (!post || !window.confirm('Delete this article permanently?')) return; await api.deletePost(post._id); navigate('/'); };
  const handleAddComment = async (e: React.FormEvent) => { e.preventDefault(); if (!user) { navigate('/login'); return; } if (!post || !commentText.trim()) return; const res = await api.addComment(post._id, commentText.trim()); setComments((prev) => [res.comment, ...prev]); setCommentText(''); };
  const handleDeleteComment = async (id: string) => { await api.deleteComment(id); setComments((prev) => prev.filter((c) => c._id !== id)); };

  if (loading) return <div className="max-w-3xl mx-auto px-4 py-16 text-center text-stone-500">Loading story...</div>;
  if (error || !post) return <div className="max-w-3xl mx-auto px-4 py-16 text-center"><p className="font-serif text-2xl font-bold">{error || 'Not found'}</p><Link to="/" className="text-sm text-teal-700 hover:underline">← Back to feed</Link></div>;
  const isAuthor = user && post.author && user._id === post.author._id;
  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-900 mb-6"><ArrowLeft className="w-3.5 h-3.5" /> All stories</Link>
      <div className="mb-4"><span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-800">{post.category}</span></div>
      <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight leading-[1.15] mb-4">{post.title}</h1>
      <p className="text-lg text-stone-600 dark:text-stone-400 mb-6">{post.excerpt}</p>
      <div className="flex flex-wrap items-center justify-between gap-4 py-4 mb-6 border-y border-stone-200 dark:border-stone-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full text-white text-sm font-bold flex items-center justify-center" style={{ backgroundColor: post.author?.avatarColor || '#0f766e' }}>{getInitials(post.author?.name)}</div>
          <div><div className="text-sm font-bold">{post.author?.name}</div><div className="text-xs text-stone-500">{formatDate(post.createdAt)} · {post.readTimeMinutes} min read</div></div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleLike} className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border ${post.likedByMe ? 'bg-rose-50 border-rose-300 text-rose-600' : 'border-stone-300 dark:border-stone-700'}`}><Heart className={`w-4 h-4 ${post.likedByMe ? 'fill-rose-500' : ''}`} /> {post.likesCount}</button>
          {isAuthor && (<><Link to={`/edit/${post._id}`} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border border-stone-300"><Edit3 className="w-3.5 h-3.5" /> Edit</Link><button onClick={handleDeletePost} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border border-red-300 text-red-600"><Trash2 className="w-3.5 h-3.5" /> Delete</button></>)}
        </div>
      </div>
      {post.coverImage && <img src={post.coverImage} alt={post.title} className="w-full rounded-2xl mb-8 max-h-[460px] object-cover" />}
      <MarkdownRenderer content={post.content} />
      <section className="mt-12 pt-8 border-t border-stone-200 dark:border-stone-800">
        <h2 className="font-serif text-2xl font-bold mb-5 flex items-center gap-2"><MessageCircle className="w-5 h-5 text-teal-700" /> Responses ({comments.length})</h2>
        <form onSubmit={handleAddComment} className="mb-8 space-y-3">
          <textarea rows={3} value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder={user ? 'Share your thoughts...' : 'Sign in to leave a response...'} className="w-full p-3.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm" />
          <div className="flex justify-end"><button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-teal-700 text-white text-xs font-bold"><Send className="w-3.5 h-3.5" /> {user ? 'Post response' : 'Sign in to respond'}</button></div>
        </form>
        <div className="space-y-4">
          {comments.map((c) => (
            <div key={c._id} className="p-4 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2"><div className="w-6 h-6 rounded-full text-white text-[10px] font-bold flex items-center justify-center" style={{ backgroundColor: c.author?.avatarColor || '#334155' }}>{getInitials(c.author?.name)}</div><span className="text-xs font-bold">{c.author?.name}</span><span className="text-[11px] text-stone-400">{formatDate(c.createdAt)}</span></div>
                {user && user._id === c.author?._id && <button onClick={() => handleDeleteComment(c._id)} className="text-stone-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>}
              </div>
              <p className="text-sm text-stone-700 dark:text-stone-300 whitespace-pre-line">{c.content}</p>
            </div>
          ))}
        </div>
      </section>
    </article>
  );
}
