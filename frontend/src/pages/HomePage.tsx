import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Heart, MessageCircle, Clock, Flame, Sparkles } from 'lucide-react';
import { api, formatDate, getInitials } from '../lib/api';
import { CATEGORIES, Post } from '../lib/types';

export default function HomePage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState<'newest' | 'popular'>('newest');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    setLoading(true);
    api.getPosts({ category, sort, search: query }).then((res) => setPosts(res.posts || [])).finally(() => setLoading(false));
  }, [category, sort, query]);

  const featured = !query && category === 'All' && sort === 'newest' ? posts[0] : null;
  const listPosts = featured ? posts.slice(1) : posts;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <div className="pb-8 mb-8 border-b border-stone-200 dark:border-stone-800 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="max-w-xl">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700 dark:text-teal-400 mb-2 flex items-center gap-1.5"><Sparkles className="w-3.5 h-3.5" /> Read · Write · Discuss</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight leading-[1.1]">Stories worth reading, written by curious minds.</h1>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); setQuery(search.trim()); }} className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); if (!e.target.value.trim()) setQuery(''); }} placeholder="Search topics, tags, or titles..." className="w-full pl-10 pr-4 py-2.5 rounded-full border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600" />
        </form>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button key={cat} onClick={() => setCategory(cat)} className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition border ${category === cat ? 'bg-stone-900 text-white border-stone-900 dark:bg-stone-100 dark:text-stone-900' : 'text-stone-600 dark:text-stone-300 border-stone-300 dark:border-stone-700 hover:border-stone-500'}`}>{cat}</button>
          ))}
        </div>
        <div className="inline-flex rounded-full border border-stone-300 dark:border-stone-700 p-0.5 text-xs font-semibold">
          <button onClick={() => setSort('newest')} className={`px-3 py-1 rounded-full inline-flex items-center gap-1 ${sort === 'newest' ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900' : 'text-stone-600 dark:text-stone-300'}`}><Clock className="w-3 h-3" /> Newest</button>
          <button onClick={() => setSort('popular')} className={`px-3 py-1 rounded-full inline-flex items-center gap-1 ${sort === 'popular' ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900' : 'text-stone-600 dark:text-stone-300'}`}><Flame className="w-3 h-3" /> Popular</button>
        </div>
      </div>
      {loading ? <div className="space-y-6 animate-pulse"><div className="h-64 rounded-2xl bg-stone-200 dark:bg-stone-800" /></div> : posts.length === 0 ? <div className="py-16 text-center rounded-2xl border border-dashed border-stone-300 dark:border-stone-700"><p className="font-serif text-xl font-bold">No stories found</p></div> : (
        <>
          {featured && (
            <Link to={`/post/${featured.slug}`} className="group grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pb-10 mb-10 border-b border-stone-200 dark:border-stone-800">
              <div className="lg:col-span-7 overflow-hidden rounded-2xl bg-stone-200 aspect-[16/9]">{featured.coverImage && <img src={featured.coverImage} alt={featured.title} className="w-full h-full object-cover group-hover:scale-[1.03] transition duration-500" />}</div>
              <div className="lg:col-span-5 space-y-3">
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-800">{featured.category}</span>
                <h2 className="font-serif text-3xl font-bold leading-tight group-hover:text-teal-700 transition">{featured.title}</h2>
                <p className="text-stone-600 dark:text-stone-400 text-sm sm:text-base">{featured.excerpt}</p>
                <div className="flex items-center gap-3 pt-2 text-xs text-stone-500">
                  <div className="w-7 h-7 rounded-full text-white text-[11px] font-bold flex items-center justify-center" style={{ backgroundColor: featured.author?.avatarColor || '#0f766e' }}>{getInitials(featured.author?.name)}</div>
                  <span className="font-semibold text-stone-800 dark:text-stone-200">{featured.author?.name}</span><span>·</span><span>{formatDate(featured.createdAt)}</span><span>·</span><span>{featured.readTimeMinutes} min</span>
                </div>
                <div className="flex items-center gap-4 text-xs text-stone-500"><span className="inline-flex items-center gap-1"><Heart className="w-3.5 h-3.5" /> {featured.likesCount}</span><span className="inline-flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> {featured.commentsCount}</span></div>
              </div>
            </Link>
          )}
          <div className="space-y-8">
            {listPosts.map((post) => (
              <Link key={post._id} to={`/post/${post.slug}`} className="group grid grid-cols-1 md:grid-cols-12 gap-6 items-center pb-8 border-b border-stone-200/80 dark:border-stone-800/80 last:border-0">
                <div className={`${post.coverImage ? 'md:col-span-8' : 'md:col-span-12'} space-y-2.5`}>
                  <div className="flex items-center gap-2 text-xs text-stone-500">
                    <div className="w-6 h-6 rounded-full text-white text-[10px] font-bold flex items-center justify-center" style={{ backgroundColor: post.author?.avatarColor || '#334155' }}>{getInitials(post.author?.name)}</div>
                    <span className="font-semibold text-stone-800 dark:text-stone-200">{post.author?.name}</span><span>·</span><span>{formatDate(post.createdAt)}</span>
                    <span className="px-2 py-0.5 rounded-full bg-stone-200/70 dark:bg-stone-800 text-[10px] font-semibold ml-1">{post.category}</span>
                  </div>
                  <h3 className="font-serif text-2xl font-bold leading-snug group-hover:text-teal-700 transition">{post.title}</h3>
                  <p className="text-sm text-stone-600 dark:text-stone-400 line-clamp-2">{post.excerpt}</p>
                  <div className="flex items-center gap-4 text-xs text-stone-500 pt-1">
                    <span>{post.readTimeMinutes} min read</span>
                    <span className="inline-flex items-center gap-1"><Heart className={`w-3.5 h-3.5 ${post.likedByMe ? 'fill-rose-500 text-rose-500' : ''}`} /> {post.likesCount}</span>
                    <span className="inline-flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5" /> {post.commentsCount}</span>
                  </div>
                </div>
                {post.coverImage && <div className="md:col-span-4 overflow-hidden rounded-xl bg-stone-200 aspect-[16/10]"><img src={post.coverImage} alt={post.title} className="w-full h-full object-cover group-hover:scale-[1.04] transition duration-500" /></div>}
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
