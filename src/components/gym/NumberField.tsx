import { useEffect, useRef, useState } from 'react';

/**
 * Campo numérico que se puede escribir tecla por tecla: "62," no se convierte en 62 a mitad de camino
 * (si no, "62,5" terminaba siendo 625). Acepta coma o punto. Vacío = sin dato (nunca se inventa un 0).
 */
export function NumberField({
  value,
  onChange,
  decimal = false,
  min = 0,
  max,
  className = '',
  ...rest
}: {
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  decimal?: boolean;
  min?: number;
  max?: number;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'>) {
  const fmt = (v: number | undefined) => (v === undefined ? '' : decimal ? String(v).replace('.', ',') : String(v));
  const [text, setText] = useState(fmt(value));
  const editing = useRef(false);
  // Si el valor cambia desde afuera (Copiar la última vez, otro dispositivo), se muestra.
  useEffect(() => {
    if (!editing.current) setText(fmt(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  const pattern = decimal ? /^\d{0,4}([.,]\d{0,2})?$/ : /^\d{0,5}$/;
  return (
    <input
      {...rest}
      className={className}
      inputMode={decimal ? 'decimal' : 'numeric'}
      value={text}
      onFocus={(e) => {
        editing.current = true;
        rest.onFocus?.(e);
      }}
      onChange={(e) => {
        const raw = e.target.value.trim();
        if (!pattern.test(raw)) return; // tecla inválida: se ignora
        setText(raw);
        if (raw === '') return onChange(undefined);
        if (/[.,]$/.test(raw)) return; // "62," todavía se está escribiendo
        let n = Number(raw.replace(',', '.'));
        if (Number.isNaN(n)) return;
        if (max !== undefined) n = Math.min(max, n);
        onChange(Math.max(min, n));
      }}
      onBlur={(e) => {
        editing.current = false;
        setText(fmt(value));
        rest.onBlur?.(e);
      }}
    />
  );
}
