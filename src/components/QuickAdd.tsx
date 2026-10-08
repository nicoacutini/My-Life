import { CalendarPlus, NotebookPen, Plus, Receipt, SquareCheck, X } from 'lucide-react';
import { useState } from 'react';
import { todayISO } from '../lib/dates';
import { uid } from '../lib/id';
import { useStore } from '../store';
import { EventForm, TaskForm, TransactionForm } from './forms';
import { Sheet } from './ui';

type Kind = 'task' | 'event' | 'expense' | 'note';

/** Botón flotante para crear tarea, evento, gasto o nota desde cualquier pantalla. */
export function QuickAdd() {
  const { state, dispatch, areas, modules } = useStore();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<Kind | null>(null);
  const [note, setNote] = useState('');
  const today = todayISO();

  const options: Array<{ kind: Kind; icon: typeof Plus; label: string; show: boolean }> = [
    { kind: 'task', icon: SquareCheck, label: 'Tarea', show: true },
    { kind: 'event', icon: CalendarPlus, label: 'Evento', show: modules.calendar },
    { kind: 'expense', icon: Receipt, label: 'Gasto o ingreso', show: modules.finance },
    { kind: 'note', icon: NotebookPen, label: 'Nota rápida', show: true },
  ];
  const close = () => {
    setOpen(false);
    setKind(null);
  };

  return (
    <>
      <button
        data-tour="quickadd"
        onClick={() => (open ? close() : setOpen(true))}
        className="fixed bottom-[calc(4.75rem+var(--safe-bottom))] right-4 z-40 flex h-13 w-13 items-center justify-center rounded-full bg-accent text-accent-ink shadow-[0_6px_20px_rgba(0,0,0,0.18)] transition-transform active:scale-95 sm:right-[calc(50%-13rem)]"
        aria-label={open ? 'Cerrar' : 'Agregar'}
        aria-expanded={open}
      >
        {open ? <X size={22} /> : <Plus size={24} />}
      </button>

      {open && kind === null && (
        <>
          <div className="fade-in fixed inset-0 z-30 bg-ink/20" onClick={close} />
          <ul className="fixed bottom-[calc(8.5rem+var(--safe-bottom))] right-4 z-40 flex flex-col items-end gap-2 sm:right-[calc(50%-13rem)]">
            {options.filter((o) => o.show).map((o, i) => (
              <li key={o.kind} className="rise" style={{ '--i': i } as React.CSSProperties}>
                <button onClick={() => setKind(o.kind)} className="flex items-center gap-3 rounded-full border border-line bg-surface py-2 pl-4 pr-2 text-sm font-semibold shadow-sm">
                  {o.label}
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-accent"><o.icon size={16} /></span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <Sheet open={kind === 'task'} onClose={close} title="Nueva tarea">
        <TaskForm areas={areas} goals={state.goals} onSave={(t) => { dispatch({ type: 'TASK_UPSERT', task: t }); close(); }} />
      </Sheet>
      <Sheet open={kind === 'event'} onClose={close} title="Nuevo evento">
        <EventForm date={today} areas={areas} onSave={(e) => { dispatch({ type: 'EVENT_UPSERT', event: e }); close(); }} />
      </Sheet>
      <Sheet open={kind === 'expense'} onClose={close} title="Nuevo movimiento">
        <TransactionForm categories={state.financeCategories} currency={state.settings.finance.currency} onSave={(t) => { dispatch({ type: 'TX_UPSERT', tx: t }); close(); }} />
      </Sheet>
      <Sheet open={kind === 'note'} onClose={close} title="Nota rápida">
        <textarea className="input" rows={4} autoFocus placeholder="Una idea, algo que no querés olvidar…" value={note} onChange={(e) => setNote(e.target.value)} />
        <button
          className="btn-primary mt-3 w-full"
          disabled={!note.trim()}
          onClick={() => {
            dispatch({ type: 'JOURNAL_ADD', entry: { id: uid(), date: today, kind: 'note', text: note.trim(), createdAt: new Date().toISOString() } });
            setNote('');
            close();
          }}
        >
          Guardar
        </button>
      </Sheet>
    </>
  );
}
