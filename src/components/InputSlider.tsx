type InputSliderProps = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: number;
  prefix?: string;
  suffix?: string;
  helper?: string;
  disabled?: boolean;
};

export default function InputSlider({
  label,
  value,
  onChange,
  step = 1,
  prefix,
  suffix,
  helper,
  disabled = false,
}: InputSliderProps) {
  const handleNumberChange = (nextValue: string) => {
    if (nextValue.trim() === "") {
      onChange(0);
      return;
    }

    const parsed = Number(nextValue);
    if (!Number.isFinite(parsed)) {
      return;
    }

    if (parsed === value) {
      return;
    }

    onChange(parsed);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900">{label}</p>
          {helper ? (
            <p className="text-xs text-slate-500">{helper}</p>
          ) : null}
        </div>
        <div
          className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm shadow-sm ${
            disabled
              ? "border-slate-200/70 bg-slate-50 text-slate-400"
              : "border-slate-200 bg-white/70"
          }`}
        >
          {prefix ? (
            <span className="text-xs font-semibold text-slate-500">{prefix}</span>
          ) : null}
          <input
            type="number"
            inputMode="decimal"
            value={Number.isFinite(value) ? value : 0}
            step={step}
            onChange={(event) => handleNumberChange(event.target.value)}
            disabled={disabled}
            className="w-24 bg-transparent text-right font-semibold text-slate-900 outline-none disabled:text-slate-400"
          />
          {suffix ? (
            <span className="text-xs font-semibold text-slate-500">{suffix}</span>
          ) : null}
        </div>
      </div>
    </div>
  );
}
