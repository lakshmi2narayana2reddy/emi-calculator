import type { ReactNode } from "react";

const toneStyles = {
  default: "border-slate-200/80 bg-white/80 text-slate-900",
  primary: "border-indigo-200/70 bg-indigo-50/80 text-indigo-900",
  success: "border-emerald-200/80 bg-emerald-50/80 text-emerald-900",
  muted: "border-slate-200/80 bg-white/60 text-slate-500",
};

type MetricCardProps = {
  title: string;
  value: string;
  subtitle?: string;
  icon?: ReactNode;
  tone?: keyof typeof toneStyles;
};

export default function MetricCard({
  title,
  value,
  subtitle,
  icon,
  tone = "default",
}: MetricCardProps) {
  return (
    <div
      className={`flex flex-col gap-2 rounded-3xl border p-5 shadow-[0_20px_60px_rgba(15,23,42,0.08)] ${toneStyles[tone]}`}
    >
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide">
        <span>{title}</span>
        {icon ? <span className="text-lg">{icon}</span> : null}
      </div>
      <div className="text-2xl font-semibold leading-tight">{value}</div>
      {subtitle ? <p className="text-xs text-slate-500">{subtitle}</p> : null}
    </div>
  );
}
