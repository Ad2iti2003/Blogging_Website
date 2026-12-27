import React from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, MessageSquarePlus, Clock, Eye } from 'lucide-react';
import { Post } from '../lib/types';
import { getInitials, timeAgo } from '../lib/api';
import VoteControl from './VoteControl';
import { PostTypeBadge, QuestionStatusBadge } from './PostTypeBadge';

interface PostCardProps {
  post: Post;
  onVote: (postId: string, value: 1 | -1) => void;
}

export default function PostCard({ post, onVote }: PostCardProps) {
  const isQuestion = post.type === 'question';
  const isArticle = post.type === 'article' || !post.type;

  return (
    <article className="group rounded-2xl bg-white dark:bg-stone-900/80 border border-stone-200/90 dark:border-stone-800 hover:border-stone-300 dark:hover:border-stone-700 transition p-4 sm:p-5">
      <div className="flex gap-3 sm:gap-4">
        {/* Desktop Reddit-style vertical vote rail */}
        <div className="hidden sm:flex shrink-0 pt-0.5">
          <VoteControl
            orientation="vertical"
            score={post.score}
            myVote={post.myVote}
            onVote={(val) => onVote(post._id, val)}
          />
        </div>

        <div className="flex-1 min-w-0">
          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500 mb-2">
            <PostTypeBadge type={post.type || 'article'} />
            {isQuestion && (
              <QuestionStatusBadge
                answersCount={post.answersCount}
                hasAccepted={post.hasAcceptedAnswer}
              />
            )}
            {post.community && (
              <Link
                to={`/c/${post.community.slug}`}
                className="inline-flex items-center gap-1 font-bold text-stone-700 dark:text-stone-200 hover:underline"
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: post.community.accentColor || '#0f766e' }}
                />
                c/{post.community.slug}
              </Link>
            )}
            <span>·</span>
            <Link
              to={`/u/${post.author?.username}`}
              className="inline-flex items-center gap-1.5 hover:text-stone-900 dark:hover:text-stone-100"
            >
              <span
                className="w-4 h-4 rounded-full text-white text-[9px] font-bold flex items-center justify-center"
                style={{ backgroundColor: post.author?.avatarColor || '#334155' }}
              >
                {getInitials(post.author?.name)}
              </span>
              <span className="font-medium">{post.author?.name}</span>
            </Link>
            <span>·</span>
            <span>{timeAgo(post.createdAt)}</span>
          </div>

          {/* Main content grid */}
          <div className={isArticle && post.coverImage ? 'grid grid-cols-1 md:grid-cols-12 gap-4 items-center' : ''}>
            <div className={isArticle && post.coverImage ? 'md:col-span-8' : ''}>
              <Link to={`/post/${post.slug}`} className="block">
                <h3 className={`font-serif font-bold leading-snug group-hover:text-teal-700 dark:group-hover:text-teal-400 transition ${
                  isArticle ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'
                }`}>
                  {post.title}
                </h3>
                {post.excerpt && (
                  <p className="mt-1.5 text-sm text-stone-600 dark:text-stone-400 line-clamp-2">
                    {post.excerpt}
                  </p>
                )}
              </Link>

              {post.tags && post.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {post.tags.slice(0, 4).map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-full bg-stone-100 dark:bg-stone-800 text-[10px] font-medium text-stone-600 dark:text-stone-300"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {isArticle && post.coverImage && (
              <Link
                to={`/post/${post.slug}`}
                className="md:col-span-4 overflow-hidden rounded-xl bg-stone-200 dark:bg-stone-800 aspect-[16/10] block"
              >
                <img
                  src={post.coverImage}
                  alt={post.title}
                  className="w-full h-full object-cover group-hover:scale-[1.04] transition duration-500"
                />
              </Link>
            )}
          </div>

          {/* Action bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 mt-3.5 pt-3 border-t border-stone-100 dark:border-stone-800/80 text-xs text-stone-500">
            <div className="flex flex-wrap items-center gap-3">
              {/* Mobile vote control */}
              <div className="sm:hidden">
                <VoteControl
                  orientation="horizontal"
                  score={post.score}
                  myVote={post.myVote}
                  onVote={(val) => onVote(post._id, val)}
                />
              </div>

              {isQuestion ? (
                <Link
                  to={`/post/${post.slug}#answers`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-50/80 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  {post.answersCount} {post.answersCount === 1 ? 'answer' : 'answers'}
                </Link>
              ) : null}

              <Link
                to={`/post/${post.slug}#comments`}
                className="inline-flex items-center gap-1 hover:text-stone-900 dark:hover:text-stone-100 transition"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                {post.commentsCount} {post.commentsCount === 1 ? 'comment' : 'comments'}
              </Link>

              {isArticle && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {post.readTimeMinutes} min read
                </span>
              )}

              {typeof post.views === 'number' && post.views > 0 && (
                <span className="hidden sm:inline-flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" /> {post.views}
                </span>
              )}
            </div>

            {isQuestion && (
              <Link
                to={`/post/${post.slug}#write-answer`}
                className="text-xs font-bold text-indigo-700 dark:text-indigo-400 hover:underline"
              >
                Answer →
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
