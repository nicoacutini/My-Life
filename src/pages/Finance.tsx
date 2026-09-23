import { ChevronLeft, ChevronRight, Plus, Settings2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CategoryForm, TransactionForm } from '../components/forms';
import { Empty, ProgressBar, SectionTitle, Sheet } from '../components/ui';
import { formatMonth, formatShort, monthKey, shiftMonth, todayISO } from '../lib/dates';
import { formatMoney } from '../lib/money';
import { useStore } from '../store';
import type { FinanceCategory, Transaction, TransactionType } from '../types';

type SheetState = { kind: 'tx'; item?: Transaction } | { kind: 'cats' } | { kind: 'cat'; type: TransactionType; item?: FinanceCategory } | null;

export function Finance() {
  const { state, dispatch } = useStore();
  const currency = state.settings.finance.currency;
  const [month, setMonth] = useState(monthKey(todayISO()));
  const [sheet, setSheet] = useState<SheetState>(null);
  const cats = state.financeCategories;
  const catById = (id: string) => cats.find((c) => c.id === id);

  const txs = useMemo(() => state.transactions.filter((t) => monthKey(t.date) === month).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)), [state.transactions, month]);
  const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  const byCat = new Map<string, number>();
  txs.filter((t) => t.type === 'expense').forEach((t) => byCat.set(t.categoryId, (byCat.get(t.categoryId) ?? 0) + t.amount));
  const expenseCats = cats.filter((c) => c.type === 'expense' && (c.budget || byCat.get(c.id))).sort((a, b) => (byCat.get(b.id) ?? 0) - (byCat.get(a.id) ?? 0));
  const totalBudget = cats.filter((c) => c.type === 'expense').reduce((s, c) => s + (c.budget ?? 0), 0);

  const groups = useMemo(() => {
    const g = new Map<string, Transaction[]>();
    txs.forEach((t) => g.set(t.date, [...(g.get(t.date) ?? []), t]));
    return [...g.entries()];
  }, [txs]);

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">Finanzas</h1>
        <div className="flex gap-2">
          <button className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setSheet({ kind: 'cats' })} aria-label="Categorías"><Settings2 size={14} /></button>
          <button className="btn-primary px-3 py-1.5 text-xs" onClick={() => setSheet({ kind: 'tx' })}><Plus size={14} /> Movimiento</button>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <button className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => setMonth(shiftMonth(month, -1))} aria-label="Mes anterior"><ChevronLeft size={18} /></button>
        <span className="text-sm font-semibold capitalize">{formatMonth(month)}</span>
        <button className="rounded-full p-2 hover:bg-slate-100 dark:hover:bg-slate-800" onClick={() => setMonth(shiftMonth(month, 1))} aria-label="Mes siguiente"><ChevronRight size={18} /></button>
      </div>

      <div className="card mt-3 p-4">
        <div className="text-center">
          <div className="text-[10px] font-semibold uppercase text-slate-500">Balance del mes</div>
          <div className={`text-3xl font-black tabular-nums ${income - expense >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>{formatMoney(income - expense, currency)}</div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-emerald-50 p-2 dark:bg-emerald-950/30">
            <div className="text-[10px] uppercase text-emerald-700 dark:text-emerald-300">Ingresos</div>
            <div className="font-bold tabular-nums text-emerald-700 dark:text-emerald-300">{formatMoney(income, currency)}</div>
          </div>
          <div className="rounded-xl bg-rose-50 p-2 dark:bg-rose-950/30">
            <div className="text-[10px] uppercase text-rose-700 dark:text-rose-300">Gastos</div>
            <div className="font-bold tabular-nums text-rose-700 dark:text-rose-300">{formatMoney(expense, currency)}</div>
          </div>
        </div>
        {totalBudget > 0 && (
          <div className="mt-3">
            <div className="flex justify-between text-xs text-slate-500">
              <span>Presupuesto total</span>
              <span className="tabular-nums">{formatMoney(expense, currency)} / {formatMoney(totalBudget, currency)}</span>
            </div>
            <div className="mt-1"><ProgressBar value={(expense / totalBudget) * 100} color={expense > totalBudget ? '#f43f5e' : '#6366f1'} /></div>
          </div>
        )}
      </div>

      {expenseCats.length > 0 && (
        <>
          <SectionTitle>Gastos por categoría</SectionTitle>
          <ul className="card divide-y divide-slate-100 dark:divide-slate-800">
            {expenseCats.map((c) => {
              const spent = byCat.get(c.id) ?? 0;
              const pct = c.budget ? (spent / c.budget) * 100 : 0;
              return (
                <li key={c.id} className="px-4 py-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold">{c.icon} {c.name}</span>
                    <span className="tabular-nums text-slate-500">
                      {formatMoney(spent, currency)}{c.budget ? ` / ${formatMoney(c.budget, currency)}` : ''}
                    </span>
                  </div>
                  {c.budget && <div className="mt-1.5"><ProgressBar value={pct} color={pct > 100 ? '#f43f5e' : pct > 80 ? '#f59e0b' : '#10b981'} /></div>}
                </li>
              );
            })}
          </ul>
        </>
      )}

      <SectionTitle>Movimientos</SectionTitle>
      {txs.length === 0 ? <Empty icon="🧾" title="Sin movimientos este mes" hint="Cargá un gasto o un ingreso con el botón de arriba." /> : (
        <div className="space-y-3">
          {groups.map(([date, items]) => (
            <div key={date}>
              <p className="mb-1 text-xs font-semibold text-slate-500">{formatShort(date)}</p>
              <ul className="card divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((t) => {
                  const c = catById(t.categoryId);
                  return (
                    <li key={t.id}>
                      <button className="flex w-full items-center gap-3 px-4 py-2.5 text-left" onClick={() => setSheet({ kind: 'tx', item: t })}>
                        <span className="text-xl">{c?.icon ?? '💸'}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{t.note || c?.name || 'Movimiento'}</span>
                          {t.note && <span className="block text-xs text-slate-500">{c?.name}</span>}
                        </span>
                        <span className={`tabular-nums font-bold ${t.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                          {t.type === 'income' ? '+' : '−'}{formatMoney(t.amount, currency)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}

      <Sheet open={sheet?.kind === 'tx'} onClose={() => setSheet(null)} title={sheet?.kind === 'tx' && sheet.item ? 'Editar movimiento' : 'Nuevo movimiento'}>
        {sheet?.kind === 'tx' && (
          <TransactionForm
            initial={sheet.item}
            categories={cats}
            currency={currency}
            onSave={(t) => { dispatch({ type: 'TX_UPSERT', tx: t }); setSheet(null); }}
            onDelete={sheet.item ? () => { dispatch({ type: 'TX_DELETE', id: sheet.item!.id }); setSheet(null); } : undefined}
          />
        )}
      </Sheet>

      <Sheet open={sheet?.kind === 'cats'} onClose={() => setSheet(null)} title="Categorías y presupuesto">
        {(['expense', 'income'] as const).map((type) => (
          <div key={type} className="mb-4">
            <div className="mb-1 flex items-center justify-between">
              <span className="label mb-0">{type === 'expense' ? 'Gastos' : 'Ingresos'}</span>
              <button className="text-xs font-semibold text-indigo-600" onClick={() => setSheet({ kind: 'cat', type })}>+ Agregar</button>
            </div>
            <ul className="divide-y divide-slate-100 rounded-xl bg-slate-50 dark:divide-slate-800 dark:bg-slate-800/50">
              {cats.filter((c) => c.type === type).map((c) => (
                <li key={c.id}>
                  <button className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm" onClick={() => setSheet({ kind: 'cat', type, item: c })}>
                    <span>{c.icon}</span>
                    <span className="flex-1">{c.name}</span>
                    {c.budget && <span className="tabular-nums text-xs text-slate-500">{formatMoney(c.budget, currency)}/mes</span>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <label className="label">Símbolo de moneda</label>
          <input className="input w-24" value={currency} onChange={(e) => dispatch({ type: 'SETTINGS', patch: { finance: { currency: e.target.value.slice(0, 4) || '$' } } })} />
        </div>
      </Sheet>

      <Sheet open={sheet?.kind === 'cat'} onClose={() => setSheet({ kind: 'cats' })} title={sheet?.kind === 'cat' && sheet.item ? 'Editar categoría' : 'Nueva categoría'}>
        {sheet?.kind === 'cat' && (
          <CategoryForm
            initial={sheet.item}
            type={sheet.type}
            onSave={(c) => { dispatch({ type: 'CATEGORY_UPSERT', category: c }); setSheet({ kind: 'cats' }); }}
            onDelete={sheet.item ? () => {
              if (state.transactions.some((t) => t.categoryId === sheet.item!.id)) { alert('Esta categoría tiene movimientos. Movelos o borralos antes.'); return; }
              dispatch({ type: 'CATEGORY_DELETE', id: sheet.item!.id }); setSheet({ kind: 'cats' });
            } : undefined}
          />
        )}
      </Sheet>
    </div>
  );
}
