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
    <div className="mt-4 flex items-start gap-2">
      <p key={quote.id} className="display fade-in flex-1 text-[15px] italic leading-snug text-ink/80">
        {quote.text}
        {quote.author && <span className="font-sans text-xs not-italic text-muted"> · {quote.author}</span>}
      </p>
      <button onClick={() => setOffset(offset + 1)} className="shrink-0 rounded-full p-1 text-faint hover:text-accent" aria-label="Otra frase">
        <RefreshCw size={13} />
      </button>
    </div>
  );
}
