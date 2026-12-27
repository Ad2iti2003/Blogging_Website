import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Trash2, Send, MinusSquare, PlusSquare } from 'lucide-react';
import { Comment, User } from '../lib/types';
import { getInitials, timeAgo } from '../lib/api';
import VoteControl from './VoteControl';

interface CommentNode extends Comment {
  children: CommentNode[];
}

interface CommentThreadProps {
  comments: Comment[];
  user: User | null;
  onAddReply: (content: string, parentCommentId: string | null) => Promise<void>;
  onVoteComment: (commentId: string, value: 1 | -1) => Promise<void>;
  onDeleteComment: (commentId: string) => Promise<void>;
  onRequireLogin: () => void;
  title?: string;
}

function buildTree(flat: Comment[]): CommentNode[] {
  const map = new Map<string, CommentNode>();
  const roots: CommentNode[] = [];

  for (const c of flat) {
    map.set(c._id, { ...c, children: [] });
  }
  for (const c of flat) {
    const node = map.get(c._id)!;
    if (c.parentComment && map.has(c.parentComment)) {
      map.get(c.parentComment)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortRecursive = (nodes: CommentNode[], isRoot = false) => {
    nodes.sort((a, b) =>
      isRoot
        ? b.score - a.score || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        : new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    nodes.forEach((n) => sortRecursive(n.children, false));
  };
  sortRecursive(roots, true);
  return roots;
}

function SingleComment({
  node,
  depth,
  user,
  onAddReply,
  onVoteComment,
  onDeleteComment,
  onRequireLogin,
}: {
  node: CommentNode;
  depth: number;
  user: User | null;
  onAddReply: (content: string, parentCommentId: string | null) => Promise<void>;
  onVoteComment: (commentId: string, value: 1 | -1) => Promise<void>;
  onDeleteComment: (commentId: string) => Promise<void>;
  onRequireLogin: () => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [busy, setBusy] = useState(false);

  const submitReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { onRequireLogin(); return; }
    if (!replyText.trim()) return;
    setBusy(true);
    try {
      await onAddReply(replyText.trim(), node._id);
      setReplyText('');
      setReplyOpen(false);
      setCollapsed(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={depth > 0 ? 'mt-3 pl-3 sm:pl-4 border-l-2 border-stone-200 dark:border-stone-800 hover:border-teal-400/60 transition' : 'p-4 rounded-2xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-800'}>
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            title={collapsed ? 'Expand thread' : 'Collapse thread'}
            className="text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
          >
            {collapsed ? <PlusSquare className="w-3.5 h-3.5" /> : <MinusSquare className="w-3.5 h-3.5" />}
          </button>
          <Link
            to={`/u/${node.author?.username}`}
            className="flex items-center gap-1.5 hover:underline min-w-0"
          >
            <span
              className="w-5 h-5 rounded-full text-white text-[9px] font-bold flex items-center justify-center shrink-0"
              style={{ backgroundColor: node.author?.avatarColor || '#334155' }}
            >
              {getInitials(node.author?.name)}
            </span>
            <span className="text-xs font-bold truncate">{node.author?.name}</span>
          </Link>
          <span className="text-[11px] text-stone-400 shrink-0">{timeAgo(node.createdAt)}</span>
          {collapsed && (
            <span className="text-[11px] italic text-stone-400">
              ({node.children.length} {node.children.length === 1 ? 'reply' : 'replies'} hidden)
            </span>
          )}
        </div>
        {user && user._id === node.author?._id && (
          <button
            onClick={() => onDeleteComment(node._id)}
            title="Delete comment"
            className="text-stone-400 hover:text-red-600 p-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {!collapsed && (
        <>
          <p className="text-sm text-stone-800 dark:text-stone-200 whitespace-pre-line leading-relaxed pl-5">
            {node.content}
          </p>

          <div className="flex items-center gap-3 mt-2.5 pl-5 text-xs">
            <VoteControl
              size="sm"
              score={node.score}
              myVote={node.myVote}
              onVote={(val) => onVoteComment(node._id, val)}
            />
            {depth < 5 && (
              <button
                type="button"
                onClick={() => (user ? setReplyOpen((v) => !v) : onRequireLogin())}
                className="inline-flex items-center gap-1 font-semibold text-stone-500 hover:text-teal-700 dark:hover:text-teal-400"
              >
                <MessageSquare className="w-3.5 h-3.5" /> Reply
              </button>
            )}
          </div>

          {replyOpen && (
            <form onSubmit={submitReply} className="mt-3 pl-5 space-y-2">
              <textarea
                rows={2}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Reply to ${node.author?.name}...`}
                className="w-full p-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-stone-50 dark:bg-stone-950 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600/40"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReplyOpen(false)}
                  className="px-3 py-1 rounded-full text-xs font-semibold text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-1 px-3.5 py-1 rounded-full bg-teal-700 text-white text-xs font-bold"
                >
                  <Send className="w-3 h-3" /> Reply
                </button>
              </div>
            </form>
          )}

          {node.children.length > 0 && (
            <div className="mt-2">
              {node.children.map((child) => (
                <SingleComment
                  key={child._id}
                  node={child}
                  depth={depth + 1}
                  user={user}
                  onAddReply={onAddReply}
                  onVoteComment={onVoteComment}
                  onDeleteComment={onDeleteComment}
                  onRequireLogin={onRequireLogin}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function CommentThread({
  comments,
  user,
  onAddReply,
  onVoteComment,
  onDeleteComment,
  onRequireLogin,
  title = 'Threaded Discussion',
}: CommentThreadProps) {
  const [rootText, setRootText] = useState('');
  const [busy, setBusy] = useState(false);

  const tree = useMemo(() => buildTree(comments), [comments]);

  const handleRootSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { onRequireLogin(); return; }
    if (!rootText.trim()) return;
    setBusy(true);
    try {
      await onAddReply(rootText.trim(), null);
      setRootText('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section id="comments" className="mt-10 pt-8 border-t border-stone-200 dark:border-stone-800">
      <h2 className="font-serif text-2xl font-bold mb-5 flex items-center gap-2">
        <MessageSquare className="w-5 h-5 text-teal-700" /> {title} ({comments.length})
      </h2>

      <form onSubmit={handleRootSubmit} className="mb-7 space-y-2.5">
        <textarea
          rows={3}
          value={rootText}
          onChange={(e) => setRootText(e.target.value)}
          placeholder={user ? 'Join the conversation...' : 'Sign in to join the conversation...'}
          className="w-full p-3.5 rounded-2xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600/40"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold"
          >
            <Send className="w-3.5 h-3.5" /> {user ? 'Post comment' : 'Sign in to comment'}
          </button>
        </div>
      </form>

      {tree.length === 0 ? (
        <p className="text-sm text-stone-500 text-center py-8 rounded-2xl border border-dashed border-stone-300 dark:border-stone-700">
          No comments yet — start the thread!
        </p>
      ) : (
        <div className="space-y-3.5">
          {tree.map((node) => (
            <SingleComment
              key={node._id}
              node={node}
              depth={0}
              user={user}
              onAddReply={onAddReply}
              onVoteComment={onVoteComment}
              onDeleteComment={onDeleteComment}
              onRequireLogin={onRequireLogin}
            />
          ))}
        </div>
      )}
    </section>
  );
}
