import { useId } from 'react';

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (value: number) => void;
  prefix?: string;
  suffix?: string;
  step?: number;
  min?: number;
  max?: number;
  hint?: string;
  warning?: string;
  compact?: boolean;
}

export function NumberField({
  label,
  value,
  onChange,
  prefix,
  suffix,
  step = 1,
  min = 0,
  max,
  hint,
  warning,
  compact = false,
}: NumberFieldProps) {
  const id = useId();

  return (
    <div className={compact ? 'space-y-1' : 'space-y-1.5'}>
      <label
        htmlFor={id}
        className="block text-[13px] font-medium text-neutral-700 leading-snug"
      >
        {label}
      </label>
      <div
        className={`flex items-center rounded-lg border bg-white transition-colors focus-within:border-rose-600 focus-within:ring-2 focus-within:ring-rose-600/15 ${
          warning ? 'border-amber-500' : 'border-neutral-200 hover:border-neutral-300'
        }`}
      >
        {prefix && (
          <span className="pl-3 pr-1 text-xs font-mono text-neutral-500 select-none shrink-0">
            {prefix}
          </span>
        )}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          value={Number.isFinite(value) ? value : ''}
          min={min}
          max={max}
          step={step}
          onChange={(e) => {
            const raw = e.target.value;
            if (raw === '') {
              onChange(0);
              return;
            }
            const parsed = Number(raw);
            if (Number.isFinite(parsed)) {
              onChange(parsed);
            }
          }}
          className={`w-full bg-transparent font-mono tabular-nums text-sm text-neutral-900 focus:outline-none ${
            prefix ? 'pl-1' : 'pl-3'
          } ${suffix ? 'pr-1' : 'pr-3'} ${compact ? 'py-1.5' : 'py-2'}`}
        />
        {suffix && (
          <span className="pr-3 pl-1 text-xs text-neutral-500 select-none shrink-0">
            {suffix}
          </span>
        )}
      </div>
      {warning ? (
        <p className="text-xs text-amber-700 leading-relaxed">{warning}</p>
      ) : hint ? (
        <p className="text-xs text-neutral-500 leading-relaxed">{hint}</p>
      ) : null}
    </div>
  );
}
