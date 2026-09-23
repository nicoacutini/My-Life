export function formatMoney(n: number, currency: string, compact = false): string {
  const abs = Math.abs(n);
  const s = compact && abs >= 10000
    ? abs.toLocaleString('es-AR', { notation: 'compact', maximumFractionDigits: 1 })
    : abs.toLocaleString('es-AR', { minimumFractionDigits: abs % 1 ? 2 : 0, maximumFractionDigits: 2 });
  return `${n < 0 ? '-' : ''}${currency}${s}`;
}
