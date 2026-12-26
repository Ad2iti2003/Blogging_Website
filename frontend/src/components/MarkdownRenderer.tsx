import React, { useMemo } from 'react';
function esc(s: string) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function inlineFormat(raw: string): string {
  return esc(raw).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-stone-200/70 dark:bg-stone-800 text-[0.9em] font-mono text-teal-800 dark:text-teal-300">$1</code>');
}
export default function MarkdownRenderer({ content }: { content: string }) {
  const html = useMemo(() => {
    const lines = String(content || '').replace(/\r\n?/g, '\n').split('\n');
    const out: string[] = []; let inList = false;
    const closeList = () => { if (inList) { out.push('</ul>'); inList = false; } };
    for (const line of lines) {
      const t = line.trim();
      if (!t) { closeList(); continue; }
      if (t.startsWith('## ')) { closeList(); out.push(`<h2>${inlineFormat(t.slice(3))}</h2>`); }
      else if (t.startsWith('> ')) { closeList(); out.push(`<blockquote>${inlineFormat(t.slice(2))}</blockquote>`); }
      else if (t.startsWith('- ') || t.startsWith('* ')) { if (!inList) { out.push('<ul>'); inList = true; } out.push(`<li>${inlineFormat(t.slice(2))}</li>`); }
      else { closeList(); out.push(`<p>${inlineFormat(t)}</p>`); }
    }
    closeList(); return out.join('');
  }, [content]);
  return <div className="article-prose text-stone-800 dark:text-stone-200" dangerouslySetInnerHTML={{ __html: html }} />;
}
