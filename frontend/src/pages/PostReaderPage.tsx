import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Edit3, Trash2, ArrowLeft, Eye, Clock } from 'lucide-react';
import { api, formatDate, getInitials } from '../lib/api';
import { Answer, Comment, Post } from '../lib/types';
import { useAuth } from '../components/AuthContext';
import MarkdownRenderer from '../components/MarkdownRenderer';
import VoteControl from '../components/VoteControl';
import { PostTypeBadge, QuestionStatusBadge } from '../components/PostTypeBadge';
import CommentThread from '../components/CommentThread';
import AnswerSection from '../components/AnswerSection';

export default function PostReaderPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api
      .getPost(slug)
      .then((res) => {
        setPost(res.post);
        setComments(res.comments || []);
        setAnswers(res.answers || []);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [slug]);

  const requireLogin = () => navigate('/login');

  const handleVotePost = async (value: 1 | -1) => {
    if (!user) { requireLogin(); return; }
    if (!post) return;
    const res = await api.votePost(post._id, value);
    setPost((p) => (p ? { ...p, ...res } : p));
  };

  const handleDeletePost = async () => {
    if (!post || !window.confirm('Delete this post permanently?')) return;
    await api.deletePost(post._id);
    navigate('/');
  };

  const handleAddComment = async (content: string, parentCommentId: string | null) => {
    if (!post) return;
    const res = await api.addComment(post._id, content, parentCommentId);
    setComments((prev) => [...prev, res.comment]);
  };

  const handleVoteComment = async (commentId: string, value: 1 | -1) => {
    if (!user) { requireLogin(); return; }
    const res = await api.voteComment(commentId, value);
    setComments((prev) => prev.map((c) => (c._id === commentId ? { ...c, ...res } : c)));
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!window.confirm('Delete this comment and its replies?')) return;
    const res = await api.deleteComment(commentId);
    const removed = new Set<string>(res.deletedIds || [commentId]);
    setComments((prev) => prev.filter((c) => !removed.has(c._id)));
  };

  const sortAnswers = (list: Answer[]) =>
    [...list].sort(
      (a, b) =>
        (b.isAccepted ? 1 : 0) - (a.isAccepted ? 1 : 0) ||
        b.score - a.score ||
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

  const handleAddAnswer = async (content: string) => {
    if (!post) return;
    const res = await api.addAnswer(post._id, content);
    setAnswers((prev) => sortAnswers([...prev, res.answer]));
    setPost((p) => (p ? { ...p, answersCount: p.answersCount + 1 } : p));
  };

  const handleUpdateAnswer = async (answerId: string, content: string) => {
    const res = await api.updateAnswer(answerId, content);
    setAnswers((prev) => sortAnswers(prev.map((a) => (a._id === answerId ? res.answer : a))));
  };

  const handleDeleteAnswer = async (answerId: string) => {
    if (!window.confirm('Delete this answer?')) return;
    await api.deleteAnswer(answerId);
    setAnswers((prev) => {
      const target = prev.find((a) => a._id === answerId);
      if (target?.isAccepted) {
        setPost((p) => (p ? { ...p, hasAcceptedAnswer: false, acceptedAnswer: null, answersCount: Math.max(0, p.answersCount - 1) } : p));
      } else {
        setPost((p) => (p ? { ...p, answersCount: Math.max(0, p.answersCount - 1) } : p));
      }
      return prev.filter((a) => a._id !== answerId);
    });
  };

  const handleVoteAnswer = async (answerId: string, value: 1 | -1) => {
    if (!user) { requireLogin(); return; }
    const res = await api.voteAnswer(answerId, value);
    setAnswers((prev) => sortAnswers(prev.map((a) => (a._id === answerId ? { ...a, ...res } : a))));
  };

  const handleAcceptAnswer = async (answerId: string) => {
    if (!user) { requireLogin(); return; }
    const res = await api.acceptAnswer(answerId);
    setAnswers((prev) =>
      sortAnswers(prev.map((a) => ({ ...a, isAccepted: a._id === res.acceptedAnswerId })))
    );
    setPost((p) =>
      p ? { ...p, hasAcceptedAnswer: Boolean(res.acceptedAnswerId), acceptedAnswer: res.acceptedAnswerId } : p
    );
  };

  if (loading) return <div className="max-w-3xl mx-auto px-4 py-16 text-center text-stone-500">Loading...</div>;
  if (error || !post) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-3">
        <p className="font-serif text-2xl font-bold">{error || 'Not found'}</p>
        <Link to="/" className="text-sm text-teal-700 hover:underline">← Back to feed</Link>
      </div>
    );
  }

  const isAuthor = Boolean(user && post.author && user._id === post.author._id);
  const isQuestion = post.type === 'question';
  const isArticle = post.type === 'article' || !post.type;

  return (
    <article className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
        <Link
          to={post.community ? `/c/${post.community.slug}` : '/'}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 hover:text-stone-900 dark:hover:text-stone-100"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {post.community ? `Back to c/${post.community.slug}` : 'All feed'}
        </Link>

        <div className="flex items-center gap-2">
          <PostTypeBadge type={post.type || 'article'} />
          {isQuestion && (
            <QuestionStatusBadge answersCount={answers.length} hasAccepted={post.hasAcceptedAnswer} />
          )}
          {post.community && (
            <Link
              to={`/c/${post.community.slug}`}
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-stone-100 dark:bg-stone-800 hover:underline"
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: post.community.accentColor }} />
              c/{post.community.slug}
            </Link>
          )}
        </div>
      </div>

      <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight leading-[1.15] mb-4">
        {post.title}
      </h1>
      {post.excerpt && !isQuestion && (
        <p className="text-lg text-stone-600 dark:text-stone-400 mb-6">{post.excerpt}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 py-4 mb-6 border-y border-stone-200 dark:border-stone-800">
        <Link to={`/u/${post.author?.username}`} className="flex items-center gap-3 group">
          <div
            className="w-10 h-10 rounded-full text-white text-sm font-bold flex items-center justify-center shrink-0"
            style={{ backgroundColor: post.author?.avatarColor || '#0f766e' }}
          >
            {getInitials(post.author?.name)}
          </div>
          <div>
            <div className="text-sm font-bold group-hover:underline">{post.author?.name}</div>
            <div className="text-xs text-stone-500 flex flex-wrap items-center gap-2">
              <span>{formatDate(post.createdAt)}</span>
              {isArticle && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {post.readTimeMinutes} min read</span>
                </>
              )}
              {typeof post.views === 'number' && post.views > 0 && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1"><Eye className="w-3 h-3" /> {post.views} views</span>
                </>
              )}
            </div>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <VoteControl size="md" score={post.score} myVote={post.myVote} onVote={handleVotePost} />
          {isAuthor && (
            <>
              <Link
                to={`/edit/${post._id}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit
              </Link>
              <button
                onClick={handleDeletePost}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border border-red-300 dark:border-red-800 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </>
          )}
        </div>
      </div>

      {isArticle && post.coverImage && (
        <img
          src={post.coverImage}
          alt={post.title}
          className="w-full rounded-2xl mb-8 max-h-[460px] object-cover"
        />
      )}

      {post.content && <MarkdownRenderer content={post.content} />}

      {post.tags && post.tags.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-6">
          {post.tags.map((tag) => (
            <span
              key={tag}
              className="px-2.5 py-1 rounded-full bg-stone-100 dark:bg-stone-800 text-xs font-medium text-stone-600 dark:text-stone-300"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Quora Answers section for Question posts */}
      {isQuestion && (
        <AnswerSection
          answers={answers}
          user={user}
          isQuestionAuthor={isAuthor}
          onAddAnswer={handleAddAnswer}
          onUpdateAnswer={handleUpdateAnswer}
          onDeleteAnswer={handleDeleteAnswer}
          onVoteAnswer={handleVoteAnswer}
          onAcceptAnswer={handleAcceptAnswer}
          onRequireLogin={requireLogin}
        />
      )}

      {/* Reddit-style nested threaded comments for all post types */}
      <CommentThread
        comments={comments}
        user={user}
        onAddReply={handleAddComment}
        onVoteComment={handleVoteComment}
        onDeleteComment={handleDeleteComment}
        onRequireLogin={requireLogin}
        title={isQuestion ? 'Comments & Clarifications' : isArticle ? 'Responses & Discussion' : 'Threaded Discussion'}
      />
    </article>
  );
}
