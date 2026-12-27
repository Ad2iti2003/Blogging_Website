import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Edit3, Trash2, Send, Eye, PenLine, Award } from 'lucide-react';
import { Answer, User } from '../lib/types';
import { formatDate, getInitials } from '../lib/api';
import VoteControl from './VoteControl';
import MarkdownRenderer from './MarkdownRenderer';

interface AnswerSectionProps {
  answers: Answer[];
  user: User | null;
  isQuestionAuthor: boolean;
  onAddAnswer: (content: string) => Promise<void>;
  onUpdateAnswer: (answerId: string, content: string) => Promise<void>;
  onDeleteAnswer: (answerId: string) => Promise<void>;
  onVoteAnswer: (answerId: string, value: 1 | -1) => Promise<void>;
  onAcceptAnswer: (answerId: string) => Promise<void>;
  onRequireLogin: () => void;
}

export default function AnswerSection({
  answers,
  user,
  isQuestionAuthor,
  onAddAnswer,
  onUpdateAnswer,
  onDeleteAnswer,
  onVoteAnswer,
  onAcceptAnswer,
  onRequireLogin,
}: AnswerSectionProps) {
  const [content, setContent] = useState('');
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { onRequireLogin(); return; }
    if (!content.trim()) return;
    setBusy(true);
    try {
      await onAddAnswer(content.trim());
      setContent('');
      setPreview(false);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEdit = async (answerId: string) => {
    if (!editContent.trim()) return;
    await onUpdateAnswer(answerId, editContent.trim());
    setEditingId(null);
    setEditContent('');
  };

  return (
    <section id="answers" className="mt-8 pt-6 border-t border-stone-200 dark:border-stone-800">
      <div className="flex items-center justify-between mb-5">
        <h2 className="font-serif text-2xl font-bold flex items-center gap-2">
          <Award className="w-5 h-5 text-indigo-700" />
          {answers.length} {answers.length === 1 ? 'Answer' : 'Answers'}
        </h2>
        <span className="text-xs text-stone-500">Accepted &amp; top-voted first</span>
      </div>

      {/* Existing Answers */}
      {answers.length === 0 ? (
        <div className="p-8 mb-6 text-center rounded-2xl border border-dashed border-indigo-200 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/20">
          <p className="font-serif text-lg font-bold text-indigo-950 dark:text-indigo-200">
            No answers yet
          </p>
          <p className="text-xs text-stone-500 mt-1">
            Share what you know and help solve this question!
          </p>
        </div>
      ) : (
        <div className="space-y-4 mb-8">
          {answers.map((a) => {
            const isOwner = user && user._id === a.author?._id;
            const isEditing = editingId === a._id;
            return (
              <div
                key={a._id}
                className={`rounded-2xl p-5 border transition ${
                  a.isAccepted
                    ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800'
                    : 'bg-white dark:bg-stone-900 border-stone-200 dark:border-stone-800'
                }`}
              >
                {a.isAccepted && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 mb-3 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 text-[11px] font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Accepted Best Answer
                  </div>
                )}

                <div className="flex gap-3 sm:gap-4">
                  <div className="shrink-0">
                    <VoteControl
                      orientation="vertical"
                      score={a.score}
                      myVote={a.myVote}
                      onVote={(val) => onVoteAnswer(a._id, val)}
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <Link to={`/u/${a.author?.username}`} className="flex items-center gap-2 group">
                        <span
                          className="w-7 h-7 rounded-full text-white text-[11px] font-bold flex items-center justify-center shrink-0"
                          style={{ backgroundColor: a.author?.avatarColor || '#4338ca' }}
                        >
                          {getInitials(a.author?.name)}
                        </span>
                        <div>
                          <div className="text-xs font-bold group-hover:underline">{a.author?.name}</div>
                          <div className="text-[10px] text-stone-500">
                            {a.author?.bio ? `${a.author.bio.slice(0, 52)}${a.author.bio.length > 52 ? '...' : ''} · ` : ''}
                            {formatDate(a.createdAt)}
                          </div>
                        </div>
                      </Link>

                      <div className="flex items-center gap-1.5">
                        {isQuestionAuthor && (
                          <button
                            onClick={() => onAcceptAnswer(a._id)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                              a.isAccepted
                                ? 'bg-emerald-700 text-white border-emerald-700'
                                : 'border-emerald-300 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {a.isAccepted ? 'Accepted' : 'Mark best'}
                          </button>
                        )}
                        {isOwner && !isEditing && (
                          <>
                            <button
                              onClick={() => { setEditingId(a._id); setEditContent(a.content); }}
                              className="p-1.5 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800"
                              title="Edit answer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => onDeleteAnswer(a._id)}
                              className="p-1.5 rounded-full text-stone-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                              title="Delete answer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="space-y-2">
                        <textarea
                          rows={5}
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                          className="w-full p-3 rounded-xl border border-stone-300 dark:border-stone-700 bg-transparent text-sm"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => setEditingId(null)}
                            className="px-3 py-1 rounded-full text-xs font-semibold text-stone-500"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => handleSaveEdit(a._id)}
                            className="px-4 py-1 rounded-full bg-indigo-700 text-white text-xs font-bold"
                          >
                            Save changes
                          </button>
                        </div>
                      </div>
                    ) : (
                      <MarkdownRenderer content={a.content} />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Write Answer Composer */}
      <form
        id="write-answer"
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white dark:bg-stone-900 border border-indigo-200 dark:border-indigo-900/70 p-5 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-serif text-lg font-bold">Write your answer</h3>
          <button
            type="button"
            onClick={() => setPreview((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-stone-300 dark:border-stone-700 text-[11px] font-semibold"
          >
            {preview ? <PenLine className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            {preview ? 'Edit' : 'Preview'}
          </button>
        </div>

        {preview ? (
          <div className="min-h-[120px] p-4 rounded-xl bg-stone-50 dark:bg-stone-950 border border-stone-200 dark:border-stone-800">
            <MarkdownRenderer content={content || '*Nothing written yet...*'} />
          </div>
        ) : (
          <textarea
            rows={5}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder={user ? 'Write a clear, helpful answer (supports Markdown: ## heading, **bold**, `code`, - lists, > quotes)...' : 'Sign in to submit an answer...'}
            className="w-full p-3.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-transparent text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-bold"
          >
            <Send className="w-3.5 h-3.5" /> {user ? 'Submit answer' : 'Sign in to answer'}
          </button>
        </div>
      </form>
    </section>
  );
}
