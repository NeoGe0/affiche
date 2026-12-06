import { useState } from 'react';

import styles from './SliderField.module.css';

interface SliderFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  describedBy?: string;
  onChange: (value: number) => void;
}

function snap(value: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, value));
  const snapped = min + Math.round((clamped - min) / step) * step;
  return Number(snapped.toFixed(4));
}

export function SliderField({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  disabled = false,
  describedBy,
  onChange,
}: SliderFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const set = (next: number) => {
    const snapped = snap(next, min, max, step);
    if (snapped !== value) onChange(snapped);
  };

  const commitDraft = () => {
    if (draft === null) return;
    const typed = Number(draft.replace(',', '.'));
    setDraft(null);
    if (draft.trim() !== '' && Number.isFinite(typed)) set(typed);
  };

  return (
    <>
      <label className={styles.label} htmlFor={id}>{label}</label>
      <div className={styles.controls}>
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          className={styles.slider}
          value={value}
          disabled={disabled}
          aria-describedby={describedBy}
          onChange={(e) => set(Number(e.target.value))}
        />
        <button
          type="button"
          className={styles.step}
          aria-label={`Decrease ${label}`}
          disabled={disabled || value <= min}
          onClick={() => set(value - step)}
        >
          −
        </button>
        <span className={styles.valueBox}>
          <input
            type="text"
            inputMode="decimal"
            className={styles.valueInput}
            aria-label={`${label} value`}
            value={draft ?? String(value)}
            disabled={disabled}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitDraft();
              if (e.key === 'Escape') setDraft(null);
            }}
          />
          {unit && <span className={styles.unit}>{unit}</span>}
        </span>
        <button
          type="button"
          className={styles.step}
          aria-label={`Increase ${label}`}
          disabled={disabled || value >= max}
          onClick={() => set(value + step)}
        >
          +
        </button>
      </div>
    </>
  );
}
