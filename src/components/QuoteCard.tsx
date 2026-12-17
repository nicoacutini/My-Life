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
    <div className="glass mx-auto mt-4 flex max-w-sm flex-col items-center gap-1 rounded-[1.4rem] px-5 pb-1.5 pt-3">
      <p key={quote.id} className="display fade-in text-[15px] italic leading-snug text-ink/80">
        {quote.text}
        {quote.author && <span className="font-sans text-xs not-italic text-muted"> · {quote.author}</span>}
      </p>
      <button onClick={() => setOffset(offset + 1)} className="rounded-full p-1 text-faint hover:text-accent" aria-label="Otra frase">
        <RefreshCw size={13} />
      </button>
    </div>
  );
}
