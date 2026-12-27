import React from 'react';
import { ArrowBigUp, ArrowBigDown } from 'lucide-react';

interface VoteControlProps {
  score: number;
  myVote: 1 | -1 | 0;
  onVote: (value: 1 | -1) => void;
  orientation?: 'horizontal' | 'vertical';
  size?: 'sm' | 'md';
}

export default function VoteControl({
  score,
  myVote,
  onVote,
  orientation = 'horizontal',
  size = 'sm',
}: VoteControlProps) {
  const iconCls = size === 'sm' ? 'w-4 h-4' : 'w-5 h-5';
  const btnPad = size === 'sm' ? 'p-1' : 'p-1.5';
  const scoreCls =
    myVote === 1
      ? 'text-teal-700 dark:text-teal-400'
      : myVote === -1
        ? 'text-rose-600 dark:text-rose-400'
        : 'text-stone-700 dark:text-stone-300';

  const containerCls =
    orientation === 'vertical'
      ? 'inline-flex flex-col items-center gap-0.5 rounded-xl bg-stone-100/90 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 px-1 py-1'
      : 'inline-flex items-center gap-1 rounded-full bg-stone-100/90 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 px-1 py-0.5';

  return (
    <div
      className={containerCls}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <button
        type="button"
        title="Upvote"
        onClick={() => onVote(1)}
        className={`${btnPad} rounded-full transition ${
          myVote === 1
            ? 'text-teal-700 dark:text-teal-400 bg-teal-100/80 dark:bg-teal-950/60'
            : 'text-stone-500 hover:text-teal-700 hover:bg-stone-200/70 dark:hover:bg-stone-800'
        }`}
      >
        <ArrowBigUp className={`${iconCls} ${myVote === 1 ? 'fill-current' : ''}`} />
      </button>
      <span className={`font-bold tabular-nums ${size === 'sm' ? 'text-xs min-w-[1.25rem]' : 'text-sm min-w-[1.5rem]'} text-center ${scoreCls}`}>
        {score}
      </span>
      <button
        type="button"
        title="Downvote"
        onClick={() => onVote(-1)}
        className={`${btnPad} rounded-full transition ${
          myVote === -1
            ? 'text-rose-600 dark:text-rose-400 bg-rose-100/80 dark:bg-rose-950/60'
            : 'text-stone-500 hover:text-rose-600 hover:bg-stone-200/70 dark:hover:bg-stone-800'
        }`}
      >
        <ArrowBigDown className={`${iconCls} ${myVote === -1 ? 'fill-current' : ''}`} />
      </button>
    </div>
  );
}
