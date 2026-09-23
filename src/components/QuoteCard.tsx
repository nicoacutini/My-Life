import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { dailyQuote } from '../lib/quotes';
import { useStore } from '../store';

/** Frase del día, discreta: una línea bajo el saludo, con opción de pedir otra. */
export function QuoteCard({ date }: { date: string }) {
  const { state } = useStore();
  const [offset, setOffset] = useState(0);
  const { quote } = dailyQuote(state, date, offset);
  return (
    <div className="mt-3 flex items-start gap-2 border-l-2 border-indigo-300 pl-3 dark:border-indigo-700">
      <p className="flex-1 text-sm italic leading-snug text-slate-600 dark:text-slate-300">
        “{quote.text}”{quote.author && <span className="not-italic text-slate-400"> — {quote.author}</span>}
      </p>
      <button onClick={() => setOffset(offset + 1)} className="shrink-0 rounded-full p-1 text-slate-400 hover:text-indigo-500" aria-label="Otra frase">
        <RefreshCw size={14} />
      </button>
    </div>
  );
}
