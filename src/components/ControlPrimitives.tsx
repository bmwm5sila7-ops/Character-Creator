import React from 'react';

interface SliderControlProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  displayValue: string;
  onChange: (value: number) => void;
}

export const SliderControl: React.FC<SliderControlProps> = ({
  label,
  value,
  min,
  max,
  step,
  displayValue,
  onChange,
}) => {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-300 font-medium">{label}</span>
        <span className="font-mono-num text-amber-400 font-medium">{displayValue}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="studio-slider w-full"
        aria-label={label}
      />
    </div>
  );
};

interface ColorSwatchPickerProps {
  label: string;
  value: string;
  swatches: { label: string; hex: string }[];
  onChange: (hex: string) => void;
}

export const ColorSwatchPicker: React.FC<ColorSwatchPickerProps> = ({
  label,
  value,
  swatches,
  onChange,
}) => {
  const normalized = value.toLowerCase();
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-300 font-medium">{label}</span>
        <span className="font-mono-num text-slate-400 uppercase">{normalized}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {swatches.map((s) => {
          const active = normalized === s.hex.toLowerCase();
          return (
            <button
              key={s.hex}
              type="button"
              title={s.label}
              aria-label={`${label}: ${s.label}`}
              onClick={() => onChange(s.hex)}
              className={`w-8 h-8 rounded-lg border transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                active
                  ? 'border-amber-400 scale-110 ring-2 ring-amber-400/30'
                  : 'border-white/15 hover:scale-105'
              }`}
              style={{ backgroundColor: s.hex }}
            />
          );
        })}
        <label
          className="relative w-8 h-8 rounded-lg border border-dashed border-slate-500 flex items-center justify-center cursor-pointer hover:border-amber-400 transition-colors overflow-hidden"
          title="Boshqa rang tanlash"
        >
          <span className="text-xs text-slate-300 font-medium">+</span>
          <input
            type="color"
            value={normalized}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 opacity-0 cursor-pointer"
            aria-label={`${label} maxsus rang`}
          />
        </label>
      </div>
    </div>
  );
};

interface OptionGridProps<T extends string> {
  label: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (id: T) => void;
  columns?: 2 | 3;
}

export function OptionGrid<T extends string>({
  label,
  value,
  options,
  onChange,
  columns = 2,
}: OptionGridProps<T>) {
  return (
    <div className="space-y-2">
      <div className="text-xs text-slate-300 font-medium">{label}</div>
      <div
        className={`grid gap-2 ${
          columns === 3 ? 'grid-cols-3' : 'grid-cols-2'
        }`}
      >
        {options.map((opt) => {
          const active = opt.id === value;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium border transition-colors text-left truncate whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                active
                  ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                  : 'bg-[#171d2b] border-white/8 text-slate-300 hover:bg-[#1e2638] hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
