import React from 'react';
import { BookOpen, MessageSquareText, HelpCircle, CheckCircle2 } from 'lucide-react';
import { PostType } from '../lib/types';

export function PostTypeBadge({ type }: { type: PostType }) {
  if (type === 'question') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200/70 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60">
        <HelpCircle className="w-3 h-3" /> Q&amp;A
      </span>
    );
  }
  if (type === 'discussion') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200/70 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60">
        <MessageSquareText className="w-3 h-3" /> Discussion
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-teal-50 text-teal-800 border border-teal-200/70 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800/60">
      <BookOpen className="w-3 h-3" /> Article
    </span>
  );
}

export function QuestionStatusBadge({
  answersCount,
  hasAccepted,
}: {
  answersCount: number;
  hasAccepted?: boolean;
}) {
  if (hasAccepted) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
        <CheckCircle2 className="w-3 h-3" /> Solved
      </span>
    );
  }
  if (answersCount === 0) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
        Needs answer
      </span>
    );
  }
  return null;
}
